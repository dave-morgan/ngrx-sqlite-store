// Ionic Storage is a key/value store, so it saves whole values: one per feature, and the list in
// pages of 500 (one Android query row cannot exceed about 2 MB). A toggle rewrites its page.
import { Storage } from '@ionic/storage';
import { chunks } from './common.mjs';

const PAGE = 500;
export async function create(db) {
  const driver = 'comparisonSQLite';
  const unsupported = async () => { throw Error('Not used'); };
  const storage = new Storage({ driver: [driver], driverOrder: [driver] });
  await storage.defineDriver({
    _driver: driver, _support: true, _initStorage: async () => {},
    async setItem(k, value) {
      const { changes } = await db.run('INSERT INTO entries(k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', [k, JSON.stringify(value)], false);
      if (changes.changes !== 1) throw Error('Incomplete write');
      return value;
    },
    async getItem(k) {
      const { values } = await db.query('SELECT v FROM entries WHERE k=?', [k]);
      return values.length ? JSON.parse(values[0].v) : null;
    },
    clear: unsupported, iterate: unsupported, key: unsupported, keys: unsupported, length: unsupported, removeItem: unsupported,
  });
  await storage.create();
  if (storage.driver !== driver) throw Error('Unexpected Ionic fallback');
  let pages;
  const load = async () => {
    const count = await storage.get('todos/pages');
    pages = [];
    for (let i = 0; i < count; i++) pages.push(await storage.get('todos/' + i));
  };
  return {
    seed: (scope, state) => storage.set(scope, state),
    write: (scope, state) => storage.set(scope, state),
    read: (scope) => storage.get(scope),
    async addTodos(todos) {
      pages = chunks(todos, PAGE);
      for (const [i, page] of pages.entries()) await storage.set('todos/' + i, page);
      await storage.set('todos/pages', pages.length);
    },
    async setDone(id, done) {
      const i = pages.findIndex((page) => page.some((t) => t.id === id));
      pages[i] = pages[i].map((t) => (t.id === id ? { ...t, done } : t));
      await storage.set('todos/' + i, pages[i]);
    },
    async allTodos() { await load(); return pages.flat(); },
  };
}
