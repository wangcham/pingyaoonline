import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sceneClock} from '../dist/sky.js';
import {beijingCalendar,springDay} from '../dist/beijing-calendar.js';
import {festivalFireworks} from '../dist/festival-fireworks.js';
import {distantTile} from '../scripts/distant-tiles.mjs';
import {streamCity} from '../dist/mobile-tiles.js';
import {createSurveyWindowBatch} from '../dist/building-lighting.js';
import {applyFinishes,createMeadowUnderlay,sharedFinish} from '../dist/tile-finishes.js';
import {createCitySeasons} from '../dist/seasons.js';
import {createCityWeather} from '../dist/weather.js';
import {addFringeDetail} from '../dist/fringe-detail.js';
import {buildLandTile,createOpenLand} from '../dist/open-land.js';
import {landmarkRecords} from '../dist/landmarks/data.js';

test('Beijing new year changes at midnight and does not repeat in a leap month',()=>{
  const festival=date=>beijingCalendar(Date.parse(date+'+08:00')).festival;
  assert.equal(festival('2027-02-04T23:59:59'),'');
  assert.equal(festival('2027-02-05T00:00:00'),'除夕');
  assert.equal(festival('2027-02-06T00:00:00'),'春节');
  assert.equal(festival('2027-02-12T23:59:59'),'春节');
  assert.equal(festival('2027-02-13T00:00:00'),'');
  assert.ok(springDay(festival('2027-02-20T12:00:00')));
  assert.ok(!springDay(festival('2027-02-21T00:00:00')));
  assert.equal(festival('2009-06-27T12:00:00'),'');
  assert.deepEqual([314,315,1139,1140].map(m=>sceneClock(m).night),[true,false,false,true]);
});

test('Pingyao street lights follow local sunrise and sunset without changing the civil clock',()=>{
  // Compare with the Pingyao almanac, not similarly named towns in Shaanxi or Guangxi.
  // https://sunrise.maplogs.com/zh-CN/pingyao_jinzhong_shanxi_china.331484.html
  for(const [day,rise,set] of [
    ['2026-01-01',466,1044],['2026-07-01',315,1196],
    ['2026-10-01',386,1099],['2026-12-01',446,1036]
  ]){
    const ms=Date.parse(day+'T00:00:00+08:00'),switches=[];
    let prev=sceneClock(0,ms);
    for(let m=1;m<=1440;m++){
      const current=sceneClock(m,ms);
      if(prev.night!==current.night)switches.push(m);
      assert.ok(prev.direction.angleTo(current.direction)<.006);
      assert.ok(Math.abs(prev.nightBlend-current.nightBlend)<.05);
      assert.ok(Math.abs(prev.cloudLight.r-current.cloudLight.r)<.05);
      assert.ok(Math.abs(prev.sunIntensity-current.sunIntensity)<.12);
      assert.ok(Math.abs(current.direction.length()-1)<1e-8);
      prev=current;
    }
    assert.equal(switches.length,2);
    assert.ok(Math.abs(switches[0]-rise)<=4&&Math.abs(switches[1]-set)<=4,day+' '+switches);
    const next=sceneClock(0,ms+86400000);
    assert.ok(next.direction.distanceTo(prev.direction)<1e-8);
    assert.ok(sceneClock(480,ms).direction.x>0&&sceneClock(990,ms).direction.x<0);
  }
  const winter=Date.parse('2026-12-23T16:00:00Z'),summer=Date.parse('2027-06-21T12:00:00+08:00');
  for(const minute of [390,1110]){
    const dark=sceneClock(minute,winter),light=sceneClock(minute,summer);
    assert.equal(dark.clock,light.clock);
    assert.ok(dark.night&&!light.night);
    assert.equal(dark.sunIntensity,0);
    assert.ok(light.sunIntensity>0);
  }
  assert.ok(sceneClock(750,summer).direction.y>sceneClock(750,winter).direction.y);
  const festival=Date.parse('2027-02-06T18:30:00+08:00');
  assert.equal(beijingCalendar(festival).festival,'春节');
  assert.ok(sceneClock(1110,festival).night);
});

test('firework trajectories are shared and bounded, strings crackle locally, daylight hides shells',()=>{
  const eye=new T.Vector3(1,2,3),root=new T.Group(),v=new T.Group();
  const a=festivalFireworks(root,null,[{x:2,y:2,z:4,phase:0}]),b=festivalFireworks(v,null,[]);
  let pops=0;
  a.setNight(true);b.setNight(true);
  for(const t of [0,40,240,1750,3100,12100]){
    a.update(eye,t,()=>pops++);b.update(eye,t);
    const sparks=root.getObjectByName('春节烟花'),geo=sparks.geometry;
    assert.ok(geo.drawRange.count>0&&geo.drawRange.count<=geo.attributes.position.count);
    assert.ok(geo.attributes.position.array.every(Number.isFinite));
    assert.deepEqual(geo.attributes.position.array,v.getObjectByName('春节烟花').geometry.attributes.position.array);
  }
  assert.equal(pops,3);
  assert.equal(root.getObjectByName('爆竹火星').geometry.drawRange.count,12);
  a.setNight(false);a.update(eye,14500);
  assert.equal(root.getObjectByName('春节烟花').visible,false);
  assert.equal(root.getObjectByName('爆竹火星').geometry.drawRange.count,0);
});

