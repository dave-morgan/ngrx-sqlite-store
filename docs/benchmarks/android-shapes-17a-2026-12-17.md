# Phase 16 shapes — flat objects & hybrid workflow (2026-12-17)

Measured alone on `emulator-5556` (ADR-0091). Relative verdicts come from alternating classic/sqlite trials; the library and harness are the current working tree.

- **Workloads:** `projects/harness/src/app/state/shapes.ts`, measured through `window.__shapes`.
  - **Flat:** K top-level keys (50 / 500 / 5000).
  - **Workflow:** form nested to depth 10, status/loading, steps, events log, drafts.
- **Timings:** emit is dispatch → selector emits the new value; dom is dispatch → text in the DOM; p50/p95 are per trial, then mean ± SD across 5 trials.
- **Burst:** 30 dispatches/s for 3 s into one key.
- **Commit floor:** F_commit (raw durable single-row commit, same session) p50 3.39 ms, p95 8.29 ms.
- **Verdicts:**
  - PASS: sqlite ≤ classic + SD.
  - PLATFORM-BOUND (latency, ADR-0093): excess ≤ classic SD + same-session store-free commit+render control × commits + sqlite SD.
  - CODE-BOUND (heap, ADR-0067 method): excess ≤ classic SD + V8 code-space difference, with store data at parity.
  - PLATFORM-BOUND (PSS, ADR-0070 method): excess ≤ classic SD + empty-plugin baseline + sqlite SD.
  - FAIL: everything else.

**Acceptance:** PASS 1 / PLATFORM-BOUND 54 / CODE-BOUND 0 / FAIL 31

