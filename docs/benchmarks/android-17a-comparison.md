# Android 17a compared with in-memory NgRx

Five paired trials per check. [List results](android-parity-17L1-2026-12-17.json) and [shape results](android-shapes-session-17a-2026-12-17.json) cover 119 checks. Differences are SQLite minus classic, calculated before rounding. A positive difference means more time, memory or outstanding actions. These differences do not subtract any allowances.

33 raw failures, including 0 newly failing checks. 0 previously failing checks cleared. Historical exceptions do not change the raw verdicts.

## Raw failures

| Check | Unit | Classic | SQLite | Difference | Verdict |
|---|---|---:|---:|---:|---|
| list 10000 pssTotalMb | MiB | 229.709 | 243.119 | +13.410 | FAIL |
| list 10000 emitP95 | ms | 0.400 | 5.160 | +4.760 | FAIL |
| flat 50.setKeys.emitP95 | ms | 1.120 | 23.920 | +22.800 | FAIL |
| flat 50.burst.maxBacklog | actions | 0.000 | 2.200 | +2.200 | FAIL |
| flat 50.heapMb | MiB | 3.723 | 5.076 | +1.353 | FAIL |
| flat 50.pssTotalMb | MiB | 220.834 | 231.747 | +10.912 | FAIL |
| flat 500.setKey.emitP50 | ms | 0.420 | 8.440 | +8.020 | FAIL |
| flat 500.setKeys.emitP50 | ms | 0.440 | 7.740 | +7.300 | FAIL |
| flat 500.burst.maxBacklog | actions | 0.000 | 2.200 | +2.200 | FAIL |
| flat 500.heapMb | MiB | 4.102 | 5.567 | +1.465 | FAIL |
| flat 500.pssTotalMb | MiB | 223.100 | 232.629 | +9.529 | FAIL |
| flat 5000.setKey.emitP50 | ms | 1.620 | 9.920 | +8.300 | FAIL |
| flat 5000.setKey.emitP95 | ms | 2.940 | 21.940 | +19.000 | FAIL |
| flat 5000.setKey.domP50 | ms | 3.220 | 10.840 | +7.620 | FAIL |
| flat 5000.setKeys.emitP50 | ms | 1.500 | 10.160 | +8.660 | FAIL |
| flat 5000.setKeys.domP50 | ms | 2.860 | 10.720 | +7.860 | FAIL |
| flat 5000.replace.emitP50 | ms | 0.380 | 12.980 | +12.600 | FAIL |
| flat 5000.replace.emitP95 | ms | 3.020 | 24.720 | +21.700 | FAIL |
| flat 5000.replace.domP50 | ms | 1.560 | 13.580 | +12.020 | FAIL |
| flat 5000.burst.lagP50 | ms | 1.300 | 7.640 | +6.340 | FAIL |
| flat 5000.burst.maxBacklog | actions | 0.000 | 2.000 | +2.000 | FAIL |
| flat 5000.heapMb | MiB | 8.097 | 9.951 | +1.854 | FAIL |
| flat 5000.pssTotalMb | MiB | 229.672 | 243.047 | +13.375 | FAIL |
| workflow edit_d1.emitP50 | ms | 0.420 | 7.680 | +7.260 | FAIL |
| workflow reset.emitP50 | ms | 0.220 | 25.340 | +25.120 | FAIL |
| workflow reset.emitP95 | ms | 1.000 | 43.180 | +42.180 | FAIL |
| workflow reset.domP50 | ms | 0.220 | 25.360 | +25.140 | FAIL |
| workflow reset.domP95 | ms | 1.740 | 43.220 | +41.480 | FAIL |
| workflow append100.emitP50 | ms | 0.320 | 13.760 | +13.440 | FAIL |
| workflow append100.domP50 | ms | 0.860 | 14.180 | +13.320 | FAIL |
| workflow heapMb | MiB | 3.854 | 5.508 | +1.654 | FAIL |
| workflow pssTotalMb | MiB | 221.148 | 235.594 | +14.446 | FAIL |
| workflow relaunchHeapMb | MiB | 3.333 | 4.405 | +1.072 | FAIL |

## Checks within the measured bounds