test('distant LOD preserves small emitters and remaps foliage after unlit trim is culled',()=>{
  const cube=n=>[0,0,n,0,0,0,n,0,0,0,n,0,0,0];
  const face=n=>[0,0,0,0,n,0,0,0,n,0];
  const d=distantTile({parts:[...cube(10),...cube(25),...cube(3000),...cube(4000)],ground:[...face(15),...face(20),...face(5000)],
    leaves:[3],glow:[1,112,2,765],litFaces:[1,987,2,123],lanternParts:[1],lanterns:[0,0,0],
    panes:[10,20,30,400,600,0,90],plazaLanterns:new Array(16).fill(1)});
  assert.deepEqual(d.glow,[0,112,1,765]);assert.deepEqual(d.leaves,[2]);assert.deepEqual(d.litFaces,[0,987,1,123]);
  assert.deepEqual(d.lanternParts,[0]);assert.deepEqual(d.lanterns,[0,0,0]);
  assert.equal(d.panes[6],90);assert.equal(d.plazaLanterns.length,16);
});

test('one streamed pane batch keeps survey transforms, occupancy and the shared day/night switch',t=>{
  const previous=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
  t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;});
  const glass=createSurveyWindowBatch(),source=new T.Group(),block=new T.Group();
  const data=[0,72,90,108].flatMap((level,i)=>[-50123+i*6000,3200,13579,1480,925,812424-i*1250000,level]);
  const windows=[];
  for(let i=0;i<data.length;i+=7){
    windows.push({x:data[i]/1000,y:data[i+1]/1000,z:data[i+2]/1000,w:data[i+3]/1000,
      h:data[i+4]/1000,angle:data[i+5]/1e6,level:data[i+6]/100});
  }
  glass.setNight(true);glass.add(source,windows);glass.addPacked(block,data);
  assert.equal(source.children.length,4);assert.equal(block.children.length,1);
  const original=new T.Group();
  glass.add(original,windows,true);
  assert.equal(original.children.length,1);
  source.children.forEach((pane,i)=>assert.deepEqual(original.children[0].instanceMatrix.array.subarray(i*16,i*16+16),pane.instanceMatrix.array));
  assert.deepEqual(original.children[0].geometry.attributes.roomLevel.array,block.children[0].geometry.attributes.roomLevel.array);
  assert.equal(original.children[0].material,block.children[0].material);
  const mesh=block.children[0],m=new T.Matrix4(),ref=new T.Matrix4();
  assert.equal(mesh.material.emissiveMap,source.children[0].material.emissiveMap);
  assert.equal(mesh.material.map,source.children[0].material.map);
  source.children.forEach((pane,i)=>{
    pane.getMatrixAt(0,ref);mesh.getMatrixAt(i,m);
    assert.ok(m.equals(ref),'same transform, including rotations in both directions');
    assert.equal(mesh.geometry.attributes.roomLevel.getX(i),Math.fround(pane.material.emissiveIntensity));
  });
  const shader={...T.ShaderLib.standard,uniforms:{}};
  mesh.material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/paneLight=roomLevel/);
  assert.match(shader.fragmentShader,/totalEmissiveRadiance\*=paneLight/);
  assert.equal(mesh.material.emissiveIntensity,1);
  glass.setNight(false);assert.equal(mesh.material.emissiveIntensity,0);
  glass.setNight(true);assert.equal(mesh.material.emissiveIntensity,1);
});

test('small lamps stay on across the 55 m detail and 95 m district boundaries',async t=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),city=streamCity(scene,()=>{});
  const empty={ground:[],parts:[],walls:[]};
  const lamp={...empty,parts:[0,0xbbccdd,350,0,0,0,80,0,0,0,200,-5235000,4400,-3231300],glow:[0,0x643219]};
  t.mock.method(globalThis,'fetch',async url=>({ok:true,json:async()=>url.includes('/far_-10_-10?')?
    {'-30_-30':distantTile(lamp)}:url.includes('/far_')?{}:url.includes('/-30_-30?')?lamp:empty}));
  city.setNight(true);
  camera.position.set(-5235,2,-3231.3);
  city.update(camera.position,0,300,camera);
  await new Promise(r=>setImmediate(r));
  for(const edgeDistance of [0,52,58,90,99,120,78,37]){
    camera.position.x=-5235+56+edgeDistance;
    city.update(camera.position,100+edgeDistance,300,camera);
    const lamps=[];
    scene.traverseVisible(o=>{if(o.geometry?.attributes.nightColor)lamps.push(o);});
    assert.equal(lamps.length,1,'exactly one emitter at '+edgeDistance+' m from block edge');
    assert.equal(lamps[0].parent.name==='远景 -30_-30',edgeDistance>=95);
    const shader={...T.ShaderLib.lambert,uniforms:{}};
    lamps[0].material.onBeforeCompile(shader);
    assert.equal(shader.uniforms.tileNight.value,1);
    assert.deepEqual([...lamps[0].geometry.attributes.nightColor.array],[1,.5,.25]);
  }
});

