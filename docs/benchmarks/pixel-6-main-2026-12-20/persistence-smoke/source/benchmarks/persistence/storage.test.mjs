import test from 'node:test';
import assert from 'node:assert/strict';
import init from 'sql.js';
import { repository, publish } from './storage.mjs';

const SQL = await init();
function connection() {
  let db = new SQL.Database();
  const calls = [];
  return {
    calls,
    async execute(sql) { db.run(sql); },
    async run(sql, params) {
      calls.push({ sql, params });
      db.run(sql, params);
      return { changes: { changes: db.getRowsModified() } };
    },
    async query(sql, params) {
      const stmt = db.prepare(sql, params);
      const values = [];
      try { while (stmt.step()) values.push(stmt.getAsObject()); }
      finally { stmt.free(); }
      return { values };
    },
    reopen() { const bytes = db.export(); db.close(); db = new SQL.Database(bytes); },
    async close() { db.close(); },
    async open() {},
  };
}

for (const kind of ['direct','drizzle','typeorm','ionic']) {
  test(kind + ' persists typed scalars, ordered events and independent form state', async () => {
    const db = connection();
    const store = await repository(kind, db);
    const flat = { k1: true, k2: 2, k3: "O'Neil 🤖" };
    const wf = { form: { name: 'Ada' }, validation: { field: null }, events: [] };
    await store.seed('flat', flat);
    await store.seed('workflow', wf);
    const events = Array.from({length: 100}, (_,i) => ({id: 'e'+i, at: i, type: 'tick'}));
    const next = { ...flat, k1: 'changed', k2: false };
    const added = { ...wf, events };
    const reset = { ...added, form: {name:'new'}, validation: {} };
    db.calls.length = 0;
    await store.write('flat', next, Object.keys(next).slice(0,2));
    await store.write('workflow', added, ['events'], events);
    await store.write('workflow', reset, ['form','validation']);
    assert.equal(db.calls.length, 3);
    db.reopen();
    assert.deepEqual(await store.read('flat'), next);
    assert.deepEqual(await store.read('workflow'), reset);
    await db.execute('DROP TABLE entries');
    let sent = false;
    await assert.rejects(publish(() => store.write('flat', flat, ['k1']), () => sent = true),
      error => /no such table/.test((error.cause ?? error).message));
    assert.equal(sent, false);
    await db.close();
  });
}
test('dispatch follows successful commit and happens exactly once', async () => {
  const events = [];
  await publish(async () => { await Promise.resolve(); events.push('commit'); }, () => events.push('dispatch'));
  assert.deepEqual(events, ['commit','dispatch']);
});
