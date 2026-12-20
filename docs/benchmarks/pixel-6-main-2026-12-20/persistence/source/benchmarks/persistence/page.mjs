import '@angular/compiler';
import { SQLiteConnection, SQLiteDBConnection } from '../../node_modules/@capacitor-community/sqlite/dist/esm/definitions.js';
import { readSubtree } from '../../projects/ngrx-sqlite-store/src/lib/schema/node-reader.ts';
import {
  initialFlat, flatKey, FlatActions, WorkflowActions, initialWorkflow, FIELD_PATHS, setIn,
} from '../../projects/harness/src/app/state/shapes.ts';
import { publish, repository } from './storage.mjs';

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const check = (ok, message) => { if (!ok) throw Error(message); };
const canonical = value => JSON.stringify(value, (_, v) =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);

function visible(id, expected) {
  const el = document.querySelector('[data-testid="' + id + '"]');
  check(el && el.textContent.trim() !== expected, 'Invalid initial DOM for ' + id);
  return new Promise((resolve, reject) => {
    const observer = new MutationObserver(() => {
      if (el.textContent.trim() === expected) {
        observer.disconnect();
        clearTimeout(timer);
        resolve(performance.now());
      }
    });
    const timer = setTimeout(() => {
      observer.disconnect();
      reject(Error('No DOM update for ' + id + ' to ' + expected));
    }, 10000);
    observer.observe(el, { childList: true, subtree: true, characterData: true });
  });
}

function instrument(cap) {
  const original = cap.nativePromise;
  let current;
  cap.nativePromise = function(plugin, method, options) {
    const samples = current;
    if (!samples || plugin !== 'CapacitorSQLite') return original.apply(this, arguments);
    const call = { method, start: performance.now() };
    samples.push(call);
    return original.apply(this, arguments).then(result => {
      call.end = performance.now();
      if (result?.changes?.changes != null) call.changes = result.changes.changes;
      return result;
    });
  };
  return {
    start(calls) { current = calls; },
    end() { current = undefined; },
    restore() { cap.nativePromise = original; },
  };
}

async function connect(arm) {
  if (arm === 'classic') return {};
  const cap = window.Capacitor;
  check(cap.getPlatform() === 'android', 'Android required');
  const plugin = new Proxy({}, { get: (_, method) =>
    options => cap.nativePromise('CapacitorSQLite', method, options) });
  const hybrid = arm === 'sqlite';
  const db = hybrid ? new SQLiteDBConnection('ngrx-harness', false, plugin)
    : await new SQLiteConnection(plugin).createConnection('comparison', false, 'no-encryption', 1, false);
  if (!hybrid) {
    await db.open();
    await db.query('PRAGMA journal_mode=WAL');
    await db.query('PRAGMA cache_size=-512');
  }
  const settings = {};
  for (const name of ['journal_mode', 'synchronous', 'cache_size']) {
    settings[name] = Object.values((await db.query('PRAGMA ' + name)).values[0])[0];
  }
  check(settings.journal_mode === 'wal' && settings.synchronous === 1 && settings.cache_size === -512,
    'Unexpected pragmas ' + JSON.stringify(settings));
  const store = hybrid ? undefined : await repository(arm, db);
  return { db, store, settings };
}

