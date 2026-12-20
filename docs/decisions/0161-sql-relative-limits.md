# ADR-0161. Judge saving against hand-written SQL, not classic NgRx

Status on 20 December 2026. Accepted by the user.

## Context

Earlier phases asked each measurement to be within one standard deviation of classic NgRx (ADR-0038), with extra allowances for costs outside the store. Classic keeps its state in memory only. Hand-written SQLite, with no store at all, is far more than one standard deviation slower for the same change, so for saved changes the old rule measured whether saving costs anything, not whether the store is good.

## Decision

`benchmarks/variants` applies these limits to the median of its trials:

| Kind | Limit |
| --- | --- |
| Changes | At most 1.25× hand-written SQL, and at most 16 ms (one frame at 60 Hz) |
| Loading and reopening a list | At most 1.25× hand-written SQL |
| Memory | At most 1.05× classic NgRx |

- Classic is always shown beside the results for context.
- Hand-written SQL is the reference because it has the least code between the app and SQLite. It uses bulk JSON statements for lists, so the store is not compared with a weak version.
- Only trials that every variant completed are compared. The report shows how many trials met the limit on their own, because a median near the limit can change between runs.
- The phone and the emulator are judged separately.

## First result

Ten trials of seven variants completed all 1,120 cases with no failures: [results](../benchmarks/variants-2026-12-20/README.md). This store passed 24 of 37 checks on the Pixel 6 and 28 of 37 on the emulator. Both devices missed form reset, bulk append, ten keys in a 50-key object, replacing part of a 5,000-key object, saving a 1,000-item list, and four memory checks with 1,000 or 10,000 items. The phone also missed the counter, replacing part of the smaller objects, and ten keys in a 500-key object.

## Scope

This replaces the one-standard-deviation rule for comparing ways to save. It does not change earlier verdicts. The 119-check suite (`tools/android-device-baseline.mjs`), including its rapid bursts, still reports the old rule and remains useful for spotting regressions.
