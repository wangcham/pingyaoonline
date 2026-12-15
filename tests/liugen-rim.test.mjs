import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {westNeighbourBlocks,westNeighbourRoadClearance as roads} from '../dist/west-neighbourhood-data.js';
import {createWestNeighbourhoodSteps} from '../dist/west-neighbourhood.js';
import {clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {liugenRimStops,liugenRimPoint} from '../dist/liugen-rim.js';
import {liugenWestPoint} from '../dist/liugen-west.js';
import {createPavementSampler} from '../dist/street-character.js';

test('柳根花园西北斜楼与南楼按各自朝向接路，回收点、车棚和树池避开通路',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),block=westNeighbourBlocks.find(b=>b.id==='C04-09');
  const it=createWestNeighbourhoodSteps(scene,block);
  let next=it.next();
  while(!next.done)next=it.next();
  const site=next.value,{root}=site;
  scene.updateMatrixWorld(true);
  const rim=root.userData.liugenRim,{cars,lower}=rim;
  const rows=rim.rows.concat(lower.rows),lanes=rim.roads.concat(lower.roads),fixtures=rim.fixtures.concat(lower.fixtures);
  assert.equal(liugenRimStops.length,24);
  assert.equal(rows.length,3);
  assert.equal(rim.walks.length,11);assert.equal(lower.walks.length,6);
  assert.equal(lanes.length,13);
  assert.deepEqual(rim.bins,['其他垃圾','厨余垃圾','可回收物','有害垃圾']);
  for(const row of rows){
   const at=lower.rows.includes(row)?liugenWestPoint:liugenRimPoint;
   const b=block.buildings.find(b=>b.id===row.id);
   assert.equal(b.frame,'garden');
   assert.equal(b.levels,5);
   const [x,z]=at(row.u,row.v);
   assert.ok(Math.hypot(x-b.x,z-b.z)<.001);
   assert.equal(row.doors.length,Math.round(b.w/11.5));
  }
  for(const [kind,n] of Object.entries({parking:6,garden:46,light:24,bins:8,seat:14,shelter:6,collection:1})){
   assert.equal(fixtures.filter(q=>q.kind===kind).length,n,kind);
  }
  const buildings=westNeighbourBlocks.flatMap(b=>b.buildings);
  for(const {ring} of [...lanes,...fixtures]){
   assert.ok(roads.clear(ring));
   assert.ok(!buildings.some(b=>overlaps(b.ring,ring)));
   assert.ok(!root.userData.gardenWalk.items.some(q=>overlaps(q.ring,ring)));
  }
  for(const [i,q] of fixtures.entries()){
   assert.ok(![...lanes,...root.userData.liugenNorth.roads,...root.userData.liugenNorth.fixtures,...root.userData.liugenWest.fixtures,...root.userData.liugenEast.fixtures,...root.userData.liugenEast.roads,...root.userData.liugenWest.roads].some(b=>overlaps(b.ring,q.ring)),q.kind+' '+[q.u,q.v]);
   assert.ok(!fixtures.slice(i+1).some(b=>overlaps(b.ring,q.ring)));
  }
  const p=createPavementSampler(scene,()=>0);
  for(const {name,eye:[x,y,z]} of liugenRimStops)if(y<3)assert.ok(!p.blocked(x,z,.31),name);
  let at=liugenRimPoint;
  function walk(u,v,x,z){
   let h=.322;
   const n=Math.ceil(Math.hypot(u-x,v-z)*10);
   for(let j=0;j<=n;j++){
    const a=u+(x-u)*j/n,b=v+(z-v)*j/n,q=at(a,b);
    if(j%450===0)p.prepare(...q,42);
    const y=p(...q,h);
    assert.ok(!p.blocked(...q,h),'blocked '+[a,b]);
    assert.ok(Math.abs(y-h)<.163&&y>.26,'step '+[a,b,h,y]);
    h=y;
   }
  }
  for(const d of [-.42,0,.42]){
   for(const area of [rim,lower]){
    at=area===rim?liugenRimPoint:liugenWestPoint;
    for(const {u,v,x,z} of area.roads){
     if(Math.abs(x-u)<Math.abs(z-v))walk(u+d,v,x+d,z);
     else walk(u,v+d,x,z+d);
    }
    for(const [u,v,x,z] of area.walks)walk(u+d,v,x+d,z);
   }
   walk(-66+d,-96,-66+d,-74.68);
   walk(-144.82+d,-84,-144.82+d,-75);
   walk(-145,-75.75+d,-60,-75.75+d);
   at=liugenRimPoint;
   walk(-34.42+d,-162.41,-34.42+d,-150.1);
   walk(-43,-150.15+d,-28,-150.15+d);
  }
  const meshes=root.children.filter(m=>m.userData.liugenRimCar);
  assert.equal(meshes.length,cars.length);
  assert.equal(cars.length,6);
  const camera=new T.PerspectiveCamera();
  site.update(camera,0);
  assert.ok(meshes.every(m=>!m.visible));
  const [x,z]=at(-70,-173);
  camera.position.set(x,2,z);
  site.update(camera,300);
  assert.ok(meshes.every(m=>m.visible));
  site.dispose();
  assert.equal(scene.children.length,0);
 }finally{
  if(prior===undefined)delete globalThis.document;
  else globalThis.document=prior;
 }
});
