"""Authorized one-time Oracle rollout, preserving credentials and rollback images."""
import hashlib,json,os,subprocess,time,urllib.request,urllib.error,shutil,sys,signal
from pathlib import Path
os.umask(0o077)
root=Path('/home/ubuntu/cobudget/budget-api/deploy/oracle')
stage=root/'imports/marketing-monitoring-20261220'
m=json.loads((stage/'manifest.json').read_text())
assert not (stage/'published.json').exists(), 'Already published'

def run(args,timeout=180):
 p=subprocess.run(args,capture_output=True,timeout=timeout)
 if p.returncode:
  with (stage/'command-errors.private.log').open('ab') as log:log.write(p.stdout+b'\n'+p.stderr+b'\n')
  raise RuntimeError('Command failed: '+args[0]+'; details retained privately')
 return p.stdout.decode()
def inspect(s):return json.loads(run(['docker','inspect','cobudget-'+s+'-1']))[0]
def http(url,data=None,headers=None):
 try: response=urllib.request.urlopen(urllib.request.Request(url,data=data,headers=headers or {}),timeout=4)
 except urllib.error.HTTPError as e:response=e
 with response:return response.status,response.read()
def ready(s):
 url={'budget-api':'http://127.0.0.1:8081/api/workspaces','auth-server':'http://127.0.0.1:8082/oauth2/jwks','budget-app':'http://127.0.0.1:3000/'}[s]
 for _ in range(80):
  try:
   status,_=http(url)
   if status==(401 if s=='budget-api' else 200):return
  except (OSError,TimeoutError):pass
  time.sleep(1)
 raise RuntimeError('Readiness timeout '+s)
def psql(sql):
 return run(['sudo','-u','postgres','psql','-X','-h','/var/run/postgresql','-p','5432','-At','--set','ON_ERROR_STOP=1','-d','budget','-c',sql]).strip()
def keys():
 status,body=http('http://127.0.0.1:8082/oauth2/jwks');assert status==200
 return json.loads(body)['keys']
services=['budget-api','auth-server','budget-app']
observed={s:inspect(s)['Image'] for s in m['expectedImages']}
assert observed==m['expectedImages'], 'Production images changed since inspection'
for name,sha in m['sha256'].items():
 assert hashlib.sha256((stage/name).read_bytes()).hexdigest()==sha, 'Artifact checksum mismatch'
assert psql("SELECT count(*) FROM flyway_schema_history WHERE version='43'")=='0','V43 already exists; inspect first'
public_keys=keys()
config_paths=[root/'.env',root/'env/auth-signing-key.pem',*(root/'env').glob('*.env'),Path('/etc/cobudget-ops/config.json'),Path('/etc/cobudget-ops/reader.json')]
config_hashes={str(p):hashlib.sha256(p.read_bytes()).hexdigest() for p in config_paths}
old_ops=Path('/opt/cobudget-ops/current').resolve(); assert old_ops.parent==Path('/opt/cobudget-ops/releases')
for name,digest in m['expectedOpsHashes'].items():
 assert hashlib.sha256((old_ops/name).read_bytes()).hexdigest()==digest, 'Installed observer differs from source baseline'
# Snapshot application definitions and immutable rollback image tags before changing services.
for file in ['compose.core.yaml','compose.payment.yaml','compose.stripe-pricing.yaml','compose.meta-tracking.yaml']:
 shutil.copyfile(root/file,stage/('before-'+file))
for s in services:
 run(['docker','tag',observed[s],'cobudget-'+s+':before-monitoring-20261220'])
 for p in [stage/s,*(stage/s).rglob('*')]:p.chmod(0o755 if p.is_dir() else 0o644)
 run(['docker','build','--pull=false','--network=none','-t','cobudget-'+s+':monitoring-20261220',str(stage/s)],300)
basefiles=['compose.core.yaml','compose.payment.yaml','compose.stripe-pricing.yaml','compose.meta-tracking.yaml']
override=root/'compose.marketing-monitoring.yaml';assert not override.exists(),'Unexpected existing override'
rollback=stage/'rollback.yaml'
rollback.write_text('services:\n'+''.join('  '+s+':\n    image: cobudget-'+s+':before-monitoring-20261220\n' for s in services))
def compose(extra):
 argv=['docker','compose']
 for f in basefiles:argv+=['-f',str(root/f)]
 return argv+['-f',str(extra)]
