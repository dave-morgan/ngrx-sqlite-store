# Phase 16 shapes — flat objects & hybrid workflow (2026-12-20)

Measured alone on `Pixel 6` (ADR-0091). Relative verdicts come from alternating classic/sqlite trials; the library and harness are the current working tree.

- **Workloads:** `projects/harness/src/app/state/shapes.ts`, measured through `window.__shapes`.
  - **Flat:** K top-level keys (50 / 500 / 5000).
  - **Workflow:** form nested to depth 10, status/loading, steps, events log, drafts.
- **Timings:** emit is dispatch → selector emits the new value; dom is dispatch → text in the DOM; p50/p95 are per trial, then mean ± SD across 5 trials.
- **Burst:** 30 dispatches/s for 3 s into one key.
- **Commit floor:** F_commit (raw durable single-row commit, same session) p50 6.93 ms, p95 11.19 ms.
- **Verdicts:**
  - PASS: sqlite ≤ classic + SD.
  - PLATFORM-BOUND (latency, ADR-0093): excess ≤ classic SD + same-session store-free commit+render control × commits + sqlite SD.
  - CODE-BOUND (heap, ADR-0067 method): excess ≤ classic SD + V8 code-space difference, with store data at parity.
  - PLATFORM-BOUND (PSS, ADR-0070 method): excess ≤ classic SD + empty-plugin baseline + sqlite SD.
  - FAIL: everything else.

**Acceptance:** PASS 0 / PLATFORM-BOUND 55 / CODE-BOUND 0 / FAIL 31

