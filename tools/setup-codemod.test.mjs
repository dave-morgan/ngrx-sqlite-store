import assert from 'node:assert/strict';
import test from 'node:test';
import ts from 'typescript';
import { transform } from '../projects/ngrx-sqlite-store/bin/codemod.mjs';

const run = (text) => transform(ts, 'src/app/app.ts', text, './sqlite-driver');

test('moves only the APIs that need SQLite and keeps classic handlers', () => {
  const result = run(`import { createReducer, on, props, type Action } from '@ngrx/store';\nconst r = createReducer(0, on(a, (s) => s + 1));\n`);
  assert.equal(
    result.text,
    `import { props, type Action } from '@ngrx/store';\nimport { createReducer, onState as on } from 'ngrx-sqlite-store';\nconst r = createReducer(0, on(a, (s) => s + 1));\n`,
  );
});

test('leaves Store injection, effects and mock-store tests alone', () => {
  const text = `import { Store } from '@ngrx/store';\nimport { provideMockStore } from '@ngrx/store/testing';\n`;
  assert.equal(run(text).changed, false);
});

test('preserves aliases, type imports, double quotes and CRLF', () => {
  const result = run(`import { on as when } from "@ngrx/store";\r\nimport { createEntityAdapter, type EntityAdapter } from "@ngrx/entity";\r\n`);
  assert.equal(
    result.text,
    `import { onState as when } from "ngrx-sqlite-store";\r\nimport { type EntityAdapter } from "@ngrx/entity";\r\nimport { createEntityAdapter } from "ngrx-sqlite-store/entity";\r\n`,
  );
});

for (const [name, before, after] of [
  ['no arguments', 'provideStore()', 'provideStore({}, { sqlite: { driver: createSqliteDriver } })'],
  ['reducers', 'provideStore({ a })', 'provideStore({ a }, { sqlite: { driver: createSqliteDriver } })'],
  ['trailing comma', 'provideStore({ a },)', 'provideStore({ a }, { sqlite: { driver: createSqliteDriver } },)'],
  ['empty config', 'provideStore(r, {})', 'provideStore(r, { sqlite: { driver: createSqliteDriver } })'],
  ['config', 'provideStore(r, { metaReducers })', 'provideStore(r, { sqlite: { driver: createSqliteDriver }, metaReducers })'],
  ['module', 'StoreModule.forRoot(r)', 'StoreModule.forRoot(r, { sqlite: { driver: createSqliteDriver } })'],
]) {
  test(`connects the driver: ${name}`, () => {
    const api = before.split(/[.(]/)[0];
    const result = run(`import { ${api} } from '@ngrx/store';\nconst p = ${before};\n`);
    assert.equal(
      result.text,
      `import { ${api} } from 'ngrx-sqlite-store';\nimport { createSqliteDriver } from './sqlite-driver';\nconst p = ${after};\n`,
    );
    assert.equal(result.wired, true);
    assert.equal(run(result.text).changed, false, 'a second run changes nothing');
  });
}

test('reports what it cannot edit', () => {
  const result = run(
    `import * as ngrx from '@ngrx/store';\nimport { provideStore } from '@ngrx/store';\nexport * from '@ngrx/entity';\nprovideStore(r, config);\n`,
  );
  assert.equal(result.wired, false);
  assert.equal(result.warnings.length, 3);
  assert.match(result.warnings[2], /^src\/app\/app\.ts:4 /);
});

test('ignores same-named functions from elsewhere', () => {
  const text = `import { provideStore } from './mine';\nprovideStore();\n`;
  assert.equal(run(text).changed, false);
});
