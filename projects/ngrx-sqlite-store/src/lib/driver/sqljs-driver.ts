import type { Database, InitSqlJsStatic, SqlJsStatic } from 'sql.js';

import { WriteQueue } from '../storage/write-queue';
import type { Row, SqlDriver, SqlValue } from './sql-driver';

export interface SqlJsDriverOptions {
  sqlJs?: () => Promise<SqlJsStatic>;
  data?: Uint8Array;
  locateFile?: (file: string) => string;
}

/** SQLite in WASM. Browser apps must serve the WASM file and supply locateFile. */
export class SqlJsDriver implements SqlDriver {
  private db?: Database;
  private readonly lifecycle = new WriteQueue();
  private opening?: Promise<void>;

  constructor(private readonly options: SqlJsDriverOptions = {}) {}

  open(): Promise<void> {
    if (this.opening) return this.opening;
    const attempt = this.lifecycle.enqueue(async () => {
      try {
        if (this.db) return;
        const sql = this.options.sqlJs ? await this.options.sqlJs() : await this.loadSqlJs();
        this.db = new sql.Database(this.options.data);
      } finally {
        // A queued close followed by another open may already own the next attempt.
        if (this.opening === attempt) this.opening = undefined;
      }
    });
    this.opening = attempt;
    return attempt;
  }

  close(): Promise<void> {
    this.opening = undefined;
    return this.lifecycle.enqueue(async () => {
      this.db?.close();
      this.db = undefined;
    });
  }

  async exec(sql: string): Promise<void> {
    this.database.exec(sql);
  }

  async run(sql: string, params: SqlValue[] = []): Promise<{ changes: number; lastId?: number }> {
    const db = this.database;
    const statement = db.prepare(sql);
    try {
      statement.bind(params);
      while (statement.step()) {
        /* Drain statements with RETURNING clauses. */
      }
    } finally {
      statement.free();
    }
    const changes = db.getRowsModified();
    const [row] = await this.query<{ lastId: number }>('SELECT last_insert_rowid() AS lastId');
    return { changes, lastId: row.lastId };
  }

  async query<R = Row>(sql: string, params: SqlValue[] = []): Promise<R[]> {
    const statement = this.database.prepare(sql);
    try {
      statement.bind(params);
      const rows: R[] = [];
      while (statement.step()) rows.push(statement.getAsObject() as R);
      return rows;
    } finally {
      statement.free();
    }
  }

  async batch(
    statements: { sql: string; params?: SqlValue[] }[],
    opts: { transaction: boolean },
  ): Promise<void> {
    const db = this.database;
    if (opts.transaction) db.exec('BEGIN IMMEDIATE');
    try {
      for (const { sql, params = [] } of statements) {
        const statement = db.prepare(sql);
        try {
          statement.bind(params);
          while (statement.step()) {
            /* Drain without a lastId query. */
          }
        } finally {
          statement.free();
        }
      }
      if (opts.transaction) db.exec('COMMIT');
    } catch (error) {
      if (opts.transaction) {
        try {
          await this.rollback();
        } catch (rollbackError) {
          throw new AggregateError([error, rollbackError], 'Transaction and rollback failed');
        }
      }
      throw error;
    }
  }

  begin(): Promise<void> {
    return this.exec('BEGIN IMMEDIATE');
  }
  commit(): Promise<void> {
    return this.exec('COMMIT');
  }
  async rollback(): Promise<void> {
    try {
      await this.exec('ROLLBACK');
    } catch (error) {
      // INSERT OR ROLLBACK and RAISE(ROLLBACK, ...) can already have ended the transaction.
      if (error instanceof Error && error.message === 'cannot rollback - no transaction is active')
        return;
      throw error;
    }
  }

  export(): Uint8Array {
    return this.database.export();
  }

  private get database(): Database {
    if (!this.db) throw new Error('SqlJsDriver is not open');
    return this.db;
  }

  private async loadSqlJs(): Promise<SqlJsStatic> {
    // Keep Node builtins out of browser bundles. Native require also bypasses
    // Angular's browser-conditioned sql.js bundle when running under jsdom.
    const node = (
      globalThis as typeof globalThis & {
        process?: {
          getBuiltinModule?: (name: string) => {
            createRequire: (url: string) => {
              (name: string): InitSqlJsStatic;
              resolve: (name: string) => string;
            };
          };
        };
      }
    ).process;
    if (node?.getBuiltinModule) {
      const require = node.getBuiltinModule('module').createRequire(import.meta.url);
      return require('sql.js')({
        locateFile: this.options.locateFile ?? (() => require.resolve('sql.js/dist/sql-wasm.wasm')),
      });
    }
    const { default: initSqlJs } = await import('sql.js');
    return initSqlJs({ locateFile: this.options.locateFile });
  }
}
