# Phase 16 shapes — flat objects & hybrid workflow (2026-12-17)

Measured alone on `emulator-5556` (ADR-0091). Relative verdicts come from alternating classic/sqlite trials; the library and harness are the current working tree.

- **Workloads:** `projects/harness/src/app/state/shapes.ts`, measured through `window.__shapes`.
  - **Flat:** K top-level keys (50 / 500 / 5000).
  - **Workflow:** form nested to depth 10, status/loading, steps, events log, drafts.
- **Timings:** emit is dispatch → selector emits the new value; dom is dispatch → text in the DOM; p50/p95 are per trial, then mean ± SD across 5 trials.
- **Burst:** 30 dispatches/s for 3 s into one key.
- **Commit floor:** F_commit (raw durable single-row commit, same session) p50 3.37 ms, p95 8.32 ms.
- **Verdicts:**
  - PASS: sqlite ≤ classic + SD.
  - PLATFORM-BOUND (latency, ADR-0093): excess ≤ classic SD + same-session store-free commit+render control × commits + sqlite SD.
  - CODE-BOUND (heap, ADR-0067 method): excess ≤ classic SD + V8 code-space difference, with store data at parity.
  - PLATFORM-BOUND (PSS, ADR-0070 method): excess ≤ classic SD + empty-plugin baseline + sqlite SD.
  - FAIL: everything else.

**Acceptance:** PASS 1 / PLATFORM-BOUND 50 / CODE-BOUND 0 / FAIL 35

