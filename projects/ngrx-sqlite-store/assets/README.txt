sql-wasm.wasm is sql.js 1.12.0, the build that jeep-sqlite 2.8.0 embeds glue for.
`ngrx-sqlite-store init` copies it into the app for browser development. Native builds do not use it.
Keep it in step with the pinned jeep-sqlite version in bin/cli.mjs.