| Group | Metric | Classic mean ± SD | SQLite mean ± SD | Ratio | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| flat | 50.setKey.emitP50 | 0.44 ± 0.05 | 8.24 ± 0.97 | 18.7× | PLATFORM-BOUND | allow 7.9 (control emitP50 6.9×1) |
| flat | 50.setKey.emitP95 | 1.02 ± 0.33 | 19.72 ± 3.57 | 19.3× | PLATFORM-BOUND | allow 20.8 (control emitP95 16.9×1) |
| flat | 50.setKey.domP50 | 2.38 ± 1.84 | 8.92 ± 0.92 | 3.7× | PLATFORM-BOUND | allow 10.0 (control domP50 7.2×1) |
| flat | 50.setKey.domP95 | 8.94 ± 1.55 | 20.42 ± 3.59 | 2.3× | PLATFORM-BOUND | allow 22.3 (control domP95 17.2×1) |
| flat | 50.setKeys.emitP50 | 0.40 ± 0.00 | 7.44 ± 0.32 | 18.6× | PLATFORM-BOUND | allow 7.2 (control emitP50 6.9×1) |
| flat | 50.setKeys.emitP95 | 1.12 ± 0.45 | 23.92 ± 4.63 | 21.4× | FAIL | allow 22.0 (control emitP95 16.9×1) |
| flat | 50.setKeys.domP50 | 1.30 ± 0.56 | 7.98 ± 0.36 | 6.1× | PLATFORM-BOUND | allow 8.1 (control domP50 7.2×1) |
| flat | 50.setKeys.domP95 | 8.46 ± 2.35 | 24.50 ± 4.48 | 2.9× | PLATFORM-BOUND | allow 24.0 (control domP95 17.2×1) |
| flat | 50.replace.emitP50 | 0.34 ± 0.05 | 7.60 ± 1.06 | 22.4× | PLATFORM-BOUND | allow 8.0 (control emitP50 6.9×1) |
| flat | 50.replace.emitP95 | 1.26 ± 1.05 | 16.54 ± 2.89 | 13.1× | PLATFORM-BOUND | allow 20.8 (control emitP95 16.9×1) |
| flat | 50.replace.domP50 | 2.08 ± 1.62 | 8.30 ± 1.14 | 4.0× | PLATFORM-BOUND | allow 10.0 (control domP50 7.2×1) |
| flat | 50.replace.domP95 | 9.14 ± 2.30 | 18.10 ± 3.11 | 2.0× | PLATFORM-BOUND | allow 22.6 (control domP95 17.2×1) |
| flat | 50.burst.lagP50 | 0.30 ± 0.00 | 6.10 ± 0.90 | 20.3× | PLATFORM-BOUND | allow 7.8 (control emitP50 6.9×1) |
| flat | 50.burst.lagP95 | 0.66 ± 0.26 | 17.22 ± 6.98 | 26.1× | PLATFORM-BOUND | allow 24.1 (control emitP95 16.9×1) |
| flat | 50.burst.endLag | 0.28 ± 0.15 | 8.44 ± 4.09 | 30.1× | PLATFORM-BOUND | allow 11.1 (control emitP50 6.9×1) |
| flat | 50.burst.maxBacklog | 0.00 ± 0.00 | 2.20 ± 0.45 | 2200000000.0× | FAIL |  |
| flat | 50.heapMb | 3.72 ± 0.00 | 5.08 ± 0.01 | 1.4× | FAIL | code +1.18 MB; data 1.51 -> 1.62 MB |
| flat | 50.pssTotalMb | 220.83 ± 2.22 | 231.75 ± 2.13 | 1.0× | FAIL | allow 8.4 (plugin baseline 4.0 MB) |
| flat | 500.setKey.emitP50 | 0.42 ± 0.13 | 8.44 ± 1.13 | 20.1× | FAIL | allow 7.9 (control emitP50 6.6×1) |
| flat | 500.setKey.emitP95 | 1.36 ± 0.94 | 22.56 ± 3.51 | 16.6× | PLATFORM-BOUND | allow 22.2 (control emitP95 17.8×1) |
| flat | 500.setKey.domP50 | 4.38 ± 1.83 | 9.00 ± 1.06 | 2.1× | PLATFORM-BOUND | allow 9.8 (control domP50 6.9×1) |
| flat | 500.setKey.domP95 | 7.68 ± 1.99 | 23.30 ± 3.28 | 3.0× | PLATFORM-BOUND | allow 23.9 (control domP95 18.6×1) |
| flat | 500.setKeys.emitP50 | 0.44 ± 0.05 | 7.74 ± 0.59 | 17.6× | FAIL | allow 7.2 (control emitP50 6.6×1) |
| flat | 500.setKeys.emitP95 | 1.50 ± 0.95 | 19.80 ± 3.39 | 13.2× | PLATFORM-BOUND | allow 22.1 (control emitP95 17.8×1) |
| flat | 500.setKeys.domP50 | 4.38 ± 1.75 | 8.20 ± 0.53 | 1.9× | PLATFORM-BOUND | allow 9.2 (control domP50 6.9×1) |
| flat | 500.setKeys.domP95 | 8.26 ± 1.16 | 20.22 ± 3.44 | 2.4× | PLATFORM-BOUND | allow 23.2 (control domP95 18.6×1) |
| flat | 500.replace.emitP50 | 0.38 ± 0.04 | 7.98 ± 1.12 | 21.0× | PLATFORM-BOUND | allow 7.8 (control emitP50 6.6×1) |
| flat | 500.replace.emitP95 | 3.50 ± 3.68 | 20.50 ± 2.22 | 5.9× | PLATFORM-BOUND | allow 23.7 (control emitP95 17.8×1) |
| flat | 500.replace.domP50 | 1.30 ± 0.38 | 8.44 ± 0.98 | 6.5× | PLATFORM-BOUND | allow 8.3 (control domP50 6.9×1) |
| flat | 500.replace.domP95 | 8.60 ± 2.20 | 20.90 ± 2.21 | 2.4× | PLATFORM-BOUND | allow 23.0 (control domP95 18.6×1) |
| flat | 500.burst.lagP50 | 0.40 ± 0.00 | 6.86 ± 0.93 | 17.1× | PLATFORM-BOUND | allow 7.5 (control emitP50 6.6×1) |
| flat | 500.burst.lagP95 | 0.76 ± 0.15 | 15.62 ± 3.06 | 20.6× | PLATFORM-BOUND | allow 21.0 (control emitP95 17.8×1) |
| flat | 500.burst.endLag | 0.38 ± 0.08 | 10.24 ± 4.26 | 26.9× | PLATFORM-BOUND | allow 10.9 (control emitP50 6.6×1) |
| flat | 500.burst.maxBacklog | 0.00 ± 0.00 | 2.20 ± 0.45 | 2200000000.0× | FAIL |  |
| flat | 500.heapMb | 4.10 ± 0.07 | 5.57 ± 0.01 | 1.4× | FAIL | code +1.22 MB; data 1.89 -> 2.07 MB |
| flat | 500.pssTotalMb | 223.10 ± 1.36 | 232.63 ± 2.74 | 1.0× | FAIL | allow 8.1 (plugin baseline 4.0 MB) |
| flat | 5000.setKey.emitP50 | 1.62 ± 0.08 | 9.92 ± 0.70 | 6.1× | FAIL | allow 6.5 (control emitP50 5.7×1) |
| flat | 5000.setKey.emitP95 | 2.94 ± 0.49 | 21.94 ± 2.93 | 7.5× | FAIL | allow 17.9 (control emitP95 14.5×1) |
| flat | 5000.setKey.domP50 | 3.22 ± 0.11 | 10.84 ± 0.32 | 3.4× | FAIL | allow 6.6 (control domP50 6.1×1) |
| flat | 5000.setKey.domP95 | 8.68 ± 1.09 | 24.04 ± 2.78 | 2.8× | PLATFORM-BOUND | allow 18.7 (control domP95 14.9×1) |
| flat | 5000.setKeys.emitP50 | 1.50 ± 0.14 | 10.16 ± 0.80 | 6.8× | FAIL | allow 6.7 (control emitP50 5.7×1) |
| flat | 5000.setKeys.emitP95 | 3.38 ± 0.20 | 19.50 ± 2.56 | 5.8× | PLATFORM-BOUND | allow 17.2 (control emitP95 14.5×1) |
| flat | 5000.setKeys.domP50 | 2.86 ± 0.34 | 10.72 ± 0.82 | 3.7× | FAIL | allow 7.3 (control domP50 6.1×1) |
| flat | 5000.setKeys.domP95 | 10.74 ± 4.74 | 21.40 ± 4.61 | 2.0× | PLATFORM-BOUND | allow 24.2 (control domP95 14.9×1) |
| flat | 5000.replace.emitP50 | 0.38 ± 0.04 | 12.98 ± 0.54 | 34.2× | FAIL | allow 6.3 (control emitP50 5.7×1) |
| flat | 5000.replace.emitP95 | 3.02 ± 2.73 | 24.72 ± 3.63 | 8.2× | FAIL | allow 20.8 (control emitP95 14.5×1) |
| flat | 5000.replace.domP50 | 1.56 ± 0.19 | 13.58 ± 0.60 | 8.7× | FAIL | allow 6.9 (control domP50 6.1×1) |
| flat | 5000.replace.domP95 | 7.80 ± 4.18 | 25.22 ± 3.69 | 3.2× | PLATFORM-BOUND | allow 22.7 (control domP95 14.9×1) |
| flat | 5000.burst.lagP50 | 1.30 ± 0.00 | 7.64 ± 0.26 | 5.9× | FAIL | allow 6.0 (control emitP50 5.7×1) |
| flat | 5000.burst.lagP95 | 2.12 ± 0.33 | 13.58 ± 2.50 | 6.4× | PLATFORM-BOUND | allow 17.3 (control emitP95 14.5×1) |
| flat | 5000.burst.endLag | 1.28 ± 0.18 | 9.56 ± 4.59 | 7.5× | PLATFORM-BOUND | allow 10.5 (control emitP50 5.7×1) |
| flat | 5000.burst.maxBacklog | 0.00 ± 0.00 | 2.00 ± 0.00 | 2000000000.0× | FAIL |  |
| flat | 5000.heapMb | 8.10 ± 0.00 | 9.95 ± 0.01 | 1.2× | FAIL | code +1.25 MB; data 5.73 -> 6.26 MB |
| flat | 5000.pssTotalMb | 229.67 ± 2.39 | 243.05 ± 3.70 | 1.1× | FAIL | allow 10.1 (plugin baseline 4.0 MB) |
| workflow | edit_d1.emitP50 | 0.42 ± 0.08 | 7.68 ± 0.19 | 18.3× | FAIL | allow 6.9 (control emitP50 6.6×1) |
| workflow | edit_d1.emitP95 | 1.30 ± 1.00 | 16.62 ± 3.05 | 12.8× | PLATFORM-BOUND | allow 26.1 (control emitP95 22.0×1) |
| workflow | edit_d1.domP50 | 3.54 ± 2.03 | 8.24 ± 0.11 | 2.3× | PLATFORM-BOUND | allow 9.1 (control domP50 6.9×1) |
| workflow | edit_d1.domP95 | 10.08 ± 2.18 | 17.42 ± 3.31 | 1.7× | PLATFORM-BOUND | allow 27.8 (control domP95 22.3×1) |
| workflow | edit_d4.emitP50 | 0.40 ± 0.00 | 7.64 ± 0.89 | 19.1× | PLATFORM-BOUND | allow 7.5 (control emitP50 6.6×1) |
| workflow | edit_d4.emitP95 | 1.22 ± 0.43 | 15.74 ± 1.66 | 12.9× | PLATFORM-BOUND | allow 24.1 (control emitP95 22.0×1) |
| workflow | edit_d4.domP50 | 1.58 ± 0.31 | 8.28 ± 0.87 | 5.2× | PLATFORM-BOUND | allow 8.1 (control domP50 6.9×1) |
| workflow | edit_d4.domP95 | 9.40 ± 1.70 | 16.34 ± 1.60 | 1.7× | PLATFORM-BOUND | allow 25.6 (control domP95 22.3×1) |
| workflow | edit_d10.emitP50 | 0.44 ± 0.05 | 7.64 ± 0.98 | 17.4× | PLATFORM-BOUND | allow 7.6 (control emitP50 6.6×1) |
| workflow | edit_d10.emitP95 | 1.50 ± 1.24 | 17.46 ± 1.89 | 11.6× | PLATFORM-BOUND | allow 25.1 (control emitP95 22.0×1) |
| workflow | edit_d10.domP50 | 1.56 ± 0.45 | 8.64 ± 1.09 | 5.5× | PLATFORM-BOUND | allow 8.5 (control domP50 6.9×1) |
| workflow | edit_d10.domP95 | 8.20 ± 1.17 | 17.82 ± 1.87 | 2.2× | PLATFORM-BOUND | allow 25.4 (control domP95 22.3×1) |
| workflow | loadCycle.emitP50 | 0.44 ± 0.09 | 15.70 ± 3.02 | 35.7× | PLATFORM-BOUND | allow 16.3 (control emitP50 6.6×2) |
| workflow | loadCycle.emitP95 | 34.12 ± 1.03 | 51.84 ± 2.74 | 1.5× | PLATFORM-BOUND | allow 47.8 (control emitP95 22.0×2) |
| workflow | loadCycle.domP50 | 1.90 ± 2.58 | 15.84 ± 3.11 | 8.3× | PLATFORM-BOUND | allow 19.6 (control domP50 6.9×2) |
| workflow | loadCycle.domP95 | 34.52 ± 1.03 | 52.26 ± 2.70 | 1.5× | PLATFORM-BOUND | allow 48.4 (control domP95 22.3×2) |
| workflow | step.emitP50 | 0.32 ± 0.04 | 7.14 ± 0.51 | 22.3× | PLATFORM-BOUND | allow 7.2 (control emitP50 6.6×1) |
| workflow | step.emitP95 | 1.04 ± 0.28 | 16.94 ± 3.33 | 16.3× | PLATFORM-BOUND | allow 25.6 (control emitP95 22.0×1) |
| workflow | step.domP50 | 1.30 ± 0.44 | 7.52 ± 0.50 | 5.8× | PLATFORM-BOUND | allow 7.9 (control domP50 6.9×1) |
| workflow | step.domP95 | 7.32 ± 1.29 | 17.38 ± 3.24 | 2.4× | PLATFORM-BOUND | allow 26.9 (control domP95 22.3×1) |
| workflow | reset.emitP50 | 0.22 ± 0.04 | 25.34 ± 3.54 | 115.2× | FAIL | allow 10.2 (control emitP50 6.6×1) |
| workflow | reset.emitP95 | 1.00 ± 0.35 | 43.18 ± 5.24 | 43.2× | FAIL | allow 27.6 (control emitP95 22.0×1) |
| workflow | reset.domP50 | 0.22 ± 0.04 | 25.36 ± 3.53 | 115.3× | FAIL | allow 10.5 (control domP50 6.9×1) |
| workflow | reset.domP95 | 1.74 ± 0.57 | 43.22 ± 5.23 | 24.8× | FAIL | allow 28.1 (control domP95 22.3×1) |
| workflow | append100.emitP50 | 0.32 ± 0.04 | 13.76 ± 1.11 | 43.0× | FAIL | allow 7.8 (control emitP50 6.6×1) |
| workflow | append100.emitP95 | 3.34 ± 3.62 | 48.94 ± 27.07 | 14.7× | PLATFORM-BOUND | allow 52.7 (control emitP95 22.0×1) |
| workflow | append100.domP50 | 0.86 ± 0.15 | 14.18 ± 0.99 | 16.5× | FAIL | allow 8.1 (control domP50 6.9×1) |
| workflow | append100.domP95 | 5.56 ± 2.41 | 49.38 ± 27.23 | 8.9× | PLATFORM-BOUND | allow 52.0 (control domP95 22.3×1) |
| workflow | heapMb | 3.85 ± 0.12 | 5.51 ± 0.00 | 1.4× | FAIL | code +1.34 MB; data 1.63 -> 1.87 MB |
| workflow | pssTotalMb | 221.15 ± 3.64 | 235.59 ± 2.12 | 1.1× | FAIL | allow 9.8 (plugin baseline 4.0 MB) |
| workflow | relaunchReadyMs | 761.50 ± 305.23 | 566.06 ± 249.26 | 0.7× | PASS |  |
| workflow | relaunchHeapMb | 3.33 ± 0.04 | 4.40 ± 0.13 | 1.3× | FAIL | code +0.72 MB; data 1.45 -> 1.78 MB |

