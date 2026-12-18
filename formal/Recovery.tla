---------------------------- MODULE Recovery ----------------------------
EXTENDS Naturals
\* Android writable handle. Interrupted work survives only on a live handle.
VARIABLES phase, handle, interrupted, catalog, verified, replacements, unsafeOpen
vars == <<phase, handle, interrupted, catalog, verified, replacements, unsafeOpen>>
Init ==
  /\ handle \in {"absent", "surviving", "registered"}
  /\ interrupted \in BOOLEAN /\ (interrupted => handle # "absent")
  /\ phase = IF handle = "registered" THEN "probe" ELSE "create"
  /\ catalog = "none" /\ verified = FALSE /\ replacements = 0 /\ unsafeOpen = FALSE

Create ==
  /\ phase = "create"
  /\ phase' = IF handle = "surviving" THEN "sweep" ELSE "open"
  /\ UNCHANGED <<handle, interrupted, catalog, verified, replacements, unsafeOpen>>

Sweep ==
  /\ phase = "sweep" /\ handle' = "absent" /\ interrupted' = FALSE
  /\ replacements' = replacements + 1 /\ phase' = "create"
  /\ UNCHANGED <<catalog, verified, unsafeOpen>>

Open ==
  /\ phase = "open" /\ handle' = "registered" /\ phase' = "prefetch"
  /\ unsafeOpen' = (handle # "absent")
  /\ UNCHANGED <<interrupted, catalog, verified, replacements>>

Probe ==
  /\ phase = "probe"
  /\ phase' = IF interrupted THEN "rollback" ELSE "verify"
  /\ UNCHANGED <<handle, interrupted, catalog, verified, replacements, unsafeOpen>>

Rollback ==
  /\ phase = "rollback" /\ interrupted' = FALSE /\ phase' = "verify"
  /\ UNCHANGED <<handle, catalog, verified, replacements, unsafeOpen>>

ReadCatalog ==
  /\ phase \in {"prefetch", "read"} /\ catalog' = IF interrupted THEN "partial" ELSE "clean"
  /\ phase' = IF phase = "prefetch" THEN "verify" ELSE "ready"
  /\ UNCHANGED <<handle, interrupted, verified, replacements, unsafeOpen>>

Verify ==
  /\ phase = "verify" /\ verified' = TRUE
  /\ phase' = IF catalog = "none" THEN "read" ELSE "ready"
  /\ UNCHANGED <<handle, interrupted, catalog, replacements, unsafeOpen>>

Fail ==
  /\ phase \notin {"ready", "error"} /\ phase' = "error"
  /\ UNCHANGED <<handle, interrupted, catalog, verified, replacements, unsafeOpen>>

Done == phase \in {"ready", "error"} /\ UNCHANGED vars
Next == Create \/ Sweep \/ Open \/ Probe \/ Rollback \/ ReadCatalog \/ Verify \/ Fail \/ Done
NoOverwrite == ~unsafeOpen
NoInterruptedRead == catalog # "partial"
ReadyIsSafe == phase = "ready" =>
  (verified /\ handle = "registered" /\ ~interrupted /\ catalog = "clean")
OneSweep == replacements <= 1
=============================================================================
