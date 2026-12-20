# Phase 16 shapes — flat objects & hybrid workflow (2026-12-20)

Measured alone on `Pixel 6` (ADR-0091). Relative verdicts come from alternating classic/sqlite trials; the library and harness are the current working tree.

- **Workloads:** `projects/harness/src/app/state/shapes.ts`, measured through `window.__shapes`.
  - **Flat:** K top-level keys (50 / 500 / 5000).
  - **Workflow:** form nested to depth 10, status/loading, steps, events log, drafts.
- **Timings:** emit is dispatch → selector emits the new value; dom is dispatch → text in the DOM; p50/p95 are per trial, then mean ± SD across 5 trials.
- **Burst:** 30 dispatches/s for 3 s into one key.
- **Commit floor:** F_commit (raw durable single-row commit, same session) p50 8.16 ms, p95 14.37 ms.
- **Verdicts:**
  - PASS: sqlite ≤ classic + SD.
  - PLATFORM-BOUND (latency, ADR-0093): excess ≤ classic SD + same-session store-free commit+render control × commits + sqlite SD.
  - CODE-BOUND (heap, ADR-0067 method): excess ≤ classic SD + V8 code-space difference, with store data at parity.
  - PLATFORM-BOUND (PSS, ADR-0070 method): excess ≤ classic SD + empty-plugin baseline + sqlite SD.
  - FAIL: everything else.

**Acceptance:** PASS 0 / PLATFORM-BOUND 54 / CODE-BOUND 0 / FAIL 32

