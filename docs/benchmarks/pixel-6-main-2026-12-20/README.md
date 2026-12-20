# Pixel 6 baseline (2026-12-20)

Every stage of `tools/android-device-baseline.mjs` completed in 73 minutes on a physical
Pixel 6: Android 16, WebView 159.0.8154.107, 90 Hz screen, USB power.
The apps were built from commit `9373f92`. The last emulator results, from earlier builds, are shown beside it.

| Verdicts | Pixel 6 | Emulator |
| --- | --- | --- |
| Lists (33 checks) | 11 PASS / 14 PLATFORM-BOUND / 3 CODE-BOUND / 5 FAIL | 15 PASS / 13 PLATFORM-BOUND / 3 CODE-BOUND / 2 FAIL |
| Flat objects and workflow (86 checks) | 0 PASS / 54 PLATFORM-BOUND / 0 CODE-BOUND / 32 FAIL | 1 PASS / 54 PLATFORM-BOUND / 0 CODE-BOUND / 31 FAIL |

PASS: within one standard deviation of classic NgRx. PLATFORM-BOUND and CODE-BOUND: slower or
larger, but within the cost measured by controls that do not use the store. FAIL: beyond both.

## How it differs from the emulator runs

- No reboots between trials. Each trial instead waited for the phone to be unthrottled and its skin
  sensor to be at or below 37 °C. It had to wait before 22 of 62 trials, and the target was always reached: yes.
- The hottest reading between trials was 38.5 °C. 1 reading(s) showed light throttling
  (at the start of: lists classic t1). Temperature was not sampled during trials,
  and the control stages did not wait for cooling.
- Process memory counts only the test app's own WebView renderer.
- Android and WebView versions differ from the emulator (API 35, WebView 154), so differences are not
  due to hardware alone.

## Large lists

Mean ± sample SD of five trials.

