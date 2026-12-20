#!/usr/bin/env node
// node tools/android-build-apks.mjs [.tmp/main-apks]
// Builds the classic and SQLite harness APKs from this checkout, without a device. The folder also
// gets build.json (commit and hashes) and can be passed to android-device-baseline.mjs --apks.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
process.chdir(ROOT);
const out = process.argv[2] ?? '.tmp/main-apks';
if (existsSync(out)) throw new Error(`Refusing to overwrite ${out}`);
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
// The app's own inputs must be committed, so the recorded commit describes the build.
const inputs = ['projects', 'android', 'angular.json', 'package.json', 'package-lock.json', 'capacitor.config.ts', 'tsconfig.json'];
// Compare contents: cap sync rewrites two Gradle files with other line endings.
if (git('diff', 'HEAD', '--', ...inputs) || git('ls-files', '--others', '--exclude-standard', '--', ...inputs)) throw new Error('Commit the app changes first');
const JAVA_HOME = process.env.JAVA_HOME_21 ?? 'C:\\Program Files\\Android\\Android Studio\\jbr';
const sh = (command, cwd = ROOT) => execFileSync(command, { cwd, shell: true, stdio: 'inherit', env: { ...process.env, JAVA_HOME } });

mkdirSync(out, { recursive: true });
const hashes = {};
for (const impl of ['classic', 'sqlite']) {
  sh(`npx ng build harness -c production,${impl}`);
  sh('npx cap sync android');
  sh(`"${join(ROOT, 'android', process.platform === 'win32' ? 'gradlew.bat' : 'gradlew')}" assembleDebug -PbenchmarkImpl=${impl} -q --no-daemon`, join(ROOT, 'android'));
  const apk = join(out, `${impl}.apk`);
  copyFileSync('android/app/build/outputs/apk/debug/app-debug.apk', apk);
  hashes[impl] = createHash('sha256').update(readFileSync(apk)).digest('hex');
}
const build = { commit: git('rev-parse', 'HEAD'), built: new Date().toISOString(), apkHashes: hashes };
writeFileSync(join(out, 'build.json'), JSON.stringify(build, null, 2) + '\n');
console.log(JSON.stringify(build));
