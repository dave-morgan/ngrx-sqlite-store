const fs=require('fs'),cp=require('child_process'),crypto=require('crypto');
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const status='.tmp/phase19b/isolated/validate-finalization.json';if(fs.existsSync(status))throw Error('Refuse overwrite');
const driver='projects/ngrx-sqlite-store/src/lib/schema/node-writer.ts';
const out={started:new Date().toISOString(),pid:process.pid,candidate:'19b sibling paths and packed byte counts',sourceHashes:{[driver]:hash(driver)},checks:[]};
const tree=(base)=>Object.fromEntries(fs.readdirSync(base,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>{const file=require('path').join(f.parentPath,f.name).replaceAll('\\','/');return [file,hash(file)]}));
out.sourceHashes={...tree('projects/ngrx-sqlite-store/src'),...tree('projects/harness/src'),...tree('tools'),...tree('formal'),...Object.fromEntries(['.tmp/phase19b/isolated/check.mjs','angular.json','tsconfig.json','package-lock.json','package.json','.tmp/benchmark-device.json','.tmp/phase19b/isolated/validate.cjs','.tmp/phase19b/isolated/e2e-compiled.config.ts','.tmp/phase19b/isolated/static-e2e-server.cjs'].map(f=>[f,hash(f)]))};
for(const f of Object.keys(out.sourceHashes)){const dest='.tmp/phase19b/isolated/snapshot/'+f;fs.mkdirSync(require('path').dirname(dest),{recursive:true});fs.copyFileSync(f,dest,fs.constants.COPYFILE_EXCL);}
const save=()=>fs.writeFileSync(status,JSON.stringify(out,null,2)+'\n');
for(const[name,command]of[
 ['formal','node .tmp/phase19b/isolated/check.mjs && lean -DwarningAsError=true formal/Contracts.lean'],
 ['library','npx.cmd ng test ngrx-sqlite-store --watch=false'],
 ['tools','node --no-experimental-webstorage --test tools/*.test.mjs benchmarks/persistence/*.test.mjs'],
 ['harness','npx.cmd ng test harness --watch=false'],
 ['e2e-app-classic','npx.cmd ng build harness --configuration=development,classic --output-path=.tmp/phase19b/isolated/e2e-dist-classic'],
 ['e2e-app-sqlite','npx.cmd ng build harness --configuration=development,sqlite --output-path=.tmp/phase19b/isolated/e2e-dist-sqlite'],
 ['e2e','npx.cmd playwright test --config .tmp/phase19b/isolated/e2e-compiled.config.ts'],
 ['library-build','npx.cmd ng build ngrx-sqlite-store'],
]) {
 if(name==='e2e')out.assets={...tree('.tmp/phase19b/isolated/e2e-dist-classic'),...tree('.tmp/phase19b/isolated/e2e-dist-sqlite')};
 const file=`.tmp/phase19b/isolated/${name}.log`,fd=fs.openSync(file,'wx');let r;
 try{r=cp.spawnSync('cmd.exe',['/d','/s','/c',command],{stdio:['ignore',fd,fd],windowsHide:true});}finally{fs.closeSync(fd);}
 out.checks.push({name,command,code:r.status,signal:r.signal,file,sha256:hash(file)});save();
 if(r.error||r.status!==0){out.complete=false;save();throw Error(name+' failed '+r.status);}
 if(name==='e2e')require('assert/strict').deepEqual(out.assets,{...tree('.tmp/phase19b/isolated/e2e-dist-classic'),...tree('.tmp/phase19b/isolated/e2e-dist-sqlite')});
 console.log(name+' PASS');}

out.apkSha256=hash('.tmp/phase19b/apks/sqlite.apk');out.sourceHashesAfter=Object.fromEntries(Object.keys(out.sourceHashes).map(f=>[f,hash(f)]));require('assert/strict').deepEqual(out.sourceHashes,out.sourceHashesAfter);out.complete=true;out.finished=new Date().toISOString();save();
