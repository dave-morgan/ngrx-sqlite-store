# ADR-0160. Baseline on a physical phone

Status on 20 December 2026. Accepted.

## Context

Every earlier result came from a dedicated emulator that is cold-booted between trials. A phone may have a PIN, heats up, and runs other apps' WebViews at the same time.

## Decision

`tools/android-device-baseline.mjs` runs every benchmark and control once, in order. `BENCH_DEVICE_CONFIG` points the existing tools at a phone manifest; without it they still refuse any device except the isolated emulator.

- Do not reboot. Before each trial wait until thermal status is 0 and the skin sensor is at or below 37 °C, and log the readings. Control stages do not wait.
- Count only WebView renderers that Android attributes to the test app. Emulator counting is unchanged.
- Record a failed stage and skip what depends on it. Never retry or overwrite.
- Leave the phone's serial number out of saved results. Restore its stay-awake setting and remove the test apps.

## Outcome

The Pixel 6 run completed all 15 stages: [results](../benchmarks/pixel-6-baseline-2026-12-20/README.md). Lists: 12 PASS, 14 PLATFORM-BOUND, 3 CODE-BOUND, 4 FAIL. Flat objects and workflow: 55 PLATFORM-BOUND, 31 FAIL. The emulator limits accepted in earlier ADRs were not extended to the phone. The phone also has a newer Android and WebView, so differences are not due to hardware alone.

## Repeat run from `main`

`tools/android-build-apks.mjs` now builds both apps from the current commit, and the phone script uses that build by default. Built from `9373f92`, every executable file matched the first run's apps; only line endings in two text files differed.

- The first attempt stopped in its first stage because the phone was on its lock screen, where Android pauses WebViews: [partial data](../benchmarks/pixel-6-main-2026-12-20-locked/README.md). The script now dismisses a swipe screen and stops if the phone is still locked.
- The [second attempt](../benchmarks/pixel-6-main-2026-12-20/README.md) completed all 15 stages. Lists: 11 PASS, 14 PLATFORM-BOUND, 3 CODE-BOUND, 5 FAIL. Flat objects and workflow: 54 PLATFORM-BOUND, 32 FAIL.
- The two complete runs agree on 108 of 119 verdicts. The other 11 moved in both directions with the same app code, so treat a single changed verdict as run-to-run variation.
- `.gitattributes` keeps the phone data's exact bytes, because the report checks it by hash.
