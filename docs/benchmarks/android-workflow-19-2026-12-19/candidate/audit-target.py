from pathlib import Path as P
import json,hashlib,statistics as stat,math
d=P('.tmp/phase19v2')
p=P('.tmp/p19-workflow1')
def load(f):return json.loads(f.read_bytes())
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
s=load(p/'start.json')
e=load(p/'complete.json')
root=load(d/'workflow.exit.json')
assert root['code']==0 and root['signal']==None and root['pid']==s['pid']
assert root['runner']==sha(d/'measure.mjs') and root['output']==sha(d/'workflow.log')
assert s['session']==e['session']==p.name and s['boot']==e['boot'] and s['mode']==e['mode']=='measure'
assert e['samples']==sha(p/'samples.jsonl') and e['start']==sha(p/'start.json')
for f,h in s['files'].items():
 assert sha(P(f))==h,f
 if not ('node_modules/' in f or f.endswith('probe.js')):assert sha(p/'source'/f)==h,f
for a,h in s['hashes'].items():
 assert sha(d/'apks/sqlite.apk' if a=='candidate' else P('.tmp/phase17/apks')/(a+'.apk'))==h
log=[json.loads(l) for l in (p/'samples.jsonl').read_text().splitlines()]
warnings=[r for r in log if 'assetWarning' in r]
assert all('error' not in r for r in log)
assert all(r['assetWarning']['url']=='https://localhost/favicon.ico' and '404' in r['assetWarning']['message'] for r in warnings)
rows=[r for r in log if 'samples' in r]
arms=['classic','direct','sqlite','candidate']
orders=['0231','1320','2103','3012','1230','0321']
assert len(rows)==24
groups={}
for i,r in enumerate(rows):
 a=arms[int(orders[i//4][i%4])]
 t=i//4+1
 assert r['variant']==a and r['trial']==t and r['scope']=='workflow' and r['size']==50
 assert r['apk']==s['hashes'][a if a!='direct' else 'classic']
 assert r['verified']=={'classic':'UI','direct':'reopened'}.get(a,'committed')
 if a!='classic':assert r['settings']==dict(journal_mode='wal',synchronous=1,cache_size=-512)
 ops=[(k,j) for k in ['d1','d4','d10'] for j in range(30)]+[(k,j) for j in range(10) for k in ['dirty','reset']]+[('append100',j) for j in range(10)]
 assert [(x['op'],x['i']) for x in r['samples']]==ops
 for x in r['samples']:
  k=x['op'];calls=x['calls']
  assert math.isfinite(x['ms']) and x['ms']>=0
  assert [c['method'] for c in calls]==([] if a=='classic' else ['run'] if a=='direct' else ['query','executeSet'] if k=='reset' else ['executeSet'])
  stop=0
  for c in calls:
   assert c['offset']>=stop-1e-6 and c['ms']>=0
   stop=c['offset']+c['ms']
   assert stop<=x['ms']+1e-6
  if calls:
   assert calls[-1]['changes']>0
   if k!='reset':assert calls[-1]['changes']==(100 if k=='append100' else 1)
  groups.setdefault((a,t,k),[]).append(x)
def summary(v):return dict(median=stat.median(v),min=min(v),max=max(v),values=v)
out=dict(start=s['time'],end=e['time'],exit=root,hashes=s['hashes'],inputs=len(s['files']),session=e,warnings=len(warnings),cases=len(rows),actions=sum(map(len,groups.values())),setup=240,results={})
for k in ['d1','d4','d10','reset','append100']:
 def val(a,t):
  g=groups[a,t,k]
  def pct(v,p=50):return sorted(v)[len(g)*p//100]
  ms=[x['ms'] for x in g]
  plugin=[sum(c['ms'] for c in x['calls']) for x in g]
  return dict(p50=pct(ms),p95=pct(ms,95),plugin=pct(plugin),query=pct(sum(c['ms'] for c in x['calls'] if c['method']=='query') for x in g),outside=pct(x-y for x,y in zip(ms,plugin)))
 data={a:[val(a,t) for t in range(1,7)] for a in arms}
 out['results'][k]=result={}
 for metric in data[arms[0]][0]:
  vals={a:[x[metric] for x in data[a]] for a in arms}
  result[metric]={a:summary(v) for a,v in vals.items()}
  for arm in arms[:-1]:result[metric]['vs_'+arm]=summary([x-y for x,y in zip(vals['candidate'],vals[arm])])
  if metric in ['p50','p95','query','outside']:
   print(k,metric,*[round(result[metric][a]['median'],3) for a in arms], [round(x,2) for x in result[metric]['vs_sqlite']['values']])
with (d/'workflow-audit.json').open('x') as f:json.dump(out,f,indent=2)
