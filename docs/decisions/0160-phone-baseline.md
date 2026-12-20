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
