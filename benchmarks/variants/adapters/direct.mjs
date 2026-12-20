// Hand-written SQL: the reference for what SQLite itself costs, so it uses the fastest approach
// found on this plugin. Lists cross the native bridge as JSON text, not as one value per column.
import { chunks, fieldStore, transaction } from './common.mjs';

const PAGE = 5000; // about 1 MB of JSON; one Android query row cannot exceed about 2 MB

export async function create(db) {
  const exec = async (sql, params, rows) => {
    const { changes } = await db.run(sql, params, false);
    if (changes.changes !== rows) throw Error(`Wrote ${changes.changes} of ${rows} rows`);
  };
  return fieldStore(db, {
    put: (rows) => exec(`INSERT INTO entries(k,v) VALUES ${rows.map(() => '(?,?)').join(',')} ON CONFLICT(k) DO UPDATE SET v=excluded.v`,
      rows.flatMap(({ k, v }) => [k, v]), rows.length),
    addTodos: (todos) => transaction(db, async () => {
      for (const part of chunks(todos, PAGE))
        await exec(`INSERT INTO todos(id,title,done,userId,tags,priority,createdAt)
          SELECT value->>'id', value->>'title', value->>'done', value->>'userId', value->>'tags', value->>'priority', value->>'createdAt' FROM json_each(?)`,
        [JSON.stringify(part)], part.length);
    }),
    setDone: (id, done) => exec('UPDATE todos SET done=? WHERE id=?', [+done, id], 1),
    async allTodos() {
      const todos = [];
      for (let last = 0; last !== null;) {
        const { values: [page] } = await db.query(`SELECT max(rowid) AS last, json_group_array(json_object('id',id,'title',title,
          'done',json(iif(done,'true','false')),'userId',userId,'tags',json(tags),'priority',priority,'createdAt',createdAt)) AS rows
          FROM (SELECT rowid,* FROM todos WHERE rowid>? ORDER BY rowid LIMIT ${PAGE})`, [last]);
        const rows = JSON.parse(page.rows);
        for (const t of rows) todos.push(t);
        last = rows.length === PAGE ? page.last : null;
      }
      return todos;
    },
  });
}
