# Android workflow diagnostic, 19 December 2026

Both [ADR 0158](../../decisions/0158-workflow-read-and-append.md) candidates failed the list guard. Both improved the summary medians, but the second append result was nearly even when paired by round. The original runtime is restored. Keep 17a as the comparison build. There is no new full acceptance verdict.

## First candidate

Six interleaved rounds used Classic, direct community SQLite, the 17a store and the candidate on API 35, WebView 154.0.8037.106. Each leg began with cleared harness data. The [raw samples](workflow/samples.jsonl) contain 2,880 actions including 240 dirty preparations, plus 24 favicon 404 warnings. The hybrid arms verified committed data, direct SQL verified after reopening, and Classic verified the UI. The [audit](candidate/diagnostic.json) includes every paired difference.

Each cell gives the median across rounds of dispatch-to-DOM p50 / p95 in ms. Each target had ten samples per round, so p95 is the maximum. Field edits had 30 samples per depth per round.

| Operation | Classic | Direct SQL | 17a | First candidate |
|---|---:|---:|---:|---:|
| Reset | 4.15 / 15.80 | 11.55 / 30.05 | 34.10 / 43.05 | 31.70 / 44.00 |
| Append 100 | 2.25 / 13.55 | 16.45 / 38.85 | 20.00 / 35.50 | 17.05 / 32.20 |
| Depth 1 | 1.50 / 12.30 | 11.35 / 32.15 | 11.75 / 33.00 | 10.80 / 30.55 |
| Depth 4 | 2.05 / 11.80 | 10.20 / 36.70 | 11.95 / 28.45 | 11.30 / 43.40 |
| Depth 10 | 1.35 / 12.60 | 10.25 / 30.05 | 12.45 / 28.25 | 11.55 / 31.45 |

Each target improved in four of six rounds at p50. Reset still made one query and one commit. Query p50 moved from 19.05 to 14.35 ms. Append still made one commit, with time outside plugin calls moving from 5.65 to 5.05 ms. The nested durations include scheduling. Medians cannot be added to attribute causes.

## Guard and controls

Three alternating 50k pairs versus 15aa produced first-ready changes of +226.4, +123.2 and +89.5 ms. The mean +146.37 exceeded the summed sample deviations of 71.34 ms. Transaction time increased 91.67 ms against 28.24 ms. Each side issued 36 large writes carrying 9,344,871 bytes in total per leg. The elapsed time between starting the first and last large write was 638–643 ms for 15aa and 744–758 ms for this candidate. This does not establish a cause.

The [guard and reversed controls](candidate/run-provenance.json) completed with five distinct boots. Against 17a, first-ready changed by −145.4 and +33.2 ms, relaunch by +328.1 and −52.7 ms, and emission p50 by +0.1 and +0.2 ms. All four standalone reports show 11 FAIL due to insufficient independent trials. The guard stopped full acceptance. The [33 earlier failures](../android-phase17b-comparison.md) remain open.

## Verification and archives

493 library, 49 tool, one harness and 30 development browser tests passed before and after measurement. Formal checks and library builds passed. The first formal invocation lacked Lean on PATH. The next validation stopped on a declaration file hash. The [continuation](candidate/finish.cjs) checked 112 main and 17 entity exports and verified all other declaration bytes after excluding a single internal declaration. Post-run Playwright initially stopped before tests because its nested config had the wrong relative import. The [corrected check](post/checked.json) used the same 134 assets. Earlier exit records and logs remain here. An exploratory offline lookup of the empty single-leg summaries raised IndexError. The audit used the original raw rows and recomputed percentiles. No measurement was retried.

Frozen APKs and full source snapshots remain under `.tmp/phase19v2/apks`, `.tmp/phase19v2/prelaunch`, `.tmp/phase19/before` and `.tmp/p19-workflow1/source`. The [workflow manifest](workflow/start.json) records 862 inputs. Candidate sources are also under `candidate/source` as text.

## Second candidate

The second build also packed a common sibling parent once and reused the byte count of the finished JSON binding. The [fresh six rounds](second/workflow/samples.jsonl) use the same convention and controls. Compare columns within this session. Control times changed substantially between sessions.

| Operation | Classic | Direct SQL | 17a | Second candidate |
|---|---:|---:|---:|---:|
| Reset | 5.40 / 10.20 | 8.95 / 17.00 | 26.70 / 89.20 | 22.95 / 35.30 |
| Append 100 | 5.40 / 7.95 | 11.70 / 22.15 | 15.30 / 22.20 | 13.90 / 25.70 |
| Depth 1 | 2.85 / 7.85 | 9.50 / 19.45 | 9.25 / 21.40 | 8.85 / 21.30 |
| Depth 4 | 2.45 / 10.55 | 9.30 / 17.90 | 9.00 / 20.85 | 8.90 / 19.35 |
| Depth 10 | 3.90 / 8.25 | 8.75 / 19.85 | 8.35 / 19.50 | 9.95 / 19.75 |

Reset improved in four of six rounds. Its median paired p50 difference was −2.60 ms. The query took 11.95 ms against 13.90 ms. Append improved in three rounds. Its median paired difference was −0.05 ms, compared with −1.40 ms when subtracting the two summary medians. Append p95 increased by 3.50 ms. Depth 10 p50 also increased by 1.60 ms. The [audit](second/diagnostic.json) includes the individual round values, the 24 favicon warnings count and per-batch medians at each history length.

First-ready at 50k was slower than 15aa by 11.7, 112.1 and 90.4 ms. Mean +71.40 exceeded the summed deviations of 58.01 ms. The transaction averaged 911.10 ms versus 773.27 ms, a +137.83 ms difference against 21.79 ms. All six legs again sent 36 large writes with identical aggregate bytes. First-to-last send starts spanned 660–677 ms for 15aa and 782–800 ms for the candidate. Against 17a, first-ready was slower by 75.2 and 91.4 ms in the reversed pairs. Total PSS fell by 3.59 and 4.48 MiB and relaunch PSS fell by 1.85 and 4.30 MiB. All four single-trial reports retain their 11 insufficient-trial FAIL results. The [runner](second/guarded.exit.json) exited zero. No full acceptance followed either guard failure.

Both second-build host checks covered 496 library tests, 49 tool tests, one harness test, 30 browser tests and the formal pipeline. [Post-run TLC](second/post/formal.log) encountered a timestamp collision on Dispatch. Giving each model its own metadata directory resolved this in the [isolated check](second/isolated/formal.log). Neither models nor thresholds changed. Frozen APKs and snapshots remain under `.tmp/phase19b/apks`, `.tmp/phase19b/prelaunch` and `.tmp/p19-workflow2/source`. Both sets of 210 prelaunch hashes and 134 development assets checked out. Archived scripts document the original scratch paths and are not rerun instructions.

## Restoration

All six modified runtime files match the pre-experiment bytes. Both generated declaration files match their original hashes. The [restored suite](restored/validate-finalization.json) passed 495 library tests including seven new regression cases, 49 tools, one harness test, 30 browser tests, TLC, Lean and the library build. TLC checked 445 write, 7,943 dispatch and 29 recovery states. The previous staging APK was 17b4, discovered by a hash mismatch before any restoration write. Its original staging bytes and stats were restored. The matched control remains the separately frozen 17a APK. No commit, public API change or new performance exception.
