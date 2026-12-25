import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {registerFixtures,registerNativeStreetLights,collectFixtures,prepareFixedLighting,indexFixtures,trackStreetActors,createFixtureLighting} from '../dist/fixed-lighting.js';
import {streamCity} from '../dist/mobile-tiles.js';

test('players, late passengers and peers follow the active map without changing studio lighting',()=>{
  const scene=new T.Scene(),world=new T.Group(),driver=new T.Group(),seat=new T.Group();
  const update=trackStreetActors(scene);
  const vehicle=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
  const road=new T.Mesh(new T.BoxGeometry(),new T.MeshLambertMaterial());
  const originalHook=road.material.onBeforeCompile;
  world.add(road);scene.add(world,driver);driver.add(seat,vehicle);
  const make=x=>createFixtureLighting([{position:{x,y:5,z:0},power:75,color:0xffccaa,radius:24}]);
  const first=make(30),second=make(-30);
  first.setNight(true);
  update(first,world);
  assert.equal(road.material.onBeforeCompile,originalHook);
  function compile(mesh){
    const shader={fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};
    mesh.material.onBeforeCompile(shader);
    assert.equal(shader.fragmentShader.match(/uniform bool streetNight/g)?.length,1);
    return shader.uniforms;
  }
  const u=compile(vehicle);
  assert.equal(u.streetNight.value,true);
  assert.equal(u.streetCells.value,first.uniforms.streetCells.value);
  const rider=new T.Mesh(new T.BoxGeometry(),new T.MeshPhongMaterial());
  seat.add(rider);
  update(first,world);
  assert.equal(compile(rider).streetCells,u.streetCells);
  const version=vehicle.material.version;
  update(null);
  assert.equal(u.streetNight.value,false);
  update(second,world);
  assert.equal(u.streetSources.value,second.uniforms.streetSources.value);
  assert.equal(u.streetNight.value,false);
  second.setNight(true);update(second,world);
  assert.equal(u.streetNight.value,true);
  scene.add(driver);update(first,world);
  assert.equal(vehicle.material.version,version);
  assert.equal(u.streetSources.value,first.uniforms.streetSources.value);
});

test('reused street shaders retain their program key while acquiring a new light grid',()=>{
  const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
  mesh.material.customProgramCacheKey=()=>'survey-packed-panes';
  const make=x=>createFixtureLighting([{position:{x,y:5,z:0},power:75,color:0xffccaa,radius:24}]);
  const a=make(0),b=make(65);
  a.bind(mesh);
  const key=mesh.material.customProgramCacheKey();
  b.bind(mesh);
  assert.equal(mesh.material.customProgramCacheKey(),key);
  assert.match(key,/^survey-packed-panes:fixed-streets:0$/);
  const shader={fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};
  mesh.material.onBeforeCompile(shader);
  assert.equal(shader.fragmentShader.match(/uniform bool streetNight/g)?.length,1);
  assert.equal(shader.uniforms.streetCells,b.uniforms.streetCells);
});

test('every overlapping lamp survives cell boundaries and negative coordinates',()=>{
  const lamps=Array.from({length:12},(_,i)=>({position:{x:-16+i,y:6,z:0},power:75,radius:24,color:'#ffdfac'}));
  const {cells,width,left,top,entries}=indexFixtures(lamps);
  for(const [i,j] of [[-1,0],[-2,-1],[0,-1]]){
    const k=2*((j-top)*width+i-left);
    assert.equal(cells[k+1],12);
    assert.deepEqual([...entries.slice(cells[k]*4,cells[k]*4+5)],[-16,6,0,24,75]);
  }
});

test('fixed lights transform once and share a night switch with late district meshes',()=>{
  const scene=new T.Scene(),site=new T.Group();
  site.position.set(52,0,-200);site.rotation.y=Math.PI/2;scene.add(site);
  const light=new T.PointLight('#ffffff',0,19,2);
  site.add(light);registerFixtures([light],[{x:10,y:6,z:2,power:14}]);
  const wall=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
  site.add(wall);
  const city=prepareFixedLighting(scene);
  assert.equal(city.count,1);assert.equal(light.layers.mask,0);
  const compile=mat=>{
    const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader};
    mat.onBeforeCompile(shader);
    assert.equal(shader.fragmentShader.match(/uniform bool streetNight/g).length,1);
    assert.match(shader.fragmentShader,/texelFetch\(streetCells/);
    return shader.uniforms;
  };
  const first=compile(wall.material);
  assert.deepEqual([...first.streetSources.value.image.data.slice(0,5)],[54,6,-210,19,14]);
  assert.equal(first.streetNight.value,false);
  city.setNight(true);
  const late=new T.Mesh(new T.BoxGeometry(),new T.MeshLambertMaterial());
  city.bind(late);city.bind(late);
  const second=compile(late.material);
  assert.equal(second.streetNight.value,true);
  assert.equal(second.streetNight,first.streetNight);
  assert.equal(second.streetCells,first.streetCells);
  city.setNight(false);assert.equal(second.streetNight.value,false);
});

