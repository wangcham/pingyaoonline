// Compare the shared original-city scene with the new planting group hidden and visible.
import {start} from '../server/main.mjs';
import {createEnvironment} from '../server/environment.mjs';
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const courtViews=Object.fromEntries(Object.entries({
  northCourt:[-1116,-2172],gateCourt:[156,-1116],northEastCourt:[2340,-828],
  eastCourt:[1764,492],southEastCourt:[1620,1956]
}).map(([key,[x,z]])=>[key,{eye:[x+2,15,z+13],target:[x,1,z],probe:[x,.03,z+1]}]));
courtViews.eastGrove={eye:[1766,4,526],target:[1764,1,516],probe:[1764,1,516]};
courtViews.northTrack={eye:[2100,97,-259],target:[2101,0,-307],probe:[2136,.06,-307]};
courtViews.northWalk={eye:[-989,7,-1604],target:[-994,0,-1615],probe:[-993.9857,.145,-1614.727],walk:[-986.253,.145,-1615.863]};
courtViews.northCrossing={eye:[-853,7,-1628],target:[-854,0,-1639],probe:[-853.6844,.145,-1638.8076],walk:[-858.022,.145,-1644.488]};
courtViews.northTree={eye:[-851,3,-1643],target:[-855.195,2.9,-1649.146],probe:[-855.195,.75,-1649.146]};
courtViews.northFront={eye:[-1073.82,2.3,-2100.3],target:[-1074.498,1.7,-2104.724],glass:[-1074,1.95,-2104.8]};
// Compare the edges of existing survey fields from both scene loaders.
// Keep these wide shots separate from the normal close-up regression.
const banksOnly=process.argv.includes('--banks');
const parkOnly=process.argv.includes('--park');
const facadeOnly=process.argv.includes('--facades');
const southOnly=process.argv.includes('--south');
const streetsOnly=process.argv.includes('--south-streets');
const yardsOnly=process.argv.includes('--south-yards');
const schoolsOnly=process.argv.includes('--schools');
const fieldsOnly=process.argv.includes('--fields')||banksOnly||parkOnly||facadeOnly||southOnly||streetsOnly||yardsOnly;
if(yardsOnly)Object.assign(courtViews,{
  seamPlaza:{district:'南城东南接缝',eye:[974,15,721],target:[972,1,708],probe:[972,.03,709]},
  seamSquare:{district:'南城东南接缝',eye:[350,15,1057],target:[348,1,1044],probe:[348,.03,1045]},
  seamGreen:{district:'南城东南接缝',eye:[782,4,766],target:[780,1,756],probe:[780,1,756],checkClumps:true},
  seamGarden:{district:'南城东南接缝',eye:[350,4,1030],target:[348,1,1020],probe:[348,1,1020],checkClumps:true}
});
else if(streetsOnly)Object.assign(courtViews,{
  seamEast:{district:'南城东南接缝',eye:[1000,2.7,767],target:[996.909,2.4,760.946],probe:[996.909,.75,760.946]},
  seamWest:{district:'南城东南接缝',eye:[344,2.7,1298],target:[339.959,2.4,1291.878],probe:[339.959,.75,1291.878]},
  southWalk:{district:'南城东南接缝',eye:[516,5,1058],target:[513.04,.145,1048.848],probe:[513.04,.145,1048.848],walk:[505.008,.145,1049.894]},
  southVerge:{district:'南城东南接缝',eye:[853,3,339],target:[849.518,2.2,332.936],probe:[849.518,.75,332.936]}
});
else if(southOnly)Object.assign(courtViews,{
  southLane:{district:'南城东南接缝',eye:[531,6,1059],target:[529.47,.17,1048.78],probe:[529.47,.17,1048.78],alley:'near'},
  southRow:{district:'南城东南接缝',eye:[790,23,1433],target:[784.91,.17,1401.58],probe:[784.91,.17,1401.58],alley:'near'}
});
else if(facadeOnly)Object.assign(courtViews,{
  eastHomes:{district:'南城东南接缝',eye:[914,5,514],target:[911.783,4.816,499.408],glass:[912.25,4.5,499.337],probe:[910.92,.085,501.95]}
});
else if(parkOnly)Object.assign(courtViews,{
  parkWalk:{district:'北门外',eye:[306,5,-1133],target:[299.548,.145,-1142.938],probe:[299.548,.145,-1142.938],walk:[301.476,.145,-1140.640]},
  parkTree:{district:'北门外',eye:[327,2.2,-1142],target:[331.15,1.7,-1148.788],probe:[331.15,.58,-1148.788]},
  parkPond:{district:'北门外',eye:[305,28,-1150],target:[296,0,-1224],probe:[307,.025,-1193]},
  parkSouth:{district:'北门外',eye:[456,43,-827],target:[409,0,-905]}
});
else if(banksOnly)Object.assign(courtViews,{
  bridgeBank:{district:'东关街坊',eye:[1116,9,-169],target:[1105,1,-183],grass:[1105,-183]},
  bridgeTree:{district:'东关街坊',eye:[1110,2.2,-176],target:[1116,1.7,-180],probe:[1116,.75,-180],checkClumps:true},
  farmBank:{district:'东关街坊',eye:[1757,9,693],target:[1746,1,679]},
  riverBend:{district:'东关街坊',eye:[2029,42,846],target:[2062,0,788],probe:[2062,.0555,788.62]},
  riverEast:{district:'东关街坊',eye:[2288,25,799],target:[2290,0,825],probe:[2290,.0555,825.37]},
  riverFar:{district:'东关街坊',eye:[2050,155,1002],target:[2062,0,788],probe:[2062,.0555,788.62]}
});
else if(fieldsOnly)Object.assign(courtViews,{
  westField:{district:'平遥站西侧',eye:[-2202,32,-748],target:[-2155,1,-790],grass:[-2198,-762]},
  westRail:{district:'平遥站西侧',eye:[-1807,27,-971],target:[-1756,1,-944],grass:[-1756,-944]},
  gateField:{district:'北门外',eye:[789,21,-793],target:[840,1,-808]},
  gateTree:{district:'北门外',eye:[798,2.2,-800],target:[804,1.7,-804],probe:[804,.75,-804]},
  northField:{district:'平遥中学北侧',eye:[1512,19,-1182],target:[1560,1,-1198]},
  eastField:{district:'东关街坊',eye:[1330,20,448],target:[1373,1,431]},
  southField:{district:'南城东片',eye:[1961,23,1784],target:[1988,1,1828]}
});
const app=await start({port:0,environment:createEnvironment(async()=>{throw Error('offline')})});
let browser,timeout;
try{
  browser=await chromium.launch({executablePath:process.env.STREET_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage();
  await page.route('**/comparison.html',r=>r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./vendor/three.module.min.js","street-avatar-loader":"./vendor/loaders/GLTFLoader.js"}}</script>'}));
  page.on('pageerror',e=>console.error(e.message));
  page.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,300));});
  page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url());});
  await page.goto(app.url+'/comparison.html');
  // page.evaluate has no default deadline if the software renderer hangs.
  await Promise.race([
    process.argv.includes('--mobile')?checkMobile(page):checkOriginal(page),
    new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Map capture exceeded 180 s')),180000);})
  ]);
}finally{clearTimeout(timeout);await browser?.close();await app.close();}

