# Android 17b2 compared with in-memory NgRx

Five paired trials per check. [List results](android-parity-17L3-2026-12-17.json) and [shape results](android-shapes-session-17b2-2026-12-17.json) cover 119 checks. Differences are SQLite minus classic, calculated before rounding. A positive difference means more time, memory or outstanding actions. These differences do not subtract any allowances.

39 raw failures, including 13 newly failing checks. 7 previously failing checks cleared. Historical exceptions do not change the raw verdicts.

## Raw failures

| Check | Unit | Classic | SQLite | Difference | Verdict |
|---|---|---:|---:|---:|---|
| list 1000 pssTotalMb | MiB | 221.042 | 234.037 | +12.995 | FAIL (new) |
| list 10000 pssTotalMb | MiB | 228.147 | 242.261 | +14.114 | FAIL |
| list 50000 emitP50 | ms | 0.080 | 3.320 | +3.240 | FAIL (new) |
| list 50000 emitP95 | ms | 0.280 | 4.920 | +4.640 | FAIL (new) |
| flat 50.setKey.emitP50 | ms | 0.320 | 7.980 | +7.660 | FAIL (new) |
| flat 50.setKeys.emitP50 | ms | 0.380 | 8.620 | +8.240 | FAIL (new) |
| flat 50.burst.maxBacklog | actions | 0.000 | 2.000 | +2.000 | FAIL |
| flat 50.heapMb | MiB | 3.692 | 5.083 | +1.392 | FAIL |
| flat 50.pssTotalMb | MiB | 222.211 | 233.664 | +11.454 | FAIL |
| flat 500.setKey.emitP50 | ms | 0.460 | 8.060 | +7.600 | FAIL |
| flat 500.setKeys.emitP50 | ms | 0.500 | 8.620 | +8.120 | FAIL |
| flat 500.replace.emitP50 | ms | 0.340 | 8.660 | +8.320 | FAIL (new) |
| flat 500.replace.domP50 | ms | 1.480 | 9.080 | +7.600 | FAIL (new) |
| flat 500.burst.maxBacklog | actions | 0.000 | 2.000 | +2.000 | FAIL |
| flat 500.heapMb | MiB | 4.102 | 5.571 | +1.469 | FAIL |
| flat 500.pssTotalMb | MiB | 225.089 | 234.524 | +9.436 | FAIL |
| flat 5000.setKey.emitP50 | ms | 1.520 | 9.980 | +8.460 | FAIL |
| flat 5000.setKeys.emitP50 | ms | 1.500 | 9.980 | +8.480 | FAIL |
| flat 5000.replace.emitP50 | ms | 0.380 | 12.860 | +12.480 | FAIL |
| flat 5000.replace.domP50 | ms | 1.640 | 13.620 | +11.980 | FAIL |
| flat 5000.burst.maxBacklog | actions | 0.000 | 2.000 | +2.000 | FAIL |
| flat 5000.heapMb | MiB | 8.066 | 9.951 | +1.885 | FAIL |
| flat 5000.pssTotalMb | MiB | 231.279 | 243.263 | +11.983 | FAIL |
| workflow edit_d1.emitP50 | ms | 0.340 | 8.040 | +7.700 | FAIL |
| workflow edit_d4.emitP50 | ms | 0.400 | 7.600 | +7.200 | FAIL (new) |
| workflow edit_d10.emitP50 | ms | 0.420 | 7.940 | +7.520 | FAIL (new) |
| workflow loadCycle.emitP50 | ms | 0.420 | 17.260 | +16.840 | FAIL (new) |
| workflow loadCycle.domP50 | ms | 0.780 | 17.560 | +16.780 | FAIL (new) |
| workflow reset.emitP50 | ms | 0.240 | 24.420 | +24.180 | FAIL |
| workflow reset.emitP95 | ms | 0.780 | 41.100 | +40.320 | FAIL |
| workflow reset.domP50 | ms | 0.300 | 24.420 | +24.120 | FAIL |
| workflow reset.domP95 | ms | 2.140 | 41.260 | +39.120 | FAIL |
| workflow append100.emitP50 | ms | 0.380 | 15.100 | +14.720 | FAIL |
| workflow append100.emitP95 | ms | 1.240 | 50.480 | +49.240 | FAIL (new) |
| workflow append100.domP50 | ms | 1.000 | 15.700 | +14.700 | FAIL |
| workflow append100.domP95 | ms | 4.840 | 50.760 | +45.920 | FAIL (new) |
| workflow heapMb | MiB | 3.872 | 5.515 | +1.643 | FAIL |
| workflow pssTotalMb | MiB | 224.064 | 237.102 | +13.038 | FAIL |
| workflow relaunchHeapMb | MiB | 3.383 | 4.373 | +0.990 | FAIL |

