-------------------------- MODULE WritePipeline --------------------------
EXTENDS Naturals, FiniteSets

\* StorageEngine.transactionStages, streamed writes after BEGIN succeeds.
\* Each send is one driver.batch call, not necessarily one SQL statement.
CONSTANTS MaxBatches, Window, WaitBeforeSend
VARIABLES total, sent, pending, failed, consumed, phase, published
vars == <<total, sent, pending, failed, consumed, phase, published>>

Init ==
    /\ total \in 1..MaxBatches
    /\ sent = 0 /\ pending = {} /\ failed = {} /\ consumed = 0
    /\ phase = "writing" /\ published = FALSE

\* consumed counts awaited results. A shifted promise still counts as
\* pending until settlement, even though it is no longer in the JS array.
HasRoom == IF WaitBeforeSend THEN sent - consumed < Window
                             ELSE sent - consumed <= Window

Send ==
    /\ phase = "writing" /\ sent < total /\ HasRoom
    /\ sent' = sent + 1 /\ pending' = pending \cup {sent + 1}
    /\ UNCHANGED <<total, failed, consumed, phase, published>>

\* Native execution is ordered. JS may observe completions in any order.
SettleBatch ==
    \E i \in pending :
        /\ pending' = pending \ {i}
        /\ failed' \in {failed, failed \cup {i}}
        /\ UNCHANGED <<total, sent, consumed, phase, published>>

\* flush backpressure and the final drain await the oldest result.
AwaitOldest ==
    /\ phase = "writing" /\ (sent = total \/ ~HasRoom)
    /\ consumed < sent /\ consumed + 1 \notin pending
    /\ consumed' = consumed + 1
    /\ phase' = IF consumed + 1 \in failed THEN "aborting" ELSE "writing"
    /\ UNCHANGED <<total, sent, pending, failed, published>>

HandlerThrows ==
    /\ phase = "writing" /\ (WaitBeforeSend \/ HasRoom)
    /\ phase' = "aborting"
    /\ UNCHANGED <<total, sent, pending, failed, consumed, published>>

StartCommit ==
    /\ phase = "writing" /\ sent = total /\ consumed = sent
    /\ phase' = "committing"
    /\ UNCHANGED <<total, sent, pending, failed, consumed, published>>

SettleCommit ==
    /\ phase = "committing" /\ phase' \in {"committed", "aborting"}
    /\ UNCHANGED <<total, sent, pending, failed, consumed, published>>

\* Promise.allSettled precedes driver.rollback. Stop at rollback invocation.
StartRollback ==
    /\ phase = "aborting" /\ pending = {}
    /\ phase' = "rollingBack"
    /\ UNCHANGED <<total, sent, pending, failed, consumed, published>>

Notify ==
    /\ phase = "committed" /\ ~published
    /\ published' = TRUE
    /\ UNCHANGED <<total, sent, pending, failed, consumed, phase>>

Done == (published \/ phase = "rollingBack") /\ UNCHANGED vars

Next == Send \/ SettleBatch \/ AwaitOldest \/ HandlerThrows \/ StartCommit
        \/ SettleCommit \/ StartRollback \/ Notify \/ Done

CommitAfterSuccess ==
    phase \in {"committing", "committed"} =>
        (sent = total /\ pending = {} /\ failed = {})
RollbackAfterDrain == phase = "rollingBack" => pending = {}
NotifyAfterCommit == published => phase = "committed"
BoundedBatches == Cardinality(pending) <= Window
\* Even completed requests can occupy slots until the FIFO drain observes
\* them. The resource contract stays independent of the scheduler setting.
AccountedSlots ==
    /\ consumed <= sent /\ sent <= consumed + 2
    /\ pending \subseteq (consumed + 1)..sent
    /\ sent <= total
=============================================================================