async function checkOriginal(page){
  const views=await page.evaluate(async courtViews=>{
    const T=await import('three'),{originalCity}=await import('./original-city.js');
    const {schoolToWorld}=await import('./pingyao-school-data.js');
    const {secondSchoolGateStop}=await import('./second-school.js');
    const {schoolSiteStops}=await import('./school-sites-data.js');
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(800,450);
    renderer.toneMapping=T.ACESFilmicToneMapping;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,800/450,.2,170);
    const city=await originalCity({renderer,camera,touch:true,onProgress:()=>{}});
    scene.add(city.root);scene.background=city.horizon;
    const plants=scene.getObjectByName('惠济河岸、公园与村边补植');
    if(!plants)throw Error('plant group unavailable');
    const gate=v=>{const [x,z]=schoolToWorld(212,v);return [x,3,z];};
    const views={
      northRows:{eye:[311,9,-2240],target:[280,1.8,-2236]},
      northLane:{eye:[-1095,5,-2116],target:[-1089,2,-2135]},
      ...courtViews,
      pingyao:{eye:gate(545),target:gate(520)},
      second:secondSchoolGateStop,
      gutao:schoolSiteStops.find(s=>s.id==='school-gutao-gate')
    };
    const centres=[];
    for(const m of plants.children){
      for(let i=0;i<m.count;i++){
        const v=new T.Vector3().setFromMatrixPosition(new T.Matrix4().fromArray(m.instanceMatrix.array,i*16));
        if(v.y>3||v.y===1||Math.abs(v.y-.98)<.01)centres.push(v);
      }
    }
    for(const [key,match] of Object.entries({
      east:p=>p.y>3&&p.x<1200&&p.x>780,
      river:p=>p.y>3&&p.x>1200,
      park:p=>p.x>200&&p.x<670&&p.z> -1580&&p.z< -615&&Math.abs(p.y-.98)<.01,
      village:p=>p.z< -1750&&p.y===1
    })){
      const list=centres.filter(match);
      if(!list.length)throw Error(key+' missing');
      const {x,z}=list[Math.floor(list.length/2)];
      views[key]={eye:[x+11,9,z+14],target:[x,1,z]};
    }
    const villages=city.root.children.filter(g=>['全城街坊 · 北城村居','全城街坊 · 北门外'].includes(g.name));
    const northeast=city.root.getObjectByName('全城街坊 · 平遥中学北侧');
    if(villages.length!==2||!northeast)throw Error('regional scene unavailable');
    let clock=1000;
    window.capture=key=>{
      const {eye,target}=views[key];
      camera.far=key==='riverFar'?450:170;
      camera.updateProjectionMatrix();
      for(const p of [eye,target])p[1]+=city.ground(p[0],p[2]);
      camera.position.set(...eye);camera.lookAt(...target);camera.updateMatrixWorld(true);
      // Wait for the detailed village, not its untextured loading proxy.
      const district=views[key].district;
      const districts=district?[city.root.getObjectByName('全城街坊 · '+district)]:key==='northTrack'?[northeast]:villages;
      const pending=()=>districts.some(g=>!g.getObjectByName('远景树冠'));
      for(let i=0;i<1200&&(i<26||pending());i++)city.update(camera.position,clock+=17,camera.far,camera);
      if(pending())throw Error('regional detail did not finish '+districts.filter(g=>!g.getObjectByName('远景树冠')).map(g=>g.name+' '+g.children.map(c=>c.name)));
      function draw(visible){
        plants.visible=visible;
        renderer.render(scene,camera);
        return renderer.domElement.toDataURL('image/jpeg',.89).split(',')[1];
      }
      const before=draw(false),after=draw(true);
      return {after,changed:before!==after,eye};
    };
    return Object.keys(views);
  },courtViews);
  for(const key of views){
    if(schoolsOnly&&!['pingyao','second','gutao'].includes(key))continue;
    if(fieldsOnly&&!courtViews[key]?.district)continue;
    const {after,changed,eye}=await page.evaluate(key=>window.capture(key),key);
    if(process.env.STREET_SHOTS)await writeFile(process.env.STREET_SHOTS+'/map-'+key+'.jpg',Buffer.from(after,'base64'));
    console.log(key,eye.map(Math.round),changed,after.length);
    assert.ok(after.length>5000);
    if(key==='northField')assert.equal(changed,false,'overlap in the existing Gutao Second orchard');
    if(!Object.hasOwn(courtViews,key))assert.equal(changed,!['pingyao','second','gutao'].includes(key));
  }
}

