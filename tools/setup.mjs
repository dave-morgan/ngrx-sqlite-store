// Build this checkout, pack it and add it to an Angular app:
//   npm run setup -- ../my-app [--dry-run] [--force] [--project name]
// The tarball goes in the app's vendor folder, so the app can commit it and install without this repo.
import { execSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = dirname(dirname(fileURLToPath(import.meta.url)));
const [target, ...options] = process.argv.slice(2);
if (!target || target.startsWith('-')) {
  console.error('Usage: npm run setup -- <path to your Angular app> [--dry-run] [--force] [--project name]');
  process.exit(1);
}
// npm runs scripts from the repo root; INIT_CWD is where the user typed the command.
const app = resolve(process.env.INIT_CWD ?? process.cwd(), target);
if (!existsSync(join(app, 'angular.json'))) {
  console.error(`${app} is not an Angular workspace (no angular.json).`);
  process.exit(1);
}

const run = (command, cwd = repo) => execSync(command, { cwd, stdio: 'inherit' });
const init = (...extra) =>
  spawnSync(process.execPath, [join(repo, 'dist/ngrx-sqlite-store/bin/cli.mjs'), 'init', app, ...options, ...extra], {
    stdio: 'inherit',
  }).status ?? 1;

if (!existsSync(join(repo, 'node_modules'))) run('npm ci');
run('npm run build:lib');

const packed = mkdtempSync(join(tmpdir(), 'ngrx-sqlite-store-'));
try {
  run(`npm pack --silent --pack-destination "${packed}"`, join(repo, 'dist/ngrx-sqlite-store'));
  const tarball = readdirSync(packed).find((name) => name.endsWith('.tgz'));
  const preview = options.includes('--dry-run');
  // Check the app before adding files to it, because init expects a clean Git tree.
  if (!preview && !options.includes('--force')) {
    const status = spawnSync('git', ['status', '--porcelain', '--', '.'], { cwd: app, encoding: 'utf8' });
    if (status.status !== 0 || status.stdout.trim()) {
      console.error('Commit or stash your changes in the app first, or use --force. Nothing was changed.');
      process.exitCode = 1;
    }
    options.push('--force');
  }
  if (!process.exitCode) {
    if (!preview) {
      mkdirSync(join(app, 'vendor'), { recursive: true });
      copyFileSync(join(packed, tarball), join(app, 'vendor', tarball));
    }
    process.exitCode = init('--package', `./vendor/${tarball}`);
  }
} finally {
  rmSync(packed, { recursive: true, force: true });
}
