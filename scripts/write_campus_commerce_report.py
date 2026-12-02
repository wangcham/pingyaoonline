# -*- coding: utf-8 -*-
"""Write a browsable local evidence index, separate from the offline game."""
import json,html
from pathlib import Path
raw=json.loads(Path('data/campus-shop-pois.json').read_text());layout=json.loads(Path('data/campus-commerce-layout.json').read_text());keywords=json.loads(Path('data/campus-shop-keyword-checks.json').read_text())
allpois={p['id']:p for r in raw['results'] for p in r['pois']};around_count=len(allpois)
for r in keywords:
 for p in r['pois']:allpois[p['id']]=p
expanded=json.loads(Path('data/three-school-shop-evidence-20261202.json').read_text())
for group in expanded['results']:
 for p in group['pois']:allpois[p['id']]=p
profiles=json.loads(Path('data/three-school-facade-profiles.json').read_text())
photo_profile_count=sum(p.get('evidence')=='public-storefront-photo' for p in profiles.values())
names={'experimental':'实验中学','gutao':'古陶一中','gutao-second':'古陶二中','vocational':'职业中学','second-school':'平遥二中','third-school':'平遥三中','pingyao':'平遥中学'}
sources=[
{'title':'高德地图：周边检索与公开商户照片','url':'https://www.amap.com/','use':'首轮覆盖七校；12 月 2 日补查二中、三中、平遥中学南门、北门及教职工住宅一带，各中心400米，继续分页到结果结束。公共设施、重复记录及楼内机构单独审核；不是完整商户普查。'},
{'title':'Trip.com：景林江米油糕','url':'https://www.trip.com/restaurant/china/pingyao-county/detail/restaurant-78632570/','use':'旅游餐饮平台的平遥二中附近门店线索；项目原有精细门店保留。'},
{'title':'今日头条：来平遥吃什么，看这篇就够了','url':'https://www.toutiao.com/article/7446017027325608482/','use':'搜索摘要提到二中北门旁的景林江米油糕；仅作地方小吃线索，不复制文章或据此判断当前营业。'},
{'title':'Trip.com：昶昊烘焙（平遥中学店）','url':'https://www.trip.com/restaurant/china/pingyao-county/detail/restaurant-127651560/','use':'搜索摘要出现学府东街 7 号地址；本次高德关键词复核为学府东街 2 号教职工住宅小区门面，模型使用后者 POI，原网页正文未成功获取。'},
{'title':'BOSS直聘：三只虎食品销售店','url':'https://m.zhipin.com/companys/e226a78e53d30eeb03Vy39m1EFU~.html','use':'公开企业介绍含三中对面闫壁小区 11 号商铺；本次高德同名关键词未命中，因此不据旧登记地址新增店面。'},
{'title':'搜狐：平遥古城不得不去尝尝的九大特色面馆（2018）','url':'https://www.sohu.com/a/234860168_142447','use':'搜索摘要提供实验中学旁的一锅面历史线索；地图当前同品牌检索返回春蕾路 87/95 号，不能把旧康宁路分店当作已核实店面。'},
{'title':'小红书公开搜索','url':'https://www.xiaohongshu.com/search_result?keyword=%E5%B9%B3%E9%81%A5%E4%B8%AD%E5%AD%A6&type=51','use':'页面提示登录后查看搜索结果；没有读取或声称读取登录后的笔记。另检索公开网页，未获得足以定位校园门面的笔记。'}]
report={'checked':layout['checked'],'aroundUnique':around_count,'allUnique':len(allpois),'selected':len(layout['placements']),'neutralBays':len(layout['infill']),'reviewedFacades':sum(p['facadePhotoReviewed'] for p in layout['placements']),'sources':sources,'bySchool':{s:sum(p['school']==s for p in layout['placements']) for s in names},'notes':['店名/地址是地图证据；门宽、楼高、室内陈列、雨棚以及共同点位的先后顺序均含估算。','各点位已统一从 GCJ-02 转换至项目坐标；新铺房及门前设施避让道路、既有楼房、校园和景林侧巷。',f'门头参考已查看的外观照片；{len(profiles)} 条独立外观配置中 {photo_profile_count} 条采用门面照片，另 {len(profiles)-photo_profile_count} 条仅保留 POI 依据。立面颜色、门窗与遮挡形式逐项记录，菜品图和纯品牌图不作为门头照片。','相邻无名铺面在证据足够时替换为具名门店，其余继续留空；既有楼体可细分多个门面，不能用一家店占满整栋楼。','地图点位与公开照片不能证明实时营业或热度。'],'deferred':layout['deferred']}
Path('data/campus-commerce-research.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
esc=html.escape
parts=['<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>七校周边商铺 · 资料与实现清单</title><style>body{font:15px system-ui;color:#263d34;background:#eef0e8;max-width:1200px;margin:40px auto;padding:0 24px;line-height:1.65}h1{font-size:30px}h2{margin-top:36px}table{width:100%;border-collapse:collapse;background:white}td,th{text-align:left;padding:10px;border-bottom:1px solid #d9dfd5}a{color:#246953}aside{background:#fff;padding:18px;border-radius:12px}.meta{color:#61766a}small{display:block;color:#61766a}section{margin:20px 0}</style>',f'<h1>七校周边商铺 · 资料与实现清单</h1><p class="meta">核对日期：2026-12-02 · <a href="./campus-commerce-preview.html">查看三维预览</a> · <a href="./index.html">完整场景</a></p><aside>周边检索去重 {around_count} 个候选，加入补充关键词检索后 {len(allpois)} 个公开点位。当前商铺层收录 <b>{len(layout["placements"])} 家实名商户</b>、{len(layout["infill"])} 段不填写店名的相邻铺面。原有古陶一中门面、景林江米油糕及二中已命名店面保留。</aside><ul>'+''.join('<li>'+esc(n)+'</li>' for n in report['notes'])+'</ul><h2>公开资料与取舍</h2>']
for s in sources:parts.append(f'<p><a href="{esc(s["url"])}">{esc(s["title"])}</a><br>{esc(s["use"])}</p>')
for sid,name in names.items():
 ps=[p for p in layout['placements'] if p['school']==sid];parts.append(f'<section><h2>{name} · 当前商铺层收录 {len(ps)} 家</h2><table><thead><tr><th>商户</th><th>地图地址</th><th>证据与实现</th></tr></thead><tbody>')
 for p in ps:
  q=allpois.get(p['id'],{});photo=profiles.get(p['id'],{}).get('source') or (q.get('photos') or [{}])[0].get('url');evidence='已看门面照片' if p['facadePhotoReviewed'] else 'POI 已核对；立面近似';evidence+=('；'+p['placementNote']) if p.get('placementNote') else '';status='补建铺房' if p['newBuilding'] else '沿用现有楼体';parts.append(f'<tr><td><a href="{esc(p["source"])}">{esc(p["name"])}</a><small>{p["id"]}</small></td><td>{esc(p["address"])}<small>GCJ-02：{p["coordinate"][0]}, {p["coordinate"][1]}</small></td><td>{evidence} · {status}<small>门面中心相对 POI 调整约 {p["offsetMetres"]} 米</small>'+ (f'<a href="{esc(photo)}">地图公开照片</a>' if photo else '无照片')+'</td></tr>')
 parts.append('</tbody></table></section>')
parts.append('<h2>本轮门头照片与实现记录</h2><p><a href="./three-school-streets-preview.html">三校完整街景及北门预览</a> · <a href="./three-school-shop-photo-review.html">原始照片核对页</a></p><p>平遥中学北门与教职工小区北门分开处理。北门依据校园北侧开口及学府东街路网落位；公开校园照片未能确认拍摄方向，校名石墙、门卫和门禁设施的细部仍为近似。</p><ul>')
for pid,profile in profiles.items():
 if pid not in allpois:continue
 photo=profile.get('source');parts.append('<li>'+esc(allpois[pid]['name'])+'：'+esc(profile['observation'])+((' · <a href="'+esc(photo)+'">照片</a>') if photo else '')+'</li>')
parts.append('</ul><h2>资料保留与未落位商户</h2><ul>')
for p in layout['deferred']:parts.append('<li>'+esc(p['name'])+'：'+('已在原有场景中保留，未重复新建。' if p['status']=='existing-model' else esc(p['reason']))+'</li>')
parts.append('</ul><p>玻璃门框、拉手、门楣、台阶、雨棚、空调、落水管、分类橱窗和门头夜灯均为本地几何/材质；完整游戏不在线请求商户 API 或加载照片。商户资料的远程链接仅用于本参考页。</p></html>')
Path('dist/campus-commerce-research.html').write_text(''.join(parts))
print({k:report[k] for k in ['aroundUnique','allUnique','selected','neutralBays','reviewedFacades','bySchool']})
