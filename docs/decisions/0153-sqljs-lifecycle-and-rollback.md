# ADR-0153. Serialize sql.js connection changes and preserve write errors

Status: Accepted (2026-12-17)

## Context

The public `SqlJsDriver` can be used directly outside the storage engine's queue.
Concurrent opens could allocate two databases and lose the first handle. A close
during initialization could return before the connection existed.

SQLite can also end a transaction itself. For example, a duplicate key with
`INSERT OR ROLLBACK` undoes the transaction. A second rollback hid the constraint
error in atomic batches and put the engine into its error state for explicit writes.

## Decision

Serialize open and close requests per driver. Overlapping opens share the same
attempt until a close is requested. A later open can retry a failed attempt.
Callers must still await open before issuing SQL.

Treat sql.js's exact error for rolling back an already inactive transaction as
successful cleanup. Propagate all other rollback failures. When a driver-owned
batch and its cleanup both fail, report both errors in order, as the engine does
for explicit transactions.

## Consequences

The original constraint error reaches the caller. Failed transactions publish
no changes or callbacks. The next transaction can commit after SQLite rolls back.
The inactive-transaction check depends on sql.js error text and is covered with
real SQLite in both transaction modes. The Capacitor driver remains unchanged.
