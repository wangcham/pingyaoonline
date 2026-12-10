"""Render the same cameras in two local standalone builds. Requires Playwright.

Set CHROME_PATH to use a system Chromium browser.
"""
import argparse
import html as markup
import json
import os
import subprocess
import tempfile
from pathlib import Path
from urllib.parse import quote

from playwright.sync_api import sync_playwright


def capture(browser, source, side, views, output, scratch, *, season='summer', minutes=840,
            viewport=(960, 600), vertical_fov=56):
    # Expose the existing camera control in a temporary copy only. Both files
    # keep their own production scene, renderer, lighting and asset data.
    html = source.read_text(encoding='utf-8')
    marker = 'renderer.setAnimationLoop(render);'
    if html.count(marker) != 1:
        raise ValueError(f'Missing renderer entry in {source}')
    hook = '''
      window.reviewCamera = ([eye,target,frame,fov])=>{
        aimFromStreet(eye,target);
        camera.fov=fov;
        camera.updateProjectionMatrix();
        lastFrame=frame-16;
        // Settle LOD, shadow and water updates at the same three production
        // frames on both builds, independently of the GPU and loading time.
        for(const offset of [0,80,160])render(frame+offset);
        return {fov:camera.fov,ratio:renderer.getPixelRatio()};
      };
      window.finishReviewDistricts = async () => {
        // Run the production streamer's normal work slices while Chrome is
        // preparing an offscreen capture. A slow GPU can otherwise draw a
        // full city frame for every three milliseconds of district building.
        const {status}=regionalCity;
        while(status.ready<status.total){
          const end=performance.now()+20;
          do{
            if(status.failed)throw new Error('Street comparison: a district failed to load');
            if(regionalCity.update(camera,performance.now())){
              characterPavement.invalidate();weather.refresh();renderer.shadowMap.needsUpdate=true;
            }
          }while(status.ready<status.total&&performance.now()<end);
          await new Promise(resolve=>setTimeout(resolve,0));
        }
        updateRegionalStatus();
        renderer.setAnimationLoop(null);
      };
    '''
    instrumented = scratch / (side + '.html')
    instrumented.write_text(html.replace(marker, marker + hook), encoding='utf-8')
    page = browser.new_page(viewport={'width': viewport[0], 'height': viewport[1]}, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    try:
        page.goto(instrumented.as_uri(), wait_until='domcontentloaded', timeout=180000)
        page.wait_for_function("window.reviewCamera && !document.querySelector('#start').disabled", timeout=180000)
        page.locator('#start').evaluate('button=>button.click()')
        page.add_style_tag(content='main > :not(#world) {visibility:hidden!important}')
        if season != 'summer':
            page.locator('#season-select').select_option(season, force=True)
        if minutes != 840:
            page.locator('#scene-time').evaluate(
                "(slider, value) => { slider.value = value; slider.dispatchEvent(new Event('input')); }",
                str(minutes))
        page.evaluate('window.finishReviewDistricts()')
        page.wait_for_function("document.querySelector('#region-status').hidden", timeout=240000)
        assert page.locator('#season-select').input_value() == season
        assert page.locator('#scene-time').input_value() == str(minutes)
        assert page.locator('#weather-clear').is_checked()
        for index, view in enumerate(views):
            frame = view.get('comparisonTime', 3600000 + index * 1000)
            state = page.evaluate('args=>window.reviewCamera(args)', [view['eye'],view['target'],frame,vertical_fov])
            assert state == {'fov': vertical_fov, 'ratio': 1}, state
            page.screenshot(path=str(output / (view['id'] + '-' + side + '.jpg')),
                            type='jpeg', quality=90, timeout=120000)
            print(f'{side} {view["id"]}, fov {state["fov"]}', flush=True)
        if errors:
            raise RuntimeError(errors)
    finally:
        page.close()


def comparison_regions(views):
    # Resolve the photographed subject against the same project boundaries
    # used by the in-game map. Some cameras stand across a region boundary.
    lookup = """
        import {readFileSync} from 'node:fs';
        import {cityPlanRegions,cityRegionAt} from './dist/city-plan-data.js';
        import {streetReviewStops} from './dist/street-survey.js';
        import {atlasReviewStops} from './dist/atlas-footprints.js';
        const views=JSON.parse(readFileSync(0,'utf8'));
        const regions=cityPlanRegions.map(({id,name})=>({id,name}));
        const subjects=views.map(({id,target:[x,,z]})=>[id,cityRegionAt(x,z)]);
        const stops=[...streetReviewStops,...atlasReviewStops];
        const shared=views.map(v=>{
          const stop=stops.find(s=>s.eye.every((x,i)=>Math.abs(v.eye[i]-x)<.001)&&s.target.every((x,i)=>Math.abs(v.target[i]-x)<.001));
          if(!stop)throw Error('Unregistered street camera '+v.id);
          return [v.id,stop.name];
        });
        console.log(JSON.stringify({regions,subjects:Object.fromEntries(subjects),shared:Object.fromEntries(shared)}));
    """
    result = subprocess.run(['node','--input-type=module','-e',lookup],
                            cwd=Path(__file__).resolve().parents[1], check=True,
                            input=json.dumps(views),capture_output=True,encoding='utf-8')
    return json.loads(result.stdout)


def write_comparison(folder):
    views = json.loads((folder / 'views.json').read_text(encoding='utf-8'))
    coverage = comparison_regions(views)
    region_names = {r['id']: r['name'] for r in coverage['regions']}
    sections = []
    by_region = {}
    for view in views:
        frames = []
        for side, label in [('before', '改动前'), ('after', '改动后')]:
            path = folder / (view['id'] + '-' + side + '.jpg')
            if not path.is_file():
                break
            name = markup.escape(path.name, quote=True)
            frames.append(f'<figure><a href="{name}"><img src="{name}" alt="{label}的{markup.escape(view["name"])}"></a>'
                          f'<figcaption>{label}</figcaption></figure>')
        if len(frames) == 2:
            anchor = markup.escape(view['id'], quote=True)
            title = markup.escape(view['name'])
            region = coverage['subjects'][view['id']] or 'outside'
            by_region.setdefault(region,[]).append(f'<a href="#{anchor}">{title}</a>')
            reference = ''
            if view.get('reference'):
                href = markup.escape(view['reference'],quote=True)
                label = markup.escape(view['referenceLabel'])
                reference = f' <a href="{href}" target="_blank" rel="noopener">{label}</a>'
            area = markup.escape(region + ' ' + region_names.get(region, ''), quote=True)
            game_link = '../../平遥online.html#review=' + quote(coverage['shared'][view['id']], safe='')
            sections.append(f'<section id="{anchor}" data-area="{area}"><h2>{title}</h2><p>{markup.escape(view["note"])}</p>'
                            + '<div class="pair">' + ''.join(frames) + '</div>'
                            + f'<label class="wipe">对比分界<input type="range" min="0" max="100" value="50" '
                            + f'aria-label="{title}的新旧图分界"></label>'
                            + f'<nav><a href="{game_link}">在新版查看此处</a>{reference}</nav></section>')
    region_entries = []
    missing = []
    for region in coverage['regions']:
        label = markup.escape(region['id'] + ' ' + region['name'])
        links = by_region.get(region['id'])
        if links:
            region_entries.append('<div><strong>'+label+'</strong>'+''.join(links)+'</div>')
        else:
            missing.append(label)
    covered = len(region_entries)
    if 'outside' in by_region:
        region_entries.append('<div><strong>分区范围外</strong>'+''.join(by_region['outside'])+'</div>')
    pending = '<p>尚无独立对照机位：'+'、'.join(missing)+'。</p>' if missing else ''
    style = """
    *{box-sizing:border-box}body{margin:0;background:#f6f4ef;color:#272d29;font:16px/1.6 "Microsoft YaHei",sans-serif}
    main{max-width:1420px;margin:auto;padding:44px clamp(16px,4vw,64px) 72px}
    header{border-bottom:2px solid #38574b;padding-bottom:26px}h1{font-size:clamp(30px,4vw,48px);margin:0 0 6px}
    h2{font-size:24px;margin:0}p{margin:4px 0 18px}nav{display:flex;gap:20px;flex-wrap:wrap}
    a{color:#265948}section{padding:30px 0 20px;border-bottom:1px solid #cccfc6}
    details{margin-top:18px}summary{cursor:pointer;color:#265948}details nav{gap:6px 22px;padding:10px 0}
    .areas{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));align-items:start}
    .areas strong,.areas a{display:block}.areas strong{margin:8px 0 2px}.areas a{width:fit-content}
    .pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
    figure{position:relative;margin:0}img{width:100%;height:auto;display:block;border-radius:5px}
    figcaption{position:absolute;top:10px;left:10px;background:#17241eed;color:white;padding:3px 12px;border-radius:3px;pointer-events:none}
    .compare-mode{margin:14px 0 0;border:0;padding:0}.compare-mode label{margin-right:16px}
    .compare-mode legend{float:left;margin-right:12px}.wipe{display:none}
    .find-views{margin:18px 0 4px}.find-views label{font-weight:600}
    .find-views input{margin:0 8px;padding:6px 9px;max-width:55vw;border:1px solid #89988d;border-radius:4px;font:inherit}
    .find-views output{color:#40574c}
    .overlay .pair{display:grid;grid-template-columns:1fr;gap:0;position:relative;max-width:960px}
    .overlay .pair figure{grid-area:1 / 1}.overlay .pair figure:last-child{clip-path:inset(0 0 0 var(--split,50%))}
    .overlay .pair figure:last-child figcaption{left:auto;right:10px}
    .overlay .pair::after{content:"";position:absolute;pointer-events:none;inset:0 auto 0 var(--split,50%);border-left:2px solid white;box-shadow:0 0 2px #333}
    .overlay .wipe{display:flex;align-items:center;gap:14px;max-width:960px;margin:8px 0 12px}.wipe input{flex:1;accent-color:#38574b}
    @media(max-width:650px){.pair{grid-template-columns:1fr}main{padding-top:24px}}
    """
    page = ('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" '
            'content="width=device-width,initial-scale=1"><title>平遥街道 · 新旧地图对比</title><style>'
            + style + '</style><main><header><h1>平遥街道 · 新旧地图对比</h1>'
            '<p>2026 年 12 月 9 日开工前版本与夜间更新版。同机位、56° 垂直视角、夏季晴天 14:00。点图可查看原尺寸。</p>'
            '<nav><a href="../../平遥online.html">进入新版地图</a><a href="平遥online-改前.html">进入旧版地图</a>'
            '<a href="验收记录.md">查看逐项记录</a></nav>'
            '<div class="find-views" hidden><label>查找地点<input type="search" placeholder="街名、店名或分区"></label>'
            '<output aria-live="polite"></output></div>'
            '<fieldset class="compare-mode" hidden><legend>显示方式</legend>'
            '<label><input type="radio" name="compare-mode" value="pair" checked> 并排</label>'
            '<label><input type="radio" name="compare-mode" value="overlay"> 叠图</label></fieldset>'
            '<details><summary>按分区查看（'
            + f'{len(sections)} 组对比，取景目标分布在 {covered}/{len(coverage["regions"])} 个分区）</summary>'
            + '<nav class="areas" aria-label="对比地点">'+''.join(region_entries)+'</nav>'
            + pending+'</details></header>'+''.join(sections)
            + '</main><script>'
            + 'const modes=document.querySelector(".compare-mode");modes.hidden=false;'
            + 'modes.onchange=e=>document.body.classList.toggle("overlay",e.target.value==="overlay");'
            + 'const find=document.querySelector(".find-views"),query=find.querySelector("input"),count=find.querySelector("output");'
            + 'const views=[...document.querySelectorAll("section")].map(s=>[s,(s.dataset.area+" "+s.querySelector("h2").textContent+" "+s.querySelector("p").textContent).normalize("NFKC").toLowerCase()]);'
            + 'function filter(){const words=query.value.normalize("NFKC").trim().toLowerCase().split(/\\s+/).filter(Boolean);let n=0;'
              'for(const [s,key] of views){s.hidden=!words.every(w=>key.includes(w));if(!s.hidden)n++;}'
              'count.textContent=words.length?(n?"找到 "+n+" 组":"没有匹配的地点"):"共 "+views.length+" 组";}'
            + 'find.hidden=false;query.addEventListener("input",filter);filter();'
            + 'document.querySelector(".areas").addEventListener("click",e=>{const a=e.target.closest("a");'
              'if(a&&document.getElementById(a.hash.slice(1))?.hidden){query.value="";filter();}});'
            + 'document.addEventListener("input",e=>{if(e.target.type==="range")'
              'e.target.closest("section").style.setProperty("--split",e.target.value+"%")});'
            + '</script></html>')
    (folder / '新旧地图对比.html').write_text(page, encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--folder', type=Path, default=Path('data/street-review-20261209'))
    parser.add_argument('--side', choices=['before','after','both'], default='both')
    parser.add_argument('--views', nargs='*', help='Optional camera IDs from views.json')
    parser.add_argument('--index-only', action='store_true')
    args = parser.parse_args()
    if args.index_only:
        write_comparison(args.folder)
        return
    views = json.loads((args.folder / 'views.json').read_text(encoding='utf-8'))
    for index, view in enumerate(views):
        view['comparisonTime'] = 3600000 + index * 1000
    if args.views:
        views = [v for v in views if v['id'] in args.views]
        if {v['id'] for v in views} != set(args.views):
            parser.error('Unknown camera ID')
    system_chrome = Path(os.environ.get('ProgramFiles','')) / 'Google/Chrome/Application/chrome.exe'
    engine = os.environ.get('CHROME_PATH') or (str(system_chrome) if system_chrome.is_file() else None)
    with tempfile.TemporaryDirectory(prefix='pingyao-compare-') as temp, sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True, executable_path=engine, args=['--enable-unsafe-swiftshader'])
        for side, source in [('before', args.folder/'平遥online-改前.html'), ('after', Path('平遥online.html'))]:
            if args.side in ('both',side):
                capture(browser,source,side,views,args.folder,Path(temp))
                # Keep the dated factory photo at its own exposure time and
                # framing. The main before/after gallery always uses 14:00.
                factory_record = args.folder / 'guanyun-factory-gate.json'
                if side == 'after' and factory_record.is_file() and any(v['id'] == 'guanyun-factory-front' for v in views):
                    match = json.loads(factory_record.read_text(encoding='utf-8')).get('photoMatch')
                    if not match:
                        continue
                    photo_view = {'id':'guanyun-factory-front','eye':match['eye'],'target':match['target']}
                    capture(browser,source,'night',[photo_view],args.folder,Path(temp),
                            season='winter',minutes=19*60+25,viewport=match['renderPx'],
                            vertical_fov=match['verticalFovDeg'])
        browser.close()
    write_comparison(args.folder)


if __name__ == '__main__':
    main()
