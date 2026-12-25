"""Exercise the multiplayer renderer with local assets, without joining a room."""
import argparse
import base64
import gzip
import json
import mimetypes
import os
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
DIST=ROOT/'dist'
CACHE=ROOT/'.mobile-cache'
ORIGIN='http://localhost:41999'

# Preserve the player, renderer, camera, climate and both production map paths.
# Replace the animation loop and login with an isolated deterministic camera.
HOOK=(ROOT/'scripts/residential-inventory.js').read_text(encoding='utf-8')+"""
import {schoolStops} from './pingyao-school-data.js';
import {secondSchoolGateStop} from './second-school.js';
import {schoolSiteStops} from './school-sites-data.js';
import {westGroundHeight} from './west-terrain.js';
import {landPatch} from './open-land.js';
const stops={
  second:secondSchoolGateStop,
  pingyao:schoolStops.find(s=>s.name==='平遥中学 · 校门广场'),
  gutao:schoolSiteStops.find(s=>s.name==='古陶一中 · 校门')
};
for(const [i,[x,z]] of [[2052,60],[1932,204],[2244,-156],[1812,324]].entries()){
  stops['home'+i]={eye:[x+7,10,z+24],target:[x,3,z-3]};
}
window.addPlotViews=plots=>{
  for(const [i,[x,z]] of plots.entries()){
    stops['plot'+i]={eye:[x+9,15,z+29],target:[x,3,z-3],plot:[x,z]};
  }
};
// Check separately loaded campuses, signs and landmarks, including winter
// foliage. Baked blocks are checked against their actual source arrays by
// the build. Ignore only the sky and the depth-free meadow underlay.
function nativeOverlaps([x,z]){
  const parcel=new T.Box3(new T.Vector3(x-11.5,-100,z-11.5),new T.Vector3(x+11.5,500,z+11.5));
  const blocks=window.bakedBlocks(),hits=[],box=new T.Box3(),matrix=new T.Matrix4();
  const tri=new T.Triangle();
  previewCity.updateMatrixWorld(true);
  for(const layer of previewCity.children){
    if(blocks.has(layer)||layer===sky||layer.renderOrder===-90&&!layer.material?.depthTest)continue;
    layer.traverse(o=>{
      if(!o.isMesh)return;
      const g=o.geometry;
      if(!g.boundingBox)g.computeBoundingBox();
      const pos=g.attributes.position,index=g.index;
      function intersects(transform){
        if(!parcel.intersectsBox(box.copy(g.boundingBox).applyMatrix4(transform)))return false;
        const vertex=(v,i)=>v.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(transform);
        const n=index?.count??pos.count;
        for(let i=0;i+2<n;i+=3){
          vertex(tri.a,i);vertex(tri.b,i+1);vertex(tri.c,i+2);
          if(parcel.intersectsTriangle(tri))return true;
        }
        return false;
      }
      const name=(layer.name||layer.type)+'/'+(o.name||g.type);
      if(o.isInstancedMesh){
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,matrix);
          if(intersects(matrix.premultiply(o.matrixWorld))){hits.push(name);break;}
        }
      }else if(intersects(o.matrixWorld))hits.push(name);
    });
  }
  return hits;
}
window.prepareWalk=async ([detailed,settled])=>{
  const quality=el('quality-mode');
  quality.value=[...quality.options].find(o=>(o.value==='original')===detailed).value;
  await prepareMap();
  player.root.visible=false;
  camera.clearViewOffset();resize();
  if(!city.lighting)throw Error('missing entry fixtures');
  if((city!==balanced)!==detailed)throw Error('unexpected renderer');
  const loadMs=Math.round(performance.now());
  if(settled&&detailed){
    const {status}=window.reviewDistricts;
    while(status.ready<status.total){
      if(status.failed||performance.now()-loadMs>120000)throw Error('districts incomplete');
      window.reviewDistricts.update(camera,performance.now());
      await new Promise(resolve=>setTimeout(resolve,0));
    }
  }
  return {fixtures:city.lighting.count,mode:quality.value,range:streetRange,loadMs,entryReady:city.entryReady,
    ready:window.reviewDistricts?.status.ready,settledMs:Math.round(performance.now())};
};
window.reviewTakeoff=async ([warm,site])=>{
  if(city!==balanced)throw Error('takeoff measurement requires the balanced map');
  const time=Date.UTC(2026,11,25,14);
  climate.receive({mode:'clear',source:'fallback',time,at:time,season:'winter',festival:null});
  const [x,z]=site??[dealership.x,dealership.z];
  camera.position.set(x,4,z);
  camera.lookAt(x-200,8,z);
  const start=performance.now();
  function update(range,prepare){
    const now=performance.now();
    camera.far=range+40;camera.updateProjectionMatrix();
    scene.fog.near=range*.32;scene.fog.far=range;
    climate.update(now,range,time);
    city.update(camera.position,now,range,camera,time,prepare);
    updateActorLights(city.lighting,originalMap?.root);
  }
  async function settle(range,prepare){
    let frames=0;
    do{
      if(performance.now()-start>45000)throw Error('takeoff queue timed out');
      update(range,prepare);frames++;
      if(city.entryReady)break;
      await new Promise(r=>setTimeout(r,4));
    }while(true);
    return frames;
  }
  function inventory(){
    const blocks=[],lit=[],courts=[];
    let hidden=0;
    for(const block of previewCity.children){
      if(block.visible&&block.userData.landmarkId&&block.userData.detail){
        block.traverseVisible(o=>{
          if([1.45,1.65].includes(o.material?.emissiveIntensity))courts.push(block.userData.landmarkId+':'+o.material.emissiveIntensity);
        });
      }
      if(!block.name.startsWith('远景 '))continue;
      if(!block.visible){hidden++;continue;}
      blocks.push(block.name);
      if(block.children.some(m=>m.geometry?.attributes.nightColor||m.geometry?.attributes.roomLevel||
        m.material?.userData?.windowBrightness>0))lit.push(block.name);
    }
    return {blocks:blocks.sort(),lit:lit.sort(),courts:courts.sort(),hidden};
  }
  await settle(streetRange,false);
  const street=inventory(),before=performance.now();
  const preparationFrames=warm?await settle(streetRange,true):0;
  const preparationMs=Math.round(performance.now()-before),ready=inventory();
  if(street.blocks.join()!==ready.blocks.join())throw Error('preparation changed street visibility');
  if(street.courts.join()!==ready.courts.join())throw Error('preparation changed street lanterns');
  camera.position.y=105;
  update(flightRange,false);
  renderer.render(scene,camera);
  const first=inventory();
  const settlingFrames=await settle(flightRange,false);
  renderer.render(scene,camera);
  const final=inventory();
  if(!final.lit.length||final.lit.length<=street.lit.length)throw Error('no illuminated flight ring');
  if(warm&&first.courts.join()!==final.courts.join())throw Error('late courtyard lanterns');
  const gl=renderer.getContext();
  if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('takeoff WebGL error');
  return {warm,preparationFrames,preparationMs,settlingFrames,hidden:ready.hidden,
    street:street.lit.length,first:first.lit.length,final:final.lit.length,
    courts:[street.courts,first.courts,final.courts],
    missing:final.lit.filter(k=>!first.lit.includes(k)),extra:first.lit.filter(k=>!final.lit.includes(k))};
};
function drawReport(){
  const queue=renderer.renderLists.get(scene,0),items=[];
  for(const {object,geometry,group} of [...queue.opaque,...queue.transmissive,...queue.transparent]){
    if(!object.isMesh)continue;
    const instances=object.isInstancedMesh?object.count:1;
    const triangles=instances*(group?.count??geometry.index?.count??geometry.attributes.position.count)/3;
    if(triangles<30000)continue;
    const path=[];
    for(let node=object;node;node=node.parent)if(node.name)path.unshift(node.name);
    const sphere=object.boundingSphere??geometry.boundingSphere;
    items.push({triangles,instances,path:path.join('/'),type:geometry.type,radius:Math.round(sphere?.radius??0)});
  }
  return items.sort((a,b)=>b.triangles-a.triangles).slice(0,25);
}
// Exercise the production renderer at the maximum distance travelled in
// one game step. Check all existing residential cells within the radius,
// including cells behind the camera, to catch gaps before turning around.
window.reviewTravel=async ()=>{
  if(city===balanced)throw Error('travel audit needs the original city');
  const {cells,inventory}=residentialInventory(originalMap.root);
  const localTime=climate.update(performance.now(),streetRange,5000);
  if(!Number.isFinite(localTime))throw Error('missing initial street clock');
  const entry=[],time=Date.UTC(2026,11,25,14);
  climate.receive({mode:'clear',source:'fallback',time,at:time,season:'winter',festival:null});
  for(const [x,z] of [spawnPoint(1),[1572,-108]]){
    camera.position.set(x,2,z);camera.lookAt(x+10,2,z+2);camera.updateMatrixWorld(true);
    const start=performance.now();
    climate.update(start,streetRange,time);
    let slices=0;
    while(!city.prepareLand(camera.position,streetRange)){
      if(++slices>250)throw Error('entry queue did not settle');
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    const waitMs=Math.round(performance.now()-start);
    city.update(camera.position,performance.now(),streetRange,camera,time);
    updateActorLights(city.lighting,originalMap.root);
    renderer.render(scene,camera);
    const current=inventory(),near=cells.filter(p=>Math.hypot(x-p.x,z-p.z)<=streetRange);
    const mismatches=near.filter(p=>current.get(p.key)!==p.windows);
    if(mismatches.length)throw Error('incomplete first frame: '+mismatches.length);
    entry.push({x,z,slices,waitMs,checked:near.length});
  }
  const start=performance.now(),samples=[];
  let x=768;
  for(let frame=-96;frame<280;frame++){
    const flying=frame>=120,range=flying?flightRange:streetRange;
    if(frame>=0)x+=.12*(flying?32:47);
    camera.position.set(x,flying?105:24,-334);
    camera.lookAt(x+245,4,-334);
    if(camera.far!==range+40){
      camera.far=range+40;camera.updateProjectionMatrix();
      scene.fog.near=range*.32;scene.fog.far=range;
    }
    camera.updateMatrixWorld(true);
    const time=Date.UTC(2026,11,25,frame<0?6:14);
    if(frame===-96||frame===0)climate.receive({mode:'clear',source:'fallback',time,at:time,season:'winter',festival:null});
    const now=performance.now();
    climate.update(now,range,time);
    const t=performance.now();
    city.update(camera.position,now,range,camera,time);
    const ms=performance.now()-t;
    updateActorLights(city.lighting,originalMap?.root);
    if(frame<0)continue;
    renderer.render(scene,camera);
    const current=inventory();
    let expected=0,missing=0,extra=0,closest=Infinity;
    for(const p of cells){
      const distance=Math.hypot(x-p.x,-334-p.z);
      if(distance>range)continue;
      expected++;
      const count=current.get(p.key)??0;
      if(count<p.windows){missing++;closest=Math.min(closest,distance);}
      if(count>p.windows)extra++;
    }
    samples.push({frame,range,expected,missing,extra,closest:missing?closest:null,ms,calls:renderer.info.render.calls});
    if(frame%8===0)await new Promise(resolve=>setTimeout(resolve,0));
  }
  const gl=renderer.getContext();
  if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('travel WebGL error');
  return {elapsed:performance.now()-start,entry,samples};
};
// Use the real draw loop over a short lateral move. Drain the GL queue
// only at batch boundaries, outside the screenshot and streaming steps.
async function measureMotion(frames,time){
  const origin=camera.position.clone();
  const side=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion);
  const pixel=new Uint8Array(4),gl=renderer.getContext();
  const drain=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
  const cityFrames=[];
  let start,updateMs=0,submitMs=0,calls=0,triangles=0,climateMs=0,cityMs=0,actorMs=0;
  for(let i=-3;i<frames;i++){
    if(i===0){drain();start=performance.now();}
    camera.position.copy(origin).addScaledVector(side,i*.15);
    camera.updateMatrixWorld(true);
    const now=performance.now();
    if(city===balanced)updateSky();
    climate.update(now,streetRange,time);
    const climateEnd=performance.now();
    city.update(camera.position,now,streetRange,camera,time);
    const cityEnd=performance.now();
    updateActorLights(city.lighting,originalMap?.root);
    const ready=performance.now();
    renderer.render(scene,camera);
    if(i>=0){
      submitMs+=performance.now()-ready;updateMs+=ready-now;
      climateMs+=climateEnd-now;cityMs+=cityEnd-climateEnd;actorMs+=ready-cityEnd;
      cityFrames.push(Math.round((cityEnd-climateEnd)*10)/10);
      calls+=renderer.info.render.calls;triangles+=renderer.info.render.triangles;
    }
  }
  drain();
  const elapsed=performance.now()-start;
  camera.position.copy(origin);camera.updateMatrixWorld(true);
  if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('motion WebGL error');
  return {frames,elapsed,submitMs,updateMs,climateMs,cityMs,actorMs,calls,triangles,cityFrames};
}
window.reviewWalk=async ([id,minutes,offset,samples])=>{
  const {eye,target}=stops[id];
  const [x,h,z]=eye,[u,y,v]=target;
  const dir=new T.Vector3(x-u,0,z-v).setLength(offset);
  const [cx,cy,cz]=offset?[u+dir.x,Math.max(8,offset*.22),v+dir.z]:eye;
  camera.position.set(cx,cy+westGroundHeight(cx,cz),cz);
  camera.lookAt(u,y+westGroundHeight(u,v),v);
  camera.updateMatrixWorld(true);
  const time=Date.UTC(2026,11,25,0,minutes-480);
  climate.receive({mode:'clear',source:'fallback',time,at:time,season:'winter',festival:null});
  const start=performance.now();
  let frames=0;
  do{
    const now=performance.now();
    if(now-start>60000)throw Error('stream timeout');
    if(city===balanced)updateSky();
    climate.update(now,streetRange,time);
    city.update(camera.position,now,streetRange,camera,time);
    updateActorLights(city.lighting,originalMap?.root);
    frames++;
    // Check before the one-second seasonal refresh can hide a bad mount.
    if(frames===1)assertWinterCrowns(id,frames);
    if(city===balanced&&window.streamIdle())break;
    if(city!==balanced&&frames>=32)break;
    await new Promise(resolve=>setTimeout(resolve,city===balanced?8:0));
  }while(true);
  if(city.lighting.uniforms.streetNight.value!==(minutes===1320))throw Error('night switch');
  const plot=stops[id].plot;
  const heritageLamps={};
  let nativeLampHeads=0,homeWindows=0,plotWindows=0,winterCrowns=0,shopSigns=0;
  const signs=['校园周边店铺 · 实名门头','古城木匾文字','沿街店铺分类招牌'];
  const map=city===balanced?previewCity:originalMap.root;
  map.traverse(o=>{
    if(!o.isMesh||!signs.includes(o.name))return;
    if(minutes===1320){
      if(!o.visible||!(o.material.emissiveIntensity>0))throw Error('dark sign: '+o.name);
      shopSigns++;
    }else if(o.material.emissiveIntensity>0)throw Error('lit daytime sign: '+o.name);
  });
  scene.traverseVisible(o=>{
    const site=o.userData.landmarkId;
    if(site&&o.isMesh&&o.parent?.userData?.landmarkId===site&&
       o.parent.parent?.userData.detail===o.parent&&[1.45,1.65].includes(o.material.emissiveIntensity)){
      if(minutes!==1320)throw Error('daytime courtyard lamp: '+site);
      heritageLamps[site]=(heritageLamps[site]??0)+(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
    }
    if(o.isMesh&&o.userData.seasonFoliage&&o.material.visible)winterCrowns+=o.count??1;
    const originalLot=city!==balanced&&o.material?.userData?.windowBrightness!==undefined&&
      ['县城空地补景','街角与住宅夜景'].includes(o.parent?.parent?.parent?.name);
    if(originalLot||o.name.startsWith('原版住宅 · window')){
      const level=o.material.userData.windowBrightness;
      if(o.material.emissiveIntensity!==(minutes===1320?level:0))throw Error('home window switch');
      homeWindows+=o.count;
      if(plot){
        const m=new T.Matrix4();
        o.updateWorldMatrix(true,false);
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,m);
          const a=m.premultiply(o.matrixWorld).elements;
          if(Math.abs(a[12]-plot[0])<11.5&&Math.abs(a[14]-plot[1])<11.5)plotWindows++;
        }
      }
    }
    if(o.isMesh&&o.material?.userData?.streetLamp&&o.material.emissiveIntensity>0)nativeLampHeads+=o.count??1;
  });
  const redraw=renderer.shadowMap.enabled&&renderer.shadowMap.needsUpdate;
  if(winterCrowns)assertWinterCrowns(id,frames);
  const nativeHits=plot&&city===balanced&&!offset?nativeOverlaps(plot):undefined;
  if(city!==balanced&&city.sun.shadow.map&&city.sun.intensity===0&&redraw)
    throw Error('unnecessary shadow redraw');
  const draw=performance.now();
  renderer.render(scene,camera);
  const data=canvas.toDataURL('image/png');
  if(renderer.getContext().isContextLost())throw Error('WebGL lost');
  const captureMs=Math.round(performance.now()-draw);
  const {calls,triangles}=renderer.info.render;
  const largest=samples?drawReport():[];
  const motion=samples&&minutes===1320&&!offset?await measureMotion(samples,time):null;
  if(city===balanced&&id.startsWith('home')&&!homeWindows)throw Error('missing reviewed homes');
  return {id,minutes,offset,plot,heritageLamps,plotWindows,nativeHits,frames,nativeLampHeads,homeWindows,winterCrowns,shopSigns,redraw,queueMs:Math.round(draw-start),
    captureMs,programs:renderer.info.programs.length,calls,triangles,data,largest,motion};
};
function assertWinterCrowns(id,frame){
  const errors=new Map();
  scene.traverseVisible(o=>{
    if(!o.isMesh||!o.userData.seasonFoliage||!o.material.visible)return;
    const path=[];
    for(let p=o;p&&p!==scene;p=p.parent)path.unshift(p.name||p.type);
    const key=path.join('/');
    errors.set(key,(errors.get(key)??0)+(o.count??1));
  });
  if(errors.size)throw Error('winter foliage at '+id+' frame '+frame+' '+JSON.stringify([...errors].slice(0,5)));
}
"""

