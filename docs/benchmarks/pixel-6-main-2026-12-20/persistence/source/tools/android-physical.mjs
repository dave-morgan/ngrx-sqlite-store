// Helpers for benchmarking a real phone (BENCH_DEVICE_CONFIG with "physical": true).
// Both are no-ops or pass-throughs on the benchmark emulator, so its protocol is unchanged.
import { appendFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { configuredDevice } from './android-benchmark-target.mjs';

const sandboxed = (ps) => ps.split(/\r?\n/).filter((l) => /sandboxed_process/.test(l)).map((l) => l.trim().split(/\s+/)[1]);

/** PIDs in `dumpsys activity services <pkg>` that host this package's own WebView renderers. */
export function ownRenderers(services) {
  return services.split(/(?=\* ServiceRecord\{)/)
    .filter((block) => /^\* ServiceRecord\{[^\n]*SandboxedProcessService/.test(block))
    .map((block) => block.match(/\bapp=ProcessRecord\{\S+ (\d+):/)?.[1]).filter(Boolean);
}

/** WebView renderers of `pkg`. A phone also runs other apps' renderers; those must not be counted. */
export function rendererPids(adb, pkg, config = configuredDevice()) {
  const all = sandboxed(adb('shell', 'ps', '-A'));
  if (!config?.physical) return all;
  const own = ownRenderers(adb('shell', 'dumpsys', 'activity', 'services', pkg));
  const pids = all.filter((pid) => own.includes(pid));
  if (!pids.length) throw new Error(`No WebView renderer attributed to ${pkg}`);
  return pids;
}

export function parseThermal(raw) {
  // "Current temperatures" follows a cached section with the same sensor names.
  const current = raw.slice(Math.max(0, raw.indexOf('Current temperatures from HAL')));
  return {
    status: Number(raw.match(/Thermal Status:\s*(\d+)/)?.[1] ?? NaN),
    skinC: Number(current.match(/mValue=([\d.]+), mType=3, mName=VIRTUAL-SKIN,/)?.[1] ?? NaN),
  };
}

/**
 * Replaces the emulator's cold reboot between trials: wait until the phone is unthrottled and
 * its skin sensor is cool again. Runs only between trials, never during a measurement.
 */
export async function coolDown(adb, label, { config = configuredDevice(), limitMs = 600_000, pause = wait } = {}) {
  if (!config?.physical) return undefined;
  const target = config.skinTargetC;
  const power = adb('shell', 'dumpsys', 'power');
  if (!/mWakefulness=Awake/.test(power)) throw new Error('Phone screen is off; timers would be throttled');
  const before = parseThermal(adb('shell', 'dumpsys', 'thermalservice'));
  let now = before;
  let waitedMs = 0;
  while ((now.status !== 0 || !(now.skinC <= target)) && waitedMs < limitMs) {
    await pause(15_000);
    waitedMs += 15_000;
    now = parseThermal(adb('shell', 'dumpsys', 'thermalservice'));
  }
  const row = { time: new Date().toISOString(), label, before, after: now, waitedMs, cooled: now.status === 0 && now.skinC <= target };
  if (process.env.BENCH_THERMAL_LOG) appendFileSync(process.env.BENCH_THERMAL_LOG, JSON.stringify(row) + '\n');
  return row;
}