| Items, metric | Classic | SQLite | Verdict | Emulator classic | Emulator SQLite | Emulator verdict |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1,000, First ready, ms | 278 ± 67 | 371 ± 57 | PLATFORM-BOUND | 467 | 448 | PASS |
| 1,000, Relaunch ready, ms | 320 ± 5 | 399 ± 37 | PLATFORM-BOUND | 1272 | 1556 | PLATFORM-BOUND |
| 1,000, JS heap, list, MiB | 4.6 ± 0.0 | 5.5 ± 0.0 | CODE-BOUND | 4.6 | 5.5 | CODE-BOUND |
| 1,000, JS heap, notes, MiB | 5.2 ± 0.0 | 6.2 ± 0.0 | CODE-BOUND | 5.2 | 6.2 | CODE-BOUND |
| 1,000, JS heap, relaunch, MiB | 4.6 ± 0.0 | 5.0 ± 0.0 | CODE-BOUND | 4.6 | 5.0 | CODE-BOUND |
| 1,000, Process memory, MiB | 288 ± 1 | 292 ± 1 | PLATFORM-BOUND | 223 | 235 | PLATFORM-BOUND |
| 1,000, Process memory, relaunch, MiB | 265 ± 0 | 271 ± 0 | FAIL | 221 | 222 | PASS |
| 1,000, Toggle to screen p50, ms | 3.8 ± 0.3 | 9.7 ± 0.4 | PLATFORM-BOUND | 2.7 | 14.7 | PLATFORM-BOUND |
| 1,000, Toggle to screen p95, ms | 7.2 ± 0.7 | 17.3 ± 2.8 | PLATFORM-BOUND | 9.9 | 47.8 | PLATFORM-BOUND |
| 1,000, Emission p50, ms | 0.1 ± 0.0 | 10.7 ± 3.6 | FAIL | 0.1 | 3.3 | PLATFORM-BOUND |
| 1,000, Emission p95, ms | 0.2 ± 0.0 | 18.4 ± 3.4 | FAIL | 0.3 | 4.9 | PLATFORM-BOUND |
| 10,000, First ready, ms | 297 ± 79 | 469 ± 33 | PLATFORM-BOUND | 558 | 591 | PASS |
| 10,000, Relaunch ready, ms | 356 ± 10 | 434 ± 27 | PLATFORM-BOUND | 1366 | 1520 | PLATFORM-BOUND |
| 10,000, JS heap, list, MiB | 7.0 ± 0.0 | 5.5 ± 0.0 | PASS | 7.1 | 5.5 | PASS |
| 10,000, JS heap, notes, MiB | 7.6 ± 0.0 | 6.3 ± 0.0 | PASS | 7.6 | 6.3 | PASS |
| 10,000, JS heap, relaunch, MiB | 7.0 ± 0.0 | 5.0 ± 0.0 | PASS | 7.0 | 5.0 | PASS |
| 10,000, Process memory, MiB | 293 ± 1 | 303 ± 1 | PLATFORM-BOUND | 230 | 243 | FAIL |
| 10,000, Process memory, relaunch, MiB | 270 ± 0 | 271 ± 1 | PLATFORM-BOUND | 226 | 223 | PASS |
| 10,000, Toggle to screen p50, ms | 11.3 ± 1.0 | 9.9 ± 0.4 | PASS | 6.3 | 15.1 | PLATFORM-BOUND |
| 10,000, Toggle to screen p95, ms | 15.3 ± 1.8 | 15.3 ± 1.8 | PASS | 13.9 | 48.5 | PLATFORM-BOUND |
| 10,000, Emission p50, ms | 0.1 ± 0.0 | 3.8 ± 0.9 | PLATFORM-BOUND | 0.1 | 3.3 | PLATFORM-BOUND |
| 10,000, Emission p95, ms | 0.2 ± 0.1 | 11.9 ± 0.7 | FAIL | 0.4 | 5.2 | FAIL |
| 50,000, First ready, ms | 296 ± 63 | 1131 ± 28 | PLATFORM-BOUND | 409 | 1282 | PLATFORM-BOUND |
| 50,000, Relaunch ready, ms | 408 ± 17 | 464 ± 49 | PLATFORM-BOUND | 1472 | 1610 | PASS |
| 50,000, JS heap, list, MiB | 18.5 ± 0.0 | 5.5 ± 0.0 | PASS | 18.5 | 5.5 | PASS |
| 50,000, JS heap, notes, MiB | 19.0 ± 0.0 | 6.3 ± 0.0 | PASS | 19.1 | 6.3 | PASS |
| 50,000, JS heap, relaunch, MiB | 18.4 ± 0.0 | 5.0 ± 0.0 | PASS | 18.5 | 5.0 | PASS |
| 50,000, Process memory, MiB | 306 ± 1 | 308 ± 1 | PLATFORM-BOUND | 243 | 241 | PASS |
| 50,000, Process memory, relaunch, MiB | 284 ± 0 | 271 ± 1 | PASS | 238 | 223 | PASS |
| 50,000, Toggle to screen p50, ms | 35.3 ± 0.8 | 9.6 ± 0.5 | PASS | 27.6 | 13.3 | PASS |
| 50,000, Toggle to screen p95, ms | 58.7 ± 3.6 | 14.0 ± 1.4 | PASS | 46.8 | 47.0 | PASS |
| 50,000, Emission p50, ms | 0.1 ± 0.0 | 9.3 ± 4.1 | PLATFORM-BOUND | 0.1 | 3.8 | PLATFORM-BOUND |
| 50,000, Emission p95, ms | 0.2 ± 0.0 | 15.2 ± 3.8 | FAIL | 0.3 | 6.1 | PLATFORM-BOUND |

## Saving one change, compared with other persistence options

Median of six trial medians, ms, from dispatch to visible result. Classic does not save to disk.

| Change | Classic | Direct SQL | Drizzle | This store | TypeORM | Ionic Storage | Emulator: this store |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| One key | 4.1 | 15.9 | 16.7 | 12.5 | 16.2 | 22.9 | 11.5 |
| Ten keys | 4.0 | 15.3 | 17.4 | 13.0 | 16.8 | 22.7 | 10.9 |
| Replace 1% of 5,000 keys | 1.9 | 14.2 | 11.8 | 18.6 | 13.5 | 18.2 | 13.4 |
| Form edit, depth 1 | 1.4 | 11.0 | 10.3 | 10.9 | 11.0 | 10.2 | 9.4 |
| Form edit, depth 4 | 1.6 | 10.0 | 9.3 | 10.4 | 10.3 | 10.1 | 8.7 |
| Form edit, depth 10 | 1.4 | 9.7 | 9.8 | 11.1 | 10.4 | 8.4 | 9.1 |
| Reset form | 2.1 | 10.0 | 10.5 | 23.2 | 11.2 | 10.3 | 26.6 |
| Append 100 events | 1.1 | 13.5 | 19.3 | 15.9 | 17.4 | 14.5 | 17.9 |
| Counter with 10,000 todos | 0.1 | 7.3 | 9.5 | 14.6 | 9.7 | 6.7 | 3.7 |

