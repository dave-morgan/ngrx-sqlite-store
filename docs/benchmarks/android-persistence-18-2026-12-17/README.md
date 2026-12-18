# Android persistence comparison · 17 December 2026

In all **54 operation–round pairs**, the hybrid's p50 was closer to direct SQLite than to classic NgRx in memory. At p95 this held in **46 of 54** pairs. Every form reset issued an extra query. Replacing a large object and appending events also took consistently longer than direct SQL at p50.

This diagnostic compares application strategies on the frozen 17a APKs. It leaves the [33 existing failures](../android-phase17b-comparison.md) and every acceptance rule unchanged. It does not measure startup, memory, queue depth, crash recovery or all of the shapes.

## Median latency in milliseconds

Each cell is the median of six rounds' p50 values. Smaller is faster. Classic is the in-memory UI. Direct SQL, Drizzle, TypeORM and Ionic KV persist first and then dispatch to that UI. Hybrid uses NgRx SQLite throughout. Ionic KV uses a custom SQLite driver and saves a feature snapshot.

| Operation | Classic | Direct SQL | Drizzle | TypeORM | Ionic KV | Hybrid |
|---|---:|---:|---:|---:|---:|---:|
| One key | 3.20 | 11.85 | 12.85 | 12.75 | 20.65 | 11.55 |
| Ten keys | 2.65 | 11.20 | 12.70 | 11.90 | 20.35 | 10.90 |
| Replace 1% | 1.55 | 11.15 | 12.70 | 11.60 | 18.55 | 13.45 |
| Form depth 1 | 1.90 | 7.95 | 9.40 | 9.20 | 8.70 | 9.40 |
| Form depth 4 | 4.90 | 8.45 | 8.40 | 7.60 | 8.60 | 8.75 |
| Form depth 10 | 3.05 | 8.10 | 8.75 | 9.15 | 9.55 | 9.10 |
| Form reset | 5.20 | 10.10 | 9.15 | 10.25 | 8.25 | 26.60 |
| Append 100 | 4.45 | 13.05 | 14.55 | 14.55 | 14.85 | 17.95 |
| Counter | 0.10 | 3.35 | 3.50 | 3.60 | 3.50 | 3.70 |

## Tail latency in milliseconds

Each cell is the median of six rounds' p95 values. Following the project's percentile convention, take sorted index floor(p × n), starting at zero. Thus p50 uses the upper middle observation for even n. **With 10 or 20 samples, p95 is the maximum in that round.** The tail is particularly sensitive to pauses. The six-round summary uses the midpoint of the two middle values.

| Operation | Classic | Direct SQL | Drizzle | TypeORM | Ionic KV | Hybrid |
|---|---:|---:|---:|---:|---:|---:|
| One key | 8.35 | 23.15 | 22.00 | 26.75 | 31.10 | 21.55 |
| Ten keys | 11.30 | 20.90 | 29.30 | 21.70 | 36.65 | 21.55 |
| Replace 1% | 9.75 | 43.40 | 24.85 | 52.80 | 32.35 | 29.90 |
| Form depth 1 | 10.10 | 21.75 | 23.05 | 18.75 | 20.60 | 20.65 |
| Form depth 4 | 10.15 | 19.95 | 20.90 | 17.95 | 24.45 | 17.40 |
| Form depth 10 | 8.55 | 18.95 | 17.55 | 18.85 | 21.00 | 22.40 |
| Form reset | 8.90 | 24.45 | 16.25 | 22.55 | 23.45 | 38.30 |
| Append 100 | 7.55 | 20.20 | 24.45 | 22.70 | 27.20 | 60.10 |
| Counter | 0.30 | 4.80 | 4.90 | 5.00 | 4.85 | 4.95 |

## What the plugin timing tells us

Median call durations and time outside calls are calculated separately from individual actions. Their medians need not sum to the total. Share is the median of the individual hybrid call-time to action-time ratios pooled by operation. The last two columns count rounds in which the hybrid was strictly closer to direct SQL than to memory.

| Operation | Direct plugin ms | Hybrid plugin ms | Hybrid outside ms | Hybrid share | Closer p50 | Closer p95 |
|---|---:|---:|---:|---:|---:|---:|
| One key | 6.80 | 7.00 | 3.35 | 67.3% | 6/6 | 5/6 |
| Ten keys | 6.60 | 7.10 | 3.55 | 66.4% | 6/6 | 5/6 |
| Replace 1% | 8.75 | 7.25 | 5.45 | 56.6% | 6/6 | 3/6 |
| Form depth 1 | 6.80 | 6.90 | 1.55 | 81.8% | 6/6 | 6/6 |
| Form depth 4 | 6.65 | 7.40 | 1.50 | 82.9% | 6/6 | 4/6 |
| Form depth 10 | 7.20 | 7.10 | 1.45 | 83.3% | 6/6 | 6/6 |
| Form reset | 8.30 | 23.75 | 2.80 | 89.2% | 6/6 | 5/6 |
| Append 100 | 11.45 | 11.75 | 4.80 | 69.4% | 6/6 | 6/6 |
| Counter | 3.15 | 3.30 | 0.40 | 89.5% | 6/6 | 6/6 |

