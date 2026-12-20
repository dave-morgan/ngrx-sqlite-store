// What every SQL variant shares: one schema, one JSON value per changed field, one bulk chunk size.
export const DDL = `CREATE TABLE entries(k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE todos(id TEXT PRIMARY KEY, title TEXT NOT NULL, done INTEGER NOT NULL, userId TEXT NOT NULL,
  tags TEXT NOT NULL, priority INTEGER NOT NULL, createdAt INTEGER NOT NULL);`;
export const CHUNK = 1000;

export function chunks(rows, size = CHUNK) {
  const out = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}

export async function transaction(db, work) {
  await db.beginTransaction();
  try { await work(); } catch (error) { await db.rollbackTransaction(); throw error; }
  await db.commitTransaction();
}

/** `sql` supplies put, addTodos, setDone and allTodos; this maps feature state onto entries rows. */
export function fieldStore(db, sql) {
  const fields = (scope, state, keys) => keys.map((key) => ({ k: `${scope}/${key}`, v: JSON.stringify(state[key]) }));
  return {
    addTodos: sql.addTodos, setDone: sql.setDone, allTodos: sql.allTodos,
    async seed(scope, state) {
      const keys = Object.keys(state).filter((k) => k !== 'events');
      for (const part of chunks(fields(scope, state, keys))) await (sql.append ?? sql.put)(part);
    },
    write(scope, state, keys, events) {
      if (!events) return sql.put(fields(scope, state, keys));
      const start = state.events.length - events.length;
      return (sql.append ?? sql.put)(events.map((event, i) => ({ k: 'event/' + String(start + i).padStart(9, '0'), v: JSON.stringify(event) })));
    },
    async read(scope) {
      const { values } = await db.query('SELECT k,v FROM entries ORDER BY k', []);
      const state = Object.fromEntries(values.filter((r) => r.k.startsWith(scope + '/'))
        .map(({ k, v }) => [k.slice(scope.length + 1), JSON.parse(v)]));
      if (scope === 'workflow') state.events = values.filter((r) => r.k.startsWith('event/')).map((r) => JSON.parse(r.v));
      return state;
    },
  };
}