test('a deferred block is built when the viewer moves within range and retires on departure',async t=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),city=streamCity(scene,()=>{});
  const empty={ground:[],parts:[],walls:[]};
  t.mock.method(globalThis,'fetch',async url=>({ok:true,json:async()=>url.includes('/far_-10_-10?')?
    {'-29_-29':empty,'-30_-30':empty}:url.includes('/far_')?{}:empty}));
  camera.position.set(-5235,1.8,-3231.3);
  city.update(camera.position,0,20,camera);
  await new Promise(r=>setImmediate(r));
  city.update(camera.position,16,20,camera);
  assert.ok(scene.getObjectByName('远景 -30_-30'));
  assert.equal(scene.getObjectByName('远景 -29_-29'),undefined);
  camera.position.x+=50;camera.position.z+=50;
  city.update(camera.position,32,20,camera);
  assert.ok(scene.getObjectByName('远景 -29_-29'));
  camera.position.x-=900;
  city.update(camera.position,48,20,camera);
  assert.equal(scene.getObjectByName('远景 -29_-29'),undefined);
  assert.equal(scene.getObjectByName('远景 -30_-30'),undefined);
});

test('Shuncheng crowns retain their original subdivisions across streaming and leaf fall',async t=>{
  const part=(kind,size)=>[kind,0x789052,size,0,0,0,size,0,0,0,size,0,4550,0];
  const tile={parts:[...part(0,30),...part(1,4500),...part(1,4200)],ground:[],walls:[],leaves:[1,2],fineCrowns:[1]};
  const far=distantTile(tile);
  assert.deepEqual(far.leaves,[0,1]);
  assert.deepEqual(far.fineCrowns,[0]);
  const scene=new T.Scene(),city=streamCity(scene,()=>{});
  const seasons=createCitySeasons(scene,{shadowMap:{},domElement:{height:360}},new T.PerspectiveCamera(),{streamed:true});
  seasons.setSeason('winter');
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>tile}));
  await city.load(0,0);
  const crowns=[];
  scene.traverse(m=>{if(m.userData.seasonFoliage)crowns.push(m);});
  assert.deepEqual(crowns.map(m=>m.geometry.parameters.detail).sort(),[0,1]);
  assert.ok(crowns.every(m=>!m.material.visible));
  seasons.setSeason('summer');
  assert.ok(crowns.every(m=>m.material.visible));
});

test('distant snow follows retained street slabs, yards and the corresponding market stone UVs',()=>{
  const slab=n=>[0,0,n,0,0,0,25,0,0,0,n,0,164,0];
  const face=n=>[0,0,0,0,n,0,0,0,0,n];
  const uv=[500,0,500,800,1100,800];
  const d=distantTile({
    parts:[...slab(20),...slab(3200),...slab(30),...slab(4800)],streetSlabs:[0,3],yardSlabs:[1,2],
    ground:[...face(20),...face(5500),...face(9500)],finishes:{'market-stone':[0,2]},
    uv:{'market-stone':[0,0,10,0,10,10,...uv]}
  });
  assert.deepEqual(d.streetSlabs,[1]);assert.deepEqual(d.yardSlabs,[0]);
  assert.deepEqual(d.finishes,{'market-stone':[1]});assert.deepEqual(d.uv,{'market-stone':uv});
});

test('distant snow masks distinguish ploughed roads, untouched meadows and uncoated details',async t=>{
  const face=n=>[0x606669,0,0,0,n,0,0,0,0,n];
  const far=distantTile({parts:[],ground:[...face(5),...face(3500),...face(2800),...face(2500)],
    finishes:{'road-asphalt':[0,1]},meadowFaces:[2],litFaces:[3,0x645032]});
  assert.deepEqual(far.roadFaces,[0]);
  assert.deepEqual(far.meadowFaces,[1]);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),renderer={shadowMap:{},domElement:{height:360}};
  const city=streamCity(scene,()=>{}),weather=createCityWeather(scene,renderer,camera);
  const seasons=createCitySeasons(scene,renderer,camera,{streamed:true});
  t.mock.method(globalThis,'fetch',async url=>({ok:true,json:async()=>url.includes('/far_')?{'-30_-30':far}:{ground:[],parts:[],walls:[]}}));
  weather.setMode('snow');city.setNight(true);seasons.setSeason('winter');
  camera.position.set(-5235,2,-3231.3);
  city.update(camera.position,100,100,camera);
  await new Promise(resolve=>setTimeout(resolve,0));
  city.update(camera.position,200,100,camera);
  assert.ok(seasons.update(1200,true));
  weather.refresh();
  const tile=scene.getObjectByName('远景 -30_-30'),surface=tile.children.find(o=>o.geometry.attributes.snowCover);
  assert.deepEqual([...surface.geometry.attributes.snowCover.array],[51,51,51,242,242,242,0,0,0]);
  const shader={...T.ShaderLib.lambert,uniforms:{}};
  surface.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.tileNight.value,1);
  assert.equal(shader.uniforms.tileSnow.value,1);
  tile.removeFromParent();
  weather.setMode('rain');
  scene.add(tile);
  assert.equal(shader.uniforms.tileSnow.value,0);
  assert.equal(shader.uniforms.tileNight.value,1);
});

