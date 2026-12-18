# ADR-0155. Verify write bounds and store ordering in Phase 17

Status: Verification adopted. Candidate 17a failed device acceptance on 2026-12-17 and remains unapproved.

## Context

ADR-0154 reproduced three unresolved batches against the two promised by ADR-0066. A promise removed from the tracking array still holds a driver request until it settles.

## Decision

When the window is full, await the oldest batch before sending another one. Preserve two overlapping sends, the final drain and the failure drain. Check the contract with TLC and an ordered driver replay. Model dispatch, selector publication, effect observation and recovery independently. Use Lean for pure resource and sequence invariants and test the implementation against those contracts.

Keep formal checks and application tests in CI. Keep Android performance acceptance independent on the isolated device with the existing controls, list and shape thresholds. Retain the decisions on historical exceptions and do not extend them to new failures. A formal pass cannot clear a device regression.

## Consequences

The checks add development tools only. Device measurements remain necessary to evaluate throughput, latency and memory. See [verification scope](../../formal/README.md).

## Evidence

The original model and SQLite replay both exposed a third outstanding call. Waiting before send reduced the peak to two for commit and rollback. TLC completed 445 write states, 7,943 dispatch states and 29 recovery states. An early-scan mutation identified a missing pair of parentheses around the stale-read expression. After correction the mutation violated EffectSeesCommit. Other isolated mutations detected an overfull window, lost actions, reordered commits, missing rollback, missing WAL verification and opening over a surviving handle.

The [diagnostic and acceptance audit](../benchmarks/android-phase17-verification-2026-12-17.json) includes raw guard traces, reversed reports, source hashes, process exits, boot IDs, all adverse comparisons and the full-report hashes. The candidate APK SHA-256 is `5e44087e80a2d4b6cf329a85547c30d977591144a0aa167d536ccf8c26a26289`. The isolated API 35 device used WebView 154.0.8037.106. Both the diagnostics and full run exited zero. These exits indicate complete measurements.

The three paired 50k first-ready differences against 15aa were −87.0, +179.2 and +158.8 ms. The mean difference of +83.67 ms was below the summed sample deviations of 148.19 ms. No phase exceeded that screen. The transaction accounted for +53.23 ms of the mean difference. Fresh boots in both orders against 16av showed slower first-ready by 86.9 and 34.0 ms. Both orders showed higher todo and notes heap, lower total and relaunch PSS, and lower median toggle and emission times. Single-leg reports have insufficient trials for acceptance.

The [five paired list trials](../benchmarks/android-parity-17L1-2026-12-17.md) returned 15 PASS, 13 PLATFORM-BOUND, 3 CODE-BOUND and 2 FAIL. At 10k, total PSS exceeded the allowance by 2.522 MiB and emission p95 exceeded it by 0.0093 ms. Neither failure is covered by ADR-0145 or ADR-0152. All 33 SQLite means stayed within the summed sample deviations of 16L20. Eight heap means exceeded that comparison against 15aa. Six of those also exceeded it in 16L20.

The [five paired shape trials](../benchmarks/android-shapes-17a-2026-12-17.md) returned 1 PASS, 54 PLATFORM-BOUND and 31 FAIL. Compared with 16av, four failing rows cleared and six new failures appeared. These were 50-key setKeys emission p95 and five 5,000-key rows covering setKey emission p95, setKey and setKeys DOM medians, replace emission p95 and burst median lag. Four heap means exceeded the summed deviations of 16av. The [independent calculation](../benchmarks/android-shapes-session-17a-2026-12-17.json) verified all 86 shape verdicts. Offline list replay reproduced the full JSON byte for byte.

Leave 16av and 16L20 as the retained references. The working tree carries the two-batch correction for review. Do not promote the APK, widen any exception or rerun unchanged acceptance. The full 50k first-ready mean was 1,282.22 ms versus 1,278.10 ms for 16L20. These data do not establish causation for the 10k failures or a general performance improvement.
