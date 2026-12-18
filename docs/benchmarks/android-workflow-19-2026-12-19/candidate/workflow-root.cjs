const fs=require('fs'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const prefix='.tmp/phase19v2/'+process.argv[2];assert(['workflow'].includes(process.argv[2]));
const path=prefix+'.cjs',start=new Date().toISOString();assert(!fs.existsSync(prefix+'.exit.json'));
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const fd=fs.openSync(prefix+'.log','wx');
const c=cp.spawn(process.execPath,['.tmp/phase19v2/workflow.mjs','measure','p19-workflow1'],{windowsHide:true,stdio:['ignore',fd,fd]});
console.log('root',c.pid);
c.once('exit',(code,signal)=>{fs.closeSync(fd);fs.writeFileSync(prefix+'.exit.json',JSON.stringify({pid:c.pid,code,signal,start,end:new Date().toISOString(),runner:hash('.tmp/phase19v2/workflow.mjs'),output:hash(prefix+'.log')},null,2),{flag:'wx'});console.log('exit',code,signal);process.exitCode=code??1;});
