# ngrx-sqlite-store

Keep writing NgRx. Your state lives in SQLite on the device, so it survives a restart and large lists stay out of memory.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/flow-dark.svg">
  <img alt="Dispatch an action, reduce it in a transaction, commit it to SQLite, then update selectors and effects." src="docs/assets/flow-light.svg">
</picture>

Built for Angular 22, NgRx 22 and Capacitor 8 apps, mainly on Android. `Store`, effects, router-store and devtools keep working as they do today.

> **Early release.** Version 0.0.1 is not on npm yet. It has been measured on an Android emulator and one phone (a Pixel 6), not on iOS.

## Quick start

You need an Angular 22 app that already uses `@ngrx/store` 22, with its changes committed.

```bash
git clone https://github.com/dave-morgan/ngrx-sqlite-store.git
cd ngrx-sqlite-store
npm run setup -- ../my-app
```

That builds the store, installs it in your app and connects it. Your existing reducers keep their `(state, action)` form. Add `--dry-run` to see the changes first.

Setup makes these changes, which you can review with `git diff`:

| Change | Why |
|---|---|
| Installs the store, Capacitor, the SQLite plugin and browser support | The store needs them to run |
| Moves some imports from `@ngrx/store` and `@ngrx/entity` | Reducers, selectors and entity adapters must work with SQLite |
| Adds `sqlite-driver.ts` and passes it to your root store | Opens the database |
| Copies `sql-wasm.wasm` to your app's assets | Runs SQLite in the browser during development |

