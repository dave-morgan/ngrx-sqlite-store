import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arms, cases, judge, keyOf, order, plan, validate } from './protocol.mjs';
import { summarize } from './report.mjs';

const settings = { journal_mode: 'wal', synchronous: 1, cache_size: -512 };
const result = (c, ms = 5) => ({ trial: c.trial, arm: c.arm, scope: c.scope, size: c.size, verified: true,
  settings: c.arm === 'classic' ? undefined : settings,
  samples: Object.entries(c.ops).flatMap(([op, n]) => Array.from({ length: n }, (_, i) => ({ op, i, ms, calls: c.arm === 'classic' ? 0 : 1, native: 1 }))),
  ...(c.kind === 'list' ? { loadMs: 100, reopenMs: 200, heapMb: 5, heapReopenMb: 5, pssMb: 250, pssReopenMb: 250 } : {}) });

test('the plan covers every variant and case once per trial', () => {
  const keys = plan(10).map(keyOf);
  assert.equal(new Set(keys).size, 10 * arms.length * cases.length);
  for (let t = 1; t <= 10; t++) assert.deepEqual([...order(t)].sort(), [...arms].sort());
});

test('limits: 1.25x SQL, one 16 ms frame, and classic memory plus 5%', () => {
  const values = (sqlite, direct, classic) => ({ sqlite: [sqlite, sqlite, sqlite], direct: [direct, direct, direct], classic: [classic, classic, classic] });
  assert.equal(judge('change', values(12.5, 10, 1)).pass, true);
  assert.equal(judge('change', values(12.6, 10, 1)).pass, false);
  assert.deepEqual(judge('change', values(17, 20, 1)).reasons, ['over 16 ms']);
  assert.equal(judge('bulk', values(1000, 900, 1)).pass, true);
  assert.equal(judge('memory', values(105, 1, 100)).pass, true);
  assert.equal(judge('memory', values(106, 500, 100)).pass, false);
  const mixed = judge('change', { sqlite: [10, 10, 20], direct: [10, 10, 10], classic: [1, 1, 1] });
  assert.deepEqual([mixed.pass, mixed.within, mixed.of], [true, 2, 3]);
});

test('results that are missing, unsaved or unverified are rejected', () => {
  const c = plan(1).find((x) => x.arm === 'sqlite' && x.kind === 'list');
  validate(result(c));
  for (const spoil of [(r) => r.samples.pop(), (r) => { r.samples[3].ms = NaN; }, (r) => { r.samples[0].calls = 0; }, (r) => { r.samples[0].native = 50; },
    (r) => { r.verified = false; }, (r) => { r.settings = { ...settings, journal_mode: 'delete' }; }, (r) => { r.loadMs = undefined; }]) {
    const row = structuredClone(result(c));
    spoil(row);
    assert.throws(() => validate(row));
  }
});

test('a trial counts only if every variant completed it', () => {
  const rows = plan(3).map((c) => result(c, c.arm === 'sqlite' ? 6 : 5));
  const lost = rows.find((r) => r.trial === 2 && r.arm === 'prisma' && r.scope === 'workflow');
  lost.error = 'failed';
  const results = summarize(rows, 3);
  assert.equal(results.find((r) => r.metric === 'd1').trials, 2);
  const tick = results.find((r) => r.metric === 'tick');
  assert.equal(tick.trials, 3);
  assert.equal(tick.verdict.ratio, 1.2);
});
