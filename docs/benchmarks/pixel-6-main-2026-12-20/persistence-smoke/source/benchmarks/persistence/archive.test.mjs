import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { cases, order, validate } from './protocol.mjs';
import { summarize } from './report.mjs';

const archive = new URL('../../docs/benchmarks/android-persistence-18-2026-12-17/', import.meta.url);
const read = name => readFileSync(new URL(name, archive));
const json = name => JSON.parse(read(name));
const hash = name => createHash('sha256').update(read(name)).digest('hex');

test('the archived Android comparison reproduces all nine results from raw actions', () => {
  const start = json('start.json');
  const complete = json('complete.json');
  const audit = json('audit.json');
  const report = json('report.json');
  assert.equal(complete.start, hash('start.json'));
  assert.equal(complete.samples, hash('samples.jsonl'));
  assert.equal(audit.reportSha256, hash('report.json'));
  assert.deepEqual(audit.root, json('p18-measure1.exit.json'));
  assert.equal(audit.root.log, hash('p18-measure1.log'));
  assert.equal(audit.root.code, 0);
  assert.equal(complete.session, start.session);
  assert.equal(complete.boot, start.boot);
  assert.equal(complete.mode, 'measure');
  assert.deepEqual(report.meta, complete);
  assert.deepEqual(report.hashes, start.hashes);
  const all = read('samples.jsonl').toString().trim().split('\n').map(JSON.parse);
  const rows = [];
  for (const row of all) {
    assert.ok(!row.error);
    if (row.assetWarning) {
      assert.equal(row.assetWarning.url, 'https://localhost/favicon.ico');
      assert.match(row.assetWarning.message, /404/);
    } else rows.push(row);
  }
  assert.equal(rows.length, 108);
  assert.equal(report.rows, rows.length);
  assert.equal(report.assetWarnings, all.length - rows.length);
  let index = 0;
  for (let trial = 1; trial <= 6; trial++) {
    for (const arm of order(trial - 1)) {
      for (const { scope, size } of cases) {
        const row = rows[index++];
        assert.deepEqual([row.trial, row.arm, row.scope, row.size], [trial, arm, scope, size]);
        validate(row);
        for (const sample of row.samples) {
          const methods = arm === 'classic' ? [] : arm !== 'sqlite' ? ['run']
            : sample.op === 'reset' ? ['query', 'executeSet'] : ['executeSet'];
          assert.deepEqual(sample.calls.map(c => c.method), methods);
        }
      }
    }
  }
  const samples = rows.flatMap(row => row.samples);
  assert.equal(samples.length, audit.samples);
  assert.equal(samples.filter(s => s.op !== 'dirty').length, audit.reported);
  assert.equal(report.results.length, 9);
  assert.deepEqual(summarize(rows), report.results);
});
