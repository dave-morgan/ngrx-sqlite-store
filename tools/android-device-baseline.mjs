#!/usr/bin/env node
// One command for a real-phone baseline: every Android benchmark, in order, unattended.
//
//   node tools/android-build-apks.mjs
//   node tools/android-device-baseline.mjs --serial SERIAL [--apks .tmp/main-apks]
//     [--output docs/benchmarks/<model>-baseline-<date>] [--only smoke,shapes,...] [--plan]
//
// Differences from the emulator protocol (a phone cannot be cold-booted unattended if it has a
// PIN): no reboots; instead each trial waits for the phone to cool down and be unthrottled.
// Failed stages are recorded, never retried or overwritten; stages that need them are skipped.
// The phone's stay-awake setting and the local APK cache are restored, and the test apps removed.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, copyFileSync, cpSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseThermal } from './android-physical.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
process.chdir(ROOT);
const argv = process.argv.slice(2);
const opt = (name, fallback) => (argv.includes(`--${name}`) ? argv[argv.indexOf(`--${name}`) + 1] : fallback);
const serial = opt('serial');
if (!serial || serial.startsWith('emulator-')) throw new Error('--serial of a connected phone is required');
const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
const ADB = join(sdk, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
const adb = (...a) => execFileSync(ADB, ['-s', serial, ...a], { encoding: 'utf8', timeout: 180_000, windowsHide: true }).trim();
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const prop = (name) => adb('shell', 'getprop', name);

const model = prop('ro.product.model');
const stamp = new Date().toISOString();
const date = stamp.slice(0, 10);
const slug = model.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const id = `${slug}-${Math.floor(Date.now() / 1000)}`;
const out = opt('output', `docs/benchmarks/${slug}-baseline-${date}`).replaceAll('\\', '/');
const apks = opt('apks', '.tmp/main-apks');
const f = (name) => `${out}/${name}`;
const tool = (name, ...args) => [`tools/${name}.mjs`, ...args];
const persistence = (mode) => `p18-${id}-${mode}`;

const controls = ['code-control', 'floors', 'empty-lists', 'render-commit'];
const stages = [
  // The short persistence pass doubles as warm-up and as a check that the phone works end to end.
  { name: 'smoke', run: ['benchmarks/persistence/android.mjs', 'smoke', persistence('smoke')], keep: persistence('smoke') },
  { name: 'empty-shapes', needs: ['smoke'], run: tool('android-parity-profile', '--empty', '--session', id, '--output', f('empty-shapes.json')) },
  { name: 'shapes', needs: ['empty-shapes'], run: tool('android-bench-shapes', '--session', id, '--apks', apks, '--trials', '5', '--platform-json', f('empty-shapes.json'), '--output', f('shapes.md')) },
  { name: 'code-control', needs: ['smoke'], run: tool('android-heap-diff', '--session', id, '--size', '1000', '--trials', '5', '--output', f('code-control.json')) },
  { name: 'floors', needs: ['smoke'], run: tool('android-floor-controls', '--session', id, '--output', f('floors.json')) },
  { name: 'empty-lists', needs: ['smoke'], run: tool('android-parity-profile', '--empty', '--session', id, '--output', f('empty-lists.json')) },
  { name: 'render-commit', needs: ['smoke'], run: tool('android-render-commit-control', '--session', id, '--trials', '3', '--output', f('render-commit.json')) },
  { name: 'lists', needs: controls, run: tool('android-bench', '--trials', '5', '--skip-build', 'true', '--session', id, '--floors-json', f('floors.json'), '--platform-json', f('empty-lists.json'), '--code-json', f('code-control.json'), '--render-json', f('render-commit.json'), '--output', f('lists.md')) },
  { name: 'persistence', needs: ['smoke'], run: ['benchmarks/persistence/android.mjs', 'measure', persistence('measure')], keep: persistence('measure') },
  { name: 'persistence-report', needs: ['persistence'], run: ['benchmarks/persistence/report.mjs', `.tmp/${persistence('measure')}`], keep: persistence('measure') },
  // Diagnostics: not acceptance inputs.
  { name: 'commit-probe', needs: ['smoke'], run: tool('android-commit-probe', '--bulk', '--port', '19334'), collect: `docs/benchmarks/android-commit-probe-${date}.json` },
  { name: 'commit-ladder', needs: ['smoke'], run: tool('android-commit-ladder', '--output', f('commit-ladder.json')) },
  { name: 'render-bridge', needs: ['smoke'], run: tool('android-render-bridge-probe', '--output', f('render-bridge.json')) },
  { name: 'seed-ladder', needs: ['smoke'], run: tool('android-seed-ladder', '--output', f('seed-ladder.json')) },
  { name: 'pss-timeline', needs: ['smoke'], run: tool('android-pss-timeline') },
];
const only = opt('only')?.split(',');
const plan = stages.filter((s) => !only || only.includes(s.name));
if (argv.includes('--plan')) { console.log(plan.map((s) => `${s.name}: node ${s.run.join(' ')}`).join('\n')); process.exit(0); }

if (existsSync(out)) throw new Error(`Refusing to overwrite ${out}`);
for (const s of plan) if (s.collect && existsSync(s.collect)) throw new Error(`Refusing to overwrite ${s.collect}`);
mkdirSync(join(out, 'logs'), { recursive: true });
const configFile = `.tmp/device-${id}.json`;
const webview = adb('shell', 'dumpsys', 'webviewupdate').match(/Current WebView package.*:\s*\(([^)]+)\)/)?.[1] ?? '?';
const config = { serial, physical: true, userAuthorizedIsolation: true, model, sdk: prop('ro.build.version.sdk'), webviewVersion: webview.split(', ')[1], skinTargetC: Number(opt('skin', '37')) };
writeFileSync(configFile, JSON.stringify(config, null, 2) + '\n');
const env = { ...process.env, BENCH_DEVICE_CONFIG: configFile, BENCH_THERMAL_LOG: join(ROOT, f('thermal.jsonl')), NO_COLOR: '1' };
const build = existsSync(join(apks, 'build.json')) ? JSON.parse(readFileSync(join(apks, 'build.json'), 'utf8')) : undefined;
if (build) env.BENCH_APK_DIR = apks;
delete env.BENCH_SERIAL;

