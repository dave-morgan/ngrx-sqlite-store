# ADR-0156. Reduce avoidable work in Phase 17b

Status: Four runtime candidates rejected. Resource checks adopted. The retained references remain 16L20 and 16av.

## Decision

1. Reduce entity replacement bytes on the bridge. For one collection with consecutive safe integer positions, send one starting position per group. Use the zero-based array key in SQLite to reconstruct the position. Preserve explicit positions otherwise. Compare encoded bytes, calls, exact stored values and Android total PSS. A smaller payload alone cannot establish a memory win.
2. Check reconstruction and publication after commit against the actual selection path. Preserve identity, query semantics and reentrancy.
3. Reduce work on unchanged flat keys while preserving ordering, deletion, serializability checks and fallback reads.
4. Check bulk scheduling against the two-unresolved-send contract including rejection and drain.
5. Check the resource contracts with operation counts, proofs and negative controls. Treat formal results separately from device parity.

Use fresh named outputs per changed app. Preserve failed trials. Run the existing host suite, 15aa guards, reversed 50k probes and eligible full gates under ADR-0091. Compare every raw FAIL with the classic in-memory implementation in the same session. Keep historical exceptions scoped to their original results. Do not infer equivalence from noise or rerun an unchanged APK for acceptance.

## Step 1. Reject implicit replacement positions

The [six guards and four reversed probes](../benchmarks/android-17b1-diagnostic.json) confirm 36 entity-insert calls versus 37 in 17a, around 290 kB less per 50k seed. Guard first-ready deltas versus 15aa were +47.4, +101.2 and +108.9 ms. Pre-generation +40.067 ms exceeded the 39.844 ms noise screen and transaction +46.733 exceeded 43.815 ms. First-ready against 17a was lower in both reversed probes, by 39.2 and 15.6 ms. PSS changed by +3.808 and −0.118 MiB. No consistent memory gain was observed. All 562 host tests passed before and after measurement. Archive the candidate and restore the exact writer and tests. The guard stopped full acceptance, so the [17a classic comparison](../benchmarks/android-17a-comparison.md) remains current.

## Step 2. Build a sibling scope once

For static sibling paths under one feature, construct just the selected own properties in path order and freeze the two synthetic containers once. Retain existing sharing, input comparison, query attachment, eviction and defaults. Fall back to sequential construction for overlapping or unrelated paths. Count actual scope freezes on the 20-input selector. This avoids the intermediate groups and recursive updates of ADR-0133.

The 20-input test went from 21 inner freezes to at most two. All 559 host tests passed before and after the device run. [Diagnostics](../benchmarks/android-17b2-diagnostic.json) cleared the guard screen, with first-ready +59.067 ms against a summed deviation of 168.987 ms. [Full verification](../benchmarks/android-phase17b2-verification-2026-12-17.json) recorded four list and 35 shape failures. The 10k notes heap mean exceeded the 16L20 noise screen. [All differences](../benchmarks/android-17b2-comparison.md) include seven checks that cleared and 13 new failures versus 17a. The initial offline replay passed an absolute path to a repository-relative reader and failed before writing. The corrected relative path reproduced the JSON byte for byte. Reject and restore the scoped selector. No Android trial was repeated.

## Step 3. Eliminate redundant partial processing

An immutable root returned unchanged by reference already represents the transaction's current state. Skip its key enumeration. For other objects still inspect every enumerable own string key in order. Build one escaped path per changed key, reuse it for prefetch and set, and skip prefetch entirely for an empty delta. Do not infer equality from a subset of keys, or treat missing and undefined as interchangeable.

Both work regressions reproduced on the original reducer and cleared with the candidate. All 560 host tests passed twice. [The guard](../benchmarks/android-17b3-diagnostic.json) showed a +103.067 ms first-ready difference versus 15aa over a 57.237 ms screen, with transaction +94.733 ms over 36.427 ms. Reversed first-ready differences versus 17a were +76.6 and −45.7 ms. Reject and restore. No new classic trials after the guard failure. See the [restored 17a results](../benchmarks/android-17a-comparison.md).

## Step 4. Carry one encoded group across validation chunks

Keep the 1,500-row validation chunks, savepoint and ordered two-send limit. Encode each unique entity tuple once inside a replacement, leaving only the last unfinished group in transaction-local storage. Submit a group as soon as the next tuple would overflow it. Flush the tail even when all remaining IDs are duplicates. A thrown validation abandons the local tail and uses the same rollback path. Keep opaque, mixed and journaled writes on the general path.

The 3,000-row test reduced ID encodings from 3,054 to 3,000, with exact SQL and split checks. All 561 host tests passed twice. [Guard results](../benchmarks/android-17b4-diagnostic.json) showed first-ready +72.867 ms over 63.454 ms, transaction +58.033 over 57.777 ms and pre-generation +18.000 over 16.661 ms. Reversed first-ready was +5.3 and +162.1 ms versus 17a. Both orders used more total and relaunch PSS. Reject and restore the writer. No full acceptance after the guard failure.

## Step 5. Retain independent work bounds

Prove bounds on outstanding sends for arbitrary finite sequences, on nonempty packed groups and on changed keys. Check the implementation separately using actual driver calls, bound update paths and ordered SQLite reads. Keep formal and test changes independent of the restored runtime. No new acceptance run for unchanged application code.

All 14 Lean proofs checked with warnings treated as errors. The two-slot proof assumes admission only below two unconsumed sends. TLC checked 445 write states, 7,943 dispatch states and 29 recovery states. Raising the configured window to three in a copy produced a counterexample with three pending sends and zero consumed. Lean rejected separate changes permitting a third send, appending an empty group and bypassing the changed-key filter. The initial scratch file with a damaged Unicode symbol failed to parse and was excluded from this evidence.

The SQLite replay reached exactly two outstanding sends on both paths. Commit resolved before notification. The duplicate-key case drained before rollback and published nothing. Replacing a 5,000-key object with equal values sent no batch. Changing 50 keys sent their 50 paths in order in one atomic batch and preserved the original snapshot. These tests cover the specified inputs. The [proof assumptions](../../formal/README.md) give no upper bound on wall-clock time or process memory.

The [final audit](../benchmarks/android-phase17b-finalization.json) checked nine host runs, 24 guards and 16 reversed probes. The final 488 library tests, 40 tool tests, one harness test, 30 compiled development end-to-end tests and library build passed. All 134 compiled assets matched before and after end-to-end testing. Compared with 17a, only the flat write spec and five verification files changed among shared inputs.

The [per-check comparison](../benchmarks/android-phase17b-comparison.md) covers every failure in either full session. The restored 17a application remains unapproved with 33 raw failures. Step 2 recorded 39. Steps 1, 3 and 4 stopped at the guard, so no same-session classic comparison exists for those candidates. Preserve all candidate sources, APKs and adverse results. No thresholds or historical exceptions changed.