| Group | Metric | Classic mean ± SD | SQLite mean ± SD | Ratio | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| flat | 50.setKey.emitP50 | 0.60 ± 0.14 | 10.16 ± 0.66 | 16.9× | FAIL | allow 9.1 (control emitP50 8.3×1) |
| flat | 50.setKey.emitP95 | 1.22 ± 0.18 | 18.58 ± 3.94 | 15.2× | FAIL | allow 17.2 (control emitP95 13.1×1) |
| flat | 50.setKey.domP50 | 1.62 ± 0.33 | 11.18 ± 0.83 | 6.9× | PLATFORM-BOUND | allow 10.0 (control domP50 8.8×1) |
| flat | 50.setKey.domP95 | 4.34 ± 1.25 | 20.18 ± 3.97 | 4.6× | PLATFORM-BOUND | allow 18.8 (control domP95 13.6×1) |
| flat | 50.setKeys.emitP50 | 0.72 ± 0.08 | 11.00 ± 1.26 | 15.3× | FAIL | allow 9.6 (control emitP50 8.3×1) |
| flat | 50.setKeys.emitP95 | 1.98 ± 0.58 | 15.50 ± 0.86 | 7.8× | PLATFORM-BOUND | allow 14.5 (control emitP95 13.1×1) |
| flat | 50.setKeys.domP50 | 1.44 ± 0.13 | 11.78 ± 1.42 | 8.2× | PLATFORM-BOUND | allow 10.4 (control domP50 8.8×1) |
| flat | 50.setKeys.domP95 | 4.78 ± 1.15 | 16.52 ± 0.92 | 3.5× | PLATFORM-BOUND | allow 15.7 (control domP95 13.6×1) |
| flat | 50.replace.emitP50 | 0.72 ± 0.08 | 10.10 ± 1.02 | 14.0× | PLATFORM-BOUND | allow 9.4 (control emitP50 8.3×1) |
| flat | 50.replace.emitP95 | 1.64 ± 0.26 | 13.56 ± 0.97 | 8.3× | PLATFORM-BOUND | allow 14.3 (control emitP95 13.1×1) |
| flat | 50.replace.domP50 | 1.66 ± 0.32 | 11.06 ± 0.98 | 6.7× | PLATFORM-BOUND | allow 10.1 (control domP50 8.8×1) |
| flat | 50.replace.domP95 | 4.46 ± 1.05 | 14.92 ± 1.16 | 3.3× | PLATFORM-BOUND | allow 15.8 (control domP95 13.6×1) |
| flat | 50.burst.lagP50 | 0.80 ± 0.00 | 8.98 ± 0.54 | 11.2× | PLATFORM-BOUND | allow 8.8 (control emitP50 8.3×1) |
| flat | 50.burst.lagP95 | 1.34 ± 0.05 | 11.80 ± 0.55 | 8.8× | PLATFORM-BOUND | allow 13.7 (control emitP95 13.1×1) |
| flat | 50.burst.endLag | 0.74 ± 0.30 | 8.44 ± 1.63 | 11.4× | PLATFORM-BOUND | allow 10.2 (control emitP50 8.3×1) |
| flat | 50.burst.maxBacklog | 0.00 ± 0.00 | 1.00 ± 0.00 | 1000000000.0× | FAIL |  |
| flat | 50.heapMb | 3.59 ± 0.12 | 5.08 ± 0.00 | 1.4× | FAIL | code +1.31 MB; data 1.47 -> 1.58 MB |
| flat | 50.pssTotalMb | 278.46 ± 2.66 | 293.78 ± 2.10 | 1.1× | FAIL | allow 7.5 (plugin baseline 2.8 MB) |
| flat | 500.setKey.emitP50 | 0.84 ± 0.15 | 10.70 ± 0.60 | 12.7× | FAIL | allow 9.4 (control emitP50 8.6×1) |
| flat | 500.setKey.emitP95 | 1.82 ± 0.36 | 16.10 ± 2.21 | 8.8× | PLATFORM-BOUND | allow 17.4 (control emitP95 14.9×1) |
| flat | 500.setKey.domP50 | 1.78 ± 0.33 | 11.58 ± 0.56 | 6.5× | PLATFORM-BOUND | allow 10.0 (control domP50 9.1×1) |
| flat | 500.setKey.domP95 | 4.84 ± 0.92 | 17.76 ± 2.97 | 3.7× | PLATFORM-BOUND | allow 19.3 (control domP95 15.4×1) |
| flat | 500.setKeys.emitP50 | 1.18 ± 0.13 | 12.74 ± 1.20 | 10.8× | FAIL | allow 9.9 (control emitP50 8.6×1) |
| flat | 500.setKeys.emitP95 | 2.36 ± 0.11 | 17.64 ± 1.74 | 7.5× | PLATFORM-BOUND | allow 16.7 (control emitP95 14.9×1) |
| flat | 500.setKeys.domP50 | 2.08 ± 0.22 | 13.56 ± 1.38 | 6.5× | FAIL | allow 10.7 (control domP50 9.1×1) |
| flat | 500.setKeys.domP95 | 4.60 ± 0.64 | 18.98 ± 1.83 | 4.1× | PLATFORM-BOUND | allow 17.8 (control domP95 15.4×1) |
| flat | 500.replace.emitP50 | 0.74 ± 0.15 | 12.02 ± 1.31 | 16.2× | FAIL | allow 10.1 (control emitP50 8.6×1) |
| flat | 500.replace.emitP95 | 1.40 ± 0.22 | 17.46 ± 0.60 | 12.5× | FAIL | allow 15.7 (control emitP95 14.9×1) |
| flat | 500.replace.domP50 | 1.92 ± 0.45 | 12.84 ± 1.21 | 6.7× | FAIL | allow 10.7 (control domP50 9.1×1) |
| flat | 500.replace.domP95 | 5.16 ± 0.47 | 18.76 ± 0.66 | 3.6× | PLATFORM-BOUND | allow 16.5 (control domP95 15.4×1) |
| flat | 500.burst.lagP50 | 1.54 ± 0.05 | 9.58 ± 0.29 | 6.2× | PLATFORM-BOUND | allow 9.0 (control emitP50 8.6×1) |
| flat | 500.burst.lagP95 | 2.32 ± 0.11 | 13.00 ± 0.45 | 5.6× | PLATFORM-BOUND | allow 15.4 (control emitP95 14.9×1) |
| flat | 500.burst.endLag | 1.72 ± 0.23 | 9.68 ± 2.87 | 5.6× | PLATFORM-BOUND | allow 11.7 (control emitP50 8.6×1) |
| flat | 500.burst.maxBacklog | 0.00 ± 0.00 | 1.00 ± 0.00 | 1000000000.0× | FAIL |  |
| flat | 500.heapMb | 4.02 ± 0.09 | 5.57 ± 0.00 | 1.4× | FAIL | code +1.31 MB; data 1.86 -> 2.04 MB |
| flat | 500.pssTotalMb | 280.84 ± 2.36 | 295.40 ± 0.71 | 1.1× | FAIL | allow 5.8 (plugin baseline 2.8 MB) |
| flat | 5000.setKey.emitP50 | 3.02 ± 0.46 | 12.88 ± 1.19 | 4.3× | PLATFORM-BOUND | allow 11.0 (control emitP50 9.4×1) |
| flat | 5000.setKey.emitP95 | 5.86 ± 0.46 | 23.38 ± 4.98 | 4.0× | PLATFORM-BOUND | allow 23.6 (control emitP95 18.2×1) |
| flat | 5000.setKey.domP50 | 5.32 ± 0.47 | 13.50 ± 1.26 | 2.5× | PLATFORM-BOUND | allow 11.6 (control domP50 9.9×1) |
| flat | 5000.setKey.domP95 | 9.36 ± 1.42 | 24.60 ± 5.65 | 2.6× | PLATFORM-BOUND | allow 26.1 (control domP95 19.0×1) |
| flat | 5000.setKeys.emitP50 | 4.24 ± 0.18 | 13.64 ± 2.11 | 3.2× | PLATFORM-BOUND | allow 11.6 (control emitP50 9.4×1) |
| flat | 5000.setKeys.emitP95 | 6.46 ± 0.61 | 20.42 ± 1.68 | 3.2× | PLATFORM-BOUND | allow 20.5 (control emitP95 18.2×1) |
| flat | 5000.setKeys.domP50 | 6.12 ± 0.22 | 14.14 ± 2.15 | 2.3× | PLATFORM-BOUND | allow 12.2 (control domP50 9.9×1) |
| flat | 5000.setKeys.domP95 | 10.26 ± 0.57 | 21.04 ± 1.77 | 2.1× | PLATFORM-BOUND | allow 21.4 (control domP95 19.0×1) |
| flat | 5000.replace.emitP50 | 0.52 ± 0.04 | 15.66 ± 1.83 | 30.1× | FAIL | allow 11.2 (control emitP50 9.4×1) |
| flat | 5000.replace.emitP95 | 1.62 ± 0.66 | 23.00 ± 2.12 | 14.2× | FAIL | allow 21.0 (control emitP95 18.2×1) |
| flat | 5000.replace.domP50 | 2.12 ± 0.19 | 16.14 ± 1.88 | 7.6× | FAIL | allow 11.9 (control domP50 9.9×1) |
| flat | 5000.replace.domP95 | 5.28 ± 1.01 | 23.62 ± 2.11 | 4.5× | PLATFORM-BOUND | allow 22.2 (control domP95 19.0×1) |
| flat | 5000.burst.lagP50 | 5.18 ± 0.83 | 13.50 ± 0.33 | 2.6× | PLATFORM-BOUND | allow 10.5 (control emitP50 9.4×1) |
| flat | 5000.burst.lagP95 | 10.64 ± 0.64 | 21.48 ± 0.63 | 2.0× | PLATFORM-BOUND | allow 19.5 (control emitP95 18.2×1) |
| flat | 5000.burst.endLag | 5.96 ± 3.17 | 11.78 ± 1.48 | 2.0× | PLATFORM-BOUND | allow 14.0 (control emitP50 9.4×1) |
| flat | 5000.burst.maxBacklog | 0.00 ± 0.00 | 1.00 ± 0.00 | 1000000000.0× | FAIL |  |
| flat | 5000.heapMb | 7.92 ± 0.00 | 9.96 ± 0.00 | 1.3× | FAIL | code +1.43 MB; data 5.69 -> 6.23 MB |
| flat | 5000.pssTotalMb | 276.61 ± 0.70 | 289.75 ± 0.89 | 1.0× | FAIL | allow 4.4 (plugin baseline 2.8 MB) |
| workflow | edit_d1.emitP50 | 0.66 ± 0.09 | 10.38 ± 0.52 | 15.7× | PLATFORM-BOUND | allow 10.9 (control emitP50 10.3×1) |
| workflow | edit_d1.emitP95 | 1.26 ± 0.11 | 19.82 ± 1.54 | 15.7× | FAIL | allow 18.1 (control emitP95 16.4×1) |
| workflow | edit_d1.domP50 | 1.70 ± 0.14 | 11.20 ± 0.31 | 6.6× | PLATFORM-BOUND | allow 11.2 (control domP50 10.7×1) |
| workflow | edit_d1.domP95 | 5.22 ± 0.23 | 21.72 ± 1.61 | 4.2× | PLATFORM-BOUND | allow 19.0 (control domP95 17.2×1) |
| workflow | edit_d4.emitP50 | 0.84 ± 0.05 | 9.66 ± 1.80 | 11.5× | PLATFORM-BOUND | allow 12.2 (control emitP50 10.3×1) |
| workflow | edit_d4.emitP95 | 1.92 ± 0.26 | 13.34 ± 1.22 | 6.9× | PLATFORM-BOUND | allow 17.9 (control emitP95 16.4×1) |
| workflow | edit_d4.domP50 | 1.78 ± 0.31 | 10.50 ± 1.92 | 5.9× | PLATFORM-BOUND | allow 12.9 (control domP50 10.7×1) |
| workflow | edit_d4.domP95 | 4.52 ± 0.69 | 14.68 ± 1.41 | 3.2× | PLATFORM-BOUND | allow 19.3 (control domP95 17.2×1) |
| workflow | edit_d10.emitP50 | 0.94 ± 0.11 | 10.16 ± 1.22 | 10.8× | PLATFORM-BOUND | allow 11.7 (control emitP50 10.3×1) |
| workflow | edit_d10.emitP95 | 2.02 ± 0.26 | 13.72 ± 1.11 | 6.8× | PLATFORM-BOUND | allow 17.8 (control emitP95 16.4×1) |
| workflow | edit_d10.domP50 | 1.96 ± 0.43 | 11.26 ± 1.28 | 5.7× | PLATFORM-BOUND | allow 12.4 (control domP50 10.7×1) |
| workflow | edit_d10.domP95 | 4.44 ± 0.71 | 14.78 ± 1.39 | 3.3× | PLATFORM-BOUND | allow 19.3 (control domP95 17.2×1) |
| workflow | loadCycle.emitP50 | 6.74 ± 7.54 | 18.58 ± 4.33 | 2.8× | PLATFORM-BOUND | allow 32.5 (control emitP50 10.3×2) |
| workflow | loadCycle.emitP95 | 33.78 ± 1.04 | 53.42 ± 5.76 | 1.6× | PLATFORM-BOUND | allow 39.7 (control emitP95 16.4×2) |
| workflow | loadCycle.domP50 | 7.40 ± 7.92 | 19.16 ± 4.55 | 2.6× | PLATFORM-BOUND | allow 33.9 (control domP50 10.7×2) |
| workflow | loadCycle.domP95 | 34.78 ± 1.11 | 54.42 ± 5.83 | 1.6× | PLATFORM-BOUND | allow 41.3 (control domP95 17.2×2) |
| workflow | step.emitP50 | 0.66 ± 0.05 | 8.60 ± 0.44 | 13.0× | PLATFORM-BOUND | allow 10.8 (control emitP50 10.3×1) |
| workflow | step.emitP95 | 1.44 ± 0.32 | 11.70 ± 0.94 | 8.1× | PLATFORM-BOUND | allow 17.7 (control emitP95 16.4×1) |
| workflow | step.domP50 | 1.54 ± 0.18 | 9.56 ± 0.42 | 6.2× | PLATFORM-BOUND | allow 11.3 (control domP50 10.7×1) |
| workflow | step.domP95 | 3.72 ± 0.84 | 12.80 ± 1.03 | 3.4× | PLATFORM-BOUND | allow 19.0 (control domP95 17.2×1) |
| workflow | reset.emitP50 | 0.96 ± 0.13 | 16.44 ± 1.48 | 17.1× | FAIL | allow 11.9 (control emitP50 10.3×1) |
| workflow | reset.emitP95 | 1.52 ± 0.41 | 36.98 ± 13.50 | 24.3× | FAIL | allow 30.3 (control emitP95 16.4×1) |
| workflow | reset.domP50 | 1.00 ± 0.16 | 16.44 ± 1.48 | 16.4× | FAIL | allow 12.4 (control domP50 10.7×1) |
| workflow | reset.domP95 | 2.68 ± 1.25 | 38.16 ± 14.12 | 14.2× | FAIL | allow 32.5 (control domP95 17.2×1) |
| workflow | append100.emitP50 | 0.72 ± 0.08 | 14.62 ± 1.63 | 20.3× | FAIL | allow 12.0 (control emitP50 10.3×1) |
| workflow | append100.emitP95 | 1.50 ± 0.51 | 19.98 ± 1.67 | 13.3× | PLATFORM-BOUND | allow 18.6 (control emitP95 16.4×1) |
| workflow | append100.domP50 | 1.48 ± 0.24 | 15.10 ± 1.63 | 10.2× | FAIL | allow 12.6 (control domP50 10.7×1) |
| workflow | append100.domP95 | 3.48 ± 1.22 | 20.46 ± 1.78 | 5.9× | PLATFORM-BOUND | allow 20.2 (control domP95 17.2×1) |
| workflow | heapMb | 3.79 ± 0.07 | 5.52 ± 0.01 | 1.5× | FAIL | code +1.42 MB; data 1.60 -> 1.84 MB |
| workflow | pssTotalMb | 274.91 ± 4.33 | 297.51 ± 2.88 | 1.1× | FAIL | allow 10.0 (plugin baseline 2.8 MB) |
| workflow | relaunchReadyMs | 143.76 ± 7.24 | 206.74 ± 29.82 | 1.4× | FAIL |  |
| workflow | relaunchHeapMb | 3.31 ± 0.04 | 4.41 ± 0.12 | 1.3× | FAIL | code +0.74 MB; data 1.41 -> 1.76 MB |

