import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import init from 'sql.js';
import { DDL } from './adapters/common.mjs';
import { sqlArms } from './protocol.mjs';

const SQL = await init();
/** The plugin surface the adapters use, backed by sql.js. */
function connection() {
  const db = new SQL.Database();
  const log = [];
  const query = (sql, params = []) => {
    const stmt = db.prepare(sql, params), values = [];
    try { while (stmt.step()) values.push(stmt.getAsObject()); } finally { stmt.free(); }
    return { values };
  };
  return { log, async execute(sql) { db.run(sql); }, async query(sql, params) { log.push(sql); return query(sql, params); },
    async run(sql, params) { log.push(sql); db.run(sql, params); return { changes: { changes: db.getRowsModified() } }; },
    async beginTransaction() { db.run('BEGIN'); }, async commitTransaction() { db.run('COMMIT'); }, async rollbackTransaction() { db.run('ROLLBACK'); } };
}

// Use the same bundled code the phone gets.
async function adapter(arm) {
  const { bundle } = await import('./bundle.mjs');
  const { source } = await bundle(arm, `adapters/${arm}`, { format: 'esm', globalName: undefined });
  mkdirSync('.tmp', { recursive: true });
  const file = resolve(`.tmp/variant-${arm}-test.mjs`);
  writeFileSync(file, source);
  return import(pathToFileURL(file));
}

for (const arm of sqlArms) test(`${arm} saves, updates and reads back lists and feature state`, async () => {
  const db = connection();
  await db.execute(DDL);
  const store = await (await adapter(arm)).create(db);
  const todos = Array.from({ length: 2500 }, (_, i) => ({ id: 't' + (i + 1), title: `Title #${i + 1}`, done: i % 3 === 0,
    userId: 'u' + (i % 12), tags: i % 2 ? ['perf', 'ux'] : [], priority: 1 + (i % 3), createdAt: 1767225600000 + i * 3_600_000 }));
  await store.addTodos(todos);
  await store.setDone('t7', !todos[6].done);
  const expected = todos.map((t, i) => (i === 6 ? { ...t, done: !t.done } : t));
  const sorted = (rows) => rows.map((t) => Object.fromEntries(Object.keys(todos[0]).map((k) => [k, t[k]])));
  assert.deepEqual(sorted(await store.allTodos()), expected);

  const flat = { a: true, b: 2, c: "O'Neil 🤖" };
  await store.seed('flat', flat);
  const next = { ...flat, a: 'x', b: false };
  await store.write('flat', next, ['a', 'b']);
  assert.deepEqual(await store.read('flat'), next);
  await store.seed('workflow', { form: { name: 'Ada' }, events: [] });
  const events = Array.from({ length: 100 }, (_, i) => ({ id: 'e' + i, at: i }));
  await store.write('workflow', { form: { name: 'Ada' }, events }, ['events'], events);
  assert.deepEqual(await store.read('workflow'), { form: { name: 'Ada' }, events });

  await db.execute('DROP TABLE entries');
  await assert.rejects(async () => store.write('flat', flat, ['a']));
});
