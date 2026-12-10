"""Prepare the offline scene catalogue; the raw POIs/photos stay in data/ only."""
import json,re
from pathlib import Path
layout=json.loads(Path('data/campus-commerce-layout.json').read_text())
overrides=json.loads(Path('data/campus-commerce-location-overrides.json').read_text()) if Path('data/campus-commerce-location-overrides.json').exists() else {}
named_ids={p['id'] for p in layout['placements']}
for shop_id,placement in overrides.items():
 replacements=set(placement.get('replacedNeutralBays',[]))
 if not replacements:continue
 if shop_id not in named_ids:
  available={p['id'] for p in layout['infill']}
  if not replacements.issubset(available):raise ValueError(f'Missing neutral bays for {shop_id}: {replacements-available}')
  layout['placements'].append(placement.copy())
  # Keep the original material sequence on the surviving neighboring shells.
  next_index=max(i for i,p in enumerate(layout['infill']) if p['id'] in replacements)+1
  if next_index<len(layout['infill']):
   successor=layout['infill'][next_index]
   successor['precedingMergedBays']=successor.get('precedingMergedBays',0)+len(replacements)
 layout['infill']=[p for p in layout['infill'] if p['id'] not in replacements]
for placement in layout['placements']:
 if placement['id'] in overrides:placement.update(overrides[placement['id']])
profiles=json.loads(Path('data/three-school-facade-profiles.json').read_text()) if Path('data/three-school-facade-profiles.json').exists() else {}
poi_types={}
for source_file in ['data/campus-shop-pois.json','data/three-school-shop-evidence-20261202.json']:
 for group in json.loads(Path(source_file).read_text())['results']:
  for poi in group['pois']:poi_types[poi['id']]=poi.get('type','')
