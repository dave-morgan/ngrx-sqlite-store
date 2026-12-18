# ADR-0154. Check streamed writes with TLC and a source replay

Status: Diagnostic retained. [ADR-0155](0155-phase17-verification.md) now applies the fix and runs the check in CI.

## Context

ADR-0066 specifies two outstanding batches and requires a drain before commit or rollback. An ordered driver can delay completion long enough to expose a third outstanding call. Tests that only check the order in which SQL executes can miss this distinction.

## Decision

Keep a bounded [TLA+ model and source replay](../../formal/README.md) as an opt-in check. Count unresolved driver calls even after the caller removes a promise from its array. Keep the contract check failing while the discrepancy exists. Continue to measure latency and memory separately on device.

## Consequences

The check adds no runtime dependency. It requires Java and downloads a pinned TLC jar on first use. The model must be reviewed against changes to transactionStages. This decision leaves the two-batch limit, engine implementation and benchmark thresholds unchanged.
