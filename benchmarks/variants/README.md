# Compare every way to save state

Runs classic NgRx, this store, hand-written SQL, Drizzle, TypeORM, Prisma and Ionic Storage through the same changes, list loading, reopening and memory checks. One command measures a phone and the emulator, then writes the report.

## Set up once

```bash
npm ci
npm ci --prefix benchmarks/variants
npm run generate --prefix benchmarks/variants
node tools/android-build-apks.mjs
```

The emulator is the project's isolated `Ngrx_SQLite_Benchmark_API35` device, described by `.tmp/benchmark-device.json`.

## Run

Connect the phone with USB debugging on and unlock it.

```bash
node benchmarks/variants/run.mjs --phone SERIAL --emulator
```

| Option | What it does |
| --- | --- |
| `--phone SERIAL`, `--emulator` | Choose one device or both. The phone goes first |
| `--trials N` | Number of trials. The default is 10 |
| `--output DIR` | Where results go. The default is `docs/benchmarks/variants-<date>` |
| `--resume` | Continue an interrupted run. Finished cases are kept |
| `--keep-apps` | Leave the test apps installed for the next run |
| `--smoke` | One quick trial to check the setup. Not results |

The last line is `VARIANTS_COMPLETE`, or `VARIANTS_INCOMPLETE` if a device stopped early. Failed cases are listed in the report and never repeated.

Android may ask about installing the test apps. The run waits 30 minutes for an answer on the phone. After that it moves on to the emulator, and `--resume` finishes the phone later.

Pass and fail limits are in [ADR-0161](../../docs/decisions/0161-sql-relative-limits.md). `node --test benchmarks/variants/*.test.mjs` tests the scripts.
