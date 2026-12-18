import json, statistics as st, hashlib, math, re
from pathlib import Path
p=Path('.tmp/phase19v2')
d=Path('docs/benchmarks')
def read(f):return json.loads(Path(f).read_text(encoding='utf-8'))
def sha(f):return hashlib.sha256(Path(f).read_bytes()).hexdigest()
def report(glob):
 f,=d.glob(glob)
 return read(f)
def stats(x):return dict(values=x,mean=st.mean(x),sd=st.stdev(x))
def compare(a,b):
 return dict(delta=b['mean']-a['mean'],sumSD=a['sd']+b['sd'],over=b['mean']-a['mean']>a['sd']+b['sd'])
v=read(p/'validated.json')
assert v['complete'] and len(v['checks'])==9
for c in v['checks']:assert c['code']==0 and not c['signal'] and sha(c['file'])==c['sha256']
for f,h in v['assets'].items():assert sha(f)==h
q=read(p/'run-provenance.json')

for name,pid in [('finish',v['continuation']['pid']),('guarded',q['pid'])]:
 root=read(p/(name+'.exit.json'))
 assert root['pid']==pid and root['code']==0 and not root['signal']
 assert root['runner']==sha(p/(name+'.cjs')) and root['output']==sha(p/(name+'.log'))
for m,archive in [(q,'prelaunch'),(v,'snapshot')]:
 assert m['complete'] and m['sourceHashes']==m['sourceHashesAfter']
 for f,h in m['sourceHashes'].items():assert sha(f)==h==sha(p/archive/f),f
assert q['hashes']['candidate']==v['apkSha256']==sha(p/'apks/sqlite.apk')
boots={'guard':q['guardBoot'],**{r['leg']:r['boot'] for r in q['legs']}}
assert len(set(boots.values()))==5
for k,b in boots.items():
 r=read(p/f'reboot-{k}.status.json')
 assert r['code']==0 and not r['signal'] and r['scriptSha256']==sha('tools/android-benchmark-device.mjs')
 assert 'boot='+b in (p/f'reboot-{k}.stdout.log').read_text()
g=[]
for i,x in enumerate(q['guards']):
 assert (x['side'],x['round'])==('AB'[i%2],1+i//2)
 assert sha(x['trace'])==x['traceSha256'] and sha(x['apk'])==x['installedHash'] and x['boot']==q['guardBoot']
 t=read(x['trace'])
 assert t['ready']['total']==50000 and t['calls'] and all(math.isfinite(c['ms']) for c in t['calls'])
 start,end=[m['startTime'] for m in t['marks'] if 'generation' in m['name']]
 begin,commit=[c for c in t['calls'] if c['method'] in ('beginTransaction','commitTransaction')]
 done=commit['start']+commit['ms']
 g.append(dict(preGeneration=start,generation=end-start,gap=begin['start']-end,transaction=done-begin['start'],postCommit=t['ready']['ms']-done,ready=t['ready']['ms']))
assert len(g)==6
guards={}
for k in g[0]:
 x,y=[stats([r[k] for r in g[j::2]]) for j in (0,1)]
 guards[k]=dict(reference=x,candidate=y,**compare(x,y))

l=report('android-parity-17L1-*.json')
metrics=list(dict.fromkeys(x['metric'] for x in l['summaries']))
assert len(metrics)==11
def validate(r):
 assert not r.get('error') and all(math.isfinite(r[k]) for k in metrics)
 for key,arr,size in [('toggle',r['toggleSamples'],30),('emit',r['emission']['samples'],200)]:
  assert len(arr)==size and all(math.isfinite(x) for x in arr)
  for pct in (50,95):assert r[key+'P'+str(pct)]==sorted(arr)[size*pct//100]
fresh={}
for x in q['legs']:
 assert sha(x['report'])==x['reportSha256'] and x['installedHash']==sha(x['apk'])
 t=read(x['report'])
 assert t['session']==x['session'] and t['apkHashes']['sqlite']==x['installedHash'] and t['webview']==l['webview']
 r,=t['results']
 validate(r)
 fresh[x['leg']]={k:r[k] for k in metrics}
assert list(fresh)==['A1','B1','B2','A2']

for r in q['guards']:assert r['installedHash']==q['hashes']['listBaseline' if r['side']=='A' else 'candidate']
for x in q['legs']:
 leg=x['leg']
 assert x['installedHash']==q['hashes']['baseline' if leg.startswith('A') else 'candidate']
 assert read(x['report'])['results']==read(p/f'progress-{leg}.json')
 assert x['session']=='19-'+leg
 assert read(x['report'])['counts']['FAIL']==11
for k,r in guards.items():print(k,round(r['delta'],3),round(r['sumSD'],3),r['over'])
pairs={k:[fresh['B'+i][k]-fresh['A'+i][k] for i in '12'] for k in metrics}
for k,r in pairs.items():print(k,*[round(x,3) for x in r])
w=read(p/'workflow-audit.json')
assert w['actions']==2880 and w['hashes']['candidate']==v['apkSha256']
rows=[json.loads(line) for line in Path('.tmp/p19-workflow1/samples.jsonl').read_bytes().splitlines()]
growth={}
for arm in ['classic','direct','sqlite','candidate']:
 trials=[[x['ms'] for x in r['samples'] if x['op']=='append100'] for r in rows if r.get('variant')==arm and 'samples' in r]
 assert len(trials)==6 and all(len(t)==10 for t in trials)
 growth[arm]=[st.median(t) for t in zip(*trials)]
 print(arm,list(map(lambda x:round(x,2),growth[arm])))
with (p/'diagnostic.json').open('x') as f:json.dump(dict(guards=guards,boots=boots,hashes=q['hashes'],fresh=fresh,pairs=pairs,appendByBatch=growth,workflow=w,checks=v['checks'],sources=len(q['sourceHashes']),assets=len(v['assets'])),f,indent=2)
