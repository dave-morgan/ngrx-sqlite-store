const fs=require('node:fs'),cp=require('node:child_process'),crypto=require('node:crypto'),ts=require('typescript'),assert=require('assert/strict');
const d='.tmp/phase19b/', load=f=>JSON.parse(fs.readFileSync(d+f)),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const out=load('validate-finalization.json'), prior=load('validate.exit.json');
assert.equal(prior.code,0);
assert.equal(prior.runner,sha(d+'validate.cjs'));assert.equal(prior.output,sha(d+'validate.log'));
assert.equal(out.checks.length,8);
for(const c of out.checks){assert.equal(c.code,0);assert.equal(c.signal,null);assert.equal(c.sha256,sha(c.file));}
for(const [f,h] of Object.entries(out.assets))assert.equal(sha(f),h);
function verify(){for(const [f,h] of Object.entries(out.sourceHashes)){assert.equal(sha(f),h);assert.equal(sha(d+'snapshot/'+f),h);}}
verify();
const dir='dist/ngrx-sqlite-store/types/';
const files=['ngrx-sqlite-store.d.ts','ngrx-sqlite-store-entity.d.ts'];
const program=ts.createProgram(files.flatMap(f=>[d+f,dir+f]),{noEmit:true,skipLibCheck:true,module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ESNext});
const checker=program.getTypeChecker();
const publicNames=f=>checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(f))).map(x=>x.name).sort();
out.declarations={};
for(const f of files){
 const names=publicNames(dir+f);
 assert.deepEqual(names,publicNames(d+f));assert(names.length>0&&!names.includes('readTransactionRoot'));
 const added="declare function readTransactionRoot(exec: Pick<SqlExecutor, 'query'>, path: string, onRows: (rows: NodeRow[]) => void): Promise<unknown | undefined>;\n";
 const original=fs.readFileSync(d+f,'utf8'),current=fs.readFileSync(dir+f,'utf8');
 assert.equal(current.replace(added,''),original);
 out.declarations[f]={exports:names,before:sha(d+f),after:sha(dir+f),internal:current===original?null:added};
 fs.copyFileSync(dir+f,d+'built-'+f,fs.constants.COPYFILE_EXCL);
 console.log(f,names.length,'exports matched');
}
out.validationExit=prior;out.continuation={pid:process.pid,started:new Date(),file:sha(__filename)};
const command='node tools/android-bench.mjs --serial emulator-5556 --impl sqlite --build-only true';
const file=d+'apk-build.log',fd=fs.openSync(file,'wx');
const r=cp.spawnSync('cmd.exe',['/d','/s','/c',command],{stdio:['ignore',fd,fd],windowsHide:true});fs.closeSync(fd);
out.checks.push({name:'apk-build',command,code:r.status,signal:r.signal,file,sha256:sha(file)});
assert.equal(r.status,0);assert(!r.signal&&!r.error);
fs.mkdirSync(d+'apks');
for(const [a,from] of Object.entries({sqlite:'.tmp/benchmark-apks/',classic:'.tmp/phase17/apks/'}))fs.copyFileSync(from+a+'.apk',d+'apks/'+a+'.apk',fs.constants.COPYFILE_EXCL);
out.apkSha256=sha(d+'apks/sqlite.apk');
verify();out.sourceHashesAfter=Object.fromEntries(Object.keys(out.sourceHashes).map(f=>[f,sha(f)]));out.complete=true;out.finished=new Date();
fs.writeFileSync(d+'validated.json',JSON.stringify(out,null,2),{flag:'wx'});console.log('Frozen APK',out.apkSha256);
