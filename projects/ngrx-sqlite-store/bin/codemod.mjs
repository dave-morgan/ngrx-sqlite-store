// Source edits made by `ngrx-sqlite-store init`. Pure functions: no file system, no process.
// The store binds to NgRx's own DI tokens, so only the APIs that must carry SQLite metadata move.
// `Store`, `createAction`, effects and test helpers keep importing from NgRx.

const MOVED = {
  '@ngrx/store': {
    to: 'ngrx-sqlite-store',
    names: new Map(
      [
        'provideStore', 'provideState', 'StoreModule', 'createReducer', 'createFeature', 'createSelector',
        'createFeatureSelector', 'createSelectorFactory', 'defaultMemoize', 'resultMemoize', 'select',
      ].map((name) => [name, name]),
      // `on` handlers receive a transaction here. `onState` keeps the classic (state, action) form.
    ).set('on', 'onState'),
  },
  '@ngrx/entity': {
    to: 'ngrx-sqlite-store/entity',
    // The EntityAdapter type stays: a plain `EntityAdapter<T>` annotation only accepts NgRx's id typing.
    names: new Map([['createEntityAdapter', 'createEntityAdapter']]),
  },
};

/**
 * @returns {{ text: string, changed: boolean, wired: boolean, warnings: string[] }}
 * `wired` is true when a root store in this file now has (or already had) a `sqlite` option.
 */
export function transform(ts, fileName, text, driverImport) {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const edits = [];
  const warnings = [];
  const warn = (node, message) =>
    warnings.push(`${fileName}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1} ${message}`);
  /** Local names of the root store functions, however they were imported. */
  const provideNames = new Set();
  const moduleNames = new Set();

  for (const node of source.statements) {
    const specifier = node.moduleSpecifier;
    if (!specifier || !ts.isStringLiteral(specifier)) continue;
    const rule = Object.hasOwn(MOVED, specifier.text) ? MOVED[specifier.text] : undefined;
    const ours = specifier.text === 'ngrx-sqlite-store';
    if (!rule && !ours) continue;

    if (ts.isExportDeclaration(node)) {
      if (rule) warn(node, `re-exports ${specifier.text}; update it by hand`);
      continue;
    }
    if (!ts.isImportDeclaration(node) || !node.importClause) continue;
    const bindings = node.importClause.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings)) {
      if (rule) warn(node, `imports all of ${specifier.text}; update it by hand`);
      continue;
    }

    const moved = [];
    const kept = [];
    for (const element of bindings.elements) {
      const imported = (element.propertyName ?? element.name).text;
      const local = element.name.text;
      if (imported === 'provideStore') provideNames.add(local);
      if (imported === 'StoreModule') moduleNames.add(local);
      const target = rule?.names.get(imported);
      if (!target) kept.push(element.getText());
      else {
        const type = element.isTypeOnly ? 'type ' : '';
        moved.push(type + (target === local ? local : `${target} as ${local}`));
      }
    }
    if (!moved.length) continue;
    const quote = specifier.getText()[0];
    const keyword = /^import\s+type\b/.test(node.getText()) ? 'import type' : 'import';
    const line = (names, from) => `${keyword} { ${names.join(', ')} } from ${quote}${from}${quote};`;
    const lines = [line(moved, rule.to)];
    if (kept.length) lines.unshift(line(kept, specifier.text));
    edits.push({ start: node.getStart(), end: node.getEnd(), text: lines.join(eol) });
  }

  let wired = false;
  let needsDriver = false;
  const option = 'sqlite: { driver: createSqliteDriver }';
  const visit = (node) => {
    if (ts.isCallExpression(node) && isRootStore(node.expression)) wire(node);
    ts.forEachChild(node, visit);
  };
  const isRootStore = (callee) =>
    (ts.isIdentifier(callee) && provideNames.has(callee.text)) ||
    (ts.isPropertyAccessExpression(callee) &&
      callee.name.text === 'forRoot' &&
      ts.isIdentifier(callee.expression) &&
      moduleNames.has(callee.expression.text));
  const insert = (at, value) => edits.push({ start: at, end: at, text: value });
  const wire = (call) => {
    const [reducers, config] = call.arguments;
    if (!reducers) insert(call.getEnd() - 1, `{}, { ${option} }`);
    else if (!config) insert(reducers.getEnd(), `, { ${option} }`);
    else if (ts.isObjectLiteralExpression(config)) {
      if (config.properties.some((property) => property.name?.getText() === 'sqlite')) {
        wired = true;
        return;
      }
      insert(config.getStart() + 1, ` ${option}${config.properties.length ? ',' : ' '}`);
    } else {
      warn(config, `add \`${option}\` to this store config by hand`);
      return;
    }
    wired = needsDriver = true;
  };
  visit(source);

  if (needsDriver) {
    const imports = source.statements.filter(ts.isImportDeclaration);
    const quote = imports[0]?.moduleSpecifier.getText()[0] ?? "'";
    const statement = `import { createSqliteDriver } from ${quote}${driverImport}${quote};`;
    const last = imports.at(-1);
    if (!last) insert(0, statement + eol);
    else {
      // The last import may itself be rewritten: extend that edit instead of overlapping it.
      const rewritten = edits.find((edit) => edit.end === last.getEnd() && edit.start === last.getStart());
      if (rewritten) rewritten.text += eol + statement;
      else insert(last.getEnd(), eol + statement);
    }
  }

  let output = text;
  for (const edit of edits.sort((a, b) => b.start - a.start))
    output = output.slice(0, edit.start) + edit.text + output.slice(edit.end);
  return { text: output, changed: output !== text, wired, warnings };
}

export const DRIVER_SOURCE = `import { Capacitor } from '@capacitor/core';
import { CapacitorSqliteDriver, type SqlDriver } from 'ngrx-sqlite-store';

/** Native builds use SQLite directly. The browser uses jeep-sqlite, saved in IndexedDB. */
export function createSqliteDriver(): SqlDriver {
  const driver = new CapacitorSqliteDriver({ database: 'app-store' });
  if (Capacitor.isNativePlatform()) return driver;
  const open = driver.open.bind(driver);
  driver.open = async () => {
    await mountJeepSqlite();
    await open();
  };
  return driver;
}

async function mountJeepSqlite(): Promise<void> {
  const { defineCustomElements } = await import('jeep-sqlite/loader');
  await defineCustomElements(window);
  if (!document.querySelector('jeep-sqlite')) {
    const element = document.createElement('jeep-sqlite');
    element.setAttribute('wasmPath', 'assets');
    document.body.appendChild(element);
  }
  await customElements.whenDefined('jeep-sqlite');
}
`;