Setup lists anything it could not update. Tests that start the real store need a [test driver](#testing). Tests that use `provideMockStore` do not change.

For Android, build your app and run `npx cap sync android`. If the app has no Android project yet, [add Capacitor](https://capacitorjs.com/docs/getting-started) first.

### Just want to try it?

```bash
npm ci
npm run harness:sqlite
```

Open <http://localhost:4302>, change something and reload. For the same app on classic NgRx, run `npm run harness:classic` and open <http://localhost:4301>.

## Using it

Components do not change:

```ts
todos = this.store.selectSignal(selectVisibleTodos);
this.store.dispatch(TodoActions.toggle({ id }));
```

### Make large lists cheap

Setup keeps your current selectors, and `selectAll` still loads the whole list. To get the memory savings shown below, ask SQLite for only the rows on screen:

```ts
const adapter = createEntityAdapter<Todo>({ query: { index: ['done'] } });
const todos = adapter.query(todosFeature.selectTodosState);

export const selectOpenCount = todos.count({ done: false });
export const selectFirstPage = todos.page({ where: { done: false }, offset: 0, limit: 50 });
```

If your adapter is declared as `adapter: EntityAdapter<Todo>`, remove that type so TypeScript can see `query` and the transaction methods below.

### Make large updates cheap

A classic reducer loads its whole feature first. For a large feature, change the handler to read and write only what it needs. Import the store's own `on` for this:

```ts
import { on } from 'ngrx-sqlite-store';

on(TodoActions.toggle, (tx, { id }) =>
  adapter.mapOne(tx, { id, map: (todo) => ({ ...todo, done: !todo.done }) }),
)
```

In a file that setup changed, `on` is an alias for `onState`, which is the classic form. You can use both in one reducer. The [memory guide](docs/guides/ram.md) has more.

## Performance

**It suits large lists and state that must survive a restart. It costs time on every change.** Classic NgRx only updates memory, so it is faster for small state.

### Large lists

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/large-lists-dark.svg">
  <img alt="Memory and tap time for 1,000, 10,000 and 50,000 items. Values are in the table below." src="docs/assets/large-lists-light.svg">
</picture>

With 50,000 items, the store used 70% less JavaScript memory than classic NgRx and updated a tapped item in about half the time. The first load of that list took about three times as long, because it also saves every item.

<details>
<summary>All the large-list numbers</summary>

Each value is the mean of five runs, SQLite / classic.

| Measure | 1,000 items | 10,000 items | 50,000 items |
|---|---:|---:|---:|
| JavaScript memory (MiB) | 5.5 / 4.6 | 5.5 / 7.1 | 5.5 / 18.5 |
| Total app memory (MiB) | 235 / 223 | 243 / 230 | 241 / 243 |
| Tap to update, typical (ms) | 14.7 / 2.7 | 15.1 / 6.3 | 13.3 / 27.6 |
| Tap to update, slowest 5% (ms) | 47.8 / 9.9 | 48.5 / 13.9 | 47.0 / 46.8 |
| First load (ms) | 448 / 467 | 591 / 558 | 1,282 / 409 |
| Reopen the app (ms) | 1,556 / 1,272 | 1,520 / 1,366 | 1,610 / 1,472 |

[Full report](docs/benchmarks/android-17a-comparison.md)

</details>

### Saving a change

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/saving-changes-dark.svg">
  <img alt="Typical time to save twelve kinds of change on a Pixel 6. Values are in the table below." src="docs/assets/saving-changes-light.svg">
</picture>

On a Pixel 6, single edits took up to about a fifth longer than hand-written SQL, and ticking an item in a 50,000-item list was four times faster. Form resets and counters took more than twice as long. Classic NgRx is faster for small state because it saves nothing.

<details>
<summary>Compare with Drizzle, TypeORM, Prisma and Ionic Storage</summary>

Typical time until the screen updates, in milliseconds. Each value is the median of ten trials. The first three rows use a 500-key object.

| Change | This store | Hand-written SQL | Drizzle | TypeORM | Prisma | Ionic Storage | Classic NgRx (not saved) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Change one key | 10.5 | 9.9 | 10.7 | 11.4 | 7.0 | 11.1 | 2.1 |
| Change ten keys | 13.4 | 10.2 | 11.7 | 11.1 | 35.5 | 10.4 | 2.1 |
| Replace an object | 13.2 | 8.7 | 9.3 | 10.6 | 20.8 | 9.6 | 1.1 |
| Edit a form field | 11.0 | 9.0 | 10.2 | 10.2 | 7.9 | 9.5 | 1.3 |
| Edit a field 4 levels deep | 10.6 | 9.6 | 9.5 | 9.9 | 8.3 | 8.7 | 1.3 |
| Edit a field 10 levels deep | 11.2 | 9.3 | 9.9 | 9.7 | 9.1 | 9.2 | 1.5 |
| Next wizard step | 9.3 | 8.7 | 9.5 | 10.0 | 7.1 | 8.5 | 1.0 |
| Reset a form | 21.6 | 9.5 | 10.3 | 10.7 | 15.7 | 8.7 | 1.8 |
| Append 100 events | 16.1 | 15.2 | 17.7 | 17.7 | 21.7 | 13.1 | 1.2 |
| Change a counter | 15.3 | 6.5 | 7.9 | 8.4 | 7.7 | 7.0 | 0.2 |
| Tick one of 1,000 items | 9.7 | 8.8 | 8.9 | 8.8 | 8.1 | 16.0 | 3.5 |
| Tick one of 50,000 items | 9.8 | 40.8 | 41.1 | 40.4 | 40.2 | 48.2 | 34.5 |

</details>

### Saving and reopening a list

With 50,000 items on the same phone:

| | This store | Hand-written SQL | Drizzle | TypeORM | Prisma | Ionic Storage |
|---|---:|---:|---:|---:|---:|---:|
| Save and show the list | 0.9 s | 1.2 s | 4.5 s | 4.3 s | 7.2 s | 2.7 s |
| Reopen the app | 0.4 s | 1.5 s | 2.7 s | 2.7 s | 3.2 s | 2.6 s |
| JavaScript memory, list open | 5.7 MiB | 16.7 MiB | 17.0 MiB | 18.6 MiB | 76.5 MiB | 16.9 MiB |

This store reopens faster because it reads only the rows on screen. The others load the whole list into NgRx. With 1,000 items, hand-written SQL saved the list faster: 0.15 s against 0.25 s.

[Full results for the phone and the emulator](docs/benchmarks/variants-2026-12-20/README.md) · [Run it yourself](benchmarks/variants/README.md)

### Tried and rejected: faster resets and bulk adds

Phase 19 (19 December 2026) tried two ways to speed up the slowest changes. **Neither is in the store**, because both slowed the first load of 50,000 items by more than the project allows. The second attempt came closest:

| Measure | Current store | Second attempt | Result |
|---|---:|---:|---|
| Reset a form | 26.70 ms | 22.95 ms | 14% faster |
| Append 100 events | 15.30 ms | 13.90 ms | 9% faster, but only in three of six rounds |
| First load of 50,000 items | n/a | +71.4 ms against the reference build | Over the 58.0 ms limit |

The phase did add seven regression tests. [Phase 19 results](docs/benchmarks/android-workflow-19-2026-12-19/README.md)

### How it scores

Saving is judged against hand-written SQL: a change may take up to 1.25× as long and at most 16 ms, and memory may be up to 5% above classic NgRx ([why](docs/decisions/0161-sql-relative-limits.md)). On that rule this store passes **24 of 37** checks on the Pixel 6 and **28 of 37** on the emulator. Form resets, some multi-key changes, saving short lists and memory with little data still miss it.

An older, stricter suite checks 119 measurements against classic NgRx. In the [last full run](docs/benchmarks/android-17a-comparison.md) (17 December 2026):

- **16** matched or beat classic NgRx.
- **70** were slower or larger, within the measured cost of saving to SQLite or loading the store's own code.
- **33** were over that limit. Most are small changes, form resets, bulk adds and memory use with little data.

These figures and the large-list chart come from an Android 15 (API 35) emulator running production web builds.

### On a Pixel 6

The `main` branch built and run on a physical Pixel 6 (Android 16, averages of five runs, 20 December 2026):

| With 50,000 items | Classic NgRx | This store |
| --- | ---: | ---: |
| Change one item, typical time to screen | 35 ms | 10 ms |
| JavaScript memory, list open | 18.5 MiB | 5.5 MiB |
| First start, including creating the data | 0.30 s | 1.13 s |
| Reopen the app | 0.41 s | 0.46 s |

With 1,000 items, classic NgRx is faster: 4 ms against 10 ms to change one item, because this store saves each change before showing it. [Full Pixel 6 results](docs/benchmarks/pixel-6-main-2026-12-20/README.md), including the 37 of 119 checks it missed. An [earlier run](docs/benchmarks/pixel-6-baseline-2026-12-20/README.md) of the same app code the same day missed 35 and agreed on 108 of the 119.

To measure your own phone, connect it with USB debugging on, unlock it, then run `npm ci` here and in `benchmarks/persistence`, `node tools/android-build-apks.mjs`, and `node tools/android-device-baseline.mjs --serial <serial>`. The last step takes about 90 minutes.

## Testing

Use the in-memory driver when a test needs the real store:

```ts
import { provideStore, SqlJsDriver } from 'ngrx-sqlite-store';

TestBed.configureTestingModule({
  providers: [provideStore(reducers, { sqlite: { driver: new SqlJsDriver() } })],
});
```

## Good to know

- **State must be plain JSON.** Dates, Maps, Sets and class instances are not supported.
- **State now persists.** To start a feature fresh on each launch, set `persist: false` for it. Router state already works this way.
- **Changing a feature's shape needs a plan.** Raise its `version`, and choose `onVersionMismatch: 'reseed'` to replace the old data.
- **Effects run after the save.** They always see the saved state.

[All options](docs/public-api-contract.md#sqlite-options)

## Set it up by hand

<details>
<summary>Steps if you would rather not use the setup command</summary>

1. In this repository, run `npm ci`, `npm run build:lib`, then `npm pack` inside `dist/ngrx-sqlite-store`.
2. In your app, install that `.tgz` file with `@capacitor/core@8`, `@capacitor-community/sqlite@8`, `@ngrx/entity@22`, `jeep-sqlite@2.8.0` and `sql.js@1`.
3. Import `provideStore`, `provideState`, `StoreModule`, `createFeature`, `createReducer` and the selector functions from `ngrx-sqlite-store`. Import `createEntityAdapter` from `ngrx-sqlite-store/entity`.
4. Import `onState as on` from `ngrx-sqlite-store` in files with classic reducers.
5. Copy the [example driver](projects/harness/src/app/store-impl/sqlite/driver.ts) and pass it to your root store: `provideStore(reducers, { sqlite: { driver: createHarnessDriver } })`.
6. Copy [sql-wasm.wasm](projects/ngrx-sqlite-store/assets/sql-wasm.wasm) to your app's `assets` folder for browser development.

</details>

## Work on the store

| Command | What it does |
|---|---|
| `npm run test:lib` | Run the library tests |
| `npm run e2e` | Run the same browser tests on classic NgRx and SQLite |
| `npm run build:lib` | Build the package |
| `npm run docs:charts` | Redraw the charts from the saved results |
| `npm run android:sqlite` | Prepare the Android test app |

[Architecture](docs/architecture.md) · [Decisions](docs/decisions/README.md) · [Open questions](docs/open-questions.md) · [Benchmarks](docs/benchmarks) · [Test app](projects/harness/README.md)

## Licence

[MIT](LICENSE)