test('distant tiles preserve original cultivated ground beside an unrelated surface',()=>{
  const triangle=n=>[0,0,0,0,n,0,0,0,0,n];
  const d=distantTile({parts:[],ground:[...triangle(10),...triangle(5500),...triangle(3000),...triangle(4000)],
    finishes:{'survey-field':[1],parkPond:[2],'moat-turf':[0,3]}});
  assert.deepEqual(d.finishes,{'survey-field':[0],parkPond:[1],'moat-turf':[2]});
});

test('seasonal park grass retains its original colour in summer and leaves the ponds untouched',t=>{
  const previous=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
  t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const lawn=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:0x829468}));
  lawn.userData.parkTurf=true;scene.add(lawn);
  const face=w=>[0,0,25,0,w,25,0,0,25,w];
  const data={ground:[...face(10),...face(5700),...face(8400),...face(3400)],parts:[],
    finishes:{'park-turf':[0,1],parkPond:[2],'regional-green':[3]}};
  const far=distantTile(data);
  assert.deepEqual(far.finishes,{'park-turf':[0],parkPond:[1],'regional-green':[2]});
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(far.ground.filter((_,i)=>i%10!==0),3));
  const mats=applyFinishes(geo,new T.MeshLambertMaterial(),far.finishes);
  scene.add(new T.Mesh(geo,mats));
  const [grass,pond,cover]=mats;
  assert.ok(cover.userData.regionalTurf);
  assert.deepEqual([...geo.attributes.uv.array.slice(-6)],[0,0,680,0,0,680]);
  assert.ok(!grass.polygonOffset&&pond.polygonOffset&&pond.polygonOffsetFactor<0);
  const seasons=createCitySeasons(scene,{shadowMap:{},domElement:{height:360}},camera);
  for(const season of ['winter','spring','autumn','summer']){
    seasons.setSeason(season);
    assert.ok(lawn.material.color.equals(new T.Color(0x829468).multiply(grass.color)));
    assert.equal(pond.color.getHex(),0xffffff);
    assert.ok(cover.color.equals(grass.color),'the upper planting layer must not retain summer green');
    if(season==='winter')assert.ok(lawn.material.color.r>lawn.material.color.g);
  }
  assert.equal(lawn.material.color.getHex(),0x829468);
});

test('streamed turf shares the original terrain UV scale and never tints adjoining paving',async t=>{
  const scene=new T.Scene(),city=streamCity(scene,()=>{}),camera=new T.PerspectiveCamera();
  const face=rgb=>[rgb,-640000,-130,320000,-640000,-130,352000,-608000,-130,320000];
  const tile={parts:[],walls:[],ground:[...face(0x609451),...face(0x999999),...face(0x7c8962)],meadowFaces:[0],finishes:{'moat-turf':[2]}};
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>tile}));
  const previous=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
  t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;});
  const seasons=createCitySeasons(scene,{shadowMap:{},domElement:{height:360}},camera);
  seasons.setSeason('winter');
  await city.load(0,0);seasons.refresh();
  let ground;
  scene.traverse(o=>{if(o.material?.[0]?.userData.moatTurf)ground=o;});
  const [bank,grass,paving]=ground.material,geo=ground.geometry;
  assert.equal(bank.vertexColors,true);
  assert.ok(bank.color.r>bank.color.g&&bank.color.g>bank.color.b);
  assert.deepEqual([...geo.attributes.uv.array.slice(-6)],[-320,160,-320,176,-304,160]);
  assert.equal(grass.map.wrapS,T.RepeatWrapping);
  assert.deepEqual([...geo.attributes.uv.array.slice(0,6)],[-2,1,-2,Math.fround(1.1),Math.fround(-1.9),1]);
  assert.deepEqual([...geo.index.array],[6,7,8,0,1,2,3,4,5]);
  assert.equal(grass.vertexColors,false);
  assert.ok(grass.color.r>grass.color.g);
  assert.equal(paving.color.getHex(),0xffffff);
  const colors=geo.attributes.color.array.slice();
  seasons.setSeason('summer');
  assert.equal(grass.color.getHex(),0xffffff);
  assert.equal(bank.color.getHex(),0xffffff);
  assert.deepEqual(geo.attributes.color.array,colors);
});

