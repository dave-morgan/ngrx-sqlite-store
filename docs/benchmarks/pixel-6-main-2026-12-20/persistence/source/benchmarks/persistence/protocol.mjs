import assert from 'node:assert/strict';
export const arms = ['classic','direct','drizzle','sqlite','typeorm','ionic'];
export const cases = [
  {scope:'flat',size:5000}, {scope:'workflow',size:50}, {scope:'ui',size:10000},
];
export function order(index) {
  return arms.map((_,i) => arms[(index + i)%arms.length]);
}
export function validate(row, smoke=false) {
  const {arm,scope,size,samples} = row;
  assert(arms.includes(arm) && cases.some(c => c.scope === scope && c.size === size));
  assert.equal(row.verified,arm==='classic'?'UI':arm==='sqlite'?'committed':'reopened');
  if (arm!=='classic') assert.deepEqual(row.settings,{journal_mode:'wal',synchronous:1,cache_size:-512});
  const counts = scope==='flat' ? {single:30,ten:20,replace:20}
    : scope==='workflow' ? {d1:30,d4:30,d10:30,dirty:10,reset:10,append100:10} : {tick:200};
  const seen = new Map();
  for (const {op,i,ms,calls} of samples) {
    assert(Object.hasOwn(counts,op) && Number.isFinite(ms) && ms>=0);
    assert.equal(i,seen.get(op)??0);
    seen.set(op,i+1);
    for (const call of calls) {
      assert(Number.isFinite(call.ms) && call.ms>=0 && call.offset>=0 && call.ms+call.offset<=ms+0.001);
    }
    if (arm==='classic') assert.equal(calls.length,0);
    else if (arm==='sqlite') assert(calls.some(c=>['executeSet','run','execute'].includes(c.method)));
    else {
      assert.equal(calls.length,1);
      assert.equal(calls[0].method,'run');
      assert(calls[0].changes>0);
    }
  }
  for (const [op,n] of Object.entries(counts)) assert.equal(seen.get(op),smoke?2:n);
}
