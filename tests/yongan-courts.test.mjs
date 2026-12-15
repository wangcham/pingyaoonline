import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addYonganNorth} from '../dist/yongan-north.js';
import {southCourtStops} from '../dist/yongan-courts.js';
import {xiguanNamedShops,xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlap,buildingRoadClearance} from '../dist/road-clearance.js';
import {landPatch} from '../dist/open-land.js';

test('永安北路南侧四组院落保留楼间通道，活动场和棋亭不占楼、支巷或其他街具',()=>{
 const original=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addYonganNorth(scene,xiguanNamedShops);
  scene.updateMatrixWorld(true);
  const xyz=(u,y,v)=>site.root.localToWorld(new T.Vector3(u,y,v));
  const world=ring=>ring.map(([u,v])=>{const p=xyz(u,0,v);return [p.x,p.z];});
  const {courts,rows,block}=site.root.userData;
  const {fixtures,pads,bikes,lanes}=courts;
  assert.equal(lanes.length,16);assert.ok(bikes.length>40);
  assert.equal(southCourtStops.length,13);
  for(const kind of ['bin','plot','rack','court','pergola','bench','scooters','lamp','cars'])
   assert.ok(fixtures.some(f=>f.kind===kind),kind);
  for(const ring of pads.concat(fixtures.map(p=>p.ring))){
   const r=world(ring);
   assert.ok(xiguanRoadClearance.clear(r),JSON.stringify(ring));
   assert.ok(buildingRoadClearance.clear(r),JSON.stringify(ring));
  }
  const neighbours=block.fixtures.concat(block.windows,rows.fixtures);
  for(const [i,f] of fixtures.entries()){
   const r=world(f.ring);
   assert.ok(!xiguanHostBuildings.some(b=>overlap(b.ring,r)),f.kind);
   assert.ok(!fixtures.slice(i+1).concat(neighbours).some(g=>overlap(f.ring,g.ring)),JSON.stringify(f));
  }
  for(const [[x,z],[u,v]] of lanes){
   for(const offset of [-1,0,1])for(const y of [.53,1.416,2.01]){
    const a=xyz(x,y,z+offset),dir=xyz(u,y,v+offset).sub(a);
    const ray=new T.Raycaster(a,dir.clone().normalize(),0,dir.length());
    const hits=ray.intersectObject(scene,true);
    assert.equal(hits.length,0,[x,y,z,offset,hits[0]?.point.toArray()].join(','));
   }
  }
  // Generic infill should not produce buildings or trees on the playing surface.
  for(const [i,j] of [[-83,43],[-77,43],[-77,44],[-77,45],[-77,46],[-77,47],[-76,46],[-76,47]])
   assert.equal(landPatch(i,j),undefined);
  const down=(u,v)=>new T.Raycaster(xyz(u,5,v),new T.Vector3(0,-1,0)).intersectObject(scene,true)[0]?.point.y;
  for(const k of [-1,1]){
   const rim=162.334+12.425*k;
   assert.ok(down(216.6,rim)<.27);
   assert.ok(Math.abs(down(216.6+.227,rim)-3.29)<.02);
  }
  site.dispose();assert.equal(scene.children.length,0);
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