| Group | Metric | Classic mean ± SD | SQLite mean ± SD | Ratio | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| flat | 50.setKey.emitP50 | 0.62 ± 0.11 | 10.00 ± 1.57 | 16.1× | FAIL | allow 9.1 (control emitP50 7.5×1) |
| flat | 50.setKey.emitP95 | 1.16 ± 0.15 | 18.60 ± 2.66 | 16.0× | FAIL | allow 14.9 (control emitP95 12.1×1) |
| flat | 50.setKey.domP50 | 1.30 ± 0.28 | 11.26 ± 1.65 | 8.7× | FAIL | allow 9.8 (control domP50 7.9×1) |
| flat | 50.setKey.domP95 | 4.70 ± 1.29 | 20.44 ± 3.00 | 4.3× | PLATFORM-BOUND | allow 17.1 (control domP95 12.8×1) |
| flat | 50.setKeys.emitP50 | 0.92 ± 0.13 | 11.76 ± 0.93 | 12.8× | FAIL | allow 8.5 (control emitP50 7.5×1) |
| flat | 50.setKeys.emitP95 | 2.56 ± 0.99 | 16.98 ± 2.21 | 6.6× | PLATFORM-BOUND | allow 15.3 (control emitP95 12.1×1) |
| flat | 50.setKeys.domP50 | 2.12 ± 0.36 | 12.72 ± 0.79 | 6.0× | FAIL | allow 9.0 (control domP50 7.9×1) |
| flat | 50.setKeys.domP95 | 4.74 ± 0.56 | 18.42 ± 2.14 | 3.9× | PLATFORM-BOUND | allow 15.5 (control domP95 12.8×1) |
| flat | 50.replace.emitP50 | 0.74 ± 0.17 | 10.04 ± 1.69 | 13.6× | PLATFORM-BOUND | allow 9.3 (control emitP50 7.5×1) |
| flat | 50.replace.emitP95 | 1.42 ± 0.43 | 13.28 ± 1.82 | 9.4× | PLATFORM-BOUND | allow 14.4 (control emitP95 12.1×1) |
| flat | 50.replace.domP50 | 1.62 ± 0.39 | 10.86 ± 1.79 | 6.7× | PLATFORM-BOUND | allow 10.0 (control domP50 7.9×1) |
| flat | 50.replace.domP95 | 3.68 ± 1.65 | 14.64 ± 1.91 | 4.0× | PLATFORM-BOUND | allow 16.3 (control domP95 12.8×1) |
| flat | 50.burst.lagP50 | 0.82 ± 0.04 | 8.38 ± 0.79 | 10.2× | PLATFORM-BOUND | allow 8.3 (control emitP50 7.5×1) |
| flat | 50.burst.lagP95 | 1.32 ± 0.11 | 11.70 ± 0.84 | 8.9× | PLATFORM-BOUND | allow 13.1 (control emitP95 12.1×1) |
| flat | 50.burst.endLag | 0.82 ± 0.28 | 9.64 ± 1.77 | 11.8× | PLATFORM-BOUND | allow 9.5 (control emitP50 7.5×1) |
| flat | 50.burst.maxBacklog | 0.00 ± 0.00 | 1.00 ± 0.00 | 1000000000.0× | FAIL |  |
| flat | 50.heapMb | 3.64 ± 0.09 | 5.08 ± 0.00 | 1.4× | FAIL | code +1.26 MB; data 1.47 -> 1.58 MB |
| flat | 50.pssTotalMb | 284.66 ± 2.95 | 298.42 ± 1.19 | 1.0× | FAIL | allow 6.2 (plugin baseline 2.1 MB) |
| flat | 500.setKey.emitP50 | 0.76 ± 0.11 | 11.02 ± 1.09 | 14.5× | PLATFORM-BOUND | allow 10.3 (control emitP50 9.1×1) |
| flat | 500.setKey.emitP95 | 1.94 ± 0.29 | 16.76 ± 1.25 | 8.6× | PLATFORM-BOUND | allow 17.8 (control emitP95 16.2×1) |
| flat | 500.setKey.domP50 | 1.58 ± 0.41 | 12.08 ± 1.31 | 7.6× | PLATFORM-BOUND | allow 11.2 (control domP50 9.5×1) |
| flat | 500.setKey.domP95 | 4.90 ± 1.08 | 18.52 ± 1.22 | 3.8× | PLATFORM-BOUND | allow 19.2 (control domP95 16.9×1) |
| flat | 500.setKeys.emitP50 | 1.18 ± 0.18 | 12.74 ± 1.32 | 10.8× | FAIL | allow 10.6 (control emitP50 9.1×1) |
| flat | 500.setKeys.emitP95 | 2.62 ± 0.40 | 17.20 ± 0.89 | 6.6× | PLATFORM-BOUND | allow 17.5 (control emitP95 16.2×1) |
| flat | 500.setKeys.domP50 | 2.20 ± 0.55 | 13.44 ± 1.39 | 6.1× | PLATFORM-BOUND | allow 11.4 (control domP50 9.5×1) |
| flat | 500.setKeys.domP95 | 5.94 ± 1.01 | 18.58 ± 0.80 | 3.1× | PLATFORM-BOUND | allow 18.7 (control domP95 16.9×1) |
| flat | 500.replace.emitP50 | 0.62 ± 0.04 | 12.28 ± 0.95 | 19.8× | FAIL | allow 10.1 (control emitP50 9.1×1) |
| flat | 500.replace.emitP95 | 1.80 ± 0.62 | 16.82 ± 0.62 | 9.3× | PLATFORM-BOUND | allow 17.5 (control emitP95 16.2×1) |
| flat | 500.replace.domP50 | 1.46 ± 0.09 | 13.40 ± 1.19 | 9.2× | FAIL | allow 10.8 (control domP50 9.5×1) |
| flat | 500.replace.domP95 | 4.96 ± 0.93 | 17.96 ± 0.61 | 3.6× | PLATFORM-BOUND | allow 18.4 (control domP95 16.9×1) |
| flat | 500.burst.lagP50 | 1.54 ± 0.05 | 8.82 ± 0.34 | 5.7× | PLATFORM-BOUND | allow 9.5 (control emitP50 9.1×1) |
| flat | 500.burst.lagP95 | 2.10 ± 0.07 | 12.98 ± 0.22 | 6.2× | PLATFORM-BOUND | allow 16.5 (control emitP95 16.2×1) |
| flat | 500.burst.endLag | 1.24 ± 0.55 | 9.06 ± 2.15 | 7.3× | PLATFORM-BOUND | allow 11.8 (control emitP50 9.1×1) |
| flat | 500.burst.maxBacklog | 0.00 ± 0.00 | 1.00 ± 0.00 | 1000000000.0× | FAIL |  |
| flat | 500.heapMb | 4.02 ± 0.09 | 5.58 ± 0.01 | 1.4× | FAIL | code +1.31 MB; data 1.86 -> 2.04 MB |
| flat | 500.pssTotalMb | 285.22 ± 1.87 | 300.16 ± 0.61 | 1.1× | FAIL | allow 4.6 (plugin baseline 2.1 MB) |
| flat | 5000.setKey.emitP50 | 2.96 ± 0.18 | 12.48 ± 1.29 | 4.2× | PLATFORM-BOUND | allow 11.1 (control emitP50 9.6×1) |
| flat | 5000.setKey.emitP95 | 6.02 ± 0.68 | 21.44 ± 1.59 | 3.6× | PLATFORM-BOUND | allow 17.0 (control emitP95 14.8×1) |
| flat | 5000.setKey.domP50 | 5.16 ± 0.76 | 13.10 ± 1.23 | 2.5× | PLATFORM-BOUND | allow 12.1 (control domP50 10.1×1) |
| flat | 5000.setKey.domP95 | 8.50 ± 0.46 | 22.50 ± 1.89 | 2.6× | PLATFORM-BOUND | allow 17.8 (control domP95 15.4×1) |
| flat | 5000.setKeys.emitP50 | 4.36 ± 0.52 | 12.24 ± 0.47 | 2.8× | PLATFORM-BOUND | allow 10.6 (control emitP50 9.6×1) |
| flat | 5000.setKeys.emitP95 | 6.46 ± 0.34 | 17.98 ± 1.92 | 2.8× | PLATFORM-BOUND | allow 17.0 (control emitP95 14.8×1) |
| flat | 5000.setKeys.domP50 | 6.08 ± 0.70 | 12.66 ± 0.49 | 2.1× | PLATFORM-BOUND | allow 11.3 (control domP50 10.1×1) |
| flat | 5000.setKeys.domP95 | 10.44 ± 0.67 | 18.68 ± 1.80 | 1.8× | PLATFORM-BOUND | allow 17.9 (control domP95 15.4×1) |
| flat | 5000.replace.emitP50 | 0.56 ± 0.05 | 15.86 ± 1.64 | 28.3× | FAIL | allow 11.3 (control emitP50 9.6×1) |
| flat | 5000.replace.emitP95 | 2.04 ± 0.71 | 22.68 ± 1.66 | 11.1× | FAIL | allow 17.1 (control emitP95 14.8×1) |
| flat | 5000.replace.domP50 | 2.32 ± 0.31 | 16.32 ± 1.62 | 7.0× | FAIL | allow 12.0 (control domP50 10.1×1) |
| flat | 5000.replace.domP95 | 5.72 ± 1.08 | 23.26 ± 1.64 | 4.1× | PLATFORM-BOUND | allow 18.1 (control domP95 15.4×1) |
| flat | 5000.burst.lagP50 | 5.24 ± 0.75 | 14.16 ± 0.67 | 2.7× | PLATFORM-BOUND | allow 11.0 (control emitP50 9.6×1) |
| flat | 5000.burst.lagP95 | 11.10 ± 0.91 | 21.96 ± 0.65 | 2.0× | PLATFORM-BOUND | allow 16.3 (control emitP95 14.8×1) |
| flat | 5000.burst.endLag | 6.14 ± 1.82 | 14.70 ± 5.67 | 2.4× | PLATFORM-BOUND | allow 17.1 (control emitP50 9.6×1) |
| flat | 5000.burst.maxBacklog | 0.00 ± 0.00 | 1.00 ± 0.00 | 1000000000.0× | FAIL |  |
| flat | 5000.heapMb | 8.02 ± 0.09 | 9.95 ± 0.00 | 1.2× | FAIL | code +1.33 MB; data 5.69 -> 6.23 MB |
| flat | 5000.pssTotalMb | 284.15 ± 2.37 | 294.49 ± 0.81 | 1.0× | FAIL | allow 5.3 (plugin baseline 2.1 MB) |
| workflow | edit_d1.emitP50 | 0.66 ± 0.09 | 10.84 ± 0.29 | 16.4× | FAIL | allow 9.9 (control emitP50 9.5×1) |
| workflow | edit_d1.emitP95 | 1.24 ± 0.11 | 19.84 ± 2.49 | 16.0× | PLATFORM-BOUND | allow 20.8 (control emitP95 18.2×1) |
| workflow | edit_d1.domP50 | 1.66 ± 0.35 | 12.04 ± 0.32 | 7.3× | PLATFORM-BOUND | allow 10.7 (control domP50 10.0×1) |
| workflow | edit_d1.domP95 | 4.58 ± 1.07 | 21.94 ± 2.51 | 4.8× | PLATFORM-BOUND | allow 22.3 (control domP95 18.7×1) |
| workflow | edit_d4.emitP50 | 1.00 ± 0.24 | 10.32 ± 1.16 | 10.3× | PLATFORM-BOUND | allow 10.9 (control emitP50 9.5×1) |
| workflow | edit_d4.emitP95 | 1.96 ± 0.23 | 13.52 ± 1.29 | 6.9× | PLATFORM-BOUND | allow 19.7 (control emitP95 18.2×1) |
| workflow | edit_d4.domP50 | 2.00 ± 0.64 | 11.24 ± 1.19 | 5.6× | PLATFORM-BOUND | allow 11.8 (control domP50 10.0×1) |
| workflow | edit_d4.domP95 | 4.20 ± 0.73 | 14.64 ± 1.33 | 3.5× | PLATFORM-BOUND | allow 20.8 (control domP95 18.7×1) |
| workflow | edit_d10.emitP50 | 1.02 ± 0.28 | 9.06 ± 1.78 | 8.9× | PLATFORM-BOUND | allow 11.6 (control emitP50 9.5×1) |
| workflow | edit_d10.emitP95 | 1.92 ± 0.40 | 13.48 ± 1.15 | 7.0× | PLATFORM-BOUND | allow 19.7 (control emitP95 18.2×1) |
| workflow | edit_d10.domP50 | 1.98 ± 0.61 | 9.92 ± 1.78 | 5.0× | PLATFORM-BOUND | allow 12.4 (control domP50 10.0×1) |
| workflow | edit_d10.domP95 | 4.88 ± 0.49 | 14.68 ± 1.06 | 3.0× | PLATFORM-BOUND | allow 20.3 (control domP95 18.7×1) |
| workflow | loadCycle.emitP50 | 1.16 ± 0.34 | 19.06 ± 3.96 | 16.4× | PLATFORM-BOUND | allow 23.4 (control emitP50 9.5×2) |
| workflow | loadCycle.emitP95 | 33.38 ± 1.10 | 55.96 ± 3.66 | 1.7× | PLATFORM-BOUND | allow 41.1 (control emitP95 18.2×2) |
| workflow | loadCycle.domP50 | 1.28 ± 0.33 | 19.66 ± 4.21 | 15.4× | PLATFORM-BOUND | allow 24.5 (control domP50 10.0×2) |
| workflow | loadCycle.domP95 | 34.44 ± 1.36 | 56.90 ± 3.83 | 1.7× | PLATFORM-BOUND | allow 42.7 (control domP95 18.7×2) |
| workflow | step.emitP50 | 0.64 ± 0.11 | 7.96 ± 0.73 | 12.4× | PLATFORM-BOUND | allow 10.4 (control emitP50 9.5×1) |
| workflow | step.emitP95 | 1.36 ± 0.17 | 11.26 ± 0.59 | 8.3× | PLATFORM-BOUND | allow 18.9 (control emitP95 18.2×1) |
| workflow | step.domP50 | 1.28 ± 0.27 | 8.78 ± 0.48 | 6.9× | PLATFORM-BOUND | allow 10.7 (control domP50 10.0×1) |
| workflow | step.domP95 | 2.92 ± 0.60 | 12.46 ± 0.55 | 4.3× | PLATFORM-BOUND | allow 19.9 (control domP95 18.7×1) |
| workflow | reset.emitP50 | 0.88 ± 0.13 | 22.90 ± 7.06 | 26.0× | FAIL | allow 16.7 (control emitP50 9.5×1) |
| workflow | reset.emitP95 | 1.32 ± 0.25 | 38.44 ± 4.54 | 29.1× | FAIL | allow 22.9 (control emitP95 18.2×1) |
| workflow | reset.domP50 | 0.90 ± 0.10 | 22.90 ± 7.06 | 25.4× | FAIL | allow 17.1 (control domP50 10.0×1) |
| workflow | reset.domP95 | 2.28 ± 0.55 | 38.94 ± 4.93 | 17.1× | FAIL | allow 24.2 (control domP95 18.7×1) |
| workflow | append100.emitP50 | 0.92 ± 0.15 | 13.72 ± 1.36 | 14.9× | FAIL | allow 11.0 (control emitP50 9.5×1) |
| workflow | append100.emitP95 | 2.18 ± 0.95 | 18.94 ± 1.82 | 8.7× | PLATFORM-BOUND | allow 20.9 (control emitP95 18.2×1) |
| workflow | append100.domP50 | 1.80 ± 0.36 | 14.06 ± 1.37 | 7.8× | FAIL | allow 11.7 (control domP50 10.0×1) |
| workflow | append100.domP95 | 3.88 ± 0.94 | 19.42 ± 1.73 | 5.0× | PLATFORM-BOUND | allow 21.4 (control domP95 18.7×1) |
| workflow | heapMb | 3.89 ± 0.07 | 5.52 ± 0.00 | 1.4× | FAIL | code +1.32 MB; data 1.60 -> 1.84 MB |
| workflow | pssTotalMb | 281.62 ± 5.29 | 304.42 ± 2.24 | 1.1× | FAIL | allow 9.6 (plugin baseline 2.1 MB) |
| workflow | relaunchReadyMs | 153.90 ± 3.65 | 201.14 ± 20.23 | 1.3× | FAIL |  |
| workflow | relaunchHeapMb | 3.31 ± 0.04 | 4.32 ± 0.00 | 1.3× | FAIL | code +0.61 MB; data 1.41 -> 1.79 MB |