def serve(route):
    url=route.request.url
    if not url.startswith(ORIGIN+'/'):
        return route.abort()
    path=unquote(urlsplit(url).path).lstrip('/')
    if path=='travel.js':
        # The login slideshow fetches third-party photos, outside this offline check.
        return route.fulfill(body='',content_type='text/javascript')
    if re.fullmatch(r'tiles/(?:far_)?-?\d+_-?\d+',path):
        file=CACHE/(path[6:]+'.gz')
        empty=b'{}' if path.startswith('tiles/far_') else b'{"ground":[],"parts":[],"walls":[]}'
        body=gzip.decompress(file.read_bytes()) if file.is_file() else empty
        return route.fulfill(body=body,content_type='application/json')
    file=(DIST/path).resolve()
    if not file.is_relative_to(DIST) or not file.is_file():
        return route.fulfill(status=404)
    if path=='walk.js':
        source=file.read_text(encoding='utf-8')
        marker='renderer.setAnimationLoop(frame);'
        assert source.count(marker)==1
        return route.fulfill(body=source.split(marker)[0]+HOOK,content_type='text/javascript')
    if path=='original-city.js':
        source=file.read_text(encoding='utf-8')
        marker='return {root,lighting:city.lighting,'
        assert source.count(marker)==1
        return route.fulfill(body=source.replace(marker,'window.reviewDistricts=city.regionalCity;'+marker),content_type='text/javascript')
    if path=='mobile-tiles.js':
        source=file.read_text(encoding='utf-8')
        marker='function update(position,now,far,camera,streetNow=now,prepareFlight=false){'
        assert source.count(marker)==1
        ready="""window.bakedBlocks=()=>new Set([...tiles.values(),...distant.values()].map(t=>t.group));
          window.streamIdle=()=>nearby.courtyardsReady&&!pending.size&&!queue.length&&!retry.size&&
          (!building.size||ordered?.length===0);
        """
        return route.fulfill(body=source.replace(marker,ready+marker),content_type='text/javascript')
    kind='text/javascript' if file.suffix=='.js' else mimetypes.guess_type(path)[0]
    return route.fulfill(body=file.read_bytes(),content_type=kind or 'application/octet-stream')

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path)
    parser.add_argument('--original',action='store_true')
    parser.add_argument('--settled',action='store_true',help='Finish all regional detail before moving the original camera')
    parser.add_argument('--motion',type=int,default=0,help='Measure N frames of night movement at each close view')
    parser.add_argument('--plot',nargs=2,type=int,action='append',metavar=('X','Z'),help='Inspect a 23 metre plot and nearby native geometry')
    parser.add_argument('--far',type=int,default=450,help='Horizontal distance for the night overview in metres')
    parser.add_argument('--travel',action='store_true',help='Audit night residence coverage during fast street and flight camera travel')
    parser.add_argument('--takeoff',choices=['cold','warm'],help='Compare the first balanced flight view with its settled night lights')
    parser.add_argument('--takeoff-at',nargs=2,type=int,metavar=('X','Z'),help='Test boarding at a different map position')
    parser.add_argument('--views',nargs='+',choices=['second','pingyao','gutao','home0','home1','home2','home3'],default=['second','pingyao','gutao'])
    args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    chrome=Path('C:/Program Files/Google/Chrome/Application/chrome.exe')
    engine=os.environ.get('CHROME_PATH') or (str(chrome) if chrome.is_file() else None)
    errors=[]
    def error(message):
        errors.append(str(message)[:600])
        print(errors[-1],flush=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,executable_path=engine,args=['--enable-unsafe-swiftshader'])
        page=browser.new_page(viewport={'width':768,'height':432},device_scale_factor=1)
        page.route('**/*',serve)
        page.on('pageerror',error)
        page.on('console',lambda msg:error(msg.text) if msg.type=='error' else None)
        try:
            page.goto(ORIGIN+'/walk.html',wait_until='domcontentloaded',timeout=60000)
            page.wait_for_function('!!window.prepareWalk||!document.querySelector("#wardrobe").hidden',timeout=90000)
            startup=page.evaluate('flags=>window.prepareWalk(flags)',[args.original,args.settled])
            print(startup,flush=True)
            (args.output/'startup.json').write_text(json.dumps(startup,indent=2),encoding='utf-8')
            if args.takeoff:
                result=page.evaluate('flags=>window.reviewTakeoff(flags)',[args.takeoff=='warm',args.takeoff_at])
                (args.output/'takeoff.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
                print({**result,'missing':len(result['missing']),'extra':len(result['extra'])},flush=True)
                assert not errors,errors[:3]
                if args.takeoff=='warm':
                    assert not result['missing'] and not result['extra'],result
                return
            if args.travel:
                report=page.evaluate('window.reviewTravel()')
                (args.output/'travel.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
                gaps=[r for r in report['samples'] if r['missing'] or r['extra']]
                print('Travel frames',len(report['samples']),'gaps or duplicates',len(gaps),gaps[:1],flush=True)
                assert not errors,errors[:3]
                assert not gaps,gaps[:1]
                return
            records=[]
            if args.plot:
                page.evaluate('plots=>window.addPlotViews(plots)',args.plot)
            views=[f'plot{i}' for i in range(len(args.plot))] if args.plot else args.views
            for view in views:
                for minutes,offset in [(840,0),(1320,args.far),(1320,0)]:
                    result=page.evaluate('args=>window.reviewWalk(args)',[view,minutes,offset,args.motion])
                    data=base64.b64decode(result.pop('data').split(',')[1])
                    assert len(data)>5000 and result['calls']>0
                    (args.output/f'{view}-{minutes}-{offset}.png').write_bytes(data)
                    records.append(result)
                    print({k:v for k,v in result.items() if k!='largest'},flush=True)
            (args.output/'renders.json').write_text(json.dumps(records,indent=2),encoding='utf-8')
            assert not errors,errors[:3]
        finally:
            browser.close()

if __name__=='__main__':
    main()
