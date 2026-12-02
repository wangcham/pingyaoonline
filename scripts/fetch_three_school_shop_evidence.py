import sys,json,time
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urlencode
sys.path.insert(0,str(Path.cwd()/'scripts'))
from fetch_gutao_shops import map_key
key=map_key()
if not key: raise SystemExit('地图密钥未配置')
def query(endpoint,params):
 for attempt in range(3):
  time.sleep(1.1+attempt)
  try:
   with urlopen('https://restapi.amap.com/v5/place/'+endpoint+'?'+urlencode(dict(key=key,**params)),timeout=20) as r:d=json.load(r)
  except Exception as e: raise SystemExit('地图请求失败: '+type(e).__name__) from None
  if d.get('status')=='1':return d.get('pois',[])
  if d.get('infocode') not in ['10020','10021']:raise SystemExit('地图错误: '+d.get('infocode','unknown'))
 raise SystemExit('地图频率限制')
anchors=[('second-school','平遥二中北门',[112.167053,37.203391]),('third-school','平遥三中',[112.165798,37.188222]),('pingyao','平遥中学南门及平南路',[112.209615,37.204273])]
north=query('text',dict(keywords='昶昊烘焙',region='140728',city_limit='true',page_size=25,show_fields='navi,photos'))
print('后校门定位候选:',[(p['name'],p.get('address'),p.get('location')) for p in north],flush=True)
for p in north:
 if '平遥中学' in p['name'] or '学府东街' in str(p.get('address')):
  anchors.append(('pingyao-north','平遥中学后校门学府东街',list(map(float,p['location'].split(',')))));break
anchors.append(('pingyao-north-gate','平遥中学北门校门前沿街',[112.208215,37.209070]))
out=dict(checked='2026-12-02',provider='Amap v5/place/around',radius=400,results=[])
for ident,name,loc in anchors:
 rows={}
 for page in range(1,11):
  pois=query('around',dict(location=','.join(map(str,loc)),radius=400,types='050000|060000|070000',sortrule='distance',page_size=25,page_num=page,show_fields='navi,photos'))
  old=len(rows)
  for p in pois:rows[p['id']]={k:p.get(k) for k in ['id','name','address','location','type','typecode','distance','photos','navi']}
  if len(pois)<25 or len(rows)==old:break
 out['results'].append(dict(id=ident,name=name,center=loc,pages=page,pois=list(rows.values())))
 Path('data/three-school-shop-evidence-20261202.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
 print(name,len(rows),'条',page,'页',flush=True)

gates=[]
for keyword in ['平遥中学北门','平遥中学']:
 pois=query('text',dict(keywords=keyword,region='140728',city_limit='true',page_size=25,show_fields='navi,photos'))
 gates.append(dict(query=keyword,pois=pois))
 print(keyword,[(p['name'],p.get('location')) for p in pois],flush=True)
Path('data/pingyao-north-gate-pois.json').write_text(json.dumps(gates,ensure_ascii=False,indent=2))
