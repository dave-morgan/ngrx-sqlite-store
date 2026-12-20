# Ways to save app state, compared

Built from commit `9373f92`. Each figure is the median of 10 trials, and each trial starts with empty app data.

**How this store is judged** ([ADR-0161](../../decisions/0161-sql-relative-limits.md))

- Changes: at most 1.25× hand-written SQL, and at most 16 ms.
- Loading and reopening: at most 1.25× hand-written SQL.
- Memory: at most 5% over classic NgRx.

The ratio is against hand-written SQL, or classic NgRx for memory. The count in brackets is how many
trials met the limits on their own; near half means too close to call.

## Pixel 6

Android 16, WebView 159.0.8154.107. 560 of 560 cases completed. 0 of 70 turns started above the target temperature.
This store passes **24 of 37** checks.

### Changing data, ms

|  | Classic NgRx | This store | Hand-written SQL | Drizzle | TypeORM | Prisma | Ionic Storage | Ratio | Result |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| One key, 50-key object | 1.4 | 11.0 | 9.3 | 10.7 | 11.0 | 6.9 | 9.7 | 1.19× | PASS (7/10) |
| Ten keys, 50-key object | 1.3 | 12.3 | 9.2 | 10.7 | 10.8 | 32.6 | 8.1 | 1.34× | **FAIL**, over 1.25× SQL (5/10) |
| Replace 1% of keys, 50-key object | 1.3 | 11.2 | 8.3 | 9.4 | 10.0 | 7.6 | 8.7 | 1.34× | **FAIL**, over 1.25× SQL (5/10) |
| One key, 500-key object | 2.1 | 10.5 | 9.9 | 10.7 | 11.4 | 7.0 | 11.1 | 1.07× | PASS (10/10) |
| Ten keys, 500-key object | 2.1 | 13.4 | 10.2 | 11.7 | 11.1 | 35.5 | 10.4 | 1.31× | **FAIL**, over 1.25× SQL (3/10) |
| Replace 1% of keys, 500-key object | 1.1 | 13.2 | 8.7 | 9.3 | 10.6 | 20.8 | 9.6 | 1.51× | **FAIL**, over 1.25× SQL (1/10) |
| One key, 5,000-key object | 4.0 | 11.4 | 13.9 | 14.1 | 15.0 | 12.8 | 24.3 | 0.82× | PASS (10/10) |
| Ten keys, 5,000-key object | 4.0 | 13.1 | 15.9 | 15.4 | 16.4 | 39.1 | 22.8 | 0.82× | PASS (10/10) |
| Replace 1% of keys, 5,000-key object | 1.9 | 17.1 | 11.5 | 12.8 | 16.7 | 98.4 | 17.5 | 1.49× | **FAIL**, over 1.25× SQL and over 16 ms (1/10) |
| Form edit, depth 1 | 1.3 | 11.0 | 9.0 | 10.2 | 10.2 | 7.9 | 9.5 | 1.22× | PASS (6/10) |
| Form edit, depth 4 | 1.3 | 10.6 | 9.6 | 9.5 | 9.9 | 8.3 | 8.7 | 1.10× | PASS (8/10) |
| Form edit, depth 10 | 1.5 | 11.2 | 9.3 | 9.9 | 9.7 | 9.1 | 9.2 | 1.20× | PASS (6/10) |
| Wizard step | 1.0 | 9.3 | 8.7 | 9.5 | 10.0 | 7.1 | 8.5 | 1.08× | PASS (8/10) |
| Reset form | 1.8 | 21.6 | 9.5 | 10.3 | 10.7 | 15.7 | 8.7 | 2.28× | **FAIL**, over 1.25× SQL and over 16 ms (0/10) |
| Append 100 events | 1.2 | 16.1 | 15.2 | 17.7 | 17.7 | 21.7 | 13.1 | 1.06× | **FAIL**, over 16 ms (3/10) |
| Counter, with 10,000 items stored | 0.2 | 15.3 | 6.5 | 7.9 | 8.4 | 7.7 | 7.0 | 2.35× | **FAIL**, over 1.25× SQL (0/10) |
| Toggle one item, 1,000 items | 3.5 | 9.7 | 8.8 | 8.9 | 8.8 | 8.1 | 16.0 | 1.10× | PASS (7/10) |
| Toggle one item, 10,000 items | 11.5 | 9.6 | 15.0 | 13.8 | 15.4 | 13.6 | 21.8 | 0.64× | PASS (10/10) |
| Toggle one item, 50,000 items | 34.5 | 9.8 | 40.8 | 41.1 | 40.4 | 40.2 | 48.2 | 0.24× | PASS (10/10) |