test('autumn uses the actual trunk and clears unloaded anchors before a return trip',async t=>{
  const scene=new T.Scene(),city=streamCity(scene,()=>{}),camera=new T.PerspectiveCamera();
  const trees=[-1875100,345,128700,6900,3400];
  const tile={ground:[],parts:[],walls:[],trees};
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>tile}));
  assert.equal(distantTile(tile).trees,undefined,'no duplicate anchors on far tiles');
  camera.position.set(-1875,2,129);
  const seasons=createCitySeasons(scene,{shadowMap:{},domElement:{height:360}},camera);
  seasons.setSeason('autumn');seasons.update(0);
  assert.equal(seasons.sourceCount,0);
  await city.load(0,0);seasons.update(1100);
  const original=scene.children.find(g=>g.userData.treePositions);
  assert.deepEqual(seasons.leaves.userData.sources,[{x:-1875.1,y:.345,z:128.7,height:6.9,crown:3.4}]);
  assert.equal(seasons.leaves.geometry.drawRange.count,24);
  original.removeFromParent();seasons.update(2200);
  assert.equal(seasons.sourceCount,0);assert.equal(seasons.leaves.geometry.drawRange.count,0);
  const replacement=new T.Group();
  replacement.userData.treePositions=original.userData.treePositions;
  scene.add(replacement);seasons.update(3300);seasons.update(4500);
  assert.equal(seasons.sourceCount,1);assert.equal(seasons.leaves.geometry.drawRange.count,24);
  seasons.setSeason('winter');assert.equal(seasons.leaves.geometry.drawRange.count,0);
});

test('fringe tree anchors follow rotated trunks and skip reeds, trellises and low shrubs',()=>{
  const scene=new T.Scene(),{plots,root}=addFringeDetail(scene);
  const expected=plots.flatMap(({kind,x,z,angle})=>{
    const offsets=['orchard','poplar'].includes(kind)?[-2.1,2.1]:
      ['willow','shade','jujube'].includes(kind)?[0]:[];
    return offsets.map(u=>[x+u*Math.cos(angle),z-u*Math.sin(angle)]);
  });
  assert.ok(expected.length>0);
  assert.deepEqual(root.userData.seasonTrees.map(({x,z})=>[x,z]),expected);
  const seasons=createCitySeasons(scene,{shadowMap:{},domElement:{height:360}},new T.PerspectiveCamera());
  seasons.setSeason('autumn');seasons.refresh();
  assert.equal(seasons.sourceCount,expected.length);
  root.removeFromParent();seasons.refresh();
  assert.equal(seasons.sourceCount,0);
});

test('exported village grove has one autumn source per original stem',()=>{
  const batch=buildLandTile(9,2,p=>p.kind==='grove').children[0];
  const mesh=batch.children.find(o=>o.geometry.type==='CylinderGeometry');
  const trees=batch.userData.seasonTrees,matrix=new T.Matrix4();
  assert.ok(trees.length>0);
  assert.equal(trees.length,mesh.count);
  trees.forEach(({x,y,z,height},i)=>{
    mesh.getMatrixAt(i,matrix);
    assert.deepEqual(matrix.elements.slice(12,15),[x,y+height*.29,z].map(Math.fround));
  });
});

test('meadow gaps use the same world texture and seasonal colour without hiding paving',t=>{
  const saved=globalThis.document;
  t.after(()=>{globalThis.document=saved;});
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
  const base=createMeadowUnderlay(),ground=sharedFinish('meadow');
  assert.equal(base.material.map,ground.map);
  assert.ok(ground.depthTest&&ground.depthWrite);
  assert.ok(!base.material.depthTest&&!base.material.depthWrite&&base.renderOrder<0);
  base.updateMatrixWorld();
  const {position,uv}=base.geometry.attributes;
  for(let i=0;i<position.count;i++){
    const p=new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(base.matrixWorld);
    assert.ok(Math.abs(p.x/320-uv.getX(i))<1e-6&&Math.abs(p.z/320-uv.getY(i))<1e-6);
  }
  const scene=new T.Group(),camera=new T.PerspectiveCamera();
  scene.add(base,new T.Mesh(new T.PlaneGeometry(),ground));
  const seasons=createCitySeasons(scene,{shadowMap:{},domElement:{height:360}},camera,{streamed:true});
  for(const name of ['winter','spring','autumn','summer']){
    seasons.setSeason(name);
    assert.ok(base.material.color.equals(ground.color));
  }
  assert.equal(base.material.color.getHex(),0xffffff);
});

test('full city blocks respect winter on arrival, with no one-second flash or lost windows',()=>{
  // Browser and original multiplayer create their season controller on
  // opposite sides of the land streamer. Both load nested block groups.
  for(const early of [false,true]){
    const scene=new T.Group(),camera=new T.PerspectiveCamera();
    let update=early?createOpenLand(scene):null;
    const seasons=createCitySeasons(scene,{shadowMap:{},domElement:{height:360}},camera);
    seasons.setSeason('winter');seasons.update(0);
    update??=createOpenLand(scene);
    update({x:2052,y:2,z:60},true);
    const root=scene.getObjectByName('县城空地补景'),crowns=[],windows=[];
    root.traverse(o=>{
      if(o.userData.seasonFoliage)crowns.push(o);
      if(o.material?.userData.windowBrightness>0)windows.push(o);
    });
    assert.ok(crowns.length&&windows.length);
    for(const m of crowns){
      assert.equal(m.material.visible,false);
      assert.equal(m.customDepthMaterial.visible,false);
    }
    for(const m of windows)assert.equal(m.material.emissiveIntensity,m.material.userData.windowBrightness);
    seasons.setSeason('summer');
    for(const m of crowns)assert.ok(m.material.visible&&m.customDepthMaterial.visible);
    let disposed=0;
    crowns[0].customDepthMaterial.addEventListener('dispose',()=>disposed++);
    update({x:-2500,y:2,z:-700},false);
    assert.equal(disposed,1);
  }
});