| Group | Metric | Classic mean ± SD | SQLite mean ± SD | Ratio | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| flat | 50.setKey.emitP50 | 0.32 ± 0.08 | 7.98 ± 1.01 | 24.9× | FAIL | allow 7.3 (control emitP50 6.2×1) |
| flat | 50.setKey.emitP95 | 1.06 ± 0.71 | 22.00 ± 2.43 | 20.8× | PLATFORM-BOUND | allow 22.1 (control emitP95 19.0×1) |
| flat | 50.setKey.domP50 | 3.16 ± 2.05 | 8.70 ± 0.99 | 2.8× | PLATFORM-BOUND | allow 9.7 (control domP50 6.6×1) |
| flat | 50.setKey.domP95 | 7.20 ± 0.61 | 22.44 ± 2.40 | 3.1× | PLATFORM-BOUND | allow 22.3 (control domP95 19.3×1) |
| flat | 50.setKeys.emitP50 | 0.38 ± 0.04 | 8.62 ± 0.93 | 22.7× | FAIL | allow 7.1 (control emitP50 6.2×1) |
| flat | 50.setKeys.emitP95 | 0.86 ± 0.13 | 21.30 ± 2.82 | 24.8× | PLATFORM-BOUND | allow 21.9 (control emitP95 19.0×1) |
| flat | 50.setKeys.domP50 | 1.94 ± 1.77 | 9.10 ± 0.97 | 4.7× | PLATFORM-BOUND | allow 9.4 (control domP50 6.6×1) |
| flat | 50.setKeys.domP95 | 8.50 ± 1.79 | 21.68 ± 2.78 | 2.6× | PLATFORM-BOUND | allow 23.9 (control domP95 19.3×1) |
| flat | 50.replace.emitP50 | 0.30 ± 0.00 | 9.16 ± 3.36 | 30.5× | PLATFORM-BOUND | allow 9.5 (control emitP50 6.2×1) |
| flat | 50.replace.emitP95 | 1.70 ± 0.98 | 22.58 ± 8.07 | 13.3× | PLATFORM-BOUND | allow 28.0 (control emitP95 19.0×1) |
| flat | 50.replace.domP50 | 1.20 ± 0.42 | 9.52 ± 3.46 | 7.9× | PLATFORM-BOUND | allow 10.5 (control domP50 6.6×1) |
| flat | 50.replace.domP95 | 8.10 ± 1.59 | 23.80 ± 8.87 | 2.9× | PLATFORM-BOUND | allow 29.8 (control domP95 19.3×1) |
| flat | 50.burst.lagP50 | 0.32 ± 0.04 | 6.20 ± 0.54 | 19.4× | PLATFORM-BOUND | allow 6.7 (control emitP50 6.2×1) |
| flat | 50.burst.lagP95 | 0.64 ± 0.21 | 15.30 ± 3.37 | 23.9× | PLATFORM-BOUND | allow 22.5 (control emitP95 19.0×1) |
| flat | 50.burst.endLag | 0.40 ± 0.17 | 6.02 ± 1.36 | 15.1× | PLATFORM-BOUND | allow 7.7 (control emitP50 6.2×1) |
| flat | 50.burst.maxBacklog | 0.00 ± 0.00 | 2.00 ± 0.00 | 2000000000.0× | FAIL |  |
| flat | 50.heapMb | 3.69 ± 0.07 | 5.08 ± 0.01 | 1.4× | FAIL | code +1.22 MB; data 1.50 -> 1.62 MB |
| flat | 50.pssTotalMb | 222.21 ± 1.95 | 233.66 ± 2.25 | 1.1× | FAIL | allow 6.7 (plugin baseline 2.5 MB) |
| flat | 500.setKey.emitP50 | 0.46 ± 0.05 | 8.06 ± 0.68 | 17.5× | FAIL | allow 6.7 (control emitP50 6.0×1) |
| flat | 500.setKey.emitP95 | 1.28 ± 1.20 | 19.48 ± 2.40 | 15.2× | PLATFORM-BOUND | allow 19.6 (control emitP95 16.0×1) |
| flat | 500.setKey.domP50 | 4.46 ± 1.71 | 8.74 ± 0.92 | 2.0× | PLATFORM-BOUND | allow 8.9 (control domP50 6.3×1) |
| flat | 500.setKey.domP95 | 8.10 ± 1.78 | 20.00 ± 2.53 | 2.5× | PLATFORM-BOUND | allow 20.6 (control domP95 16.3×1) |
| flat | 500.setKeys.emitP50 | 0.50 ± 0.00 | 8.62 ± 0.79 | 17.2× | FAIL | allow 6.8 (control emitP50 6.0×1) |
| flat | 500.setKeys.emitP95 | 4.26 ± 4.10 | 25.46 ± 9.09 | 6.0× | PLATFORM-BOUND | allow 29.2 (control emitP95 16.0×1) |
| flat | 500.setKeys.domP50 | 3.50 ± 1.89 | 9.16 ± 0.69 | 2.6× | PLATFORM-BOUND | allow 8.8 (control domP50 6.3×1) |
| flat | 500.setKeys.domP95 | 11.46 ± 1.37 | 25.98 ± 8.99 | 2.3× | PLATFORM-BOUND | allow 26.6 (control domP95 16.3×1) |
| flat | 500.replace.emitP50 | 0.34 ± 0.05 | 8.66 ± 0.79 | 25.5× | FAIL | allow 6.8 (control emitP50 6.0×1) |
| flat | 500.replace.emitP95 | 2.84 ± 0.80 | 19.66 ± 2.22 | 6.9× | PLATFORM-BOUND | allow 19.0 (control emitP95 16.0×1) |
| flat | 500.replace.domP50 | 1.48 ± 0.45 | 9.08 ± 0.75 | 6.1× | FAIL | allow 7.5 (control domP50 6.3×1) |
| flat | 500.replace.domP95 | 9.12 ± 2.65 | 20.12 ± 2.05 | 2.2× | PLATFORM-BOUND | allow 21.0 (control domP95 16.3×1) |
| flat | 500.burst.lagP50 | 0.40 ± 0.00 | 5.92 ± 0.22 | 14.8× | PLATFORM-BOUND | allow 6.2 (control emitP50 6.0×1) |
| flat | 500.burst.lagP95 | 0.74 ± 0.11 | 11.76 ± 2.15 | 15.9× | PLATFORM-BOUND | allow 18.3 (control emitP95 16.0×1) |
| flat | 500.burst.endLag | 0.38 ± 0.04 | 6.34 ± 1.38 | 16.7× | PLATFORM-BOUND | allow 7.4 (control emitP50 6.0×1) |
| flat | 500.burst.maxBacklog | 0.00 ± 0.00 | 2.00 ± 0.00 | 2000000000.0× | FAIL |  |
| flat | 500.heapMb | 4.10 ± 0.07 | 5.57 ± 0.01 | 1.4× | FAIL | code +1.23 MB; data 1.89 -> 2.07 MB |
| flat | 500.pssTotalMb | 225.09 ± 1.55 | 234.52 ± 2.67 | 1.0× | FAIL | allow 6.8 (plugin baseline 2.5 MB) |
| flat | 5000.setKey.emitP50 | 1.52 ± 0.19 | 9.98 ± 0.46 | 6.6× | FAIL | allow 8.2 (control emitP50 7.6×1) |
| flat | 5000.setKey.emitP95 | 2.96 ± 1.10 | 21.48 ± 2.30 | 7.3× | PLATFORM-BOUND | allow 22.4 (control emitP95 19.0×1) |
| flat | 5000.setKey.domP50 | 3.98 ± 1.64 | 10.80 ± 0.40 | 2.7× | PLATFORM-BOUND | allow 10.0 (control domP50 8.0×1) |
| flat | 5000.setKey.domP95 | 10.22 ± 1.79 | 22.00 ± 2.17 | 2.2× | PLATFORM-BOUND | allow 23.5 (control domP95 19.5×1) |
| flat | 5000.setKeys.emitP50 | 1.50 ± 0.07 | 9.98 ± 0.50 | 6.7× | FAIL | allow 8.1 (control emitP50 7.6×1) |
| flat | 5000.setKeys.emitP95 | 5.20 ± 3.00 | 20.92 ± 2.94 | 4.0× | PLATFORM-BOUND | allow 25.0 (control emitP95 19.0×1) |
| flat | 5000.setKeys.domP50 | 3.10 ± 0.32 | 10.78 ± 0.75 | 3.5× | PLATFORM-BOUND | allow 9.0 (control domP50 8.0×1) |
| flat | 5000.setKeys.domP95 | 10.08 ± 1.15 | 21.34 ± 3.06 | 2.1× | PLATFORM-BOUND | allow 23.7 (control domP95 19.5×1) |
| flat | 5000.replace.emitP50 | 0.38 ± 0.08 | 12.86 ± 0.65 | 33.8× | FAIL | allow 8.3 (control emitP50 7.6×1) |
| flat | 5000.replace.emitP95 | 3.16 ± 2.34 | 21.34 ± 4.07 | 6.8× | PLATFORM-BOUND | allow 25.4 (control emitP95 19.0×1) |
| flat | 5000.replace.domP50 | 1.64 ± 0.23 | 13.62 ± 0.52 | 8.3× | FAIL | allow 8.7 (control domP50 8.0×1) |
| flat | 5000.replace.domP95 | 7.30 ± 0.86 | 21.98 ± 4.23 | 3.0× | PLATFORM-BOUND | allow 24.6 (control domP95 19.5×1) |
| flat | 5000.burst.lagP50 | 1.30 ± 0.07 | 7.84 ± 0.21 | 6.0× | PLATFORM-BOUND | allow 7.9 (control emitP50 7.6×1) |
| flat | 5000.burst.lagP95 | 2.10 ± 0.29 | 14.58 ± 2.34 | 6.9× | PLATFORM-BOUND | allow 21.7 (control emitP95 19.0×1) |
| flat | 5000.burst.endLag | 1.22 ± 0.13 | 8.96 ± 1.96 | 7.3× | PLATFORM-BOUND | allow 9.7 (control emitP50 7.6×1) |
| flat | 5000.burst.maxBacklog | 0.00 ± 0.00 | 2.00 ± 0.00 | 2000000000.0× | FAIL |  |
| flat | 5000.heapMb | 8.07 ± 0.07 | 9.95 ± 0.00 | 1.2× | FAIL | code +1.28 MB; data 5.72 -> 6.26 MB |
| flat | 5000.pssTotalMb | 231.28 ± 3.22 | 243.26 ± 1.26 | 1.1× | FAIL | allow 7.0 (plugin baseline 2.5 MB) |
| workflow | edit_d1.emitP50 | 0.34 ± 0.05 | 8.04 ± 0.89 | 23.6× | FAIL | allow 7.1 (control emitP50 6.2×1) |
| workflow | edit_d1.emitP95 | 0.90 ± 0.23 | 18.94 ± 4.22 | 21.0× | PLATFORM-BOUND | allow 25.5 (control emitP95 21.1×1) |
| workflow | edit_d1.domP50 | 4.02 ± 2.01 | 8.62 ± 0.99 | 2.1× | PLATFORM-BOUND | allow 9.6 (control domP50 6.6×1) |
| workflow | edit_d1.domP95 | 7.70 ± 1.90 | 19.52 ± 4.10 | 2.5× | PLATFORM-BOUND | allow 28.7 (control domP95 22.7×1) |
| workflow | edit_d4.emitP50 | 0.40 ± 0.07 | 7.60 ± 0.33 | 19.0× | FAIL | allow 6.6 (control emitP50 6.2×1) |
| workflow | edit_d4.emitP95 | 1.48 ± 0.95 | 18.00 ± 3.67 | 12.2× | PLATFORM-BOUND | allow 25.7 (control emitP95 21.1×1) |
| workflow | edit_d4.domP50 | 2.54 ± 1.94 | 8.12 ± 0.39 | 3.2× | PLATFORM-BOUND | allow 9.0 (control domP50 6.6×1) |
| workflow | edit_d4.domP95 | 8.12 ± 1.67 | 18.82 ± 3.92 | 2.3× | PLATFORM-BOUND | allow 28.3 (control domP95 22.7×1) |
| workflow | edit_d10.emitP50 | 0.42 ± 0.04 | 7.94 ± 0.50 | 18.9× | FAIL | allow 6.7 (control emitP50 6.2×1) |
| workflow | edit_d10.emitP95 | 1.16 ± 0.42 | 16.08 ± 2.80 | 13.9× | PLATFORM-BOUND | allow 24.3 (control emitP95 21.1×1) |
| workflow | edit_d10.domP50 | 2.00 ± 0.79 | 8.52 ± 0.56 | 4.3× | PLATFORM-BOUND | allow 8.0 (control domP50 6.6×1) |
| workflow | edit_d10.domP95 | 7.98 ± 1.22 | 16.82 ± 2.81 | 2.1× | PLATFORM-BOUND | allow 26.7 (control domP95 22.7×1) |
| workflow | loadCycle.emitP50 | 0.42 ± 0.13 | 17.26 ± 2.84 | 41.1× | FAIL | allow 15.4 (control emitP50 6.2×2) |
| workflow | loadCycle.emitP95 | 33.46 ± 0.74 | 58.62 ± 3.75 | 1.8× | PLATFORM-BOUND | allow 46.6 (control emitP95 21.1×2) |
| workflow | loadCycle.domP50 | 0.78 ± 0.26 | 17.56 ± 2.99 | 22.5× | FAIL | allow 16.5 (control domP50 6.6×2) |
| workflow | loadCycle.domP95 | 33.96 ± 0.76 | 59.52 ± 3.11 | 1.8× | PLATFORM-BOUND | allow 49.3 (control domP95 22.7×2) |
| workflow | step.emitP50 | 0.30 ± 0.00 | 6.76 ± 0.67 | 22.5× | PLATFORM-BOUND | allow 6.9 (control emitP50 6.2×1) |
| workflow | step.emitP95 | 1.00 ± 0.21 | 17.44 ± 1.87 | 17.4× | PLATFORM-BOUND | allow 23.1 (control emitP95 21.1×1) |
| workflow | step.domP50 | 2.72 ± 1.99 | 7.28 ± 0.72 | 2.7× | PLATFORM-BOUND | allow 9.4 (control domP50 6.6×1) |
| workflow | step.domP95 | 9.20 ± 1.57 | 18.10 ± 2.37 | 2.0× | PLATFORM-BOUND | allow 26.7 (control domP95 22.7×1) |
| workflow | reset.emitP50 | 0.24 ± 0.05 | 24.42 ± 2.59 | 101.8× | FAIL | allow 8.8 (control emitP50 6.2×1) |
| workflow | reset.emitP95 | 0.78 ± 0.44 | 41.10 ± 6.24 | 52.7× | FAIL | allow 27.7 (control emitP95 21.1×1) |
| workflow | reset.domP50 | 0.30 ± 0.10 | 24.42 ± 2.59 | 81.4× | FAIL | allow 9.3 (control domP50 6.6×1) |
| workflow | reset.domP95 | 2.14 ± 1.14 | 41.26 ± 5.96 | 19.3× | FAIL | allow 29.8 (control domP95 22.7×1) |
| workflow | append100.emitP50 | 0.38 ± 0.04 | 15.10 ± 3.49 | 39.7× | FAIL | allow 9.7 (control emitP50 6.2×1) |
| workflow | append100.emitP95 | 1.24 ± 1.00 | 50.48 ± 16.36 | 40.7× | FAIL | allow 38.4 (control emitP95 21.1×1) |
| workflow | append100.domP50 | 1.00 ± 0.21 | 15.70 ± 3.78 | 15.7× | FAIL | allow 10.6 (control domP50 6.6×1) |
| workflow | append100.domP95 | 4.84 ± 1.39 | 50.76 ± 16.41 | 10.5× | FAIL | allow 40.5 (control domP95 22.7×1) |
| workflow | heapMb | 3.87 ± 0.09 | 5.51 ± 0.01 | 1.4× | FAIL | code +1.33 MB; data 1.63 -> 1.88 MB |
| workflow | pssTotalMb | 224.06 ± 2.22 | 237.10 ± 1.24 | 1.1× | FAIL | allow 6.0 (plugin baseline 2.5 MB) |
| workflow | relaunchReadyMs | 1148.82 ± 305.59 | 772.96 ± 274.28 | 0.7× | PASS |  |
| workflow | relaunchHeapMb | 3.38 ± 0.07 | 4.37 ± 0.09 | 1.3× | FAIL | code +0.60 MB; data 1.45 -> 1.83 MB |

