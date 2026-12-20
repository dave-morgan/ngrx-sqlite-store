import assert from 'node:assert/strict';

export const sqlArms = ['direct', 'drizzle', 'typeorm', 'prisma', 'ionic'];
export const arms = ['classic', 'sqlite', ...sqlArms];
export const names = { classic: 'Classic NgRx', sqlite: 'This store', direct: 'Hand-written SQL', drizzle: 'Drizzle', typeorm: 'TypeORM', prisma: 'Prisma', ionic: 'Ionic Storage' };

const flat = { single: 30, ten: 20, replace: 20 };
export const cases = [
  ...[50, 500, 5000].map((size) => ({ kind: 'changes', scope: 'flat', size, ops: flat })),
  { kind: 'changes', scope: 'workflow', size: 50, ops: { d1: 30, d4: 30, d10: 30, step: 20, reset: 10, append100: 10 } },
  { kind: 'changes', scope: 'ui', size: 10000, ops: { tick: 200 } },
  ...[1000, 10000, 50000].map((size) => ({ kind: 'list', scope: 'list', size, ops: { toggle: 30 } })),
];
export const keyOf = ({ trial, arm, scope, size }) => `${trial}/${arm}/${scope}/${size}`;

/** Rotate the order, reversing it on alternate rounds, so no variant always follows the same one. */
export function order(trial) {
  const turn = (trial - 1) % arms.length;
  const rotated = arms.map((_, i) => arms[(turn + i) % arms.length]);
  return trial % 2 ? rotated : rotated.reverse();
}
export const plan = (trials) => Array.from({ length: trials }, (_, t) => order(t + 1).flatMap((arm) =>
  cases.map((c) => ({ trial: t + 1, arm, ...c })))).flat();

/** Rejects incomplete or impossible results before they can enter a report. */
export function validate(row, smoke = false) {
  const c = cases.find((x) => x.scope === row.scope && x.size === row.size);
  assert(c && arms.includes(row.arm) && row.verified === true, 'Not verified');
  if (row.arm !== 'classic') assert.deepEqual(row.settings, { journal_mode: 'wal', synchronous: 1, cache_size: -512 });
  for (const [op, n] of Object.entries(c.ops)) {
    const samples = row.samples.filter((s) => s.op === op);
    assert.equal(samples.length, smoke ? 2 : n, 'Wrong sample count: ' + op);
    samples.forEach((s, i) => assert(s.i === i && Number.isFinite(s.ms) && s.ms >= 0, 'Bad sample: ' + op));
    if (row.arm === 'classic') assert(samples.every((s) => s.calls === 0), 'Classic must not save');
    else assert(samples.every((s) => s.calls > 0 && s.native <= s.ms + 0.001), 'A change was shown before it was saved: ' + op);
  }
  if (c.kind === 'list') for (const m of ['loadMs', 'reopenMs', 'heapMb', 'heapReopenMb', 'pssMb', 'pssReopenMb'])
    assert(Number.isFinite(row[m]) && row[m] > 0, m);
}

// Acceptance (ADR-0161). Classic NgRx keeps nothing on disk, so it cannot be the limit for saving.
export const LIMITS = { sql: 1.25, frameMs: 16, memory: 1.05 };
export const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b), n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};

/** `kind`: change (also has a frame limit), bulk (loading or reopening) or memory. Values are paired by trial. */
export function judge(kind, values) {
  const reference = values[kind === 'memory' ? 'classic' : 'direct'];
  const limit = kind === 'memory' ? LIMITS.memory : LIMITS.sql;
  const store = median(values.sqlite);
  const ratio = store / median(reference);
  const reasons = [];
  if (ratio > limit) reasons.push(kind === 'memory' ? 'over classic + 5%' : `over ${LIMITS.sql}× SQL`);
  if (kind === 'change' && store > LIMITS.frameMs) reasons.push(`over ${LIMITS.frameMs} ms`);
  return { pass: !reasons.length, ratio, reasons, of: values.sqlite.length,
    within: values.sqlite.filter((v, i) => v <= reference[i] * limit && (kind !== 'change' || v <= LIMITS.frameMs)).length };
}