| Check | Unit | Classic | SQLite | Difference | Verdict |
|---|---|---:|---:|---:|---|
| list 1000 relaunchReadyMs | ms | 1271.900 | 1555.780 | +283.880 | PLATFORM-BOUND |
| list 1000 heapTodosMb | MiB | 4.641 | 5.494 | +0.853 | CODE-BOUND |
| list 1000 heapNotesMb | MiB | 5.193 | 6.217 | +1.024 | CODE-BOUND |
| list 1000 heapRelaunchMb | MiB | 4.591 | 5.033 | +0.442 | CODE-BOUND |
| list 1000 pssTotalMb | MiB | 222.861 | 235.106 | +12.245 | PLATFORM-BOUND |
| list 1000 toggleP50 | ms | 2.700 | 14.740 | +12.040 | PLATFORM-BOUND |
| list 1000 toggleP95 | ms | 9.860 | 47.760 | +37.900 | PLATFORM-BOUND |
| list 1000 emitP50 | ms | 0.060 | 3.260 | +3.200 | PLATFORM-BOUND |
| list 1000 emitP95 | ms | 0.320 | 4.940 | +4.620 | PLATFORM-BOUND |
| list 10000 relaunchReadyMs | ms | 1365.840 | 1520.100 | +154.260 | PLATFORM-BOUND |
| list 10000 toggleP50 | ms | 6.300 | 15.140 | +8.840 | PLATFORM-BOUND |
| list 10000 toggleP95 | ms | 13.940 | 48.480 | +34.540 | PLATFORM-BOUND |
| list 10000 emitP50 | ms | 0.100 | 3.300 | +3.200 | PLATFORM-BOUND |
| list 50000 firstReadyMs | ms | 408.640 | 1282.220 | +873.580 | PLATFORM-BOUND |
| list 50000 emitP50 | ms | 0.080 | 3.780 | +3.700 | PLATFORM-BOUND |
| list 50000 emitP95 | ms | 0.320 | 6.120 | +5.800 | PLATFORM-BOUND |
| flat 50.setKey.emitP50 | ms | 0.440 | 8.240 | +7.800 | PLATFORM-BOUND |
| flat 50.setKey.emitP95 | ms | 1.020 | 19.720 | +18.700 | PLATFORM-BOUND |
| flat 50.setKey.domP50 | ms | 2.380 | 8.920 | +6.540 | PLATFORM-BOUND |
| flat 50.setKey.domP95 | ms | 8.940 | 20.420 | +11.480 | PLATFORM-BOUND |
| flat 50.setKeys.emitP50 | ms | 0.400 | 7.440 | +7.040 | PLATFORM-BOUND |
| flat 50.setKeys.domP50 | ms | 1.300 | 7.980 | +6.680 | PLATFORM-BOUND |
| flat 50.setKeys.domP95 | ms | 8.460 | 24.500 | +16.040 | PLATFORM-BOUND |
| flat 50.replace.emitP50 | ms | 0.340 | 7.600 | +7.260 | PLATFORM-BOUND |
| flat 50.replace.emitP95 | ms | 1.260 | 16.540 | +15.280 | PLATFORM-BOUND |
| flat 50.replace.domP50 | ms | 2.080 | 8.300 | +6.220 | PLATFORM-BOUND |
| flat 50.replace.domP95 | ms | 9.140 | 18.100 | +8.960 | PLATFORM-BOUND |
| flat 50.burst.lagP50 | ms | 0.300 | 6.100 | +5.800 | PLATFORM-BOUND |
| flat 50.burst.lagP95 | ms | 0.660 | 17.220 | +16.560 | PLATFORM-BOUND |
| flat 50.burst.endLag | ms | 0.280 | 8.440 | +8.160 | PLATFORM-BOUND |
| flat 500.setKey.emitP95 | ms | 1.360 | 22.560 | +21.200 | PLATFORM-BOUND |
| flat 500.setKey.domP50 | ms | 4.380 | 9.000 | +4.620 | PLATFORM-BOUND |
| flat 500.setKey.domP95 | ms | 7.680 | 23.300 | +15.620 | PLATFORM-BOUND |
| flat 500.setKeys.emitP95 | ms | 1.500 | 19.800 | +18.300 | PLATFORM-BOUND |
| flat 500.setKeys.domP50 | ms | 4.380 | 8.200 | +3.820 | PLATFORM-BOUND |
| flat 500.setKeys.domP95 | ms | 8.260 | 20.220 | +11.960 | PLATFORM-BOUND |
| flat 500.replace.emitP50 | ms | 0.380 | 7.980 | +7.600 | PLATFORM-BOUND |
| flat 500.replace.emitP95 | ms | 3.500 | 20.500 | +17.000 | PLATFORM-BOUND |
| flat 500.replace.domP50 | ms | 1.300 | 8.440 | +7.140 | PLATFORM-BOUND |
| flat 500.replace.domP95 | ms | 8.600 | 20.900 | +12.300 | PLATFORM-BOUND |
| flat 500.burst.lagP50 | ms | 0.400 | 6.860 | +6.460 | PLATFORM-BOUND |
| flat 500.burst.lagP95 | ms | 0.760 | 15.620 | +14.860 | PLATFORM-BOUND |
| flat 500.burst.endLag | ms | 0.380 | 10.240 | +9.860 | PLATFORM-BOUND |
| flat 5000.setKey.domP95 | ms | 8.680 | 24.040 | +15.360 | PLATFORM-BOUND |
| flat 5000.setKeys.emitP95 | ms | 3.380 | 19.500 | +16.120 | PLATFORM-BOUND |
| flat 5000.setKeys.domP95 | ms | 10.740 | 21.400 | +10.660 | PLATFORM-BOUND |
| flat 5000.replace.domP95 | ms | 7.800 | 25.220 | +17.420 | PLATFORM-BOUND |
| flat 5000.burst.lagP95 | ms | 2.120 | 13.580 | +11.460 | PLATFORM-BOUND |
| flat 5000.burst.endLag | ms | 1.280 | 9.560 | +8.280 | PLATFORM-BOUND |
| workflow edit_d1.emitP95 | ms | 1.300 | 16.620 | +15.320 | PLATFORM-BOUND |
| workflow edit_d1.domP50 | ms | 3.540 | 8.240 | +4.700 | PLATFORM-BOUND |
| workflow edit_d1.domP95 | ms | 10.080 | 17.420 | +7.340 | PLATFORM-BOUND |
| workflow edit_d4.emitP50 | ms | 0.400 | 7.640 | +7.240 | PLATFORM-BOUND |
| workflow edit_d4.emitP95 | ms | 1.220 | 15.740 | +14.520 | PLATFORM-BOUND |
| workflow edit_d4.domP50 | ms | 1.580 | 8.280 | +6.700 | PLATFORM-BOUND |
| workflow edit_d4.domP95 | ms | 9.400 | 16.340 | +6.940 | PLATFORM-BOUND |
| workflow edit_d10.emitP50 | ms | 0.440 | 7.640 | +7.200 | PLATFORM-BOUND |
| workflow edit_d10.emitP95 | ms | 1.500 | 17.460 | +15.960 | PLATFORM-BOUND |
| workflow edit_d10.domP50 | ms | 1.560 | 8.640 | +7.080 | PLATFORM-BOUND |
| workflow edit_d10.domP95 | ms | 8.200 | 17.820 | +9.620 | PLATFORM-BOUND |
| workflow loadCycle.emitP50 | ms | 0.440 | 15.700 | +15.260 | PLATFORM-BOUND |
| workflow loadCycle.emitP95 | ms | 34.120 | 51.840 | +17.720 | PLATFORM-BOUND |
| workflow loadCycle.domP50 | ms | 1.900 | 15.840 | +13.940 | PLATFORM-BOUND |
| workflow loadCycle.domP95 | ms | 34.520 | 52.260 | +17.740 | PLATFORM-BOUND |
| workflow step.emitP50 | ms | 0.320 | 7.140 | +6.820 | PLATFORM-BOUND |
| workflow step.emitP95 | ms | 1.040 | 16.940 | +15.900 | PLATFORM-BOUND |
| workflow step.domP50 | ms | 1.300 | 7.520 | +6.220 | PLATFORM-BOUND |
| workflow step.domP95 | ms | 7.320 | 17.380 | +10.060 | PLATFORM-BOUND |
| workflow append100.emitP95 | ms | 3.340 | 48.940 | +45.600 | PLATFORM-BOUND |
| workflow append100.domP95 | ms | 5.560 | 49.380 | +43.820 | PLATFORM-BOUND |