## Diagnostic: store-free commit + render control (not a floor)
One durable single-row commit, then a visible DOM text change, sampled exactly like the single-key write (sqlite trials, mean of per-trial percentiles, ms).

| K | control emit p50 | control dom p50 | control dom p95 | setKey emit p50 | setKey dom p50 | setKey dom p95 |
| --- | --- | --- | --- | --- | --- | --- |
| 50 | 6.88 | 7.20 | 17.16 | 8.24 | 8.92 | 20.42 |
| 500 | 6.60 | 6.92 | 18.58 | 8.44 | 9.00 | 23.30 |
| 5000 | 5.74 | 6.12 | 14.86 | 9.92 | 10.84 | 24.04 |

## Diagnostic: device PSS split (MB, means)
| Point | classic app | sqlite app | classic renderer | sqlite renderer |
| --- | --- | --- | --- | --- |
| flat 50 | 124.1 | 128.8 | 96.7 | 102.9 |
| flat 500 | 123.0 | 129.0 | 100.1 | 103.7 |
| flat 5000 | 124.3 | 133.8 | 105.4 | 109.2 |
| workflow | 123.5 | 130.7 | 97.6 | 104.9 |

<details><summary>Raw per-trial data</summary>

```json
[
  {
    "impl": "classic",
    "trial": 1,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.3999999999650754,
          "emitP95": 0.7000000000116415,
          "domP50": 1.099999999976717,
          "domP95": 11.300000000046566
        },
        "setKeys": {
          "emitP50": 0.3999999999650754,
          "emitP95": 0.6000000000349246,
          "domP50": 1.1000000000349246,
          "domP95": 9.099999999976717
        },
        "replace": {
          "emitP50": 0.3999999999650754,
          "emitP95": 0.7000000000116415,
          "domP50": 1.2000000000116415,
          "domP95": 8.299999999988358
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.29999999998835847,
          "lagP95": 0.5,
          "endLag": 0.29999999998835847,
          "maxBacklog": 0
        },
        "heapMb": 3.721343994140625,
        "heapCode": 1.8419418334960938,
        "heapData": 1.5053787231445312,
        "pssTotalMb": 218.9443359375,
        "pssApp": 123.015625,
        "pssRenderer": 95.9287109375
      },
      "500": {
        "setKey": {
          "emitP50": 0.5999999999767169,
          "emitP95": 1.6000000000349246,
          "domP50": 1.6000000000349246,
          "domP95": 6.5
        },
        "setKeys": {
          "emitP50": 0.40000000002328306,
          "emitP95": 1.3999999999650754,
          "domP50": 5.2999999999883585,
          "domP95": 8.799999999988358
        },
        "replace": {
          "emitP50": 0.40000000002328306,
          "emitP95": 1.7999999999883585,
          "domP50": 1.2999999999883585,
          "domP95": 9.599999999976717
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.3999999999650754,
          "lagP95": 0.7000000000116415,
          "endLag": 0.5,
          "maxBacklog": 0
        },
        "heapMb": 4.1326904296875,
        "heapCode": 1.8497238159179688,
        "heapData": 1.8946495056152344,
        "pssTotalMb": 222.3544921875,
        "pssApp": 122.8212890625,
        "pssRenderer": 99.533203125
      },
      "5000": {
        "setKey": {
          "emitP50": 1.599999999976717,
          "emitP95": 3.2000000000116415,
          "domP50": 3.099999999976717,
          "domP95": 8.399999999965075
        },
        "setKeys": {
          "emitP50": 1.400000000023283,
          "emitP95": 3.6000000000349246,
          "domP50": 2.7999999999883585,
          "domP95": 8.199999999953434
        },
        "replace": {
          "emitP50": 0.40000000002328306,
          "emitP95": 2.699999999953434,
          "domP50": 1.5,
          "domP95": 4.7999999999883585
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.2999999999883585,
          "lagP95": 2,
          "endLag": 1,
          "maxBacklog": 0
        },
        "heapMb": 8.096900939941406,
        "heapCode": 1.8453483581542969,
        "heapData": 5.725063323974609,
        "pssTotalMb": 226.6875,
        "pssApp": 122.359375,
        "pssRenderer": 104.328125
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.40000000002328306,
        "emitP95": 1,
        "domP50": 5.599999999976717,
        "domP95": 11
      },
      "edit_d4": {
        "emitP50": 0.40000000002328306,
        "emitP95": 0.7999999999883585,
        "domP50": 1.5,
        "domP95": 11.299999999988358
      },
      "edit_d10": {
        "emitP50": 0.40000000002328306,
        "emitP95": 1.2000000000116415,
        "domP50": 2.2000000000116415,
        "domP95": 9.199999999953434
      },
      "loadCycle": {
        "emitP50": 0.40000000002328306,
        "emitP95": 35.699999999953434,
        "domP50": 0.8999999999650754,
        "domP95": 36.09999999997672
      },
      "step": {
        "emitP50": 0.30000000004656613,
        "emitP95": 1.5,
        "domP50": 1.2999999999883585,
        "domP95": 5.7999999999883585
      },
      "reset": {
        "emitP50": 0.29999999998835847,
        "emitP95": 0.8999999999650754,
        "domP50": 0.29999999998835847,
        "domP95": 1.6999999999534339
      },
      "append100": {
        "emitP50": 0.29999999998835847,
        "emitP95": 0.5,
        "domP50": 0.6000000000349246,
        "domP95": 5.2000000000116415
      },
      "heapMb": 3.7774009704589844,
      "heapCode": 1.7703590393066406,
      "heapData": 1.6310348510742188,
      "pssTotalMb": 217.330078125,
      "pssApp": 121.35546875,
      "pssRenderer": 95.974609375,
      "relaunchReadyMs": 622.7000000000116,
      "relaunchHeapMb": 3.3515586853027344,
      "relaunchHeapCode": 1.5399589538574219,
      "relaunchHeapData": 1.4461288452148438
    }
  },
  {
    "impl": "sqlite",
    "trial": 1,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 9.799999999988358,
          "emitP95": 25.20000000001164,
          "domP50": 10.200000000011642,
          "domP95": 26
        },
        "setKeys": {
          "emitP50": 7.599999999976717,
          "emitP95": 18.699999999953434,
          "domP50": 8,
          "domP95": 20
        },
        "replace": {
          "emitP50": 6.600000000034925,
          "emitP95": 20.79999999998836,
          "domP50": 7.099999999976717,
          "domP95": 21.099999999976717
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 5.599999999976717,
          "lagP95": 15.199999999953434,
          "endLag": 14.799999999988358,
          "maxBacklog": 2
        },
        "heapMb": 5.079692840576172,
        "heapCode": 3.0235748291015625,
        "heapData": 1.6161651611328125,
        "pssTotalMb": 230.896484375,
        "pssApp": 129.193359375,
        "pssRenderer": 101.703125,
        "control": {
          "emitP50": 8.5,
          "emitP95": 17.70000000001164,
          "domP50": 8.700000000011642,
          "domP95": 18
        },
        "fCommitP50": 3.599999999976717,
        "fCommitP95": 5.099999999976717
      },
      "500": {
        "setKey": {
          "emitP50": 7.2000000000116415,
          "emitP95": 28.100000000034925,
          "domP50": 7.800000000046566,
          "domP95": 28.400000000023283
        },
        "setKeys": {
          "emitP50": 7.5,
          "emitP95": 17.600000000034925,
          "domP50": 7.900000000023283,
          "domP95": 18.100000000034925
        },
        "replace": {
          "emitP50": 7.7999999999883585,
          "emitP95": 20.699999999953434,
          "domP50": 8.099999999976717,
          "domP95": 21.199999999953434
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 8.400000000023283,
          "lagP95": 21,
          "endLag": 15.900000000023283,
          "maxBacklog": 3
        },
        "heapMb": 5.570713043212891,
        "heapCode": 3.045795440673828,
        "heapData": 2.069122314453125,
        "pssTotalMb": 230.5576171875,
        "pssApp": 127.8876953125,
        "pssRenderer": 102.669921875,
        "control": {
          "emitP50": 6.2000000000116415,
          "emitP95": 18.100000000034925,
          "domP50": 6.5,
          "domP95": 18.5
        },
        "fCommitP50": 3.2999999999883585,
        "fCommitP95": 8.099999999976717
      },
      "5000": {
        "setKey": {
          "emitP50": 9.299999999988358,
          "emitP95": 16.900000000023283,
          "domP50": 10.799999999988358,
          "domP95": 20.100000000034925
        },
        "setKeys": {
          "emitP50": 10.299999999988358,
          "emitP95": 20.20000000001164,
          "domP50": 10.900000000023283,
          "domP95": 28.29999999998836
        },
        "replace": {
          "emitP50": 12.5,
          "emitP95": 19.79999999998836,
          "domP50": 13.400000000023283,
          "domP95": 20.20000000001164
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 7.300000000046566,
          "lagP95": 12.200000000011642,
          "endLag": 6.7999999999883585,
          "maxBacklog": 2
        },
        "heapMb": 9.944866180419922,
        "heapCode": 3.087047576904297,
        "heapData": 6.2604827880859375,
        "pssTotalMb": 241.4609375,
        "pssApp": 133.201171875,
        "pssRenderer": 108.259765625,
        "control": {
          "emitP50": 5.400000000023283,
          "emitP95": 9.200000000011642,
          "domP50": 6,
          "domP95": 10
        },
        "fCommitP50": 3.099999999976717,
        "fCommitP95": 4.5
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 7.899999999965075,
        "emitP95": 20,
        "domP50": 8.299999999988358,
        "domP95": 20.29999999998836
      },
      "edit_d4": {
        "emitP50": 7.099999999976717,
        "emitP95": 17.600000000034925,
        "domP50": 7.899999999965075,
        "domP95": 17.899999999965075
      },
      "edit_d10": {
        "emitP50": 9,
        "emitP95": 18.5,
        "domP50": 10,
        "domP95": 18.79999999998836
      },
      "loadCycle": {
        "emitP50": 18.20000000001164,
        "emitP95": 48.5,
        "domP50": 18.400000000023283,
        "domP95": 48.800000000046566
      },
      "step": {
        "emitP50": 7.5,
        "emitP95": 22.300000000046566,
        "domP50": 7.7999999999883585,
        "domP95": 22.600000000034925
      },
      "reset": {
        "emitP50": 25.29999999998836,
        "emitP95": 43.59999999997672,
        "domP50": 25.29999999998836,
        "domP95": 43.699999999953434
      },
      "append100": {
        "emitP50": 14.200000000011642,
        "emitP95": 58.300000000046566,
        "domP50": 14.5,
        "domP95": 58.70000000001164
      },
      "control": {
        "emitP50": 5.600000000034925,
        "emitP95": 19.199999999953434,
        "domP50": 5.800000000046566,
        "domP95": 19.599999999976717
      },
      "heapMb": 5.5103302001953125,
      "heapCode": 3.194042205810547,
      "heapData": 1.8684844970703125,
      "pssTotalMb": 235.56640625,
      "pssApp": 131.453125,
      "pssRenderer": 104.11328125,
      "relaunchReadyMs": 773.9000000000233,
      "relaunchHeapMb": 4.266147613525391,
      "relaunchHeapCode": 2.1258697509765625,
      "relaunchHeapData": 1.7647705078125
    }
  },
  {
    "impl": "sqlite",
    "trial": 2,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 8.5,
          "emitP95": 16.599999999976717,
          "domP50": 9.5,
          "domP95": 17.29999999998836
        },
        "setKeys": {
          "emitP50": 7.100000000034925,
          "emitP95": 27.300000000046566,
          "domP50": 7.699999999953434,
          "domP95": 27.800000000046566
        },
        "replace": {
          "emitP50": 8.300000000046566,
          "emitP95": 16.20000000001164,
          "domP50": 9,
          "domP95": 17.20000000001164
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 7.7000000000116415,
          "lagP95": 23.399999999965075,
          "endLag": 9.799999999988358,
          "maxBacklog": 2
        },
        "heapMb": 5.079082489013672,
        "heapCode": 3.0234375,
        "heapData": 1.6161460876464844,
        "pssTotalMb": 228.4794921875,
        "pssApp": 126.513671875,
        "pssRenderer": 101.9658203125,
        "control": {
          "emitP50": 5.5,
          "emitP95": 13.5,
          "domP50": 6,
          "domP95": 13.799999999988358
        },
        "fCommitP50": 3.099999999976717,
        "fCommitP95": 5.900000000023283
      },
      "500": {
        "setKey": {
          "emitP50": 9.700000000011642,
          "emitP95": 20,
          "domP50": 10,
          "domP95": 20.79999999998836
        },
        "setKeys": {
          "emitP50": 7.2000000000116415,
          "emitP95": 16.900000000023283,
          "domP50": 7.7999999999883585,
          "domP95": 17.20000000001164
        },
        "replace": {
          "emitP50": 8.700000000011642,
          "emitP95": 17.599999999976717,
          "domP50": 9.100000000034925,
          "domP95": 18
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 5.899999999965075,
          "lagP95": 13.5,
          "endLag": 6,
          "maxBacklog": 2
        },
        "heapMb": 5.562278747558594,
        "heapCode": 3.037616729736328,
        "heapData": 2.0691184997558594,
        "pssTotalMb": 229.068359375,
        "pssApp": 126.5341796875,
        "pssRenderer": 102.5341796875,
        "control": {
          "emitP50": 5.7999999999883585,
          "emitP95": 14.5,
          "domP50": 6,
          "domP95": 14.699999999953434
        },
        "fCommitP50": 3.2999999999883585,
        "fCommitP95": 6.7999999999883585
      },
      "5000": {
        "setKey": {
          "emitP50": 9.800000000046566,
          "emitP95": 22.400000000023283,
          "domP50": 10.400000000023283,
          "domP95": 23
        },
        "setKeys": {
          "emitP50": 10.899999999965075,
          "emitP95": 17.5,
          "domP50": 11.599999999976717,
          "domP95": 17.900000000023283
        },
        "replace": {
          "emitP50": 13.399999999965075,
          "emitP95": 25.199999999953434,
          "domP50": 13.900000000023283,
          "domP95": 25.899999999965075
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 7.5,
          "lagP95": 11,
          "endLag": 8.099999999976717,
          "maxBacklog": 2
        },
        "heapMb": 9.956836700439453,
        "heapCode": 3.098072052001953,
        "heapData": 6.26092529296875,
        "pssTotalMb": 238.5927734375,
        "pssApp": 130.326171875,
        "pssRenderer": 108.2666015625,
        "control": {
          "emitP50": 5.100000000093132,
          "emitP95": 15.900000000023283,
          "domP50": 5.400000000023283,
          "domP95": 16.20000000006985
        },
        "fCommitP50": 3.300000000046566,
        "fCommitP95": 7.5
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 7.400000000023283,
        "emitP95": 15.5,
        "domP50": 8.199999999953434,
        "domP95": 16
      },
      "edit_d4": {
        "emitP50": 6.800000000046566,
        "emitP95": 13.100000000093132,
        "domP50": 7.699999999953434,
        "domP95": 13.70000000006985
      },
      "edit_d10": {
        "emitP50": 8.099999999976717,
        "emitP95": 14.400000000023283,
        "domP50": 9.599999999976717,
        "domP95": 14.699999999953434
      },
      "loadCycle": {
        "emitP50": 13.099999999976717,
        "emitP95": 52.199999999953434,
        "domP50": 13.099999999976717,
        "domP95": 52.699999999953434
      },
      "step": {
        "emitP50": 7,
        "emitP95": 18.099999999976717,
        "domP50": 7.400000000023283,
        "domP95": 18.5
      },
      "reset": {
        "emitP50": 21.699999999953434,
        "emitP95": 46.40000000002328,
        "domP50": 21.699999999953434,
        "domP95": 46.40000000002328
      },
      "append100": {
        "emitP50": 13.199999999953434,
        "emitP95": 19.5,
        "domP50": 13.599999999976717,
        "domP95": 19.699999999953434
      },
      "control": {
        "emitP50": 7.699999999953434,
        "emitP95": 23.5,
        "domP50": 8,
        "domP95": 23.699999999953434
      },
      "heapMb": 5.500431060791016,
      "heapCode": 3.1845550537109375,
      "heapData": 1.8682136535644531,
      "pssTotalMb": 231.982421875,
      "pssApp": 128.142578125,
      "pssRenderer": 103.83984375,
      "relaunchReadyMs": 895.9000000000233,
      "relaunchHeapMb": 4.260520935058594,
      "relaunchHeapCode": 2.1204261779785156,
      "relaunchHeapData": 1.7645606994628906
    }
  },
  {
    "impl": "classic",
    "trial": 2,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.40000000002328306,
          "emitP95": 1.5,
          "domP50": 1,
          "domP95": 8.199999999953434
        },
        "setKeys": {
          "emitP50": 0.40000000002328306,
          "emitP95": 1.1999999999534339,
          "domP50": 1,
          "domP95": 12.199999999953434
        },
        "replace": {
          "emitP50": 0.30000000004656613,
          "emitP95": 3.099999999976717,
          "domP50": 1.1999999999534339,
          "domP95": 7.300000000046566
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.30000000004656613,
          "lagP95": 0.5,
          "endLag": 0.30000000004656613,
          "maxBacklog": 0
        },
        "heapMb": 3.7241363525390625,
        "heapCode": 1.8444099426269531,
        "heapData": 1.5053787231445312,
        "pssTotalMb": 219.5537109375,
        "pssApp": 123.3251953125,
        "pssRenderer": 96.228515625
      },
      "500": {
        "setKey": {
          "emitP50": 0.40000000002328306,
          "emitP95": 0.9000000000232831,
          "domP50": 5.599999999976717,
          "domP95": 7.299999999930151
        },
        "setKeys": {
          "emitP50": 0.5,
          "emitP95": 1,
          "domP50": 5.5,
          "domP95": 8.099999999976717
        },
        "replace": {
          "emitP50": 0.40000000002328306,
          "emitP95": 1.7000000000698492,
          "domP50": 1.5,
          "domP95": 7.899999999906868
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.40000000002328306,
          "lagP95": 1,
          "endLag": 0.39999999990686774,
          "maxBacklog": 0
        },
        "heapMb": 4.133918762207031,
        "heapCode": 1.8511428833007812,
        "heapData": 1.8946685791015625,
        "pssTotalMb": 222.5048828125,
        "pssApp": 122.7607421875,
        "pssRenderer": 99.744140625
      },
      "5000": {
        "setKey": {
          "emitP50": 1.599999999976717,
          "emitP95": 3.199999999953434,
          "domP50": 3.099999999976717,
          "domP95": 10.599999999976717
        },
        "setKeys": {
          "emitP50": 1.400000000023283,
          "emitP95": 3.199999999953434,
          "domP50": 2.5,
          "domP95": 7.599999999976717
        },
        "replace": {
          "emitP50": 0.40000000002328306,
          "emitP95": 1.599999999976717,
          "domP50": 1.5,
          "domP95": 8.400000000023283
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.3000000000465661,
          "lagP95": 2.700000000069849,
          "endLag": 1.3000000000465661,
          "maxBacklog": 0
        },
        "heapMb": 8.097633361816406,
        "heapCode": 1.8455047607421875,
        "heapData": 5.725639343261719,
        "pssTotalMb": 227.4482421875,
        "pssApp": 123.41015625,
        "pssRenderer": 104.0380859375
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.5,
        "emitP95": 3,
        "domP50": 1.599999999976717,
        "domP95": 11.900000000023283
      },
      "edit_d4": {
        "emitP50": 0.40000000002328306,
        "emitP95": 0.9000000000232831,
        "domP50": 1.6000000000931323,
        "domP95": 8.300000000046566
      },
      "edit_d10": {
        "emitP50": 0.40000000002328306,
        "emitP95": 0.9000000000232831,
        "domP50": 1,
        "domP95": 6.599999999976717
      },
      "loadCycle": {
        "emitP50": 0.40000000002328306,
        "emitP95": 34,
        "domP50": 0.5,
        "domP95": 34.29999999993015
      },
      "step": {
        "emitP50": 0.30000000004656613,
        "emitP95": 0.8000000000465661,
        "domP50": 1.1999999999534339,
        "domP95": 9.199999999953434
      },
      "reset": {
        "emitP50": 0.2000000000698492,
        "emitP95": 1.5,
        "domP50": 0.2000000000698492,
        "domP95": 2.5
      },
      "append100": {
        "emitP50": 0.2999999999301508,
        "emitP95": 7.5,
        "domP50": 0.9000000000232831,
        "domP95": 7.900000000023283
      },
      "heapMb": 3.6838150024414062,
      "heapCode": 1.6854019165039062,
      "heapData": 1.6283226013183594,
      "pssTotalMb": 217.009765625,
      "pssApp": 121.5,
      "pssRenderer": 95.509765625,
      "relaunchReadyMs": 627.4000000000233,
      "relaunchHeapMb": 3.3515853881835938,
      "relaunchHeapCode": 1.5399589538574219,
      "relaunchHeapData": 1.4461288452148438
    }
  },
  {
    "impl": "classic",
    "trial": 3,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.5,
          "emitP95": 1.2000000000698492,
          "domP50": 2.3999999999068677,
          "domP95": 9.599999999976717
        },
        "setKeys": {
          "emitP50": 0.40000000002328306,
          "emitP95": 0.6999999999534339,
          "domP50": 1.099999999976717,
          "domP95": 6.400000000023283
        },
        "replace": {
          "emitP50": 0.39999999990686774,
          "emitP95": 0.5999999999767169,
          "domP50": 1.099999999976717,
          "domP95": 12.20000000006985
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.30000000004656613,
          "lagP95": 0.5,
          "endLag": 0.09999999997671694,
          "maxBacklog": 0
        },
        "heapMb": 3.722698211669922,
        "heapCode": 1.8430137634277344,
        "heapData": 1.5053787231445312,
        "pssTotalMb": 219.2431640625,
        "pssApp": 123.310546875,
        "pssRenderer": 95.9326171875
      },
      "500": {
        "setKey": {
          "emitP50": 0.30000000004656613,
          "emitP95": 0.8000000000465661,
          "domP50": 5.700000000069849,
          "domP95": 6.700000000069849
        },
        "setKeys": {
          "emitP50": 0.40000000002328306,
          "emitP95": 3.099999999976717,
          "domP50": 4.599999999976717,
          "domP95": 9.099999999976717
        },
        "replace": {
          "emitP50": 0.40000000002328306,
          "emitP95": 2.800000000046566,
          "domP50": 1.7999999999301508,
          "domP95": 9.699999999953434
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.40000000002328306,
          "lagP95": 0.6999999999534339,
          "endLag": 0.2999999999301508,
          "maxBacklog": 0
        },
        "heapMb": 4.132045745849609,
        "heapCode": 1.8494644165039062,
        "heapData": 1.8946685791015625,
        "pssTotalMb": 222.42578125,
        "pssApp": 122.6533203125,
        "pssRenderer": 99.7724609375
      },
      "5000": {
        "setKey": {
          "emitP50": 1.5,
          "emitP95": 2.099999999976717,
          "domP50": 3.299999999930151,
          "domP95": 7.900000000023283
        },
        "setKeys": {
          "emitP50": 1.400000000023283,
          "emitP95": 3.599999999976717,
          "domP50": 3.400000000023283,
          "domP95": 10.899999999906868
        },
        "replace": {
          "emitP50": 0.40000000002328306,
          "emitP95": 1.8000000000465661,
          "domP50": 1.5,
          "domP95": 3
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.2999999999301508,
          "lagP95": 2,
          "endLag": 1.3000000000465661,
          "maxBacklog": 0
        },
        "heapMb": 8.096298217773438,
        "heapCode": 1.8442115783691406,
        "heapData": 5.725639343261719,
        "pssTotalMb": 231.30859375,
        "pssApp": 125.4404296875,
        "pssRenderer": 105.8681640625
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.40000000002328306,
        "emitP95": 0.8000000000465661,
        "domP50": 3.200000000069849,
        "domP95": 10.5
      },
      "edit_d4": {
        "emitP50": 0.40000000002328306,
        "emitP95": 1.3000000000465661,
        "domP50": 1.7999999999301508,
        "domP95": 11.199999999953434
      },
      "edit_d10": {
        "emitP50": 0.40000000002328306,
        "emitP95": 3.699999999953434,
        "domP50": 1.599999999976717,
        "domP95": 9.300000000046566
      },
      "loadCycle": {
        "emitP50": 0.6000000000931323,
        "emitP95": 33,
        "domP50": 6.5,
        "domP95": 33.5
      },
      "step": {
        "emitP50": 0.30000000004656613,
        "emitP95": 0.9000000000232831,
        "domP50": 2,
        "domP95": 7.200000000069849
      },
      "reset": {
        "emitP50": 0.19999999995343387,
        "emitP95": 0.8000000000465661,
        "domP50": 0.19999999995343387,
        "domP95": 1.3000000000465661
      },
      "append100": {
        "emitP50": 0.30000000004656613,
        "emitP95": 0.5999999999767169,
        "domP50": 0.9000000000232831,
        "domP95": 1.8999999999068677
      },
      "heapMb": 3.934703826904297,
      "heapCode": 1.9230079650878906,
      "heapData": 1.6340103149414062,
      "pssTotalMb": 223.6025390625,
      "pssApp": 124.6962890625,
      "pssRenderer": 98.90625,
      "relaunchReadyMs": 1307.5,
      "relaunchHeapMb": 3.351520538330078,
      "relaunchHeapCode": 1.5399208068847656,
      "relaunchHeapData": 1.4461288452148438
    }
  },
  {
    "impl": "sqlite",
    "trial": 3,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 7.699999999953434,
          "emitP95": 16.899999999906868,
          "domP50": 8,
          "domP95": 17.699999999953434
        },
        "setKeys": {
          "emitP50": 7.400000000023283,
          "emitP95": 27.199999999953434,
          "domP50": 8.099999999976717,
          "domP95": 27.599999999976717
        },
        "replace": {
          "emitP50": 7.900000000023283,
          "emitP95": 16.100000000093132,
          "domP50": 8.699999999953434,
          "domP95": 21.199999999953434
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 5.799999999930151,
          "lagP95": 13.600000000093132,
          "endLag": 4.199999999953434,
          "maxBacklog": 2
        },
        "heapMb": 5.069835662841797,
        "heapCode": 3.0144119262695312,
        "heapData": 1.6161651611328125,
        "pssTotalMb": 232.2685546875,
        "pssApp": 128.6318359375,
        "pssRenderer": 103.63671875,
        "control": {
          "emitP50": 7.900000000023283,
          "emitP95": 16.599999999976717,
          "domP50": 8.20000000006985,
          "domP95": 16.900000000023283
        },
        "fCommitP50": 3.400000000023283,
        "fCommitP95": 10.199999999953434
      },
      "500": {
        "setKey": {
          "emitP50": 7.5,
          "emitP95": 23.899999999906868,
          "domP50": 8,
          "domP95": 24.79999999993015
        },
        "setKeys": {
          "emitP50": 8.099999999976717,
          "emitP95": 25.29999999993015,
          "domP50": 8.5,
          "domP95": 25.79999999993015
        },
        "replace": {
          "emitP50": 7.099999999976717,
          "emitP95": 23.5,
          "domP50": 7.599999999976717,
          "domP95": 23.800000000046566
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 6.5,
          "lagP95": 14.29999999993015,
          "endLag": 13.20000000006985,
          "maxBacklog": 2
        },
        "heapMb": 5.570453643798828,
        "heapCode": 3.0455398559570312,
        "heapData": 2.0691184997558594,
        "pssTotalMb": 234.4931640625,
        "pssApp": 130.2060546875,
        "pssRenderer": 104.287109375,
        "control": {
          "emitP50": 7.899999999906868,
          "emitP95": 27,
          "domP50": 8.099999999976717,
          "domP95": 27.400000000023283
        },
        "fCommitP50": 3.900000000023283,
        "fCommitP95": 8.400000000023283
      },
      "5000": {
        "setKey": {
          "emitP50": 10.599999999976717,
          "emitP95": 23.400000000023283,
          "domP50": 11.199999999953434,
          "domP95": 27.400000000023283
        },
        "setKeys": {
          "emitP50": 10.900000000023283,
          "emitP95": 19.900000000023283,
          "domP50": 11.300000000046566,
          "domP95": 20.29999999993015
        },
        "replace": {
          "emitP50": 12.300000000046566,
          "emitP95": 27.900000000023283,
          "domP50": 12.699999999953434,
          "domP95": 28.599999999976717
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 8,
          "lagP95": 12.20000000006985,
          "endLag": 17.599999999976717,
          "maxBacklog": 2
        },
        "heapMb": 9.953666687011719,
        "heapCode": 3.095062255859375,
        "heapData": 6.260868072509766,
        "pssTotalMb": 242.443359375,
        "pssApp": 132.6806640625,
        "pssRenderer": 109.7626953125,
        "control": {
          "emitP50": 6.400000000023283,
          "emitP95": 15.900000000023283,
          "domP50": 6.699999999953434,
          "domP95": 16.20000000006985
        },
        "fCommitP50": 3.099999999976717,
        "fCommitP95": 12
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 7.699999999953434,
        "emitP95": 12,
        "domP50": 8.400000000023283,
        "domP95": 12.29999999993015
      },
      "edit_d4": {
        "emitP50": 7.100000000093132,
        "emitP95": 16.5,
        "domP50": 7.400000000023283,
        "domP95": 17.20000000006985
      },
      "edit_d10": {
        "emitP50": 7.699999999953434,
        "emitP95": 17.70000000006985,
        "domP50": 8.20000000006985,
        "domP95": 18.20000000006985
      },
      "loadCycle": {
        "emitP50": 17.300000000046566,
        "emitP95": 55.59999999997672,
        "domP50": 17.400000000023283,
        "domP95": 55.90000000002328
      },
      "step": {
        "emitP50": 6.299999999930151,
        "emitP95": 14.600000000093132,
        "domP50": 6.699999999953434,
        "domP95": 15.20000000006985
      },
      "reset": {
        "emitP50": 24.5,
        "emitP95": 49.40000000002328,
        "domP50": 24.5,
        "domP95": 49.40000000002328
      },
      "append100": {
        "emitP50": 13.099999999976717,
        "emitP95": 67.20000000006985,
        "domP50": 14,
        "domP95": 68.09999999997672
      },
      "control": {
        "emitP50": 5.100000000093132,
        "emitP95": 17.699999999953434,
        "domP50": 5.700000000069849,
        "domP95": 18
      },
      "heapMb": 5.5098724365234375,
      "heapCode": 3.1845321655273438,
      "heapData": 1.8779106140136719,
      "pssTotalMb": 236.2880859375,
      "pssApp": 130.6494140625,
      "pssRenderer": 105.638671875,
      "relaunchReadyMs": 388.30000000004657,
      "relaunchHeapMb": 4.479698181152344,
      "relaunchHeapCode": 2.3323440551757812,
      "relaunchHeapData": 1.7694091796875
    }
  },
  {
    "impl": "sqlite",
    "trial": 4,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 7.300000000046566,
          "emitP95": 21.199999999953434,
          "domP50": 8.20000000006985,
          "domP95": 21.79999999993015
        },
        "setKeys": {
          "emitP50": 7.199999999953434,
          "emitP95": 27.400000000023283,
          "domP50": 7.599999999976717,
          "domP95": 27.900000000023283
        },
        "replace": {
          "emitP50": 8.800000000046566,
          "emitP95": 16.900000000023283,
          "domP50": 9.599999999976717,
          "domP95": 17.20000000006985
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 5.800000000046566,
          "lagP95": 25.300000000046566,
          "endLag": 7.199999999953434,
          "maxBacklog": 3
        },
        "heapMb": 5.080802917480469,
        "heapCode": 3.024646759033203,
        "heapData": 1.6161613464355469,
        "pssTotalMb": 233.6083984375,
        "pssApp": 129.9609375,
        "pssRenderer": 103.6474609375,
        "control": {
          "emitP50": 5.699999999953434,
          "emitP95": 15,
          "domP50": 6,
          "domP95": 15.300000000046566
        },
        "fCommitP50": 3,
        "fCommitP95": 12.70000000006985
      },
      "500": {
        "setKey": {
          "emitP50": 9.5,
          "emitP95": 21.099999999976717,
          "domP50": 10,
          "domP95": 21.5
        },
        "setKeys": {
          "emitP50": 7.299999999930151,
          "emitP95": 20.699999999953434,
          "domP50": 7.799999999930151,
          "domP95": 21.099999999976717
        },
        "replace": {
          "emitP50": 6.800000000046566,
          "emitP95": 19.300000000046566,
          "domP50": 7.600000000093132,
          "domP95": 19.599999999976717
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 6.800000000046566,
          "lagP95": 15.099999999976717,
          "endLag": 9.5,
          "maxBacklog": 2
        },
        "heapMb": 5.560886383056641,
        "heapCode": 3.0360031127929688,
        "heapData": 2.06927490234375,
        "pssTotalMb": 233.3837890625,
        "pssApp": 128.986328125,
        "pssRenderer": 104.3974609375,
        "control": {
          "emitP50": 5.300000000046566,
          "emitP95": 10.70000000006985,
          "domP50": 5.799999999930151,
          "domP95": 13.400000000023283
        },
        "fCommitP50": 3.199999999953434,
        "fCommitP95": 8.70000000006985
      },
      "5000": {
        "setKey": {
          "emitP50": 9.199999999953434,
          "emitP95": 22.599999999976717,
          "domP50": 10.699999999953434,
          "domP95": 23.899999999906868
        },
        "setKeys": {
          "emitP50": 9.099999999976717,
          "emitP95": 16.699999999953434,
          "domP50": 9.599999999976717,
          "domP95": 17
        },
        "replace": {
          "emitP50": 13.400000000023283,
          "emitP95": 22.399999999906868,
          "domP50": 14.300000000046566,
          "domP95": 22.79999999993015
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 7.699999999953434,
          "lagP95": 16.600000000093132,
          "endLag": 6.5,
          "maxBacklog": 2
        },
        "heapMb": 9.945377349853516,
        "heapCode": 3.0874061584472656,
        "heapData": 6.2604827880859375,
        "pssTotalMb": 244.14453125,
        "pssApp": 134.076171875,
        "pssRenderer": 110.068359375,
        "control": {
          "emitP50": 5.5,
          "emitP95": 18.099999999976717,
          "domP50": 6,
          "domP95": 18.300000000046566
        },
        "fCommitP50": 3.5,
        "fCommitP95": 5.900000000023283
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 7.799999999930151,
        "emitP95": 17.399999999906868,
        "domP50": 8.199999999953434,
        "domP95": 19.800000000046566
      },
      "edit_d4": {
        "emitP50": 8.5,
        "emitP95": 15.599999999976717,
        "domP50": 9.400000000023283,
        "domP95": 16.599999999976717
      },
      "edit_d10": {
        "emitP50": 6.700000000069849,
        "emitP95": 17.29999999993015,
        "domP50": 7.599999999976717,
        "domP95": 17.79999999993015
      },
      "loadCycle": {
        "emitP50": 18.099999999976717,
        "emitP95": 52.90000000002328,
        "domP50": 18.399999999906868,
        "domP95": 53.300000000046566
      },
      "step": {
        "emitP50": 7.400000000023283,
        "emitP95": 14.900000000023283,
        "domP50": 7.800000000046566,
        "domP95": 15.20000000006985
      },
      "reset": {
        "emitP50": 24,
        "emitP95": 40.70000000006985,
        "domP50": 24.099999999976717,
        "domP95": 40.800000000046566
      },
      "append100": {
        "emitP50": 12.800000000046566,
        "emitP95": 21.199999999953434,
        "domP50": 13.100000000093132,
        "domP95": 21.5
      },
      "control": {
        "emitP50": 7.099999999976717,
        "emitP95": 19.300000000046566,
        "domP50": 7.400000000023283,
        "domP95": 19.600000000093132
      },
      "heapMb": 5.508205413818359,
      "heapCode": 3.192211151123047,
      "heapData": 1.8682708740234375,
      "pssTotalMb": 236.875,
      "pssApp": 131.39453125,
      "pssRenderer": 105.48046875,
      "relaunchReadyMs": 377.0999999999767,
      "relaunchHeapMb": 4.539897918701172,
      "relaunchHeapCode": 2.3319625854492188,
      "relaunchHeapData": 1.8300514221191406
    }
  },
  {
    "impl": "classic",
    "trial": 4,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.40000000002328306,
          "emitP95": 0.8000000000465661,
          "domP50": 1.900000000023283,
          "domP95": 7.300000000046566
        },
        "setKeys": {
          "emitP50": 0.40000000002328306,
          "emitP95": 1.5,
          "domP50": 1,
          "domP95": 6.700000000069849
        },
        "replace": {
          "emitP50": 0.30000000004656613,
          "emitP95": 1.099999999976717,
          "domP50": 4.899999999906868,
          "domP95": 10.900000000023283
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.30000000004656613,
          "lagP95": 0.6999999999534339,
          "endLag": 0.19999999995343387,
          "maxBacklog": 0
        },
        "heapMb": 3.7212905883789062,
        "heapCode": 1.841888427734375,
        "heapData": 1.5053787231445312,
        "pssTotalMb": 223.806640625,
        "pssApp": 125.765625,
        "pssRenderer": 98.041015625
      },
      "500": {
        "setKey": {
          "emitP50": 0.5,
          "emitP95": 2.900000000023283,
          "domP50": 3.400000000023283,
          "domP95": 11.199999999953434
        },
        "setKeys": {
          "emitP50": 0.40000000002328306,
          "emitP95": 0.5999999999767169,
          "domP50": 5.199999999953434,
          "domP95": 9
        },
        "replace": {
          "emitP50": 0.30000000004656613,
          "emitP95": 1.1999999999534339,
          "domP50": 0.8000000000465661,
          "domP95": 5.099999999976717
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.40000000002328306,
          "lagP95": 0.8000000000465661,
          "endLag": 0.2999999999301508,
          "maxBacklog": 0
        },
        "heapMb": 3.9747390747070312,
        "heapCode": 1.6965866088867188,
        "heapData": 1.8917236328125,
        "pssTotalMb": 222.7001953125,
        "pssApp": 122.6064453125,
        "pssRenderer": 100.09375
      },
      "5000": {
        "setKey": {
          "emitP50": 1.7000000000698492,
          "emitP95": 2.900000000023283,
          "domP50": 3.300000000046566,
          "domP95": 8.400000000023283
        },
        "setKeys": {
          "emitP50": 1.6999999999534339,
          "emitP95": 3.299999999930151,
          "domP50": 2.900000000023283,
          "domP95": 8.099999999976717
        },
        "replace": {
          "emitP50": 0.39999999990686774,
          "emitP95": 7.799999999930151,
          "domP50": 1.8999999999068677,
          "domP95": 9
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.3000000000465661,
          "lagP95": 1.900000000023283,
          "endLag": 1.5,
          "maxBacklog": 0
        },
        "heapMb": 8.09749984741211,
        "heapCode": 1.8453712463378906,
        "heapData": 5.725639343261719,
        "pssTotalMb": 231.5517578125,
        "pssApp": 125.19140625,
        "pssRenderer": 106.3603515625
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.5,
        "emitP95": 1.2999999999301508,
        "domP50": 1.599999999976717,
        "domP95": 10.70000000006985
      },
      "edit_d4": {
        "emitP50": 0.40000000002328306,
        "emitP95": 1.1999999999534339,
        "domP50": 1.900000000023283,
        "domP95": 8.400000000023283
      },
      "edit_d10": {
        "emitP50": 0.5,
        "emitP95": 0.7999999999301508,
        "domP50": 1.3000000000465661,
        "domP95": 7.400000000023283
      },
      "loadCycle": {
        "emitP50": 0.40000000002328306,
        "emitP95": 34.40000000002328,
        "domP50": 0.6999999999534339,
        "domP95": 34.90000000002328
      },
      "step": {
        "emitP50": 0.39999999990686774,
        "emitP95": 1.099999999976717,
        "domP50": 1.2000000000698492,
        "domP95": 6.599999999976717
      },
      "reset": {
        "emitP50": 0.2000000000698492,
        "emitP95": 1.2000000000698492,
        "domP50": 0.2000000000698492,
        "domP95": 2.099999999976717
      },
      "append100": {
        "emitP50": 0.40000000002328306,
        "emitP95": 7.099999999976717,
        "domP50": 0.9000000000232831,
        "domP95": 7.599999999976717
      },
      "heapMb": 3.9362335205078125,
      "heapCode": 1.9245071411132812,
      "heapData": 1.6340103149414062,
      "pssTotalMb": 223.587890625,
      "pssApp": 124.6865234375,
      "pssRenderer": 98.9013671875,
      "relaunchReadyMs": 625.8000000000466,
      "relaunchHeapMb": 3.2574920654296875,
      "relaunchHeapCode": 1.4546394348144531,
      "relaunchHeapData": 1.443511962890625
    }
  },
  {
    "impl": "classic",
    "trial": 5,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 0.5,
          "emitP95": 0.9000000000232831,
          "domP50": 5.5,
          "domP95": 8.29999999993015
        },
        "setKeys": {
          "emitP50": 0.40000000002328306,
          "emitP95": 1.599999999976717,
          "domP50": 2.299999999930151,
          "domP95": 7.900000000023283
        },
        "replace": {
          "emitP50": 0.30000000004656613,
          "emitP95": 0.7999999999301508,
          "domP50": 2,
          "domP95": 7
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.30000000004656613,
          "lagP95": 1.099999999976717,
          "endLag": 0.5,
          "maxBacklog": 0
        },
        "heapMb": 3.724254608154297,
        "heapCode": 1.8445472717285156,
        "heapData": 1.5053787231445312,
        "pssTotalMb": 222.6240234375,
        "pssApp": 125.1484375,
        "pssRenderer": 97.4755859375
      },
      "500": {
        "setKey": {
          "emitP50": 0.30000000004656613,
          "emitP95": 0.6000000000931323,
          "domP50": 5.599999999976717,
          "domP95": 6.700000000069849
        },
        "setKeys": {
          "emitP50": 0.5,
          "emitP95": 1.400000000023283,
          "domP50": 1.3000000000465661,
          "domP95": 6.300000000046566
        },
        "replace": {
          "emitP50": 0.40000000002328306,
          "emitP95": 10,
          "domP50": 1.099999999976717,
          "domP95": 10.70000000006985
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 0.40000000002328306,
          "lagP95": 0.5999999999767169,
          "endLag": 0.40000000002328306,
          "maxBacklog": 0
        },
        "heapMb": 4.134952545166016,
        "heapCode": 1.8519668579101562,
        "heapData": 1.8946685791015625,
        "pssTotalMb": 225.5146484375,
        "pssApp": 124.390625,
        "pssRenderer": 101.1240234375
      },
      "5000": {
        "setKey": {
          "emitP50": 1.6999999999534339,
          "emitP95": 3.299999999930151,
          "domP50": 3.300000000046566,
          "domP95": 8.100000000093132
        },
        "setKeys": {
          "emitP50": 1.599999999976717,
          "emitP95": 3.200000000069849,
          "domP50": 2.700000000069849,
          "domP95": 18.900000000023283
        },
        "replace": {
          "emitP50": 0.30000000004656613,
          "emitP95": 1.2000000000698492,
          "domP50": 1.400000000023283,
          "domP95": 13.800000000046566
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 1.3000000000465661,
          "lagP95": 2,
          "endLag": 1.3000000000465661,
          "maxBacklog": 0
        },
        "heapMb": 8.09677505493164,
        "heapCode": 1.8452224731445312,
        "heapData": 5.725063323974609,
        "pssTotalMb": 231.36328125,
        "pssApp": 125.0625,
        "pssRenderer": 106.30078125
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 0.2999999999301508,
        "emitP95": 0.40000000002328306,
        "domP50": 5.699999999953434,
        "domP95": 6.300000000046566
      },
      "edit_d4": {
        "emitP50": 0.40000000002328306,
        "emitP95": 1.900000000023283,
        "domP50": 1.099999999976717,
        "domP95": 7.799999999930151
      },
      "edit_d10": {
        "emitP50": 0.5,
        "emitP95": 0.9000000000232831,
        "domP50": 1.6999999999534339,
        "domP95": 8.5
      },
      "loadCycle": {
        "emitP50": 0.40000000002328306,
        "emitP95": 33.5,
        "domP50": 0.9000000000232831,
        "domP95": 33.800000000046566
      },
      "step": {
        "emitP50": 0.30000000004656613,
        "emitP95": 0.9000000000232831,
        "domP50": 0.8000000000465661,
        "domP95": 7.800000000046566
      },
      "reset": {
        "emitP50": 0.2000000000698492,
        "emitP95": 0.5999999999767169,
        "domP50": 0.2000000000698492,
        "domP95": 1.099999999976717
      },
      "append100": {
        "emitP50": 0.30000000004656613,
        "emitP95": 1,
        "domP50": 1,
        "domP95": 5.199999999953434
      },
      "heapMb": 3.936542510986328,
      "heapCode": 1.924652099609375,
      "heapData": 1.6340103149414062,
      "pssTotalMb": 224.2080078125,
      "pssApp": 125.2763671875,
      "pssRenderer": 98.931640625,
      "relaunchReadyMs": 624.0999999999767,
      "relaunchHeapMb": 3.351482391357422,
      "relaunchHeapCode": 1.5398826599121094,
      "relaunchHeapData": 1.4461288452148438
    }
  },
  {
    "impl": "sqlite",
    "trial": 5,
    "flat": {
      "50": {
        "setKey": {
          "emitP50": 7.899999999906868,
          "emitP95": 18.699999999953434,
          "domP50": 8.699999999953434,
          "domP95": 19.300000000046566
        },
        "setKeys": {
          "emitP50": 7.900000000023283,
          "emitP95": 19,
          "domP50": 8.5,
          "domP95": 19.199999999953434
        },
        "replace": {
          "emitP50": 6.400000000023283,
          "emitP95": 12.70000000006985,
          "domP50": 7.099999999976717,
          "domP95": 13.800000000046566
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 5.599999999976717,
          "lagP95": 8.599999999976717,
          "endLag": 6.200000000069849,
          "maxBacklog": 2
        },
        "heapMb": 5.069324493408203,
        "heapCode": 3.0142593383789062,
        "heapData": 1.6161460876464844,
        "pssTotalMb": 233.48046875,
        "pssApp": 129.919921875,
        "pssRenderer": 103.560546875,
        "control": {
          "emitP50": 6.799999999930151,
          "emitP95": 21.599999999976717,
          "domP50": 7.099999999976717,
          "domP95": 21.79999999993015
        },
        "fCommitP50": 3.299999999930151,
        "fCommitP95": 11
      },
      "500": {
        "setKey": {
          "emitP50": 8.29999999993015,
          "emitP95": 19.699999999953434,
          "domP50": 9.199999999953434,
          "domP95": 21
        },
        "setKeys": {
          "emitP50": 8.599999999976717,
          "emitP95": 18.5,
          "domP50": 9,
          "domP95": 18.900000000023283
        },
        "replace": {
          "emitP50": 9.5,
          "emitP95": 21.400000000023283,
          "domP50": 9.800000000046566,
          "domP95": 21.900000000023283
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 6.699999999953434,
          "lagP95": 14.199999999953434,
          "endLag": 6.599999999976717,
          "maxBacklog": 2
        },
        "heapMb": 5.570930480957031,
        "heapCode": 3.0459060668945312,
        "heapData": 2.0691184997558594,
        "pssTotalMb": 235.642578125,
        "pssApp": 131.205078125,
        "pssRenderer": 104.4375,
        "control": {
          "emitP50": 7.800000000046566,
          "emitP95": 18.5,
          "domP50": 8.199999999953434,
          "domP95": 18.900000000023283
        },
        "fCommitP50": 4.5,
        "fCommitP95": 10.199999999953434
      },
      "5000": {
        "setKey": {
          "emitP50": 10.70000000006985,
          "emitP95": 24.400000000023283,
          "domP50": 11.100000000093132,
          "domP95": 25.79999999993015
        },
        "setKeys": {
          "emitP50": 9.599999999976717,
          "emitP95": 23.20000000006985,
          "domP50": 10.199999999953434,
          "domP95": 23.5
        },
        "replace": {
          "emitP50": 13.300000000046566,
          "emitP95": 28.300000000046566,
          "domP50": 13.600000000093132,
          "domP95": 28.600000000093132
        },
        "burst": {
          "dispatched": 90,
          "observed": 90,
          "lagP50": 7.700000000069849,
          "lagP95": 15.900000000023283,
          "endLag": 8.800000000046566,
          "maxBacklog": 2
        },
        "heapMb": 9.954032897949219,
        "heapCode": 3.0954132080078125,
        "heapData": 6.2604827880859375,
        "pssTotalMb": 248.591796875,
        "pssApp": 138.7216796875,
        "pssRenderer": 109.8701171875,
        "control": {
          "emitP50": 6.300000000046566,
          "emitP95": 13.199999999953434,
          "domP50": 6.5,
          "domP95": 13.599999999976717
        },
        "fCommitP50": 3.299999999930151,
        "fCommitP95": 7.400000000023283
      }
    },
    "workflow": {
      "edit_d1": {
        "emitP50": 7.599999999976717,
        "emitP95": 18.20000000006985,
        "domP50": 8.099999999976717,
        "domP95": 18.70000000006985
      },
      "edit_d4": {
        "emitP50": 8.699999999953434,
        "emitP95": 15.900000000023283,
        "domP50": 9,
        "domP95": 16.300000000046566
      },
      "edit_d10": {
        "emitP50": 6.699999999953434,
        "emitP95": 19.399999999906868,
        "domP50": 7.800000000046566,
        "domP95": 19.599999999976717
      },
      "loadCycle": {
        "emitP50": 11.800000000046566,
        "emitP95": 50,
        "domP50": 11.900000000023283,
        "domP95": 50.59999999997672
      },
      "step": {
        "emitP50": 7.5,
        "emitP95": 14.79999999993015,
        "domP50": 7.900000000023283,
        "domP95": 15.399999999906868
      },
      "reset": {
        "emitP50": 31.20000000006985,
        "emitP95": 35.79999999993015,
        "domP50": 31.20000000006985,
        "domP95": 35.79999999993015
      },
      "append100": {
        "emitP50": 15.5,
        "emitP95": 78.5,
        "domP50": 15.70000000006985,
        "domP95": 78.90000000002328
      },
      "control": {
        "emitP50": 7.5,
        "emitP95": 30.400000000023283,
        "domP50": 7.800000000046566,
        "domP95": 30.800000000046566
      },
      "heapMb": 5.51007080078125,
      "heapCode": 3.19384765625,
      "heapData": 1.8682174682617188,
      "pssTotalMb": 237.2568359375,
      "pssApp": 131.759765625,
      "pssRenderer": 105.4970703125,
      "relaunchReadyMs": 395.0999999999767,
      "relaunchHeapMb": 4.476509094238281,
      "relaunchHeapCode": 2.3284873962402344,
      "relaunchHeapData": 1.7689094543457031
    }
  }
]
```
</details>