test('campus export transforms local lights once and preserves world-space street lights',()=>{
  const parent=new T.Group(),site=new T.Group(),light=new T.PointLight('#ffda9d',0,24,2);
  parent.position.set(100,0,300);site.position.set(2,0,3);site.rotation.y=Math.PI/2;
  parent.add(site);site.add(light);
  registerFixtures([light],[{x:1,y:4,z:2,power:22}]);
  registerNativeStreetLights(site,[new T.Vector3(77,5,420)]);
  const native=collectFixtures(site,true);
  assert.deepEqual(native.map(p=>[...p.position.toArray(),p.power,p.radius,p.color.getHex()]),[
    [77,5,420,75,24,0xffda94],[104,4,302,22,24,0xffda9d]
  ]);
  assert.equal(collectFixtures(parent).length,1);
  assert.equal(light.layers.mask,1,'export leaves the live scene unchanged');
});

test('entry data illuminates distant streets before their detailed lamps load',async t=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),city=streamCity(scene,()=>{});
  const empty={ground:[],walls:[],parts:[]};
  const spawn={...empty,fixtures:{lamps:[-5235000,6000,-3231300],lanterns:[-5232000,3000,-3231300],
    native:[-5221000,5040,-3231000,0xffda9d,22,24]},
    parts:[0,0xdddddd,3000,0,0,0,4000,0,0,0,3000,-1875000,2000,128700]};
  const block={...empty,parts:[0,0xdbba66,300,0,0,0,90,0,0,0,120,-5235000,6230,-3231300],
    glow:[0,0x643219],ground:[0x666666,-5231000,0,-3231300,-5240000,0,-3231300,-5240000,0,-3239300]};
  t.mock.method(globalThis,'fetch',async url=>({ok:true,json:async()=>url.includes('/tiles/0_0?')?spawn:
    url.includes('/far_-10_-10?')?{'-30_-30':block}:url.includes('/far_')?{}:empty}));
  city.setNight(true);
  await city.load(0,0);
  const shaderFor=material=>{
    const shader={...T.ShaderLib.lambert,uniforms:{}};
    material.onBeforeCompile(shader);
    assert.equal(shader.fragmentShader.match(/uniform bool streetNight/g)?.length,1);
    return shader.uniforms;
  };
  const initial=shaderFor(scene.children.find(o=>o.isGroup&&o.children.some(c=>c.isInstancedMesh)).children.find(c=>c.isInstancedMesh).material);
  assert.equal(initial.streetNight.value,true);
  const data=initial.streetSources.value.image.data;
  assert.ok(data.includes(-5235)&&data.includes(-5232)&&data.includes(-5221),'all three fixture types exist before travelling');
  const lamp=new T.PointLight('#ffda9d',0,24,2);
  registerFixtures([lamp],[{x:-5221,y:5.04,z:-3231,power:22}]);
  scene.add(lamp);
  camera.position.set(-5235,2,-3231.3);
  city.update(camera.position,0,300,camera);
  assert.equal(lamp.layers.mask,0,'late campus pool does not relight the same ground');
  await new Promise(resolve=>setImmediate(resolve));
  city.update(camera.position,20,300,camera);
  const far=scene.getObjectByName('远景 -30_-30');
  assert.equal(far.children.length,2);
  for(const mesh of far.children){
    const uniforms=shaderFor(mesh.material);
    assert.equal(uniforms.streetCells,initial.streetCells);
    assert.equal(uniforms.streetSources,initial.streetSources);
    if(mesh.isInstancedMesh)assert.equal(uniforms.tileNight.value,1);
  }
  assert.ok(scene.children.every(o=>!o.isPointLight||!o.visible||!o.layers.mask),'no additional camera-relative lighting on fixed fixtures');
  city.setNight(false);
  assert.equal(initial.streetNight.value,false);
  city.setNight(true);
  assert.equal(initial.streetNight.value,true);
});
