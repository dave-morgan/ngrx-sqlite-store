# ADR-0159. Setup command for existing NgRx apps

Status on 20 December 2026. Accepted.

## Context

Adopting the store took several manual steps, and Q15 left open how an app should switch its imports. The library needs the real `@ngrx/store` for its tokens (ADR-0010), so a global path alias risks redirecting the library's own imports.

## Decision

The package ships an `init` command with no dependencies of its own. It uses the app's TypeScript to edit imports.

- Move only the functions that carry SQLite behaviour. `Store`, actions, types and `@ngrx/store/testing` stay on NgRx, so injection and `provideMockStore` tests do not change.
- Import `onState as on`, so classic `(state, action)` handlers work as they are. Teams can move hot handlers to transaction reducers later.
- Leave the `EntityAdapter` type on `@ngrx/entity`. The store's wider adapter cannot be assigned to its own `EntityAdapter<T>` default when the ID type is a string, and that annotation is common.
- Plan every edit before installing. Require a clean Git tree unless `--force` is given. Report namespace imports, re-exports and non-literal store configs instead of guessing.
- Ship the WASM file that matches `jeep-sqlite` 2.8.0 and install that version.

Until the package is on npm, `npm run setup -- <app>` builds and packs this checkout into the app's `vendor` folder, then runs the same command.

## Consequences

A packed build was installed in a new Angular 22.3 app with a feature, an entity adapter, an effect and a mock-store test. It built, its test passed, and its state survived a browser reload. The command has not been tested with NgModule apps, pnpm, yarn or an Android build of a converted app. `StoreModule.forRoot` edits have unit tests only.

Classic handlers and `selectAll` still load whole features, so setup alone does not give the large-list memory savings.
