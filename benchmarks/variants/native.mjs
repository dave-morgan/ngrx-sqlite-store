// In-page helpers shared by both measurement pages.
import { SQLiteConnection, SQLiteDBConnection } from '../../node_modules/@capacitor-community/sqlite/dist/esm/definitions.js';
import { create } from 'variant-adapter';
import { DDL } from './adapters/common.mjs';

export const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const check = (ok, message) => { if (!ok) throw Error(message); };
export const canonical = (value) => JSON.stringify(value, (_, v) => (v && typeof v === 'object' && !Array.isArray(v)
  ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v));
export const hasStore = !['classic', 'sqlite'].includes(ARM);

/** Opens the variant's database. The store under test keeps its own; this only reads its settings. */
export async function connect(fresh) {
  if (ARM === 'classic') return {};
  const cap = window.Capacitor;
  const plugin = new Proxy({}, { get: (_, method) => (options) => cap.nativePromise('CapacitorSQLite', method, options) });
  if (ARM === 'sqlite') return { db: new SQLiteDBConnection('ngrx-harness', false, plugin) };
  const db = await new SQLiteConnection(plugin).createConnection('comparison', false, 'no-encryption', 1, false);
  await db.open();
  await db.query('PRAGMA journal_mode=WAL');
  await db.query('PRAGMA cache_size=-512');
  if (fresh) await db.execute(DDL);
  return { db, store: await create(db) };
}

export async function pragmas(db) {
  if (!db) return undefined;
  const out = {};
  for (const name of ['journal_mode', 'synchronous', 'cache_size']) out[name] = Object.values((await db.query('PRAGMA ' + name)).values[0])[0];
  return out;
}

/** Counts native SQLite calls per sample, and the time during which at least one was running. */
export function instrument() {
  const cap = window.Capacitor, original = cap.nativePromise;
  let calls;
  cap.nativePromise = function (plugin) {
    if (!calls || plugin !== 'CapacitorSQLite') return original.apply(this, arguments);
    const call = { start: performance.now() };
    calls.push(call);
    return original.apply(this, arguments).then((result) => { call.end = performance.now(); return result; });
  };
  return {
    start() { calls = []; },
    end(now) {
      const done = calls.filter((c) => c.end !== undefined && c.end <= now);
      let until = 0, native = 0;
      for (const c of done) { native += Math.max(0, c.end - Math.max(until, c.start)); until = Math.max(until, c.end); }
      calls = undefined;
      return { calls: done.length, native };
    },
    restore() { cap.nativePromise = original; },
  };
}

/** Resolves with the time at which the page first satisfies `done`. */
export function seen(done, label, timeoutMs = 120_000) {
  return new Promise((resolve, reject) => {
    const finish = () => {
      if (!done()) return;
      observer.disconnect();
      clearTimeout(timer);
      resolve(performance.now());
    };
    const observer = new MutationObserver(finish);
    const timer = setTimeout(() => { observer.disconnect(); reject(Error('Not shown: ' + label)); }, timeoutMs);
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    finish();
  });
}
export const text = (id) => document.querySelector(`[data-testid="${id}"]`)?.textContent.trim() ?? '';
