"""Read public residential POIs around school streets; retain photos and coordinates.
The API category includes non-residential businesses; review before modelling.
The first 25 nearby results per anchor are a bounded reference sample.
"""
import json
import time
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen
from fetch_gutao_shops import map_key

ANCHORS = [
    ('experimental', '实验中学', [112.181813, 37.191767]),
    ('gutao', '古陶一中', [112.161613, 37.192154]),
    ('gutao-second', '古陶二中', [112.203340, 37.214124]),
    ('vocational', '职业中学北门', [112.181315, 37.180891]),
    ('vocational-west', '职业中学西侧', [112.180500, 37.178200]),
    ('second-school', '平遥二中', [112.167053, 37.203391]),
    ('third-school', '平遥三中', [112.165798, 37.188222]),
    ('pingyao', '平遥中学东南门', [112.209615, 37.204273]),
    ('pingyao-south', '平遥中学平南路沿线', [112.207800, 37.202900]),
]

def main():
    key = map_key()
    if not key:
        raise SystemExit('未配置地图服务 Key；未发送请求。')
    results = []
    for ident, name, center in ANCHORS:
        rows = {}
        for page in range(1, 2):
            params = dict(key=key, location=','.join(map(str, center)), radius=600,
                          types='120000', sortrule='distance',
                          page_size=25, page_num=page, show_fields='navi,photos')
            for attempt in range(4):
                time.sleep(1.2+attempt*2)
                try:
                    with urlopen('https://restapi.amap.com/v5/place/around?' + urlencode(params), timeout=25) as response:
                        data = json.load(response)
                except Exception as exc:
                    raise SystemExit(f'{name}: {type(exc).__name__}; 未覆盖旧结果。') from None
                if data.get('infocode') not in ('10020','10021'): break
            if data.get('status') != '1':
                raise SystemExit(f'{name}: API {data.get("infocode", "unknown")}')
            for p in data.get('pois', []):
                rows[p['id']] = {k: p.get(k) for k in ('id', 'name', 'address', 'location', 'type', 'typecode', 'distance', 'navi', 'photos')}
            if len(data.get('pois', [])) < 25:
                break
        results.append(dict(id=ident, name=name, center=center, radius=600, pages=page, pois=list(rows.values())))
        print(f'{name}: {len(rows)} 候选', flush=True)
    out = dict(checked='2026-12-01', provider='Amap v5/place/around', crs='GCJ-02',
               note='每个锚点最多 25 条住宅类候选；含分类噪声，不是小区边界、出入口测绘或完整名录。', results=results)
    target = Path(__file__).resolve().parent.parent / 'data/campus-neighbourhood-pois.json'
    target.write_text(json.dumps(out, ensure_ascii=False, indent=2) + '\n')

if __name__ == '__main__':
    main()
