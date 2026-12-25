"""Measure /browse from navigation through its first live frames in an isolated browser.

Use the real module entry point, clock, camera and animation loop. Serve only
local dist files. Substitute a recorder for the loading slideshow and a clear
winter snapshot for live weather. Timings are wall times, not GPU timers.
Use --frames 240 --move-at 144 to separate the stationary and moving camera
after the adaptive view distance has had time to settle.
"""
import argparse
import json
import mimetypes
import os
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright

DIST = Path(__file__).resolve().parents[1] / 'dist'
ORIGIN = 'http://localhost:41998'
TRAVEL = """
window.browseProfile={stages:[],frames:[]};
window.pingyaoTravel={
  stage(name,progress){browseProfile.stages.push({name,progress,at:performance.now()});},
  ready(){browseProfile.ready=performance.now();},
  hide(){}
};
"""

PROBE = """
const stats=window.browseProfile,gl=renderer.getContext();
const ext=gl.getExtension('WEBGL_debug_renderer_info');
stats.gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
stats.parallel=!!gl.getExtension('KHR_parallel_shader_compile');
stats.modules=performance.now();
let calls={};
let steps,stepStart;
function stepDone(name){
  const now=performance.now();
  steps[name]=now-stepStart;
  stepStart=now;
}
// Instrument only when requested. Wrapping WebGL adds overhead.
// A method's duration includes time spent waiting for earlier GL commands.
if(window.traceGL){
  const direct=renderer.renderBufferDirect.bind(renderer);
  stats.slowDraws=[];
  stats.checks=[];
  const linked=new WeakMap();
  renderer.renderBufferDirect=(...args)=>{
    const start=performance.now(),result=direct(...args),ms=performance.now()-start;
    if(ms>=10&&stats.slowDraws.length<80){
      const [, ,geometry,material,mesh]=args;
      let root=mesh;
      while(root.parent&&root.parent!==scene)root=root.parent;
      stats.slowDraws.push({frame:stats.frames.length,ms,owner:root.name,
        name:mesh.name,geometry:geometry.type,material:material.type,
        map:material.map?.image?.width,instances:mesh.count??1});
    }
    return result;
  };
  for(const key of ['compileShader','linkProgram','getProgramParameter','getProgramInfoLog',
      'getShaderInfoLog','getActiveUniform','getActiveAttrib','useProgram','bufferData',
      'bufferSubData','texStorage2D','texImage2D','texSubImage2D','generateMipmap',
      'drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const invoke=gl[key].bind(gl);
    gl[key]=(...args)=>{
      const begin=performance.now(),result=invoke(...args),ms=performance.now()-begin;
      const row=calls[key]??={n:0,ms:0,max:0};
      row.n++;row.ms+=ms;row.max=Math.max(row.max,ms);
      if(key==='linkProgram')linked.set(args[0],begin);
      if(key==='getProgramInfoLog'){
        const program=renderer.info.programs.find(p=>p.program===args[0]);
        stats.checks.push({name:program?.name,key:program?.cacheKey,ms,at:begin,
          linked:linked.get(args[0]),frame:stats.frames.length});
      }
      if(key==='bufferData')row.bytes=(row.bytes??0)+(args[1]?.byteLength??args[1]??0);
      return result;
    };
  }
}
function milestone(label){
  stats.stages.push({name:label,at:performance.now(),programs:renderer.info.programs.length,calls});
  calls={};
}
"""

