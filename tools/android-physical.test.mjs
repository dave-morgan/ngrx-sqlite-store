import test from 'node:test';
import assert from 'node:assert/strict';
import { coolDown, ownRenderers, parseThermal, rendererPids } from './android-physical.mjs';

const ps = 'u0_i1 529 1 com.google.android.webview:sandboxed_process0:x\nu0_i2 19012 1 com.google.android.webview:sandboxed_process0:x\nu0 7 1 other\n';
const services = `ACTIVITY MANAGER SERVICES
  * ServiceRecord{15a u0 dev.h/org.chromium.content.app.SandboxedProcessService0:0 c:dev.h}
    app=ProcessRecord{c0e 19012:com.google.android.webview:sandboxed_process0/u0a184i59}
    * Client AppBindRecord{ce ProcessRecord{d2 18957:dev.h/u0a184}}
  * ServiceRecord{99 u0 dev.h/.Other c:dev.h}
    app=ProcessRecord{aa 529:dev.h/u0a1}
`;
const adb = (...a) => (a.includes('ps') ? ps : services);
test('counts only the measured app\'s renderer on a phone', () => {
  assert.deepEqual(ownRenderers(services), ['19012']);
  assert.deepEqual(rendererPids(adb, 'dev.h', { physical: true }), ['19012']);
  assert.throws(() => rendererPids((...a) => (a.includes('ps') ? ps : ''), 'dev.h', { physical: true }), /No WebView renderer/);
});
test('keeps every renderer on the emulator', () => {
  assert.deepEqual(rendererPids(adb, 'dev.h', {}), ['529', '19012']);
});

const thermal = (status, skin) => `Thermal Status: ${status}
Cached temperatures:
	Temperature{mValue=99.0, mType=3, mName=VIRTUAL-SKIN, mStatus=0}
Current temperatures from HAL:
	Temperature{mValue=${skin}, mType=3, mName=VIRTUAL-SKIN, mStatus=0}
`;
test('reads the current skin temperature, not the cached one', () => {
  assert.deepEqual(parseThermal(thermal(0, 33.07)), { status: 0, skinC: 33.07 });
});
test('cool-down waits for an unthrottled cool phone and reports a missed target', async () => {
  const readings = [thermal(1, 40), thermal(0, 38), thermal(0, 36)];
  const io = (...a) => (a.includes('power') ? 'mWakefulness=Awake' : readings.length > 1 ? readings.shift() : readings[0]);
  const config = { physical: true, skinTargetC: 37 };
  const pause = async () => {};
  const row = await coolDown(io, 'x', { config, pause });
  assert.equal(row.waitedMs, 30_000);
  assert.ok(row.cooled);
  const hot = await coolDown((...a) => (a.includes('power') ? 'mWakefulness=Awake' : thermal(0, 41)), 'x', { config, pause, limitMs: 30_000 });
  assert.equal(hot.cooled, false);
  await assert.rejects(coolDown(() => 'mWakefulness=Asleep', 'x', { config, pause }), /screen is off/);
  assert.equal(await coolDown(() => assert.fail(), 'x', { config: {} }), undefined);
});