## Flat objects and workflow

Mean of five trials; latencies in ms, `Mb` rows in MiB.

<details><summary>All 86 checks</summary>

| Metric | Classic | SQLite | Verdict | Emulator classic | Emulator SQLite | Emulator verdict |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| flat 50.setKey.emitP50 | 0.60 | 10.16 | FAIL | 0.44 | 8.24 | PLATFORM-BOUND |
| flat 50.setKey.emitP95 | 1.22 | 18.58 | FAIL | 1.02 | 19.72 | PLATFORM-BOUND |
| flat 50.setKey.domP50 | 1.62 | 11.18 | PLATFORM-BOUND | 2.38 | 8.92 | PLATFORM-BOUND |
| flat 50.setKey.domP95 | 4.34 | 20.18 | PLATFORM-BOUND | 8.94 | 20.42 | PLATFORM-BOUND |
| flat 50.setKeys.emitP50 | 0.72 | 11.00 | FAIL | 0.40 | 7.44 | PLATFORM-BOUND |
| flat 50.setKeys.emitP95 | 1.98 | 15.50 | PLATFORM-BOUND | 1.12 | 23.92 | FAIL |
| flat 50.setKeys.domP50 | 1.44 | 11.78 | PLATFORM-BOUND | 1.30 | 7.98 | PLATFORM-BOUND |
| flat 50.setKeys.domP95 | 4.78 | 16.52 | PLATFORM-BOUND | 8.46 | 24.50 | PLATFORM-BOUND |
| flat 50.replace.emitP50 | 0.72 | 10.10 | PLATFORM-BOUND | 0.34 | 7.60 | PLATFORM-BOUND |
| flat 50.replace.emitP95 | 1.64 | 13.56 | PLATFORM-BOUND | 1.26 | 16.54 | PLATFORM-BOUND |
| flat 50.replace.domP50 | 1.66 | 11.06 | PLATFORM-BOUND | 2.08 | 8.30 | PLATFORM-BOUND |
| flat 50.replace.domP95 | 4.46 | 14.92 | PLATFORM-BOUND | 9.14 | 18.10 | PLATFORM-BOUND |
| flat 50.burst.lagP50 | 0.80 | 8.98 | PLATFORM-BOUND | 0.30 | 6.10 | PLATFORM-BOUND |
| flat 50.burst.lagP95 | 1.34 | 11.80 | PLATFORM-BOUND | 0.66 | 17.22 | PLATFORM-BOUND |
| flat 50.burst.endLag | 0.74 | 8.44 | PLATFORM-BOUND | 0.28 | 8.44 | PLATFORM-BOUND |
| flat 50.burst.maxBacklog | 0.00 | 1.00 | FAIL | 0.00 | 2.20 | FAIL |
| flat 50.heapMb | 3.59 | 5.08 | FAIL | 3.72 | 5.08 | FAIL |
| flat 50.pssTotalMb | 278.46 | 293.78 | FAIL | 220.83 | 231.75 | FAIL |
| flat 500.setKey.emitP50 | 0.84 | 10.70 | FAIL | 0.42 | 8.44 | FAIL |
| flat 500.setKey.emitP95 | 1.82 | 16.10 | PLATFORM-BOUND | 1.36 | 22.56 | PLATFORM-BOUND |
| flat 500.setKey.domP50 | 1.78 | 11.58 | PLATFORM-BOUND | 4.38 | 9.00 | PLATFORM-BOUND |
| flat 500.setKey.domP95 | 4.84 | 17.76 | PLATFORM-BOUND | 7.68 | 23.30 | PLATFORM-BOUND |
| flat 500.setKeys.emitP50 | 1.18 | 12.74 | FAIL | 0.44 | 7.74 | FAIL |
| flat 500.setKeys.emitP95 | 2.36 | 17.64 | PLATFORM-BOUND | 1.50 | 19.80 | PLATFORM-BOUND |
| flat 500.setKeys.domP50 | 2.08 | 13.56 | FAIL | 4.38 | 8.20 | PLATFORM-BOUND |
| flat 500.setKeys.domP95 | 4.60 | 18.98 | PLATFORM-BOUND | 8.26 | 20.22 | PLATFORM-BOUND |
| flat 500.replace.emitP50 | 0.74 | 12.02 | FAIL | 0.38 | 7.98 | PLATFORM-BOUND |
| flat 500.replace.emitP95 | 1.40 | 17.46 | FAIL | 3.50 | 20.50 | PLATFORM-BOUND |
| flat 500.replace.domP50 | 1.92 | 12.84 | FAIL | 1.30 | 8.44 | PLATFORM-BOUND |
| flat 500.replace.domP95 | 5.16 | 18.76 | PLATFORM-BOUND | 8.60 | 20.90 | PLATFORM-BOUND |
| flat 500.burst.lagP50 | 1.54 | 9.58 | PLATFORM-BOUND | 0.40 | 6.86 | PLATFORM-BOUND |
| flat 500.burst.lagP95 | 2.32 | 13.00 | PLATFORM-BOUND | 0.76 | 15.62 | PLATFORM-BOUND |
| flat 500.burst.endLag | 1.72 | 9.68 | PLATFORM-BOUND | 0.38 | 10.24 | PLATFORM-BOUND |
| flat 500.burst.maxBacklog | 0.00 | 1.00 | FAIL | 0.00 | 2.20 | FAIL |
| flat 500.heapMb | 4.02 | 5.57 | FAIL | 4.10 | 5.57 | FAIL |
| flat 500.pssTotalMb | 280.84 | 295.40 | FAIL | 223.10 | 232.63 | FAIL |
| flat 5000.setKey.emitP50 | 3.02 | 12.88 | PLATFORM-BOUND | 1.62 | 9.92 | FAIL |
| flat 5000.setKey.emitP95 | 5.86 | 23.38 | PLATFORM-BOUND | 2.94 | 21.94 | FAIL |
| flat 5000.setKey.domP50 | 5.32 | 13.50 | PLATFORM-BOUND | 3.22 | 10.84 | FAIL |
| flat 5000.setKey.domP95 | 9.36 | 24.60 | PLATFORM-BOUND | 8.68 | 24.04 | PLATFORM-BOUND |
| flat 5000.setKeys.emitP50 | 4.24 | 13.64 | PLATFORM-BOUND | 1.50 | 10.16 | FAIL |
| flat 5000.setKeys.emitP95 | 6.46 | 20.42 | PLATFORM-BOUND | 3.38 | 19.50 | PLATFORM-BOUND |
| flat 5000.setKeys.domP50 | 6.12 | 14.14 | PLATFORM-BOUND | 2.86 | 10.72 | FAIL |
| flat 5000.setKeys.domP95 | 10.26 | 21.04 | PLATFORM-BOUND | 10.74 | 21.40 | PLATFORM-BOUND |
| flat 5000.replace.emitP50 | 0.52 | 15.66 | FAIL | 0.38 | 12.98 | FAIL |
| flat 5000.replace.emitP95 | 1.62 | 23.00 | FAIL | 3.02 | 24.72 | FAIL |
| flat 5000.replace.domP50 | 2.12 | 16.14 | FAIL | 1.56 | 13.58 | FAIL |
| flat 5000.replace.domP95 | 5.28 | 23.62 | PLATFORM-BOUND | 7.80 | 25.22 | PLATFORM-BOUND |
| flat 5000.burst.lagP50 | 5.18 | 13.50 | PLATFORM-BOUND | 1.30 | 7.64 | FAIL |
| flat 5000.burst.lagP95 | 10.64 | 21.48 | PLATFORM-BOUND | 2.12 | 13.58 | PLATFORM-BOUND |
| flat 5000.burst.endLag | 5.96 | 11.78 | PLATFORM-BOUND | 1.28 | 9.56 | PLATFORM-BOUND |
| flat 5000.burst.maxBacklog | 0.00 | 1.00 | FAIL | 0.00 | 2.00 | FAIL |
| flat 5000.heapMb | 7.92 | 9.96 | FAIL | 8.10 | 9.95 | FAIL |
| flat 5000.pssTotalMb | 276.61 | 289.75 | FAIL | 229.67 | 243.05 | FAIL |
| workflow edit_d1.emitP50 | 0.66 | 10.38 | PLATFORM-BOUND | 0.42 | 7.68 | FAIL |
| workflow edit_d1.emitP95 | 1.26 | 19.82 | FAIL | 1.30 | 16.62 | PLATFORM-BOUND |
| workflow edit_d1.domP50 | 1.70 | 11.20 | PLATFORM-BOUND | 3.54 | 8.24 | PLATFORM-BOUND |
| workflow edit_d1.domP95 | 5.22 | 21.72 | PLATFORM-BOUND | 10.08 | 17.42 | PLATFORM-BOUND |
| workflow edit_d4.emitP50 | 0.84 | 9.66 | PLATFORM-BOUND | 0.40 | 7.64 | PLATFORM-BOUND |
| workflow edit_d4.emitP95 | 1.92 | 13.34 | PLATFORM-BOUND | 1.22 | 15.74 | PLATFORM-BOUND |
| workflow edit_d4.domP50 | 1.78 | 10.50 | PLATFORM-BOUND | 1.58 | 8.28 | PLATFORM-BOUND |
| workflow edit_d4.domP95 | 4.52 | 14.68 | PLATFORM-BOUND | 9.40 | 16.34 | PLATFORM-BOUND |
| workflow edit_d10.emitP50 | 0.94 | 10.16 | PLATFORM-BOUND | 0.44 | 7.64 | PLATFORM-BOUND |
| workflow edit_d10.emitP95 | 2.02 | 13.72 | PLATFORM-BOUND | 1.50 | 17.46 | PLATFORM-BOUND |
| workflow edit_d10.domP50 | 1.96 | 11.26 | PLATFORM-BOUND | 1.56 | 8.64 | PLATFORM-BOUND |
| workflow edit_d10.domP95 | 4.44 | 14.78 | PLATFORM-BOUND | 8.20 | 17.82 | PLATFORM-BOUND |
| workflow loadCycle.emitP50 | 6.74 | 18.58 | PLATFORM-BOUND | 0.44 | 15.70 | PLATFORM-BOUND |
| workflow loadCycle.emitP95 | 33.78 | 53.42 | PLATFORM-BOUND | 34.12 | 51.84 | PLATFORM-BOUND |
| workflow loadCycle.domP50 | 7.40 | 19.16 | PLATFORM-BOUND | 1.90 | 15.84 | PLATFORM-BOUND |
| workflow loadCycle.domP95 | 34.78 | 54.42 | PLATFORM-BOUND | 34.52 | 52.26 | PLATFORM-BOUND |
| workflow step.emitP50 | 0.66 | 8.60 | PLATFORM-BOUND | 0.32 | 7.14 | PLATFORM-BOUND |
| workflow step.emitP95 | 1.44 | 11.70 | PLATFORM-BOUND | 1.04 | 16.94 | PLATFORM-BOUND |
| workflow step.domP50 | 1.54 | 9.56 | PLATFORM-BOUND | 1.30 | 7.52 | PLATFORM-BOUND |
| workflow step.domP95 | 3.72 | 12.80 | PLATFORM-BOUND | 7.32 | 17.38 | PLATFORM-BOUND |
| workflow reset.emitP50 | 0.96 | 16.44 | FAIL | 0.22 | 25.34 | FAIL |
| workflow reset.emitP95 | 1.52 | 36.98 | FAIL | 1.00 | 43.18 | FAIL |
| workflow reset.domP50 | 1.00 | 16.44 | FAIL | 0.22 | 25.36 | FAIL |
| workflow reset.domP95 | 2.68 | 38.16 | FAIL | 1.74 | 43.22 | FAIL |
| workflow append100.emitP50 | 0.72 | 14.62 | FAIL | 0.32 | 13.76 | FAIL |
| workflow append100.emitP95 | 1.50 | 19.98 | PLATFORM-BOUND | 3.34 | 48.94 | PLATFORM-BOUND |
| workflow append100.domP50 | 1.48 | 15.10 | FAIL | 0.86 | 14.18 | FAIL |
| workflow append100.domP95 | 3.48 | 20.46 | PLATFORM-BOUND | 5.56 | 49.38 | PLATFORM-BOUND |
| workflow heapMb | 3.79 | 5.52 | FAIL | 3.85 | 5.51 | FAIL |
| workflow pssTotalMb | 274.91 | 297.51 | FAIL | 221.15 | 235.59 | FAIL |
| workflow relaunchReadyMs | 143.76 | 206.74 | FAIL | 761.50 | 566.06 | PASS |
| workflow relaunchHeapMb | 3.31 | 4.41 | FAIL | 3.33 | 4.40 | FAIL |

</details>

## Files

`run.json` (stages, device, builds), `thermal.jsonl`, `lists.*`, `shapes.*`, the five controls,
`persistence/` (raw actions and report), `logs/`, and five diagnostic probes (`commit-probe`,
`commit-ladder`, `render-bridge`, `seed-ladder`, `logs/pss-timeline.log`). The phone's serial
number is left out.
