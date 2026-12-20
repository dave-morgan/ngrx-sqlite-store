import test from 'node:test';
import assert from 'node:assert/strict';
import { summarize } from './report.mjs';

test('use median across trials, count paired directions and retain the tail', () => {
  const trials=[1,2,3,4,5,6].flatMap((n,i)=>['classic','direct','sqlite'].map(arm=>{
    const value=arm==='classic'?1:arm==='direct'?6:[2,7,8,7,8,150][i];
    return {trial:n,arm,samples:Array.from({length:20},(_,i)=>({
      op:'tick', ms:i===19?value+12:value, calls:arm==='classic'?[]:[{method:'run',ms:value-1,offset:0}],
    }))};
  }));
  const row=summarize(trials,['classic','direct','sqlite'])[0];
  assert.equal(row.stats.sqlite.p50.median,7.5);
  assert.deepEqual(row.stats.sqlite.p95,{median:19.5,min:14,max:162});
  assert.equal(row.stats.sqlite.outside.median,1);
  assert.equal(row.closer.p50,5);
  assert.equal(row.delta.direct.p50.median,1.5);
  assert.throws(()=>summarize(trials.slice(1),['classic','direct','sqlite']));
});