LOOP = """
if(window.resolveShaders){
  milestone('beforeResolve');
  for(const program of renderer.info.programs){
    program.getUniforms();
    program.getAttributes();
  }
}
milestone('animation');
function drawInventory(){
  const lists=renderer.renderLists.get(scene,0),groups=new Map(),largest=[];
  for(const list of [lists.opaque,lists.transmissive,lists.transparent]){
    for(const {object,geometry,group} of list){
      if(!object.isMesh)continue;
      let owner=object;
      while(owner.parent&&owner.parent!==scene)owner=owner.parent;
      const name=owner.name||object.name||geometry.type;
      const entry=groups.get(name)??{name,triangles:0,calls:0};
      const count=(group?.count??geometry.index?.count??geometry.attributes.position.count)/3;
      const triangles=count*(object.isInstancedMesh?object.count:1);
      entry.triangles+=triangles;
      entry.calls++;
      groups.set(name,entry);
      if(triangles>30000)largest.push({owner:name,mesh:object.name,triangles,
        count:object.count,radius:object.boundingSphere?.radius,type:geometry.type});
    }
  }
  const top=rows=>rows.sort((a,b)=>b.triangles-a.triangles).slice(0,20);
  return {groups:top([...groups.values()]),meshes:top(largest)};
}
let previous;
if(window.traceSteps){
  const update=scene.updateMatrixWorld.bind(scene);
  scene.updateMatrixWorld=force=>{
    const start=performance.now();
    update(force);
    if(steps)steps.world=(steps.world??0)+performance.now()-start;
  };
}
function strafe(type){
  document.body.dispatchEvent(new KeyboardEvent(type,{code:'KeyD',key:'d',bubbles:true,cancelable:true}));
}
renderer.setAnimationLoop(now=>{
  if(stats.frames.length===window.moveAt)strafe('keydown');
  const start=performance.now();
  if(window.traceSteps){steps={};stepStart=start;}
  render(now);
  const end=performance.now(),info=renderer.info;
  stats.frames.push({at:start,interval:previous===undefined?null:start-previous,
    elapsed:end-start,update:stats.drawAt-start,submit:end-stats.drawAt,
    calls:info.render.calls,triangles:info.render.triangles,programs:info.programs.length,
    ready:regionalCity.status.ready,night:nightActive,range:camera.far,entered,
    position:camera.position.toArray(),steps,
    geometries:info.memory.geometries,textures:info.memory.textures,gl:calls});
  previous=start;calls={};
  if(stats.frames.length===1)stats.first=drawInventory();
  if(stats.frames.length===window.moveAt)stats.stationary=drawInventory();
  if(stats.frames.length===window.profileFrames){
    renderer.setAnimationLoop(null);
    if(window.moveAt)strafe('keyup');
    gl.finish();
    stats.end=performance.now();
    stats.last=drawInventory();
    stats.lost=gl.isContextLost();
    stats.error=gl.getError();
    stats.done=true;
  }
});
"""


def instrument(source,trace_steps=False):
    if trace_steps:
        for marker, name in [
            ('  landmarkUI.update(now);','camera'),
            ('  if(regionalCity.update(camera,now,','lightingAndSchools'),
            ('  updateRegionalStatus();','district'),
            ('  walkingGates.update(camera.position,','streets'),
            ('  arterials.update(now/1000);','gatesAndView'),
            ('  const junctionSignals=updateJunction(', 'signals'),
            ('  pedestrians.update(Math.max(', 'junction'),
            ('  updateBikeTraffic(Math.max(', 'pedestrians'),
            ('  updateDepot(camera.position,entered);', 'bikes'),
            ('  const streamingLand=updateLand(', 'shopsAndSweeper'),
            ('  const projection=updateShow(', 'land'),
            ('  if(seasons.update(now,nightActive))','actors'),
            ('  renderer.render(scene,camera);','climateAndLights'),
        ]:
            assert source.count(marker)==1,marker
            source=source.replace(marker,f"  stepDone('{name}');\n"+marker)
    for marker, replacement in [
        ('const scene = new T.Scene();', PROBE+'\nconst scene = new T.Scene();'),
        ('warmStreetPrograms(renderer,scene,camera);',
         "milestone('beforeWarmup');warmStreetPrograms(renderer,scene,camera);milestone('warmup');"),
        ('if(renderer.compileAsync){', "milestone('assets');if(renderer.compileAsync){"),
        ('while(!updateLand.prepare(camera.position,nightActive,residentialRange)){', """
        stats.parcels=[];
        function prepareProfileLand(){
          const now=performance.now();
          const done=updateLand.prepare(camera.position,nightActive,residentialRange);
          stats.parcels.push({at:now,ms:performance.now()-now});
          return done;
        }
        while(!prepareProfileLand()){"""),
        ('  renderer.render(scene,camera);', '  stats.drawAt=performance.now();renderer.render(scene,camera);'),
        ('renderer.setAnimationLoop(render);', LOOP),
    ]:
        assert source.count(marker) == 1, marker
        source = source.replace(marker, replacement)
    return source


def instrument_pavement(source):
    """Collect per-rebuild work counts without timing each triangle or instanced box."""
    for marker,replacement in [
        ('  function collect(x,z,base,extent=8){', """
  let work,owner;
  function collect(x,z,base,extent=8){
    const start=performance.now();
    work={frame:window.browseProfile.frames.length,x,z,extent,meshes:0,instances:0,
          accepted:0,triangles:0,skipped:0,large:[]};
"""),
        ('    visitGeometry(scene,cacheGeometry);', """
    visitGeometry(scene,cacheGeometry);
    work.ms=performance.now()-start;
    (window.browseProfile.pavement??=[]).push(work);
    work=null;
"""),
        ('      if(!eligible)return;', """
      if(!eligible)return;
      if(work){owner=mesh;work.meshes++;}
"""),
        ('      const lo=localArea.min,hi=localArea.max,m=mesh.instanceMatrix.array;', """
      if(work)work.instances+=mesh.count;
      const lo=localArea.min,hi=localArea.max,m=mesh.instanceMatrix.array;
"""),
        ('        i+=batchSize-3;', """
        if(work)work.skipped+=Math.min(count-i,batchSize)/3;
        i+=batchSize-3;
"""),
        ('    const count=index?index.count:position.count;', """
    const count=index?index.count:position.count;
    if(work){
      work.triangles+=count/3;
      work.accepted++;
      if(count>=9000){
        let top=owner;
        while(top.parent&&top.parent!==scene)top=top.parent;
        work.large.push([top.name,owner.name,count/3]);
      }
    }
"""),
    ]:
        assert source.count(marker)==1,marker
        source=source.replace(marker,replacement)
    return source


