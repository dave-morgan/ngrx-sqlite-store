--------------------------- MODULE Dispatch ---------------------------
EXTENDS Naturals, Sequences, FiniteSets
CONSTANT MaxActions
VARIABLES issued, queue, active, phase, db, cache, dirty, commits, scans, failed, stale
vars == <<issued, queue, active, phase, db, cache, dirty, commits, scans, failed, stale>>
Keys == {"physical", "query"}
Init ==
  /\ issued = 0 /\ queue = <<>> /\ active = 0 /\ phase = "idle"
  /\ db = [k \in Keys |-> 0] /\ cache = db /\ dirty = {}
  /\ commits = <<>> /\ scans = <<>> /\ failed = {} /\ stale = FALSE

\* A caller may enqueue during any phase, including synchronous effect dispatch.
Dispatch ==
  /\ issued < MaxActions /\ issued' = issued + 1
  /\ queue' = Append(queue, issued + 1)
  /\ UNCHANGED <<active, phase, db, cache, dirty, commits, scans, failed, stale>>

Begin ==
  /\ phase = "idle" /\ queue # <<>>
  /\ active' = Head(queue) /\ queue' = Tail(queue) /\ phase' = "reducing"
  /\ UNCHANGED <<issued, db, cache, dirty, commits, scans, failed, stale>>

\* Commit resolution and synchronous changes$ invalidation. No public scan here.
Commit ==
  /\ phase = "reducing" /\ phase' = "refreshing"
  /\ commits' = Append(commits, active)
  /\ \E affected \in SUBSET Keys :
       /\ db' = [k \in Keys |-> IF k \in affected THEN active ELSE db[k]]
       /\ dirty' = dirty \cup affected
  /\ UNCHANGED <<issued, queue, active, cache, scans, failed, stale>>

\* Model two active sources. Physical owners precede query refresh.
Refresh ==
  /\ phase = "refreshing" /\ dirty # {}
  /\ LET k == IF "physical" \in dirty THEN "physical" ELSE "query" IN
       /\ cache' = [cache EXCEPT ![k] = db[k]]
       /\ dirty' = dirty \ {k}
  /\ UNCHANGED <<issued, queue, active, phase, db, commits, scans, failed, stale>>

\* Transaction or hook rejection. A hook error cannot undo a commit.
Reject ==
  /\ phase \in {"reducing", "refreshing"}
  /\ failed' = failed \cup {active}
  /\ phase' = "idle"
  /\ UNCHANGED <<issued, queue, active, db, cache, dirty, commits, scans, stale>>

Scan ==
  /\ phase = "refreshing" /\ dirty = {}
  /\ scans' = Append(scans, active) /\ phase' = "idle"
  /\ stale' = (stale \/ cache # db)
  /\ UNCHANGED <<issued, queue, active, db, cache, dirty, commits, failed>>

Done == phase = "idle" /\ issued = MaxActions /\ queue = <<>> /\ UNCHANGED vars
Next == Dispatch \/ Begin \/ Commit \/ Refresh \/ Reject \/ Scan \/ Done
Ordered(s) == \A i \in 2..Len(s) : s[i-1] < s[i]
FIFO == Ordered(commits) /\ Ordered(scans)
CleanIsCurrent == \A k \in Keys \ dirty : cache[k] = db[k]
EffectSeesCommit == ~stale
ScannedSuccessfully ==
  \A i \in DOMAIN scans :
    /\ scans[i] \notin failed
    /\ \E j \in DOMAIN commits : commits[j] = scans[i]
NoLostAction ==
  phase = "idle" => Len(scans) + Cardinality(failed) + Len(queue) = issued
==========================================================================