### Loading and reopening a list, ms

|  | Classic NgRx | This store | Hand-written SQL | Drizzle | TypeORM | Prisma | Ionic Storage | Ratio | Result |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Save and show the list, 1,000 items | 29 | 251 | 148 | 225 | 158 | 374 | 121 | 1.69× | **FAIL**, over 1.25× SQL (2/10) |
| Reopen the app, 1,000 items | 346 | 376 | 452 | 482 | 515 | 851 | 435 | 0.83× | PASS (10/10) |
| Save and show the list, 10,000 items | 38 | 289 | 289 | 1045 | 947 | 1829 | 512 | 1.00× | PASS (8/10) |
| Reopen the app, 10,000 items | 352 | 406 | 793 | 952 | 968 | 1248 | 852 | 0.51× | PASS (10/10) |
| Save and show the list, 50,000 items | 52 | 851 | 1241 | 4538 | 4259 | 7190 | 2739 | 0.69× | PASS (10/10) |
| Reopen the app, 50,000 items | 415 | 421 | 1521 | 2685 | 2696 | 3237 | 2572 | 0.28× | PASS (10/10) |

### Memory, MiB

|  | Classic NgRx | This store | Hand-written SQL | Drizzle | TypeORM | Prisma | Ionic Storage | Ratio | Result |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| JavaScript memory, 1,000 items | 4.7 | 5.6 | 4.7 | 5.0 | 6.4 | 11.0 | 4.7 | 1.21× | **FAIL**, over classic + 5% (0/10) |
| JavaScript memory, reopened, 1,000 items | 4.6 | 5.0 | 4.5 | 4.8 | 6.1 | 9.7 | 4.5 | 1.09× | **FAIL**, over classic + 5% (0/10) |
| App memory, 1,000 items | 284 | 298 | 283 | 285 | 284 | 328 | 282 | 1.05× | **FAIL**, over classic + 5% (4/10) |
| App memory, reopened, 1,000 items | 277 | 282 | 279 | 281 | 281 | 302 | 280 | 1.02× | PASS (10/10) |
| JavaScript memory, 10,000 items | 7.1 | 5.7 | 6.7 | 7.1 | 8.7 | 23.0 | 6.9 | 0.80× | PASS (10/10) |
| JavaScript memory, reopened, 10,000 items | 7.0 | 5.0 | 5.9 | 6.3 | 7.7 | 11.2 | 6.1 | 0.72× | PASS (10/10) |
| App memory, 10,000 items | 289 | 308 | 290 | 310 | 314 | 434 | 292 | 1.07× | **FAIL**, over classic + 5% (0/10) |
| App memory, reopened, 10,000 items | 282 | 282 | 291 | 290 | 293 | 318 | 288 | 1.00× | PASS (10/10) |
| JavaScript memory, 50,000 items | 18.5 | 5.7 | 16.7 | 17.0 | 18.6 | 76.5 | 16.9 | 0.31× | PASS (10/10) |
| JavaScript memory, reopened, 50,000 items | 18.4 | 5.0 | 13.2 | 13.8 | 15.2 | 18.8 | 13.5 | 0.27× | PASS (10/10) |
| App memory, 50,000 items | 302 | 310 | 312 | 318 | 345 | 809 | 345 | 1.03× | PASS (10/10) |
| App memory, reopened, 50,000 items | 296 | 282 | 324 | 349 | 357 | 370 | 307 | 0.95× | PASS (10/10) |

## Android emulator

