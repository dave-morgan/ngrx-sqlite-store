# Pixel 6 baseline (2026-12-20)

Every stage of `tools/android-device-baseline.mjs` completed in 84 minutes on a physical
Pixel 6: Android 16, WebView 159.0.8154.107, 90 Hz screen, USB power.
The app builds are byte-identical to the last emulator runs, which are shown beside it.

| Verdicts | Pixel 6 | Emulator |
| --- | --- | --- |
| Lists (33 checks) | 12 PASS / 14 PLATFORM-BOUND / 3 CODE-BOUND / 4 FAIL | 15 PASS / 13 PLATFORM-BOUND / 3 CODE-BOUND / 2 FAIL |
| Flat objects and workflow (86 checks) | 0 PASS / 55 PLATFORM-BOUND / 0 CODE-BOUND / 31 FAIL | 1 PASS / 54 PLATFORM-BOUND / 0 CODE-BOUND / 31 FAIL |

PASS: within one standard deviation of classic NgRx. PLATFORM-BOUND and CODE-BOUND: slower or
larger, but within the cost measured by controls that do not use the store. FAIL: beyond both.

## How it differs from the emulator runs

- No reboots between trials. Each trial instead waited for the phone to be unthrottled and its skin
  sensor to be at or below 37 °C. It had to wait before 26 of 62 trials, and the target was always reached: yes.
- The hottest reading between trials was 38.9 °C. 1 reading(s) showed light throttling
  (at the start of: lists classic t1). Temperature was not sampled during trials,
  and the control stages did not wait for cooling.
- Process memory counts only the test app's own WebView renderer.
- Android and WebView versions differ from the emulator (API 35, WebView 154), so differences are not
  due to hardware alone.

## Large lists

Mean ± sample SD of five trials.

