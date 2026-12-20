import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync,writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { arms, cases, order, validate } from './protocol.mjs';

const pct=(xs,p)=>[...xs].sort((a,b)=>a-b)[Math.floor(xs.length*p)];
function summary(xs) {
  assert.equal(xs.length,6);
  const sorted=[...xs].sort((a,b)=>a-b);
  return {median:(sorted[2]+sorted[3])/2,min:sorted[0],max:sorted[5]};
}
const map=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));

export function summarize(rows, names=arms) {
  const ops = [...new Set(rows.flatMap(row=>row.samples.map(s=>s.op)))].filter(op=>op!=='dirty');
  return ops.map(op=>{
    const runs=map(names,arm=>Array.from({length:6},(_,i)=>{
      const samples=rows.filter(r=>r.arm===arm && r.trial===i+1)
        .flatMap(r=>r.samples.filter(s=>s.op===op));
      assert(samples.length,'Missing '+op+' '+arm);
      const elapsed=samples.map(s=>s.ms);
      // Union of the observed intervals, including overlapping plugin calls only once.
      const plugin=samples.map(s=>{
        let end=0,total=0;
        for(const c of s.calls) {
          const stop=c.offset+c.ms;
          total+=Math.max(0,stop-Math.max(end,c.offset));
          end=Math.max(end,stop);
        }
        return total;
      });
      const query=samples.map(s=>s.calls.reduce((ms,c)=>ms+(c.method==='query'?c.ms:0),0));
      return {p50:pct(elapsed,.5),p95:pct(elapsed,.95),plugin:pct(plugin,.5),query:pct(query,.5),
        outside:pct(elapsed.map((v,i)=>v-plugin[i]),.5)};
    }));
    const stats=map(names,arm=>map(Object.keys(runs[arm][0]),k=>summary(runs[arm].map(r=>r[k]))));
    const delta=map(names.filter(a=>a!=='sqlite'),arm=>map(['p50','p95'],k=>
      summary(runs.sqlite.map((r,i)=>r[k]-runs[arm][i][k]))));
    const closer=map(['p50','p95'],k=>runs.sqlite.filter((r,i)=>
      Math.abs(r[k]-runs.direct[i][k])<Math.abs(r[k]-runs.classic[i][k])).length);
    return {op,stats,delta,closer,runs};
  });
}

export function readSession(dir) {
  const read=f=>readFileSync(dir+'/'+f);
  const sha=f=>createHash('sha256').update(read(f)).digest('hex');
  const meta=JSON.parse(read('complete.json'));
  const start=JSON.parse(read('start.json'));
  assert.equal(meta.mode,'measure');
  assert.equal(start.mode,meta.mode);
  assert.equal(start.boot,meta.boot);
  assert.equal(meta.session,start.session);
  assert.equal(meta.samples,sha('samples.jsonl'));
  assert.equal(meta.start,sha('start.json'));
  assert.equal(sha('probe.js'),start.files['.tmp/'+meta.session+'/probe.js']);
  const all=read('samples.jsonl').toString().trim().split('\n').map(JSON.parse);
  const rows=all.filter(r=>!r.assetWarning);
  for(const w of all.filter(r=>r.assetWarning)) {
    assert(w.assetWarning.url==='https://localhost/favicon.ico' && w.assetWarning.message.includes('404') && !w.error);
  }
  let i=0;
  for(let t=0;t<6;t++) for(const arm of order(t)) for(const {scope,size} of cases) {
    const row=rows[i++];
    assert(row && !row.error && row.trial===t+1 && row.arm===arm && row.scope===scope && row.size===size);
    validate(row);
  }
  assert.equal(rows.length,i);
  return {meta,hashes:start.hashes,rows:rows.length,assetWarnings:all.length-i,results:summarize(rows)};
}

if (resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const dir=process.argv[2];
  const data=readSession(dir);
  writeFileSync(dir+'/report.json',JSON.stringify(data,null,2)+'\n',{flag:'wx'});
  for(const r of data.results) console.log(r.op,...arms.map(a=>r.stats[a].p50.median.toFixed(2)),r.closer);
}
