#!/usr/bin/env node
// node benchmarks/variants/report.mjs DIR   checks a run, then writes DIR/README.md and DIR/summary.json
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIMITS, arms, cases, judge, keyOf, median, names, plan, validate } from './protocol.mjs';

const label = { single: 'One key', ten: 'Ten keys', replace: 'Replace 1% of keys', d1: 'Form edit, depth 1', d4: 'Form edit, depth 4', d10: 'Form edit, depth 10',
  step: 'Wizard step', reset: 'Reset form', append100: 'Append 100 events', tick: 'Counter, with 10,000 items stored', toggle: 'Toggle one item',
  loadMs: 'Save and show the list', reopenMs: 'Reopen the app', heapMb: 'JavaScript memory', heapReopenMb: 'JavaScript memory, reopened',
  pssMb: 'App memory', pssReopenMb: 'App memory, reopened' };
const count = (n) => n.toLocaleString('en');
const sd = (xs) => { const m = xs.reduce((a, b) => a + b) / xs.length; return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1 || 1)); };

/** One value per trial, using only trials that every variant completed, so comparisons stay paired. */
export function summarize(rows, trials) {
  const out = [];
  for (const c of cases) {
    const good = new Map(rows.filter((r) => !r.error && r.scope === c.scope && r.size === c.size).map((r) => [`${r.trial}/${r.arm}`, r]));
    const paired = Array.from({ length: trials }, (_, i) => i + 1).filter((t) => arms.every((arm) => good.has(`${t}/${arm}`)));
    const add = (metric, kind, value) => {
      const entry = { scope: c.scope, size: c.size, metric, kind, trials: paired.length };
      if (paired.length) {
        entry.values = Object.fromEntries(arms.map((arm) => [arm, paired.map((t) => value(good.get(`${t}/${arm}`)))]));
        entry.sd = Object.fromEntries(arms.map((arm) => [arm, sd(entry.values[arm])]));
        entry.verdict = judge(kind, entry.values);
      }
      out.push(entry);
    };
    for (const op of Object.keys(c.ops)) add(op, 'change', (r) => median(r.samples.filter((s) => s.op === op).map((s) => s.ms)));
    if (c.kind === 'list') {
      for (const m of ['loadMs', 'reopenMs']) add(m, 'bulk', (r) => r[m]);
      for (const m of ['heapMb', 'heapReopenMb', 'pssMb', 'pssReopenMb']) add(m, 'memory', (r) => r[m]);
    }
  }
  return out;
}

const title = (r) => (r.scope === 'list' ? `${label[r.metric]}, ${count(r.size)} items` : r.scope === 'flat' ? `${label[r.metric]}, ${count(r.size)}-key object` : label[r.metric]);
const line = (cells) => `| ${cells.join(' | ')} |`;
function table(rows) {
  return [line(['', ...arms.map((a) => names[a]), 'Ratio', 'Result']), line(['---', ...arms.map(() => '---:'), '---:', '---']),
    ...rows.map((r) => {
      if (!r.trials) return line([title(r), ...arms.map(() => '-'), '-', 'No complete trial']);
      const digits = r.kind === 'bulk' || r.metric.startsWith('pss') ? 0 : 1;
      const { pass, reasons, within, of, ratio } = r.verdict;
      return line([title(r), ...arms.map((a) => median(r.values[a]).toFixed(digits)), ratio.toFixed(2) + '×',
        `${pass ? 'PASS' : `**FAIL**, ${reasons.join(' and ')}`} (${within}/${of})`]);
    })].join('\n');
}

export function writeReport(dir) {
  const protocol = JSON.parse(readFileSync(join(dir, 'protocol.json'), 'utf8'));
  const jsonl = (file) => (existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
  const expected = new Set(plan(protocol.trials).map(keyOf));
  const summary = {}, parts = [];
  for (const device of ['phone', 'emulator']) {
    const rows = jsonl(join(dir, device, 'results.jsonl'));
    if (!rows.length) continue;
    const keys = rows.map(keyOf);
    if (new Set(keys).size !== keys.length || keys.some((k) => !expected.has(k))) throw Error('Repeated or unexpected results');
    for (const row of rows) if (!row.error) validate(row, protocol.smoke);
    const sessions = jsonl(join(dir, device, 'sessions.jsonl')), thermal = jsonl(join(dir, device, 'thermal.jsonl'));
    const failed = rows.filter((r) => r.error).map((r) => ({ case: keyOf(r), error: r.error.split('\n')[0] }));
    const results = summarize(rows, protocol.trials), measured = results.filter((r) => r.trials);
    const section = (kind) => table(results.filter((r) => r.kind === kind));
    summary[device] = { device: sessions[0], expected: expected.size, recorded: rows.length, failed, results };
    parts.push(`## ${sessions[0].model}

Android ${sessions[0].android}, WebView ${sessions[0].webview}. ${rows.length - failed.length} of ${expected.size} cases completed${failed.length ? ` and ${failed.length} failed` : ''}${sessions.length > 1 ? `, in ${sessions.length} sittings` : ''}.${thermal.length ? ` ${thermal.filter((t) => !t.cooled).length} of ${thermal.length} turns started above the target temperature.` : ''}
This store passes **${measured.filter((r) => r.verdict.pass).length} of ${measured.length}** checks.

### Changing data, ms

${section('change')}

### Loading and reopening a list, ms

${section('bulk')}

### Memory, MiB

${section('memory')}
${failed.length ? `\n### Failed cases\n\n${failed.map((f) => `- \`${f.case}\`: ${f.error}`).join('\n')}\n` : ''}`);
  }
  writeFileSync(join(dir, 'summary.json'), JSON.stringify(summary, null, 1) + '\n');
  writeFileSync(join(dir, 'README.md'), `# Ways to save app state, compared${protocol.smoke ? ' (trial run, not results)' : ''}

Built from commit \`${protocol.build.commit.slice(0, 7)}\`. Each figure is the median of ${protocol.trials} trial${protocol.trials > 1 ? 's' : ''}, and each trial starts with empty app data.

**How this store is judged** ([ADR-0161](../../decisions/0161-sql-relative-limits.md))

- Changes: at most ${LIMITS.sql}× hand-written SQL, and at most ${LIMITS.frameMs} ms.
- Loading and reopening: at most ${LIMITS.sql}× hand-written SQL.
- Memory: at most 5% over classic NgRx.

The ratio is against hand-written SQL, or classic NgRx for memory. The count in brackets is how many
trials met the limits on their own; near half means too close to call.

${parts.join('\n')}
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
`);
  return join(dir, 'README.md');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(writeReport(process.argv[2]));