const thermal = () => parseThermal(adb('shell', 'dumpsys', 'thermalservice'));
const battery = () => { const raw = adb('shell', 'dumpsys', 'battery'); return { level: Number(raw.match(/level: (\d+)/)?.[1]), tempC: Number(raw.match(/temperature: (\d+)/)?.[1]) / 10 }; };
const boot = () => adb('shell', 'cat', '/proc/sys/kernel/random/boot_id');
const record = {
  id, started: stamp, complete: false,
  // The serial number identifies the owner's phone, so it stays out of the published record.
  device: { model, android: prop('ro.build.version.release'), sdk: config.sdk, build: prop('ro.build.id'), abi: prop('ro.product.cpu.abi'), webview, refreshHz: adb('shell', 'dumpsys', 'display').match(/renderFrameRate ([\d.]+)/)?.[1] },
  protocol: { reboots: false, skinTargetC: config.skinTargetC, usbPowered: true },
  build, apkHashes: {}, boot: boot(), start: { thermal: thermal(), battery: battery() }, stages: [],
};
const save = () => writeFileSync(f('run.json'), JSON.stringify(record, null, 2) + '\n');
const stayOn = adb('shell', 'settings', 'get', 'global', 'stay_on_while_plugged_in');
const cache = '.tmp/benchmark-apks';
const backup = `.tmp/benchmark-apks-before-${id}`;
mkdirSync(cache, { recursive: true });
mkdirSync(backup);
const impls = ['classic', 'sqlite'];
const failed = new Set();
try {
  for (const impl of impls) {
    const apk = join(apks, `${impl}.apk`);
    if (existsSync(join(cache, `${impl}.apk`))) copyFileSync(join(cache, `${impl}.apk`), join(backup, `${impl}.apk`));
    copyFileSync(apk, join(cache, `${impl}.apk`));
    record.apkHashes[impl] = sha(apk);
    if (build && build.apkHashes[impl] !== record.apkHashes[impl]) throw new Error(`${apk} does not match build.json`);
    adb('install', '-r', apk);
  }
  adb('shell', 'svc', 'power', 'stayon', 'true');
  adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
  // Android pauses WebViews behind the lock screen. This dismisses a swipe screen, never a PIN.
  adb('shell', 'wm', 'dismiss-keyguard');
  await wait(2000);
  if (/isKeyguardShowing=true/.test(adb('shell', 'dumpsys', 'window'))) throw new Error('Unlock the phone, then run this again');
  save();
  for (const stage of plan) {
    const missing = (stage.needs ?? []).filter((n) => failed.has(n));
    const row = { name: stage.name, started: new Date().toISOString() };
    record.stages.push(row);
    if (missing.length) {
      Object.assign(row, { status: 'skipped', because: missing });
      failed.add(stage.name);
    } else {
      const fd = openSync(f(`logs/${stage.name}.log`), 'wx');
      const began = Date.now();
      const result = spawnSync(process.execPath, stage.run, { env, windowsHide: true, stdio: ['ignore', fd, fd] });
      closeSync(fd);
      const ok = result.status === 0 && !result.error;
      Object.assign(row, { status: ok ? 'done' : 'failed', exit: result.status, minutes: +((Date.now() - began) / 60_000).toFixed(1), thermal: thermal(), battery: battery() });
      if (!ok) failed.add(stage.name);
      if (ok && stage.collect) { copyFileSync(stage.collect, f(`${stage.name}.json`)); rmSync(stage.collect); }
      if (stage.keep && existsSync(`.tmp/${stage.keep}`)) cpSync(`.tmp/${stage.keep}`, f(stage.keep.endsWith('smoke') ? 'persistence-smoke' : 'persistence'), { recursive: true });
      if (boot() !== record.boot) { row.rebooted = true; save(); throw new Error('The phone rebooted during the run'); }
    }
    save();
    console.log(`${new Date().toISOString().slice(11, 19)} ${row.name}: ${row.status}${row.minutes ? ` (${row.minutes} min)` : ''}`);
  }
  record.complete = failed.size === 0;
} catch (error) {
  record.error = String(error);
  process.exitCode = 1;
} finally {
  const tidy = (action) => { try { action(); } catch (error) { (record.cleanupErrors ??= []).push(String(error)); } };
  tidy(() => adb('shell', 'settings', 'put', 'global', 'stay_on_while_plugged_in', /^\d+$/.test(stayOn) ? stayOn : '0'));
  for (const impl of impls) {
    tidy(() => adb('uninstall', `dev.ngrxsqlite.harness.${impl}`));
    tidy(() => existsSync(join(backup, `${impl}.apk`)) && copyFileSync(join(backup, `${impl}.apk`), join(cache, `${impl}.apk`)));
  }
  tidy(() => rmSync(backup, { recursive: true }));
  for (const line of execFileSync(ADB, ['forward', '--list'], { encoding: 'utf8' }).split(/\r?\n/)) {
    const [owner, local, remote] = line.split(' ');
    if (owner === serial && remote?.includes('webview_devtools_remote')) tidy(() => adb('forward', '--remove', local));
  }
  // Some tools print or store the serial; replace it in their text output. Hashed persistence
  // files never contain it.
  tidy(() => {
    for (const entry of readdirSync(out, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const file = join(entry.parentPath, entry.name);
      const text = readFileSync(file, 'utf8');
      if (text.includes(serial)) writeFileSync(file, text.replaceAll(serial, model));
    }
  });
  record.finished = new Date().toISOString();
  save();
}
if (failed.size) process.exitCode = 1;
console.log(record.complete ? 'BASELINE_COMPLETE' : 'BASELINE_INCOMPLETE', out, record.error ?? '');
