# Android performance after Phase 17b

The restored working version is **17a**. It still has two list failures and 31 shape failures. All four runtime experiments were rejected. The original 16L20 and 16av references remain in place. No new exception was granted.

| Step | Experiment | Outcome | Classic comparison |
|---|---|---|---|
| [1](android-17b1-diagnostic.json) | Smaller entity payloads | Pre-generation and transaction regressed against 15aa | No full trial. [Restored 17a](android-17a-comparison.md) |
| [2](android-17b2-diagnostic.json) | Build sibling selector inputs together | 4 list and 35 shape failures. Restored 17a | [Full 17b2 session](android-17b2-comparison.md) |
| [3](android-17b3-diagnostic.json) | Skip redundant flat-key processing | Transaction and first-ready regressed against 15aa | No full trial. [Restored 17a](android-17a-comparison.md) |
| [4](android-17b4-diagnostic.json) | Encode each bulk tuple once | Pre-generation, transaction and first-ready regressed against 15aa | No full trial. [Restored 17a](android-17a-comparison.md) |
| [5](android-phase17b-finalization.json) | Formal checks and test coverage | All 559 host tests, proofs, models and library build passed | [Identical runtime to 17a](android-17a-comparison.md), no repeat |

## Every check that failed in either full session

Each pair compares SQLite with classic in-memory NgRx in the same session on the isolated API 35 emulator. Values are means over five paired trials. For p50 and p95, each trial contributes its own percentile. Δ is SQLite minus classic before rounding. Positive means slower, more memory, or more queued actions. The difference includes the allowance. A FAIL exceeds the applicable limit. PB, CB and BB mean platform-bound, code-bound and bridge-bound.

Of 119 checks, 26 failed in both sessions. Seven cleared and 13 became failures in step 2. The trials do not establish that the selector change caused each difference. The individual session reports above also include all other bounded checks.

