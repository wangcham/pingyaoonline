import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {mapData} from '../dist/map-data.js';
import {streamCity} from '../dist/mobile-tiles.js';
import {createCitySeasons} from '../dist/seasons.js';
import {addTheater} from '../dist/theater.js';
import {theaterGround as at,isTheaterAnnex,theaterHallBarriers} from '../dist/theater-lobby.js';
import {theaterPlazaStops} from '../dist/theater-plaza.js';
import {createPavementSampler,createAvatarClearance} from '../dist/street-character.js';
import {addCommunityCourts} from '../dist/community-courts.js';

test('南广场四条检票队列、三扇票厅门、两侧步道及晨练角可以连通',()=>{
 const prev=globalThis.document;
 const ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),theater=addTheater(scene,null,()=>{});
  addCommunityCourts(scene);scene.updateMatrixWorld(true);
  const mesh=name=>theater.root.getObjectByName(name);
  const lamps=mesh('南广场格栅灯柱');
  assert.equal(lamps.count,16);
  assert.equal(mesh('南广场横向排水篦').count,64);
  assert.equal(mesh('南广场垃圾分类铭牌').count,8);
  const hedge=mesh('南广场常绿树篱'),flowers=mesh('南广场树池花带');
  assert.equal(hedge.count,6*9);
  assert.equal(flowers.count,300);
  const seasons=createCitySeasons(scene,{shadowMap:{},domElement:{height:360}},new T.PerspectiveCamera());
  for(const season of ['autumn','winter','spring','summer']){
   seasons.setSeason(season);
   assert.equal(hedge.material.visible,true,season);
   assert.equal(flowers.material.visible,season!=='winter',season);
  }
  // Each wall light has four thin faces and a cap. Keeping only the cap
  // makes all 22 fixtures nearly invisible from a pedestrian's eye level.
  const lenses=[],tint=new T.Color();
  let triangles=0,spots=0;
  theater.root.traverse(mesh=>{
   if(!mesh.material?.userData.fixtureLens)return;
   lenses.push(mesh.material);
   if(mesh.isInstancedMesh){spots+=mesh.count;return;}
   const attr=mesh.geometry.attributes.color;
   for(let i=0;i<attr.count;i+=3)if(tint.fromBufferAttribute(attr,i).getHex()===0xf6dda3)triangles++;
  });
  assert.equal(spots,14);
  assert.equal(triangles,22*10);
  theater.setNight(true);assert.ok(lamps.material.emissiveIntensity>1);
  assert.ok(lenses.every(m=>m.emissiveIntensity>0));
  theater.setNight(false);assert.equal(lamps.material.emissiveIntensity,0);
  assert.ok(lenses.every(m=>m.emissiveIntensity===0));
  const original=mapData.buildings.filter(b=>!isTheaterAnnex(b)).map(([,h,p])=>[p,h]);
  const wall=createAvatarClearance([...original,...theaterHallBarriers],()=>0);
  const floor=createPavementSampler(scene,()=>0);
  floor.prepare(...at(0,90),56);
  const blocked=(x,z)=>wall(x,1.28,z)||floor.blocked(x,z,.18);
  assert.equal(theaterPlazaStops.length,20);
  for(const {name,eye:[x,y,z]} of theaterPlazaStops)if(y<3)assert.ok(!blocked(x,z),name);
  function walk(u,v,x,z){
   let h=.17;
   const n=Math.ceil(Math.hypot(x-u,z-v)/.09);
   for(let j=0;j<=n;j++){
    const a=u+(x-u)*j/n,b=v+(z-v)*j/n,q=at(a,b);
    assert.ok(!blocked(...q),'blocked '+[a,b]);
    const y=floor(...q,h);
    assert.ok(y>.099&&Math.abs(y-h)<.149,'step '+[a,b,y,h]);h=y;
   }
  }
  for(const d of [-.52,0,.52]){
   for(const {u} of theater.root.userData.detailReview.entrances)walk(u+d,85.7,u+d,71.87);
   for(const u of theater.root.userData.ticketHall.openings)walk(u+d,85.7,u+d,106.3);
   for(const x of [-40.85,40.85])walk(x+d,71.85,x+d,108);
   walk(-44.7,85.7+d,44.7,85.7+d);
   walk(-42,97.72+d,42,97.72+d);
   walk(27.44+d,97.72,27.44+d,93.3);
  }
  theater.dispose();assert.equal(theater.root.parent,null);
 }finally{if(prev===undefined)delete globalThis.document;else globalThis.document=prev;}
});

test('均衡版夜间加载南广场灯面时保留原位、格栅贴图和白天亮度',async t=>{
 const saved=globalThis.document;
 t.after(()=>{globalThis.document=saved;});
 const ctx=new Proxy({},{get:()=>()=>{}});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const scene=new T.Scene(),city=streamCity(scene,()=>{});
 const transform=new T.Matrix4().makeRotationY(.132).scale(new T.Vector3(.529,3.006,1));
 const [x,z]=at(-42.6,84.297);
 transform.setPosition(x,3.137,z);
 const tile={parts:[],walls:[],ground:[],plazaLanterns:transform.toArray()};
 t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>tile}));
 city.setNight(true);
 await city.load(0,0);
 const panel=scene.getObjectByName('南广场格栅灯柱');
 assert.equal(panel.count,1);
 assert.deepEqual([...panel.instanceMatrix.array],transform.elements.map(Math.fround));
 const mat=panel.material;
 assert.equal(mat.map,mat.emissiveMap);
 assert.equal(mat.map.image.width,192);
 assert.equal(mat.map.image.height,1024);
 assert.equal(mat.emissiveIntensity,1.32);
 city.setNight(false);
 assert.equal(mat.emissiveIntensity,0);
 city.setNight(true);
 assert.equal(mat.emissiveIntensity,1.32);
});