# First photo actually inspected in the reference gallery, excluding food/logo-only
# images and two visibly mismatched/old signs. Colours are approximate samples.
reviewed={
'B0FFFRK5XX':('#665f56','#bf8a58'),'B0FFH6U4Y3':('#665f56','#e2e1d6'),
'B0FFKMLYKQ':('#b34a40','#f5e8d5'),
'B0LAHAHTEU':('#833d2f','#f6d68a'),'B0FFHYM0T0':('#483b32','#ede7d0'),'B0GKPZW4JA':('#493b35','#eee7dc'),'B0JUAKIC7W':('#483b32','#ebc842'),
'B0LK95AMUU':('#e7dfcf','#776554'),'B0ID4HOQ8U':('#bb342b','#f6ecda'),'B0FFICI6NA':('#4a3330','#f3e7ce'),'B0FFL1QFO9':('#dfcf8f','#493e35'),
'B0I3TG66PI':('#b53c33','#f5ebd8'),'B0FFL5FL72':('#813c35','#eee7da'),'B0L0OBHEYD':('#ba554d','#fff3d4'),'B0MG1AS1CY':('#c55233','#f3e2c8'),
'B0JD4LLW9U':('#344f86','#f6ece0'),'B0MGT18PFB':('#3e3748','#f4eced'),'B0FFHXN5TV':('#687d63','#f0ecd8'),'B0FFH6GBNZ':('#3b292e','#cf5e5a'),'B0K3JLEDLH':('#282634','#e9d5a3'),'B0GKPHXSBJ':('#414a4c','#f2eee0'),'B0FFFTRRKO':('#3a6558','#f5eedc'),'B0K6BKBDJ5':('#e2d7c5','#823c35'),'B0MRFUTFU5':('#a93232','#f5e8d2'),
'B0MAFLU24X':('#bd6868','#fff1e1'),'B0MDBOI1YY':('#f2e6cb','#ae3c3b'),'B0FFLLE6M2':('#e2d8c3','#8c4334'),'B0KDG1YXX6':('#675840','#e9ca85'),
'B0I2X5ZK72':('#796d56','#ede2ae'),'B0FFFY4V20':('#565655','#f0ebdd'),'B0FFFY4VGL':('#bf4433','#eed07b'),'B0KRAZ4HB1':('#e8e5d5','#539269'),
'B0J1UZ6VSD':('#a93e3d','#fff0df'),'B0FFFYZYDF':('#eee6d1','#a23c35'),'B0J0XDGR3U':('#373a42','#f1ece2'),'B0FFFYZYJ5':('#d7c5a4','#302e2e'),'B0FFFYZYHU':('#eee6d2','#ad3436'),'B01620NBO5':('#e6decc','#a33336'),'B0J0XDF3II':('#ded1bb','#883c31'),'B0FFFYZYAB':('#ebe3c8','#c34641'),'B0FFFYUFRG':('#e5dfce','#ac4945'),'B0JDYZ2SP9':('#6d9eaf','#f1e8d3'),'B0FFH7FNJ5':('#cabb7b','#a24336'),'B01620NCOV':('#e0d5c0','#8f463d'),'B0H1TUHRDC':('#ece4d3','#bd4b4c'),'B0FFJ03M3Y':('#eee5d2','#9c3c37'),'B0I33CWW4F':('#453a32','#eddfbc')}
brand=[('蜜雪',('#d73330','#fff2df')),('塔斯汀',('#a93232','#f5e8d2')),('赵一鸣',('#bd2635','#fff0df')),('张亮',('#d85730','#fff0df')),('好想来',('#d23d34','#fff0df'))]
for i,p in enumerate(layout['placements']):
 name=p['name'];short=re.split(r'[（(]',name)[0]
 short=short.replace('冠云平遥牛肉官方旗舰店','冠云平遥牛肉').replace('宁化府专卖店0150','宁化府').replace('酥先生烤鱼饭-粗粮渔粉','酥先生 · 粗粮渔粉').replace('陶优陶特惠友折扣二部东城店','陶优陶特惠友').replace('锅圈食汇火锅烧烤食材超市','锅圈食汇').replace('好想来零食乐园','好想来零食').replace('南北小两口麻辣拌·麻辣烫','南北小两口 · 麻辣拌')
 role='food' if '餐饮' in poi_types.get(p['id'],'') or re.search(r'面馆|小吃|饭|饼|麻辣|餐|串串|烧烤|火锅|炸鸡|汉堡|饺|包子',name) else 'service'
 for regex,r in [(r'文具|书店|书社|文化生活馆|文创|画材|美术用品|学生之家','stationery'),(r'超市|便利|零食|食汇','grocer'),(r'烘焙|蛋糕|花馍|馒头','bakery'),(r'冰城|茶主张|蜜城','drinks'),(r'眼镜|配镜','optics'),(r'电脑|图文|复印|广告','print'),(r'牛肉官方|冠云|喜味斋|酒|宁化府|老韩家','specialty'),(r'乳品','grocer')]:
  if re.search(regex,name):role=r;break
 for regex,r in [(r'美发|理发|化妆品|美容|造型|美业|养颜|美甲|调肤|养生|修脚','salon'),(r'通讯|手机|数码|OPPO|电信|联通|移动','phone'),(r'五金|水暖|厨卫|管道|装饰|电料|电器|机电|家电|门锁|安全门|吊顶|原木|瓷砖|地革','hardware'),(r'鲜花|花艺','florist'),(r'洗鞋|洗衣|洗护|干洗|缝纫','laundry'),(r'快递|速递|驿站|速运','courier'),(r'床垫|床上|窗帘|内衣|服饰|衣拉人|家纺|布匹','textile'),(r'果业|生鲜|菜店|肉店|肉食品|水产|熟肉','fresh')]:
  if re.search(regex,name):role=r;break
 colors=reviewed.get(p['id'])
 if colors is None:colors=next((c for b,c in brand if b in name),None)
 if colors is None:colors={'food':('#824638','#f4e3c4'),'grocer':('#546a52','#f0e6d0'),'stationery':('#843a34','#f6ebd2'),'bakery':('#d7c7ae','#78523d'),'drinks':('#81513f','#f8e7ce'),'optics':('#e5ded0','#3c5867'),'print':('#486578','#f0e8d6'),'specialty':('#4c4034','#e8cc87'),'salon':('#616063','#eeebe1'),'phone':('#497a95','#f3eee5'),'hardware':('#59736b','#e9dfbc'),'florist':('#d8cabc','#78625d'),'laundry':('#dbe1d7','#497487'),'courier':('#536c91','#f3eee1'),'textile':('#9b6b64','#e8d5b5'),'fresh':('#538269','#f2dfb5'),'service':('#6c7169','#eee8da')}[role]
 p.update(shortName=short,role=role,tone=colors[0],ink=colors[1],facadePhotoReviewed=p['id'] in reviewed,appearanceEstimated=True,levels=({'pingyao':3,'vocational':3,'third-school':3,'experimental':2,'gutao':3,'gutao-second':2,'second-school':1}[p['school']] if p['newBuilding'] else 0))
 p['subtitle']={'food':'地方风味 · 面食小吃','grocer':'日用百货 · 生活所需','stationery':'学习用品 · 阅读书写','bakery':'烘焙 · 点心','drinks':'茶饮 · 休闲','optics':'眼镜 · 视光','print':'图文 · 便民服务','specialty':'地方特产','salon':'','phone':'','hardware':'','florist':'','laundry':'','courier':'','textile':'','fresh':'','service':''}[role]
 if p['id'] in profiles:
  profile=profiles[p['id']]
  p.update(tone=profile['tone'],ink=profile['ink'],facade={k:v for k,v in profile.items() if k not in ['source','observation','estimated','subline']},facadePhotoReviewed=profile.get('evidence')=='public-storefront-photo',subtitle=profile.get('subline',''))
  p['shortName']=profile.get('signText',short)
 if p.get('revision') and p['newBuilding']:p['levels']=2
 # No photo URL, rating, telephone or remote request is embedded in the scene.
 for key in ['hostIndex','hostHeight','hostRing']:p.pop(key,None)