## Diagnostic: store-free commit + render control (not a floor)
One durable single-row commit, then a visible DOM text change, sampled exactly like the single-key write (sqlite trials, mean of per-trial percentiles, ms).

| K | control emit p50 | control dom p50 | control dom p95 | setKey emit p50 | setKey dom p50 | setKey dom p95 |
| --- | --- | --- | --- | --- | --- | --- |
| 50 | 7.46 | 7.86 | 12.76 | 10.00 | 11.26 | 20.44 |
| 500 | 9.06 | 9.48 | 16.88 | 11.02 | 12.08 | 18.52 |
| 5000 | 9.60 | 10.10 | 15.42 | 12.48 | 13.10 | 22.50 |

## Diagnostic: device PSS split (MB, means)
| Point | classic app | sqlite app | classic renderer | sqlite renderer |
| --- | --- | --- | --- | --- |
| flat 50 | 210.9 | 218.2 | 73.8 | 80.2 |
| flat 500 | 209.1 | 218.8 | 76.1 | 81.3 |
| flat 5000 | 205.6 | 209.4 | 78.6 | 85.1 |
| workflow | 206.5 | 221.3 | 75.1 | 83.1 |

<details><summary>Raw per-trial data</summary>

```json
[
  {
    "impl": "classic",
    "trial": 1,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.5,
          "emitP95": 1.399999976158142,
          "domP50": 1,
          "domP95": 5.200000047683716
        },
        "setKeys": {
          "emitP50": 0.800000011920929,
          "emitP95": 1.800000011920929,
          "domP50": 2.199999988079071,
          "domP95": 4.899999976158142
        },
        "replace": {
          "emitP50": 1,
          "emitP95": 1.699999988079071,
          "domP50": 2.199999988079071,
          "domP95": 3
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.800000011920929,
          "lagP95": 1.2999999523162842,
          "endLag": 0.699999988079071,
          "maxBacklog": 0
        },
        "heapMb": 3.7095947265625,
        "heapCode": 1.859405517578125,
        "heapData": 1.4709205627441406,
        "pssTotalMb": 286.01953125,
        "pssApp": 211.5107421875,
        "pssRenderer": 74.5087890625
      },
      "500": {
        "setKey": {
          "emitP50": 0.800000011920929,
          "emitP95": 2.399999976158142,
          "domP50": 1.5,
          "domP95": 5.200000047683716
        },
        "setKeys": {
          "emitP50": 1.300000011920929,
          "emitP95": 2.699999988079071,
          "domP50": 2.099999964237213,
          "domP95": 4.699999988079071
        },
        "replace": {
          "emitP50": 0.5999999642372131,
          "emitP95": 1.699999988079071,
          "domP50": 1.399999976158142,
          "domP95": 5.300000011920929
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.5,
          "lagP95": 2,
          "endLag": 0.5999999642372131,
          "maxBacklog": 0
        },
        "heapMb": 4.118221282958984,
        "heapCode": 1.8647613525390625,
        "heapData": 1.8602180480957031,
        "pssTotalMb": 284.125,
        "pssApp": 206.4580078125,
        "pssRenderer": 77.6669921875
      },
      "5000": {
        "setKey": {
          "emitP50": 3,
          "emitP95": 5.5,
          "domP50": 5.100000023841858,
          "domP95": 8.800000011920929
        },
        "setKeys": {
          "emitP50": 4.800000011920929,
          "emitP95": 6.600000023841858,
          "domP50": 6.600000023841858,
          "domP95": 11.099999964237213
        },
        "replace": {
          "emitP50": 0.5999999642372131,
          "emitP95": 2,
          "domP50": 2,
          "domP95": 6.600000023841858
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 4.900000035762787,
          "lagP95": 10.5,
          "endLag": 3.600000023841858,
          "maxBacklog": 0
        },
        "heapMb": 8.074813842773438,
        "heapCode": 1.8522148132324219,
        "heapData": 5.691169738769531,
        "pssTotalMb": 285.4970703125,
        "pssApp": 206.462890625,
        "pssRenderer": 79.0341796875
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.6000000238418579,
        "emitP95": 1.100000023841858,
        "domP50": 2,
        "domP95": 5.099999964237213
      },
      "edit_d4": {
        "emitP50": 1.2999999523162842,
        "emitP95": 2.099999964237213,
        "domP50": 2.699999988079071,
        "domP95": 5.200000047683716
      },
      "edit_d10": {
        "emitP50": 0.699999988079071,
        "emitP95": 1.5,
        "domP50": 1.300000011920929,
        "domP95": 4.699999988079071
      },
      "loadCycle": {
        "emitP50": 1.399999976158142,
        "emitP95": 32.5,
        "domP50": 1.5,
        "domP95": 33.10000002384186
      },
      "step": {
        "emitP50": 0.5,
        "emitP95": 1.100000023841858,
        "domP50": 1,
        "domP95": 2.300000011920929
      },
      "reset": {
        "emitP50": 0.8999999761581421,
        "emitP95": 1.5,
        "domP50": 0.8999999761581421,
        "domP95": 2.799999952316284
      },
      "append100": {
        "emitP50": 0.699999988079071,
        "emitP95": 1.199999988079071,
        "domP50": 1.300000011920929,
        "domP95": 2.400000035762787
      },
      "heapMb": 3.759002685546875,
      "heapCode": 1.7815437316894531,
      "heapData": 1.5965919494628906,
      "pssTotalMb": 275.0517578125,
      "pssApp": 201.515625,
      "pssRenderer": 73.5361328125,
      "relaunchReadyMs": 154.69999998807907,
      "relaunchHeapMb": 3.3323593139648438,
      "relaunchHeapCode": 1.5466804504394531,
      "relaunchHeapData": 1.4118881225585938
    }
  },
  {
    "impl": "sqlite",
    "trial": 1,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 12.399999976158142,
          "emitP95": 18.899999976158142,
          "domP50": 13.399999976158142,
          "domP95": 20.899999976158142
        },
        "setKeys": {
          "emitP50": 10.800000011920929,
          "emitP95": 15.600000023841858,
          "domP50": 11.900000035762787,
          "domP95": 16.700000047683716
        },
        "replace": {
          "emitP50": 11.5,
          "emitP95": 15.5,
          "domP50": 12.299999952316284,
          "domP95": 16.80000001192093
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 9.5,
          "lagP95": 12.300000011920929,
          "endLag": 7.699999988079071,
          "maxBacklog": 1
        },
        "heapMb": 5.077678680419922,
        "heapCode": 3.0499038696289062,
        "heapData": 1.5837936401367188,
        "pssTotalMb": 297.515625,
        "pssApp": 217.5322265625,
        "pssRenderer": 79.9833984375,
        "control": {
          "emitP50": 7.400000035762787,
          "emitP95": 12.299999952316284,
          "domP50": 7.800000011920929,
          "domP95": 13
        },
        "fCommitP50": 4,
        "fCommitP95": 5.100000023841858
      },
      "500": {
        "setKey": {
          "emitP50": 10,
          "emitP95": 16.599999964237213,
          "domP50": 11,
          "domP95": 18
        },
        "setKeys": {
          "emitP50": 13.299999952316284,
          "emitP95": 17.80000001192093,
          "domP50": 13.899999976158142,
          "domP95": 18.899999976158142
        },
        "replace": {
          "emitP50": 13.400000035762787,
          "emitP95": 16.599999964237213,
          "domP50": 14.5,
          "domP95": 17.80000001192093
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 9.200000047683716,
          "lagP95": 12.899999976158142,
          "endLag": 11.900000035762787,
          "maxBacklog": 1
        },
        "heapMb": 5.586086273193359,
        "heapCode": 3.08819580078125,
        "heapData": 2.0367965698242188,
        "pssTotalMb": 300.9384765625,
        "pssApp": 219.390625,
        "pssRenderer": 81.5478515625,
        "control": {
          "emitP50": 8.200000047683716,
          "emitP95": 13.899999976158142,
          "domP50": 8.600000023841858,
          "domP95": 14.699999988079071
        },
        "fCommitP50": 6.5,
        "fCommitP95": 14.5
      },
      "5000": {
        "setKey": {
          "emitP50": 14.600000023841858,
          "emitP95": 21.80000001192093,
          "domP50": 15.100000023841858,
          "domP95": 22.700000047683716
        },
        "setKeys": {
          "emitP50": 12.5,
          "emitP95": 19.100000023841858,
          "domP50": 12.899999976158142,
          "domP95": 19.700000047683716
        },
        "replace": {
          "emitP50": 15.899999976158142,
          "emitP95": 23.19999998807907,
          "domP50": 16.299999952316284,
          "domP95": 23.69999998807907
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 13.900000035762787,
          "lagP95": 21.599999964237213,
          "endLag": 8.900000035762787,
          "maxBacklog": 1
        },
        "heapMb": 9.95248794555664,
        "heapCode": 3.1206817626953125,
        "heapData": 6.228839874267578,
        "pssTotalMb": 293.1279296875,
        "pssApp": 208.53515625,
        "pssRenderer": 84.5927734375,
        "control": {
          "emitP50": 7.099999964237213,
          "emitP95": 14,
          "domP50": 7.400000035762787,
          "domP95": 14.699999988079071
        },
        "fCommitP50": 8.299999952316284,
        "fCommitP95": 12.399999976158142
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 10.800000011920929,
        "emitP95": 17.69999998807907,
        "domP50": 11.800000011920929,
        "domP95": 19.900000035762787
      },
      "edit_d4": {
        "emitP50": 9.800000011920929,
        "emitP95": 12.900000035762787,
        "domP50": 11,
        "domP95": 13.900000035762787
      },
      "edit_d10": {
        "emitP50": 10.5,
        "emitP95": 15.199999988079071,
        "domP50": 11.100000023841858,
        "domP95": 16.30000001192093
      },
      "loadCycle": {
        "emitP50": 15.199999988079071,
        "emitP95": 50.39999997615814,
        "domP50": 15.399999976158142,
        "domP95": 51.09999996423721
      },
      "step": {
        "emitP50": 8.899999976158142,
        "emitP95": 11.900000035762787,
        "domP50": 9.5,
        "domP95": 12.800000011920929
      },
      "reset": {
        "emitP50": 19,
        "emitP95": 40.59999996423721,
        "domP50": 19,
        "domP95": 40.59999996423721
      },
      "append100": {
        "emitP50": 13.600000023841858,
        "emitP95": 20.30000001192093,
        "domP50": 14,
        "domP95": 20.69999998807907
      },
      "control": {
        "emitP50": 8.400000035762787,
        "emitP95": 18.19999998807907,
        "domP50": 8.900000035762787,
        "domP95": 19.099999964237213
      },
      "heapMb": 5.522438049316406,
      "heapCode": 3.227092742919922,
      "heapData": 1.8422889709472656,
      "pssTotalMb": 305.26171875,
      "pssApp": 222.080078125,
      "pssRenderer": 83.181640625,
      "relaunchReadyMs": 173.0999999642372,
      "relaunchHeapMb": 4.316688537597656,
      "relaunchHeapCode": 2.1386947631835938,
      "relaunchHeapData": 1.7942352294921875
    }
  },
  {
    "impl": "sqlite",
    "trial": 2,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 10,
          "emitP95": 15.800000011920929,
          "domP50": 11.699999988079071,
          "domP95": 17.799999952316284
        },
        "setKeys": {
          "emitP50": 13.300000011920929,
          "emitP95": 16.599999964237213,
          "domP50": 14,
          "domP95": 18
        },
        "replace": {
          "emitP50": 11,
          "emitP95": 14.5,
          "domP50": 11.800000011920929,
          "domP95": 16
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 8.299999952316284,
          "lagP95": 12.100000023841858,
          "endLag": 12.100000023841858,
          "maxBacklog": 1
        },
        "heapMb": 5.077445983886719,
        "heapCode": 3.0496444702148438,
        "heapData": 1.5837974548339844,
        "pssTotalMb": 297.869140625,
        "pssApp": 217.759765625,
        "pssRenderer": 80.109375,
        "control": {
          "emitP50": 7.200000047683716,
          "emitP95": 10.5,
          "domP50": 7.600000023841858,
          "domP95": 11.100000023841858
        },
        "fCommitP50": 8,
        "fCommitP95": 10.100000023841858
      },
      "500": {
        "setKey": {
          "emitP50": 10,
          "emitP95": 14.899999976158142,
          "domP50": 10.600000023841858,
          "domP95": 16.600000023841858
        },
        "setKeys": {
          "emitP50": 11.899999976158142,
          "emitP95": 16.69999998807907,
          "domP50": 12.400000035762787,
          "domP95": 18.100000023841858
        },
        "replace": {
          "emitP50": 12.700000047683716,
          "emitP95": 16.80000001192093,
          "domP50": 14,
          "domP95": 18.19999998807907
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 9,
          "lagP95": 12.899999976158142,
          "endLag": 6.5,
          "maxBacklog": 1
        },
        "heapMb": 5.569698333740234,
        "heapCode": 3.073375701904297,
        "heapData": 2.0357818603515625,
        "pssTotalMb": 300.318359375,
        "pssApp": 218.8828125,
        "pssRenderer": 81.435546875,
        "control": {
          "emitP50": 7.600000023841858,
          "emitP95": 14.199999988079071,
          "domP50": 7.900000035762787,
          "domP95": 14.800000011920929
        },
        "fCommitP50": 9.800000011920929,
        "fCommitP95": 34.299999952316284
      },
      "5000": {
        "setKey": {
          "emitP50": 11.300000011920929,
          "emitP95": 20,
          "domP50": 11.800000011920929,
          "domP95": 21.100000023841858
        },
        "setKeys": {
          "emitP50": 12.099999964237213,
          "emitP95": 18.69999998807907,
          "domP50": 12.5,
          "domP95": 19.19999998807907
        },
        "replace": {
          "emitP50": 14,
          "emitP95": 20.400000035762787,
          "domP50": 14.399999976158142,
          "domP95": 21.100000023841858
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 15.199999988079071,
          "lagP95": 23.099999964237213,
          "endLag": 13.300000011920929,
          "maxBacklog": 1
        },
        "heapMb": 9.952400207519531,
        "heapCode": 3.1209678649902344,
        "heapData": 6.228839874267578,
        "pssTotalMb": 294.8349609375,
        "pssApp": 209.720703125,
        "pssRenderer": 85.1142578125,
        "control": {
          "emitP50": 10.699999988079071,
          "emitP95": 14.800000011920929,
          "domP50": 11.299999952316284,
          "domP95": 15.699999988079071
        },
        "fCommitP50": 5.900000035762787,
        "fCommitP95": 9.5
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 11.100000023841858,
        "emitP95": 19.100000023841858,
        "domP50": 12.600000023841858,
        "domP95": 21.5
      },
      "edit_d4": {
        "emitP50": 8.900000035762787,
        "emitP95": 12.699999988079071,
        "domP50": 9.899999976158142,
        "domP95": 13.899999976158142
      },
      "edit_d10": {
        "emitP50": 6.200000047683716,
        "emitP95": 12,
        "domP50": 7,
        "domP95": 13.5
      },
      "loadCycle": {
        "emitP50": 15.700000047683716,
        "emitP95": 54.5,
        "domP50": 16.200000047683716,
        "domP95": 55.200000047683716
      },
      "step": {
        "emitP50": 7.100000023841858,
        "emitP95": 10.300000011920929,
        "domP50": 8.5,
        "domP95": 11.5
      },
      "reset": {
        "emitP50": 33.30000001192093,
        "emitP95": 42.700000047683716,
        "domP50": 33.30000001192093,
        "domP95": 43.80000001192093
      },
      "append100": {
        "emitP50": 14.100000023841858,
        "emitP95": 19.899999976158142,
        "domP50": 14.5,
        "domP95": 20.399999976158142
      },
      "control": {
        "emitP50": 10.300000011920929,
        "emitP95": 18,
        "domP50": 10.800000011920929,
        "domP95": 18.5
      },
      "heapMb": 5.521236419677734,
      "heapCode": 3.2269439697265625,
      "heapData": 1.8412361145019531,
      "pssTotalMb": 305.4326171875,
      "pssApp": 222.0830078125,
      "pssRenderer": 83.349609375,
      "relaunchReadyMs": 226.39999997615814,
      "relaunchHeapMb": 4.316108703613281,
      "relaunchHeapCode": 2.1385574340820312,
      "relaunchHeapData": 1.7938957214355469
    }
  },
  {
    "impl": "classic",
    "trial": 2,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.6000000238418579,
          "emitP95": 1,
          "domP50": 1.600000023841858,
          "domP95": 5.899999976158142
        },
        "setKeys": {
          "emitP50": 1,
          "emitP95": 3.699999988079071,
          "domP50": 2.199999988079071,
          "domP95": 5.199999988079071
        },
        "replace": {
          "emitP50": 0.5999999642372131,
          "emitP95": 0.9000000357627869,
          "domP50": 1.199999988079071,
          "domP95": 2
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.800000011920929,
          "lagP95": 1.2000000476837158,
          "endLag": 0.7000000476837158,
          "maxBacklog": 0
        },
        "heapMb": 3.544910430908203,
        "heapCode": 1.6991348266601562,
        "heapData": 1.4678230285644531,
        "pssTotalMb": 281.31640625,
        "pssApp": 208.7373046875,
        "pssRenderer": 72.5791015625
      },
      "500": {
        "setKey": {
          "emitP50": 0.699999988079071,
          "emitP95": 1.699999988079071,
          "domP50": 1.4000000357627869,
          "domP95": 5.699999988079071
        },
        "setKeys": {
          "emitP50": 1.300000011920929,
          "emitP95": 2.700000047683716,
          "domP50": 3.100000023841858,
          "domP95": 6.5
        },
        "replace": {
          "emitP50": 0.6000000238418579,
          "emitP95": 1.699999988079071,
          "domP50": 1.5,
          "domP95": 3.399999976158142
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.5999999642372131,
          "lagP95": 2.100000023841858,
          "endLag": 0.699999988079071,
          "maxBacklog": 0
        },
        "heapMb": 3.953411102294922,
        "heapCode": 1.7045364379882812,
        "heapData": 1.8571205139160156,
        "pssTotalMb": 284.8896484375,
        "pssApp": 209.8525390625,
        "pssRenderer": 75.037109375
      },
      "5000": {
        "setKey": {
          "emitP50": 3.199999988079071,
          "emitP95": 6,
          "domP50": 5,
          "domP95": 7.799999952316284
        },
        "setKeys": {
          "emitP50": 4.200000047683716,
          "emitP95": 6.200000047683716,
          "domP50": 5.800000011920929,
          "domP95": 10.899999976158142
        },
        "replace": {
          "emitP50": 0.5,
          "emitP95": 0.9000000357627869,
          "domP50": 2.5,
          "domP95": 5.600000023841858
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 4.599999964237213,
          "lagP95": 10.800000011920929,
          "endLag": 6.600000023841858,
          "maxBacklog": 0
        },
        "heapMb": 8.083381652832031,
        "heapCode": 1.8604393005371094,
        "heapData": 5.691188812255859,
        "pssTotalMb": 286.349609375,
        "pssApp": 206.9580078125,
        "pssRenderer": 79.3916015625
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.5999999642372131,
        "emitP95": 1.4000000357627869,
        "domP50": 1.0999999642372131,
        "domP95": 2.699999988079071
      },
      "edit_d4": {
        "emitP50": 0.7000000476837158,
        "emitP95": 1.800000011920929,
        "domP50": 1.4000000357627869,
        "domP95": 3.599999964237213
      },
      "edit_d10": {
        "emitP50": 1.399999976158142,
        "emitP95": 2.5,
        "domP50": 2.699999988079071,
        "domP95": 5.300000011920929
      },
      "loadCycle": {
        "emitP50": 0.7999999523162842,
        "emitP95": 35.30000001192093,
        "domP50": 0.7999999523162842,
        "domP95": 36.700000047683716
      },
      "step": {
        "emitP50": 0.6000000238418579,
        "emitP95": 1.5,
        "domP50": 1.100000023841858,
        "domP95": 3.200000047683716
      },
      "reset": {
        "emitP50": 0.800000011920929,
        "emitP95": 1.0999999642372131,
        "domP50": 0.800000011920929,
        "domP95": 2.099999964237213
      },
      "append100": {
        "emitP50": 0.8999999761581421,
        "emitP95": 3.600000023841858,
        "domP50": 1.9000000357627869,
        "domP95": 4
      },
      "heapMb": 3.9218978881835938,
      "heapCode": 1.9398078918457031,
      "heapData": 1.5997276306152344,
      "pssTotalMb": 285.623046875,
      "pssApp": 210.00390625,
      "pssRenderer": 75.619140625,
      "relaunchReadyMs": 152.80000001192093,
      "relaunchHeapMb": 3.3323898315429688,
      "relaunchHeapCode": 1.5467109680175781,
      "relaunchHeapData": 1.4118881225585938
    }
  },
  {
    "impl": "classic",
    "trial": 3,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.7999999523162842,
          "emitP95": 1.0999999642372131,
          "domP50": 1.5999999642372131,
          "domP95": 5
        },
        "setKeys": {
          "emitP50": 0.9000000357627869,
          "emitP95": 2.299999952316284,
          "domP50": 2.300000011920929,
          "domP95": 4.199999988079071
        },
        "replace": {
          "emitP50": 0.699999988079071,
          "emitP95": 1.2000000476837158,
          "domP50": 1.5,
          "domP95": 5.400000035762787
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.800000011920929,
          "lagP95": 1.2999999523162842,
          "endLag": 0.5,
          "maxBacklog": 0
        },
        "heapMb": 3.544910430908203,
        "heapCode": 1.6991348266601562,
        "heapData": 1.4678230285644531,
        "pssTotalMb": 281.6923828125,
        "pssApp": 209.2705078125,
        "pssRenderer": 72.421875
      },
      "500": {
        "setKey": {
          "emitP50": 0.6000000238418579,
          "emitP95": 1.899999976158142,
          "domP50": 1.2999999523162842,
          "domP95": 5.199999988079071
        },
        "setKeys": {
          "emitP50": 1.2999999523162842,
          "emitP95": 2.599999964237213,
          "domP50": 2.099999964237213,
          "domP95": 5.899999976158142
        },
        "replace": {
          "emitP50": 0.6000000238418579,
          "emitP95": 2.799999952316284,
          "domP50": 1.4000000357627869,
          "domP95": 5.200000047683716
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.5,
          "lagP95": 2.099999964237213,
          "endLag": 1.7999999523162842,
          "maxBacklog": 0
        },
        "heapMb": 3.953266143798828,
        "heapCode": 1.7043914794921875,
        "heapData": 1.8571205139160156,
        "pssTotalMb": 283.9130859375,
        "pssApp": 208.974609375,
        "pssRenderer": 74.9384765625
      },
      "5000": {
        "setKey": {
          "emitP50": 2.699999988079071,
          "emitP95": 5.399999976158142,
          "domP50": 4.099999964237213,
          "domP95": 8.399999976158142
        },
        "setKeys": {
          "emitP50": 4.300000011920929,
          "emitP95": 6.699999988079071,
          "domP50": 6.300000011920929,
          "domP95": 9.5
        },
        "replace": {
          "emitP50": 0.5999999642372131,
          "emitP95": 2.400000035762787,
          "domP50": 2,
          "domP95": 5.5
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 6,
          "lagP95": 12.199999988079071,
          "endLag": 8,
          "maxBacklog": 0
        },
        "heapMb": 7.9167022705078125,
        "heapCode": 1.698486328125,
        "heapData": 5.688091278076172,
        "pssTotalMb": 282.4716796875,
        "pssApp": 204.8359375,
        "pssRenderer": 77.6357421875
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.699999988079071,
        "emitP95": 1.199999988079071,
        "domP50": 1.9000000357627869,
        "domP95": 5
      },
      "edit_d4": {
        "emitP50": 0.8999999761581421,
        "emitP95": 1.800000011920929,
        "domP50": 1.600000023841858,
        "domP95": 3.400000035762787
      },
      "edit_d10": {
        "emitP50": 0.800000011920929,
        "emitP95": 1.899999976158142,
        "domP50": 1.4000000357627869,
        "domP95": 4.799999952316284
      },
      "loadCycle": {
        "emitP50": 1.5,
        "emitP95": 33.19999998807907,
        "domP50": 1.600000023841858,
        "domP95": 34.40000003576279
      },
      "step": {
        "emitP50": 0.6000000238418579,
        "emitP95": 1.300000011920929,
        "domP50": 1.300000011920929,
        "domP95": 2.5
      },
      "reset": {
        "emitP50": 0.699999988079071,
        "emitP95": 1,
        "domP50": 0.7999999523162842,
        "domP95": 1.399999976158142
      },
      "append100": {
        "emitP50": 1.0999999642372131,
        "emitP95": 2.299999952316284,
        "domP50": 2.300000011920929,
        "domP95": 4.099999964237213
      },
      "heapMb": 3.9218292236328125,
      "heapCode": 1.9397392272949219,
      "heapData": 1.5997276306152344,
      "pssTotalMb": 276.6787109375,
      "pssApp": 202.1494140625,
      "pssRenderer": 74.529296875,
      "relaunchReadyMs": 155.30000001192093,
      "relaunchHeapMb": 3.332111358642578,
      "relaunchHeapCode": 1.54644775390625,
      "relaunchHeapData": 1.4119300842285156
    }
  },
  {
    "impl": "sqlite",
    "trial": 3,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 10,
          "emitP95": 21.69999998807907,
          "domP50": 11.299999952316284,
          "domP95": 24.30000001192093
        },
        "setKeys": {
          "emitP50": 11.5,
          "emitP95": 14.899999976158142,
          "domP50": 12.599999964237213,
          "domP95": 16.69999998807907
        },
        "replace": {
          "emitP50": 7.699999988079071,
          "emitP95": 10.899999976158142,
          "domP50": 8.100000023841858,
          "domP95": 11.899999976158142
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 7.600000023841858,
          "lagP95": 10.699999988079071,
          "endLag": 10.699999988079071,
          "maxBacklog": 1
        },
        "heapMb": 5.08447265625,
        "heapCode": 3.05621337890625,
        "heapData": 1.5841407775878906,
        "pssTotalMb": 298.21484375,
        "pssApp": 217.8642578125,
        "pssRenderer": 80.3505859375,
        "control": {
          "emitP50": 7.900000035762787,
          "emitP95": 15.100000023841858,
          "domP50": 8.399999976158142,
          "domP95": 15.899999976158142
        },
        "fCommitP50": 7.900000035762787,
        "fCommitP95": 10.199999988079071
      },
      "500": {
        "setKey": {
          "emitP50": 11.099999964237213,
          "emitP95": 18.299999952316284,
          "domP50": 12.199999988079071,
          "domP95": 19.5
        },
        "setKeys": {
          "emitP50": 10.899999976158142,
          "emitP95": 17.5,
          "domP50": 11.699999988079071,
          "domP95": 18.80000001192093
        },
        "replace": {
          "emitP50": 10.800000011920929,
          "emitP95": 16.80000001192093,
          "domP50": 11.399999976158142,
          "domP95": 18.200000047683716
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 8.899999976158142,
          "lagP95": 12.699999988079071,
          "endLag": 10.5,
          "maxBacklog": 1
        },
        "heapMb": 5.575679779052734,
        "heapCode": 3.0782241821289062,
        "heapData": 2.0371017456054688,
        "pssTotalMb": 299.6005859375,
        "pssApp": 218.3955078125,
        "pssRenderer": 81.205078125,
        "control": {
          "emitP50": 7.600000023841858,
          "emitP95": 11.200000047683716,
          "domP50": 7.899999976158142,
          "domP95": 11.700000047683716
        },
        "fCommitP50": 6.099999964237213,
        "fCommitP95": 11.800000011920929
      },
      "5000": {
        "setKey": {
          "emitP50": 12.700000047683716,
          "emitP95": 19.69999998807907,
          "domP50": 13.200000047683716,
          "domP95": 20.30000001192093
        },
        "setKeys": {
          "emitP50": 12.699999988079071,
          "emitP95": 20,
          "domP50": 13.199999988079071,
          "domP95": 20.69999998807907
        },
        "replace": {
          "emitP50": 18.5,
          "emitP95": 24.80000001192093,
          "domP50": 18.900000035762787,
          "domP95": 25.5
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 13.800000011920929,
          "lagP95": 21.80000001192093,
          "endLag": 22.5,
          "maxBacklog": 1
        },
        "heapMb": 9.951274871826172,
        "heapCode": 3.119861602783203,
        "heapData": 6.228839874267578,
        "pssTotalMb": 294.576171875,
        "pssApp": 209.408203125,
        "pssRenderer": 85.16796875,
        "control": {
          "emitP50": 10.099999964237213,
          "emitP95": 16,
          "domP50": 10.399999976158142,
          "domP95": 16.5
        },
        "fCommitP50": 9.899999976158142,
        "fCommitP95": 12.699999988079071
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 10.800000011920929,
        "emitP95": 23,
        "domP50": 12,
        "domP95": 25.400000035762787
      },
      "edit_d4": {
        "emitP50": 10.100000023841858,
        "emitP95": 13,
        "domP50": 10.699999988079071,
        "domP95": 14.100000023841858
      },
      "edit_d10": {
        "emitP50": 10.600000023841858,
        "emitP95": 13.600000023841858,
        "domP50": 11.5,
        "domP95": 14.699999988079071
      },
      "loadCycle": {
        "emitP50": 19.299999952316284,
        "emitP95": 59.40000003576279,
        "domP50": 19.799999952316284,
        "domP95": 60.40000003576279
      },
      "step": {
        "emitP50": 7.399999976158142,
        "emitP95": 11.199999988079071,
        "domP50": 8.300000011920929,
        "domP95": 12.5
      },
      "reset": {
        "emitP50": 16.399999976158142,
        "emitP95": 30.899999976158142,
        "domP50": 16.399999976158142,
        "domP95": 30.899999976158142
      },
      "append100": {
        "emitP50": 11.699999988079071,
        "emitP95": 15.899999976158142,
        "domP50": 12,
        "domP95": 16.5
      },
      "control": {
        "emitP50": 9.900000035762787,
        "emitP95": 17.200000047683716,
        "domP50": 10.299999952316284,
        "domP95": 17.700000047683716
      },
      "heapMb": 5.521434783935547,
      "heapCode": 3.2281112670898438,
      "heapData": 1.8406486511230469,
      "pssTotalMb": 300.4921875,
      "pssApp": 217.37109375,
      "pssRenderer": 83.12109375,
      "relaunchReadyMs": 204.20000004768372,
      "relaunchHeapMb": 4.316761016845703,
      "relaunchHeapCode": 2.1387100219726562,
      "relaunchHeapData": 1.7943038940429688
    }
  },
  {
    "impl": "sqlite",
    "trial": 4,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 8,
          "emitP95": 16,
          "domP50": 8.800000011920929,
          "domP95": 17.100000023841858
        },
        "setKeys": {
          "emitP50": 11.800000011920929,
          "emitP95": 20.600000023841858,
          "domP50": 12.300000011920929,
          "domP95": 21.900000035762787
        },
        "replace": {
          "emitP50": 8.799999952316284,
          "emitP95": 13.300000011920929,
          "domP50": 10,
          "domP95": 14.599999964237213
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 7.700000047683716,
          "lagP95": 10.900000035762787,
          "endLag": 9.300000011920929,
          "maxBacklog": 1
        },
        "heapMb": 5.077579498291016,
        "heapCode": 3.0498046875,
        "heapData": 1.5837936401367188,
        "pssTotalMb": 300.498046875,
        "pssApp": 220.3515625,
        "pssRenderer": 80.146484375,
        "control": {
          "emitP50": 7.700000047683716,
          "emitP95": 11,
          "domP50": 8.100000023841858,
          "domP95": 11.5
        },
        "fCommitP50": 3.800000011920929,
        "fCommitP95": 6
      },
      "500": {
        "setKey": {
          "emitP50": 11.400000035762787,
          "emitP95": 16.599999964237213,
          "domP50": 12.800000011920929,
          "domP95": 19.19999998807907
        },
        "setKeys": {
          "emitP50": 14.199999988079071,
          "emitP95": 18.100000023841858,
          "domP50": 15.199999988079071,
          "domP95": 19.600000023841858
        },
        "replace": {
          "emitP50": 12.199999988079071,
          "emitP95": 17.799999952316284,
          "domP50": 13.399999976158142,
          "domP95": 18.599999964237213
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 8.699999988079071,
          "lagP95": 13.199999988079071,
          "endLag": 8.600000023841858,
          "maxBacklog": 1
        },
        "heapMb": 5.579124450683594,
        "heapCode": 3.0825157165527344,
        "heapData": 2.035785675048828,
        "pssTotalMb": 300.474609375,
        "pssApp": 219.15625,
        "pssRenderer": 81.318359375,
        "control": {
          "emitP50": 11,
          "emitP95": 21.200000047683716,
          "domP50": 11.5,
          "domP95": 21.80000001192093
        },
        "fCommitP50": 7.800000011920929,
        "fCommitP95": 10
      },
      "5000": {
        "setKey": {
          "emitP50": 12.100000023841858,
          "emitP95": 22.19999998807907,
          "domP50": 12.899999976158142,
          "domP95": 23.30000001192093
        },
        "setKeys": {
          "emitP50": 11.5,
          "emitP95": 16.899999976158142,
          "domP50": 11.899999976158142,
          "domP95": 17.69999998807907
        },
        "replace": {
          "emitP50": 15.399999976158142,
          "emitP95": 21.80000001192093,
          "domP50": 16,
          "domP95": 22.400000035762787
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 13.5,
          "lagP95": 21.80000001192093,
          "endLag": 10.400000035762787,
          "maxBacklog": 1
        },
        "heapMb": 9.958297729492188,
        "heapCode": 3.1259994506835938,
        "heapData": 6.229942321777344,
        "pssTotalMb": 294.6630859375,
        "pssApp": 209.7431640625,
        "pssRenderer": 84.919921875,
        "control": {
          "emitP50": 9.299999952316284,
          "emitP95": 13.199999988079071,
          "domP50": 9.799999952316284,
          "domP95": 13.699999988079071
        },
        "fCommitP50": 7.399999976158142,
        "fCommitP95": 9.199999988079071
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 10.399999976158142,
        "emitP95": 17.5,
        "domP50": 11.899999976158142,
        "domP95": 19.400000035762787
      },
      "edit_d4": {
        "emitP50": 10.800000011920929,
        "emitP95": 13.199999988079071,
        "domP50": 11.5,
        "domP95": 14.300000011920929
      },
      "edit_d10": {
        "emitP50": 9.199999988079071,
        "emitP95": 13.099999964237213,
        "domP50": 10.300000011920929,
        "domP95": 14
      },
      "loadCycle": {
        "emitP50": 20.100000023841858,
        "emitP95": 58.80000001192093,
        "domP50": 21,
        "domP95": 59.89999997615814
      },
      "step": {
        "emitP50": 8.399999976158142,
        "emitP95": 11.5,
        "domP50": 9,
        "domP95": 12.800000011920929
      },
      "reset": {
        "emitP50": 18.799999952316284,
        "emitP95": 40,
        "domP50": 18.799999952316284,
        "domP95": 41.30000001192093
      },
      "append100": {
        "emitP50": 13.699999988079071,
        "emitP95": 20,
        "domP50": 14,
        "domP95": 20.30000001192093
      },
      "control": {
        "emitP50": 11,
        "emitP95": 25.399999976158142,
        "domP50": 11.5,
        "domP95": 25.899999976158142
      },
      "heapMb": 5.520107269287109,
      "heapCode": 3.227161407470703,
      "heapData": 1.8401336669921875,
      "pssTotalMb": 304.8720703125,
      "pssApp": 222.185546875,
      "pssRenderer": 82.6865234375,
      "relaunchReadyMs": 211.0999999642372,
      "relaunchHeapMb": 4.316394805908203,
      "relaunchHeapCode": 2.1385955810546875,
      "relaunchHeapData": 1.7940406799316406
    }
  },
  {
    "impl": "classic",
    "trial": 4,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.6000000238418579,
          "emitP95": 1.0999999642372131,
          "domP50": 1.100000023841858,
          "domP95": 4.899999976158142
        },
        "setKeys": {
          "emitP50": 1.100000023841858,
          "emitP95": 3.5,
          "domP50": 2.400000035762787,
          "domP95": 4.099999964237213
        },
        "replace": {
          "emitP50": 0.5999999642372131,
          "emitP95": 1.2999999523162842,
          "domP50": 1.399999976158142,
          "domP95": 2.5
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.8999999761581421,
          "lagP95": 1.5,
          "endLag": 1.199999988079071,
          "maxBacklog": 0
        },
        "heapMb": 3.7000083923339844,
        "heapCode": 1.8500518798828125,
        "heapData": 1.4709205627441406,
        "pssTotalMb": 287.7529296875,
        "pssApp": 213.0498046875,
        "pssRenderer": 74.703125
      },
      "500": {
        "setKey": {
          "emitP50": 0.8999999761581421,
          "emitP95": 2,
          "domP50": 2.300000011920929,
          "domP95": 5.400000035762787
        },
        "setKeys": {
          "emitP50": 1.0999999642372131,
          "emitP95": 2,
          "domP50": 2.100000023841858,
          "domP95": 5.300000011920929
        },
        "replace": {
          "emitP50": 0.699999988079071,
          "emitP95": 1.699999988079071,
          "domP50": 1.600000023841858,
          "domP95": 5.900000035762787
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.5999999642372131,
          "lagP95": 2.200000047683716,
          "endLag": 1.600000023841858,
          "maxBacklog": 0
        },
        "heapMb": 3.953105926513672,
        "heapCode": 1.7042350769042969,
        "heapData": 1.8571205139160156,
        "pssTotalMb": 284.6669921875,
        "pssApp": 209.392578125,
        "pssRenderer": 75.2744140625
      },
      "5000": {
        "setKey": {
          "emitP50": 3,
          "emitP95": 6.099999964237213,
          "domP50": 5.399999976158142,
          "domP95": 8.5
        },
        "setKeys": {
          "emitP50": 3.600000023841858,
          "emitP95": 6,
          "domP50": 5,
          "domP95": 10.700000047683716
        },
        "replace": {
          "emitP50": 0.5999999642372131,
          "emitP95": 2.800000011920929,
          "domP50": 2.699999988079071,
          "domP95": 4.100000023841858
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 6.100000023841858,
          "lagP95": 11.900000035762787,
          "endLag": 7.5,
          "maxBacklog": 0
        },
        "heapMb": 8.083450317382812,
        "heapCode": 1.8607749938964844,
        "heapData": 5.691188812255859,
        "pssTotalMb": 285.5751953125,
        "pssApp": 206.103515625,
        "pssRenderer": 79.4716796875
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.800000011920929,
        "emitP95": 1.300000011920929,
        "domP50": 1.699999988079071,
        "domP95": 5.300000011920929
      },
      "edit_d4": {
        "emitP50": 0.8999999761581421,
        "emitP95": 1.800000011920929,
        "domP50": 1.600000023841858,
        "domP95": 4.199999988079071
      },
      "edit_d10": {
        "emitP50": 1.0999999642372131,
        "emitP95": 1.600000023841858,
        "domP50": 2.199999988079071,
        "domP95": 5.399999976158142
      },
      "loadCycle": {
        "emitP50": 0.800000011920929,
        "emitP95": 32.89999997615814,
        "domP50": 1.100000023841858,
        "domP95": 33.799999952316284
      },
      "step": {
        "emitP50": 0.699999988079071,
        "emitP95": 1.4000000357627869,
        "domP50": 1.300000011920929,
        "domP95": 2.800000011920929
      },
      "reset": {
        "emitP50": 1,
        "emitP95": 1.5,
        "domP50": 1,
        "domP95": 2.599999964237213
      },
      "append100": {
        "emitP50": 0.8999999761581421,
        "emitP95": 1.4000000357627869,
        "domP50": 1.699999988079071,
        "domP95": 5
      },
      "heapMb": 3.9236831665039062,
      "heapCode": 1.9414901733398438,
      "heapData": 1.5997276306152344,
      "pssTotalMb": 285.771484375,
      "pssApp": 209.5556640625,
      "pssRenderer": 76.2158203125,
      "relaunchReadyMs": 158.30000001192093,
      "relaunchHeapMb": 3.2390289306640625,
      "relaunchHeapCode": 1.462158203125,
      "relaunchHeapData": 1.40936279296875
    }
  },
  {
    "impl": "classic",
    "trial": 5,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.5999999642372131,
          "emitP95": 1.199999988079071,
          "domP50": 1.199999988079071,
          "domP95": 2.5
        },
        "setKeys": {
          "emitP50": 0.7999999523162842,
          "emitP95": 1.5,
          "domP50": 1.5,
          "domP95": 5.300000011920929
        },
        "replace": {
          "emitP50": 0.800000011920929,
          "emitP95": 2,
          "domP50": 1.7999999523162842,
          "domP95": 5.5
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.800000011920929,
          "lagP95": 1.300000011920929,
          "endLag": 1,
          "maxBacklog": 0
        },
        "heapMb": 3.7115097045898438,
        "heapCode": 1.8611335754394531,
        "heapData": 1.4709205627441406,
        "pssTotalMb": 286.5380859375,
        "pssApp": 211.8017578125,
        "pssRenderer": 74.736328125
      },
      "500": {
        "setKey": {
          "emitP50": 0.800000011920929,
          "emitP95": 1.699999988079071,
          "domP50": 1.4000000357627869,
          "domP95": 3
        },
        "setKeys": {
          "emitP50": 0.9000000357627869,
          "emitP95": 3.100000023841858,
          "domP50": 1.600000023841858,
          "domP95": 7.300000011920929
        },
        "replace": {
          "emitP50": 0.5999999642372131,
          "emitP95": 1.0999999642372131,
          "domP50": 1.399999976158142,
          "domP95": 5
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.5,
          "lagP95": 2.100000023841858,
          "endLag": 1.5,
          "maxBacklog": 0
        },
        "heapMb": 4.118762969970703,
        "heapCode": 1.8653602600097656,
        "heapData": 1.8602180480957031,
        "pssTotalMb": 288.494140625,
        "pssApp": 211.064453125,
        "pssRenderer": 77.4296875
      },
      "5000": {
        "setKey": {
          "emitP50": 2.899999976158142,
          "emitP95": 7.100000023841858,
          "domP50": 6.199999988079071,
          "domP95": 9
        },
        "setKeys": {
          "emitP50": 4.900000035762787,
          "emitP95": 6.800000011920929,
          "domP50": 6.699999988079071,
          "domP95": 10
        },
        "replace": {
          "emitP50": 0.5,
          "emitP95": 2.099999964237213,
          "domP50": 2.400000035762787,
          "domP95": 6.800000011920929
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 4.600000023841858,
          "lagP95": 10.100000023841858,
          "endLag": 5,
          "maxBacklog": 0
        },
        "heapMb": 7.916751861572266,
        "heapCode": 1.6985359191894531,
        "heapData": 5.688091278076172,
        "pssTotalMb": 280.8330078125,
        "pssApp": 203.552734375,
        "pssRenderer": 77.2802734375
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.6000000238418579,
        "emitP95": 1.199999988079071,
        "domP50": 1.600000023841858,
        "domP95": 4.800000011920929
      },
      "edit_d4": {
        "emitP50": 1.199999988079071,
        "emitP95": 2.299999952316284,
        "domP50": 2.700000047683716,
        "domP95": 4.600000023841858
      },
      "edit_d10": {
        "emitP50": 1.100000023841858,
        "emitP95": 2.100000023841858,
        "domP50": 2.300000011920929,
        "domP95": 4.199999988079071
      },
      "loadCycle": {
        "emitP50": 1.300000011920929,
        "emitP95": 33,
        "domP50": 1.399999976158142,
        "domP95": 34.200000047683716
      },
      "step": {
        "emitP50": 0.7999999523162842,
        "emitP95": 1.5,
        "domP50": 1.7000000476837158,
        "domP95": 3.799999952316284
      },
      "reset": {
        "emitP50": 1,
        "emitP95": 1.5,
        "domP50": 1,
        "domP95": 2.5
      },
      "append100": {
        "emitP50": 1,
        "emitP95": 2.399999976158142,
        "domP50": 1.7999999523162842,
        "domP95": 3.899999976158142
      },
      "heapMb": 3.9236831665039062,
      "heapCode": 1.9414901733398438,
      "heapData": 1.5997276306152344,
      "pssTotalMb": 284.966796875,
      "pssApp": 209.5087890625,
      "pssRenderer": 75.4580078125,
      "relaunchReadyMs": 148.4000000357628,
      "relaunchHeapMb": 3.3324317932128906,
      "relaunchHeapCode": 1.5466804504394531,
      "relaunchHeapData": 1.4119606018066406
    }
  },
  {
    "impl": "sqlite",
    "trial": 5,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 9.600000023841858,
          "emitP95": 20.600000023841858,
          "domP50": 11.100000023841858,
          "domP95": 22.100000023841858
        },
        "setKeys": {
          "emitP50": 11.399999976158142,
          "emitP95": 17.19999998807907,
          "domP50": 12.800000011920929,
          "domP95": 18.80000001192093
        },
        "replace": {
          "emitP50": 11.199999988079071,
          "emitP95": 12.199999988079071,
          "domP50": 12.099999964237213,
          "domP95": 13.900000035762787
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 8.800000011920929,
          "lagP95": 12.5,
          "endLag": 8.399999976158142,
          "maxBacklog": 1
        },
        "heapMb": 5.082572937011719,
        "heapCode": 3.054698944091797,
        "heapData": 1.5841026306152344,
        "pssTotalMb": 297.982421875,
        "pssApp": 217.3515625,
        "pssRenderer": 80.630859375,
        "control": {
          "emitP50": 7.099999964237213,
          "emitP95": 11.699999988079071,
          "domP50": 7.400000035762787,
          "domP95": 12.300000011920929
        },
        "fCommitP50": 3.800000011920929,
        "fCommitP95": 4.400000035762787
      },
      "500": {
        "setKey": {
          "emitP50": 12.600000023841858,
          "emitP95": 17.400000035762787,
          "domP50": 13.800000011920929,
          "domP95": 19.30000001192093
        },
        "setKeys": {
          "emitP50": 13.399999976158142,
          "emitP95": 15.899999976158142,
          "domP50": 14,
          "domP95": 17.5
        },
        "replace": {
          "emitP50": 12.300000011920929,
          "emitP95": 16.100000023841858,
          "domP50": 13.699999988079071,
          "domP95": 17
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 8.300000011920929,
          "lagP95": 13.199999988079071,
          "endLag": 7.799999952316284,
          "maxBacklog": 1
        },
        "heapMb": 5.570472717285156,
        "heapCode": 3.074371337890625,
        "heapData": 2.0357818603515625,
        "pssTotalMb": 299.4912109375,
        "pssApp": 218.369140625,
        "pssRenderer": 81.1220703125,
        "control": {
          "emitP50": 10.899999976158142,
          "emitP95": 20.600000023841858,
          "domP50": 11.5,
          "domP95": 21.400000035762787
        },
        "fCommitP50": 7.800000011920929,
        "fCommitP95": 9.599999964237213
      },
      "5000": {
        "setKey": {
          "emitP50": 11.700000047683716,
          "emitP95": 23.5,
          "domP50": 12.5,
          "domP95": 25.099999964237213
        },
        "setKeys": {
          "emitP50": 12.400000035762787,
          "emitP95": 15.200000047683716,
          "domP50": 12.800000011920929,
          "domP95": 16.100000023841858
        },
        "replace": {
          "emitP50": 15.5,
          "emitP95": 23.19999998807907,
          "domP50": 16,
          "domP95": 23.599999964237213
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 14.399999976158142,
          "lagP95": 21.5,
          "endLag": 18.400000035762787,
          "maxBacklog": 1
        },
        "heapMb": 9.950828552246094,
        "heapCode": 3.1195831298828125,
        "heapData": 6.228839874267578,
        "pssTotalMb": 295.2724609375,
        "pssApp": 209.470703125,
        "pssRenderer": 85.8017578125,
        "control": {
          "emitP50": 10.800000011920929,
          "emitP95": 15.899999976158142,
          "domP50": 11.600000023841858,
          "domP95": 16.5
        },
        "fCommitP50": 6.899999976158142,
        "fCommitP95": 8
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 11.099999964237213,
        "emitP95": 21.899999976158142,
        "domP50": 11.899999976158142,
        "domP95": 23.5
      },
      "edit_d4": {
        "emitP50": 12,
        "emitP95": 15.800000011920929,
        "domP50": 13.099999964237213,
        "domP95": 17
      },
      "edit_d10": {
        "emitP50": 8.800000011920929,
        "emitP95": 13.5,
        "domP50": 9.699999988079071,
        "domP95": 14.900000035762787
      },
      "loadCycle": {
        "emitP50": 25,
        "emitP95": 56.69999998807907,
        "domP50": 25.900000035762787,
        "domP95": 57.90000003576279
      },
      "step": {
        "emitP50": 8,
        "emitP95": 11.400000035762787,
        "domP50": 8.600000023841858,
        "domP95": 12.700000047683716
      },
      "reset": {
        "emitP50": 27,
        "emitP95": 38,
        "domP50": 27,
        "domP95": 38.10000002384186
      },
      "append100": {
        "emitP50": 15.5,
        "emitP95": 18.599999964237213,
        "domP50": 15.799999952316284,
        "domP95": 19.19999998807907
      },
      "control": {
        "emitP50": 8.100000023841858,
        "emitP95": 12,
        "domP50": 8.400000035762787,
        "domP95": 12.5
      },
      "heapMb": 5.5199432373046875,
      "heapCode": 3.2271041870117188,
      "heapData": 1.8401527404785156,
      "pssTotalMb": 306.0478515625,
      "pssApp": 223.0048828125,
      "pssRenderer": 83.04296875,
      "relaunchReadyMs": 190.89999997615814,
      "relaunchHeapMb": 4.3167877197265625,
      "relaunchHeapCode": 2.1386947631835938,
      "relaunchHeapData": 1.7943153381347656
    }
  }
]
```
</details>
