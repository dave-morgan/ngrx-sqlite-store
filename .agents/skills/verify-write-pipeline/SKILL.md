---
name: verify-write-pipeline
description: Check streamed StorageEngine writes after changes to batch backpressure, drain, commit, rollback, or changes$ publication.
---

Run `node formal/check.mjs` in the repository root with the workspace dependencies installed, Node 22.12+ and Java 17. The runner downloads checksum-pinned TLC 1.7.4 into .tmp on first use. Read every TLC result with /statechart using the printed run directory's WritePipeline.tla and WritePipeline.cfg. Use the pending set size to label the shortest path.

Last compared to storage-engine.ts at 6b88d4345b12e4f481584e049d6a244b42c51c60. Review `git diff 6b88d4345b12e4f481584e049d6a244b42c51c60 -- projects/ngrx-sqlite-store/src/lib/storage/storage-engine.ts projects/ngrx-sqlite-store/src/lib/driver/sql-driver.ts` and the current source. Advance both references only after checking the mapping against a committed revision.

- In StorageEngine.transactionStages, Send is flush calling batch with transaction false. Count unresolved promises, including the one shifted out for await. Phase 17 sets WaitBeforeSend to TRUE for the pre-send check. AwaitOldest represents backpressure and drain. SettleBatch permits arbitrary result timing, assuming SqlDriver.pipelined executes SQL in order.
- Compare StartCommit and SettleCommit to settle and driver.commit, StartRollback to allSettled and rollback, and Notify to post calling notifications.next. A failed write must never publish. See formal/README.md for exclusions.
- At the recorded revision the check failed BoundedBatches. With the Phase 17 correction require the check to pass, with exactly two outstanding requests in both replays. Review Dispatch and Recovery using the mappings in formal/README.md. Run npm run verify:formal with Lean 4.24.0 to include the pure proofs.
- For intended changes, adjust the transition order, preserve the independent contract, and rerun both checks. In a disposable copy verify that skipping the rollback drain or notifying before commit is detected. Keep the product source untouched during mutation tests. Do not infer timing or memory parity from a pass.
