// Draw the README charts from the recorded benchmark data: npm run docs:charts
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const benchmark = (path) => readFileSync(join(root, 'docs/benchmarks', path), 'utf8');
const out = join(root, 'docs/assets');

// The report's summary table: mean of five trials per implementation, list size and metric.
const lists = {};
for (const [, impl, size, metric, mean] of benchmark('android-parity-17L1-2026-12-17.md').matchAll(
  /^\| (classic|sqlite) \| (\d+) \| (\w+) \| \d+ \| ([\d.]+) \|/gm,
))
  ((lists[impl] ??= {})[size] ??= {})[metric] = Number(mean);

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
const report = JSON.parse(benchmark('android-persistence-18-2026-12-17/report.json'));
const NAMES = {
  single: 'Change one key', ten: 'Change ten keys', replace: 'Replace a large object',
  d1: 'Edit a form field', d4: 'Edit a field 4 levels deep', d10: 'Edit a field 10 levels deep',
  reset: 'Reset a form', append100: 'Append 100 events', tick: 'Change a counter',
};

const THEMES = {
  light: { surface: '#ffffff', text: '#191919', muted: '#666666', grid: '#e6e6e6', panel: '#f5f7fa', sqlite: '#257de0', classic: '#f47230', direct: '#00b894' },
  dark: { surface: '#191919', text: '#efefef', muted: '#9c9c9c', grid: '#333333', panel: '#242628', sqlite: '#338ced', classic: '#e76624', direct: '#00a888' },
};
const LABELS = { sqlite: 'NgRx SQLite', classic: 'Classic NgRx (memory only)', direct: 'Hand-written SQLite' };

const text = (x, y, value, fill, { size = 14, anchor = 'start', weight = 400 } = {}) =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${value}</text>`;
const svg = (width, height, title, description, theme, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="t d" font-family="system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<title id="t">${title}</title><desc id="d">${description}</desc>
<rect width="${width}" height="${height}" rx="12" fill="${theme.surface}"/>
${body.join('\n')}
</svg>
`;
const legend = (names, x, y, theme) =>
  names.flatMap((name, index) => {
    const at = x + names.slice(0, index).reduce((sum, previous) => sum + LABELS[previous].length * 7.4 + 44, 0);
    return [`<circle cx="${at + 5}" cy="${y - 5}" r="5" fill="${theme[name]}"/>`, text(at + 18, y, LABELS[name], theme.text)];
  });
/** Square at the baseline, rounded at the data end. */
const column = (x, base, width, height, fill) =>
  `<path d="M${x} ${base}v${4 - height}q0 -4 4 -4h${width - 8}q4 0 4 4v${height - 4}z" fill="${fill}"/>`;

function listChart(theme) {
  const body = [text(28, 38, 'Large lists: flat memory, steady taps', theme.text, { size: 20, weight: 600 }), ...legend(['sqlite', 'classic'], 28, 68, theme)];
  const base = 300;
  for (const [left, title, metric, max, step] of [
    [28, 'JavaScript memory after loading (MiB)', 'heapTodosMb', 20, 5],
    [448, 'Tap a to-do, typical time to update (ms)', 'toggleP50', 30, 10],
  ]) {
    body.push(text(left, 106, title, theme.text, { weight: 600 }));
    for (let tick = 0; tick <= max; tick += step) {
      const y = base - (tick / max) * 160;
      body.push(`<path d="M${left + 30} ${y}H${left + 364}" stroke="${theme.grid}"/>`, text(left + 22, y + 4, tick, theme.muted, { size: 12, anchor: 'end' }));
    }
    ['1000', '10000', '50000'].forEach((size, index) => {
      const center = left + 86 + index * 111;
      ['sqlite', 'classic'].forEach((impl, offset) => {
        const value = lists[impl][size][metric];
        const x = center + (offset ? 3 : -27);
        const height = (value / max) * 160;
        body.push(column(x, base, 24, height, theme[impl]), text(x + 12, base - height - 7, value.toFixed(1), theme.text, { size: 13, anchor: 'middle' }));
      });
      body.push(text(center, base + 22, `${Number(size).toLocaleString('en-US')} items`, theme.muted, { size: 13, anchor: 'middle' }));
    });
  }
  return svg(840, 344, 'Large lists', 'Memory and tap time for lists of 1,000, 10,000 and 50,000 items. The same values are in the README table.', theme, body);
}