## Diagnostic: store-free commit + render control (not a floor)
One durable single-row commit, then a visible DOM text change, sampled exactly like the single-key write (sqlite trials, mean of per-trial percentiles, ms).

| K | control emit p50 | control dom p50 | control dom p95 | setKey emit p50 | setKey dom p50 | setKey dom p95 |
| --- | --- | --- | --- | --- | --- | --- |
| 50 | 8.28 | 8.80 | 13.62 | 10.16 | 11.18 | 20.18 |
| 500 | 8.62 | 9.08 | 15.36 | 10.70 | 11.58 | 17.76 |
| 5000 | 9.36 | 9.86 | 19.04 | 12.88 | 13.50 | 24.60 |

## Diagnostic: device PSS split (MB, means)
| Point | classic app | sqlite app | classic renderer | sqlite renderer |
| --- | --- | --- | --- | --- |
| flat 50 | 205.3 | 213.8 | 73.2 | 79.9 |
| flat 500 | 204.9 | 214.1 | 75.9 | 81.3 |
| flat 5000 | 199.3 | 204.4 | 77.3 | 85.4 |
| workflow | 200.6 | 214.7 | 74.3 | 82.9 |

<details><summary>Raw per-trial data</summary>

```json
[
  {
    "impl": "classic",
    "trial": 1,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.800000011920929,
          "emitP95": 1.4000000357627869,
          "domP50": 1.5999999642372131,
          "domP95": 3.100000023841858
        },
        "setKeys": {
          "emitP50": 0.800000011920929,
          "emitP95": 1.899999976158142,
          "domP50": 1.5,
          "domP95": 3.600000023841858
        },
        "replace": {
          "emitP50": 0.6000000238418579,
          "emitP95": 1.2000000476837158,
          "domP50": 1.399999976158142,
          "domP95": 5.600000023841858
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.800000011920929,
          "lagP95": 1.300000011920929,
          "endLag": 0.6000000238418579,
          "maxBacklog": 0
        },
        "heapMb": 3.7112350463867188,
        "heapCode": 1.8608627319335938,
        "heapData": 1.4709205627441406,
        "pssTotalMb": 281.154296875,
        "pssApp": 206.5869140625,
        "pssRenderer": 74.5673828125
      },
      "500": {
        "setKey": {
          "emitP50": 1,
          "emitP95": 1.800000011920929,
          "domP50": 1.7000000476837158,
          "domP95": 3.199999988079071
        },
        "setKeys": {
          "emitP50": 1.300000011920929,
          "emitP95": 2.400000035762787,
          "domP50": 2.399999976158142,
          "domP95": 4.600000023841858
        },
        "replace": {
          "emitP50": 0.8999999761581421,
          "emitP95": 1.7000000476837158,
          "domP50": 2.300000011920929,
          "domP95": 5
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.5,
          "lagP95": 2.200000047683716,
          "endLag": 2,
          "maxBacklog": 0
        },
        "heapMb": 4.122501373291016,
        "heapCode": 1.8688240051269531,
        "heapData": 1.8602180480957031,
        "pssTotalMb": 283.9306640625,
        "pssApp": 206.572265625,
        "pssRenderer": 77.3583984375
      },
      "5000": {
        "setKey": {
          "emitP50": 2.599999964237213,
          "emitP95": 6.099999964237213,
          "domP50": 5.399999976158142,
          "domP95": 8.600000023841858
        },
        "setKeys": {
          "emitP50": 4.199999988079071,
          "emitP95": 5.600000023841858,
          "domP50": 6,
          "domP95": 9.899999976158142
        },
        "replace": {
          "emitP50": 0.5,
          "emitP95": 0.800000011920929,
          "domP50": 2,
          "domP95": 5.5
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 4.099999964237213,
          "lagP95": 11.5,
          "endLag": 2.5,
          "maxBacklog": 0
        },
        "heapMb": 7.916843414306641,
        "heapCode": 1.6986274719238281,
        "heapData": 5.688091278076172,
        "pssTotalMb": 275.7568359375,
        "pssApp": 198.474609375,
        "pssRenderer": 77.2822265625
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.699999988079071,
        "emitP95": 1.199999988079071,
        "domP50": 1.699999988079071,
        "domP95": 5.199999988079071
      },
      "edit_d4": {
        "emitP50": 0.9000000357627869,
        "emitP95": 1.800000011920929,
        "domP50": 2.299999952316284,
        "domP95": 4.100000023841858
      },
      "edit_d10": {
        "emitP50": 0.8999999761581421,
        "emitP95": 2.300000011920929,
        "domP50": 1.5999999642372131,
        "domP95": 4.699999988079071
      },
      "loadCycle": {
        "emitP50": 1,
        "emitP95": 32.80000001192093,
        "domP50": 1,
        "domP95": 33.60000002384186
      },
      "step": {
        "emitP50": 0.6000000238418579,
        "emitP95": 1.2999999523162842,
        "domP50": 1.5,
        "domP95": 3.299999952316284
      },
      "reset": {
        "emitP50": 0.800000011920929,
        "emitP95": 1.100000023841858,
        "domP50": 0.800000011920929,
        "domP95": 1.4000000357627869
      },
      "append100": {
        "emitP50": 0.5999999642372131,
        "emitP95": 1.100000023841858,
        "domP50": 1.0999999642372131,
        "domP95": 2.199999988079071
      },
      "heapMb": 3.7590103149414062,
      "heapCode": 1.7815513610839844,
      "heapData": 1.5965919494628906,
      "pssTotalMb": 272.97265625,
      "pssApp": 198.310546875,
      "pssRenderer": 74.662109375,
      "relaunchReadyMs": 133,
      "relaunchHeapMb": 3.2390594482421875,
      "relaunchHeapCode": 1.462158203125,
      "relaunchHeapData": 1.409393310546875
    }
  },
  {
    "impl": "sqlite",
    "trial": 1,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 11.100000023841858,
          "emitP95": 22.80000001192093,
          "domP50": 12.300000011920929,
          "domP95": 24.399999976158142
        },
        "setKeys": {
          "emitP50": 11.799999952316284,
          "emitP95": 15.300000011920929,
          "domP50": 12.400000035762787,
          "domP95": 16.5
        },
        "replace": {
          "emitP50": 10.599999964237213,
          "emitP95": 14,
          "domP50": 11.799999952316284,
          "domP95": 15.599999964237213
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 9.199999988079071,
          "lagP95": 12.399999976158142,
          "endLag": 7.399999976158142,
          "maxBacklog": 1
        },
        "heapMb": 5.077884674072266,
        "heapCode": 3.0498580932617188,
        "heapData": 1.5837936401367188,
        "pssTotalMb": 292.916015625,
        "pssApp": 212.91015625,
        "pssRenderer": 80.005859375,
        "control": {
          "emitP50": 8.100000023841858,
          "emitP95": 13.699999988079071,
          "domP50": 8.5,
          "domP95": 14.099999964237213
        },
        "fCommitP50": 4.300000011920929,
        "fCommitP95": 5.300000011920929
      },
      "500": {
        "setKey": {
          "emitP50": 11.599999964237213,
          "emitP95": 19.600000023841858,
          "domP50": 12.5,
          "domP95": 21.5
        },
        "setKeys": {
          "emitP50": 11.300000011920929,
          "emitP95": 18.200000047683716,
          "domP50": 11.600000023841858,
          "domP95": 19.600000023841858
        },
        "replace": {
          "emitP50": 10.800000011920929,
          "emitP95": 17.399999976158142,
          "domP50": 12.199999988079071,
          "domP95": 18.599999964237213
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 9.100000023841858,
          "lagP95": 13,
          "endLag": 6.699999988079071,
          "maxBacklog": 1
        },
        "heapMb": 5.574161529541016,
        "heapCode": 3.0781097412109375,
        "heapData": 2.035961151123047,
        "pssTotalMb": 296.55859375,
        "pssApp": 215.220703125,
        "pssRenderer": 81.337890625,
        "control": {
          "emitP50": 8.699999988079071,
          "emitP95": 14.799999952316284,
          "domP50": 9.099999964237213,
          "domP95": 15.300000011920929
        },
        "fCommitP50": 9.299999952316284,
        "fCommitP95": 27.19999998807907
      },
      "5000": {
        "setKey": {
          "emitP50": 13,
          "emitP95": 19.19999998807907,
          "domP50": 13.400000035762787,
          "domP95": 20.099999964237213
        },
        "setKeys": {
          "emitP50": 16.200000047683716,
          "emitP95": 18.5,
          "domP50": 16.80000001192093,
          "domP95": 19
        },
        "replace": {
          "emitP50": 15.899999976158142,
          "emitP95": 19.30000001192093,
          "domP50": 16.5,
          "domP95": 19.899999976158142
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 13.600000023841858,
          "lagP95": 21.19999998807907,
          "endLag": 11.300000011920929,
          "maxBacklog": 1
        },
        "heapMb": 9.952606201171875,
        "heapCode": 3.1210975646972656,
        "heapData": 6.228839874267578,
        "pssTotalMb": 288.3525390625,
        "pssApp": 203.2880859375,
        "pssRenderer": 85.064453125,
        "control": {
          "emitP50": 8.800000011920929,
          "emitP95": 20.5,
          "domP50": 9.400000035762787,
          "domP95": 21.5
        },
        "fCommitP50": 7.399999976158142,
        "fCommitP95": 9.899999976158142
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 10.600000023841858,
        "emitP95": 20.100000023841858,
        "domP50": 11.199999988079071,
        "domP95": 22.30000001192093
      },
      "edit_d4": {
        "emitP50": 10.399999976158142,
        "emitP95": 13.400000035762787,
        "domP50": 11.5,
        "domP95": 14.600000023841858
      },
      "edit_d10": {
        "emitP50": 10.400000035762787,
        "emitP95": 13.300000011920929,
        "domP50": 11,
        "domP95": 14.399999976158142
      },
      "loadCycle": {
        "emitP50": 19.399999976158142,
        "emitP95": 57.40000003576279,
        "domP50": 20.100000023841858,
        "domP95": 58.30000001192093
      },
      "step": {
        "emitP50": 9.199999988079071,
        "emitP95": 12.400000035762787,
        "domP50": 10.299999952316284,
        "domP95": 13.300000011920929
      },
      "reset": {
        "emitP50": 16.900000035762787,
        "emitP95": 45.69999998807907,
        "domP50": 16.900000035762787,
        "domP95": 47.39999997615814
      },
      "append100": {
        "emitP50": 13.100000023841858,
        "emitP95": 20.099999964237213,
        "domP50": 13.600000023841858,
        "domP95": 20.599999964237213
      },
      "control": {
        "emitP50": 10.099999964237213,
        "emitP95": 16.099999964237213,
        "domP50": 10.5,
        "domP95": 16.80000001192093
      },
      "heapMb": 5.514312744140625,
      "heapCode": 3.2271690368652344,
      "heapData": 1.8346824645996094,
      "pssTotalMb": 294.5283203125,
      "pssApp": 211.8642578125,
      "pssRenderer": 82.6640625,
      "relaunchReadyMs": 175.80000001192093,
      "relaunchHeapMb": 4.470218658447266,
      "relaunchHeapCode": 2.347911834716797,
      "relaunchHeapData": 1.7363204956054688
    }
  },
  {
    "impl": "sqlite",
    "trial": 2,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 10.5,
          "emitP95": 20.5,
          "domP50": 11.399999976158142,
          "domP95": 22.400000035762787
        },
        "setKeys": {
          "emitP50": 11.600000023841858,
          "emitP95": 16.099999964237213,
          "domP50": 12.900000035762787,
          "domP95": 17.19999998807907
        },
        "replace": {
          "emitP50": 11,
          "emitP95": 14.5,
          "domP50": 11.699999988079071,
          "domP95": 16
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 8.099999964237213,
          "lagP95": 11,
          "endLag": 9.600000023841858,
          "maxBacklog": 1
        },
        "heapMb": 5.078224182128906,
        "heapCode": 3.050487518310547,
        "heapData": 1.5836677551269531,
        "pssTotalMb": 293.0126953125,
        "pssApp": 213.0234375,
        "pssRenderer": 79.9892578125,
        "control": {
          "emitP50": 8.800000011920929,
          "emitP95": 13.400000035762787,
          "domP50": 9.399999976158142,
          "domP95": 13.900000035762787
        },
        "fCommitP50": 5,
        "fCommitP95": 6.699999988079071
      },
      "500": {
        "setKey": {
          "emitP50": 11,
          "emitP95": 14.800000011920929,
          "domP50": 11.600000023841858,
          "domP95": 15.5
        },
        "setKeys": {
          "emitP50": 13.100000023841858,
          "emitP95": 19.399999976158142,
          "domP50": 14.300000011920929,
          "domP95": 21.099999964237213
        },
        "replace": {
          "emitP50": 12.900000035762787,
          "emitP95": 18.30000001192093,
          "domP50": 13.300000011920929,
          "domP95": 19.900000035762787
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 9.799999952316284,
          "lagP95": 13.5,
          "endLag": 12.100000023841858,
          "maxBacklog": 1
        },
        "heapMb": 5.571186065673828,
        "heapCode": 3.0745620727539062,
        "heapData": 2.0357818603515625,
        "pssTotalMb": 295.1689453125,
        "pssApp": 213.869140625,
        "pssRenderer": 81.2998046875,
        "control": {
          "emitP50": 9.899999976158142,
          "emitP95": 14,
          "domP50": 10.299999952316284,
          "domP95": 14.800000011920929
        },
        "fCommitP50": 6.099999964237213,
        "fCommitP95": 7
      },
      "5000": {
        "setKey": {
          "emitP50": 12.099999964237213,
          "emitP95": 21.19999998807907,
          "domP50": 12.699999988079071,
          "domP95": 21.69999998807907
        },
        "setKeys": {
          "emitP50": 15,
          "emitP95": 19.100000023841858,
          "domP50": 15.5,
          "domP95": 19.600000023841858
        },
        "replace": {
          "emitP50": 13.399999976158142,
          "emitP95": 24,
          "domP50": 13.799999952316284,
          "domP95": 24.5
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 13.199999988079071,
          "lagP95": 20.599999964237213,
          "endLag": 13,
          "maxBacklog": 1
        },
        "heapMb": 9.951026916503906,
        "heapCode": 3.119678497314453,
        "heapData": 6.2288360595703125,
        "pssTotalMb": 290.783203125,
        "pssApp": 205.23828125,
        "pssRenderer": 85.544921875,
        "control": {
          "emitP50": 7.899999976158142,
          "emitP95": 14.099999964237213,
          "domP50": 8.300000011920929,
          "domP95": 14.599999964237213
        },
        "fCommitP50": 8,
        "fCommitP95": 11.300000011920929
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 10,
        "emitP95": 22.399999976158142,
        "domP50": 10.899999976158142,
        "domP95": 24.30000001192093
      },
      "edit_d4": {
        "emitP50": 7.199999988079071,
        "emitP95": 11.699999988079071,
        "domP50": 8,
        "domP95": 12.699999988079071
      },
      "edit_d10": {
        "emitP50": 9.600000023841858,
        "emitP95": 14.900000035762787,
        "domP50": 10.600000023841858,
        "domP95": 16
      },
      "loadCycle": {
        "emitP50": 22.19999998807907,
        "emitP95": 51.89999997615814,
        "domP50": 22.900000035762787,
        "domP95": 53.10000002384186
      },
      "step": {
        "emitP50": 8,
        "emitP95": 10.300000011920929,
        "domP50": 9.300000011920929,
        "domP95": 11.099999964237213
      },
      "reset": {
        "emitP50": 18.099999964237213,
        "emitP95": 46.89999997615814,
        "domP50": 18.099999964237213,
        "domP95": 48.60000002384186
      },
      "append100": {
        "emitP50": 14.400000035762787,
        "emitP95": 17.69999998807907,
        "domP50": 14.900000035762787,
        "domP95": 18.099999964237213
      },
      "control": {
        "emitP50": 11.800000011920929,
        "emitP95": 17,
        "domP50": 12.100000023841858,
        "domP95": 17.30000001192093
      },
      "heapMb": 5.5250244140625,
      "heapCode": 3.236797332763672,
      "heapData": 1.8352699279785156,
      "pssTotalMb": 300.408203125,
      "pssApp": 217.6669921875,
      "pssRenderer": 82.7412109375,
      "relaunchReadyMs": 179.5,
      "relaunchHeapMb": 4.255378723144531,
      "relaunchHeapCode": 2.138763427734375,
      "relaunchHeapData": 1.7328567504882812
    }
  },
  {
    "impl": "classic",
    "trial": 2,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.699999988079071,
          "emitP95": 1.399999976158142,
          "domP50": 2,
          "domP95": 5.099999964237213
        },
        "setKeys": {
          "emitP50": 0.800000011920929,
          "emitP95": 2.799999952316284,
          "domP50": 1.600000023841858,
          "domP95": 3.799999952316284
        },
        "replace": {
          "emitP50": 0.7999999523162842,
          "emitP95": 1.5999999642372131,
          "domP50": 2.099999964237213,
          "domP95": 5.5
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.800000011920929,
          "lagP95": 1.2999999523162842,
          "endLag": 0.800000011920929,
          "maxBacklog": 0
        },
        "heapMb": 3.5448341369628906,
        "heapCode": 1.6990585327148438,
        "heapData": 1.4678230285644531,
        "pssTotalMb": 277.322265625,
        "pssApp": 204.4912109375,
        "pssRenderer": 72.8310546875
      },
      "500": {
        "setKey": {
          "emitP50": 0.699999988079071,
          "emitP95": 1.4000000357627869,
          "domP50": 1.300000011920929,
          "domP95": 5.300000011920929
        },
        "setKeys": {
          "emitP50": 1.2000000476837158,
          "emitP95": 2.400000035762787,
          "domP50": 2,
          "domP95": 5.699999988079071
        },
        "replace": {
          "emitP50": 0.9000000357627869,
          "emitP95": 1.4000000357627869,
          "domP50": 2.5,
          "domP95": 4.5
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.5,
          "lagP95": 2.199999988079071,
          "endLag": 1.5,
          "maxBacklog": 0
        },
        "heapMb": 3.953441619873047,
        "heapCode": 1.7045669555664062,
        "heapData": 1.8571205139160156,
        "pssTotalMb": 278.49609375,
        "pssApp": 203.763671875,
        "pssRenderer": 74.732421875
      },
      "5000": {
        "setKey": {
          "emitP50": 2.600000023841858,
          "emitP95": 5.700000047683716,
          "domP50": 4.5,
          "domP95": 8.100000023841858
        },
        "setKeys": {
          "emitP50": 4.299999952316284,
          "emitP95": 6.299999952316284,
          "domP50": 6,
          "domP95": 10.899999976158142
        },
        "replace": {
          "emitP50": 0.5,
          "emitP95": 2.100000023841858,
          "domP50": 1.9000000357627869,
          "domP95": 5.300000011920929
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 5.100000023841858,
          "lagP95": 10.300000011920929,
          "endLag": 8.100000023841858,
          "maxBacklog": 0
        },
        "heapMb": 7.916782379150391,
        "heapCode": 1.6985664367675781,
        "heapData": 5.688091278076172,
        "pssTotalMb": 276.171875,
        "pssApp": 199.025390625,
        "pssRenderer": 77.146484375
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.5999999642372131,
        "emitP95": 1.300000011920929,
        "domP50": 1.7000000476837158,
        "domP95": 5.100000023841858
      },
      "edit_d4": {
        "emitP50": 0.800000011920929,
        "emitP95": 2,
        "domP50": 1.5999999642372131,
        "domP95": 5.099999964237213
      },
      "edit_d10": {
        "emitP50": 0.9000000357627869,
        "emitP95": 1.7999999523162842,
        "domP50": 1.9000000357627869,
        "domP95": 4.199999988079071
      },
      "loadCycle": {
        "emitP50": 14.699999988079071,
        "emitP95": 35.19999998807907,
        "domP50": 16.099999964237213,
        "domP95": 36.30000001192093
      },
      "step": {
        "emitP50": 0.6000000238418579,
        "emitP95": 1.4000000357627869,
        "domP50": 1.800000011920929,
        "domP95": 3.300000011920929
      },
      "reset": {
        "emitP50": 0.8999999761581421,
        "emitP95": 1.199999988079071,
        "domP50": 1,
        "domP95": 1.5
      },
      "append100": {
        "emitP50": 0.7999999523162842,
        "emitP95": 2,
        "domP50": 1.5999999642372131,
        "domP95": 3.800000011920929
      },
      "heapMb": 3.7590103149414062,
      "heapCode": 1.7815513610839844,
      "heapData": 1.5965919494628906,
      "pssTotalMb": 276.7412109375,
      "pssApp": 202.978515625,
      "pssRenderer": 73.7626953125,
      "relaunchReadyMs": 147.19999998807907,
      "relaunchHeapMb": 3.3324623107910156,
      "relaunchHeapCode": 1.5467109680175781,
      "relaunchHeapData": 1.4119606018066406
    }
  },
  {
    "impl": "classic",
    "trial": 3,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.5,
          "emitP95": 1.199999988079071,
          "domP50": 1.5999999642372131,
          "domP95": 5.599999964237213
        },
        "setKeys": {
          "emitP50": 0.699999988079071,
          "emitP95": 2.200000047683716,
          "domP50": 1.5,
          "domP95": 4.600000023841858
        },
        "replace": {
          "emitP50": 0.699999988079071,
          "emitP95": 1.7999999523162842,
          "domP50": 1.300000011920929,
          "domP95": 4
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.800000011920929,
          "lagP95": 1.300000011920929,
          "endLag": 0.40000003576278687,
          "maxBacklog": 0
        },
        "heapMb": 3.544933319091797,
        "heapCode": 1.69915771484375,
        "heapData": 1.4678230285644531,
        "pssTotalMb": 277.7080078125,
        "pssApp": 205.1982421875,
        "pssRenderer": 72.509765625
      },
      "500": {
        "setKey": {
          "emitP50": 0.699999988079071,
          "emitP95": 1.7999999523162842,
          "domP50": 1.899999976158142,
          "domP95": 5.199999988079071
        },
        "setKeys": {
          "emitP50": 1.0999999642372131,
          "emitP95": 2.300000011920929,
          "domP50": 1.899999976158142,
          "domP95": 4.199999988079071
        },
        "replace": {
          "emitP50": 0.6000000238418579,
          "emitP95": 1.0999999642372131,
          "domP50": 1.7000000476837158,
          "domP95": 5.300000011920929
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.5,
          "lagP95": 2.399999976158142,
          "endLag": 1.9000000357627869,
          "maxBacklog": 0
        },
        "heapMb": 3.953411102294922,
        "heapCode": 1.7045364379882812,
        "heapData": 1.8571205139160156,
        "pssTotalMb": 280.15234375,
        "pssApp": 204.8525390625,
        "pssRenderer": 75.2998046875
      },
      "5000": {
        "setKey": {
          "emitP50": 2.900000035762787,
          "emitP95": 5.300000011920929,
          "domP50": 5.699999988079071,
          "domP95": 10.100000023841858
        },
        "setKeys": {
          "emitP50": 4,
          "emitP95": 6.5,
          "domP50": 5.899999976158142,
          "domP95": 10.099999964237213
        },
        "replace": {
          "emitP50": 0.5,
          "emitP95": 2.199999988079071,
          "domP50": 2.099999964237213,
          "domP95": 3.600000023841858
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 5.900000035762787,
          "lagP95": 10.699999988079071,
          "endLag": 8.100000023841858,
          "maxBacklog": 0
        },
        "heapMb": 7.916229248046875,
        "heapCode": 1.6985893249511719,
        "heapData": 5.6875152587890625,
        "pssTotalMb": 276.7548828125,
        "pssApp": 199.1279296875,
        "pssRenderer": 77.626953125
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.6000000238418579,
        "emitP95": 1.100000023841858,
        "domP50": 1.699999988079071,
        "domP95": 5
      },
      "edit_d4": {
        "emitP50": 0.800000011920929,
        "emitP95": 1.9000000357627869,
        "domP50": 1.5,
        "domP95": 3.800000011920929
      },
      "edit_d10": {
        "emitP50": 1.0999999642372131,
        "emitP95": 2.300000011920929,
        "domP50": 2.300000011920929,
        "domP95": 4.199999988079071
      },
      "loadCycle": {
        "emitP50": 1.4000000357627869,
        "emitP95": 34.19999998807907,
        "domP50": 2.5,
        "domP95": 35.19999998807907
      },
      "step": {
        "emitP50": 0.699999988079071,
        "emitP95": 2,
        "domP50": 1.300000011920929,
        "domP95": 3.600000023841858
      },
      "reset": {
        "emitP50": 0.9000000357627869,
        "emitP95": 1.4000000357627869,
        "domP50": 0.9000000357627869,
        "domP95": 2.600000023841858
      },
      "append100": {
        "emitP50": 0.699999988079071,
        "emitP95": 2.100000023841858,
        "domP50": 1.399999976158142,
        "domP95": 3.800000011920929
      },
      "heapMb": 3.758655548095703,
      "heapCode": 1.781280517578125,
      "heapData": 1.5965919494628906,
      "pssTotalMb": 272.20703125,
      "pssApp": 198.728515625,
      "pssRenderer": 73.478515625,
      "relaunchReadyMs": 151.10000002384186,
      "relaunchHeapMb": 3.332141876220703,
      "relaunchHeapCode": 1.54644775390625,
      "relaunchHeapData": 1.4119606018066406
    }
  },
  {
    "impl": "sqlite",
    "trial": 3,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 9.5,
          "emitP95": 19.700000047683716,
          "domP50": 10.400000035762787,
          "domP95": 20.700000047683716
        },
        "setKeys": {
          "emitP50": 9.699999988079071,
          "emitP95": 14.099999964237213,
          "domP50": 10.299999952316284,
          "domP95": 15
        },
        "replace": {
          "emitP50": 10.899999976158142,
          "emitP95": 13.300000011920929,
          "domP50": 11.800000011920929,
          "domP95": 14.800000011920929
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 9.5,
          "lagP95": 11.599999964237213,
          "endLag": 10.199999988079071,
          "maxBacklog": 1
        },
        "heapMb": 5.078731536865234,
        "heapCode": 3.0508079528808594,
        "heapData": 1.5837974548339844,
        "pssTotalMb": 292.703125,
        "pssApp": 212.7470703125,
        "pssRenderer": 79.9560546875,
        "control": {
          "emitP50": 8.099999964237213,
          "emitP95": 11.5,
          "domP50": 8.599999964237213,
          "domP95": 12
        },
        "fCommitP50": 6.400000035762787,
        "fCommitP95": 9
      },
      "500": {
        "setKey": {
          "emitP50": 10.400000035762787,
          "emitP95": 16.899999976158142,
          "domP50": 11,
          "domP95": 20.399999976158142
        },
        "setKeys": {
          "emitP50": 11.799999952316284,
          "emitP95": 14.899999976158142,
          "domP50": 12.899999976158142,
          "domP95": 16.19999998807907
        },
        "replace": {
          "emitP50": 13.5,
          "emitP95": 16.899999976158142,
          "domP50": 14.199999988079071,
          "domP95": 18.19999998807907
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 9.600000023841858,
          "lagP95": 12.600000023841858,
          "endLag": 13,
          "maxBacklog": 1
        },
        "heapMb": 5.569419860839844,
        "heapCode": 3.073108673095703,
        "heapData": 2.0357818603515625,
        "pssTotalMb": 294.6826171875,
        "pssApp": 213.4072265625,
        "pssRenderer": 81.275390625,
        "control": {
          "emitP50": 9.300000011920929,
          "emitP95": 20.600000023841858,
          "domP50": 9.800000011920929,
          "domP95": 21
        },
        "fCommitP50": 10.100000023841858,
        "fCommitP95": 28.19999998807907
      },
      "5000": {
        "setKey": {
          "emitP50": 14.899999976158142,
          "emitP95": 32,
          "domP50": 15.699999988079071,
          "domP95": 34.39999997615814
        },
        "setKeys": {
          "emitP50": 12.300000011920929,
          "emitP95": 20.400000035762787,
          "domP50": 12.699999988079071,
          "domP95": 21.200000047683716
        },
        "replace": {
          "emitP50": 16.80000001192093,
          "emitP95": 23.399999976158142,
          "domP50": 17.30000001192093,
          "domP95": 24.19999998807907
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 13.800000011920929,
          "lagP95": 22.299999952316284,
          "endLag": 12.400000035762787,
          "maxBacklog": 1
        },
        "heapMb": 9.961071014404297,
        "heapCode": 3.1291465759277344,
        "heapData": 6.228839874267578,
        "pssTotalMb": 290.1435546875,
        "pssApp": 204.888671875,
        "pssRenderer": 85.2548828125,
        "control": {
          "emitP50": 9.5,
          "emitP95": 15.399999976158142,
          "domP50": 10,
          "domP95": 16.30000001192093
        },
        "fCommitP50": 10,
        "fCommitP95": 10.600000023841858
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 10.099999964237213,
        "emitP95": 18.69999998807907,
        "domP50": 11.199999988079071,
        "domP95": 20.69999998807907
      },
      "edit_d4": {
        "emitP50": 10.699999988079071,
        "emitP95": 14,
        "domP50": 11.399999976158142,
        "domP95": 15.700000047683716
      },
      "edit_d10": {
        "emitP50": 11.799999952316284,
        "emitP95": 14.599999964237213,
        "domP50": 13.200000047683716,
        "domP95": 16.100000023841858
      },
      "loadCycle": {
        "emitP50": 19.5,
        "emitP95": 50.60000002384186,
        "domP50": 20,
        "domP95": 51.60000002384186
      },
      "step": {
        "emitP50": 8.699999988079071,
        "emitP95": 12.100000023841858,
        "domP50": 9.299999952316284,
        "domP95": 13.100000023841858
      },
      "reset": {
        "emitP50": 14.199999988079071,
        "emitP95": 15.300000011920929,
        "domP50": 14.199999988079071,
        "domP95": 15.300000011920929
      },
      "append100": {
        "emitP50": 15,
        "emitP95": 21.600000023841858,
        "domP50": 15.400000035762787,
        "domP95": 22.100000023841858
      },
      "control": {
        "emitP50": 11.600000023841858,
        "emitP95": 14.899999976158142,
        "domP50": 12.199999988079071,
        "domP95": 16.099999964237213
      },
      "heapMb": 5.521514892578125,
      "heapCode": 3.2280502319335938,
      "heapData": 1.8408012390136719,
      "pssTotalMb": 300.7412109375,
      "pssApp": 217.6669921875,
      "pssRenderer": 83.07421875,
      "relaunchReadyMs": 226.4000000357628,
      "relaunchHeapMb": 4.538917541503906,
      "relaunchHeapCode": 2.3541030883789062,
      "relaunchHeapData": 1.7987632751464844
    }
  },
  {
    "impl": "sqlite",
    "trial": 4,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 10.100000023841858,
          "emitP95": 17.5,
          "domP50": 11.5,
          "domP95": 19.5
        },
        "setKeys": {
          "emitP50": 12.300000011920929,
          "emitP95": 16.200000047683716,
          "domP50": 13.100000023841858,
          "domP95": 17.30000001192093
        },
        "replace": {
          "emitP50": 8.800000011920929,
          "emitP95": 12,
          "domP50": 9.800000011920929,
          "domP95": 13
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 8.900000035762787,
          "lagP95": 12.199999988079071,
          "endLag": 8.799999952316284,
          "maxBacklog": 1
        },
        "heapMb": 5.087516784667969,
        "heapCode": 3.0593795776367188,
        "heapData": 1.5836677551269531,
        "pssTotalMb": 292.7373046875,
        "pssApp": 212.984375,
        "pssRenderer": 79.7529296875,
        "control": {
          "emitP50": 8.600000023841858,
          "emitP95": 11.799999952316284,
          "domP50": 9.199999988079071,
          "domP95": 12.299999952316284
        },
        "fCommitP50": 7.800000011920929,
        "fCommitP95": 33.5
      },
      "500": {
        "setKey": {
          "emitP50": 10.400000035762787,
          "emitP95": 14.100000023841858,
          "domP50": 11.5,
          "domP95": 15.100000023841858
        },
        "setKeys": {
          "emitP50": 13.199999988079071,
          "emitP95": 18.600000023841858,
          "domP50": 13.799999952316284,
          "domP95": 19.600000023841858
        },
        "replace": {
          "emitP50": 10.5,
          "emitP95": 17.80000001192093,
          "domP50": 11.099999964237213,
          "domP95": 18.600000023841858
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 9.600000023841858,
          "lagP95": 13.399999976158142,
          "endLag": 9.600000023841858,
          "maxBacklog": 1
        },
        "heapMb": 5.574455261230469,
        "heapCode": 3.0779342651367188,
        "heapData": 2.0359954833984375,
        "pssTotalMb": 295.123046875,
        "pssApp": 213.9951171875,
        "pssRenderer": 81.1279296875,
        "control": {
          "emitP50": 7,
          "emitP95": 12.199999988079071,
          "domP50": 7.700000047683716,
          "domP95": 12.5
        },
        "fCommitP50": 5.900000035762787,
        "fCommitP95": 8
      },
      "5000": {
        "setKey": {
          "emitP50": 12.300000011920929,
          "emitP95": 21.899999976158142,
          "domP50": 13,
          "domP95": 23.100000023841858
        },
        "setKeys": {
          "emitP50": 13.799999952316284,
          "emitP95": 22.599999964237213,
          "domP50": 14.299999952316284,
          "domP95": 23.299999952316284
        },
        "replace": {
          "emitP50": 17.899999976158142,
          "emitP95": 24.599999964237213,
          "domP50": 18.399999976158142,
          "domP95": 25.099999964237213
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 13.799999952316284,
          "lagP95": 21.599999964237213,
          "endLag": 9.399999976158142,
          "maxBacklog": 1
        },
        "heapMb": 9.956180572509766,
        "heapCode": 3.1249237060546875,
        "heapData": 6.228839874267578,
        "pssTotalMb": 289.7265625,
        "pssApp": 203.7080078125,
        "pssRenderer": 86.0185546875,
        "control": {
          "emitP50": 10,
          "emitP95": 20.299999952316284,
          "domP50": 10.599999964237213,
          "domP95": 21.5
        },
        "fCommitP50": 10.800000011920929,
        "fCommitP95": 18.900000035762787
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 10,
        "emitP95": 18.80000001192093,
        "domP50": 11,
        "domP95": 20.5
      },
      "edit_d4": {
        "emitP50": 8.400000035762787,
        "emitP95": 12.699999988079071,
        "domP50": 9,
        "domP95": 14.100000023841858
      },
      "edit_d10": {
        "emitP50": 10.5,
        "emitP95": 13.699999988079071,
        "domP50": 11.699999988079071,
        "domP95": 14.699999988079071
      },
      "loadCycle": {
        "emitP50": 20.69999998807907,
        "emitP95": 60.89999997615814,
        "domP50": 21.5,
        "domP95": 62
      },
      "step": {
        "emitP50": 8.400000035762787,
        "emitP95": 12.5,
        "domP50": 9.5,
        "domP95": 13.800000011920929
      },
      "reset": {
        "emitP50": 15.899999976158142,
        "emitP95": 32.200000047683716,
        "domP50": 15.899999976158142,
        "domP95": 33.60000002384186
      },
      "append100": {
        "emitP50": 17.19999998807907,
        "emitP95": 19,
        "domP50": 17.69999998807907,
        "domP95": 19.30000001192093
      },
      "control": {
        "emitP50": 10.100000023841858,
        "emitP95": 19.19999998807907,
        "domP50": 10.400000035762787,
        "domP95": 20.099999964237213
      },
      "heapMb": 5.514381408691406,
      "heapCode": 3.2271728515625,
      "heapData": 1.8345451354980469,
      "pssTotalMb": 295.4130859375,
      "pssApp": 212.7109375,
      "pssRenderer": 82.7021484375,
      "relaunchReadyMs": 206.89999997615814,
      "relaunchHeapMb": 4.316555023193359,
      "relaunchHeapCode": 2.1385269165039062,
      "relaunchHeapData": 1.79425048828125
    }
  },
  {
    "impl": "classic",
    "trial": 4,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.5,
          "emitP95": 1,
          "domP50": 1.100000023841858,
          "domP95": 2.899999976158142
        },
        "setKeys": {
          "emitP50": 0.699999988079071,
          "emitP95": 1.2000000476837158,
          "domP50": 1.300000011920929,
          "domP95": 6.200000047683716
        },
        "replace": {
          "emitP50": 0.800000011920929,
          "emitP95": 1.800000011920929,
          "domP50": 1.7000000476837158,
          "domP95": 4
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.800000011920929,
          "lagP95": 1.399999976158142,
          "endLag": 0.699999988079071,
          "maxBacklog": 0
        },
        "heapMb": 3.7095108032226562,
        "heapCode": 1.8593521118164062,
        "heapData": 1.4709205627441406,
        "pssTotalMb": 281.1279296875,
        "pssApp": 206.5859375,
        "pssRenderer": 74.5419921875
      },
      "500": {
        "setKey": {
          "emitP50": 1,
          "emitP95": 1.699999988079071,
          "domP50": 2.199999988079071,
          "domP95": 5.099999964237213
        },
        "setKeys": {
          "emitP50": 1,
          "emitP95": 2.5,
          "domP50": 1.899999976158142,
          "domP95": 4.399999976158142
        },
        "replace": {
          "emitP50": 0.6000000238418579,
          "emitP95": 1.300000011920929,
          "domP50": 1.5,
          "domP95": 5.800000011920929
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.600000023841858,
          "lagP95": 2.399999976158142,
          "endLag": 1.699999988079071,
          "maxBacklog": 0
        },
        "heapMb": 4.120563507080078,
        "heapCode": 1.8671035766601562,
        "heapData": 1.8602180480957031,
        "pssTotalMb": 282.6552734375,
        "pssApp": 205.47265625,
        "pssRenderer": 77.1826171875
      },
      "5000": {
        "setKey": {
          "emitP50": 3.600000023841858,
          "emitP95": 6.5,
          "domP50": 5.5,
          "domP95": 11.5
        },
        "setKeys": {
          "emitP50": 4.5,
          "emitP95": 6.600000023841858,
          "domP50": 6.300000011920929,
          "domP95": 9.600000023841858
        },
        "replace": {
          "emitP50": 0.5999999642372131,
          "emitP95": 2,
          "domP50": 2.399999976158142,
          "domP95": 5.700000047683716
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 6.100000023841858,
          "lagP95": 10.899999976158142,
          "endLag": 8.600000023841858,
          "maxBacklog": 0
        },
        "heapMb": 7.9164581298828125,
        "heapCode": 1.69830322265625,
        "heapData": 5.688072204589844,
        "pssTotalMb": 277.62109375,
        "pssApp": 200.3955078125,
        "pssRenderer": 77.2255859375
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.800000011920929,
        "emitP95": 1.399999976158142,
        "domP50": 1.9000000357627869,
        "domP95": 5.600000023841858
      },
      "edit_d4": {
        "emitP50": 0.800000011920929,
        "emitP95": 1.600000023841858,
        "domP50": 1.800000011920929,
        "domP95": 5.400000035762787
      },
      "edit_d10": {
        "emitP50": 0.7999999523162842,
        "emitP95": 1.7999999523162842,
        "domP50": 1.5,
        "domP95": 5.5
      },
      "loadCycle": {
        "emitP50": 1.300000011920929,
        "emitP95": 32.700000047683716,
        "domP50": 1.4000000357627869,
        "domP95": 33.80000001192093
      },
      "step": {
        "emitP50": 0.7000000476837158,
        "emitP95": 1.199999988079071,
        "domP50": 1.5999999642372131,
        "domP95": 5.199999988079071
      },
      "reset": {
        "emitP50": 1.100000023841858,
        "emitP95": 2,
        "domP50": 1.199999988079071,
        "domP95": 3.899999976158142
      },
      "append100": {
        "emitP50": 0.800000011920929,
        "emitP95": 1.300000011920929,
        "domP50": 1.699999988079071,
        "domP95": 2.399999976158142
      },
      "heapMb": 3.75897216796875,
      "heapCode": 1.7815132141113281,
      "heapData": 1.5965919494628906,
      "pssTotalMb": 270.990234375,
      "pssApp": 197.2578125,
      "pssRenderer": 73.732421875,
      "relaunchReadyMs": 140,
      "relaunchHeapMb": 3.3324623107910156,
      "relaunchHeapCode": 1.5467109680175781,
      "relaunchHeapData": 1.4119606018066406
    }
  },
  {
    "impl": "classic",
    "trial": 5,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.5,
          "emitP95": 1.100000023841858,
          "domP50": 1.800000011920929,
          "domP95": 5
        },
        "setKeys": {
          "emitP50": 0.6000000238418579,
          "emitP95": 1.800000011920929,
          "domP50": 1.2999999523162842,
          "domP95": 5.700000047683716
        },
        "replace": {
          "emitP50": 0.699999988079071,
          "emitP95": 1.800000011920929,
          "domP50": 1.800000011920929,
          "domP95": 3.200000047683716
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.800000011920929,
          "lagP95": 1.399999976158142,
          "endLag": 1.199999988079071,
          "maxBacklog": 0
        },
        "heapMb": 3.4431915283203125,
        "heapCode": 1.6062355041503906,
        "heapData": 1.4651603698730469,
        "pssTotalMb": 275.0009765625,
        "pssApp": 203.4033203125,
        "pssRenderer": 71.59765625
      },
      "500": {
        "setKey": {
          "emitP50": 0.800000011920929,
          "emitP95": 2.399999976158142,
          "domP50": 1.800000011920929,
          "domP95": 5.399999976158142
        },
        "setKeys": {
          "emitP50": 1.2999999523162842,
          "emitP95": 2.199999988079071,
          "domP50": 2.200000047683716,
          "domP95": 4.100000023841858
        },
        "replace": {
          "emitP50": 0.699999988079071,
          "emitP95": 1.5,
          "domP50": 1.600000023841858,
          "domP95": 5.199999988079071
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.600000023841858,
          "lagP95": 2.399999976158142,
          "endLag": 1.5,
          "maxBacklog": 0
        },
        "heapMb": 3.953380584716797,
        "heapCode": 1.7045059204101562,
        "heapData": 1.8571205139160156,
        "pssTotalMb": 278.966796875,
        "pssApp": 203.900390625,
        "pssRenderer": 75.06640625
      },
      "5000": {
        "setKey": {
          "emitP50": 3.399999976158142,
          "emitP95": 5.700000047683716,
          "domP50": 5.5,
          "domP95": 8.5
        },
        "setKeys": {
          "emitP50": 4.199999988079071,
          "emitP95": 7.300000011920929,
          "domP50": 6.400000035762787,
          "domP95": 10.800000011920929
        },
        "replace": {
          "emitP50": 0.5,
          "emitP95": 1,
          "domP50": 2.199999988079071,
          "domP95": 6.300000011920929
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 4.699999988079071,
          "lagP95": 9.799999952316284,
          "endLag": 2.5,
          "maxBacklog": 0
        },
        "heapMb": 7.916782379150391,
        "heapCode": 1.6985664367675781,
        "heapData": 5.688091278076172,
        "pssTotalMb": 276.765625,
        "pssApp": 199.4287109375,
        "pssRenderer": 77.3369140625
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.6000000238418579,
        "emitP95": 1.300000011920929,
        "domP50": 1.5,
        "domP95": 5.199999988079071
      },
      "edit_d4": {
        "emitP50": 0.8999999761581421,
        "emitP95": 2.300000011920929,
        "domP50": 1.699999988079071,
        "domP95": 4.199999988079071
      },
      "edit_d10": {
        "emitP50": 1,
        "emitP95": 1.9000000357627869,
        "domP50": 2.5,
        "domP95": 3.600000023841858
      },
      "loadCycle": {
        "emitP50": 15.299999952316284,
        "emitP95": 34,
        "domP50": 16,
        "domP95": 35
      },
      "step": {
        "emitP50": 0.699999988079071,
        "emitP95": 1.300000011920929,
        "domP50": 1.5,
        "domP95": 3.199999988079071
      },
      "reset": {
        "emitP50": 1.100000023841858,
        "emitP95": 1.899999976158142,
        "domP50": 1.100000023841858,
        "domP95": 4
      },
      "append100": {
        "emitP50": 0.7000000476837158,
        "emitP95": 1,
        "domP50": 1.600000023841858,
        "domP95": 5.199999988079071
      },
      "heapMb": 3.923675537109375,
      "heapCode": 1.9414825439453125,
      "heapData": 1.5997276306152344,
      "pssTotalMb": 281.638671875,
      "pssApp": 205.626953125,
      "pssRenderer": 76.01171875,
      "relaunchReadyMs": 147.5,
      "relaunchHeapMb": 3.3323898315429688,
      "relaunchHeapCode": 1.5467109680175781,
      "relaunchHeapData": 1.4118881225585938
    }
  },
  {
    "impl": "sqlite",
    "trial": 5,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 9.599999964237213,
          "emitP95": 12.400000035762787,
          "domP50": 10.300000011920929,
          "domP95": 13.900000035762787
        },
        "setKeys": {
          "emitP50": 9.600000023841858,
          "emitP95": 15.800000011920929,
          "domP50": 10.199999988079071,
          "domP95": 16.600000023841858
        },
        "replace": {
          "emitP50": 9.200000047683716,
          "emitP95": 14,
          "domP50": 10.200000047683716,
          "domP95": 15.199999988079071
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 9.200000047683716,
          "lagP95": 11.800000011920929,
          "endLag": 6.199999988079071,
          "maxBacklog": 1
        },
        "heapMb": 5.0777587890625,
        "heapCode": 3.04974365234375,
        "heapData": 1.5837936401367188,
        "pssTotalMb": 297.5205078125,
        "pssApp": 217.5751953125,
        "pssRenderer": 79.9453125,
        "control": {
          "emitP50": 7.800000011920929,
          "emitP95": 14.899999976158142,
          "domP50": 8.300000011920929,
          "domP95": 15.799999952316284
        },
        "fCommitP50": 5.399999976158142,
        "fCommitP95": 8.199999988079071
      },
      "500": {
        "setKey": {
          "emitP50": 10.099999964237213,
          "emitP95": 15.099999964237213,
          "domP50": 11.300000011920929,
          "domP95": 16.299999952316284
        },
        "setKeys": {
          "emitP50": 14.299999952316284,
          "emitP95": 17.099999964237213,
          "domP50": 15.199999988079071,
          "domP95": 18.399999976158142
        },
        "replace": {
          "emitP50": 12.399999976158142,
          "emitP95": 16.900000035762787,
          "domP50": 13.399999976158142,
          "domP95": 18.5
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 9.799999952316284,
          "lagP95": 12.5,
          "endLag": 7,
          "maxBacklog": 1
        },
        "heapMb": 5.569278717041016,
        "heapCode": 3.0733070373535156,
        "heapData": 2.0357818603515625,
        "pssTotalMb": 295.4423828125,
        "pssApp": 214.01953125,
        "pssRenderer": 81.4228515625,
        "control": {
          "emitP50": 8.199999988079071,
          "emitP95": 12.699999988079071,
          "domP50": 8.5,
          "domP95": 13.199999988079071
        },
        "fCommitP50": 7.299999952316284,
        "fCommitP95": 10.199999988079071
      },
      "5000": {
        "setKey": {
          "emitP50": 12.099999964237213,
          "emitP95": 22.600000023841858,
          "domP50": 12.699999988079071,
          "domP95": 23.69999998807907
        },
        "setKeys": {
          "emitP50": 10.899999976158142,
          "emitP95": 21.5,
          "domP50": 11.399999976158142,
          "domP95": 22.099999964237213
        },
        "replace": {
          "emitP50": 14.300000011920929,
          "emitP95": 23.700000047683716,
          "domP50": 14.699999988079071,
          "domP95": 24.400000035762787
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 13.100000023841858,
          "lagP95": 21.69999998807907,
          "endLag": 12.799999952316284,
          "maxBacklog": 1
        },
        "heapMb": 9.961357116699219,
        "heapCode": 3.129352569580078,
        "heapData": 6.228839874267578,
        "pssTotalMb": 289.7314453125,
        "pssApp": 204.7578125,
        "pssRenderer": 84.9736328125,
        "control": {
          "emitP50": 10.600000023841858,
          "emitP95": 20.69999998807907,
          "domP50": 11,
          "domP95": 21.30000001192093
        },
        "fCommitP50": 18.599999964237213,
        "fCommitP95": 21.5
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 11.199999988079071,
        "emitP95": 19.099999964237213,
        "domP50": 11.699999988079071,
        "domP95": 20.80000001192093
      },
      "edit_d4": {
        "emitP50": 11.600000023841858,
        "emitP95": 14.900000035762787,
        "domP50": 12.599999964237213,
        "domP95": 16.30000001192093
      },
      "edit_d10": {
        "emitP50": 8.5,
        "emitP95": 12.100000023841858,
        "domP50": 9.800000011920929,
        "domP95": 12.699999988079071
      },
      "loadCycle": {
        "emitP50": 11.099999964237213,
        "emitP95": 46.30000001192093,
        "domP50": 11.300000011920929,
        "domP95": 47.09999996423721
      },
      "step": {
        "emitP50": 8.699999988079071,
        "emitP95": 11.200000047683716,
        "domP50": 9.399999976158142,
        "domP95": 12.700000047683716
      },
      "reset": {
        "emitP50": 17.100000023841858,
        "emitP95": 44.799999952316284,
        "domP50": 17.100000023841858,
        "domP95": 45.89999997615814
      },
      "append100": {
        "emitP50": 13.399999976158142,
        "emitP95": 21.5,
        "domP50": 13.899999976158142,
        "domP95": 22.19999998807907
      },
      "control": {
        "emitP50": 8,
        "emitP95": 15,
        "domP50": 8.399999976158142,
        "domP95": 15.5
      },
      "heapMb": 5.525978088378906,
      "heapCode": 3.2321815490722656,
      "heapData": 1.8409004211425781,
      "pssTotalMb": 296.4462890625,
      "pssApp": 213.3623046875,
      "pssRenderer": 83.083984375,
      "relaunchReadyMs": 245.0999999642372,
      "relaunchHeapMb": 4.473918914794922,
      "relaunchHeapCode": 2.3504867553710938,
      "relaunchHeapData": 1.7372817993164062
    }
  }
]
```
</details>