| Items, metric | Classic | SQLite | Verdict | Emulator classic | Emulator SQLite | Emulator verdict |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1,000, First ready, ms | 243 ± 74 | 369 ± 46 | PLATFORM-BOUND | 467 | 448 | PASS |
| 1,000, Relaunch ready, ms | 318 ± 12 | 403 ± 22 | PLATFORM-BOUND | 1272 | 1556 | PLATFORM-BOUND |
| 1,000, JS heap, list, MiB | 4.6 ± 0.0 | 5.5 ± 0.0 | CODE-BOUND | 4.6 | 5.5 | CODE-BOUND |
| 1,000, JS heap, notes, MiB | 5.2 ± 0.0 | 6.2 ± 0.0 | CODE-BOUND | 5.2 | 6.2 | CODE-BOUND |
| 1,000, JS heap, relaunch, MiB | 4.6 ± 0.0 | 5.0 ± 0.0 | CODE-BOUND | 4.6 | 5.0 | CODE-BOUND |
| 1,000, Process memory, MiB | 295 ± 1 | 298 ± 1 | PLATFORM-BOUND | 223 | 235 | PLATFORM-BOUND |
| 1,000, Process memory, relaunch, MiB | 271 ± 0 | 276 ± 0 | FAIL | 221 | 222 | PASS |
| 1,000, Toggle to screen p50, ms | 3.7 ± 0.1 | 10.7 ± 0.9 | FAIL | 2.7 | 14.7 | PLATFORM-BOUND |
| 1,000, Toggle to screen p95, ms | 7.2 ± 1.2 | 26.0 ± 10.1 | PLATFORM-BOUND | 9.9 | 47.8 | PLATFORM-BOUND |
| 1,000, Emission p50, ms | 0.1 ± 0.1 | 5.6 ± 2.7 | PLATFORM-BOUND | 0.1 | 3.3 | PLATFORM-BOUND |
| 1,000, Emission p95, ms | 0.1 ± 0.0 | 12.0 ± 1.2 | PLATFORM-BOUND | 0.3 | 4.9 | PLATFORM-BOUND |
| 10,000, First ready, ms | 245 ± 67 | 494 ± 38 | PLATFORM-BOUND | 558 | 591 | PASS |
| 10,000, Relaunch ready, ms | 357 ± 12 | 436 ± 16 | PLATFORM-BOUND | 1366 | 1520 | PLATFORM-BOUND |
| 10,000, JS heap, list, MiB | 7.0 ± 0.0 | 5.5 ± 0.0 | PASS | 7.1 | 5.5 | PASS |
| 10,000, JS heap, notes, MiB | 7.6 ± 0.0 | 6.3 ± 0.0 | PASS | 7.6 | 6.3 | PASS |
| 10,000, JS heap, relaunch, MiB | 7.0 ± 0.0 | 5.0 ± 0.0 | PASS | 7.0 | 5.0 | PASS |
| 10,000, Process memory, MiB | 298 ± 1 | 308 ± 1 | PLATFORM-BOUND | 230 | 243 | FAIL |
| 10,000, Process memory, relaunch, MiB | 276 ± 1 | 276 ± 0 | PASS | 226 | 223 | PASS |
| 10,000, Toggle to screen p50, ms | 11.7 ± 0.4 | 10.0 ± 0.3 | PASS | 6.3 | 15.1 | PLATFORM-BOUND |
| 10,000, Toggle to screen p95, ms | 15.7 ± 1.1 | 16.2 ± 3.5 | PASS | 13.9 | 48.5 | PLATFORM-BOUND |
| 10,000, Emission p50, ms | 0.1 ± 0.0 | 7.0 ± 3.9 | PLATFORM-BOUND | 0.1 | 3.3 | PLATFORM-BOUND |
| 10,000, Emission p95, ms | 0.2 ± 0.0 | 13.4 ± 2.4 | FAIL | 0.4 | 5.2 | FAIL |
| 50,000, First ready, ms | 325 ± 69 | 1149 ± 35 | PLATFORM-BOUND | 409 | 1282 | PLATFORM-BOUND |
| 50,000, Relaunch ready, ms | 437 ± 20 | 458 ± 34 | PLATFORM-BOUND | 1472 | 1610 | PASS |
| 50,000, JS heap, list, MiB | 18.5 ± 0.0 | 5.6 ± 0.0 | PASS | 18.5 | 5.5 | PASS |
| 50,000, JS heap, notes, MiB | 19.0 ± 0.0 | 6.3 ± 0.0 | PASS | 19.1 | 6.3 | PASS |
| 50,000, JS heap, relaunch, MiB | 18.4 ± 0.0 | 5.0 ± 0.0 | PASS | 18.5 | 5.0 | PASS |
| 50,000, Process memory, MiB | 312 ± 0 | 314 ± 2 | PLATFORM-BOUND | 243 | 241 | PASS |
| 50,000, Process memory, relaunch, MiB | 289 ± 0 | 276 ± 1 | PASS | 238 | 223 | PASS |
| 50,000, Toggle to screen p50, ms | 35.4 ± 0.6 | 10.5 ± 0.7 | PASS | 27.6 | 13.3 | PASS |
| 50,000, Toggle to screen p95, ms | 54.5 ± 3.9 | 21.5 ± 7.5 | PASS | 46.8 | 47.0 | PASS |
| 50,000, Emission p50, ms | 0.1 ± 0.0 | 6.9 ± 4.0 | PLATFORM-BOUND | 0.1 | 3.8 | PLATFORM-BOUND |
| 50,000, Emission p95, ms | 0.2 ± 0.0 | 13.5 ± 2.2 | FAIL | 0.3 | 6.1 | PLATFORM-BOUND |

## Saving one change, compared with other persistence options

Median of six trial medians, ms, from dispatch to visible result. Classic does not save to disk.

| Change | Classic | Direct SQL | Drizzle | This store | TypeORM | Ionic Storage | Emulator: this store |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| One key | 4.1 | 16.4 | 15.3 | 12.3 | 15.7 | 22.5 | 11.5 |
| Ten keys | 3.8 | 16.7 | 15.7 | 12.5 | 17.0 | 21.9 | 10.9 |
| Replace 1% of 5,000 keys | 1.8 | 12.2 | 14.1 | 16.0 | 13.7 | 16.9 | 13.4 |
| Form edit, depth 1 | 1.3 | 9.3 | 10.8 | 11.4 | 11.5 | 10.7 | 9.4 |
| Form edit, depth 4 | 1.8 | 9.5 | 9.9 | 10.1 | 10.1 | 9.0 | 8.7 |
| Form edit, depth 10 | 1.5 | 9.8 | 9.8 | 11.3 | 10.3 | 9.8 | 9.1 |
| Reset form | 2.1 | 10.6 | 11.7 | 28.4 | 12.2 | 10.3 | 26.6 |
| Append 100 events | 1.2 | 12.1 | 18.2 | 17.4 | 21.8 | 13.6 | 17.9 |
| Counter with 10,000 todos | 0.1 | 7.4 | 10.1 | 14.9 | 8.9 | 7.3 | 3.7 |