async function checkMobile(page){
  const gates=await page.evaluate(async()=>{
    const T=await import('three'),{streamCity}=await import('./mobile-tiles.js');
    const {schoolToWorld}=await import('./pingyao-school-data.js');
    const {secondSchoolGateStop}=await import('./second-school.js');
    const {schoolSiteStops}=await import('./school-sites-data.js');
    const {landscapeWalkingHeight}=await import('./moat-terrain.js');
    const {createMeadowUnderlay}=await import('./tile-finishes.js');
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(800,450);renderer.toneMapping=T.ACESFilmicToneMapping;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,800/450,.2,450);
    const sun=new T.DirectionalLight(0xfff1dd,2.2);
    sun.position.set(-100,160,65);
    scene.add(sun,new T.HemisphereLight(0xe4f3ff,0x988c78,1.75));
    scene.background=new T.Color(0xd2eaff);
    // Match the live mobile preview. Ground checks below still require
    // an actual streamed triangle, independently of this fallback.
    scene.add(createMeadowUnderlay());
    const errors=[],city=streamCity(scene,msg=>{if(msg)errors.push(msg);});
    window.shot=async({eye,target,probe,grass,glass,track,walk,checkClumps,alley,school})=>{
      camera.far=school?170:450;camera.updateProjectionMatrix();
      camera.position.set(...eye);camera.lookAt(...target);camera.updateMatrixWorld(true);
      for(let i=0;i<55;i++){
        city.update(camera.position,performance.now(),450,camera);
        await new Promise(resolve=>setTimeout(resolve,20));
      }
      const ponds={near:0,far:0};
      scene.traverseVisible(m=>{
        if(!m.isMesh||!Array.isArray(m.material))return;
        for(const group of m.geometry.groups){
          const mat=m.material[group.materialIndex];
          if(mat.polygonOffset&&mat.polygonOffsetUnits===-2){
            ponds[m.parent.name.startsWith('远景')?'far':'near']+=group.count/3;
          }
        }
      });
      renderer.render(scene,camera);
      if(school){
        const finishes=new Set(),before=renderer.domElement.toDataURL();
        scene.traverseVisible(m=>{
          if(!m.isMesh||!Array.isArray(m.material))return;
          for(const mat of m.material)if(mat.visible&&(mat.userData.surveyAlley||mat.userData.villagePaving))finishes.add(mat);
        });
        for(const mat of finishes)mat.visible=false;
        renderer.render(scene,camera);
        if(before!==renderer.domElement.toDataURL())throw Error('survey alley or paving visible at '+school);
        for(const mat of finishes)mat.visible=true;
        renderer.render(scene,camera);
      }
      if(checkClumps){
        // Compare foreground pixels with only the grass hidden. Presence
        // in a loaded tile alone does not prove the blades clear the ground.
        const gl=renderer.getContext(),clumps=[];
        const sample=()=>{
          const pixels=new Uint8Array(600*200*4);
          gl.readPixels(100,0,600,200,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          return pixels;
        };
        scene.traverseVisible(m=>{if(m.userData.meadowClumps)clumps.push(m);});
        const before=sample();
        for(const mesh of clumps)mesh.visible=false;
        renderer.render(scene,camera);
        const after=sample();
        for(const mesh of clumps)mesh.visible=true;
        renderer.render(scene,camera);
        let changed=0;
        for(let i=1;i<before.length;i+=4)if(Math.abs(before[i]-after[i])>5)changed++;
        if(changed<100)throw Error('grass missing at street level '+target+' '+changed);
      }
      if(alley){
        const ray=new T.Raycaster(new T.Vector3(probe[0],1,probe[2]),new T.Vector3(0,-1,0),0,1);
        const meshes=[];
        scene.traverseVisible(m=>{
          if(m.isMesh&&Array.isArray(m.material)&&m.material.some(mat=>mat.userData.surveyAlley))meshes.push(m);
        });
        const hit=ray.intersectObjects(meshes,false).find(h=>h.object.material[h.face.materialIndex].userData.surveyAlley);
        if(!hit||Math.abs(hit.point.y-probe[1])>.001)throw Error('alley height or finish missing '+alley);
        const {uv,point,object,face}=hit,mat=object.material[face.materialIndex];
        if(object.parent.name.startsWith('远景')!==(alley==='far'))throw Error('alley range mismatch '+alley);
        if(!mat.map||mat.bumpMap!==mat.map||Math.hypot(uv.x-point.x/5,uv.y-point.z/5)>.0001)
          throw Error('alley asphalt missing '+alley);
      }
      if(track){
        const ray=new T.Raycaster(new T.Vector3(probe[0],1,probe[2]),new T.Vector3(0,-1,0),0,1);
        const meshes=[];
        scene.traverseVisible(m=>{
          if(m.isMesh&&Array.isArray(m.material)&&m.material.some(mat=>mat.userData.villageTrack))meshes.push(m);
        });
        const hits=ray.intersectObjects(meshes,false).filter(h=>h.object.material[h.face.materialIndex].userData.villageTrack);
        if(!hits.length||Math.abs(hits[0].point.y-.06)>.001)throw Error('track height mismatch '+track);
        if(hits[0].object.parent.name.startsWith('远景')!==(track==='far'))throw Error('track range mismatch '+track);
        const {uv,point}=hits[0];
        if(Math.hypot(uv.x-point.x/5,uv.y-point.z/5)>.0001)throw Error('track UV mismatch');
        // Sample the full interior. A single red lane probe misses triangles
        // that show through the 15 mm gap between the lane and the infield.
        const gl=renderer.getContext(),rgba=new Uint8Array(4);
        for(let x=-28;x<=28;x+=4)for(let z=-48;z<=48;z+=4){
          if((x/29)**2+(z/49)**2>1)continue;
          const p=new T.Vector3(2100.75+x,.075,-307.12+z).project(camera);
          if(Math.abs(p.x)>.98||Math.abs(p.y)>.98)continue;
          gl.readPixels(Math.floor((p.x+1)*400),Math.floor((p.y+1)*225),1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
          if(rgba[1]<=rgba[0])throw Error('track bleeding into '+track+' infield at '+[x,z]+' '+rgba);
        }
      }
      if(glass||walk){
        // Check the original 2.4 m paving repeat at the doorstep and roadside.
        const [x,y,z]=probe??[-1074.2,.085,-2104.07];
        const ray=new T.Raycaster(new T.Vector3(x,.5,z),new T.Vector3(0,-1,0),0,1);
        const floors=[];
        scene.traverseVisible(m=>{
          if(m.isMesh&&Array.isArray(m.material)&&m.material.some(mat=>mat.userData.villagePaving))floors.push(m);
        });
        const hits=ray.intersectObjects(floors,false).filter(h=>h.object.material[h.face.materialIndex].userData.villagePaving);
        if(!hits.length||Math.abs(hits[0].point.y-y)>.001)throw Error('missing village paving '+[x,y,z]);
        const {uv,point}=hits[0];
        if(Math.hypot(uv.x-point.x/2.4,uv.y-point.z/2.4)>.0001)throw Error('paving UV mismatch');
        if(walk){
          ray.ray.origin.set(walk[0],.5,walk[2]);
          const hit=ray.intersectObjects(floors,false).find(h=>h.object.material[h.face.materialIndex].userData.villagePaving);
          if(!hit||Math.abs(hit.point.y-walk[1])>.001)throw Error('missing connecting sidewalk '+walk);
          const p=new T.Vector3(...walk).project(camera),gl=renderer.getContext(),pixel=new Uint8Array(4);
          gl.readPixels(Math.floor((p.x+1)*400),Math.floor((p.y+1)*225),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
          if(pixel[0]<=115||Math.abs(pixel[1]-pixel[0])>=25)throw Error('hidden connecting sidewalk '+walk+' '+pixel);
        }
        if(walk&&x< -980){
          // A single 234 m road spans near and distant tiles. Both halves
          // should sample the same road material right beside the player.
          const gl=renderer.getContext(),rgba=new Uint8Array(4);
          for(const x of [-992.94,-990,-988]){
            const p=new T.Vector3(x,.108,-1615.45).project(camera);
            gl.readPixels(Math.floor((p.x+1)*400),Math.floor((p.y+1)*225),1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
            if(rgba[0]<122||Math.abs(rgba[0]-rgba[1])>15)throw Error('road seam at '+x+' '+rgba);
          }
        }
      }
      if(glass){
        const p=new T.Vector3(...glass).project(camera),gl=renderer.getContext();
        function sample(){
          const rgba=new Uint8Array(4);
          gl.readPixels(Math.floor((p.x+1)*400),Math.floor((p.y+1)*225),1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
          return rgba[0];
        }
        const day=sample();
        city.setNight(true);renderer.render(scene,camera);
        const lit=sample();
        city.setNight(false);renderer.render(scene,camera);
        if(lit<day+10||sample()!==day)throw Error('village room light mismatch '+[day,lit,sample()]);
      }
      if(grass){
        const ray=new T.Raycaster(new T.Vector3(grass[0],.5,grass[1]),new T.Vector3(0,-1,0),0,1);
        const surfaces=[];
        scene.traverseVisible(m=>{
          if(m.isMesh&&Array.isArray(m.material)&&m.material.some(mat=>mat.userData.tileMeadow))surfaces.push(m);
        });
        const hits=ray.intersectObjects(surfaces,false).filter(h=>h.object.material[h.face.materialIndex].userData.tileMeadow);
        if(hits.length!==1||Math.abs(hits[0].point.y+.13)>.001)throw Error('village ground missing or duplicated at '+grass);
        const {uv,point}=hits[0];
        if(Math.hypot(uv.x-point.x/320,uv.y-point.z/320)>.00001)throw Error('village ground UV mismatch');
      }
      // Geometry can be loaded yet obscured by the later green survey layer.
      // Sample the actual framebuffer at a known point inside the first pond.
      const pixel=new Uint8Array(4);
      if(probe){
        const p=new T.Vector3(...probe).project(camera),gl=renderer.getContext();
        gl.readPixels(Math.floor((p.x+1)*400),Math.floor((p.y+1)*225),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      }
      return {photo:renderer.domElement.toDataURL('image/jpeg',.88).split(',')[1],ponds,errors,pixel:[...pixel]};
    };
    const gate=v=>{const [x,z]=schoolToWorld(212,v);return [x,3,z];};
    const lift=([x,y,z])=>[x,y+landscapeWalkingHeight(x,z),z];
    return Object.fromEntries(Object.entries({
      pingyao:{eye:gate(545),target:gate(520)},second:secondSchoolGateStop,
      gutao:schoolSiteStops.find(s=>s.id==='school-gutao-gate')
    }).map(([school,{eye,target}])=>[school,{eye:lift(eye),target:lift(target),school}]));
  });
  const views={
    ...gates,
    pond:{eye:[305,28,-1150],target:[296,0,-1224],probe:[307,.025,-1193]},
    pondFar:{eye:[450,133,-1082],target:[282,0,-1280],probe:[307,.025,-1193]},
    east:{eye:[1116,9,-169],target:[1105,1,-183],grass:[1105,-183]},
    village:{eye:[342,9,-2243],target:[331,1,-2257]},
    northRows:{eye:[311,9,-2240],target:[280,1.8,-2236]},
    northLane:{eye:[-1095,5,-2116],target:[-1089,2,-2135],probe:[-1097,.17,-2126.5],grass:[-1092,-2125],alley:'near'},
    ...courtViews,
    ...(southOnly?{southLaneFar:{...courtViews.southLane,eye:[571,151,1276],alley:'far'}}:{}),
    northTrack:{...courtViews.northTrack,track:'near'},
    northTrackFar:{eye:[2110,138,-66],target:[2101,0,-307],probe:[2136,.06,-307],track:'far'},
    eastGrove:{...courtViews.eastGrove,grass:[1765,519]}
  };
  for(const [key,view] of Object.entries(views)){
    if(schoolsOnly&&!view.school)continue;
    if(fieldsOnly&&!view.district)continue;
    const {photo,ponds,errors,pixel}=await page.evaluate(v=>window.shot(v),view);
    console.log(key,ponds,photo.length,pixel);
    if(process.env.STREET_SHOTS)await writeFile(process.env.STREET_SHOTS+'/mobile-'+key+'.jpg',Buffer.from(photo,'base64'));
    assert.deepEqual(errors,[]);assert.ok(photo.length>5000);
    if(banksOnly&&key.startsWith('river')&&view.probe)assert.ok(pixel[2]>pixel[0]+15&&Math.abs(pixel[1]-pixel[2])<24,'river hidden at '+key);
    if(key.startsWith('pond'))assert.ok(pixel[2]>pixel[0]+15&&Math.abs(pixel[1]-pixel[2])<24,'pond centre hidden');
    if(key==='northLane'||southOnly)assert.ok(pixel[0]>90&&Math.abs(pixel[1]-pixel[0])<25,'missing lane '+key);
    if(view.walk||view.glass&&view.probe)assert.ok(pixel[0]>115&&Math.abs(pixel[1]-pixel[0])<25,'missing pavement');
    if(key.endsWith('Court')||key==='seamPlaza'||key==='seamSquare')
      assert.ok(pixel[0]>90&&Math.abs(pixel[1]-pixel[0])<25,'missing village court '+key);
    if(key==='eastGrove'||key.endsWith('Tree')||['seamEast','seamWest','seamGreen','seamGarden'].includes(key))
      assert.ok(pixel[0]>pixel[1]&&pixel[1]>pixel[2]&&pixel[0]<150,'missing tree trunk '+key);
    if(key==='southVerge')assert.ok(pixel[0]>145&&Math.abs(pixel[0]-pixel[1])<15,'avenue paving covered');
    if(view.track)assert.ok(pixel[0]>pixel[1]+15&&pixel[1]>pixel[2],'missing red track '+view.track);
    if(key==='pond')assert.ok(ponds.near>0);
    if(key==='pondFar')assert.ok(ponds.far>0);
  }
}