Android 15, WebView 154.0.8037.106. 560 of 560 cases completed.
This store passes **28 of 37** checks.

### Changing data, ms

|  | Classic NgRx | This store | Hand-written SQL | Drizzle | TypeORM | Prisma | Ionic Storage | Ratio | Result |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| One key, 50-key object | 3.9 | 8.3 | 8.0 | 7.7 | 8.5 | 7.7 | 8.3 | 1.03× | PASS (8/10) |
| Ten keys, 50-key object | 3.2 | 9.6 | 6.9 | 7.5 | 8.1 | 40.2 | 7.2 | 1.39× | **FAIL**, over 1.25× SQL (4/10) |
| Replace 1% of keys, 50-key object | 4.8 | 7.8 | 7.3 | 7.3 | 7.5 | 6.4 | 7.6 | 1.07× | PASS (10/10) |
| One key, 500-key object | 3.4 | 8.7 | 8.7 | 8.7 | 8.0 | 7.4 | 9.5 | 1.00× | PASS (7/10) |
| Ten keys, 500-key object | 5.0 | 9.1 | 8.1 | 8.5 | 7.7 | 39.3 | 8.3 | 1.13× | PASS (5/10) |
| Replace 1% of keys, 500-key object | 2.7 | 8.1 | 7.8 | 7.6 | 7.7 | 27.7 | 8.2 | 1.05× | PASS (9/10) |
| One key, 5,000-key object | 2.9 | 9.6 | 11.1 | 11.1 | 11.5 | 11.5 | 19.8 | 0.86× | PASS (9/10) |
| Ten keys, 5,000-key object | 2.7 | 10.0 | 10.5 | 11.1 | 11.9 | 42.0 | 19.2 | 0.96× | PASS (9/10) |
| Replace 1% of keys, 5,000-key object | 1.4 | 12.8 | 10.0 | 10.6 | 11.0 | 135.9 | 18.4 | 1.28× | **FAIL**, over 1.25× SQL (4/10) |
| Form edit, depth 1 | 4.4 | 7.8 | 7.8 | 8.6 | 7.9 | 8.1 | 7.8 | 0.99× | PASS (9/10) |
| Form edit, depth 4 | 4.8 | 8.4 | 7.9 | 7.1 | 7.6 | 7.3 | 7.5 | 1.05× | PASS (8/10) |
| Form edit, depth 10 | 3.8 | 7.9 | 7.9 | 7.8 | 7.5 | 7.4 | 7.2 | 1.00× | PASS (10/10) |
| Wizard step | 4.5 | 8.3 | 7.3 | 7.2 | 7.9 | 6.4 | 8.5 | 1.13× | PASS (8/10) |
| Reset form | 1.9 | 23.7 | 8.5 | 8.8 | 9.6 | 25.2 | 8.5 | 2.77× | **FAIL**, over 1.25× SQL and over 16 ms (0/10) |
| Append 100 events | 4.4 | 13.8 | 10.3 | 11.5 | 11.3 | 22.7 | 11.8 | 1.34× | **FAIL**, over 1.25× SQL (4/10) |
| Counter, with 10,000 items stored | 0.1 | 3.5 | 3.2 | 3.3 | 3.3 | 2.7 | 3.1 | 1.08× | PASS (10/10) |
| Toggle one item, 1,000 items | 4.4 | 11.4 | 9.9 | 10.3 | 9.9 | 9.7 | 16.0 | 1.15× | PASS (6/10) |
| Toggle one item, 10,000 items | 6.6 | 11.9 | 12.2 | 12.6 | 12.0 | 12.0 | 18.2 | 0.98× | PASS (9/10) |
| Toggle one item, 50,000 items | 29.9 | 10.3 | 33.3 | 33.0 | 33.4 | 33.8 | 40.6 | 0.31× | PASS (10/10) |

### Loading and reopening a list, ms