| Check | Unit | 17a classic | 17a SQLite | Δ | 17a | Step 2 classic | Step 2 SQLite | Δ | Step 2 |
|---|---|---:|---:|---:|---|---:|---:|---:|---|
| list 1000 pssTotalMb | MiB | 222.861 | 235.106 | +12.245 | PB | 221.042 | 234.037 | +12.995 | FAIL |
| list 10000 pssTotalMb | MiB | 229.709 | 243.119 | +13.410 | FAIL | 228.147 | 242.261 | +14.114 | FAIL |
| list 10000 emitP95 | ms | 0.400 | 5.160 | +4.760 | FAIL | 0.320 | 5.400 | +5.080 | PB |
| list 50000 emitP50 | ms | 0.080 | 3.780 | +3.700 | PB | 0.080 | 3.320 | +3.240 | FAIL |
| list 50000 emitP95 | ms | 0.320 | 6.120 | +5.800 | PB | 0.280 | 4.920 | +4.640 | FAIL |
| flat 50.setKey.emitP50 | ms | 0.440 | 8.240 | +7.800 | PB | 0.320 | 7.980 | +7.660 | FAIL |
| flat 50.setKeys.emitP50 | ms | 0.400 | 7.440 | +7.040 | PB | 0.380 | 8.620 | +8.240 | FAIL |
| flat 50.setKeys.emitP95 | ms | 1.120 | 23.920 | +22.800 | FAIL | 0.860 | 21.300 | +20.440 | PB |
| flat 50.burst.maxBacklog | actions | 0.000 | 2.200 | +2.200 | FAIL | 0.000 | 2.000 | +2.000 | FAIL |
| flat 50.heapMb | MiB | 3.723 | 5.076 | +1.353 | FAIL | 3.692 | 5.083 | +1.392 | FAIL |
| flat 50.pssTotalMb | MiB | 220.834 | 231.747 | +10.912 | FAIL | 222.211 | 233.664 | +11.454 | FAIL |
| flat 500.setKey.emitP50 | ms | 0.420 | 8.440 | +8.020 | FAIL | 0.460 | 8.060 | +7.600 | FAIL |
| flat 500.setKeys.emitP50 | ms | 0.440 | 7.740 | +7.300 | FAIL | 0.500 | 8.620 | +8.120 | FAIL |
| flat 500.replace.emitP50 | ms | 0.380 | 7.980 | +7.600 | PB | 0.340 | 8.660 | +8.320 | FAIL |
| flat 500.replace.domP50 | ms | 1.300 | 8.440 | +7.140 | PB | 1.480 | 9.080 | +7.600 | FAIL |
| flat 500.burst.maxBacklog | actions | 0.000 | 2.200 | +2.200 | FAIL | 0.000 | 2.000 | +2.000 | FAIL |
| flat 500.heapMb | MiB | 4.102 | 5.567 | +1.465 | FAIL | 4.102 | 5.571 | +1.469 | FAIL |
| flat 500.pssTotalMb | MiB | 223.100 | 232.629 | +9.529 | FAIL | 225.089 | 234.524 | +9.436 | FAIL |
| flat 5000.setKey.emitP50 | ms | 1.620 | 9.920 | +8.300 | FAIL | 1.520 | 9.980 | +8.460 | FAIL |
| flat 5000.setKey.emitP95 | ms | 2.940 | 21.940 | +19.000 | FAIL | 2.960 | 21.480 | +18.520 | PB |
| flat 5000.setKey.domP50 | ms | 3.220 | 10.840 | +7.620 | FAIL | 3.980 | 10.800 | +6.820 | PB |
| flat 5000.setKeys.emitP50 | ms | 1.500 | 10.160 | +8.660 | FAIL | 1.500 | 9.980 | +8.480 | FAIL |
| flat 5000.setKeys.domP50 | ms | 2.860 | 10.720 | +7.860 | FAIL | 3.100 | 10.780 | +7.680 | PB |
| flat 5000.replace.emitP50 | ms | 0.380 | 12.980 | +12.600 | FAIL | 0.380 | 12.860 | +12.480 | FAIL |
| flat 5000.replace.emitP95 | ms | 3.020 | 24.720 | +21.700 | FAIL | 3.160 | 21.340 | +18.180 | PB |
| flat 5000.replace.domP50 | ms | 1.560 | 13.580 | +12.020 | FAIL | 1.640 | 13.620 | +11.980 | FAIL |
| flat 5000.burst.lagP50 | ms | 1.300 | 7.640 | +6.340 | FAIL | 1.300 | 7.840 | +6.540 | PB |
| flat 5000.burst.maxBacklog | actions | 0.000 | 2.000 | +2.000 | FAIL | 0.000 | 2.000 | +2.000 | FAIL |
| flat 5000.heapMb | MiB | 8.097 | 9.951 | +1.854 | FAIL | 8.066 | 9.951 | +1.885 | FAIL |
| flat 5000.pssTotalMb | MiB | 229.672 | 243.047 | +13.375 | FAIL | 231.279 | 243.263 | +11.983 | FAIL |
| workflow edit_d1.emitP50 | ms | 0.420 | 7.680 | +7.260 | FAIL | 0.340 | 8.040 | +7.700 | FAIL |
| workflow edit_d4.emitP50 | ms | 0.400 | 7.640 | +7.240 | PB | 0.400 | 7.600 | +7.200 | FAIL |
| workflow edit_d10.emitP50 | ms | 0.440 | 7.640 | +7.200 | PB | 0.420 | 7.940 | +7.520 | FAIL |
| workflow loadCycle.emitP50 | ms | 0.440 | 15.700 | +15.260 | PB | 0.420 | 17.260 | +16.840 | FAIL |
| workflow loadCycle.domP50 | ms | 1.900 | 15.840 | +13.940 | PB | 0.780 | 17.560 | +16.780 | FAIL |
| workflow reset.emitP50 | ms | 0.220 | 25.340 | +25.120 | FAIL | 0.240 | 24.420 | +24.180 | FAIL |
| workflow reset.emitP95 | ms | 1.000 | 43.180 | +42.180 | FAIL | 0.780 | 41.100 | +40.320 | FAIL |
| workflow reset.domP50 | ms | 0.220 | 25.360 | +25.140 | FAIL | 0.300 | 24.420 | +24.120 | FAIL |
| workflow reset.domP95 | ms | 1.740 | 43.220 | +41.480 | FAIL | 2.140 | 41.260 | +39.120 | FAIL |
| workflow append100.emitP50 | ms | 0.320 | 13.760 | +13.440 | FAIL | 0.380 | 15.100 | +14.720 | FAIL |
| workflow append100.emitP95 | ms | 3.340 | 48.940 | +45.600 | PB | 1.240 | 50.480 | +49.240 | FAIL |
| workflow append100.domP50 | ms | 0.860 | 14.180 | +13.320 | FAIL | 1.000 | 15.700 | +14.700 | FAIL |
| workflow append100.domP95 | ms | 5.560 | 49.380 | +43.820 | PB | 4.840 | 50.760 | +45.920 | FAIL |
| workflow heapMb | MiB | 3.854 | 5.508 | +1.654 | FAIL | 3.872 | 5.515 | +1.643 | FAIL |
| workflow pssTotalMb | MiB | 221.148 | 235.594 | +14.446 | FAIL | 224.064 | 237.102 | +13.038 | FAIL |
| workflow relaunchHeapMb | MiB | 3.333 | 4.405 | +1.072 | FAIL | 3.383 | 4.373 | +0.990 | FAIL |

