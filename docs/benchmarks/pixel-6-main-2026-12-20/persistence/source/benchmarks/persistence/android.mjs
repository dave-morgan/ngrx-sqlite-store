import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync, readdirSync } from 'node:fs';
import { join,relative } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import { boundedShapesStep, prepareShapesDocument, settleShapes, waitForHarnessReady } from '../../tools/shapes-lifecycle.mjs';
import { coolDown } from '../../tools/android-physical.mjs';
import { bundle } from './bundle.mjs';
import { arms, cases, order, validate } from './protocol.mjs';

const [mode, session] = process.argv.slice(2);
assert(['smoke','measure'].includes(mode) && /^p18-[a-z0-9-]+$/.test(session));
const smoke = mode === 'smoke';
const dir = '.tmp/' + session;
mkdirSync(dir);
const save = (file,data) => writeFileSync(join(dir,file),typeof data==='string'?data:JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const log = data => appendFileSync(join(dir,'samples.jsonl'),JSON.stringify(data)+'\n');
const sha = f => createHash('sha256').update(readFileSync(f)).digest('hex');
const read = f => JSON.parse(readFileSync(f,'utf8'));
const configFile = process.env.BENCH_DEVICE_CONFIG ?? '.tmp/benchmark-device.json';
const config = read(configFile);
assert(config.physical ? config.userAuthorizedIsolation && !config.serial.startsWith('emulator-') : config.userAuthorizedIsolation && config.serial==='emulator-5556' && config.avd==='Ngrx_SQLite_Benchmark_API35'
  && config.dataPartitionBytes===17179869184 && config.webviewVersion==='154.0.8037.106');
const port=19387;
const adb = (...args) => execFileSync(join(process.env.ANDROID_HOME,'platform-tools/adb.exe'),['-s',config.serial,...args],
  {encoding:'utf8',timeout:60000,windowsHide:true}).trim();
const base='dev.ngrxsqlite.harness';
// BENCH_APK_DIR: a folder made by tools/android-build-apks.mjs, instead of the frozen phase 17 builds.
const apkDir = process.env.BENCH_APK_DIR ?? '.tmp/phase17/apks';
const hashes=read(process.env.BENCH_APK_DIR ? join(apkDir,'build.json') : '.tmp/phase17/accept-provenance.json').apkHashes;
function verify() {
  if(config.physical) assert.equal(adb('shell','getprop','ro.product.model'),config.model);
  else assert.equal(adb('emu','avd','name').split(/\r+\n/)[0],config.avd);
  assert.equal(adb('shell','getprop','ro.build.version.sdk'),config.physical?config.sdk:'35');
  assert(adb('shell','dumpsys','webviewupdate').split('\n').find(l=>l.includes('Current WebView package')).includes(config.webviewVersion));
  for(const impl of ['classic','sqlite']) {
    const apk=join(apkDir,impl+'.apk');
    assert.equal(sha(apk),hashes[impl]);
    const installed=adb('shell','pm','path',base+'.'+impl);
    assert(/^package:\/data\/app\/[^\s]+\/base.apk$/.test(installed));
    assert.equal(adb('shell','sha256sum',installed.slice(8)).split(/\s+/)[0],hashes[impl]);
  }
  return adb('shell','cat','/proc/sys/kernel/random/boot_id');
}

const boot=verify();
const {source,inputs}=await bundle();
save('probe.js',source);
const files=[...new Set([...inputs.map(f=>relative('.',f).replaceAll('\\','/')),
  ...readdirSync('benchmarks/persistence',{withFileTypes:true}).filter(f=>f.isFile()).map(f=>'benchmarks/persistence/'+f.name),
  'tools/shapes-lifecycle.mjs','tools/android-physical.mjs',...(config.physical?[]:[configFile]),'package-lock.json',dir+'/probe.js'])];
const manifest=()=>Object.fromEntries(files.map(f=>[f,sha(f)]));
const before=manifest();
// A phone's serial identifies its owner, so it is not recorded.
save('start.json',{session,mode,boot,hashes,config:config.physical?{...config,serial:undefined}:config,pid:process.pid,time:new Date(),files:before});
for (const f of files.filter(f=>!f.includes('node_modules/')&&!f.startsWith(dir+'/'))) {
  const file='source/'+f;
  mkdirSync(join(dir,file,'..'),{recursive:true});
  writeFileSync(join(dir,file),readFileSync(f),{flag:'wx'});
}

async function trial(trial,arm,{scope,size}) {
  const impl=arm==='sqlite'?'sqlite':'classic';
  const pkg=base+'.'+impl;
  let browser,page,forwarded=false;
  const errors=[];
  console.log(new Date().toISOString(),trial,arm,scope,size);
  try {
    assert.equal(adb('shell','cat','/proc/sys/kernel/random/boot_id'),boot);
    assert.equal(adb('shell','pm','clear',pkg),'Success');
    assert(!adb('shell','am','start','-n',pkg+'/'+base+'.MainActivity').includes('Error'));
    let socket;
    for(let i=0;i<100;i++) {
      await wait(200);
      const pid=adb('shell','ps','-A').split('\n').find(l=>l.trim().endsWith(' '+pkg))?.trim().split(/\s+/)[1];
      if(pid && adb('shell','cat','/proc/net/unix').includes('@webview_devtools_remote_'+pid)) {
        socket='webview_devtools_remote_'+pid;
        break;
      }
    }
    assert(socket,'Missing WebView');
    adb('forward','--no-rebind','tcp:'+port,'localabstract:'+socket);
    forwarded=true;
    browser=await chromium.connectOverCDP('http://127.0.0.1:'+port,{timeout:20000});
    const pages=browser.contexts()[0].pages();
    assert.equal(pages.length,1);
    page=pages[0];
    page.on('pageerror',e=>errors.push(String(e)));
    const problem=(url,message)=>{
      if(url==='https://localhost/favicon.ico' && message.includes('404'))
        log({trial,arm,scope,assetWarning:{url,message}});
      else errors.push(url+' '+message);
    };
    page.on('response',r=>{if(r.status()>=400) problem(r.url(),String(r.status()));});
    page.on('console',m=>{if(m.type()==='error')problem(m.location().url,m.text().slice(0,500));});
    await waitForHarnessReady(page);
    assert.equal(await page.evaluate(()=>window.__harness.impl),impl);
    if(scope==='ui') {
      const ready = n => page.waitForFunction(t => new RegExp('(^|\\D)'+t+' total').test(
        document.querySelector('[data-testid=todo-summary]')?.textContent ?? ''),n,{timeout:300000});
      await ready(500);
      await page.evaluate(async n=>{
        window.__harness.dispatch({type:'[Seed] Reset'});
        await window.__harness.settle();
        localStorage.setItem('harness:seed',String(n));
      },size);
      if (impl==='sqlite') await ready(0);
      await page.goto('https://localhost/todos?seed='+size);
      await ready(size);
      await page.getByTestId('nav-diagnostics').click();
      await page.waitForURL('**/diagnostics');
    } else {
      await prepareShapesDocument(page,scope==='flat'?size:50);
      await page.goto('https://localhost/shapes/'+scope);
      await page.waitForFunction(({scope,size})=>window.__shapes && (scope==='flat'
        ? document.querySelector('[data-testid=flat-count]')?.textContent.trim()===size+' keys'
        : document.querySelector('[data-testid=wf-step]')?.textContent.trim()==='1'),{scope,size},{timeout:120000});
    }
    await settleShapes(page);
    await page.evaluate(source+'\n;globalThis.comparison=comparison;void 0;\n//# sourceURL=comparison.js');
    await wait(300);
    assert.deepEqual(errors,[]);
    const row=await boundedShapesStep(arm+' '+scope,()=>page.evaluate(args=>window.comparison.run(args),{arm,scope,size,smoke}));
    log({trial,...row});
    assert.deepEqual(errors,[]);
    validate(row,smoke);
    console.log('verified',row.verified,row.samples.length);
  } catch(e) {
    let partial;
    if(page && !page.isClosed()) {
      try { partial=await boundedShapesStep('save partial',()=>page.evaluate(()=>window.comparisonSamples),5000); }
      catch(readError) { errors.push('Partial retrieval failed '+readError); }
    }
    log({trial,arm,scope,size,error:e.stack,errors,partial});
    throw e;
  } finally {
    try { if(browser) await browser.close(); }
    finally {
      if(forwarded) adb('forward','--remove','tcp:'+port);
      adb('shell','am','force-stop',pkg);
    }
  }
}
for(let i=0;i<(smoke?1:arms.length);i++) {
  for(const arm of order(i)) {
    await coolDown(adb,`persistence ${arm} t${i+1}`);
    for(const group of cases) await trial(i+1,arm,group);
  }
}
assert.equal(verify(),boot);
assert.deepEqual(manifest(),before);
save('complete.json',{session,mode,boot,time:new Date(),samples:sha(dir+'/samples.jsonl'),start:sha(dir+'/start.json')});
console.log('COMPLETE',session);