|  | Classic NgRx | This store | Hand-written SQL | Drizzle | TypeORM | Prisma | Ionic Storage | Ratio | Result |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Save and show the list, 1,000 items | 29 | 104 | 48 | 119 | 98 | 406 | 45 | 2.19× | **FAIL**, over 1.25× SQL (0/10) |
| Reopen the app, 1,000 items | 1349 | 1423 | 1439 | 1509 | 1462 | 1797 | 1495 | 0.99× | PASS (9/10) |
| Save and show the list, 10,000 items | 40 | 229 | 210 | 597 | 550 | 1524 | 207 | 1.09× | PASS (9/10) |
| Reopen the app, 10,000 items | 1330 | 1449 | 1811 | 1979 | 1971 | 2451 | 1831 | 0.80× | PASS (10/10) |
| Save and show the list, 50,000 items | 41 | 867 | 1012 | 2533 | 2335 | 6281 | 982 | 0.86× | PASS (10/10) |
| Reopen the app, 50,000 items | 1428 | 1635 | 3173 | 4771 | 5137 | 5071 | 3458 | 0.52× | PASS (10/10) |

### Memory, MiB

|  | Classic NgRx | This store | Hand-written SQL | Drizzle | TypeORM | Prisma | Ionic Storage | Ratio | Result |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| JavaScript memory, 1,000 items | 4.7 | 5.6 | 4.7 | 5.0 | 6.4 | 11.0 | 4.8 | 1.20× | **FAIL**, over classic + 5% (0/10) |
| JavaScript memory, reopened, 1,000 items | 4.6 | 5.0 | 4.5 | 4.8 | 6.2 | 9.7 | 4.6 | 1.09× | **FAIL**, over classic + 5% (0/10) |
| App memory, 1,000 items | 227 | 239 | 231 | 236 | 235 | 265 | 230 | 1.05× | **FAIL**, over classic + 5% (1/10) |
| App memory, reopened, 1,000 items | 226 | 224 | 224 | 225 | 227 | 247 | 224 | 0.99× | PASS (10/10) |
| JavaScript memory, 10,000 items | 7.1 | 5.7 | 6.6 | 7.1 | 8.7 | 23.0 | 6.9 | 0.80× | PASS (10/10) |
| JavaScript memory, reopened, 10,000 items | 7.0 | 5.0 | 6.0 | 6.3 | 7.7 | 11.2 | 6.1 | 0.72× | PASS (10/10) |
| App memory, 10,000 items | 232 | 247 | 248 | 255 | 260 | 356 | 242 | 1.06× | **FAIL**, over classic + 5% (0/10) |
| App memory, reopened, 10,000 items | 227 | 225 | 241 | 241 | 245 | 260 | 235 | 0.99× | PASS (10/10) |
| JavaScript memory, 50,000 items | 18.5 | 5.7 | 16.6 | 17.0 | 18.6 | 76.5 | 17.0 | 0.31× | PASS (10/10) |
| JavaScript memory, reopened, 50,000 items | 18.5 | 5.0 | 13.2 | 13.8 | 15.2 | 18.8 | 13.5 | 0.27× | PASS (10/10) |
| App memory, 50,000 items | 245 | 243 | 257 | 249 | 263 | 672 | 279 | 0.99× | PASS (10/10) |
| App memory, reopened, 50,000 items | 240 | 225 | 243 | 291 | 249 | 310 | 240 | 0.94× | PASS (10/10) |

## What is compared

- **Classic NgRx** saves nothing. After a restart it generates its list again, so its reopening time is not comparable.
- **This store** saves the whole state, including users, notes and settings. On reopening it reads only the
  counts and the rows on screen, which is why it opens long lists faster.
- **Hand-written SQL, Drizzle, TypeORM, Prisma and Ionic Storage** save the changed data, then update classic NgRx.
  They save only the feature being tested, and read the whole list back into NgRx on reopening.
- **Prisma** has no Capacitor driver, so this uses a small adapter written for the test. It has no
  multi-row upsert, so several changed fields become a transaction of upserts.
- **Ionic Storage** is a key/value store: each change rewrites a whole feature, or a 500-item page of the list.
- Reopening is the app's startup plus, for the SQL variants, opening the database and reading the list.
  Loading each library's code is not counted, but its memory is.