## Separate SQLite diagnostics at 50,000 rows

The mandatory guard compares each candidate against SQLite 15aa. Cells give the mean difference in ms across three pairs followed by the sum of the two sample standard deviations. Bold entries exceeded that screen. Setup was outside the timed interval.

| Stage | Step 1 | Step 2 | Step 3 | Step 4 |
|---|---:|---:|---:|---:|
| preGeneration | **+40.067 / 39.844** | +35.800 / 71.518 | +11.900 / 24.815 | **+18.000 / 16.661** |
| generation | +13.533 / 14.884 | +10.667 / 21.256 | -1.500 / 2.996 | -3.600 / 5.336 |
| gap | -2.833 / 10.722 | -1.433 / 4.225 | +0.467 / 3.349 | -0.400 / 4.513 |
| transaction | **+46.733 / 43.815** | +16.300 / 97.415 | **+94.733 / 36.427** | **+58.033 / 57.777** |
| postCommit | -11.667 / 17.267 | -2.267 / 4.067 | -2.533 / 6.745 | +0.833 / 10.107 |
| ready | +85.833 / 86.702 | +59.067 / 168.987 | **+103.067 / 57.237** | **+72.867 / 63.454** |

The reversed probes compare each SQLite candidate with SQLite 17a. Both differences are candidate minus 17a, first with 17a running first, then with the candidate running first. These single trials cannot establish acceptance or supply a same-session in-memory comparison.

| Check | Unit | Step 1 | Step 2 | Step 3 | Step 4 |
|---|---|---:|---:|---:|---:|
| firstReadyMs | ms | -39.200 / -15.600 | +25.300 / -57.300 | +76.600 / -45.700 | +5.300 / +162.100 |
| relaunchReadyMs | ms | +36.100 / -291.000 | -114.500 / -286.000 | +102.300 / -211.100 | +141.500 / +121.000 |
| heapTodosMb | MiB | -0.041 / +0.005 | +0.002 / +0.002 | -0.003 / -0.000 | +0.022 / -0.061 |
| heapNotesMb | MiB | -0.006 / +0.002 | -0.000 / +0.003 | -0.012 / +0.001 | -0.026 / -0.035 |
| heapRelaunchMb | MiB | +0.001 / +0.063 | -0.059 / +0.063 | -0.062 / -0.003 | -0.059 / +0.001 |
| pssTotalMb | MiB | +3.808 / -0.118 | +1.859 / -1.592 | -4.692 / +0.705 | +1.156 / +0.462 |
| pssRelaunchTotalMb | MiB | +3.261 / -0.599 | +0.858 / +0.658 | -1.844 / +1.580 | +0.601 / +1.064 |
| toggleP50 | ms | +1.100 / -0.600 | +3.000 / +0.100 | -10.200 / -1.100 | -0.400 / +0.900 |
| toggleP95 | ms | -6.400 / +2.700 | -13.700 / -0.400 | -12.600 / -7.900 | +7.900 / +13.500 |
| emitP50 | ms | +0.000 / -0.200 | +0.200 / -0.100 | +0.000 / +0.200 | +0.000 / -0.600 |
| emitP95 | ms | -0.200 / -0.100 | -0.900 / +0.100 | -0.500 / -0.300 | -1.300 / -1.700 |

See [ADR-0156](../decisions/0156-phase17b-resource-work.md) for implementation tradeoffs and [the verification scope](../../formal/README.md) for the limits of the proofs.
