"""Refresh selected town school evidence. No POI is an exact footprint."""
import json
import time
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode
from urllib.request import urlopen
from fetch_gutao_shops import ROOT, map_key


def search(mode, **params):
    for attempt in range(3):
        try:
            url = 'https://restapi.amap.com/v5/place/' + mode + '?' + urlencode(dict(
                key=map_key(), page_size=25, page_num=1, show_fields='navi,photos', **params))
            with urlopen(url, timeout=12) as response:
                result = json.load(response)
        except Exception as exc:
            raise SystemExit(f'网络查询失败 {type(exc).__name__}；未覆盖已有数据。') from None
        if result.get('status') == '1':
            break
        if result.get('infocode') not in ('10020', '10021') or attempt == 2:
            raise SystemExit('地图查询错误 ' + str(result.get('infocode')))
        time.sleep(2)
    fields = ('id', 'name', 'address', 'location', 'distance', 'type', 'navi', 'photos')
    return [{k: p[k] for k in fields if p.get(k)} for p in result['pois']]


def main():
    if not map_key():
        raise SystemExit('未配置高德 Web Service Key')
    checked = datetime.now(timezone(timedelta(hours=8))).date().isoformat()
    data = dict(checked=checked, provider='Amap Web Service v5/place/text + around', crs='GCJ-02',
                note='检索结果按校名、地址和出入口区分。附近点位是候选，不能视为建筑轮廓、真实立面或连续铺面。', schools={})
    for key, query in [('ninggu', '宁固中学'), ('yuebi', '岳壁中学')]:
        found = search('text', keywords=query, region='140728', city_limit='true', types='141202')
        print(query, [(p['name'], p['location'], p.get('address'), p.get('navi', {}).get('entr_location')) for p in found], flush=True)
        data['schools'][key] = dict(query=query, matches=found)
        time.sleep(.7)
    for key, poi in [('ninggu', 'B01620MYNB'), ('yuebi', 'B016200PFX')]:
        rec = data['schools'][key]
        site = next((p for p in rec['matches'] if p['id'] == poi), None)
        if not site:
            raise SystemExit('定位信息需人工复核。如学校更名，请更新查询名称。')
        rec['id'] = poi
        rec['anchor'] = site['navi']['entr_location']
        rec['radius'] = 450
        for label, types in [('nearby', '050000|060000|070000|080000|090000|100000|120000|130000|140000|160000'), ('streets', '150000|190000|990000')]:
            pois = search('around', location=rec['anchor'], radius=rec['radius'], types=types, sortrule='distance')
            print(key, label, [(p['name'], p.get('distance'), p['location'], p.get('address')) for p in pois], flush=True)
            rec[label] = pois
            time.sleep(.7)
    (ROOT / 'data/town-school-pois.json').write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
