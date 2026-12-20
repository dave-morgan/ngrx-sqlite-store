// Runs in the WebView: change feature state and time it until the page shows the change.
// SQL variants save first and then dispatch to classic NgRx, as an app without this store would.
import '@angular/compiler';
import { readSubtree } from '../../projects/ngrx-sqlite-store/src/lib/schema/node-reader.ts';
import { FIELD_PATHS, FlatActions, WorkflowActions, flatKey, initialFlat, initialWorkflow, setIn } from '../../projects/harness/src/app/state/shapes.ts';
import { canonical, check, connect, delay, instrument, pragmas, seen, text } from './native.mjs';

export async function run({ scope, size, ops }) {
  const harness = window.__harness;
  let state = scope === 'flat' ? initialFlat(size) : scope === 'workflow' ? initialWorkflow() : { benchmarkCount: 0 };
  const { db, store } = await connect(true);
  await store?.seed(scope, state);
  const calls = instrument(), samples = [], key = flatKey(1);

  /** One change: the action, the next state, the changed keys and what the page will show. */
  function describe(op, i) {
    const value = `${op}-${i}`;
    if (op === 'single')
      return { id: 'flat-target', shows: value, action: FlatActions.keySet({ key, value }), keys: [key], next: () => ({ ...state, [key]: value }) };
    if (op === 'ten') {
      const patch = Object.fromEntries(Array.from({ length: 10 }, (_, j) => [flatKey(j + 1), j ? `${value}-${j}` : value]));
      return { id: 'flat-target', shows: value, action: FlatActions.keysSet({ patch }), keys: Object.keys(patch), next: () => ({ ...state, ...patch }) };
    }
    if (op === 'replace') {
      const profile = initialFlat(size);
      for (let j = 0; j < Math.max(1, Math.round(size / 100)); j++) profile[flatKey((1 + j * 97) % size)] = `${value}-${j}`;
      profile[key] = value;
      return { id: 'flat-target', shows: value, action: FlatActions.replaced({ profile }), next: () => profile };
    }
    if (op === 'append100') {
      const events = Array.from({ length: 100 }, (_, j) => ({ id: `${value}-${j}`, type: 'tick', at: 1800000000000 + i * 100 + j }));
      return { id: 'wf-events', shows: String(state.events.length + 100), action: WorkflowActions.eventsAppended({ events }), keys: ['events'], events,
        next: () => ({ ...state, events: [...state.events, ...events] }) };
    }
    if (op === 'step')
      return { id: 'wf-step', shows: String(i + 2), action: WorkflowActions.stepChanged({ step: i + 2 }), keys: ['step'], next: () => ({ ...state, step: i + 2 }) };
    if (op === 'reset')
      return { id: 'wf-d1', shows: 'Ada Lovelace', action: WorkflowActions.formReset(), keys: ['form', 'validation'],
        next: () => { const { form, validation } = initialWorkflow(); return { ...state, form, validation }; } };
    if (op === 'tick') return { keys: ['benchmarkCount'], next: () => ({ benchmarkCount: state.benchmarkCount + 1 }) };
    const depth = op === 'dirty' ? 'd1' : op, path = FIELD_PATHS[depth];
    return { id: 'wf-' + depth, shows: value, action: WorkflowActions.fieldEdited({ path, value }), keys: ['form'],
      next: () => ({ ...state, form: setIn(state.form, path, value) }) };
  }

  async function change(op, i) {
    const { id, shows, action, keys, events, next } = describe(op, i);
    check(!id || text(id) !== shows, 'Nothing would change: ' + op);
    const shown = id && seen(() => text(id) === shows, op, 20_000);
    let emitted, updated;
    calls.start();
    const start = performance.now();
    if (store) {
      updated = next();
      await store.write(scope, updated, keys ?? Object.keys(updated).filter((k) => state[k] !== updated[k]), events);
    }
    if (id) harness.dispatch(action);
    else emitted = harness.benchEmit(1).then(() => performance.now());
    const end = await (shown ?? emitted);
    samples.push({ op, i, ms: end - start, ...calls.end(end) });
    state = updated ?? next();
    await harness.settle();
    if (op !== 'tick') await delay(15);
  }

  try {
    for (const [op, n] of Object.entries(ops)) for (let i = 0; i < n; i++) {
      if (op === 'reset') await change('dirty', i);
      await change(op, i);
    }
    const settings = await pragmas(db);
    if (db) {
      check(!(await db.isTransactionActive()).result, 'Transaction still open');
      if (store) { await db.close(); await db.open(); }
      let saved = store ? await store.read(scope)
        : await readSubtree({ query: async (sql, params) => (await db.query(sql, params)).values }, scope);
      if (!store && scope === 'ui') saved = { benchmarkCount: saved.benchmarkCount };
      check(canonical(saved) === canonical(state), 'Saved state differs: ' + scope);
    }
    return { settings, verified: true, samples };
  } finally { calls.restore(); }
}
