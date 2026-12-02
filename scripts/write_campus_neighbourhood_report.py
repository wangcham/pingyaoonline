# -*- coding: utf-8 -*-
"""Write an auditable public-source index for the seven school neighbourhoods."""
import json
from pathlib import Path
from html import escape
root = Path(__file__).resolve().parent.parent
layout = json.loads((root / 'data/campus-neighbourhood-layout.json').read_text())
raw = json.loads((root / 'data/campus-neighbourhood-pois.json').read_text())
counts = []
for z in layout['zones']:
    counts.append(dict(id=z['id'], name=z['name'], **{k: sum(p['school'] == z['id'] for p in layout[k]) for k in ['sidewalks','facades','links','lanes','details','places']}))
report = dict(checked='2026-12-01', provider='Amap v5 public POIs and photos',
              rawCandidates=sum(len(a['pois']) for a in raw['results']),
              uniqueCandidates=len({p['id'] for a in raw['results'] for p in a['pois']}),
              bySchool=counts, accuracy=layout['accuracy'],
              notes=['新增住宅入口与立面 209 处，保留原有楼体及高度；已有精细校园附属住宅和西城小区不重复覆盖。',
                     'POI 仅用于名称核对与搜索导航，不将地图中心点当作小区大门，也不虚构围合边界。',
                     '公开照片用于核对低层砖房、底商公寓、多层住宅的外观类型；未确认照片拍摄日期。',
                     '门窗分格、雨棚、信报箱、停车与绿化设施为近似细化，并非逐户实测。',
                     '地图分类中混有茶社、花店和公寓广告，已过滤明显非住宅名称；88 个导航点并不等于 88 个完整复原小区。',
                     '道路铺装只在已知道路旁补充；新增通道不占校门、实名商铺门前和景林小巷。',
                     '前一轮小红书页面需要登录，未读取其笔记；本轮采用公开地图与现有卫星判读资料。'])
(root / 'data/campus-neighbourhood-research.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
rows = ''.join('<tr><td>'+escape(p['name'])+'</td>'+''.join('<td>'+str(p[k])+'</td>' for k in ['facades','sidewalks','links','lanes','details'])+'</tr>' for p in counts)
parts = []
for z in layout['zones']:
    cards = []
    for p in layout['places']:
        if p['school'] != z['id']: continue
        cards.append('<article><a target="_blank" rel="noopener" href="'+escape(p['source'])+'">'+escape(p['name'])+'</a><p>'+escape(p['address'])+'</p><small>GCJ-02 '+escape(', '.join(map(str,p['coordinate'])))+'</small></article>')
    parts.append('<h2>'+escape(z['name'])+'</h2><section>'+''.join(cards)+'</section>')
page = '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>七校周边街区 · 资料与实现</title><style>body{max-width:1100px;margin:32px auto;padding:0 20px;background:#f3f5ef;color:#283b32;font:15px/1.7 system-ui}h1{font-size:27px}h2{font-size:21px}a{color:#2d6851}table{border-collapse:collapse;width:100%;background:white}td,th{border-bottom:1px solid #d7dfd4;text-align:left;padding:10px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}article{padding:15px;background:white;border-radius:9px}article p{font-size:13px}small{color:#6b7e70}</style><h1>七校周边街区 · 资料与实现</h1><p>核对日期：2026-12-01 · <a href="./campus-neighbourhood-preview.html">查看完整场景预览</a> · <a href="./campus-neighbourhood-references.html">公开照片参考页</a></p><ul>'+''.join('<li>'+escape(n)+'</li>' for n in report['notes'])+'</ul><table><thead><tr><th>片区</th><th>新增住宅立面</th><th>人行铺装段</th><th>入口连接</th><th>巷道段</th><th>设施组</th></tr></thead><tbody>'+rows+'</tbody></table>'+''.join(parts)+'</html>'
(root / 'dist/campus-neighbourhood-research.html').write_text(page)
print('Source index:',report['rawCandidates'],'raw,',report['uniqueCandidates'],'unique,',len(layout['places']),'navigation places.')
