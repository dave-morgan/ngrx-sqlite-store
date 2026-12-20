import 'reflect-metadata';
import { DataSource, EntitySchema } from 'typeorm';
import { chunks, fieldStore, transaction } from './common.mjs';

const Entries = new EntitySchema({ name: 'entries', columns: { k: { type: 'text', primary: true }, v: { type: 'text' } } });
const Todos = new EntitySchema({ name: 'todos', columns: {
  id: { type: 'text', primary: true }, title: { type: 'text' }, done: { type: 'boolean' }, userId: { type: 'text' },
  tags: { type: 'simple-json' }, priority: { type: 'integer' }, createdAt: { type: 'integer' },
} });

export async function create(db) {
  // Borrow the open native handle, so every variant uses the same pragmas.
  const connection = Object.create(db);
  connection.open = async () => {};
  const source = await new DataSource({ type: 'capacitor', driver: { createConnection: async () => connection },
    database: 'comparison', entities: [Entries, Todos], synchronize: false }).initialize();
  const entries = source.getRepository(Entries), todos = source.getRepository(Todos);
  return fieldStore(db, {
    put: (rows) => entries.upsert(rows, ['k']),
    addTodos: (rows) => transaction(db, async () => { for (const part of chunks(rows)) await todos.insert(part); }),
    setDone: (id, done) => todos.update({ id }, { done }),
    allTodos: () => todos.find(),
  });
}
