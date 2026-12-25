"""Render local standalone school views with the production WebGL renderer.

Uses the same temporary camera injection as capture_street_comparison.py.
Each image is captured immediately after a full render in an isolated
headless browser. No shared preview session or network access is needed.
"""
import argparse
import base64
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

HOOK = Path(__file__).with_name('residential-inventory.js').read_text(encoding='utf-8')+"""
const schoolReviewStops = {
  bakery:typeof basketStart==='undefined'?null:basketStart,
  pingyao:schoolStops.find(s=>s.name==='平遥中学 · 校门广场'),
  second:secondSchoolGateStop,
  gutao:schoolSiteStops.find(s=>s.name==='古陶一中 · 校门')
};
let reviewNow=3600000;
window.reviewTravel=async ()=>{
  const {cells,inventory}=residentialInventory(scene);
  const samples=[];
  function draw(frame){
    lastFrame=reviewNow-50;
    const start=performance.now();
    render(reviewNow);
    const ms=performance.now()-start;
    reviewNow+=50;
    const {x,y,z}=camera.position;
    const current=inventory();
    let checked=0,missing=0,extra=0;
    for(const p of cells){
      if(Math.hypot(x-p.x,z-p.z)>residentialRange)continue;
      checked++;
      const count=current.get(p.key)??0;
      if(count<p.windows)missing++;
      if(count>p.windows)extra++;
    }
    samples.push({frame,x,y,z,ms,checked,missing,extra,calls:renderer.info.render.calls});
  }
  // First draw at the actual spawn, then a daytime preload and a clock
  // change at the fastest possible free-flight step (255 m/s, 50 ms).
  selectSceneTime(1320);
  draw(-1);
  selectSceneTime(840);
  camera.position.set(768,2,-334);
  while(!updateLand.prepare(camera.position,false,residentialRange))await new Promise(r=>setTimeout(r,0));
  render(reviewNow);
  reviewNow+=50;
  selectSceneTime(1320);
  for(let frame=0;frame<128;frame++){
    const x=768+frame*255*.05;
    camera.position.set(x,frame<32?2:frame<64?150:frame<96?1590:2,-334);
    camera.lookAt(x+260,2,-334);
    draw(frame);
    if(frame%8===0)await new Promise(r=>setTimeout(r,0));
  }
  const gl=renderer.getContext();
  gl.finish();
  if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('travel WebGL error');
  return samples;
};
window.reviewSchool = ([id,minutes,distance])=>{
  const {eye,target}=schoolReviewStops[id];
  const delta=new T.Vector3().fromArray(eye).sub(new T.Vector3().fromArray(target));
  if(distance){
    delta.y=0;delta.setLength(distance);
    aimFromStreet([target[0]+delta.x,Math.max(30,distance*.22),target[2]+delta.z],target);
  }else aimFromStreet(eye,target);
  selectSceneTime(minutes);
  let landMs=0;
  if(window.reviewRange!==undefined){
    const start=performance.now();
    while(!updateLand.prepare(camera.position,minutes===1320,window.reviewRange)){
      if(performance.now()-start>15000)throw Error('residential preload stalled');
    }
    landMs=Math.round(performance.now()-start);
  }
  lastFrame=reviewNow-16;
  const start=performance.now();
  const before=renderer.info.programs.length;
  render(reviewNow);
  reviewNow+=16;
  const gl=renderer.getContext();
  const data=canvas.toDataURL('image/png');
  const captureMs=Math.round(performance.now()-start);
  const queues=renderer.renderLists.get(scene,0),totals=new Map();
  for(const queue of [queues.opaque,queues.transmissive,queues.transparent]){
    for(const {object,geometry,group} of queue){
      if(!object.isMesh)continue;
      let owner=object;
      while(owner.parent&&owner.parent!==scene)owner=owner.parent;
      const name=owner.name||object.name||geometry.type;
      const count=(group?.count??geometry.index?.count??geometry.attributes.position.count)/3;
      const item=totals.get(name)??{name,calls:0,triangles:0};
      item.triangles+=count*(object.isInstancedMesh?object.count:1);
      item.calls++;
      totals.set(name,item);
    }
  }
  const largest=[...totals.values()].sort((a,b)=>b.triangles-a.triangles).slice(0,15);
  return {id,minutes,distance,eye:camera.position.toArray(),night:nightActive,landMs,captureMs,largest,
    programs:renderer.info.programs.length,programDelta:renderer.info.programs.length-before,
    calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
    width:canvas.width,height:canvas.height,contextLost:gl.isContextLost(),data};
};
window.prepareReview = async ()=>{
  showExperience();
  const {status}=regionalCity;
  const start=performance.now();
  while(status.ready<status.total){
    if(status.failed||performance.now()-start>150000)throw Error('districts incomplete');
    regionalCity.update(camera,performance.now());
    await new Promise(resolve=>setTimeout(resolve,0));
  }
  updateRegionalStatus();
  const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
  return {districts:status.ready,loadMs:Math.round(performance.now()),programs:renderer.info.programs.length,
          gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)};
};
"""

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    source = parser.add_mutually_exclusive_group()
    source.add_argument('--source', type=Path, default=Path('平遥online.html'))
    source.add_argument('--head', action='store_true', help='Use the checked-in standalone without touching the working tree')
    parser.add_argument('--skip-warmup', action='store_true', help='Skip street shader preload only in the temporary test page')
    parser.add_argument('--land-range',type=int,help='Compare settled residential preload radii in a temporary page, including 0 for the baseline')
    parser.add_argument('--travel',action='store_true',help='Audit original homes on first draw, at dusk and during fast camera movement')
    parser.add_argument('--views','--schools', dest='views', nargs='+',
                        choices=['second','pingyao','gutao','bakery'], default=['second','pingyao','gutao'])
    args = parser.parse_args()
    args.output.mkdir(exist_ok=True,parents=True)
    if args.head:
        html = subprocess.check_output(['git','show','HEAD:平遥online.html']).decode('utf-8')
    else:
        html = args.source.read_text(encoding='utf-8')
    if args.skip_warmup:
        preload='warmStreetPrograms(renderer,scene,camera);'
        assert html.count(preload)==1
        html=html.replace(preload,'')
    if args.land_range is not None:
        assert 0 <= args.land_range <= 2500
        setting='const residentialRange=1350;'
        assert html.count(setting)==1
        html=html.replace(setting,f'const residentialRange={args.land_range};')
    marker = 'renderer.setAnimationLoop(render);'
    assert html.count(marker) == 1
    system_chrome = Path('C:/Program Files/Google/Chrome/Application/chrome.exe')
    engine = os.environ.get('CHROME_PATH') or (str(system_chrome) if system_chrome.is_file() else None)
    errors = []
    with tempfile.TemporaryDirectory(prefix='pingyao-night-') as temp, sync_playwright() as pw:
        path = Path(temp)/'review.html'
        path.write_text(html.replace(marker,HOOK),encoding='utf-8')
        browser = pw.chromium.launch(headless=True,executable_path=engine,args=['--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width':768,'height':432},device_scale_factor=1)
        page.context.set_offline(True)
        page.on('pageerror',lambda err: errors.append(str(err)[:800]))
        page.on('console',lambda msg: errors.append(msg.text[:800]) if msg.type=='error' else None)
        try:
            page.goto(path.as_uri(),wait_until='domcontentloaded',timeout=180000)
            page.wait_for_function('window.prepareReview !== undefined',timeout=200000)
            if args.land_range is not None:
                page.evaluate('range=>window.reviewRange=range',args.land_range)
            startup=page.evaluate('window.prepareReview()')
            startup.update(head=args.head,skipWarmup=args.skip_warmup,landRange=args.land_range)
            (args.output/'startup.json').write_text(json.dumps(startup,indent=2),encoding='utf-8')
            print(startup,flush=True)
            if args.travel:
                samples=page.evaluate('window.reviewTravel()')
                (args.output/'travel.json').write_text(json.dumps(samples,indent=2),encoding='utf-8')
                gaps=[s for s in samples if not s['checked'] or s['missing'] or s['extra']]
                print('Travel frames',len(samples),'checked',sum(s['checked'] for s in samples),'failures',len(gaps),gaps[:2],flush=True)
                assert not gaps,gaps[:2]
                return
            records=[]
            for school in args.views:
                for minute,distance in [(840,0),(1320,450),(1320,0)]:
                    result=page.evaluate('args=>window.reviewSchool(args)',[school,minute,distance])
                    image=base64.b64decode(result.pop('data').split(',')[1])
                    assert len(image)>5000 and not result['contextLost'], result
                    assert result['night']==(minute==1320), result
                    key=f'{school}-{minute}-{distance}'
                    (args.output/(key+'.png')).write_bytes(image)
                    records.append(result)
                    print({k:v for k,v in result.items() if k!='largest'},flush=True)
            (args.output/'renders.json').write_text(json.dumps(records,indent=2),encoding='utf-8')
        finally:
            browser.close()
            if errors:
                raise RuntimeError(errors[:5])

if __name__=='__main__':
    main()
