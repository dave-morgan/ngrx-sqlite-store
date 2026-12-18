import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAction } from '@ngrx/store';
import { SqlJsDriver } from '../driver/sqljs-driver';
import { BATCH_BYTE_BUDGET, statementByteLength } from '../driver/batch-budget';
import { createReducer, onState, runHandlers } from '../reducer/reducer';
import { StoreTx } from '../reducer/store-tx';
import { shareKnown } from '../selectors/share-known';
import { StorageEngine } from '../storage/storage-engine';
import { brandEntityState } from './entity-brand';
import { getEntityOrder } from './entity-order';
import { getNodeMeta } from './meta';
import { SCHEMA_MIGRATIONS } from './migrations';
import { NodeStore } from './node-store';
import { StoragePolicy } from './policy';
import { RowWriter } from './row-writer';

describe('whole-feature reducers and array growth', () => {
  const driver = new SqlJsDriver();
  const engine = new StorageEngine(driver, { migrations: SCHEMA_MIGRATIONS });
  const nodes = new NodeStore(new StoragePolicy({ rowCap: 128 }));
  beforeEach(async () => engine.open());
  afterEach(async () => { vi.restoreAllMocks(); await engine.close(); });
  const seed = (state: object) => engine.transaction(sql => nodes.write(sql, 'f', state, sql.changes));
  const read = () => engine.read(sql => nodes.read(sql, 'f'));

  it('accounts exactly for escaped bytes across split batches and changed bindings', async () => {
    const parent = 'f/é🙂"\\';
    const text = '雪"\\\n'.repeat(80);
    const rows = Array.from({ length: 500 }, (_, i) => ({
      path: parent + '/#' + i, parent, kind: 4, pos: i + 1, value: JSON.stringify({ i, text }),
    }));
    const batch = vi.spyOn(driver, 'batch');
    await engine.transaction(async sql => {
      const writer = new RowWriter(sql, sql.changes, 1_048_576);
      for (const row of rows) writer.insertNode(row);
      await writer.flush();
    });
    const calls = batch.mock.calls;
    batch.mockRestore();
    expect(calls.length).toBeGreaterThan(1);
    const size = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).length;
    for (const [items] of calls) {
      expect(size(items.map(({ sql, params }) => ({ statement: sql, values: params })))).toBeLessThanOrEqual(BATCH_BYTE_BUDGET);
      for (const { sql, params } of items) {
        const values = params!;
        for (const statement of [sql, sql + ' '])
          expect(statementByteLength(statement, values)).toBe(size({ statement, values }));
        values[0] = 'other';
        expect(statementByteLength(sql, values)).toBe(size({ statement: sql, values }));
        values.pop();
        expect(statementByteLength(sql, values)).toBe(size({ statement: sql, values }));
      }
    }
    expect(await driver.query('SELECT * FROM nss_node ORDER BY pos')).toEqual(rows);
  });

  it('preserves sibling rows, mixed parents and arbitrary paths', async () => {
    const parent = 'f/a~1b~0é"\\';
    for (const mixed of [false, true]) {
      const rows = Array.from({ length: 100 }, (_, i) => ({
        parent: mixed && !i ? 'elsewhere' : parent,
        path: mixed && i === 1 ? 'other' : parent + '/#' + (mixed ? 'b' : 'a') + i,
        pos: i + (mixed ? 100 : 0) + 0.25, kind: 4, value: JSON.stringify({ i, text: '🙂"\n' }),
      }));
      const batch = vi.spyOn(driver, 'batch');
      await engine.transaction(async sql => {
        const writer = new RowWriter(sql, sql.changes, 1_048_576);
        for (const row of rows) writer.insertNode(row);
        await writer.flush();
      });
      const statements = batch.mock.calls.flatMap(([items]) => items);
      batch.mockRestore();
      expect(await driver.query('SELECT * FROM nss_node WHERE pos >= ? ORDER BY pos', [mixed ? 100 : 0])).toEqual(rows);
      expect(statements).toHaveLength(1);
    }
  });

  it('loads complete reset input in one result, including chunks, typed ids and escaped keys', async () => {
    const text = 'a/b~'.repeat(150);
    const state = {
      form: { name: 'dirty', ...Object.fromEntries(Array.from({length: 50}, (_, i) => ['k'+i, i])) },
      validation: { a: null }, events: [{ id: 1 }, { id: 2 }], missing: null,
      drafts: brandEntityState({ ids: [1, 'a/b'], entities: { 1: { text }, 'a/b': { ok: true } } }),
      ['__proto__']: { 'x~/': text },
    };
    await seed(state);
    const reset = createAction('reset');
    const reducer = createReducer(state, onState(reset, (s: typeof state) => {
      expect(s).toEqual(state);
      expect(Object.keys(s)).toEqual(Object.keys(state));
      return { ...s, form: { ...s.form, name: 'clean' } };
    }));
    const query = vi.spyOn(driver, 'query');
    await engine.transaction(sql => runHandlers(reducer, new StoreTx<typeof state>('f', nodes, sql, sql.changes), reset()));
    const responses = await Promise.all(query.mock.results.map(x => x.value));
    query.mockRestore();
    expect(await read()).toEqual({ ...state, form: { ...state.form, name: 'clean' } });
    expect(responses).toHaveLength(1);
    expect(responses[0].length).toBeGreaterThan(50);
  });

  it('appends 100 events and keeps prior IDs, positions and view identity', async () => {
    await seed({ events: Array.from({length: 1200}, (_, id) => ({ id })) });
    const { events } = await read() as { events: { id: number }[] };
    const old = getNodeMeta(events)!;
    const ids = old.elementIds!.slice();
    const positions = ids.map(id => old.childPos!.get(id));
    const next = [...events, ...Array.from({length:100}, (_, i) => ({ id: i+1200 }))];
    await engine.transaction(sql => nodes.diffWrite(sql, 'f/events', events, next, sql.changes));
    const result = shareKnown(events, next, new Set(['f/events']), 'f/events') as typeof events;
    expect(result).toEqual(next);
    expect(result[1199]).toBe(events[1199]);
    expect(Object.isFrozen(result[1299])).toBe(true);
    expect(Object.isFrozen(result)).toBe(true);
    expect(getNodeMeta(result)!.elementIds!.slice(0, 1200)).toEqual(ids);
    expect(ids.map(id => getNodeMeta(result)!.childPos!.get(id))).toEqual(positions);
    expect(old.elementIds).toEqual(ids);
    expect(old.childPos!.size).toBe(1200);
    expect(await read()).toEqual({ events: next });
  });

  it('reads its own writes, preserves entity sort keys and rolls back a failed reset', async () => {
    const drafts = brandEntityState({ ids: [1, 2], entities: { 1: true, 2: false } });
    await seed({ form: { name: 'draft' }, drafts });
    await engine.transaction(async sql => {
      await sql.run("UPDATE nss_entity SET sortkey = CASE id WHEN 'n:1' THEN 'z' ELSE 'a' END");
    });
    const saved = await read();
    await expect(engine.transaction(async sql => {
      const tx = new StoreTx('f', nodes, sql, sql.changes);
      await tx.set('form', { name: 'changed' });
      const state = await tx.get<{ form: { name: string }; drafts: typeof drafts }>();
      expect(state.form.name).toBe('changed');
      expect(state.drafts.ids).toEqual([2, 1]);
      expect(getEntityOrder(state.drafts)?.keys.get('n:1')).toBe('z');
      await tx.set('', { ...state, form: { name: 'reset' } });
      throw Error('cancel reset');
    })).rejects.toThrow('cancel reset');
    expect(await read()).toEqual(saved);
  });

  it('renormalises exhausted positions and falls back for reordered growth with duplicates', async () => {
    await seed({ events: [1, 1, 2] });
    await engine.transaction(async sql => {
      await sql.run("UPDATE nss_node SET pos = 1e18 WHERE parent = 'f/events' AND pos = 3");
    });
    const { events } = await read() as { events: number[] };
    const next = [...events, 3];
    await engine.transaction(sql => nodes.diffWrite(sql, 'f/events', events, next, sql.changes));
    expect([...getNodeMeta(next)!.childPos!.values()]).toEqual([1, 2, 3, 4]);
    expect(await read()).toEqual({ events: next });
    const reordered = [2, 1, 3, 1, 4];
    await engine.transaction(sql => nodes.diffWrite(sql, 'f/events', next, reordered, sql.changes));
    expect(await read()).toEqual({ events: reordered });
    expect(shareKnown(next, reordered, new Set(['f/events']), 'f/events')).toEqual(reordered);
  });

  it('rejects invalid tails after an unchanged prefix and preserves the prior data', async () => {
    await seed({ events: [1, 2, 3] });
    const { events } = await read() as { events: number[] };
    const cycle: unknown[] = [];
    cycle.push(cycle);
    for (const bad of [NaN, new Date(), () => 1, cycle, undefined]) {
      const next = [...events, 4, bad];
      await expect(engine.transaction(sql => nodes.diffWrite(sql, 'f/events', events, next, sql.changes)))
        .rejects.toThrow('f/events/4');
    }
    expect(await read()).toEqual({ events });
  });
});