function writeChart(theme) {
  const left = 236;
  const scale = (value) => left + (value / 30) * 570;
  const bottom = 104 + report.results.length * 32;
  const body = [
    text(28, 38, 'Saving changes: close to hand-written SQLite', theme.text, { size: 20, weight: 600 }),
    ...legend(['sqlite', 'direct', 'classic'], 28, 68, theme),
  ];
  for (let tick = 0; tick <= 30; tick += 5)
    body.push(`<path d="M${scale(tick)} 92V${bottom}" stroke="${theme.grid}"/>`, text(scale(tick), bottom + 20, tick, theme.muted, { size: 12, anchor: 'middle' }));
  report.results.forEach((result, index) => {
    if (!NAMES[result.op]) throw new Error(`No label for operation ${result.op}`);
    const y = 116 + index * 32;
    const value = Object.fromEntries(['classic', 'direct', 'sqlite'].map((name) => [name, p50(result, name)]));
    const all = Object.values(value);
    body.push(text(left - 18, y + 5, NAMES[result.op], theme.text, { anchor: 'end' }));
    body.push(`<path d="M${scale(Math.min(...all))} ${y}H${scale(Math.max(...all))}" stroke="${theme.grid}" stroke-width="3"/>`);
    for (const name of ['classic', 'direct', 'sqlite'])
      body.push(`<circle cx="${scale(value[name]).toFixed(1)}" cy="${y}" r="6" fill="${theme[name]}" stroke="${theme.surface}" stroke-width="2"/>`);
  });
  body.push(text(scale(15), bottom + 44, 'Typical time until the screen updates (ms). Lower is faster.', theme.muted, { size: 13, anchor: 'middle' }));
  return svg(840, bottom + 60, 'Time to save a change', 'Median time for nine operations with NgRx SQLite, hand-written SQLite and in-memory NgRx. The same values are in the README table.', theme, body);
}
const p50 = (result, name) => median(result.runs[name].map((run) => run.p50));

function flow(theme) {
  const steps = [['Dispatch', 'Your component', 'sends an action'], ['Reduce', 'One action at a time,', 'in a transaction'], ['Commit', 'SQLite saves it', 'on the device'], ['Update', 'Selectors and effects', 'see the saved state']];
  const body = [text(28, 42, 'NgRx on top. SQLite underneath.', theme.text, { size: 22, weight: 600 })];
  steps.forEach(([title, one, two], index) => {
    const x = 28 + index * 200;
    const accent = index === 2;
    const ink = accent ? '#ffffff' : theme.text;
    body.push(`<rect x="${x}" y="66" width="176" height="104" rx="10" fill="${accent ? '#1b64be' : theme.panel}"/>`);
    body.push(text(x + 16, 98, title, ink, { size: 17, weight: 600 }), text(x + 16, 126, one, accent ? ink : theme.muted), text(x + 16, 146, two, accent ? ink : theme.muted));
    if (index) body.push(`<path d="M${x - 20} 118h13m-5 -5l5 5l-5 5" fill="none" stroke="${theme.muted}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
  });
  return svg(832, 194, 'How it works', 'Dispatch an action, reduce it in a transaction, commit it to SQLite, then update selectors and effects.', theme, body);
}

mkdirSync(out, { recursive: true });
for (const [mode, theme] of Object.entries(THEMES))
  for (const [name, draw] of Object.entries({ flow, 'large-lists': listChart, 'saving-changes': writeChart }))
    writeFileSync(join(out, `${name}-${mode}.svg`), draw(theme));

if (process.argv.includes('--print')) {
  for (const result of report.results)
    console.log(result.op, ...['classic', 'direct', 'drizzle', 'typeorm', 'ionic', 'sqlite'].map((name) => p50(result, name).toFixed(2)));
}