def serve(route,trace_steps=False,trace_pavement=False):
    url = route.request.url
    if not url.startswith(ORIGIN+'/'):
        return route.abort()
    path = unquote(urlsplit(url).path).lstrip('/')
    if path == 'api/environment':
        return route.fulfill(json={'mode':'clear','time':1798207200000,'season':'winter','source':'fallback'})
    if path == 'travel.js':
        return route.fulfill(body=TRAVEL,content_type='text/javascript')
    if path == 'browse':
        path = 'index.html'
    file = (DIST/path).resolve()
    if not file.is_relative_to(DIST) or not file.is_file():
        return route.fulfill(status=404)
    kind = 'text/javascript' if path.endswith('.js') else mimetypes.guess_type(path)[0]
    data = file.read_bytes()
    if path == 'city.js':
        data = instrument(data.decode('utf-8'),trace_steps).encode('utf-8')
    if path == 'street-character.js' and trace_pavement:
        data = instrument_pavement(data.decode('utf-8')).encode('utf-8')
    return route.fulfill(body=data,content_type=kind or 'application/octet-stream')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path)
    parser.add_argument('--frames',type=int,default=32)
    parser.add_argument('--day',action='store_true')
    parser.add_argument('--trace-gl',action='store_true')
    parser.add_argument('--trace-steps',action='store_true',help='Time scene update phases and world matrices')
    parser.add_argument('--trace-pavement',action='store_true',help='Count sampled meshes and triangles on pavement rebuilds')
    parser.add_argument('--move-at',type=int,help='Hold D after this many stationary frames')
    parser.add_argument('--resolve-shaders',action='store_true',help='Probe program reflection before submitting any draws')
    args=parser.parse_args()
    if args.frames<2:
        parser.error('at least two frames required')
    if args.move_at is not None and not 1<=args.move_at<args.frames:
        parser.error('--move-at must leave at least one stationary and one moving frame')
    args.output.mkdir(parents=True,exist_ok=True)
    chrome=Path('C:/Program Files/Google/Chrome/Application/chrome.exe')
    engine=os.environ.get('CHROME_PATH') or (str(chrome) if chrome.is_file() else None)
    errors=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,executable_path=engine,args=['--enable-unsafe-swiftshader'])
        try:
            page=browser.new_page(viewport={'width':768,'height':432},device_scale_factor=1)
            page.on('pageerror',lambda err: errors.append(str(err)[:500]))
            page.on('console',lambda msg: errors.append(msg.text[:500]) if msg.type=='error' else None)
            page.route('**/*',lambda route: serve(route,args.trace_steps,args.trace_pavement))
            page.add_init_script(f"""
                window.profileFrames={args.frames};
                window.traceGL={json.dumps(args.trace_gl)};
                window.traceSteps={json.dumps(args.trace_steps)};
                window.moveAt={json.dumps(args.move_at)};
                window.resolveShaders={json.dumps(args.resolve_shaders)};
                Date.now=()=>Date.UTC(2026,11,25,{6 if args.day else 14})+Math.floor(performance.now());
            """)
            page.goto(ORIGIN+'/browse',wait_until='domcontentloaded',timeout=180000)
            page.wait_for_function("window.browseProfile?.done||document.querySelector('#error')?.textContent",timeout=220000)
            report=page.evaluate('window.browseProfile')
            (args.output/'profile.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
            assert not errors,errors[:3]
            assert report['ready'] and not report['lost'] and not report['error']
            assert all(f['entered'] and f['night']!=args.day and f['calls']>0 for f in report['frames'])
            if args.move_at:
                a=report['frames'][args.move_at-1]['position']
                b=report['frames'][-1]['position']
                assert a[0]!=b[0] or a[2]!=b[2], 'camera did not move'
            page.screenshot(path=args.output/'browse.png')
            print('ready, end, first frame, next frame (ms)',*[round(x) for x in (
                report['ready'],report['end'],report['frames'][0]['elapsed'],report['frames'][1]['interval'])])
        finally:
            browser.close()


if __name__=='__main__':
    main()
