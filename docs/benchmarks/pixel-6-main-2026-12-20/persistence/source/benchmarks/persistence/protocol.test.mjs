import assert from 'node:assert/strict';
import test from 'node:test';
import { validate, order, arms } from './protocol.mjs';

test('each arm occupies every slot once over six rounds', () => {
  for (let i=0;i<6;i++) assert.deepEqual(new Set(arms.map((_,j) => order(j)[i])),new Set(arms));
});
test('fail closed on missing, invalid, duplicated or uncommitted samples', () => {
  const row = {arm:'direct', scope:'ui',size:10000,verified:'reopened',settings:{journal_mode:'wal',synchronous:1,cache_size:-512},
    samples:Array.from({length:200}, (_,i) => ({op:'tick',i,ms:6,calls:[{method:'run',ms:5,offset:0.4,changes:1}]}))};
  validate(row);
  for (const mutate of [x=>x.samples.pop(), x=>x.samples[1].i=0, x=>x.samples[2].ms=NaN,
    x=>x.samples[0].calls=[],x=>x.samples[4].calls[0].ms=7,x=>x.verified='UI',
    x=>x.settings.journal_mode='delete',x=>x.samples[2].calls[0].changes=0]) {
    const copy=structuredClone(row); mutate(copy); assert.throws(()=>validate(copy));
  }
});
