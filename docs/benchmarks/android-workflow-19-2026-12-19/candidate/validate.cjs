const fs=require('fs'),cp=require('child_process'),crypto=require('crypto');
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const status='.tmp/phase19v2/validate-finalization.json';if(fs.existsSync(status))throw Error('Refuse overwrite');
const driver='projects/ngrx-sqlite-store/src/lib/schema/node-writer.ts';
const out={started:new Date().toISOString(),pid:process.pid,candidate:'19 workflow root projection and array append',sourceHashes:{[driver]:hash(driver)},checks:[]};
const tree=(base)=>Object.fromEntries(fs.readdirSync(base,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>{const file=require('path').join(f.parentPath,f.name).replaceAll('\\','/');return [file,hash(file)]}));
out.sourceHashes={...tree('projects/ngrx-sqlite-store/src'),...tree('projects/harness/src'),...tree('tools'),...tree('formal'),...Object.fromEntries(['angular.json','tsconfig.json','package-lock.json','package.json','.tmp/benchmark-device.json','.tmp/phase19v2/validate.cjs','.tmp/phase19v2/e2e-compiled.config.ts','.tmp/phase19v2/static-e2e-server.cjs'].map(f=>[f,hash(f)]))};
for(const f of Object.keys(out.sourceHashes)){const dest='.tmp/phase19v2/snapshot/'+f;fs.mkdirSync(require('path').dirname(dest),{recursive:true});fs.copyFileSync(f,dest,fs.constants.COPYFILE_EXCL);}
const save=()=>fs.writeFileSync(status,JSON.stringify(out,null,2)+'\n');
for(const[name,command]of[
 ['formal','npm.cmd run verify:formal'],
 ['library','npx.cmd ng test ngrx-sqlite-store --watch=false'],
 ['tools','node --no-experimental-webstorage --test tools/*.test.mjs benchmarks/persistence/*.test.mjs'],
 ['harness','npx.cmd ng test harness --watch=false'],
 ['e2e-app-classic','npx.cmd ng build harness --configuration=development,classic --output-path=.tmp/phase19v2/e2e-dist-classic'],
 ['e2e-app-sqlite','npx.cmd ng build harness --configuration=development,sqlite --output-path=.tmp/phase19v2/e2e-dist-sqlite'],
 ['e2e','npx.cmd playwright test --config .tmp/phase19v2/e2e-compiled.config.ts'],
 ['library-build','npx.cmd ng build ngrx-sqlite-store'],
 ['apk-build','node tools/android-bench.mjs --serial emulator-5556 --impl sqlite --build-only true']]){
 if(name==='e2e')out.assets={...tree('.tmp/phase19v2/e2e-dist-classic'),...tree('.tmp/phase19v2/e2e-dist-sqlite')};
 const file=`.tmp/phase19v2/${name}.log`,fd=fs.openSync(file,'wx');let r;
 try{r=cp.spawnSync('cmd.exe',['/d','/s','/c',command],{stdio:['ignore',fd,fd],windowsHide:true});}finally{fs.closeSync(fd);}
 out.checks.push({name,command,code:r.status,signal:r.signal,file,sha256:hash(file)});save();
 if(r.error||r.status!==0){out.complete=false;save();throw Error(name+' failed '+r.status);}
 if(name==='e2e')require('assert/strict').deepEqual(out.assets,{...tree('.tmp/phase19v2/e2e-dist-classic'),...tree('.tmp/phase19v2/e2e-dist-sqlite')});
 if(name==='library-build')for(const f of fs.readdirSync('dist/ngrx-sqlite-store/types').filter(f=>f.endsWith('.d.ts')))require('assert/strict').equal(hash('dist/ngrx-sqlite-store/types/'+f),hash('.tmp/phase19v2/'+f),f);
 console.log(name+' PASS');}
fs.mkdirSync('.tmp/phase19v2/apks');fs.copyFileSync('.tmp/benchmark-apks/sqlite.apk','.tmp/phase19v2/apks/sqlite.apk');fs.copyFileSync('.tmp/phase17/apks/classic.apk','.tmp/phase19v2/apks/classic.apk');
fs.mkdirSync('.tmp/phase19v2/source');fs.copyFileSync(driver,'.tmp/phase19v2/source/node-writer.ts');
out.apkSha256=hash('.tmp/phase19v2/apks/sqlite.apk');out.sourceHashesAfter=Object.fromEntries(Object.keys(out.sourceHashes).map(f=>[f,hash(f)]));require('assert/strict').deepEqual(out.sourceHashes,out.sourceHashesAfter);out.complete=true;out.finished=new Date().toISOString();save();
console.log('19_VALIDATION_DONE');
