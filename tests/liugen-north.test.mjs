import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {westNeighbourBlocks,westNeighbourRoadClearance as roads} from '../dist/west-neighbourhood-data.js';
import {createWestNeighbourhoodSteps} from '../dist/west-neighbourhood.js';
import {clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {liugenNorthStops} from '../dist/liugen-north.js';
import {liugenWestPoint as at} from '../dist/liugen-west.js';
import {createPavementSampler} from '../dist/street-character.js';

test('柳根花园北侧五栋住宅，游乐园留步行带，单元门连通楼间巷道',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),block=westNeighbourBlocks.find(b=>b.id==='C04-09');
  const it=createWestNeighbourhoodSteps(scene,block);
  let next=it.next();
  while(!next.done)next=it.next();
  const site=next.value,{root}=site;
  scene.updateMatrixWorld(true);
  const {rows,roads:lanes,walks,fixtures,cars}=root.userData.liugenNorth;
  assert.equal(rows.length,5);
  assert.equal(walks.length,28);
  assert.equal(lanes.length,10);
  for(const row of rows){
   const b=block.buildings.find(b=>b.id===row.id);
   assert.equal(b.frame,'overview');
   assert.equal(b.levels,6);
   const [x,z]=at(row.u,row.v);
   assert.ok(Math.hypot(x-b.x,z-b.z)<.001);
   assert.equal(row.doors.length,Math.round(b.w/11.5));
  }
  for(const [kind,n] of Object.entries({parking:4,garden:67,bins:14,light:30,seat:21,step:10,shelter:4,drying:2,slide:1,seesaw:2})){
   assert.equal(fixtures.filter(q=>q.kind===kind).length,n,kind);
  }
  const buildings=westNeighbourBlocks.flatMap(b=>b.buildings);
  for(const {ring} of [...lanes,...fixtures]){
   assert.ok(roads.clear(ring));
   assert.ok(!buildings.some(b=>overlaps(b.ring,ring)));
   assert.ok(!root.userData.gardenWalk.items.some(q=>overlaps(q.ring,ring)));
  }
  for(const [i,q] of fixtures.entries()){
   assert.ok(![...lanes,...root.userData.liugenWest.fixtures,...root.userData.liugenEast.fixtures,...root.userData.liugenEast.roads,...root.userData.liugenWest.roads].some(b=>overlaps(b.ring,q.ring)),q.kind+' '+[q.u,q.v]);
   assert.ok(!fixtures.slice(i+1).some(b=>overlaps(b.ring,q.ring)));
  }
  const p=createPavementSampler(scene,()=>0);
  for(const {name,eye:[x,y,z]} of liugenNorthStops)if(y<3)assert.ok(!p.blocked(x,z,.31),name);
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
   for(const {u,v,x,z} of lanes)if(x===u)walk(u+d,v,x+d,z);else walk(u,v+d,x,z+d);
   for(const [u,v,x,z] of walks)walk(u+d,v,x+d,z);
   walk(-27+d,-94,-27+d,-73);
   walk(58.45+d,-109,59.79+d,-86);
   walk(43.82+d,-121,43.82+d,-92);
   walk(61,-77.31+d,126,-77.31+d);
   walk(113.37+d,-156,113.37+d,-120);
   walk(96,-141.33+d,128,-141.33+d);
  }
  const meshes=root.children.filter(m=>m.userData.liugenNorthCar);
  assert.equal(meshes.length,cars.length);
  assert.equal(cars.length,4);
  const camera=new T.PerspectiveCamera();
  site.update(camera,0);
  assert.ok(meshes.every(m=>!m.visible));
  const [x,z]=at(50,-120);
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