test('night parcels rejoin with the season that changed while detached',()=>{
  const scene=new T.Group(),update=createOpenLand(scene);
  const seasons=createCitySeasons(scene,{shadowMap:{},domElement:{height:360}},new T.PerspectiveCamera());
  const far={x:-3500,y:2,z:3000};
  for(const season of ['summer','winter','spring']){
    update(far,false);
    seasons.setSeason(season);
    update(far,true);
    let count=0;
    scene.getObjectByName('街角与住宅夜景').traverse(o=>{
      if(!o.userData.seasonFoliage)return;
      count++;
      assert.equal(o.material.visible,season!=='winter');
      assert.equal(o.customDepthMaterial.visible,season!=='winter');
    });
    assert.ok(count>0);
  }
});

test('streamed foliage, shadows and grass match winter before the first render',()=>{
  const scene=new T.Group(),camera=new T.PerspectiveCamera();
  const seasons=createCitySeasons(scene,{shadowMap:{},domElement:{height:360}},camera,{streamed:true});
  seasons.setSeason('winter');seasons.update(0);
  const tile=new T.Group(),crown=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
  const ground=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial());
  crown.userData.seasonFoliage=true;ground.material.userData.tileMeadow=true;
  tile.add(crown,ground);
  scene.add(tile);
  assert.equal(crown.material.visible,false);
  assert.equal(crown.customDepthMaterial.visible,false);
  assert.ok(ground.material.color.r>ground.material.color.g);
  assert.equal(seasons.update(1100),true,'report the new materials to weather on the next pass');
  assert.equal(seasons.update(2200),false);
  seasons.setSeason('summer');
  assert.ok(crown.material.visible&&crown.customDepthMaterial.visible);
  assert.equal(ground.material.color.getHex(),0xffffff);
});

test('the original bank and temple lanterns follow the clock across streaming and return visits',t=>{
  const {document,Path2D}=globalThis;
  t.after(()=>{globalThis.document=document;globalThis.Path2D=Path2D;});
  const noop=()=>{},gradient=()=>({addColorStop:noop});
  globalThis.Path2D=class {};
  globalThis.document={createElement:()=>({getContext:()=>new Proxy({
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    createLinearGradient:gradient,createRadialGradient:gradient,measureText:()=>({width:100})
  },{get:(o,k)=>o[k]??noop})})};
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),city=streamCity(scene,()=>{});
  function visit(id){
    const record=landmarkRecords.find(r=>r.id===id);
    const [x,z]=record.position;
    camera.position.set(x,2,z);
    city.preview(camera.position,0,120,camera);
    const roots=scene.children.filter(o=>o.userData.landmarkId===id);
    assert.equal(roots.length,1,id);
    const root=roots[0];
    assert.equal(root.name,record.name);
    assert.ok(root.visible&&root.userData.detail.visible);
    assert.deepEqual(root.position.toArray(),[x,0,z]);
    assert.equal(root.rotation.y,record.rotation);
    return root;
  }
  city.setNight(true);
  const bank=visit('rishengchang'),lights=new Set();
  bank.traverse(o=>{if(o.material?.emissive?.getHex()&&o.material.emissiveIntensity>0)lights.add(o.material);});
  const paper=bank.userData.detail.children.find(o=>o.material?.name==='票号宫灯纸罩');
  assert.ok(lights.has(paper.material));
  assert.equal(paper.material.color.getHex(),0xc8b98b);
  const vertices=paper.geometry.attributes.position;
  const shade=new T.CylinderGeometry(.24,.24,.62,6);
  assert.equal(vertices.count,6*shade.index.count);
  let street=0;
  for(let i=0;i<vertices.count;i++)if(vertices.getZ(i)<0)street++;
  assert.equal(street,4*shade.index.count,'four shop lanterns and two in the middle hall');
  shade.dispose();
  const panels=bank.children.find(o=>o.material?.color.getHex()===0xc8b98b);
  assert.equal(panels.material.emissive.getHex(),0,'unlit ivory panels keep their daylight pigment');
  assert.ok([...lights].some(m=>m.emissiveIntensity===1.65));
  assert.ok([...lights].some(m=>m.emissiveIntensity===.65));
  const detail=bank.userData.detail,original=detail.children.filter(o=>o.visible);
  const lamps=original.filter(o=>o===paper||o.material.emissiveIntensity===1.65||o.material.emissiveIntensity===.65);
  const visible=()=>detail.children.filter(o=>bank.visible&&detail.visible&&o.visible);
  function move(distance){
    camera.position.set(bank.position.x+distance,2,bank.position.z);
    city.preview(camera.position,0,720,camera);
  }
  move(450);
  assert.ok(lamps.length>=2&&lamps.length<original.length);
  assert.deepEqual(visible(),lamps);
  move(260);
  assert.deepEqual(visible(),lamps,'lit shades do not pull the rest of the detail into the hysteresis band');
  city.setNight(false);
  assert.equal(detail.visible,false);
  city.setNight(true);
  assert.deepEqual(visible(),lamps,'stationary dusk');
  move(220);
  assert.deepEqual(visible(),original);
  move(260);
  assert.deepEqual(visible(),original);
  city.setNight(false);
  assert.ok([...lights].every(m=>m.emissiveIntensity===0));
  assert.equal(paper.material.color.getHex(),0xc8b98b);
  const temple=visit('shuanglin');
  assert.equal(bank.parent,null);
  city.setNight(true);
  assert.ok([...lights].every(m=>m.emissiveIntensity>0));
  visit('zhenguo');
  assert.equal(temple.parent,null);
  camera.position.copy(temple.position);
  camera.position.x-=1120;
  city.preview(camera.position,0,720,camera,1120);
  const prepared=scene.children.find(o=>o.userData.landmarkId==='shuanglin');
  assert.ok(prepared&&!prepared.visible,'flight-only temple stays out of the street view');
  city.setNight(false);
  city.setNight(true);
  assert.equal(prepared.visible,false);
  city.preview(camera.position,0,1120,camera);
  assert.ok(prepared.visible&&prepared.parent===scene);
  const lit=[];
  prepared.traverseVisible(o=>{if(o.material?.emissiveIntensity===1.65)lit.push(o);});
  assert.ok(lit.length,'temple lanterns are lit on the first flight frame');
  city.preview(camera.position,0,720,camera,1120);
  assert.equal(prepared.visible,false);
  camera.position.x-=500;
  city.preview(camera.position,0,720,camera);
  assert.equal(prepared.parent,null);
  assert.notEqual(visit('rishengchang'),bank);
});

