import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync, readdirSync } from 'node:fs';
import { join,relative } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import { boundedShapesStep, prepareShapesDocument, settleShapes, waitForHarnessReady } from '../../tools/shapes-lifecycle.mjs';
import { bundle } from '../../benchmarks/persistence/bundle.mjs';
import { arms, cases, order, validate } from '../../benchmarks/persistence/protocol.mjs';

const [mode, session] = process.argv.slice(2);
assert(['smoke','measure'].includes(mode) && /^p19-[a-z0-9-]+$/.test(session));
const smoke = mode === 'smoke';
const dir = '.tmp/' + session;
mkdirSync(dir);
const save = (file,data) => writeFileSync(join(dir,file),typeof data==='string'?data:JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const log = data => appendFileSync(join(dir,'samples.jsonl'),JSON.stringify(data)+'\n');
const sha = f => createHash('sha256').update(readFileSync(f)).digest('hex');
const read = f => JSON.parse(readFileSync(f,'utf8'));
const config = read('.tmp/benchmark-device.json');
assert(config.userAuthorizedIsolation && config.serial==='emulator-5556' && config.avd==='Ngrx_SQLite_Benchmark_API35'
  && config.dataPartitionBytes===17179869184 && config.webviewVersion==='154.0.8037.106');
const port=19387;
const adb = (...args) => execFileSync(join(process.env.ANDROID_HOME,'platform-tools/adb.exe'),['-s',config.serial,...args],
  {encoding:'utf8',timeout:60000,windowsHide:true}).trim();
const base='dev.ngrxsqlite.harness';
const validation=read('.tmp/phase19v2/validate-finalization.json');
const finished=read('.tmp/phase19v2/validate.exit.json');
assert(validation.complete&&validation.checks.every(c=>c.code===0&&!c.signal)&&finished.code===0&&!finished.signal);
const hashes={...read('.tmp/phase17/accept-provenance.json').apkHashes,candidate:validation.apkSha256};
assert.equal(hashes.sqlite,'5e44087e80a2d4b6cf329a85547c30d977591144a0aa167d536ccf8c26a26289');
assert.equal(hashes.classic,'58ad9c2ab62cb9e1ec71004f80bbad22a67edb82b12496698e2ebba5e0526311');
const candidate='.tmp/phase19v2/apks/sqlite.apk';
assert.equal(sha(candidate),hashes.candidate);
assert.notEqual(hashes.candidate,hashes.sqlite);
for(const [f,h] of Object.entries(validation.sourceHashes))assert.equal(sha(f),h);
let active='sqlite';
function installed(impl,key) {
 const location=adb('shell','pm','path',base+'.'+impl);
 assert(location.startsWith('package:/data/app/') && location.endsWith('/base.apk') && !location.includes('\n'));
 assert.equal(adb('shell','sha256sum',location.slice(8)).split(/\s+/)[0],hashes[key]);
}
function install(key) {
 const apk=key==='candidate'?candidate:'.tmp/phase17/apks/sqlite.apk';
 assert.equal(sha(apk),hashes[key]);
 assert(adb('install','-r',apk).includes('Success'));
 installed('sqlite',key);
 active=key;
}
function verify() {
  assert.equal(adb('emu','avd','name').split(/\r+\n/)[0],config.avd);
  assert.equal(adb('shell','getprop','ro.build.version.sdk'),'35');
  assert(adb('shell','dumpsys','webviewupdate').split('\n').find(l=>l.includes('Current WebView package')).includes(config.webviewVersion));
  for(const impl of ['classic','sqlite']) {
    const apk='.tmp/phase17/apks/'+impl+'.apk';
    assert.equal(sha(apk),hashes[impl]);
    installed(impl,impl==='sqlite'?active:impl);
  }
  return adb('shell','cat','/proc/sys/kernel/random/boot_id');
}

const boot=verify();
const {source,inputs}=await bundle();
save('probe.js',source);
const files=[...new Set([...inputs.map(f=>relative('.',f).replaceAll('\\','/')),
  ...readdirSync('benchmarks/persistence',{withFileTypes:true}).filter(f=>f.isFile()).map(f=>'benchmarks/persistence/'+f.name),
  '.tmp/phase19v2/workflow.mjs','.tmp/phase19v2/validate-finalization.json',...Object.keys(validation.sourceHashes),'tools/shapes-lifecycle.mjs','.tmp/benchmark-device.json','package-lock.json',dir+'/probe.js'])];
const manifest=()=>Object.fromEntries(files.map(f=>[f,sha(f)]));
const before=manifest();
save('start.json',{session,mode,boot,hashes,config,pid:process.pid,time:new Date(),files:before});
for (const f of files.filter(f=>!f.includes('node_modules/')&&!f.startsWith(dir+'/'))) {
  const file='source/'+f;
  mkdirSync(join(dir,file,'..'),{recursive:true});
  writeFileSync(join(dir,file),readFileSync(f),{flag:'wx'});
}

async function trial(trial,variant,{scope,size}) {
  const arm=variant==='candidate'?'sqlite':variant;
  const impl=arm==='sqlite'?'sqlite':'classic';
  const pkg=base+'.'+impl;
  let browser,page,forwarded=false;
  const errors=[];
  console.log(new Date().toISOString(),trial,arm,scope,size);
  try {
    assert.equal(adb('shell','cat','/proc/sys/kernel/random/boot_id'),boot);
    if(impl==='sqlite')install(variant);
    else installed('classic','classic');
    console.log('verified apk',variant,hashes[impl==='sqlite'?variant:'classic']);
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
        log({trial,variant,arm,scope,assetWarning:{url,message}});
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
    log({trial,variant,apk:hashes[impl==='sqlite'?variant:'classic'],...row});
    assert.deepEqual(errors,[]);
    validate(row,smoke);
    console.log('verified',row.verified,row.samples.length);
  } catch(e) {
    let partial;
    if(page && !page.isClosed()) {
      try { partial=await boundedShapesStep('save partial',()=>page.evaluate(()=>window.comparisonSamples),5000); }
      catch(readError) { errors.push('Partial retrieval failed '+readError); }
    }
    log({trial,variant,arm,scope,size,error:e.stack,errors,partial});
    throw e;
  } finally {
    try { if(browser) await browser.close(); }
    finally {
      if(forwarded) adb('forward','--remove','tcp:'+port);
      adb('shell','am','force-stop',pkg);
    }
  }
}
const rotations=[
 ['classic','sqlite','candidate','direct'],
 ['direct','candidate','sqlite','classic'],
 ['sqlite','direct','classic','candidate'],
 ['candidate','classic','direct','sqlite'],
 ['direct','sqlite','candidate','classic'],
 ['classic','candidate','sqlite','direct'],
];
for(const [i,arr] of rotations.entries()) for(const variant of arr)
 await trial(i+1,variant,cases.find(c=>c.scope==='workflow'));
assert.equal(verify(),boot);
for(const [f,h] of Object.entries(validation.sourceHashes))assert.equal(sha(f),h);
assert.deepEqual(manifest(),before);
save('complete.json',{session,mode,boot,time:new Date(),samples:sha(dir+'/samples.jsonl'),start:sha(dir+'/start.json')});
console.log('COMPLETE',session);