* **Small updates.** One-key and ten-key edits changed order relative to direct SQL across rounds. Workflow edits at all three depths spent about four fifths of hybrid latency inside the plugin call. The common cost is consistent with waiting for persistence. We timed the JavaScript interval around CapacitorSQLite nativePromise, including marshalling, queueing, native SQL, commit and return scheduling. We cannot assign that interval to bridge transport alone.
* **Reset.** All 60 hybrid resets made a query before executeSet. The query alone took 16.30 ms as a median of round p50s (range 12.70–17.20 ms), or 15.35 ms as the ordinary median across the 60 individual observations. The [compatibility reducer](../../../projects/harness/src/app/store-impl/sqlite/shapes.ts#L42) takes the current state. The repository knows which two fields it can overwrite. Investigate whether the required state can be provided from already-valid committed data without an additional read. This run identifies the call sequence, without tracing its SQL or proving the read can be removed safely.
* **Append.** The hybrid's median time outside plugin calls was 4.80 ms versus 0.85 ms for direct SQL. The hybrid reducer builds a new array with the previous events. The direct path writes only the new event rows and publishes the classic action. The hybrid p95 result warrants attention even though the sign of the paired difference varied. Examine array work and long native calls separately.
* **Replacement.** The hybrid spent 5.45 ms outside plugin calls versus 2.15 ms for direct SQL. Its plugin median was lower. Inspect object comparison and publication before attempting a bridge change.
* **Counter.** The 10,000-item list was already present. Only the counter changed. This is a selector latency test, with no list rewrite or DOM timing.

## Paired differences

For each round, subtract the comparator's percentile from the hybrid's percentile. The tables show the median paired difference in milliseconds followed by [minimum, maximum]. Positive means the hybrid was slower. Pairing before taking the median can give a different answer from subtracting the first two tables' cells. Ranges describe six observations, without a confidence claim. The six rounds share a device and operations within each round share state.

### p50 differences

| Operation | Classic | Direct SQL | Drizzle | TypeORM | Ionic KV |
|---|---:|---:|---:|---:|---:|
| One key | +8.50 [+5.70, +12.40] | -0.50 [-1.30, +3.70] | -1.60 [-10.70, +0.40] | -0.60 [-2.50, +1.30] | -9.10 [-15.10, -4.60] |
| Ten keys | +8.35 [+6.40, +9.30] | -0.65 [-2.10, +0.80] | -2.75 [-9.50, +0.90] | -1.05 [-2.90, +0.10] | -9.65 [-12.40, -9.10] |
| Replace 1% | +11.95 [+10.70, +16.70] | +2.30 [+1.20, +7.20] | +1.15 [-0.50, +5.00] | +2.25 [+0.30, +6.90] | -5.05 [-11.00, -0.90] |
| Form depth 1 | +7.95 [+3.10, +11.60] | +1.05 [-0.70, +4.10] | 0.00 [-10.70, +3.40] | -0.35 [-1.20, +3.60] | +0.70 [-0.30, +2.70] |
| Form depth 4 | +4.55 [+2.20, +11.60] | +1.10 [-0.70, +3.50] | +0.55 [-5.90, +3.40] | +1.15 [+0.20, +5.10] | +0.40 [-0.70, +0.90] |
| Form depth 10 | +8.00 [+2.90, +12.30] | +0.90 [0.00, +6.10] | -0.05 [-4.10, +5.00] | +1.30 [-4.10, +5.00] | -0.15 [-1.10, +5.70] |
| Form reset | +20.75 [+16.50, +35.20] | +18.95 [+10.50, +24.80] | +16.70 [+12.60, +29.50] | +16.00 [+10.70, +26.90] | +18.00 [+13.80, +28.20] |
| Append 100 | +14.10 [+11.90, +15.80] | +4.90 [+4.10, +8.00] | +2.00 [-4.30, +7.70] | +2.60 [+0.50, +7.10] | +3.35 [-9.30, +6.10] |
| Counter | +3.60 [+3.50, +5.30] | +0.40 [+0.20, +2.10] | +0.25 [+0.10, +1.80] | +0.15 [0.00, +1.80] | +0.30 [-0.10, +1.00] |

### p95 differences

| Operation | Classic | Direct SQL | Drizzle | TypeORM | Ionic KV |
|---|---:|---:|---:|---:|---:|
| One key | +13.40 [+2.30, +29.10] | -3.30 [-10.00, +14.20] | -2.05 [-20.80, +3.70] | -3.40 [-9.40, +4.40] | -10.15 [-25.20, +8.10] |
| Ten keys | +10.35 [+2.90, +27.80] | +0.65 [-5.90, +18.40] | -3.10 [-46.40, +2.10] | +0.70 [-8.00, +15.60] | -13.55 [-23.10, +1.80] |
| Replace 1% | +16.95 [+11.20, +25.20] | -17.65 [-38.30, +13.10] | -1.85 [-25.00, +10.10] | -22.00 [-33.10, -16.50] | -4.80 [-11.90, +0.20] |
| Form depth 1 | +11.95 [+7.20, +22.10] | -1.80 [-5.10, +8.60] | -3.40 [-38.80, +10.60] | +3.50 [-2.50, +10.70] | +1.45 [-0.90, +11.00] |
| Form depth 4 | +7.95 [+1.90, +20.00] | +0.15 [-8.40, +10.70] | -3.50 [-7.60, +10.00] | +0.15 [-1.40, +11.50] | -1.10 [-8.00, +1.50] |
| Form depth 10 | +14.05 [+8.60, +27.60] | +4.60 [-4.60, +9.90] | +2.35 [-42.60, +9.20] | +3.60 [-2.50, +11.60] | -0.30 [-5.40, +22.20] |
| Form reset | +27.20 [+19.10, +41.60] | +13.35 [+3.70, +21.50] | +20.20 [+2.10, +24.00] | +14.40 [+4.00, +23.30] | +12.65 [+4.40, +21.10] |
| Append 100 | +49.95 [+20.10, +71.20] | +41.30 [-3.00, +55.70] | +35.65 [-20.40, +54.40] | +38.25 [+5.70, +57.20] | +30.00 [-69.80, +58.20] |
| Counter | +4.65 [+4.30, +8.50] | +0.40 [-0.30, +3.90] | -0.10 [-0.20, +4.10] | -0.05 [-0.40, +3.10] | +0.20 [-0.40, +2.10] |

## Design and evidence

We ran all six approaches on one isolated API 35 emulator with WebView 154.0.8037.106. Each occupied every slot once in a cyclic rotation. That balances slot position while leaving predecessor effects and shared host load possible. All runs used the same boot. Each case started with cleared harness data. A common JavaScript probe ran inside the WebView after startup. Native SQLite used WAL, synchronous NORMAL and a 512 KiB cache setting. The [adapter guide](../../../benchmarks/persistence/README.md) describes each strategy, version, command and verification step.

Each round per approach included the following.

* On 5,000 flat keys, update one key 30 times, ten keys 20 times and replace the object 20 times with 1% edited. The first replacement also reverts nine previous edits, changing 59 keys. Subsequent replacements change 50.
* On the workflow screen with 50 background items, edit each depth 30 times, reset a dirty form ten times, then append ten batches of 100 events. The dirtying action before each reset is recorded separately and excluded from comparisons.
* With a verified 10,000-item list, measure 200 counter actions through the harness selector helper. For the other operations, measure from the start of the update to the expected DOM mutation. A mutation can precede display paint. Each operation settles before the next.

The run returned 108 case records and 14,040 actions, including 360 setup edits, leaving 13,680 compared actions. The repositories closed and reopened the database for final state verification. The hybrid read the committed subtree through the open connection. Classic checked its UI or selector endpoint. Each persistent action finished its native write before the endpoint. No extra memory or CPU profiling was used.

The first two smoke sessions stopped on a 404, identified in the second as the favicon. The third stopped on the hybrid 10k setup timeout. The revised setup resets the initial seed and verifies the target size. The fourth smoke session passed all 18 cases. The single full session recorded 108 favicon warnings. All smoke logs, partial results and source snapshots remain locally under `.tmp/p18-check*` and `.tmp/phase18`.

The first offline audit assumed the launch PID and Node PID were identical. The Volta executable was launched as PID 31604 and the Node runner reported PID 18244. The corrected offline audit retained both, checked nested times, log hash, exit 0, 664 inputs, APKs, all calls and all percentile calculations. No measurements were repeated. The original probe, sources, launch script and both audit versions remain locally under `.tmp/p18-measure1` and `.tmp/phase18`.

[Raw actions](samples.jsonl) · [Complete statistics](report.json) · [Start and hashes](start.json) · [Completion](complete.json) · [Run log](p18-measure1.log) · [Process exit](p18-measure1.exit.json) · [Independent audit](audit.json) · [Offline replay test](../../../benchmarks/persistence/archive.test.mjs)
