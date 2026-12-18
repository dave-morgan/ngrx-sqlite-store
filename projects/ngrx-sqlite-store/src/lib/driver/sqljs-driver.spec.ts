import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SqlJsDriver } from './sqljs-driver';

describe('SqlJsDriver', () => {
  let driver: SqlJsDriver;
  beforeEach(async () => {
    driver = new SqlJsDriver();
    await driver.open();
    await driver.exec(
      'CREATE TABLE test (id INTEGER PRIMARY KEY, name TEXT, data BLOB, optional TEXT)',
    );
  });
  afterEach(async () => {
    await driver.close();
  });

  it('shares one initialization failure across overlapping opens and permits a later retry', async () => {
    const failure = new Error('WASM unavailable');
    const sqlJs = vi.fn(async () => {
      throw failure;
    });
    const unavailable = new SqlJsDriver({ sqlJs });
    const results = await Promise.allSettled([unavailable.open(), unavailable.open()]);
    expect(results).toEqual([
      { status: 'rejected', reason: failure },
      { status: 'rejected', reason: failure },
    ]);
    expect(sqlJs).toHaveBeenCalledTimes(1);
    await expect(unavailable.open()).rejects.toBe(failure);
    expect(sqlJs).toHaveBeenCalledTimes(2);
    await unavailable.close();
  });

  it('closes a database even when close is requested while WASM is loading', async () => {
    await driver.close();
    const opening = driver.open();
    const closing = driver.close();
    await Promise.all([opening, closing]);
    await expect(driver.query('SELECT 1')).rejects.toThrow('not open');
    await driver.open();
    expect(await driver.query('SELECT 1 AS value')).toEqual([{ value: 1 }]);
  });

  it('honors an open requested after a pending close', async () => {
    await driver.close();
    await Promise.all([driver.open(), driver.close(), driver.open()]);
    expect(await driver.query('SELECT 1 AS value')).toEqual([{ value: 1 }]);
  });

  it('performs parameterized CRUD and returns changes and lastId', async () => {
    const bytes = new Uint8Array([0, 128, 255]);
    expect(
      await driver.run('INSERT INTO test(name, data, optional) VALUES (?, ?, ?)', [
        "a' quote",
        bytes,
        null,
      ]),
    ).toEqual({ changes: 1, lastId: 1 });
    expect(await driver.query('SELECT * FROM test WHERE id = ?', [1])).toEqual([
      { id: 1, name: "a' quote", data: bytes, optional: null },
    ]);
    expect(
      (await driver.run('UPDATE test SET name = ? WHERE id = ?', ['updated', 1])).changes,
    ).toBe(1);
    expect(await driver.query<{ name: string }>('SELECT name FROM test')).toEqual([
      { name: 'updated' },
    ]);
    expect((await driver.run('DELETE FROM test WHERE id = ?', [1])).changes).toBe(1);
    expect(await driver.query('SELECT * FROM test')).toEqual([]);
  });

  it('rolls back and commits explicit transactions', async () => {
    await driver.begin();
    await driver.run('INSERT INTO test(name) VALUES (?)', ['rollback']);
    await driver.rollback();
    expect(await driver.query('SELECT * FROM test')).toEqual([]);
    await driver.begin();
    await driver.run('INSERT INTO test(name) VALUES (?)', ['commit']);
    await driver.commit();
    expect(await driver.query('SELECT name FROM test')).toEqual([{ name: 'commit' }]);
  });

  it('retains both failures if a batch and its rollback fail', async () => {
    const failure = new Error('rollback I/O failure');
    vi.spyOn(driver, 'rollback').mockRejectedValueOnce(failure);
    await expect(
      driver.batch([{ sql: 'INSERT INTO missing_table DEFAULT VALUES' }], { transaction: true }),
    ).rejects.toMatchObject({
      errors: [expect.objectContaining({ message: 'no such table: missing_table' }), failure],
    });
  });

  it('exports data and opens it in another instance', async () => {
    await driver.run('INSERT INTO test(name) VALUES (?)', ['saved']);
    const restored = new SqlJsDriver({ data: driver.export() });
    await restored.open();
    try {
      expect(await restored.query('SELECT name FROM test')).toEqual([{ name: 'saved' }]);
    } finally {
      await restored.close();
    }
  });

  it('frees statements after errors so the database stays usable', async () => {
    await expect(driver.run('INSERT INTO test(id) VALUES (?)', [1])).resolves.toMatchObject({
      changes: 1,
    });
    await expect(driver.run('INSERT INTO test(id) VALUES (?)', [1])).rejects.toThrow();
    expect(await driver.query('SELECT id FROM test')).toEqual([{ id: 1 }]);
  });

  it('rejects operations on a closed connection', async () => {
    await driver.close();
    await expect(driver.query('SELECT 1')).rejects.toThrow('not open');
    expect(() => driver.export()).toThrow('not open');
  });
});