changed=False; ops_changed=False
def interrupted(*args):raise RuntimeError('Rollout interrupted')
for sig in [signal.SIGTERM,signal.SIGHUP,signal.SIGINT]:signal.signal(sig,interrupted)
try:
 override.write_text('services:\n'+''.join('  '+s+':\n    image: cobudget-'+s+':monitoring-20261220\n' for s in services))
 for s in services:
  changed=True
  run(compose(override)+['up','-d','--no-build','--pull','never','--no-deps',s],150)
  ready(s)
  if s=='budget-api':
   assert psql("SELECT count(*) FROM flyway_schema_history WHERE version='43' AND success")=='1'
  if s=='auth-server':assert keys()==public_keys,'Authentication public key changed'
 # Reject anonymous administrative access and unexpected origins, without sending Meta events.
 assert http('http://127.0.0.1:8081/api/observability/marketing/summary')[0] in [401,403]
 payload=json.dumps({'route':'/','event':'rendered','durationMs':1}).encode()
 assert http('http://127.0.0.1:8081/api/marketing/landing-signal',payload,{'Content-Type':'application/json','Origin':'https://invalid.example'})[0]==403
 # Update the already-installed private observer, preserving dependencies, units and operator policy.
 new_ops=Path('/opt/cobudget-ops/releases/marketing-monitoring-20261220');assert not new_ops.exists()
 shutil.copytree(old_ops,new_ops,symlinks=True)
 for file in ['reader.py','server.py']:
  shutil.copyfile(stage/'operational-api'/file,new_ops/file);(new_ops/file).chmod(0o644)
 run(['/usr/bin/python3','-I','-m','py_compile',str(new_ops/'reader.py'),str(new_ops/'server.py')])
 Path('/opt/cobudget-ops/previous-release').write_text(str(old_ops)+'\n')
 temp=Path('/opt/cobudget-ops/current.marketing-new');temp.symlink_to(new_ops);temp.replace('/opt/cobudget-ops/current');ops_changed=True
 run(['systemctl','try-restart','cobudget-ops-reader.service'])
 run(['systemctl','restart','cobudget-ops.service'])
 for _ in range(30):
  try:
   if http('http://127.0.0.1:8788/v1/health')[0]==200:break
  except OSError:pass
  time.sleep(.5)
 else:raise RuntimeError('Observer readiness failed')
 assert http('http://127.0.0.1:8788/v1/landing/traffic',b'{}',{'Content-Type':'application/json'})[0] in [401,403]
 assert config_hashes=={str(p):hashlib.sha256(p.read_bytes()).hexdigest() for p in config_paths},'Existing configuration changed'
 assert all(inspect(s)['Image']==observed[s] for s in ['payment-api','financial-closing-service'])
 # Preserve source overlays for recovery, without replacing unrelated files.
 for source in (stage/'sources').rglob('*'):
  if source.is_file():
   dest=root.parents[2]/source.relative_to(stage/'sources');dest.parent.mkdir(parents=True,exist_ok=True)
   shutil.copyfile(source,dest);dest.chmod(0o644)
 for s in services:run(['docker','tag','cobudget-'+s+':monitoring-20261220','cobudget-'+s+':latest'])
 env=dict(item.split('=',1) for item in inspect('budget-api')['Config']['Env'])
 result={'release':'marketing-monitoring-20261220','published':True,'services':{s:{'image':inspect(s)['Image'],'status':inspect(s)['State']['Status']} for s in services},'beforeImages':observed,'migration43Applied':True,'authSigningKeyUnchanged':True,'configurationUnchanged':True,'paymentAndClosingUnchanged':True,'operationalApi':{'release':str(new_ops),'health':200,'anonymousDenied':True},'sourceCommits':m['commits'],'meta':{'datasetId':env.get('META_CONVERSIONS_PIXEL_ID','2021779511930150'),'enabled':env.get('META_CONVERSIONS_ENABLED')=='true','testMode':bool(env.get('META_CONVERSIONS_TEST_EVENT_CODE'))},'adsChanged':False}
 (stage/'published.json').write_text(json.dumps(result,indent=2)+'\n')
 print(json.dumps(result))
except Exception:
 if ops_changed:
  temp=Path('/opt/cobudget-ops/current.rollback');temp.symlink_to(old_ops);temp.replace('/opt/cobudget-ops/current')
  run(['systemctl','try-restart','cobudget-ops-reader.service']);run(['systemctl','restart','cobudget-ops.service'])
 if changed:
  run(compose(rollback)+['up','-d','--no-build','--pull','never','--no-deps',*services],240)
  for s in services:ready(s)
  assert keys()==public_keys
  override.rename(stage/'failed-compose.marketing-monitoring.yaml')
  (stage/'rolled-back.json').write_text(json.dumps({'rolledBack':True,'additiveMigrationRetained':True}))
 raise
