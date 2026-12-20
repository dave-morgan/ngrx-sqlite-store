// Runs in the WebView: load a list, toggle items, and reopen the saved list after a restart.
import { generateSeed } from '../../projects/harness/src/app/state/seed.ts';
import { canonical, check, connect, delay, hasStore, instrument, pragmas, seen, text } from './native.mjs';

const harness = window.__harness;
const total = (n) => () => new RegExp(`(^|\\D)${n} total`).test(text('todo-summary'));
const loaded = (data) => ({ type: '[Seed] Seed Loaded', data, version: 1 });
const target = (i) => 1 + (i % 10);
const row = (id) => document.querySelector(`[data-testid="todo-${id}"]`);
let store;

/** From having the items in memory to them being saved (if the variant saves) and on screen. */
export async function load(size) {
  const data = generateSeed(size);
  const connection = await connect(true);
  store = connection.store;
  const shown = seen(total(size), size + ' items');
  const start = performance.now();
  if (store) await store.addTodos(data.todos);
  harness.dispatch(loaded(data));
  const loadMs = (await shown) - start;
  await harness.settle();
  return { loadMs, settings: await pragmas(connection.db) };
}

export async function toggle(runs) {
  const calls = instrument(), samples = [];
  try {
    for (let i = 0; i < runs; i++) {
      const id = 't' + target(i), before = text('todo-summary');
      check(row(id), 'Missing row ' + id);
      const done = !row(id).classList.contains('done');
      const shown = seen(() => row(id)?.classList.contains('done') === done && text('todo-summary') !== before, 'toggle ' + id);
      calls.start();
      const start = performance.now();
      if (store) await store.setDone(id, done);
      harness.dispatch({ type: '[Todos] Todo Toggled', id });
      const end = await shown;
      samples.push({ op: 'toggle', i, ms: end - start, ...calls.end(end) });
      await harness.settle();
      await delay(20);
    }
  } finally { calls.restore(); }
  return samples;
}

/** After a restart: open the database, read the list into NgRx and show it. */
export async function reopen(size) {
  const { users, folders } = generateSeed(0);
  const shown = seen(total(size), size + ' reopened items');
  const start = performance.now();
  store = (await connect(false)).store;
  harness.dispatch(loaded({ todos: await store.allTodos(), users, folders }));
  const ms = (await shown) - start;
  await harness.settle();
  return ms;
}

/** Classic keeps nothing, so after a restart it shows freshly generated items. */
export async function verify(size, runs) {
  const { todos } = generateSeed(size);
  if (ARM !== 'classic') for (let i = 0; i < runs; i++) { const t = todos[target(i) - 1]; t.done = !t.done; }
  const summary = `${todos.filter((t) => !t.done).length} open · ${size} total`;
  await seen(() => text('todo-summary') === summary && row('t10'), 'saved totals ' + summary, 20_000);
  for (const t of todos.slice(0, 10)) check(row(t.id).classList.contains('done') === t.done, 'Wrong saved value ' + t.id);
  if (hasStore) check(canonical(await store.allTodos()) === canonical(todos), 'Saved list differs');
  return true;
}
