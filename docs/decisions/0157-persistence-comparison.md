# ADR-0157. Compare persistent app patterns on the same Capacitor bridge

Keep migration compatible with classic NgRx. No library API, production configuration, APK, acceptance threshold or historical verdict changes. This is an independent diagnostic under benchmarks/persistence, using the frozen 17a APKs. Keep the diagnostic dependencies private to the tool.

Test whether the hybrid's dispatch-to-DOM latency is closer to a traditional persistent application than to classic NgRx in memory. Compare the absolute distances at the median and the tail per operation. Include raw community SQLite, Drizzle, TypeORM and Ionic Storage pinned to native SQLite. Run traditional persistence in the classic WebView, committing before publishing the same action to the same Angular page. Match the schema across SQL arms. The Ionic arm writes a snapshot per feature with a custom SQLite driver, without fallback. This is a key/value app strategy with a different write volume.

Run six interleaved rounds so each arm occupies every slot once. Use the same deterministic inputs, fresh state and the same visible endpoint. Include the 10k list counter with a selector endpoint. Preserve all samples, transaction errors, order, exact package hashes and readback checks. Separate elapsed plugin calls from the total interaction. The plugin interval includes marshalling, scheduling, native SQL and durability. It cannot isolate bridge overhead alone. No new memory controls. Keep diagnostics separate from parity acceptance.

## Findings

The [Android report and raw data](../benchmarks/android-persistence-18-2026-12-17/README.md) cover 13,680 compared actions. In 54 of 54 paired operation and round comparisons at p50 and 46 of 54 at p95, the hybrid was closer to direct SQLite than to classic. The [benchmark adapters](../../benchmarks/persistence/README.md) compare different storage strategies with the same UI. Ionic Storage uses a custom driver pinned to the community plugin.

Keep the classic-compatible public API and the existing performance gates. Investigate the extra query on every compatibility reset first, followed by append and replacement work. The observed call durations combine several costs. No new platform allowance follows from this diagnostic.