## Flat objects and workflow

Mean of five trials; latencies in ms, `Mb` rows in MiB.

<details><summary>All 86 checks</summary>

| Metric | Classic | SQLite | Verdict | Emulator classic | Emulator SQLite | Emulator verdict |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| flat 50.setKey.emitP50 | 0.62 | 10.00 | FAIL | 0.44 | 8.24 | PLATFORM-BOUND |
| flat 50.setKey.emitP95 | 1.16 | 18.60 | FAIL | 1.02 | 19.72 | PLATFORM-BOUND |
| flat 50.setKey.domP50 | 1.30 | 11.26 | FAIL | 2.38 | 8.92 | PLATFORM-BOUND |
| flat 50.setKey.domP95 | 4.70 | 20.44 | PLATFORM-BOUND | 8.94 | 20.42 | PLATFORM-BOUND |
| flat 50.setKeys.emitP50 | 0.92 | 11.76 | FAIL | 0.40 | 7.44 | PLATFORM-BOUND |
| flat 50.setKeys.emitP95 | 2.56 | 16.98 | PLATFORM-BOUND | 1.12 | 23.92 | FAIL |
| flat 50.setKeys.domP50 | 2.12 | 12.72 | FAIL | 1.30 | 7.98 | PLATFORM-BOUND |
| flat 50.setKeys.domP95 | 4.74 | 18.42 | PLATFORM-BOUND | 8.46 | 24.50 | PLATFORM-BOUND |
| flat 50.replace.emitP50 | 0.74 | 10.04 | PLATFORM-BOUND | 0.34 | 7.60 | PLATFORM-BOUND |
| flat 50.replace.emitP95 | 1.42 | 13.28 | PLATFORM-BOUND | 1.26 | 16.54 | PLATFORM-BOUND |
| flat 50.replace.domP50 | 1.62 | 10.86 | PLATFORM-BOUND | 2.08 | 8.30 | PLATFORM-BOUND |
| flat 50.replace.domP95 | 3.68 | 14.64 | PLATFORM-BOUND | 9.14 | 18.10 | PLATFORM-BOUND |
| flat 50.burst.lagP50 | 0.82 | 8.38 | PLATFORM-BOUND | 0.30 | 6.10 | PLATFORM-BOUND |
| flat 50.burst.lagP95 | 1.32 | 11.70 | PLATFORM-BOUND | 0.66 | 17.22 | PLATFORM-BOUND |
| flat 50.burst.endLag | 0.82 | 9.64 | PLATFORM-BOUND | 0.28 | 8.44 | PLATFORM-BOUND |
| flat 50.burst.maxBacklog | 0.00 | 1.00 | FAIL | 0.00 | 2.20 | FAIL |
| flat 50.heapMb | 3.64 | 5.08 | FAIL | 3.72 | 5.08 | FAIL |
| flat 50.pssTotalMb | 284.66 | 298.42 | FAIL | 220.83 | 231.75 | FAIL |
| flat 500.setKey.emitP50 | 0.76 | 11.02 | PLATFORM-BOUND | 0.42 | 8.44 | FAIL |
| flat 500.setKey.emitP95 | 1.94 | 16.76 | PLATFORM-BOUND | 1.36 | 22.56 | PLATFORM-BOUND |
| flat 500.setKey.domP50 | 1.58 | 12.08 | PLATFORM-BOUND | 4.38 | 9.00 | PLATFORM-BOUND |
| flat 500.setKey.domP95 | 4.90 | 18.52 | PLATFORM-BOUND | 7.68 | 23.30 | PLATFORM-BOUND |
| flat 500.setKeys.emitP50 | 1.18 | 12.74 | FAIL | 0.44 | 7.74 | FAIL |
| flat 500.setKeys.emitP95 | 2.62 | 17.20 | PLATFORM-BOUND | 1.50 | 19.80 | PLATFORM-BOUND |
| flat 500.setKeys.domP50 | 2.20 | 13.44 | PLATFORM-BOUND | 4.38 | 8.20 | PLATFORM-BOUND |
| flat 500.setKeys.domP95 | 5.94 | 18.58 | PLATFORM-BOUND | 8.26 | 20.22 | PLATFORM-BOUND |
| flat 500.replace.emitP50 | 0.62 | 12.28 | FAIL | 0.38 | 7.98 | PLATFORM-BOUND |
| flat 500.replace.emitP95 | 1.80 | 16.82 | PLATFORM-BOUND | 3.50 | 20.50 | PLATFORM-BOUND |
| flat 500.replace.domP50 | 1.46 | 13.40 | FAIL | 1.30 | 8.44 | PLATFORM-BOUND |
| flat 500.replace.domP95 | 4.96 | 17.96 | PLATFORM-BOUND | 8.60 | 20.90 | PLATFORM-BOUND |
| flat 500.burst.lagP50 | 1.54 | 8.82 | PLATFORM-BOUND | 0.40 | 6.86 | PLATFORM-BOUND |
| flat 500.burst.lagP95 | 2.10 | 12.98 | PLATFORM-BOUND | 0.76 | 15.62 | PLATFORM-BOUND |
| flat 500.burst.endLag | 1.24 | 9.06 | PLATFORM-BOUND | 0.38 | 10.24 | PLATFORM-BOUND |
| flat 500.burst.maxBacklog | 0.00 | 1.00 | FAIL | 0.00 | 2.20 | FAIL |
| flat 500.heapMb | 4.02 | 5.58 | FAIL | 4.10 | 5.57 | FAIL |
| flat 500.pssTotalMb | 285.22 | 300.16 | FAIL | 223.10 | 232.63 | FAIL |
| flat 5000.setKey.emitP50 | 2.96 | 12.48 | PLATFORM-BOUND | 1.62 | 9.92 | FAIL |
| flat 5000.setKey.emitP95 | 6.02 | 21.44 | PLATFORM-BOUND | 2.94 | 21.94 | FAIL |
| flat 5000.setKey.domP50 | 5.16 | 13.10 | PLATFORM-BOUND | 3.22 | 10.84 | FAIL |
| flat 5000.setKey.domP95 | 8.50 | 22.50 | PLATFORM-BOUND | 8.68 | 24.04 | PLATFORM-BOUND |
| flat 5000.setKeys.emitP50 | 4.36 | 12.24 | PLATFORM-BOUND | 1.50 | 10.16 | FAIL |
| flat 5000.setKeys.emitP95 | 6.46 | 17.98 | PLATFORM-BOUND | 3.38 | 19.50 | PLATFORM-BOUND |
| flat 5000.setKeys.domP50 | 6.08 | 12.66 | PLATFORM-BOUND | 2.86 | 10.72 | FAIL |
| flat 5000.setKeys.domP95 | 10.44 | 18.68 | PLATFORM-BOUND | 10.74 | 21.40 | PLATFORM-BOUND |
| flat 5000.replace.emitP50 | 0.56 | 15.86 | FAIL | 0.38 | 12.98 | FAIL |
| flat 5000.replace.emitP95 | 2.04 | 22.68 | FAIL | 3.02 | 24.72 | FAIL |
| flat 5000.replace.domP50 | 2.32 | 16.32 | FAIL | 1.56 | 13.58 | FAIL |
| flat 5000.replace.domP95 | 5.72 | 23.26 | PLATFORM-BOUND | 7.80 | 25.22 | PLATFORM-BOUND |
| flat 5000.burst.lagP50 | 5.24 | 14.16 | PLATFORM-BOUND | 1.30 | 7.64 | FAIL |
| flat 5000.burst.lagP95 | 11.10 | 21.96 | PLATFORM-BOUND | 2.12 | 13.58 | PLATFORM-BOUND |
| flat 5000.burst.endLag | 6.14 | 14.70 | PLATFORM-BOUND | 1.28 | 9.56 | PLATFORM-BOUND |
| flat 5000.burst.maxBacklog | 0.00 | 1.00 | FAIL | 0.00 | 2.00 | FAIL |
| flat 5000.heapMb | 8.02 | 9.95 | FAIL | 8.10 | 9.95 | FAIL |
| flat 5000.pssTotalMb | 284.15 | 294.49 | FAIL | 229.67 | 243.05 | FAIL |
| workflow edit_d1.emitP50 | 0.66 | 10.84 | FAIL | 0.42 | 7.68 | FAIL |
| workflow edit_d1.emitP95 | 1.24 | 19.84 | PLATFORM-BOUND | 1.30 | 16.62 | PLATFORM-BOUND |
| workflow edit_d1.domP50 | 1.66 | 12.04 | PLATFORM-BOUND | 3.54 | 8.24 | PLATFORM-BOUND |
| workflow edit_d1.domP95 | 4.58 | 21.94 | PLATFORM-BOUND | 10.08 | 17.42 | PLATFORM-BOUND |
| workflow edit_d4.emitP50 | 1.00 | 10.32 | PLATFORM-BOUND | 0.40 | 7.64 | PLATFORM-BOUND |
| workflow edit_d4.emitP95 | 1.96 | 13.52 | PLATFORM-BOUND | 1.22 | 15.74 | PLATFORM-BOUND |
| workflow edit_d4.domP50 | 2.00 | 11.24 | PLATFORM-BOUND | 1.58 | 8.28 | PLATFORM-BOUND |
| workflow edit_d4.domP95 | 4.20 | 14.64 | PLATFORM-BOUND | 9.40 | 16.34 | PLATFORM-BOUND |
| workflow edit_d10.emitP50 | 1.02 | 9.06 | PLATFORM-BOUND | 0.44 | 7.64 | PLATFORM-BOUND |
| workflow edit_d10.emitP95 | 1.92 | 13.48 | PLATFORM-BOUND | 1.50 | 17.46 | PLATFORM-BOUND |
| workflow edit_d10.domP50 | 1.98 | 9.92 | PLATFORM-BOUND | 1.56 | 8.64 | PLATFORM-BOUND |
| workflow edit_d10.domP95 | 4.88 | 14.68 | PLATFORM-BOUND | 8.20 | 17.82 | PLATFORM-BOUND |
| workflow loadCycle.emitP50 | 1.16 | 19.06 | PLATFORM-BOUND | 0.44 | 15.70 | PLATFORM-BOUND |
| workflow loadCycle.emitP95 | 33.38 | 55.96 | PLATFORM-BOUND | 34.12 | 51.84 | PLATFORM-BOUND |
| workflow loadCycle.domP50 | 1.28 | 19.66 | PLATFORM-BOUND | 1.90 | 15.84 | PLATFORM-BOUND |
| workflow loadCycle.domP95 | 34.44 | 56.90 | PLATFORM-BOUND | 34.52 | 52.26 | PLATFORM-BOUND |
| workflow step.emitP50 | 0.64 | 7.96 | PLATFORM-BOUND | 0.32 | 7.14 | PLATFORM-BOUND |
| workflow step.emitP95 | 1.36 | 11.26 | PLATFORM-BOUND | 1.04 | 16.94 | PLATFORM-BOUND |
| workflow step.domP50 | 1.28 | 8.78 | PLATFORM-BOUND | 1.30 | 7.52 | PLATFORM-BOUND |
| workflow step.domP95 | 2.92 | 12.46 | PLATFORM-BOUND | 7.32 | 17.38 | PLATFORM-BOUND |
| workflow reset.emitP50 | 0.88 | 22.90 | FAIL | 0.22 | 25.34 | FAIL |
| workflow reset.emitP95 | 1.32 | 38.44 | FAIL | 1.00 | 43.18 | FAIL |
| workflow reset.domP50 | 0.90 | 22.90 | FAIL | 0.22 | 25.36 | FAIL |
| workflow reset.domP95 | 2.28 | 38.94 | FAIL | 1.74 | 43.22 | FAIL |
| workflow append100.emitP50 | 0.92 | 13.72 | FAIL | 0.32 | 13.76 | FAIL |
| workflow append100.emitP95 | 2.18 | 18.94 | PLATFORM-BOUND | 3.34 | 48.94 | PLATFORM-BOUND |
| workflow append100.domP50 | 1.80 | 14.06 | FAIL | 0.86 | 14.18 | FAIL |
| workflow append100.domP95 | 3.88 | 19.42 | PLATFORM-BOUND | 5.56 | 49.38 | PLATFORM-BOUND |
| workflow heapMb | 3.89 | 5.52 | FAIL | 3.85 | 5.51 | FAIL |
| workflow pssTotalMb | 281.62 | 304.42 | FAIL | 221.15 | 235.59 | FAIL |
| workflow relaunchReadyMs | 153.90 | 201.14 | FAIL | 761.50 | 566.06 | PASS |
| workflow relaunchHeapMb | 3.31 | 4.32 | FAIL | 3.33 | 4.40 | FAIL |

</details>

## Files

`run.json` (stages, device, builds), `thermal.jsonl`, `lists.*`, `shapes.*`, the five controls,
`persistence/` (raw actions and report), `logs/`, and five diagnostic probes (`commit-probe`,
`commit-ladder`, `render-bridge`, `seed-ladder`, `logs/pss-timeline.log`). The phone's serial
number is left out.
