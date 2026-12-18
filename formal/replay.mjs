import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { SqlJsDriver } from '../projects/ngrx-sqlite-store/src/lib/driver/sqljs-driver.ts';
import { StorageEngine } from '../projects/ngrx-sqlite-store/src/lib/storage/storage-engine.ts';

// Keep native execution ordered, but hold its first result until the JS producer
// blocks. No timer or device-speed assumption determines how many calls it issues.
export async function replay() {
  const peaks = [];
  for (const conflict of [false, true]) {
    const driver = new SqlJsDriver();
    const engine = new StorageEngine(driver);
    await engine.open();
    try {
      await driver.exec('CREATE TABLE items(id INTEGER PRIMARY KEY, body TEXT)');
      const { promise, resolve } = Promise.withResolvers();
      let tail = promise;
      let outstanding = 0;
      let peak = 0;
      const sentIds = [];
      const events = [];
      const batch = driver.batch.bind(driver);
      driver.pipelined = true;
      driver.batch = (statements, options) => {
        assert.equal(options.transaction, false);
        assert.equal(statements.length, 1);
        const [{ sql, params }] = statements;
        const bytes = Buffer.byteLength(JSON.stringify([{ statement: sql, values: params }]));
        assert.ok(bytes <= 262144);
        sentIds.push(params[0]);
        peak = Math.max(peak, ++outstanding);
        const result = tail
          .then(async () => {
            // Leave later calls outstanding while the engine observes a rejected batch.
            await setImmediate();
            return batch(statements, options);
          })
          .finally(() => outstanding--);
        tail = result.catch(() => {});
        return result;
      };
      for (const method of ['commit', 'rollback']) {
        const original = driver[method].bind(driver);
        driver[method] = async () => {
          events.push([method, outstanding]);
          await original();
          events.push([method + ' resolved', outstanding]);
        };
      }
      engine.changes$.subscribe(() => events.push(['notify', outstanding]));
      const writing = engine.transaction(async (tx) => {
        tx.changes.add('items');
        tx.afterCommit(() => events.push(['callback', outstanding]));
        // Four individually legal writes force three flushes before the final drain.
        const payload = 'x'.repeat(150_000);
        for (const id of [1, conflict ? 1 : 2, 3, 4]) {
          await tx.write('INSERT INTO items VALUES (?, ?)', [id, payload]);
        }
      });
      const outcome = Promise.allSettled([writing]);
      await setImmediate();
      const blocked = outstanding;
      resolve();
      const [result] = await outcome;
      if (conflict) {
        assert.equal(result.status, 'rejected');
        assert.match(result.reason.message, /UNIQUE constraint failed/);
      } else if (result.status === 'rejected') throw result.reason;
      assert.deepEqual(
        events,
        conflict
          ? [
              ['rollback', 0],
              ['rollback resolved', 0],
            ]
          : [
              ['commit', 0],
              ['commit resolved', 0],
              ['notify', 0],
              ['callback', 0],
            ],
      );
      assert.deepEqual(
        await driver.query('SELECT id FROM items ORDER BY id'),
        conflict ? [] : [1, 2, 3, 4].map((id) => ({ id })),
      );
      assert.deepEqual(sentIds, conflict ? [1, 1, 3] : [1, 2, 3, 4]);
      assert.equal(blocked, 2, 'Expected exactly two sends while the driver is blocked');
      assert.equal(peak, 2, 'Expected exactly two outstanding requests at peak');
      console.log(conflict ? 'Rollback' : 'Commit', { blocked, peak, sentIds, events });
      peaks.push(peak);
    } finally {
      await engine.close();
    }
  }
  return Math.max(...peaks);
}
