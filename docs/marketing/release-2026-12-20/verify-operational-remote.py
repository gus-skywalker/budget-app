from pathlib import Path
import subprocess,json,socket,datetime as dt,urllib.request,urllib.error
root=Path('/home/ubuntu/cobudget/budget-api/deploy/oracle')
def sql(s):return subprocess.check_output(['sudo','-u','postgres','psql','-X','-h','/var/run/postgresql','-p','5432','-At','--set','ON_ERROR_STOP=1','-d','budget','-c',s],text=True).strip()
signals=json.loads(sql("SELECT coalesce(json_agg(t),'[]') FROM (SELECT route,event,sum(samples) samples FROM landing_signal_hourly WHERE hour >= CURRENT_TIMESTAMP - INTERVAL '2 hours' GROUP BY route,event ORDER BY route,event) t"))
assert any(s['event']=='rendered' and s['samples']>0 for s in signals), 'No real browser render recorded'
assert any(s['event']=='marketing_denied' and s['samples']>0 for s in signals), 'No marketing refusal recorded'
now=dt.datetime.now(dt.timezone.utc)
query={'operation':'landing','query':{'service':'budget-app','mode':'range','since':(now-dt.timedelta(hours=1)).isoformat(),'until':now.isoformat(),'limit':500}}
with socket.socket(socket.AF_UNIX) as s:
 s.settimeout(8);s.connect('/run/cobudget-ops/reader.sock');s.sendall(json.dumps(query).encode()+b'\n');data=b''
 while not data.endswith(b'\n'):
  block=s.recv(65536)
  if not block:break
  data+=block
traffic=json.loads(data);assert 'error' not in traffic and traffic['requests']>0,'Traffic reader failed'
migration=sql("SELECT count(*) FROM flyway_schema_history WHERE version='43' AND success")
assert migration=='1'
out={'migration43Applied':True,'browserSignalsLast2h':signals,'httpTrafficLastHour':traffic,'publicUrlsCheckedSeparately':True,'noConversionsSynthesized':True}
print(json.dumps(out))