## Previously failing checks that cleared

| Check | Unit | Classic | SQLite | Difference | Verdict |
|---|---|---:|---:|---:|---|
| list 10000 emitP95 | ms | 0.320 | 5.400 | +5.080 | PLATFORM-BOUND |
| flat 50.setKeys.emitP95 | ms | 0.860 | 21.300 | +20.440 | PLATFORM-BOUND |
| flat 5000.setKey.emitP95 | ms | 2.960 | 21.480 | +18.520 | PLATFORM-BOUND |
| flat 5000.setKey.domP50 | ms | 3.980 | 10.800 | +6.820 | PLATFORM-BOUND |
| flat 5000.setKeys.domP50 | ms | 3.100 | 10.780 | +7.680 | PLATFORM-BOUND |
| flat 5000.replace.emitP95 | ms | 3.160 | 21.340 | +18.180 | PLATFORM-BOUND |
| flat 5000.burst.lagP50 | ms | 1.300 | 7.840 | +6.540 | PLATFORM-BOUND |

## Checks within the measured bounds

| Check | Unit | Classic | SQLite | Difference | Verdict |
|---|---|---:|---:|---:|---|
| list 1000 firstReadyMs | ms | 311.120 | 452.600 | +141.480 | PLATFORM-BOUND |
| list 1000 heapTodosMb | MiB | 4.641 | 5.505 | +0.864 | CODE-BOUND |
| list 1000 heapNotesMb | MiB | 5.193 | 6.217 | +1.024 | CODE-BOUND |
| list 1000 heapRelaunchMb | MiB | 4.600 | 5.023 | +0.423 | CODE-BOUND |
| list 1000 toggleP50 | ms | 2.600 | 13.240 | +10.640 | PLATFORM-BOUND |
| list 1000 toggleP95 | ms | 6.620 | 49.020 | +42.400 | PLATFORM-BOUND |
| list 1000 emitP50 | ms | 0.020 | 3.320 | +3.300 | PLATFORM-BOUND |
| list 1000 emitP95 | ms | 0.300 | 5.520 | +5.220 | PLATFORM-BOUND |
| list 10000 firstReadyMs | ms | 352.320 | 577.940 | +225.620 | PLATFORM-BOUND |
| list 10000 relaunchReadyMs | ms | 1316.180 | 1564.100 | +247.920 | PLATFORM-BOUND |
| list 10000 toggleP50 | ms | 6.640 | 12.620 | +5.980 | PLATFORM-BOUND |
| list 10000 toggleP95 | ms | 12.540 | 50.860 | +38.320 | PLATFORM-BOUND |
| list 10000 emitP50 | ms | 0.060 | 3.320 | +3.260 | PLATFORM-BOUND |
| list 50000 firstReadyMs | ms | 410.940 | 1286.140 | +875.200 | PLATFORM-BOUND |
| list 50000 relaunchReadyMs | ms | 1433.680 | 1736.060 | +302.380 | PLATFORM-BOUND |
| flat 50.setKey.emitP95 | ms | 1.060 | 22.000 | +20.940 | PLATFORM-BOUND |
| flat 50.setKey.domP50 | ms | 3.160 | 8.700 | +5.540 | PLATFORM-BOUND |
| flat 50.setKey.domP95 | ms | 7.200 | 22.440 | +15.240 | PLATFORM-BOUND |
| flat 50.setKeys.domP50 | ms | 1.940 | 9.100 | +7.160 | PLATFORM-BOUND |
| flat 50.setKeys.domP95 | ms | 8.500 | 21.680 | +13.180 | PLATFORM-BOUND |
| flat 50.replace.emitP50 | ms | 0.300 | 9.160 | +8.860 | PLATFORM-BOUND |
| flat 50.replace.emitP95 | ms | 1.700 | 22.580 | +20.880 | PLATFORM-BOUND |
| flat 50.replace.domP50 | ms | 1.200 | 9.520 | +8.320 | PLATFORM-BOUND |
| flat 50.replace.domP95 | ms | 8.100 | 23.800 | +15.700 | PLATFORM-BOUND |
| flat 50.burst.lagP50 | ms | 0.320 | 6.200 | +5.880 | PLATFORM-BOUND |
| flat 50.burst.lagP95 | ms | 0.640 | 15.300 | +14.660 | PLATFORM-BOUND |
| flat 50.burst.endLag | ms | 0.400 | 6.020 | +5.620 | PLATFORM-BOUND |
| flat 500.setKey.emitP95 | ms | 1.280 | 19.480 | +18.200 | PLATFORM-BOUND |
| flat 500.setKey.domP50 | ms | 4.460 | 8.740 | +4.280 | PLATFORM-BOUND |
| flat 500.setKey.domP95 | ms | 8.100 | 20.000 | +11.900 | PLATFORM-BOUND |
| flat 500.setKeys.emitP95 | ms | 4.260 | 25.460 | +21.200 | PLATFORM-BOUND |
| flat 500.setKeys.domP50 | ms | 3.500 | 9.160 | +5.660 | PLATFORM-BOUND |
| flat 500.setKeys.domP95 | ms | 11.460 | 25.980 | +14.520 | PLATFORM-BOUND |
| flat 500.replace.emitP95 | ms | 2.840 | 19.660 | +16.820 | PLATFORM-BOUND |
| flat 500.replace.domP95 | ms | 9.120 | 20.120 | +11.000 | PLATFORM-BOUND |
| flat 500.burst.lagP50 | ms | 0.400 | 5.920 | +5.520 | PLATFORM-BOUND |
| flat 500.burst.lagP95 | ms | 0.740 | 11.760 | +11.020 | PLATFORM-BOUND |
| flat 500.burst.endLag | ms | 0.380 | 6.340 | +5.960 | PLATFORM-BOUND |
| flat 5000.setKey.domP95 | ms | 10.220 | 22.000 | +11.780 | PLATFORM-BOUND |
| flat 5000.setKeys.emitP95 | ms | 5.200 | 20.920 | +15.720 | PLATFORM-BOUND |
| flat 5000.setKeys.domP95 | ms | 10.080 | 21.340 | +11.260 | PLATFORM-BOUND |
| flat 5000.replace.domP95 | ms | 7.300 | 21.980 | +14.680 | PLATFORM-BOUND |
| flat 5000.burst.lagP95 | ms | 2.100 | 14.580 | +12.480 | PLATFORM-BOUND |
| flat 5000.burst.endLag | ms | 1.220 | 8.960 | +7.740 | PLATFORM-BOUND |
| workflow edit_d1.emitP95 | ms | 0.900 | 18.940 | +18.040 | PLATFORM-BOUND |
| workflow edit_d1.domP50 | ms | 4.020 | 8.620 | +4.600 | PLATFORM-BOUND |
| workflow edit_d1.domP95 | ms | 7.700 | 19.520 | +11.820 | PLATFORM-BOUND |
| workflow edit_d4.emitP95 | ms | 1.480 | 18.000 | +16.520 | PLATFORM-BOUND |
| workflow edit_d4.domP50 | ms | 2.540 | 8.120 | +5.580 | PLATFORM-BOUND |
| workflow edit_d4.domP95 | ms | 8.120 | 18.820 | +10.700 | PLATFORM-BOUND |
| workflow edit_d10.emitP95 | ms | 1.160 | 16.080 | +14.920 | PLATFORM-BOUND |
| workflow edit_d10.domP50 | ms | 2.000 | 8.520 | +6.520 | PLATFORM-BOUND |
| workflow edit_d10.domP95 | ms | 7.980 | 16.820 | +8.840 | PLATFORM-BOUND |
| workflow loadCycle.emitP95 | ms | 33.460 | 58.620 | +25.160 | PLATFORM-BOUND |
| workflow loadCycle.domP95 | ms | 33.960 | 59.520 | +25.560 | PLATFORM-BOUND |
| workflow step.emitP50 | ms | 0.300 | 6.760 | +6.460 | PLATFORM-BOUND |
| workflow step.emitP95 | ms | 1.000 | 17.440 | +16.440 | PLATFORM-BOUND |
| workflow step.domP50 | ms | 2.720 | 7.280 | +4.560 | PLATFORM-BOUND |
| workflow step.domP95 | ms | 9.200 | 18.100 | +8.900 | PLATFORM-BOUND |

