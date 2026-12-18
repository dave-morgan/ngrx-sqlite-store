from pathlib import Path
import hashlib,json,subprocess
p=Path('.tmp/phase19v2/post')
def sha(f):return hashlib.sha256(Path(f).read_bytes()).hexdigest()
def read(f):return json.loads(f.read_bytes())
q=read(p/'validate-finalization.json')
r=read(p/'validate.exit.json')
assert r['code']==1 and r['runner']==sha(p/'validate.cjs') and r['output']==sha(p/'validate.log')
assert [x['code'] for x in q['checks']]==[0]*6+[1]
def check():
 for f,h in {**q['assets'],**q['sourceHashes']}.items():assert sha(f)==h
 for c in q['checks']:assert sha(c['file'])==c['sha256']
 assert sha(p.parent/'apks/sqlite.apk')==read(p.parent/'validated.json')['apkSha256']
check()
for name,command in [('e2e-corrected','playwright test --config .tmp/phase19v2/post/e2e-corrected.config.ts'),('library-build','ng build ngrx-sqlite-store')]:
 file=p/(name+'.log')
 with file.open('xb') as out:code=subprocess.call(['cmd.exe','/d','/s','/c','npx.cmd '+command],stdout=out,stderr=subprocess.STDOUT)
 q['checks'].append(dict(name=name,command=command,code=code,file=str(file),sha256=sha(file)))
 print(name,code,flush=True)
 if code:raise SystemExit(code)
 check()
assert '30 passed' in (p/'e2e-corrected.log').read_text(encoding='utf8')
for f,h in read(p.parent/'validated.json')['declarations'].items():assert sha(Path('dist/ngrx-sqlite-store/types')/f)==h['after']
with (p/'checked.json').open('x') as f:json.dump(dict(priorExit=r,checks=q['checks'],assets=len(q['assets']),inputs=len(q['sourceHashes']),correctedConfig=sha(p/'e2e-corrected.config.ts'),declarationsMatch=True),f,indent=2)