test('snow reaches the market entrance and street slabs loaded after dusk without changing light colours',async t=>{
  const scene=new T.Scene(),city=streamCity(scene,()=>{}),camera=new T.PerspectiveCamera();
  const renderer={shadowMap:{},domElement:{height:360}};
  const weather=createCityWeather(scene,renderer,camera),seasons=createCitySeasons(scene,renderer,camera);
  seasons.setSeason('winter');seasons.update(0);
  weather.setMode('snow');city.setNight(true);
  const slab=[0,0xd2cec1,1000,0,0,0,25,0,0,0,1000,0,164,0];
  const tile={parts:[...slab,...slab],walls:[],streetSlabs:[0],glow:[1,0x643219],
    ground:[0xababab,0,177,0,0,177,1000,1000,177,1000],finishes:{'market-stone':[0]},
    uv:{'market-stone':[100,0,100,500,700,500]}};
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>tile}));
  await city.load(0,0);
  assert.ok(seasons.update(1200,true),'the loaded block needs a weather refresh without any new foliage');
  weather.refresh();
  const paving=[];let lamp;
  scene.traverse(o=>{
    if(o.material?.userData?.pavingMetres)paving.push(o.material);
    if(o.material?.[0]?.userData.marketPaving){
      paving.push(o.material[0]);assert.equal(o.geometry.attributes.uv.getX(2),Math.fround(.7));
    }
    if(o.geometry?.attributes.nightColor)lamp=o;
  });
  assert.equal(paving.length,2);assert.equal(lamp.count,1);
  assert.deepEqual([...lamp.geometry.attributes.nightColor.array],[1,.5,.25]);
  for(const mat of paving)assert.match(mat.customProgramCacheKey(),/weather:snow/);
  weather.setMode('rain');
  for(const mat of paving)assert.match(mat.customProgramCacheKey(),/weather:wet/);
  weather.setMode('clear');
  for(const mat of paving)assert.doesNotMatch(mat.customProgramCacheKey(),/weather:/);
});

test('entering a streamed tile at night preserves the source material in daylight',async t=>{
  const scene=new T.Scene(),city=streamCity(scene,()=>{});
  const parts=[0,0x234567,2000,0,0,0,1500,0,0,0,200,-1875000,3000,128700];
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>({ground:[],walls:[],parts,glow:[0,0x643219]})}));
  city.setNight(true);await city.load(0,0);
  let mesh;scene.traverse(o=>{if(o.geometry?.attributes.nightColor)mesh=o;});
  const shader={uniforms:{},...T.ShaderLib.lambert};shader.uniforms={};
  mesh.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.tileNight.value,1);
  assert.deepEqual([...mesh.geometry.attributes.nightColor.array],[1,.5,.25]);
  const before=mesh.instanceColor.array.slice();
  city.setNight(false);
  assert.equal(shader.uniforms.tileNight.value,0);assert.deepEqual(mesh.instanceColor.array,before);
});

