// Prisma has no Capacitor driver, so this connects its client to the plugin through the public
// driver-adapter interface. Queries are compiled by Prisma's WebAssembly query compiler.
import { ColumnTypeEnum } from '@prisma/driver-adapter-utils';
import { PrismaClient } from '../generated/client.ts';
import { fieldStore } from './common.mjs';

const info = { provider: 'sqlite', adapterName: 'capacitor-sqlite' };
const columnType = (value) => typeof value === 'string' ? ColumnTypeEnum.Text
  : Number.isInteger(value) ? (Math.abs(value) < 2 ** 31 ? ColumnTypeEnum.Int32 : ColumnTypeEnum.Double) : ColumnTypeEnum.Double;

function adapter(db) {
  const values = (args) => args.map((v) => (typeof v === 'boolean' ? +v : typeof v === 'bigint' ? Number(v) : v));
  const queryable = {
    ...info,
    async queryRaw({ sql, args }) {
      const rows = (await db.query(sql, values(args))).values ?? [];
      const columnNames = Object.keys(rows[0] ?? {});
      return { columnNames, columnTypes: columnNames.map((name) => columnType(rows[0][name])), rows: rows.map(Object.values) };
    },
    async executeRaw({ sql, args }) { return (await db.run(sql, values(args), false)).changes.changes; },
  };
  const connection = {
    ...queryable,
    executeScript: async (script) => { await db.execute(script); },
    getConnectionInfo: () => ({ maxBindValues: 7000, supportsRelationJoins: false }),
    async startTransaction() {
      await db.beginTransaction();
      return { ...queryable, options: { usePhantomQuery: true },
        commit: async () => { await db.commitTransaction(); }, rollback: async () => { await db.rollbackTransaction(); } };
    },
    dispose: async () => {},
  };
  return { ...info, connect: async () => connection };
}

export async function create(db) {
  const prisma = new PrismaClient({ adapter: adapter(db), transactionOptions: { timeout: 60_000 } });
  await prisma.$connect();
  const upsert = ({ k, v }) => prisma.entries.upsert({ where: { k }, create: { k, v }, update: { v } });
  return fieldStore(db, {
    // Prisma has no multi-row upsert, so several changed fields are a transaction of upserts.
    put: (rows) => rows.length === 1 ? upsert(rows[0]) : prisma.$transaction(rows.map(upsert)),
    append: (rows) => prisma.entries.createMany({ data: rows }),
    addTodos: (rows) => prisma.todos.createMany({ data: rows.map((t) => ({ ...t, tags: JSON.stringify(t.tags) })) }),
    setDone: (id, done) => prisma.todos.update({ where: { id }, data: { done } }),
    async allTodos() {
      const rows = await prisma.todos.findMany();
      for (const t of rows) t.tags = JSON.parse(t.tags);
      return rows;
    },
  });
}
