#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { DRIVER_SOURCE, transform } from './codemod.mjs';

const HELP = `Add ngrx-sqlite-store to an Angular 22 app that uses NgRx 22.

Usage: ngrx-sqlite-store init [app folder] [options]

  --project <name>   Angular project to update (default: the first application)
  --package <spec>   Where to install the store from (default: this version on npm)
  --dry-run          List the changes without making them
  --skip-install     Change files only
  --force            Run even if the app has uncommitted changes or is not in Git
  --help             Show this help`;

const packageRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

class UserError extends Error {}

function main() {
  let args;
  try {
    args = parseArgs({
      allowPositionals: true,
      options: {
        project: { type: 'string' },
        package: { type: 'string' },
        'dry-run': { type: 'boolean' },
        'skip-install': { type: 'boolean' },
        force: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    throw new UserError(error.message);
  }
  const { values, positionals } = args;
  if (values.help || !positionals.length) return console.log(HELP);
  if (positionals[0] !== 'init' || positionals.length > 2) throw new UserError(`Unknown command.\n\n${HELP}`);

  const root = resolve(positionals[1] ?? '.');
  const dryRun = values['dry-run'];
  if (!existsSync(join(root, 'angular.json')) || !existsSync(join(root, 'package.json')))
    throw new UserError(`${root} is not an Angular workspace (no angular.json and package.json).`);

  const appPackage = readJson(join(root, 'package.json'));
  const dependencies = { ...appPackage.devDependencies, ...appPackage.dependencies };
  const appRequire = createRequire(join(root, 'package.json'));
  for (const name of ['@angular/core', '@ngrx/store']) {
    if (!dependencies[name]) throw new UserError(`${name} is not a dependency of this app.`);
    const manifest = join(root, 'node_modules', name, 'package.json');
    if (!existsSync(manifest)) throw new UserError(`${name} is not installed. Install the app's dependencies first.`);
    const { version } = readJson(manifest);
    if (version.split('.')[0] !== '22') throw new UserError(`${name} 22 is required. This app has ${version}.`);
  }
  let ts;
  try {
    ts = appRequire('typescript');
  } catch {
    throw new UserError("TypeScript is not installed. Install the app's dependencies first.");
  }

  if (!dryRun && !values.force && !isCleanGit(root))
    throw new UserError(
      'Commit or stash your changes first, so you can review and undo this with Git.\n' +
        'The app must be in a Git repository. Use --force to continue anyway.',
    );

  const projects = Object.entries(readJson(join(root, 'angular.json')).projects ?? {});
  const [, project] =
    projects.find(([name, value]) =>
      values.project ? name === values.project : value.projectType === 'application',
    ) ?? [];
  if (!project) throw new UserError(`No ${values.project ? `project named ${values.project}` : 'application'} in angular.json.`);

  // Plan every source change before touching anything.
  const sourceRoot = join(root, project.sourceRoot ?? join(project.root ?? '', 'src'));
  const driverPath = join(sourceRoot, existsSync(join(sourceRoot, 'app')) ? 'app' : '', 'sqlite-driver.ts');
  const writes = [];
  const warnings = [];
  let wired = false;
  for (const path of sourceFiles(sourceRoot)) {
    const text = readFileSync(path, 'utf8');
    if (!/@ngrx\/(store|entity)|ngrx-sqlite-store/.test(text)) continue;
    const from = relative(dirname(path), driverPath).replaceAll('\\', '/').replace(/\.ts$/, '');
    const result = transform(ts, slash(relative(root, path)), text, from.startsWith('.') ? from : `./${from}`);
    if (result.changed) writes.push({ path, text: result.text });
    warnings.push(...result.warnings);
    // A store wired only inside a test does not wire the app.
    wired ||= result.wired && !path.endsWith('.spec.ts');
  }
  if (!existsSync(driverPath)) writes.push({ path: driverPath, text: DRIVER_SOURCE });

  const publicRoot = join(root, project.root ?? '', 'public');
  const wasm = join(existsSync(publicRoot) ? publicRoot : sourceRoot, 'assets', 'sql-wasm.wasm');
  const copyWasm = !existsSync(wasm);

  const { version } = readJson(join(packageRoot, 'package.json'));
  const wanted = {
    'ngrx-sqlite-store': values.package ?? `ngrx-sqlite-store@${version}`,
    '@ngrx/entity': '@ngrx/entity@^22',
    // The store's test driver imports it, so bundlers must be able to resolve it.
    'sql.js': 'sql.js@^1.15',
    '@capacitor/core': '@capacitor/core@^8',
    '@capacitor-community/sqlite': '@capacitor-community/sqlite@^8',
    // The WASM file shipped beside this script only loads with this version's glue.
    'jeep-sqlite': 'jeep-sqlite@2.8.0',
  };
  const install = Object.entries(wanted)
    .filter(([name]) => !dependencies[name] || (name === 'ngrx-sqlite-store' && values.package))
    .map(([, spec]) => spec);
  const command = install.length && !values['skip-install'] ? installCommand(root, appPackage, install) : undefined;

  console.log(dryRun ? 'Would change:' : 'Changing:');
  if (command) console.log(`  ${command}`);
  for (const { path } of writes) console.log(`  ${slash(relative(root, path))}`);
  if (copyWasm) console.log(`  ${slash(relative(root, wasm))}`);
  if (!command && !writes.length && !copyWasm) console.log('  nothing, this app is already set up');

  if (!dryRun) {
    if (command) execSync(command, { cwd: root, stdio: 'inherit' });
    for (const { path, text } of writes) writeFileSync(path, text);
    if (copyWasm) {
      mkdirSync(dirname(wasm), { recursive: true });
      copyFileSync(join(packageRoot, 'assets', 'sql-wasm.wasm'), wasm);
    }
  }

  if (!wired) warnings.push('No provideStore() or StoreModule.forRoot() was connected. See the README to add it by hand.');
  if (warnings.length) console.log(`\nNeeds your attention:\n${warnings.map((warning) => `  ${warning}`).join('\n')}`);
  if (!dryRun)
    console.log(`\nNext:
  1. Review the changes with git diff.
  2. Run the app. Your state now survives a reload.
  3. For Android, build the app, then run npx cap sync android.`);
  if (warnings.length) process.exitCode = 2;
}

const slash = (path) => path.replaceAll('\\', '/');

function isCleanGit(cwd) {
  try {
    return execSync('git status --porcelain -- .', { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() === '';
  } catch {
    return false;
  }
}

function sourceFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sourceFiles(path);
    return /\.ts$/.test(entry.name) && !entry.name.endsWith('.d.ts') ? [path] : [];
  });
}

function installCommand(root, appPackage, specs) {
  const declared = appPackage.packageManager?.split('@')[0];
  const manager =
    declared ??
    (existsSync(join(root, 'pnpm-lock.yaml')) ? 'pnpm' : existsSync(join(root, 'yarn.lock')) ? 'yarn' : 'npm');
  // A shell is needed for the .cmd launchers on Windows, so refuse anything it could interpret.
  for (const spec of specs)
    if (/["`$%!\r\n]/.test(spec)) throw new UserError(`Unsupported characters in package: ${spec}`);
  return `${['pnpm', 'yarn', 'bun'].includes(manager) ? `${manager} add` : 'npm install'} ${specs.map((spec) => `"${spec}"`).join(' ')}`;
}

try {
  main();
} catch (error) {
  console.error(error instanceof UserError ? error.message : error);
  process.exitCode = 1;
}
