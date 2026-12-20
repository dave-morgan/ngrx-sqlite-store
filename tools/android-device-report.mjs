#!/usr/bin/env node
// node tools/android-device-report.mjs <baseline dir>   writes <dir>/README.md
// Checks a tools/android-device-baseline.mjs run and sets it beside the last emulator results.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const dir = process.argv[2].replace(/[\\/]$/, '');
const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const emulator = {
  lists: 'docs/benchmarks/android-parity-17L1-2026-12-17.json',
  shapes: 'docs/benchmarks/android-shapes-17a-2026-12-17.md',
  persistence: 'docs/benchmarks/android-persistence-18-2026-12-17/report.json',
};
const run = json(`${dir}/run.json`);
const lists = json(`${dir}/lists.json`), emuLists = json(emulator.lists);
const persistence = json(`${dir}/persistence/report.json`), emuPersistence = json(emulator.persistence);

// Completeness and provenance.
assert(run.complete && run.stages.every((s) => s.status === 'done'));
assert.equal(lists.results.length, 30);
for (const r of lists.results) {
  assert(!r.error);
  if (!r.toggleSamples.every(Number.isFinite) || r.toggleSamples.length !== 30) assert.fail('toggle samples');
}
assert.equal(json(`${dir}/shapes.json`).length, 10);
assert.equal(persistence.rows, 108);
const complete = json(`${dir}/persistence/complete.json`);
assert.equal(complete.samples, sha(`${dir}/persistence/samples.jsonl`));
assert.equal(complete.start, sha(`${dir}/persistence/start.json`));
// A run of a fresh build (build.json) has its own hashes; otherwise the builds must match the emulator's.
for (const source of [lists.apkHashes, persistence.hashes, json(`${dir}/shapes.provenance.json`).apkHashes, ...(run.build ? [run.build.apkHashes] : [emuLists.apkHashes, emuPersistence.hashes])])
  for (const impl of ['classic', 'sqlite']) assert.equal(source[impl], run.apkHashes[impl]);
for (const c of ['code-control', 'floors', 'empty-lists', 'render-commit']) assert.equal(json(`${dir}/${c}.json`).session, run.id);
// Means recomputed from the raw rows.
for (const s of lists.summaries) {
  const xs = lists.results.filter((r) => r.impl === s.impl && r.size === s.size).map((r) => r[s.metric]);
  assert.equal(xs.length, 5);
  assert(Math.abs(xs.reduce((a, b) => a + b) / 5 - s.mean) < 1e-9);
}

const n = (x, d = 1) => x.toFixed(d);
const row = (cells) => `| ${cells.join(' | ')} |`;
const header = (cells) => [row(cells), row(cells.map((_, i) => (i ? '---:' : '---')))];
const tally = (c) => `${c.PASS} PASS / ${c['PLATFORM-BOUND']} PLATFORM-BOUND / ${c['CODE-BOUND']} CODE-BOUND / ${c.FAIL} FAIL`;
const shapeRows = (file) => Object.fromEntries([...readFileSync(file, 'utf8').matchAll(/^\| (flat|workflow) \| (\S+) \| ([\d.]+) ± ([\d.]+) \| ([\d.]+) ± ([\d.]+) \| \S+ \| (\S+) \|/gm)]
  .map((m) => [`${m[1]} ${m[2]}`, { classic: +m[3], classicSd: +m[4], sqlite: +m[5], sqliteSd: +m[6], verdict: m[7] }]));
const shapes = shapeRows(`${dir}/shapes.md`), emuShapes = shapeRows(emulator.shapes);
assert.equal(Object.keys(shapes).length, 86);
assert.deepEqual(Object.keys(shapes), Object.keys(emuShapes));
const shapeTally = tally(Object.values(shapes).reduce((c, r) => ({ ...c, [r.verdict]: c[r.verdict] + 1 }), { PASS: 0, 'PLATFORM-BOUND': 0, 'CODE-BOUND': 0, FAIL: 0 }));
const emuShapeTally = tally(Object.values(emuShapes).reduce((c, r) => ({ ...c, [r.verdict]: c[r.verdict] + 1 }), { PASS: 0, 'PLATFORM-BOUND': 0, 'CODE-BOUND': 0, FAIL: 0 }));
const label = { firstReadyMs: 'First ready, ms', relaunchReadyMs: 'Relaunch ready, ms', heapTodosMb: 'JS heap, list, MiB', heapNotesMb: 'JS heap, notes, MiB', heapRelaunchMb: 'JS heap, relaunch, MiB', pssTotalMb: 'Process memory, MiB', pssRelaunchTotalMb: 'Process memory, relaunch, MiB', toggleP50: 'Toggle to screen p50, ms', toggleP95: 'Toggle to screen p95, ms', emitP50: 'Emission p50, ms', emitP95: 'Emission p95, ms' };
const d = (m) => (/Ms$|pss/.test(m) ? 0 : 1);
const thermal = readFileSync(`${dir}/thermal.jsonl`, 'utf8').trim().split('\n').map(JSON.parse);
const minutes = (Date.parse(run.finished) - Date.parse(run.started)) / 60_000;
const opName = { single: 'One key', ten: 'Ten keys', replace: 'Replace 1% of 5,000 keys', d1: 'Form edit, depth 1', d4: 'Form edit, depth 4', d10: 'Form edit, depth 10', reset: 'Reset form', append100: 'Append 100 events', tick: 'Counter with 10,000 todos' };