for p in layout['infill']:
 p.update(shortName='',subtitle='',role='context',tone='#716f63',ink='#ded7c5',facadePhotoReviewed=False,appearanceEstimated=True,levels={'pingyao':3,'vocational':3,'third-school':3,'experimental':2,'gutao':3,'gutao-second':2}[p['school']])
for evidence in ['chunlei-noodle.json','xuefu-shop-pair.json','shuanglin-market-pair.json','chunlei-grocers.json','yongan-corner-shops.json']:
 review=json.loads((Path('data/street-review-20261209')/evidence).read_text(encoding='utf8'))
 surveyed=review['catalogueOverrides']
 if review.get('removedInfill'):
  kept=[];skipped=0
  for p in layout['infill']:
   if p['id'] in review['removedInfill']:
    skipped+=1+p.get('precedingMergedBays',0)
    continue
   if skipped:p['precedingMergedBays']=p.get('precedingMergedBays',0)+skipped;skipped=0
   kept.append(p)
  layout['infill']=kept
 for shop in layout['placements']+layout['infill']:
  if shop['id'] in surveyed:shop.update(surveyed[shop['id']])
Path('dist/campus-commerce-data.js').write_text('// Public Amap POIs checked '+layout['checked']+'; dimensions/interiors estimated. Context bays have no claimed tenant.\nexport const campusCommerceShops='+json.dumps(layout['placements'],ensure_ascii=False,separators=(',',':'))+';\nexport const campusCommerceInfill='+json.dumps(layout['infill'],ensure_ascii=False,separators=(',',':'))+';\n')
Path('data/campus-commerce-layout.json').write_text(json.dumps(layout,ensure_ascii=False,indent=2)+'\n')
print('Catalogue:',len(layout['placements']),'photo-reviewed facades:',sum(p['facadePhotoReviewed'] for p in layout['placements']))
