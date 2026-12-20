import { eq, sql } from 'drizzle-orm';
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { drizzle } from 'drizzle-orm/sqlite-proxy';
import { chunks, fieldStore, transaction } from './common.mjs';

const entries = sqliteTable('entries', { k: text().primaryKey(), v: text().notNull() });
const todos = sqliteTable('todos', {
  id: text().primaryKey(), title: text().notNull(), done: integer({ mode: 'boolean' }).notNull(), userId: text().notNull(),
  tags: text({ mode: 'json' }).notNull(), priority: integer().notNull(), createdAt: integer().notNull(),
});

export async function create(db) {
  const orm = drizzle(async (query, params, method) => {
    if (method === 'run') { await db.run(query, params, false); return { rows: [] }; }
    const { values } = await db.query(query, params);
    return { rows: values.map(Object.values) };
  });
  return fieldStore(db, {
    put: (rows) => orm.insert(entries).values(rows).onConflictDoUpdate({ target: entries.k, set: { v: sql`excluded.v` } }).run(),
    addTodos: (rows) => transaction(db, async () => { for (const part of chunks(rows)) await orm.insert(todos).values(part).run(); }),
    setDone: (id, done) => orm.update(todos).set({ done }).where(eq(todos.id, id)).run(),
    allTodos: () => orm.select().from(todos).all(),
  });
}