test('old town lanterns retain curved silk, unlit brass and the daytime finish in streamed streets',async t=>{
  const scene=new T.Scene(),city=streamCity(scene,()=>{});
  const tile={walls:[],ground:[],parts:[
    0,0xc33722,530,0,0,0,710,0,0,0,530,0,2650,0,
    2,0xdbad54,377,0,0,0,41,0,0,0,377,0,2960,0
  ],glow:[0,0xa52a04],lanterns:[0,2650,0],lanternParts:[0,1]};
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>tile}));
  city.setNight(true);await city.load(0,0);
  let shade,rim;
  scene.traverse(o=>{
    if(o.geometry?.type==='LatheGeometry')shade=o;
    if(o.geometry?.type==='CylinderGeometry')rim=o;
  });
  assert.equal(shade.geometry.parameters.segments,10);
  assert.equal(rim.geometry.parameters.radialSegments,7);
  assert.ok(!rim.geometry.attributes.nightColor);
  const shader={...T.ShaderLib.lambert,uniforms:{}};
  shade.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.tileNight.value,1);
  city.setNight(false);
  assert.equal(shader.uniforms.tileNight.value,0);
  const color=new T.Color();shade.getColorAt(0,color);
  assert.equal(color.getHex(),0xc33722);
});

test('streamed courtyard lanterns cast warm light on the lane and switch off at dawn',async t=>{
  const scene=new T.Scene(),city=streamCity(scene,()=>{}),camera=new T.PerspectiveCamera();
  camera.position.set(-5235,1.8,-3231);
  const tile={walls:[],ground:[],parts:[1,0xb3412c,480,0,0,0,650,0,0,0,480,-5235000,2200,-3231300],
    glow:[0,0x962f04],lanterns:[-5235000,2200,-3231300],lanternParts:[0]};
  t.mock.method(globalThis,'fetch',async url=>({ok:true,json:async()=>url.includes('/tiles/-30_-30?')?tile:url.includes('/far_')?{}:{walls:[],ground:[],parts:[]}}));
  city.setNight(true);city.update(camera.position,100,160,camera);
  await new Promise(resolve=>setTimeout(resolve,0));
  city.update(camera.position,1000,160,camera);
  let shade;scene.traverse(o=>{if(o.geometry?.attributes.nightColor)shade=o;});
  assert.equal(shade.geometry.type,'IcosahedronGeometry');
  assert.equal(shade.geometry.parameters.detail,1);
  const lamps=scene.children.filter(o=>o.name==='街灯近景暖光');
  assert.equal(lamps.length,4);
  const lamp=lamps.find(l=>l.visible&&l.position.distanceTo(new T.Vector3(-5235,2.2,-3231.3))<.001);
  assert.equal(lamp.color.getHex(),0xffc778);
  assert.equal(lamp.intensity,32);
  city.setNight(false);assert.ok(lamps.every(l=>!l.visible));
});

function installCampusCanvas(t){
  const previous=globalThis.document,noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;});
}

test('leaving a lit campus releases its instance buffers once, including detached fixtures',async t=>{
  const {addPingyaoSchool}=await import('../dist/pingyao-school.js');
  const {addSecondSchool}=await import('../dist/second-school.js');
  const {schoolSites}=await import('../dist/school-sites-data.js');
  const {addSchoolSite}=await import('../dist/school-sites.js');
  installCampusCanvas(t);
  const scene=new T.Scene();
  for(const create of [addPingyaoSchool,addSecondSchool,s=>addSchoolSite(s,schoolSites.find(v=>v.id==='gutao'))]){
    const site=create(scene),pending=new Set();
    site.setNight(true);
    site.root.traverse(o=>{
      if(!o.isInstancedMesh)return;
      pending.add(o.uuid);
      o.addEventListener('dispose',()=>assert.ok(pending.delete(o.uuid)));
    });
    assert.ok(pending.size>0);
    site.dispose();site.dispose();
    assert.equal(pending.size,0,site.root.name);
    assert.equal(scene.children.length,0);
  }
});

test('Gutao school lawn tint leaves soil, sports turf, texture and UVs intact',async t=>{
  const {schoolSites}=await import('../dist/school-sites-data.js');
  const {addSchoolSite}=await import('../dist/school-sites.js');
  installCampusCanvas(t);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const site=addSchoolSite(scene,schoolSites.find(s=>s.id==='gutao'));
  const seasons=createCitySeasons(scene,{shadowMap:{},domElement:{height:360}},camera);
  const lawn=site.root.getObjectByName('卫星判读地表-regional-green');
  const soil=site.root.getObjectByName('卫星判读地表-soil');
  const turf=[];site.root.traverse(o=>{if(o.material?.map?.name==='校园-turf-原创纹理')turf.push(o.material);});
  assert.ok(turf.length>0);
  const fixed=[soil.material,...turf],base=fixed.map(m=>m.color.getHex());
  const {uv,position,color}=lawn.geometry.attributes;
  assert.equal(lawn.material.map.name,'校园-ground-原创纹理');
  const pigments=color.array.slice(),tints=new Set();
  for(let i=0;i<uv.count;i++){
    assert.equal(uv.getX(i),position.getX(i)/2);
    assert.equal(uv.getY(i),position.getZ(i)/2);
  }
  for(const season of ['spring','autumn','winter','summer']){
    seasons.setSeason(season);
    tints.add(lawn.material.color.toArray().join());
    assert.deepEqual(fixed.map(m=>m.color.getHex()),base);
    assert.deepEqual(color.array,pigments);
  }
  assert.equal(tints.size,4);
  assert.equal(lawn.material.color.getHex(),0xffffff);
  site.dispose();
});
