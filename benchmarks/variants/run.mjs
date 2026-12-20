#!/usr/bin/env node
// Every persistence variant, on a phone and on the benchmark emulator, in one unattended command:
//
//   node benchmarks/variants/run.mjs --phone SERIAL --emulator [--trials 10] [--output DIR] [--smoke]
//
// The test apps are removed afterwards; --keep-apps leaves them, so a later run needs no install prompt.
// Continue an interrupted run with the same command plus --resume; finished work is kept.
// A failed case is recorded and skipped, never repeated. The report is written at the end.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { coolDown, rendererPids } from '../../tools/android-physical.mjs';
import { bundle } from './bundle.mjs';
import { arms, cases, keyOf, plan, sqlArms, validate } from './protocol.mjs';
import { writeReport } from './report.mjs';

process.chdir(fileURLToPath(new URL('../..', import.meta.url)));
const argv = process.argv.slice(2);
const opt = (name, fallback) => (argv.includes('--' + name) ? argv[argv.indexOf('--' + name) + 1] : fallback);
const flag = (name) => argv.includes('--' + name);
const smoke = flag('smoke'), trials = smoke ? 1 : Number(opt('trials', 10));
const out = opt('output', `docs/benchmarks/variants-${new Date().toISOString().slice(0, 10)}`).replaceAll('\\', '/');
const apks = opt('apks', '.tmp/main-apks');
const PKG = 'dev.ngrxsqlite.harness', PORT = 19387, ORIGIN = 'https://localhost';
const sha = (data) => createHash('sha256').update(data).digest('hex');
const ADB = join(process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
const log = (...m) => console.log(new Date().toISOString().slice(11, 19), ...m);

const targets = [];
if (opt('phone')) targets.push({ name: 'phone', physical: true, serial: opt('phone') });
if (flag('emulator')) targets.push({ name: 'emulator', ...JSON.parse(readFileSync('.tmp/benchmark-device.json', 'utf8')) });
if (!targets.length) throw Error('Give --phone SERIAL, --emulator or both');
for (const t of targets) assert(t.physical ? !t.serial.startsWith('emulator-') : t.userAuthorizedIsolation, 'Wrong device for ' + t.name);
if (existsSync(out) && !flag('resume')) throw Error(`${out} exists; use --resume or another --output`);

const build = JSON.parse(readFileSync(join(apks, 'build.json'), 'utf8'));
for (const impl of ['classic', 'sqlite']) assert.equal(sha(readFileSync(join(apks, impl + '.apk'))), build.apkHashes[impl]);
const sources = {}, inputs = {};
for (const arm of arms) {
  sources[arm] = {};
  for (const page of ['changes', 'list']) {
    const result = await bundle(arm, page);
    sources[arm][page] = result.source;
    for (const f of result.inputs) if (!f.includes('node_modules/') && existsSync(f)) inputs[f] = sha(readFileSync(f));
  }
}
const identity = { build, trials, smoke, inputs,
  bundles: Object.fromEntries(arms.map((a) => [a, { changes: sha(sources[a].changes), list: sha(sources[a].list), listKb: Math.round(sources[a].list.length / 1024) }])) };
mkdirSync(out, { recursive: true });
const protocolFile = join(out, 'protocol.json');
if (existsSync(protocolFile)) assert.deepEqual(JSON.parse(readFileSync(protocolFile, 'utf8')), identity, 'The apps or scripts changed since this run started');
else writeFileSync(protocolFile, JSON.stringify(identity, null, 2) + '\n');

async function measureDevice(target) {
  const dir = join(out, target.name), rowsFile = join(dir, 'results.jsonl');
  mkdirSync(dir, { recursive: true });
  const adb = (...args) => execFileSync(ADB, ['-s', target.serial, ...args], { encoding: 'utf8', timeout: 180_000, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  if (!target.physical) {
    log('starting the benchmark emulator');
    execFileSync(process.execPath, ['tools/android-benchmark-device.mjs'], { stdio: 'inherit' });
  }
  const config = { ...target, skinTargetC: 37 };
  process.env.BENCH_THERMAL_LOG = join(process.cwd(), dir, 'thermal.jsonl');
  const prop = (name) => adb('shell', 'getprop', name);
  const boot = () => adb('shell', 'cat', '/proc/sys/kernel/random/boot_id');
  const device = { started: new Date().toISOString(), boot: boot(), model: target.physical ? prop('ro.product.model') : 'Android emulator',
    android: prop('ro.build.version.release'), sdk: prop('ro.build.version.sdk'),
    webview: adb('shell', 'dumpsys', 'webviewupdate').match(/Current WebView package.*:\s*\(([^)]+)\)/)?.[1].split(', ')[1] };
  appendFileSync(join(dir, 'sessions.jsonl'), JSON.stringify(device) + '\n');

  const pss = (id) => Number(adb('shell', 'dumpsys', 'meminfo', id).match(/TOTAL PSS:\s+(\d+)/)[1]) / 1024;
  const memory = (pkg) => pss(pkg) + rendererPids(adb, pkg, config).reduce((sum, pid) => sum + pss(pid), 0);

  async function open(pkg, errors) {
    assert(!adb('shell', 'am', 'start', '-n', `${pkg}/${PKG}.MainActivity`).includes('Error'));
    let socket;
    for (let i = 0; i < 150 && !socket; i++) {
      await wait(200);
      const pid = adb('shell', 'ps', '-A').split('\n').find((l) => l.trim().endsWith(' ' + pkg))?.trim().split(/\s+/)[1];
      if (pid && adb('shell', 'cat', '/proc/net/unix').includes('@webview_devtools_remote_' + pid)) socket = 'webview_devtools_remote_' + pid;
    }
    assert(socket, 'No WebView');
    adb('forward', 'tcp:' + PORT, 'localabstract:' + socket);
    const browser = await chromium.connectOverCDP('http://127.0.0.1:' + PORT, { timeout: 30_000 });
    const page = browser.contexts()[0].pages()[0];
    // Both come from the app shell, whatever the variant: a missing icon, and Capacitor styling the page before it exists.
    const problem = (message) => { if (!/favicon\.ico|Error injecting safe area CSS/.test(message)) errors.push(message.slice(0, 500)); };
    page.on('pageerror', (e) => problem(String(e)));
    page.on('response', (r) => { if (r.status() >= 400) problem(`${r.url()} ${r.status()}`); });
    page.on('console', (m) => { if (m.type() === 'error') problem(`${m.location().url} ${m.text()}`); });
    await page.waitForFunction(() => !!window.__harness, null, { timeout: 120_000 });
    return { browser, page };
  }
  const bounded = (promise, label, ms = 300_000) => {
    let timer;
    return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(Error(label + ' timed out')), ms); })])
      .finally(() => clearTimeout(timer));
  };
  const call = (page, name, ...args) => bounded(page.evaluate(([n, a]) => window.variant[n](...a), [name, args]), name);
  const settle = (page) => bounded(page.evaluate(() => window.__harness.settle()), 'settle');
  const inject = (page, source) => page.evaluate(source + '\n;globalThis.variant=variant;void 0;');
  const ready = async (page, n) => {
    await page.waitForFunction((t) => window.__harness?.ready?.total === t, n, { timeout: 300_000 });
    return page.evaluate(() => window.__harness.ready.ms);
  };
  async function heap(page) {
    const cdp = await page.context().newCDPSession(page);
    for (let i = 0; i < 2; i++) { await cdp.send('HeapProfiler.collectGarbage'); await wait(300); }
    const { usedSize } = await cdp.send('Runtime.getHeapUsage');
    await cdp.detach();
    return usedSize / 1048576;
  }

  /** Empty the app, then start it with `n` items; `stored` is the size it will use after a restart. */
  async function restart(page, n, stored) {
    await page.evaluate(async (s) => {
      window.__harness.dispatch({ type: '[Seed] Reset' });
      await window.__harness.settle();
      localStorage.setItem('harness:seed', String(s));
    }, stored);
    await page.goto(`${ORIGIN}/todos?seed=${n}`);
    await ready(page, n);
    await settle(page);
  }

  async function measure({ arm, kind, scope, size, ops }) {
    const impl = arm === 'sqlite' ? 'sqlite' : 'classic', pkg = `${PKG}.${impl}`, errors = [];
    const ownSql = sqlArms.includes(arm);
    const counts = smoke ? Object.fromEntries(Object.keys(ops).map((k) => [k, 2])) : ops;
    for (const other of ['classic', 'sqlite']) adb('shell', 'am', 'force-stop', `${PKG}.${other}`);
    assert.equal(adb('shell', 'pm', 'clear', pkg), 'Success');
    let session = await open(pkg, errors);
    try {
      let { page } = session, row;
      assert.equal(await page.evaluate(() => window.__harness.impl), impl);
      await ready(page, 500); // the app's own first-run data
      await settle(page);
      if (kind === 'list') {
        await restart(page, 0, ownSql ? 0 : size);
        await inject(page, sources[arm].list);
        const { loadMs, settings } = await call(page, 'load', size);
        await wait(500);
        const heapMb = await heap(page), pssMb = memory(pkg);
        const samples = await call(page, 'toggle', counts.toggle);
        assert.deepEqual(errors, []);
        await wait(1000);
        await session.browser.close();
        adb('shell', 'am', 'force-stop', pkg);

        session = await open(pkg, errors);
        page = session.page;
        const bootMs = await ready(page, ownSql ? 0 : size);
        await settle(page);
        // The classic and SQLite apps show their own data on startup; SQL variants read it here.
        let readMs = 0;
        if (ownSql) { await inject(page, sources[arm].list); readMs = await call(page, 'reopen', size); }
        await wait(500);
        const heapReopenMb = await heap(page), pssReopenMb = memory(pkg);
        if (!ownSql) await inject(page, sources[arm].list);
        const verified = await call(page, 'verify', size, counts.toggle);
        row = { settings, verified, loadMs, bootMs, readMs, reopenMs: bootMs + readMs, heapMb, pssMb, heapReopenMb, pssReopenMb, samples };
      } else {
        if (scope === 'ui') {
          await restart(page, size, size);
          await page.getByTestId('nav-diagnostics').click();
          await page.waitForURL('**/diagnostics');
        } else {
          await page.evaluate((n) => localStorage.setItem('harness:flatKeys', String(n)), size);
          await page.goto(`${ORIGIN}/shapes/${scope}`);
          const [id, expected] = scope === 'flat' ? ['flat-count', size + ' keys'] : ['wf-step', '1'];
          await page.waitForFunction(([t, e]) => window.__shapes && document.querySelector(`[data-testid=${t}]`)?.textContent.trim() === e, [id, expected], { timeout: 120_000 });
        }
        await settle(page);
        await inject(page, sources[arm].changes);
        await wait(300);
        row = await call(page, 'run', { scope, size, ops: counts });
      }
      assert.deepEqual(errors, []);
      return row;
    } catch (error) { error.page = errors; throw error; } finally {
      await session.browser.close().catch(() => {});
      adb('shell', 'am', 'force-stop', pkg);
    }
  }

  /** Skipped when this exact build is installed, because Play Protect can ask about every install. */
  function install(impl) {
    let path = '';
    try { path = adb('shell', 'pm', 'path', `${PKG}.${impl}`).replace('package:', ''); } catch { /* not installed */ }
    if (path && adb('shell', 'sha256sum', path).startsWith(build.apkHashes[impl])) return;
    log(`${target.name}: installing the ${impl} test app. Answer any Play Protect prompt on the device (waiting up to 30 min)`);
    try { execFileSync(ADB, ['-s', target.serial, 'install', '-r', join(apks, impl + '.apk')], { timeout: 1_800_000, windowsHide: true, stdio: 'ignore' }); }
    catch { throw Error(`Could not install the ${impl} test app. If the device shows a Play Protect prompt, answer it, then use --resume`); }
  }

  const stayOn = adb('shell', 'settings', 'get', 'global', 'stay_on_while_plugged_in');
  try {
    for (const impl of ['classic', 'sqlite']) install(impl);
    adb('shell', 'svc', 'power', 'stayon', 'true');
    adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
    adb('shell', 'wm', 'dismiss-keyguard'); // a swipe screen, never a PIN
    await wait(2000);
    if (/isKeyguardShowing=true/.test(adb('shell', 'dumpsys', 'window'))) throw Error('Unlock the device, then use --resume');

    const rows = existsSync(rowsFile) ? readFileSync(rowsFile, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
    const finished = new Set(rows.map(keyOf));
    const todo = plan(trials).filter((c) => !finished.has(keyOf(c)));
    log(`${target.name}: ${device.model}, ${todo.length} of ${cases.length * arms.length * trials} cases to run`);
    let last, failuresInARow = 0;
    const began = Date.now();
    for (const [n, c] of todo.entries()) {
      const turn = `${c.trial}/${c.arm}`;
      if (turn !== last) { await coolDown(adb, `${c.arm} t${c.trial}`, { config }); last = turn; }
      if (boot() !== device.boot) throw Error('The device restarted');
      const base = { trial: c.trial, arm: c.arm, scope: c.scope, size: c.size, time: new Date().toISOString() };
      let row;
      try {
        row = { ...base, ...(await measure(c)) };
        validate(row, smoke);
        failuresInARow = 0;
      } catch (error) {
        // A lost device must not turn the rest of the run into recorded failures.
        let state;
        try { state = adb('get-state'); } catch { state = 'gone'; }
        if (state !== 'device') throw Error('The device was disconnected; reconnect it and use --resume');
        row = { ...base, error: String(error.stack ?? error).slice(0, 2000), page: error.page };
        failuresInARow++;
      }
      appendFileSync(rowsFile, JSON.stringify(row) + '\n');
      const left = ((Date.now() - began) / (n + 1)) * (todo.length - n - 1) / 60_000;
      log(`${target.name} ${keyOf(c)}${row.error ? ' FAILED ' + row.error.split('\n')[0] : ''} (${n + 1}/${todo.length}, about ${left.toFixed(0)} min left)`);
      if (failuresInARow === 10) throw Error('Ten cases failed in a row');
    }
  } finally {
    const cleanup = [() => adb('shell', 'settings', 'put', 'global', 'stay_on_while_plugged_in', /^\d+$/.test(stayOn) ? stayOn : '0'),
      () => adb('forward', '--remove', 'tcp:' + PORT)];
    if (!flag('keep-apps')) cleanup.push(() => adb('uninstall', PKG + '.classic'), () => adb('uninstall', PKG + '.sqlite'));
    if (!target.physical) cleanup.push(() => adb('emu', 'kill'));
    for (const action of cleanup) try { action(); } catch { /* keep cleaning up */ }
  }
}

let stopped = false;
for (const target of targets) {
  // One device's problem must not cost the other device's results.
  try { await measureDevice(target); log(target.name, 'finished'); }
  catch (error) { stopped = true; log(`${target.name} STOPPED:`, String(error.message ?? error).split('\n')[0]); }
}
try { log('report:', writeReport(out)); } catch (error) { stopped = true; log('report not written:', error.message); }
log(stopped ? 'VARIANTS_INCOMPLETE' : 'VARIANTS_COMPLETE', out);
process.exitCode = stopped ? 1 : 0;
