# Store verification

Run `npm ci` and `npm run verify:formal` from the repository root with Node 24, Java 17 and Lean 4.24.0 on PATH. With elan, install the version in [lean-toolchain](lean-toolchain) and run the command with `ELAN_TOOLCHAIN` set to its contents. Lean uses only Std. The runner downloads [TLC 1.7.4](https://github.com/tlaplus/tlaplus/releases/tag/v1.7.4) on first use, checks its SHA-256 on every run and keeps each run under `.tmp/formal-pipeline/run-*`. Run `npm run test:lib` for the matching implementation tests.

[CI](../.github/workflows/verification.yml) checks the models, source replay, Lean, library, tools, harness and library build. Android acceptance remains separate under [ADR-0155](../docs/decisions/0155-phase17-verification.md).

## Safety models

[WritePipeline.tla](WritePipeline.tla) models one streamed transaction with one to five batches, serialized writes and an ordered driver. Each batch can succeed or fail. Promise completions may arrive in any order. The model permits a handler failure, and commit can succeed or reject. It abstracts away work before the first send, SQL contents, and the time between operations.

- `BoundedBatches` counts issued calls whose promises have yet to settle. It checks the documented maximum independently of the array length.
- `AccountedSlots` separately limits issued but unconsumed results to two, even if the configured window grows. Every pending request must lie between the consumed prefix and the last send.
- `CommitAfterSuccess` requires every planned batch to have succeeded before the commit call.
- `RollbackAfterDrain` requires all issued calls to settle before rollback begins.
- `NotifyAfterCommit` requires successful commit resolution before publishing a nonempty change set.

[Dispatch.tla](Dispatch.tla) follows StoreCore.enqueue, PathCache.refresh and scanned action delivery for up to four actions. Enqueue is possible at every step, including during an effect. Two active selector sources represent physical and query values. Each commit can change either, both or neither. The checks cover FIFO commit and scan order, action accounting at idle, clean cache entries and committed values at scan. A rejected transaction or hook suppresses that scan. A hook failure can leave committed data and dirty entries. The model assumes the next successful refresh clears all outstanding dirtiness. It abstracts error actions as ordinary new dispatches and excludes cancellation, external writers and callbacks still running after a sibling hook rejects.

[Recovery.tla](Recovery.tla) follows Android writable open paths in CapacitorSqliteDriver. It checks that an existing native handle is never overwritten, an interrupted transaction is cleared before catalog reads, a replacement sweep occurs at most once and ready requires a clean catalog and successful verification. It assumes an accurate session marker, ordered native work and effective rollback and sweep on success. Failure ends the modeled open attempt. Native process crashes, file durability and plugin internals are outside this model.

All three use bounded exhaustive safety checks. They do not establish eventual progress. WritePipeline stops at rollback invocation or publication and excludes concurrent transaction-body calls, reads, rollback failure and startup release-on-send.

[replay.mjs](replay.mjs) bundles the current engine source with esbuild, uses real sql.js and gates an ordered driver. Four 150,000-character writes force separate batches. A duplicate key in the second batch tests rollback. The replay records outstanding calls, commit and rollback boundaries, notifications, callbacks and final rows. This checks two real executions against the model's assumptions. It does not prove that TypeScript implements every modeled transition.

## Pure contracts and implementation checks

[Contracts.lean](Contracts.lean) proves the following for arbitrary finite inputs within its assumptions.

- Quoted UTF-8 length equals the sum of encoded literal and escape widths plus both quotes, given correctly classified tokens.
- Greedy grouping preserves every input in order. Groups of complete 1-4 byte scalars are nonempty and respect a configured cap from 4 bytes through 1 MiB.
- `group_count` bounds output groups by input count. `pipeline_window` and `unresolved_limit` cover arbitrary finite send/consume prefixes under a two-slot admission rule. They assume consumed results have settled and each settlement belongs to an issued request. These bounds apply within one streamed transaction.
- `changed_key_budget` proves that filtering a duplicate-free key list selects exactly the keys satisfying the change predicate, at most once each, with an empty result when nothing changes. It assumes the predicate is correct. The [flat write test](../projects/ngrx-sqlite-store/src/lib/store/flat-writes.spec.ts) checks the actual comparison and SQL parameters with 5,000 keys. The [driver replay](replay.mjs) checks send counts, order and encoded bytes for four 150,000-character writes on the success and conflict paths.
- Every new SQL group includes fixed statement bytes and bindings. Given exact row and separator costs, grouped binds stay within 999 if a single row fits with its fixed bindings. The soft 256 KiB bound permits one oversized element alone. The separate transport theorem counts only serialized statement bytes, commas and brackets. Bind limits apply per SQL statement.
- Adjacent checks on integer units of the minimum gap imply strict order throughout. Falling back to positions 1 through n preserves length and order. Pairing these positions with the intended items preserves the entire sequence including duplicates.

The proofs assume valid costs and finite positions. The actual JSON tokenizer, SQL generation, coalescing, floating-point arithmetic and LIS implementation are tested separately. See schema.spec.ts for UTF-16 coverage, SQLite chunk round trips and reorderings, storage-engine.spec.ts for actual batch sizes, store/contract.spec.ts for reentrant dispatch and driver/capacitor-sqlite-driver.spec.ts for interrupted opens.

## Regression history

At 6b88d43, both replay paths reached three unresolved batches. The engine sent the third payload before waiting. Phase 17 waits before sending at capacity and keeps two overlapping requests. To reproduce the original model counterexample in an isolated copy set WaitBeforeSend to FALSE without changing Window. Skipping a drain or publishing before commit must also fail. Keep model bounds independent of source constants.

No proof or finite check establishes wall-clock latency, heap usage or PSS. Keep benchmark thresholds, physical controls and raw results separate.
