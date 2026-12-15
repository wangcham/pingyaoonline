import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {westNeighbourBlocks,westNeighbourRoadClearance as roads} from '../dist/west-neighbourhood-data.js';
import {createWestNeighbourhoodSteps} from '../dist/west-neighbourhood.js';
import {clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {liugenEdgeStops,liugenEdgePoint} from '../dist/liugen-edge.js';
import {createPavementSampler} from '../dist/street-character.js';

test('柳根花园北缘斜楼分两侧通行，背街与三角绿带接通，健身器械避开步道',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),block=westNeighbourBlocks.find(b=>b.id==='C04-09');
  const it=createWestNeighbourhoodSteps(scene,block);
  let next=it.next();
  while(!next.done)next=it.next();
  const site=next.value,{root}=site;
  scene.updateMatrixWorld(true);
  const {cars,rows,roads:lanes,fixtures,walks}=root.userData.liugenEdge;
  const at=liugenEdgePoint;
  assert.equal(liugenEdgeStops.length,20);
  assert.equal(rows.length,1);
  assert.equal(walks.length,5);
  assert.equal(lanes.length,17);
  for(const row of rows){
   const b=block.buildings.find(b=>b.id===row.id);
   assert.equal(b.frame,'overview');
   assert.equal(b.levels,6);
   const [x,z]=at(row.u,row.v);
   assert.ok(Math.hypot(x-b.x,z-b.z)<.001);
   assert.equal(row.doors.length,5);
  }
  for(const [kind,n] of Object.entries({parking:6,garden:48,light:18,bins:5,seat:12,shelter:2,screen:2,rails:4})){
   assert.equal(fixtures.filter(q=>q.kind===kind).length,n,kind);
  }
  const buildings=westNeighbourBlocks.flatMap(b=>b.buildings);
  for(const {ring} of [...lanes,...fixtures]){
   assert.ok(roads.clear(ring));
   for(const area of [root.userData.liugenNorth,root.userData.liugenRim,root.userData.liugenRim.lower]){
    assert.ok(!area.fixtures.some(q=>overlaps(ring,q.ring)));
   }
   assert.ok(!buildings.some(b=>overlaps(b.ring,ring)));
   assert.ok(!root.userData.gardenWalk.items.some(q=>overlaps(q.ring,ring)));
  }
  for(const [i,q] of fixtures.entries()){
   assert.ok(![...lanes,...root.userData.liugenRim.roads,...root.userData.liugenRim.fixtures,...root.userData.liugenNorth.roads,...root.userData.liugenNorth.fixtures,...root.userData.liugenWest.fixtures,...root.userData.liugenEast.fixtures,...root.userData.liugenEast.roads,...root.userData.liugenWest.roads].some(b=>overlaps(b.ring,q.ring)),q.kind+' '+[q.u,q.v]);
   assert.ok(!fixtures.slice(i+1).some(b=>overlaps(b.ring,q.ring)));
  }
  const p=createPavementSampler(scene,()=>0);
  for(const {name,eye:[x,y,z]} of liugenEdgeStops)if(y<3)assert.ok(!p.blocked(x,z,.31),name);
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
   for(const {u,v,x,z} of lanes){
    if(Math.abs(x-u)<Math.abs(z-v))walk(u+d,v,x+d,z);
    else walk(u,v+d,x,z+d);
   }
   for(const [u,v,x,z] of walks)walk(u+d,v,x+d,z);
   walk(-17,-200.49+d,-8,-200.51+d);
   walk(69.07+d,-153,69.07+d,-148.97);
   walk(5,-150.58+d,30,-150.58+d);
  }
  const meshes=root.children.filter(m=>m.userData.liugenEdgeCar);
  assert.equal(meshes.length,cars.length);
  assert.equal(cars.length,6);
  const camera=new T.PerspectiveCamera();
  site.update(camera,0);
  assert.ok(meshes.every(m=>!m.visible));
  const [x,z]=at(50,-183);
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