export async function run({arm, scope, size, smoke}) {
  const h = window.__harness;
  check(h.impl === (arm === 'sqlite' ? 'sqlite' : 'classic'), 'Wrong harness');
  let state = scope === 'flat' ? initialFlat(size) : scope === 'workflow' ? initialWorkflow() : {benchmarkCount:0};
  const { db, store, settings } = await connect(arm);
  await store?.seed(scope, state);
  const samples = window.comparisonSamples = [];
  const timings = instrument(window.Capacitor);
  const target = flatKey(1);
  async function action(op, i) {
    const value = op + '-' + i;
    let action, id, expected = value, keys, events, next;
    if (scope === 'flat') {
      id = 'flat-target';
      if (op === 'single') {
        action = FlatActions.keySet({key:target, value});
        keys = [target];
        next = () => ({ ...state, [target]: value });
      } else if (op === 'ten') {
        const patch = Object.fromEntries(Array.from({length:10}, (_, j) =>
          [flatKey(j+1), j ? value+'-'+j : value]));
        action = FlatActions.keysSet({patch});
        keys = Object.keys(patch);
        next = () => ({...state, ...patch});
      } else {
        const profile = initialFlat(size);
        for (let j=0;j<Math.max(1,Math.round(size/100));j++)
          profile[flatKey((1+j*97)%size)] = value + '-' + j;
        profile[target] = value;
        action = FlatActions.replaced({profile});
        next = () => profile;
      }
    } else if (op === 'append100') {
      id = 'wf-events';
      events = Array.from({length:100}, (_, j) => ({id: value+'-'+j, type:'tick', at: 1800000000000+i*100+j}));
      expected = String(state.events.length + events.length);
      action = WorkflowActions.eventsAppended({events});
      keys = ['events'];
      next = () => ({...state,events:[...state.events,...events]});
    } else if (op === 'reset') {
      id = 'wf-d1';
      expected = 'Ada Lovelace';
      action = WorkflowActions.formReset();
      keys = ['form','validation'];
      next = () => {
        const {form, validation} = initialWorkflow();
        return {...state, form, validation};
      };
    } else if (op === 'tick') {
      keys = ['benchmarkCount'];
      next = () => ({benchmarkCount:state.benchmarkCount+1});
    } else {
      const depth = op === 'dirty' ? 'd1' : op;
      id = 'wf-'+depth;
      const path = FIELD_PATHS[depth];
      action = WorkflowActions.fieldEdited({path,value});
      keys = ['form'];
      next = () => ({...state, form:setIn(state.form,path,value)});
    }

    const sample = {op, i, calls:[]};
    samples.push(sample);
    const done = id && visible(id, expected);
    let updated, endpoint;
    const dispatch = () => {
      if (op === 'tick') endpoint = h.benchEmit(1).then(() => performance.now());
      else h.dispatch(action);
    };
    timings.start(sample.calls);
    const start = performance.now();
    if (store) {
      updated = next();
      keys ??= Object.keys(updated).filter(k => state[k] !== updated[k]);
      await publish(() => store.write(scope, updated, keys, events), dispatch);
    } else dispatch();
    const end = await (done || endpoint);
    timings.end();
    sample.ms = end-start;
    state = updated ?? next();
    await h.settle();
    for (const call of sample.calls) {
      check(call.end !== undefined && call.end <= end, 'Unfinished native operation');
      call.ms = call.end-call.start;
      call.offset = call.start-start;
      delete call.start;
      delete call.end;
    }
    if (arm !== 'classic') {
      const writes = sample.calls.filter(c => ['executeSet','run','execute'].includes(c.method));
      check(writes.length > 0, 'No native write ' + op);
      if (store) check(writes.length === 1 && writes[0].changes === (arm === 'ionic' ? 1 : events?.length ?? keys.length),
        'Wrong row count ' + JSON.stringify(writes));
    }
    if (op !== 'tick') await delay(15);
  }
  try {
    const tasks = scope === 'flat' ? {single:30,ten:20,replace:20}
      : scope === 'workflow' ? {d1:30,d4:30,d10:30,reset:10,append100:10} : {tick:200};
    for (const [op,n] of Object.entries(tasks)) for (let i=0;i<(smoke ? 2 : n);i++) {
      if (op === 'reset') await action('dirty',i);
      await action(op,i);
    }
    if (db) {
      check(!(await db.isTransactionActive()).result, 'Transaction still active');
      if (store) { await db.close(); await db.open(); }
      const actual = store ? await store.read(scope) : await readSubtree({
        query: async (sql, params) => (await db.query(sql, params)).values,
      }, scope);
      const data = !store && scope === 'ui' ? {benchmarkCount:actual.benchmarkCount} : actual;
      check(canonical(data) === canonical(state), 'SQLite readback mismatch ' + scope + ' ' +
        canonical(data)?.slice(0,120) + ' expected ' + canonical(state).slice(0,120));
      if (store) await db.close();
    }
    return {arm, scope, size, settings, verified:db ? (store ? 'reopened' : 'committed') : 'UI', samples};
  } finally { timings.restore(); }
}