const md = `# ${run.device.model} baseline (${run.started.slice(0, 10)})

Every stage of \`tools/android-device-baseline.mjs\` completed in ${n(minutes, 0)} minutes on a physical
${run.device.model}: Android ${run.device.android}, WebView ${run.device.webview.split(', ')[1]}, ${n(+run.device.refreshHz, 0)} Hz screen, USB power.
${run.build ? `The apps were built from commit \`${run.build.commit.slice(0, 7)}\`. The last emulator results, from earlier builds, are shown beside it.` : 'The app builds are byte-identical to the last emulator runs, which are shown beside it.'}

| Verdicts | ${run.device.model} | Emulator |
| --- | --- | --- |
| Lists (33 checks) | ${tally(lists.counts)} | ${tally(emuLists.counts)} |
| Flat objects and workflow (86 checks) | ${shapeTally} | ${emuShapeTally} |

PASS: within one standard deviation of classic NgRx. PLATFORM-BOUND and CODE-BOUND: slower or
larger, but within the cost measured by controls that do not use the store. FAIL: beyond both.

## How it differs from the emulator runs

- No reboots between trials. Each trial instead waited for the phone to be unthrottled and its skin
  sensor to be at or below ${run.protocol.skinTargetC} °C. It had to wait before ${thermal.filter((t) => t.waitedMs).length} of ${thermal.length} trials, and the target was always reached: ${thermal.every((t) => t.cooled) ? 'yes' : 'no'}.
- The hottest reading between trials was ${n(Math.max(...thermal.map((t) => t.before.skinC)))} °C. ${thermal.filter((t) => t.before.status).length} reading(s) showed light throttling
  (at the start of: ${thermal.flatMap((t) => (t.before.status ? [t.label] : [])).join(', ') || 'none'}). Temperature was not sampled during trials,
  and the control stages did not wait for cooling.
- Process memory counts only the test app's own WebView renderer.
- Android and WebView versions differ from the emulator (API 35, WebView 154), so differences are not
  due to hardware alone.

## Large lists

Mean ± sample SD of five trials.

${[...header(['Items, metric', 'Classic', 'SQLite', 'Verdict', 'Emulator classic', 'Emulator SQLite', 'Emulator verdict']),
  ...lists.acceptance.map((a) => { const e = emuLists.acceptance.find((x) => x.size === a.size && x.metric === a.metric); const k = d(a.metric); const v = (x) => `${n(x.mean, k)} ± ${n(x.sd, k)}`;
    return row([`${a.size.toLocaleString('en')}, ${label[a.metric]}`, v(a.classic), v(a.sqlite), a.status, n(e.classic.mean, k), n(e.sqlite.mean, k), e.status]); })].join('\n')}

## Saving one change, compared with other persistence options

Median of six trial medians, ms, from dispatch to visible result. Classic does not save to disk.

${[...header(['Change', 'Classic', 'Direct SQL', 'Drizzle', 'This store', 'TypeORM', 'Ionic Storage', 'Emulator: this store']),
  ...persistence.results.map((r) => row([opName[r.op] ?? r.op, ...['classic', 'direct', 'drizzle', 'sqlite', 'typeorm', 'ionic'].map((a) => n(r.stats[a].p50.median)), n(emuPersistence.results.find((e) => e.op === r.op).stats.sqlite.p50.median)]))].join('\n')}

## Flat objects and workflow

Mean of five trials; latencies in ms, \`Mb\` rows in MiB.

<details><summary>All 86 checks</summary>

${[...header(['Metric', 'Classic', 'SQLite', 'Verdict', 'Emulator classic', 'Emulator SQLite', 'Emulator verdict']),
  ...Object.entries(shapes).map(([k, r]) => { const e = emuShapes[k]; return row([k, n(r.classic, 2), n(r.sqlite, 2), r.verdict, n(e.classic, 2), n(e.sqlite, 2), e.verdict]); })].join('\n')}

</details>

## Files

\`run.json\` (stages, device, builds), \`thermal.jsonl\`, \`lists.*\`, \`shapes.*\`, the five controls,
\`persistence/\` (raw actions and report), \`logs/\`, and five diagnostic probes (\`commit-probe\`,
\`commit-ladder\`, \`render-bridge\`, \`seed-ladder\`, \`logs/pss-timeline.log\`). The phone's serial
number is left out.
`;
writeFileSync(`${dir}/README.md`, md);
console.log(`checked and wrote ${dir}/README.md`);
