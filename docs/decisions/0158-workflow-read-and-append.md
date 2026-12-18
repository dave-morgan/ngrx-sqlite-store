# ADR-0158. Reduce whole-feature read and immutable append work

Status on 19 December 2026. Both combined candidates failed the list guard. Restore the original runtime and keep the behavior tests.

The [six-way comparison](../benchmarks/android-persistence-18-2026-12-17/README.md) found an extra query on every form reset and extra host work on append. Keep the original onState reducer and event action. Both must still see current state, including unselected, persistent data. No resident root cache, public API, schema, row cap, FIFO, notification, benchmark workload or allowance changes.

For unbatched whole-feature transaction reads, project only the occupied fields from the ordered subtree query. Node, entity and chunk records can share columns because their source tags are disjoint. Retain native numeric positions and the original ordered equality and range scans. Keep the original projection for batched readers and ordinary selector loads.

For a pointer array growing by an identical prefix and new tail, preserve existing element IDs and positions and insert just the suffix through RowWriter. Keep policy validation, precision checks and fallback to general matching. Reconcile the known write by copying a matching immutable prefix only when identities and physical IDs agree. Preserve the previous snapshot and freeze new data.

Expected outcome is less bridge response work on reset and less JavaScript work on append. Check actual SQL results, input validation, identity, rollback and order on the host. Compare dispatch to DOM on the same device with 17a and classic in alternating rounds. Check 15aa guards and reversed 50k controls separately. Record adverse results and keep shared-path acceptance separate from targeted measurements.

## First candidate

The [results](../benchmarks/android-workflow-19-2026-12-19/README.md) show improved medians for both operations. The 50k guard rejected this build. Preserve its source and APK separately. The previous store and this candidate were faster in opposite orders on fresh boots. Neither the SQL projection nor the prefix check is established as the cause of the guard failure.

## Second candidate

Keep the narrow read and prefix checks under evaluation. For bulk inserts of sibling nodes, send the common parent once and reconstruct each path from its exact suffix. Fall back to the complete tuple for mixed parents and arbitrary paths. Reuse the exact escaped byte count computed during JSON packing for that statement and immutable string bindings. Keep the original SQL for entity writes and the existing byte budget, two unresolved sends, journal, savepoint and error drain. Test exact transport size including Unicode, splitting and mixed inputs. Require fresh matched device evidence.

The [second diagnostic](../benchmarks/android-workflow-19-2026-12-19/second/diagnostic.json) measured lower median reset and append times, a higher append p95 and slower first-ready in both orders against 17a. Transaction time exceeded the 15aa screen by 116.04 ms. Reject this build too. The comparison cannot isolate a single cause because the two builds share several changes. No threshold changes or full acceptance runs.

The post-run verification exposed a TLC output collision when two models started in one second. Give each model its own metadata directory under the existing unique run directory. Preserve the model inputs, checks, state counts and previous artifacts.