## Diagnostic: store-free commit + render control (not a floor)
One durable single-row commit, then a visible DOM text change, sampled exactly like the single-key write (sqlite trials, mean of per-trial percentiles, ms).

| K | control emit p50 | control dom p50 | control dom p95 | setKey emit p50 | setKey dom p50 | setKey dom p95 |
| --- | --- | --- | --- | --- | --- | --- |
| 50 | 6.16 | 6.64 | 19.30 | 7.98 | 8.70 | 22.44 |
| 500 | 5.98 | 6.26 | 16.28 | 8.06 | 8.74 | 20.00 |
| 5000 | 7.58 | 7.96 | 19.50 | 9.98 | 10.80 | 22.00 |

## Diagnostic: device PSS split (MB, means)
| Point | classic app | sqlite app | classic renderer | sqlite renderer |
| --- | --- | --- | --- | --- |
| flat 50 | 126.5 | 131.5 | 95.8 | 102.1 |
| flat 500 | 125.8 | 131.8 | 99.3 | 102.8 |
| flat 5000 | 126.7 | 134.9 | 104.6 | 108.4 |
| workflow | 126.7 | 132.8 | 97.3 | 104.3 |

<details><summary>Raw per-trial data</summary>

```json
[
  {
    "impl": "classic",
    "trial": 1,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.30000000004656613,
          "emitP95": 0.7999999999883585,
          "domP50": 1.599999999976717,
          "domP95": 8
        },
        "setKeys": {
          "emitP50": 0.40000000002328306,
          "emitP95": 0.7999999999883585,
          "domP50": 1,
          "domP95": 10.5
        },
        "replace": {
          "emitP50": 0.29999999998835847,
          "emitP95": 1.1999999999534339,
          "domP50": 1.6000000000349246,
          "domP95": 9
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.29999999998835847,
          "lagP95": 0.5,
          "endLag": 0.29999999998835847,
          "maxBacklog": 0
        },
        "heapMb": 3.7242164611816406,
        "heapCode": 1.8445091247558594,
        "heapData": 1.5053787231445312,
        "pssTotalMb": 219.861328125,
        "pssApp": 124.8330078125,
        "pssRenderer": 95.0283203125
      },
      "500": {
        "setKey": {
          "emitP50": 0.5,
          "emitP95": 3.400000000023283,
          "domP50": 5.599999999976717,
          "domP95": 8
        },
        "setKeys": {
          "emitP50": 0.5,
          "emitP95": 6.2999999999883585,
          "domP50": 4.2999999999883585,
          "domP95": 12
        },
        "replace": {
          "emitP50": 0.3999999999650754,
          "emitP95": 3.3999999999650754,
          "domP50": 1,
          "domP95": 11.799999999988358
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.40000000002328306,
          "lagP95": 0.7999999999883585,
          "endLag": 0.3999999999650754,
          "maxBacklog": 0
        },
        "heapMb": 4.134944915771484,
        "heapCode": 1.851959228515625,
        "heapData": 1.8946685791015625,
        "pssTotalMb": 225.7333984375,
        "pssApp": 126.2255859375,
        "pssRenderer": 99.5078125
      },
      "5000": {
        "setKey": {
          "emitP50": 1.5,
          "emitP95": 2.7000000000116415,
          "domP50": 3.400000000023283,
          "domP95": 12.899999999965075
        },
        "setKeys": {
          "emitP50": 1.5,
          "emitP95": 2.099999999976717,
          "domP50": 3.2000000000116415,
          "domP95": 9.700000000011642
        },
        "replace": {
          "emitP50": 0.3999999999650754,
          "emitP95": 4.7999999999883585,
          "domP50": 2,
          "domP95": 8.400000000023283
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.2999999999883585,
          "lagP95": 1.7000000000116415,
          "endLag": 1.3000000000465661,
          "maxBacklog": 0
        },
        "heapMb": 8.099559783935547,
        "heapCode": 1.8478202819824219,
        "heapData": 5.725063323974609,
        "pssTotalMb": 231.1279296875,
        "pssApp": 127.17578125,
        "pssRenderer": 103.9521484375
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.30000000004656613,
        "emitP95": 0.5999999999767169,
        "domP50": 5.300000000046566,
        "domP95": 6.300000000046566
      },
      "edit_d4": {
        "emitP50": 0.3999999999650754,
        "emitP95": 2.900000000023283,
        "domP50": 1.5,
        "domP95": 7.7999999999883585
      },
      "edit_d10": {
        "emitP50": 0.5,
        "emitP95": 1.6999999999534339,
        "domP50": 1.900000000023283,
        "domP95": 7.5
      },
      "loadCycle": {
        "emitP50": 0.30000000004656613,
        "emitP95": 32.40000000002328,
        "domP50": 0.7000000000116415,
        "domP95": 32.70000000001164
      },
      "step": {
        "emitP50": 0.30000000004656613,
        "emitP95": 1,
        "domP50": 1.2999999999883585,
        "domP95": 9.100000000034925
      },
      "reset": {
        "emitP50": 0.29999999998835847,
        "emitP95": 1.1000000000349246,
        "domP50": 0.40000000002328306,
        "domP95": 1.5
      },
      "append100": {
        "emitP50": 0.40000000002328306,
        "emitP95": 1.2999999999883585,
        "domP50": 1.3000000000465661,
        "domP95": 6.2999999999883585
      },
      "heapMb": 3.9362258911132812,
      "heapCode": 1.9244880676269531,
      "heapData": 1.6340103149414062,
      "pssTotalMb": 223.5966796875,
      "pssApp": 126.6513671875,
      "pssRenderer": 96.9453125,
      "relaunchReadyMs": 622.2000000000116,
      "relaunchHeapMb": 3.351482391357422,
      "relaunchHeapCode": 1.5398826599121094,
      "relaunchHeapData": 1.4461288452148438
    }
  },
  {
    "impl": "sqlite",
    "trial": 1,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 8.900000000023283,
          "emitP95": 19.600000000034925,
          "domP50": 9.600000000034925,
          "domP95": 20.20000000001164
        },
        "setKeys": {
          "emitP50": 7.900000000023283,
          "emitP95": 23.400000000023283,
          "domP50": 8.599999999976717,
          "domP95": 23.70000000001164
        },
        "replace": {
          "emitP50": 15.100000000034925,
          "emitP95": 34.90000000002328,
          "domP50": 15.599999999976717,
          "domP95": 37.70000000001164
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 6.899999999965075,
          "lagP95": 16.300000000046566,
          "endLag": 4.5,
          "maxBacklog": 2
        },
        "heapMb": 5.074459075927734,
        "heapCode": 3.020465850830078,
        "heapData": 1.6150169372558594,
        "pssTotalMb": 231.212890625,
        "pssApp": 130.09765625,
        "pssRenderer": 101.115234375,
        "control": {
          "emitP50": 5.599999999976717,
          "emitP95": 16.5,
          "domP50": 6,
          "domP95": 16.899999999965075
        },
        "fCommitP50": 3.2000000000116415,
        "fCommitP95": 5.7000000000116415
      },
      "500": {
        "setKey": {
          "emitP50": 9,
          "emitP95": 19.899999999965075,
          "domP50": 10,
          "domP95": 20.20000000001164
        },
        "setKeys": {
          "emitP50": 8.199999999953434,
          "emitP95": 20.29999999998836,
          "domP50": 8.900000000023283,
          "domP95": 20.79999999998836
        },
        "replace": {
          "emitP50": 8.5,
          "emitP95": 18.20000000001164,
          "domP50": 8.899999999965075,
          "domP95": 18.70000000001164
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 6.100000000034925,
          "lagP95": 15.200000000011642,
          "endLag": 5.599999999976717,
          "maxBacklog": 2
        },
        "heapMb": 5.579780578613281,
        "heapCode": 3.0550003051757812,
        "heapData": 2.0687599182128906,
        "pssTotalMb": 231.6865234375,
        "pssApp": 130.1376953125,
        "pssRenderer": 101.548828125,
        "control": {
          "emitP50": 7.399999999965075,
          "emitP95": 11.299999999988358,
          "domP50": 7.7000000000116415,
          "domP95": 11.5
        },
        "fCommitP50": 3.2999999999883585,
        "fCommitP95": 6.599999999976717
      },
      "5000": {
        "setKey": {
          "emitP50": 9.5,
          "emitP95": 25,
          "domP50": 10.199999999953434,
          "domP95": 25.399999999965075
        },
        "setKeys": {
          "emitP50": 10,
          "emitP95": 19.300000000046566,
          "domP50": 10.699999999953434,
          "domP95": 19.70000000001164
        },
        "replace": {
          "emitP50": 13.899999999965075,
          "emitP95": 17.599999999976717,
          "domP50": 14.399999999965075,
          "domP95": 17.900000000023283
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 7.7999999999883585,
          "lagP95": 12.600000000034925,
          "endLag": 8.400000000023283,
          "maxBacklog": 2
        },
        "heapMb": 9.948562622070312,
        "heapCode": 3.091907501220703,
        "heapData": 6.259418487548828,
        "pssTotalMb": 241.50390625,
        "pssApp": 134.0556640625,
        "pssRenderer": 107.4482421875,
        "control": {
          "emitP50": 8.100000000034925,
          "emitP95": 17.5,
          "domP50": 8.300000000046566,
          "domP95": 18.599999999976717
        },
        "fCommitP50": 3.2000000000116415,
        "fCommitP95": 12.400000000023283
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 8.100000000034925,
        "emitP95": 16.100000000034925,
        "domP50": 8.800000000046566,
        "domP95": 17.100000000034925
      },
      "edit_d4": {
        "emitP50": 8,
        "emitP95": 15.700000000011642,
        "domP50": 8.5,
        "domP95": 16.099999999976717
      },
      "edit_d10": {
        "emitP50": 7.7999999999883585,
        "emitP95": 16.100000000034925,
        "domP50": 8.399999999965075,
        "domP95": 17.5
      },
      "loadCycle": {
        "emitP50": 16.79999999998836,
        "emitP95": 58.5,
        "domP50": 16.900000000023283,
        "domP95": 59.100000000034925
      },
      "step": {
        "emitP50": 6,
        "emitP95": 15.799999999988358,
        "domP50": 6.599999999976717,
        "domP95": 16.199999999953434
      },
      "reset": {
        "emitP50": 28.5,
        "emitP95": 30.79999999998836,
        "domP50": 28.5,
        "domP95": 31.5
      },
      "append100": {
        "emitP50": 13.299999999988358,
        "emitP95": 57.399999999965075,
        "domP50": 13.700000000011642,
        "domP95": 57.5
      },
      "control": {
        "emitP50": 5.900000000023283,
        "emitP95": 22.100000000034925,
        "domP50": 6.2000000000116415,
        "domP95": 23.20000000001164
      },
      "heapMb": 5.5072021484375,
      "heapCode": 3.191661834716797,
      "heapData": 1.8677711486816406,
      "pssTotalMb": 235.361328125,
      "pssApp": 132.1298828125,
      "pssRenderer": 103.2314453125,
      "relaunchReadyMs": 766.1000000000349,
      "relaunchHeapMb": 4.330772399902344,
      "relaunchHeapCode": 2.1288528442382812,
      "relaunchHeapData": 1.8263473510742188
    }
  },
  {
    "impl": "sqlite",
    "trial": 2,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 9.099999999976717,
          "emitP95": 21.900000000023283,
          "domP50": 9.700000000011642,
          "domP95": 22.5
        },
        "setKeys": {
          "emitP50": 8.799999999988358,
          "emitP95": 23.70000000001164,
          "domP50": 9.099999999976717,
          "domP95": 24
        },
        "replace": {
          "emitP50": 7.2000000000116415,
          "emitP95": 24.70000000001164,
          "domP50": 7.400000000023283,
          "domP95": 26.100000000034925
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 6.400000000023283,
          "lagP95": 16.400000000023283,
          "endLag": 7.599999999976717,
          "maxBacklog": 2
        },
        "heapMb": 5.08624267578125,
        "heapCode": 3.030609130859375,
        "heapData": 1.6157493591308594,
        "pssTotalMb": 231.4208984375,
        "pssApp": 130.21875,
        "pssRenderer": 101.2021484375,
        "control": {
          "emitP50": 5.600000000034925,
          "emitP95": 23.29999999998836,
          "domP50": 6,
          "domP95": 23.600000000034925
        },
        "fCommitP50": 3.2999999999883585,
        "fCommitP95": 8.799999999988358
      },
      "500": {
        "setKey": {
          "emitP50": 8.299999999988358,
          "emitP95": 19.900000000023283,
          "domP50": 9.099999999976717,
          "domP95": 20.400000000023283
        },
        "setKeys": {
          "emitP50": 8.299999999988358,
          "emitP95": 14.700000000011642,
          "domP50": 9.100000000034925,
          "domP95": 15.400000000023283
        },
        "replace": {
          "emitP50": 7.600000000034925,
          "emitP95": 19.600000000034925,
          "domP50": 8.100000000034925,
          "domP95": 20.100000000034925
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 6.100000000034925,
          "lagP95": 12.5,
          "endLag": 8.299999999988358,
          "maxBacklog": 2
        },
        "heapMb": 5.5677947998046875,
        "heapCode": 3.0439720153808594,
        "heapData": 2.0687103271484375,
        "pssTotalMb": 232.095703125,
        "pssApp": 130.37109375,
        "pssRenderer": 101.724609375,
        "control": {
          "emitP50": 6.199999999953434,
          "emitP95": 16.600000000034925,
          "domP50": 6.399999999965075,
          "domP95": 16.79999999998836
        },
        "fCommitP50": 3.300000000046566,
        "fCommitP95": 6.300000000046566
      },
      "5000": {
        "setKey": {
          "emitP50": 10.099999999976717,
          "emitP95": 20.300000000046566,
          "domP50": 10.599999999976717,
          "domP95": 20.800000000046566
        },
        "setKeys": {
          "emitP50": 10.799999999988358,
          "emitP95": 25.900000000023283,
          "domP50": 11.200000000011642,
          "domP95": 26.5
        },
        "replace": {
          "emitP50": 12.200000000011642,
          "emitP95": 21.800000000046566,
          "domP50": 13.200000000011642,
          "domP95": 22.70000000001164
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 8,
          "lagP95": 16.29999999998836,
          "endLag": 6.399999999965075,
          "maxBacklog": 2
        },
        "heapMb": 9.958415985107422,
        "heapCode": 3.100902557373047,
        "heapData": 6.259807586669922,
        "pssTotalMb": 242.7998046875,
        "pssApp": 135.3134765625,
        "pssRenderer": 107.486328125,
        "control": {
          "emitP50": 12.900000000023283,
          "emitP95": 30.300000000046566,
          "domP50": 13.400000000023283,
          "domP95": 30.5
        },
        "fCommitP50": 4.5,
        "fCommitP95": 9.300000000046566
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 8.5,
        "emitP95": 26.099999999976717,
        "domP50": 9.099999999976717,
        "domP95": 26.5
      },
      "edit_d4": {
        "emitP50": 7.700000000069849,
        "emitP95": 23.300000000046566,
        "domP50": 8.5,
        "domP95": 23.599999999976717
      },
      "edit_d10": {
        "emitP50": 7.200000000069849,
        "emitP95": 13.70000000006985,
        "domP50": 7.599999999976717,
        "domP95": 14.100000000093132
      },
      "loadCycle": {
        "emitP50": 20.800000000046566,
        "emitP95": 63.90000000002328,
        "domP50": 21.300000000046566,
        "domP95": 64.40000000002328
      },
      "step": {
        "emitP50": 7.099999999976717,
        "emitP95": 19.5,
        "domP50": 8.099999999976717,
        "domP95": 21.399999999906868
      },
      "reset": {
        "emitP50": 25.099999999976717,
        "emitP95": 39.79999999993015,
        "domP50": 25.099999999976717,
        "domP95": 39.79999999993015
      },
      "append100": {
        "emitP50": 11.400000000023283,
        "emitP95": 21.5,
        "domP50": 11.800000000046566,
        "domP95": 21.70000000006985
      },
      "control": {
        "emitP50": 6.400000000023283,
        "emitP95": 22.800000000046566,
        "domP50": 6.700000000069849,
        "domP95": 23.100000000093132
      },
      "heapMb": 5.507575988769531,
      "heapCode": 3.187488555908203,
      "heapData": 1.8722915649414062,
      "pssTotalMb": 236.294921875,
      "pssApp": 133.0625,
      "pssRenderer": 103.232421875,
      "relaunchReadyMs": 878.5,
      "relaunchHeapMb": 4.3303070068359375,
      "relaunchHeapCode": 2.1289291381835938,
      "relaunchHeapData": 1.8259124755859375
    }
  },
  {
    "impl": "classic",
    "trial": 2,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.30000000004656613,
          "emitP95": 0.6000000000931323,
          "domP50": 5.400000000023283,
          "domP95": 6.900000000023283
        },
        "setKeys": {
          "emitP50": 0.30000000004656613,
          "emitP95": 1,
          "domP50": 1.2999999999301508,
          "domP95": 6.199999999953434
        },
        "replace": {
          "emitP50": 0.30000000004656613,
          "emitP95": 0.8999999999068677,
          "domP50": 1.6999999999534339,
          "domP95": 7.400000000023283
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.39999999990686774,
          "lagP95": 1,
          "endLag": 0.30000000004656613,
          "maxBacklog": 0
        },
        "heapMb": 3.7224578857421875,
        "heapCode": 1.8427276611328125,
        "heapData": 1.5053787231445312,
        "pssTotalMb": 221.4296875,
        "pssApp": 126.318359375,
        "pssRenderer": 95.111328125
      },
      "500": {
        "setKey": {
          "emitP50": 0.5,
          "emitP95": 1,
          "domP50": 1.7000000000698492,
          "domP95": 7.299999999930151
        },
        "setKeys": {
          "emitP50": 0.5,
          "emitP95": 10.5,
          "domP50": 1,
          "domP95": 11.800000000046566
        },
        "replace": {
          "emitP50": 0.40000000002328306,
          "emitP95": 3,
          "domP50": 1.400000000023283,
          "domP95": 11.099999999976717
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.40000000002328306,
          "lagP95": 0.7000000000698492,
          "endLag": 0.30000000004656613,
          "maxBacklog": 0
        },
        "heapMb": 4.130805969238281,
        "heapCode": 1.8480758666992188,
        "heapData": 1.8946685791015625,
        "pssTotalMb": 222.501953125,
        "pssApp": 124.26953125,
        "pssRenderer": 98.232421875
      },
      "5000": {
        "setKey": {
          "emitP50": 1.1999999999534339,
          "emitP95": 1.7000000000698492,
          "domP50": 6.900000000023283,
          "domP95": 8
        },
        "setKeys": {
          "emitP50": 1.400000000023283,
          "emitP95": 6.899999999906868,
          "domP50": 2.799999999930151,
          "domP95": 8.599999999976717
        },
        "replace": {
          "emitP50": 0.5,
          "emitP95": 2.199999999953434,
          "domP50": 1.7000000000698492,
          "domP95": 7.5
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.2000000000698492,
          "lagP95": 2.400000000023283,
          "endLag": 1.2000000000698492,
          "maxBacklog": 0
        },
        "heapMb": 7.939891815185547,
        "heapCode": 1.6928977966308594,
        "heapData": 5.722270965576172,
        "pssTotalMb": 225.7744140625,
        "pssApp": 122.9873046875,
        "pssRenderer": 102.787109375
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.2999999999301508,
        "emitP95": 0.6999999999534339,
        "domP50": 5.5,
        "domP95": 6.399999999906868
      },
      "edit_d4": {
        "emitP50": 0.40000000002328306,
        "emitP95": 0.7000000000698492,
        "domP50": 0.9000000000232831,
        "domP95": 5.699999999953434
      },
      "edit_d10": {
        "emitP50": 0.40000000002328306,
        "emitP95": 1,
        "domP50": 1.599999999976717,
        "domP95": 7.700000000069849
      },
      "loadCycle": {
        "emitP50": 0.5,
        "emitP95": 34.09999999997672,
        "domP50": 0.7000000000698492,
        "domP95": 34.5
      },
      "step": {
        "emitP50": 0.30000000004656613,
        "emitP95": 1.1999999999534339,
        "domP50": 1.3000000000465661,
        "domP95": 11.199999999953434
      },
      "reset": {
        "emitP50": 0.2000000000698492,
        "emitP95": 0.5,
        "domP50": 0.2000000000698492,
        "domP95": 2.099999999976717
      },
      "append100": {
        "emitP50": 0.39999999990686774,
        "emitP95": 1.099999999976717,
        "domP50": 1,
        "domP95": 3.6000000000931323
      },
      "heapMb": 3.7772445678710938,
      "heapCode": 1.7702140808105469,
      "heapData": 1.6310348510742188,
      "pssTotalMb": 220.5810546875,
      "pssApp": 124.8095703125,
      "pssRenderer": 95.771484375,
      "relaunchReadyMs": 1286.0999999999767,
      "relaunchHeapMb": 3.3516082763671875,
      "relaunchHeapCode": 1.5399971008300781,
      "relaunchHeapData": 1.4461288452148438
    }
  },
  {
    "impl": "classic",
    "trial": 3,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.40000000002328306,
          "emitP95": 1,
          "domP50": 1.599999999976717,
          "domP95": 6.699999999953434
        },
        "setKeys": {
          "emitP50": 0.40000000002328306,
          "emitP95": 0.7999999999301508,
          "domP50": 1.1999999999534339,
          "domP95": 7.400000000023283
        },
        "replace": {
          "emitP50": 0.30000000004656613,
          "emitP95": 3.200000000069849,
          "domP50": 0.9000000000232831,
          "domP95": 6
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.30000000004656613,
          "lagP95": 0.5,
          "endLag": 0.39999999990686774,
          "maxBacklog": 0
        },
        "heapMb": 3.724254608154297,
        "heapCode": 1.8445472717285156,
        "heapData": 1.5053787231445312,
        "pssTotalMb": 221.7177734375,
        "pssApp": 126.3916015625,
        "pssRenderer": 95.326171875
      },
      "500": {
        "setKey": {
          "emitP50": 0.39999999990686774,
          "emitP95": 0.5,
          "domP50": 5.699999999953434,
          "domP95": 7
        },
        "setKeys": {
          "emitP50": 0.5,
          "emitP95": 1.2000000000698492,
          "domP50": 5.799999999930151,
          "domP95": 13.20000000006985
        },
        "replace": {
          "emitP50": 0.30000000004656613,
          "emitP95": 3.5,
          "domP50": 1.099999999976717,
          "domP95": 5.399999999906868
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.40000000002328306,
          "lagP95": 0.9000000000232831,
          "endLag": 0.40000000002328306,
          "maxBacklog": 0
        },
        "heapMb": 4.134914398193359,
        "heapCode": 1.8519287109375,
        "heapData": 1.8946685791015625,
        "pssTotalMb": 225.1708984375,
        "pssApp": 126.041015625,
        "pssRenderer": 99.1298828125
      },
      "5000": {
        "setKey": {
          "emitP50": 1.6999999999534339,
          "emitP95": 4.099999999976717,
          "domP50": 3.300000000046566,
          "domP95": 10.399999999906868
        },
        "setKeys": {
          "emitP50": 1.5,
          "emitP95": 9.5,
          "domP50": 3.599999999976717,
          "domP95": 10.599999999976717
        },
        "replace": {
          "emitP50": 0.30000000004656613,
          "emitP95": 1.1000000000931323,
          "domP50": 1.400000000023283,
          "domP95": 6
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.400000000023283,
          "lagP95": 2.200000000069849,
          "endLag": 1.099999999976717,
          "maxBacklog": 0
        },
        "heapMb": 8.095535278320312,
        "heapCode": 1.844024658203125,
        "heapData": 5.725063323974609,
        "pssTotalMb": 233.16015625,
        "pssApp": 127.7734375,
        "pssRenderer": 105.38671875
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.40000000002328306,
        "emitP95": 1.1000000000931323,
        "domP50": 1.400000000023283,
        "domP95": 10.599999999976717
      },
      "edit_d4": {
        "emitP50": 0.5,
        "emitP95": 1.099999999976717,
        "domP50": 4,
        "domP95": 10.099999999976717
      },
      "edit_d10": {
        "emitP50": 0.40000000002328306,
        "emitP95": 0.9000000000232831,
        "domP50": 1.2000000000698492,
        "domP95": 7
      },
      "loadCycle": {
        "emitP50": 0.40000000002328306,
        "emitP95": 34.20000000006985,
        "domP50": 0.5,
        "domP95": 34.59999999997672
      },
      "step": {
        "emitP50": 0.30000000004656613,
        "emitP95": 0.9000000000232831,
        "domP50": 4.800000000046566,
        "domP95": 9.400000000023283
      },
      "reset": {
        "emitP50": 0.2999999999301508,
        "emitP95": 0.5,
        "domP50": 0.2999999999301508,
        "domP95": 1
      },
      "append100": {
        "emitP50": 0.40000000002328306,
        "emitP95": 2.8999999999068677,
        "domP50": 1,
        "domP95": 3.799999999930151
      },
      "heapMb": 3.935382843017578,
      "heapCode": 1.923675537109375,
      "heapData": 1.6340103149414062,
      "pssTotalMb": 225.9453125,
      "pssApp": 127.6376953125,
      "pssRenderer": 98.3076171875,
      "relaunchReadyMs": 1149.9000000000233,
      "relaunchHeapMb": 3.5087203979492188,
      "relaunchHeapCode": 1.6934318542480469,
      "relaunchHeapData": 1.4481620788574219
    }
  },
  {
    "impl": "sqlite",
    "trial": 3,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 6.799999999930151,
          "emitP95": 25.900000000023283,
          "domP50": 7.300000000046566,
          "domP95": 26.300000000046566
        },
        "setKeys": {
          "emitP50": 9.099999999976717,
          "emitP95": 16.800000000046566,
          "domP50": 9.699999999953434,
          "domP95": 17.20000000006985
        },
        "replace": {
          "emitP50": 7.5,
          "emitP95": 13.29999999993015,
          "domP50": 7.800000000046566,
          "domP95": 14.399999999906868
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 5.700000000069849,
          "lagP95": 16,
          "endLag": 6.599999999976717,
          "maxBacklog": 2
        },
        "heapMb": 5.086658477783203,
        "heapCode": 3.030536651611328,
        "heapData": 1.6162376403808594,
        "pssTotalMb": 234.5556640625,
        "pssApp": 131.8173828125,
        "pssRenderer": 102.73828125,
        "control": {
          "emitP50": 7.699999999953434,
          "emitP95": 19.5,
          "domP50": 8.099999999976717,
          "domP95": 19.79999999993015
        },
        "fCommitP50": 3.299999999930151,
        "fCommitP95": 12.300000000046566
      },
      "500": {
        "setKey": {
          "emitP50": 7.5,
          "emitP95": 15.900000000023283,
          "domP50": 8,
          "domP95": 16.20000000006985
        },
        "setKeys": {
          "emitP50": 9.800000000046566,
          "emitP95": 39,
          "domP50": 10,
          "domP95": 39.40000000002328
        },
        "replace": {
          "emitP50": 8.800000000046566,
          "emitP95": 23,
          "domP50": 9.20000000006985,
          "domP95": 23.199999999953434
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 6,
          "lagP95": 10.600000000093132,
          "endLag": 7,
          "maxBacklog": 2
        },
        "heapMb": 5.577526092529297,
        "heapCode": 3.053028106689453,
        "heapData": 2.0684661865234375,
        "pssTotalMb": 238.1552734375,
        "pssApp": 134.6318359375,
        "pssRenderer": 103.5234375,
        "control": {
          "emitP50": 5.300000000046566,
          "emitP95": 19.099999999976717,
          "domP50": 5.599999999976717,
          "domP95": 19.399999999906868
        },
        "fCommitP50": 3.599999999976717,
        "fCommitP95": 9
      },
      "5000": {
        "setKey": {
          "emitP50": 10.300000000046566,
          "emitP95": 18.79999999993015,
          "domP50": 11,
          "domP95": 19.599999999976717
        },
        "setKeys": {
          "emitP50": 9.5,
          "emitP95": 19,
          "domP50": 9.900000000023283,
          "domP95": 19.300000000046566
        },
        "replace": {
          "emitP50": 12.599999999976717,
          "emitP95": 28.099999999976717,
          "domP50": 13.300000000046566,
          "domP95": 28.899999999906868
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 8,
          "lagP95": 12.699999999953434,
          "endLag": 10.20000000006985,
          "maxBacklog": 2
        },
        "heapMb": 9.95052719116211,
        "heapCode": 3.094409942626953,
        "heapData": 6.259422302246094,
        "pssTotalMb": 244.9501953125,
        "pssApp": 135.76171875,
        "pssRenderer": 109.1884765625,
        "control": {
          "emitP50": 5.199999999953434,
          "emitP95": 17.199999999953434,
          "domP50": 5.799999999930151,
          "domP95": 17.5
        },
        "fCommitP50": 3.099999999976717,
        "fCommitP95": 13.199999999953434
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 6.900000000023283,
        "emitP95": 17.699999999953434,
        "domP50": 7.400000000023283,
        "domP95": 18.199999999953434
      },
      "edit_d4": {
        "emitP50": 7.5,
        "emitP95": 13.800000000046566,
        "domP50": 7.900000000023283,
        "domP95": 14.400000000023283
      },
      "edit_d10": {
        "emitP50": 8.5,
        "emitP95": 20.800000000046566,
        "domP50": 8.900000000023283,
        "domP95": 21.199999999953434
      },
      "loadCycle": {
        "emitP50": 13,
        "emitP95": 58.39999999990687,
        "domP50": 13.100000000093132,
        "domP95": 59.09999999997672
      },
      "step": {
        "emitP50": 6.300000000046566,
        "emitP95": 17,
        "domP50": 6.700000000069849,
        "domP95": 17.300000000046566
      },
      "reset": {
        "emitP50": 24,
        "emitP95": 45,
        "domP50": 24,
        "domP95": 45
      },
      "append100": {
        "emitP50": 14,
        "emitP95": 61.29999999993015,
        "domP50": 14.300000000046566,
        "domP95": 61.699999999953434
      },
      "control": {
        "emitP50": 6.099999999976717,
        "emitP95": 16.70000000006985,
        "domP50": 6.299999999930151,
        "domP95": 22.5
      },
      "heapMb": 5.5291748046875,
      "heapCode": 3.195117950439453,
      "heapData": 1.8860931396484375,
      "pssTotalMb": 238.384765625,
      "pssApp": 133.3779296875,
      "pssRenderer": 105.0068359375,
      "relaunchReadyMs": 995,
      "relaunchHeapMb": 4.330631256103516,
      "relaunchHeapCode": 2.1290283203125,
      "relaunchHeapData": 1.8260078430175781
    }
  },
  {
    "impl": "sqlite",
    "trial": 4,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 7.900000000023283,
          "emitP95": 20.399999999906868,
          "domP50": 8.599999999976717,
          "domP95": 20.699999999953434
        },
        "setKeys": {
          "emitP50": 7.5,
          "emitP95": 22.099999999976717,
          "domP50": 7.800000000046566,
          "domP95": 22.599999999976717
        },
        "replace": {
          "emitP50": 7.400000000023283,
          "emitP95": 21.5,
          "domP50": 7.699999999953434,
          "domP95": 21.899999999906868
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 5.599999999976717,
          "lagP95": 9.5,
          "endLag": 6.700000000069849,
          "maxBacklog": 2
        },
        "heapMb": 5.085014343261719,
        "heapCode": 3.029430389404297,
        "heapData": 1.6157493591308594,
        "pssTotalMb": 234.7998046875,
        "pssApp": 131.931640625,
        "pssRenderer": 102.8681640625,
        "control": {
          "emitP50": 5.199999999953434,
          "emitP95": 17.70000000006985,
          "domP50": 6,
          "domP95": 18.100000000093132
        },
        "fCommitP50": 3.200000000069849,
        "fCommitP95": 4.400000000023283
      },
      "500": {
        "setKey": {
          "emitP50": 8.199999999953434,
          "emitP95": 22.599999999976717,
          "domP50": 8.900000000023283,
          "domP95": 23.29999999993015
        },
        "setKeys": {
          "emitP50": 9,
          "emitP95": 27.599999999976717,
          "domP50": 9.599999999976717,
          "domP95": 28
        },
        "replace": {
          "emitP50": 9.79999999993015,
          "emitP95": 20.29999999993015,
          "domP50": 10.199999999953434,
          "domP95": 20.699999999953434
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 5.599999999976717,
          "lagP95": 10.599999999976717,
          "endLag": 4.700000000069849,
          "maxBacklog": 2
        },
        "heapMb": 5.565315246582031,
        "heapCode": 3.0413589477539062,
        "heapData": 2.0689773559570312,
        "pssTotalMb": 235.1533203125,
        "pssApp": 131.654296875,
        "pssRenderer": 103.4990234375,
        "control": {
          "emitP50": 5.799999999930151,
          "emitP95": 15.599999999976717,
          "domP50": 6.099999999976717,
          "domP95": 16
        },
        "fCommitP50": 3.3999999999068677,
        "fCommitP95": 6.899999999906868
      },
      "5000": {
        "setKey": {
          "emitP50": 10.5,
          "emitP95": 21.899999999906868,
          "domP50": 11.20000000006985,
          "domP95": 22.29999999993015
        },
        "setKeys": {
          "emitP50": 9.699999999953434,
          "emitP95": 19.099999999976717,
          "domP50": 11.79999999993015,
          "domP95": 19.400000000023283
        },
        "replace": {
          "emitP50": 13,
          "emitP95": 19.300000000046566,
          "domP50": 13.900000000023283,
          "domP95": 19.800000000046566
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 7.5,
          "lagP95": 13.5,
          "endLag": 11.5,
          "maxBacklog": 2
        },
        "heapMb": 9.948188781738281,
        "heapCode": 3.091632843017578,
        "heapData": 6.259544372558594,
        "pssTotalMb": 243.4560546875,
        "pssApp": 134.4765625,
        "pssRenderer": 108.9794921875,
        "control": {
          "emitP50": 6.200000000069849,
          "emitP95": 14.100000000093132,
          "domP50": 6.5,
          "domP95": 14.600000000093132
        },
        "fCommitP50": 3.5,
        "fCommitP95": 6.899999999906868
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 7.5,
        "emitP95": 19.099999999976717,
        "domP50": 7.900000000023283,
        "domP95": 19.599999999976717
      },
      "edit_d4": {
        "emitP50": 7.699999999953434,
        "emitP95": 19.599999999976717,
        "domP50": 8.099999999976717,
        "domP95": 22.099999999976717
      },
      "edit_d10": {
        "emitP50": 8.300000000046566,
        "emitP95": 14.29999999993015,
        "domP50": 8.70000000006985,
        "domP95": 14.699999999953434
      },
      "loadCycle": {
        "emitP50": 17.29999999993015,
        "emitP95": 59,
        "domP50": 17.79999999993015,
        "domP95": 59.300000000046566
      },
      "step": {
        "emitP50": 6.700000000069849,
        "emitP95": 19.300000000046566,
        "domP50": 7,
        "domP95": 19.699999999953434
      },
      "reset": {
        "emitP50": 22,
        "emitP95": 46.199999999953434,
        "domP50": 22,
        "domP95": 46.199999999953434
      },
      "append100": {
        "emitP50": 20.5,
        "emitP95": 57.20000000006985,
        "domP50": 21.5,
        "domP95": 57.60000000009313
      },
      "control": {
        "emitP50": 5.799999999930151,
        "emitP95": 20.79999999993015,
        "domP50": 6.900000000023283,
        "domP95": 21.199999999953434
      },
      "heapMb": 5.515369415283203,
      "heapCode": 3.190277099609375,
      "heapData": 1.877197265625,
      "pssTotalMb": 237.6494140625,
      "pssApp": 132.7587890625,
      "pssRenderer": 104.890625,
      "relaunchReadyMs": 305.19999999995343,
      "relaunchHeapMb": 4.541942596435547,
      "relaunchHeapCode": 2.334259033203125,
      "relaunchHeapData": 1.8297996520996094
    }
  },
  {
    "impl": "classic",
    "trial": 4,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.2000000000698492,
          "emitP95": 0.5999999999767169,
          "domP50": 5.400000000023283,
          "domP95": 6.699999999953434
        },
        "setKeys": {
          "emitP50": 0.40000000002328306,
          "emitP95": 0.7000000000698492,
          "domP50": 1.099999999976717,
          "domP95": 8.400000000023283
        },
        "replace": {
          "emitP50": 0.30000000004656613,
          "emitP95": 1,
          "domP50": 0.8000000000465661,
          "domP95": 7.900000000023283
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.30000000004656613,
          "lagP95": 0.6000000000931323,
          "endLag": 0.7000000000698492,
          "maxBacklog": 0
        },
        "heapMb": 3.7237815856933594,
        "heapCode": 1.844085693359375,
        "heapData": 1.5053787231445312,
        "pssTotalMb": 225.0947265625,
        "pssApp": 127.953125,
        "pssRenderer": 97.1416015625
      },
      "500": {
        "setKey": {
          "emitP50": 0.5,
          "emitP95": 0.9000000000232831,
          "domP50": 3.900000000023283,
          "domP95": 11.20000000006985
        },
        "setKeys": {
          "emitP50": 0.5,
          "emitP95": 0.8999999999068677,
          "domP50": 4.199999999953434,
          "domP95": 10.699999999953434
        },
        "replace": {
          "emitP50": 0.30000000004656613,
          "emitP95": 1.5,
          "domP50": 1.900000000023283,
          "domP95": 7.5
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.40000000002328306,
          "lagP95": 0.5999999999767169,
          "endLag": 0.40000000002328306,
          "maxBacklog": 0
        },
        "heapMb": 3.9748153686523438,
        "heapCode": 1.6966629028320312,
        "heapData": 1.8917236328125,
        "pssTotalMb": 225.423828125,
        "pssApp": 125.8125,
        "pssRenderer": 99.611328125
      },
      "5000": {
        "setKey": {
          "emitP50": 1.6000000000931323,
          "emitP95": 4.100000000093132,
          "domP50": 3,
          "domP95": 10.400000000023283
        },
        "setKeys": {
          "emitP50": 1.5,
          "emitP95": 4.400000000023283,
          "domP50": 3,
          "domP95": 9.79999999993015
        },
        "replace": {
          "emitP50": 0.40000000002328306,
          "emitP95": 6.399999999906868,
          "domP50": 1.5,
          "domP95": 7.399999999906868
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.3000000000465661,
          "lagP95": 1.900000000023283,
          "endLag": 1.099999999976717,
          "maxBacklog": 0
        },
        "heapMb": 8.100364685058594,
        "heapCode": 1.8484992980957031,
        "heapData": 5.725074768066406,
        "pssTotalMb": 233.6298828125,
        "pssApp": 128.109375,
        "pssRenderer": 105.5205078125
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.2999999999301508,
        "emitP95": 1,
        "domP50": 5.599999999976717,
        "domP95": 6.5
      },
      "edit_d4": {
        "emitP50": 0.30000000004656613,
        "emitP95": 0.7000000000698492,
        "domP50": 5.199999999953434,
        "domP95": 9.20000000006985
      },
      "edit_d10": {
        "emitP50": 0.40000000002328306,
        "emitP95": 0.6999999999534339,
        "domP50": 3.299999999930151,
        "domP95": 7.599999999976717
      },
      "loadCycle": {
        "emitP50": 0.6000000000931323,
        "emitP95": 33.10000000009313,
        "domP50": 0.7999999999301508,
        "domP95": 34.10000000009313
      },
      "step": {
        "emitP50": 0.30000000004656613,
        "emitP95": 0.6999999999534339,
        "domP50": 5,
        "domP95": 6.799999999930151
      },
      "reset": {
        "emitP50": 0.19999999995343387,
        "emitP95": 0.40000000002328306,
        "domP50": 0.19999999995343387,
        "domP95": 2.1000000000931323
      },
      "append100": {
        "emitP50": 0.30000000004656613,
        "emitP95": 0.40000000002328306,
        "domP50": 0.7000000000698492,
        "domP95": 6.400000000023283
      },
      "heapMb": 3.934131622314453,
      "heapCode": 1.9224662780761719,
      "heapData": 1.6340103149414062,
      "pssTotalMb": 225.998046875,
      "pssApp": 127.8095703125,
      "pssRenderer": 98.1884765625,
      "relaunchReadyMs": 1374.5999999999767,
      "relaunchHeapMb": 3.351593017578125,
      "relaunchHeapCode": 1.5399818420410156,
      "relaunchHeapData": 1.4461288452148438
    }
  },
  {
    "impl": "classic",
    "trial": 5,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.40000000002328306,
          "emitP95": 2.300000000046566,
          "domP50": 1.8000000000465661,
          "domP95": 7.699999999953434
        },
        "setKeys": {
          "emitP50": 0.40000000002328306,
          "emitP95": 1,
          "domP50": 5.099999999976717,
          "domP95": 10
        },
        "replace": {
          "emitP50": 0.30000000004656613,
          "emitP95": 2.199999999953434,
          "domP50": 1,
          "domP95": 10.199999999953434
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.30000000004656613,
          "lagP95": 0.5999999999767169,
          "endLag": 0.2999999999301508,
          "maxBacklog": 0
        },
        "heapMb": 3.5639114379882812,
        "heapCode": 1.68896484375,
        "heapData": 1.5024337768554688,
        "pssTotalMb": 222.94921875,
        "pssApp": 126.78125,
        "pssRenderer": 96.16796875
      },
      "500": {
        "setKey": {
          "emitP50": 0.39999999990686774,
          "emitP95": 0.5999999999767169,
          "domP50": 5.400000000023283,
          "domP95": 7
        },
        "setKeys": {
          "emitP50": 0.5,
          "emitP95": 2.400000000023283,
          "domP50": 2.199999999953434,
          "domP95": 9.600000000093132
        },
        "replace": {
          "emitP50": 0.30000000004656613,
          "emitP95": 2.800000000046566,
          "domP50": 2,
          "domP95": 9.800000000046566
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.40000000002328306,
          "lagP95": 0.7000000000698492,
          "endLag": 0.40000000002328306,
          "maxBacklog": 0
        },
        "heapMb": 4.134952545166016,
        "heapCode": 1.8519668579101562,
        "heapData": 1.8946685791015625,
        "pssTotalMb": 226.6142578125,
        "pssApp": 126.5390625,
        "pssRenderer": 100.0751953125
      },
      "5000": {
        "setKey": {
          "emitP50": 1.599999999976717,
          "emitP95": 2.200000000069849,
          "domP50": 3.299999999930151,
          "domP95": 9.400000000023283
        },
        "setKeys": {
          "emitP50": 1.599999999976717,
          "emitP95": 3.1000000000931323,
          "domP50": 2.900000000023283,
          "domP95": 11.70000000006985
        },
        "replace": {
          "emitP50": 0.30000000004656613,
          "emitP95": 1.3000000000465661,
          "domP50": 1.599999999976717,
          "domP95": 7.199999999953434
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.3000000000465661,
          "lagP95": 2.299999999930151,
          "endLag": 1.400000000023283,
          "maxBacklog": 0
        },
        "heapMb": 8.096927642822266,
        "heapCode": 1.8453750610351562,
        "heapData": 5.725063323974609,
        "pssTotalMb": 232.705078125,
        "pssApp": 127.53125,
        "pssRenderer": 105.173828125
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.40000000002328306,
        "emitP95": 1.099999999976717,
        "domP50": 2.300000000046566,
        "domP95": 8.699999999953434
      },
      "edit_d4": {
        "emitP50": 0.40000000002328306,
        "emitP95": 2,
        "domP50": 1.099999999976717,
        "domP95": 7.800000000046566
      },
      "edit_d10": {
        "emitP50": 0.40000000002328306,
        "emitP95": 1.5,
        "domP50": 2,
        "domP95": 10.100000000093132
      },
      "loadCycle": {
        "emitP50": 0.30000000004656613,
        "emitP95": 33.5,
        "domP50": 1.2000000000698492,
        "domP95": 33.90000000002328
      },
      "step": {
        "emitP50": 0.30000000004656613,
        "emitP95": 1.1999999999534339,
        "domP50": 1.1999999999534339,
        "domP95": 9.5
      },
      "reset": {
        "emitP50": 0.19999999995343387,
        "emitP95": 1.400000000023283,
        "domP50": 0.39999999990686774,
        "domP95": 4
      },
      "append100": {
        "emitP50": 0.40000000002328306,
        "emitP95": 0.5,
        "domP50": 1,
        "domP95": 4.100000000093132
      },
      "heapMb": 3.7772903442382812,
      "heapCode": 1.7702598571777344,
      "heapData": 1.6310348510742188,
      "pssTotalMb": 224.197265625,
      "pssApp": 126.75390625,
      "pssRenderer": 97.443359375,
      "relaunchReadyMs": 1311.2999999999302,
      "relaunchHeapMb": 3.351593017578125,
      "relaunchHeapCode": 1.5399818420410156,
      "relaunchHeapData": 1.4461288452148438
    }
  },
  {
    "impl": "sqlite",
    "trial": 5,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 7.200000000069849,
          "emitP95": 22.199999999953434,
          "domP50": 8.300000000046566,
          "domP95": 22.5
        },
        "setKeys": {
          "emitP50": 9.800000000046566,
          "emitP95": 20.5,
          "domP50": 10.300000000046566,
          "domP95": 20.900000000023283
        },
        "replace": {
          "emitP50": 8.599999999976717,
          "emitP95": 18.5,
          "domP50": 9.099999999976717,
          "domP95": 18.899999999906868
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 6.400000000023283,
          "lagP95": 18.300000000046566,
          "endLag": 4.699999999953434,
          "maxBacklog": 2
        },
        "heapMb": 5.085041046142578,
        "heapCode": 3.029491424560547,
        "heapData": 1.6157493591308594,
        "pssTotalMb": 236.3330078125,
        "pssApp": 133.55078125,
        "pssRenderer": 102.7822265625,
        "control": {
          "emitP50": 6.699999999953434,
          "emitP95": 17.79999999993015,
          "domP50": 7.100000000093132,
          "domP95": 18.099999999976717
        },
        "fCommitP50": 3.200000000069849,
        "fCommitP95": 11.79999999993015
      },
      "500": {
        "setKey": {
          "emitP50": 7.300000000046566,
          "emitP95": 19.100000000093132,
          "domP50": 7.699999999953434,
          "domP95": 19.900000000023283
        },
        "setKeys": {
          "emitP50": 7.799999999930151,
          "emitP95": 25.70000000006985,
          "domP50": 8.199999999953434,
          "domP95": 26.300000000046566
        },
        "replace": {
          "emitP50": 8.599999999976717,
          "emitP95": 17.199999999953434,
          "domP50": 9,
          "domP95": 17.900000000023283
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 5.800000000046566,
          "lagP95": 9.900000000023283,
          "endLag": 6.099999999976717,
          "maxBacklog": 2
        },
        "heapMb": 5.565055847167969,
        "heapCode": 3.0413551330566406,
        "heapData": 2.0687103271484375,
        "pssTotalMb": 235.53125,
        "pssApp": 132.037109375,
        "pssRenderer": 103.494140625,
        "control": {
          "emitP50": 5.199999999953434,
          "emitP95": 17.400000000023283,
          "domP50": 5.5,
          "domP95": 17.70000000006985
        },
        "fCommitP50": 3.299999999930151,
        "fCommitP95": 4.900000000023283
      },
      "5000": {
        "setKey": {
          "emitP50": 9.5,
          "emitP95": 21.400000000023283,
          "domP50": 11,
          "domP95": 21.900000000023283
        },
        "setKeys": {
          "emitP50": 9.900000000023283,
          "emitP95": 21.29999999993015,
          "domP50": 10.300000000046566,
          "domP95": 21.79999999993015
        },
        "replace": {
          "emitP50": 12.599999999976717,
          "emitP95": 19.899999999906868,
          "domP50": 13.29999999993015,
          "domP95": 20.599999999976717
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 7.899999999906868,
          "lagP95": 17.800000000046566,
          "endLag": 8.300000000046566,
          "maxBacklog": 2
        },
        "heapMb": 9.949592590332031,
        "heapCode": 3.0921401977539062,
        "heapData": 6.260227203369141,
        "pssTotalMb": 243.603515625,
        "pssApp": 134.650390625,
        "pssRenderer": 108.953125,
        "control": {
          "emitP50": 5.5,
          "emitP95": 16,
          "domP50": 5.800000000046566,
          "domP95": 16.29999999993015
        },
        "fCommitP50": 3.099999999976717,
        "fCommitP95": 6.300000000046566
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 9.199999999953434,
        "emitP95": 15.699999999953434,
        "domP50": 9.900000000023283,
        "domP95": 16.199999999953434
      },
      "edit_d4": {
        "emitP50": 7.099999999976717,
        "emitP95": 17.599999999976717,
        "domP50": 7.599999999976717,
        "domP95": 17.900000000023283
      },
      "edit_d10": {
        "emitP50": 7.899999999906868,
        "emitP95": 15.5,
        "domP50": 9,
        "domP95": 16.599999999976717
      },
      "loadCycle": {
        "emitP50": 18.400000000023283,
        "emitP95": 53.300000000046566,
        "domP50": 18.70000000006985,
        "domP95": 55.699999999953434
      },
      "step": {
        "emitP50": 7.699999999953434,
        "emitP95": 15.599999999976717,
        "domP50": 8,
        "domP95": 15.899999999906868
      },
      "reset": {
        "emitP50": 22.5,
        "emitP95": 43.70000000006985,
        "domP50": 22.5,
        "domP95": 43.800000000046566
      },
      "append100": {
        "emitP50": 16.300000000046566,
        "emitP95": 55,
        "domP50": 17.20000000006985,
        "domP95": 55.29999999993015
      },
      "control": {
        "emitP50": 6.799999999930151,
        "emitP95": 22.900000000023283,
        "domP50": 7.099999999976717,
        "domP95": 23.599999999976717
      },
      "heapMb": 5.5135650634765625,
      "heapCode": 3.1906700134277344,
      "heapData": 1.8752403259277344,
      "pssTotalMb": 237.8173828125,
      "pssApp": 132.7705078125,
      "pssRenderer": 105.046875,
      "relaunchReadyMs": 920,
      "relaunchHeapMb": 4.3304595947265625,
      "relaunchHeapCode": 2.128936767578125,
      "relaunchHeapData": 1.8259506225585938
    }
  }
]
```
</details>
