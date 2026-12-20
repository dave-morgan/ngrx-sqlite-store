# Android persistence comparison

This standalone diagnostic compares six application patterns using the same Angular UI. See [the measured results and raw data](../../docs/benchmarks/android-persistence-18-2026-12-17/README.md) and [ADR-0157](../../docs/decisions/0157-persistence-comparison.md). The private packages here do not enter the library, its public API, or either APK.

## Reproduce the analysis offline

Use the repository's Node environment (measured on Node 26.5.1). From the repository root, use `npm ci` to provision a fresh workspace, then run

```sh
npm ci --prefix benchmarks/persistence --ignore-scripts
node --no-experimental-webstorage --test benchmarks/persistence/*.test.mjs
```

The archive test checks the recorded SHA-256 links, exit status, operation counts, observed calls and readback markers, then recomputes the full report from the included action log. It needs no emulator. The adapter tests use sql.js, including a write failure and a database reopen. The Android measurements use the native plugin.

## Collect a new diagnostic

Only use a dedicated, idle benchmark device. **This clears the data of the classic and SQLite harness packages on the target emulator before each case.** Do not run tests, builds, profiling, or another measurement concurrently.

The Windows runner requires ANDROID_HOME, a working ADB server, a free local port 19387 and the isolated API 35 AVD Ngrx_SQLite_Benchmark_API35 on emulator-5556 with WebView 154.0.8037.106. It expects the local `.tmp/benchmark-device.json` isolation record and frozen `.tmp/phase17/apks/{classic,sqlite}.apk` files already installed, matching `.tmp/phase17/accept-provenance.json` field `apkHashes`. The archived [start record](../../docs/benchmarks/android-persistence-18-2026-12-17/start.json) lists the device configuration and exact APK hashes for this comparison. Those local binaries and generated probe are retained separately. The runner verifies both installed hashes and the boot ID, with no install or reboot.

Choose unused session names. Run each command separately from the repository root, inspect the exit and log, and stop on any error. The smoke run exercises two samples of every operation. The measure run performs six rounds. The report command requires the complete local session including the generated probe and refuses to overwrite a report.

```sh
node benchmarks/persistence/android.mjs smoke p18-example-smoke
node benchmarks/persistence/android.mjs measure p18-example-measure
node benchmarks/persistence/report.mjs .tmp/p18-example-measure
```

Each session retains the probe, project source inputs, hashes and incremental JSONL under `.tmp/<session>`. Capture stdout, stderr and the process exit separately. Preserve partial output on failure. The only special-cased asset error is the harness favicon 404, retained in the JSONL. Never select the fastest run.

## What each adapter does

* **Classic** dispatches directly to in-memory NgRx. **Hybrid** dispatches to the existing SQLite store, retaining its schema, reducer, selector and post-commit semantics.
* **Direct** uses [community SQLite](https://github.com/capacitor-community/sqlite) 8.1.1 with bound parameters. **Drizzle** 0.45.4 uses [sqlite-proxy](https://orm.drizzle.team/docs/connect-drizzle-proxy) with a local callback to the same connection. **TypeORM** 1.1.4 uses its [Capacitor driver](https://typeorm.io/docs/drivers/sqlite/) with an EntitySchema, repository upsert and an already-open connection. All three write a single multi-row statement in SQLite autocommit mode. The entries table stores one JSON value per flat key or workflow field at the top level, with separate ordered event rows. These are application-specific schemas.
* **Ionic Storage** 4.0 uses [custom driver registration](https://github.com/ionic-team/ionic-storage#sqlite-installation) to pin get/set to that same SQLite plugin and fail on fallback. It serializes the touched feature as one JSON value. This measures a snapshot strategy. Ionic's browser defaults, Cordova driver and enterprise products are outside the test.
* The four repository adapters prepare and persist the next feature state before dispatching the same action into classic NgRx. Their cost includes preparing the update and executing the classic reducer. They only persist the feature being tested. The hybrid maintains the full persistent store. Setup, seeding and verification happen outside the timed interval.
