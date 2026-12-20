import 'reflect-metadata';
import { DataSource, EntitySchema } from 'typeorm';
import { drizzle } from 'drizzle-orm/sqlite-proxy';
import { sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { Storage } from '@ionic/storage';

export async function publish(commit, dispatch) {
  await commit();
  dispatch();
}

// Single statement per measured action. SQLite commits the statement atomically
// in autocommit mode. TypeORM's Capacitor query runner uses run(..., false).
const direct = db => async rows => {
  const result = await db.run(
    'INSERT INTO entries(k,v) VALUES ' + rows.map(() => '(?,?)').join(',') +
      ' ON CONFLICT(k) DO UPDATE SET v=excluded.v',
    rows.flatMap(({ k, v }) => [k, v]), false,
  );
  if (result.changes.changes !== rows.length) throw Error('Incomplete write');
};

const entries = sqliteTable('entries', { k: text('k').primaryKey(), v: text('v').notNull() });
function drizzleWriter(db) {
  const driver = drizzle(async (query, params, method) => {
    if (method !== 'run') throw Error('Unexpected Drizzle method ' + method);
    const result = await db.run(query, params, false);
    if (result.changes.changes !== params.length / 2) throw Error('Incomplete Drizzle write');
    return { rows: [] };
  });
  return rows => driver.insert(entries).values(rows)
    .onConflictDoUpdate({ target: entries.k, set: { v: sql`excluded.v` } }).run();
}

async function typeormWriter(db) {
  const entity = new EntitySchema({
    name: 'entries', columns: { k: { type: 'text', primary: true }, v: { type: 'text' } },
  });
  // Borrow the already-open native handle so every arm uses the same pragmas.
  const connection = Object.create(db);
  connection.open = async () => {};
  const source = await new DataSource({
    type: 'capacitor', driver: { createConnection: async () => connection },
    database: 'comparison', entities: [entity], synchronize: false,
  }).initialize();
  const repo = source.getRepository(entity);
  return rows => repo.upsert(rows, ['k']);
}

async function ionicStore(db) {
  const driver = 'comparisonSQLite';
  const storage = new Storage({ driver: [driver], driverOrder: [driver] });
  const write = direct(db);
  const unsupported = async () => { throw Error('Outside key/value comparison'); };
  await storage.defineDriver({
    _driver: driver, _support: true, _initStorage: async () => {},
    async setItem(k, value) {
      await write([{ k, v: JSON.stringify(value) }]);
      return value;
    },
    async getItem(k) {
      const { values } = await db.query('SELECT v FROM entries WHERE k=?', [k]);
      return values.length ? JSON.parse(values[0].v) : null;
    },
    clear: unsupported, iterate: unsupported, key: unsupported, keys: unsupported,
    length: unsupported, removeItem: unsupported,
  });
  await storage.create();
  if (storage.driver !== driver) throw Error('Unexpected Ionic fallback');
  return {
    seed: (scope, state) => storage.set(scope, state),
    write: (scope, state) => storage.set(scope, state),
    read: scope => storage.get(scope),
  };
}

const fields = (scope, state, keys) => keys.map(key => ({
  k: scope + '/' + key, v: JSON.stringify(state[key]),
}));

export async function repository(kind, db) {
  await db.execute('CREATE TABLE entries(k TEXT PRIMARY KEY, v TEXT NOT NULL)');
  if (kind === 'ionic') return ionicStore(db);
  const write = { direct, drizzle: drizzleWriter, typeorm: typeormWriter }[kind];
  if (!write) throw Error('Unknown adapter');
  const put = await write(db);
  return {
    async seed(scope, state) {
      const rows = fields(scope, state, Object.keys(state).filter(k => k !== 'events'));
      for (let i = 0; i < rows.length; i += 200) await direct(db)(rows.slice(i, i + 200));
    },
    async write(scope, state, keys, events) {
      if (events) {
        const start = state.events.length - events.length;
        return put(events.map((event, i) => ({
          k: 'event/' + String(start + i).padStart(9, '0'), v: JSON.stringify(event),
        })));
      }
      return put(fields(scope, state, keys));
    },
    async read(scope) {
      const { values } = await db.query('SELECT k,v FROM entries ORDER BY k', []);
      const state = Object.fromEntries(values.filter(row => row.k.startsWith(scope + '/'))
        .map(({k,v}) => [k.slice(scope.length + 1), JSON.parse(v)]));
      if (scope === 'workflow') state.events = values.filter(row => row.k.startsWith('event/')).map(row => JSON.parse(row.v));
      return state;
    },
  };
}
