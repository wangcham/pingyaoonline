import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addYonganNorth} from '../dist/yongan-north.js';
import {yonganSouthStops} from '../dist/yongan-south.js';
import {xiguanNamedShops,xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlap,buildingRoadClearance} from '../dist/road-clearance.js';
import {landPatch} from '../dist/open-land.js';

test('柳根街北肩、永安路人行道和支巷贯通，运动场和街具不压楼或道路',()=>{
 const original=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addYonganNorth(scene,xiguanNamedShops);
  scene.updateMatrixWorld(true);
  const xyz=(u,y,v)=>site.root.localToWorld(new T.Vector3(u,y,v));
  const world=ring=>ring.map(([u,v])=>{const p=xyz(u,0,v);return [p.x,p.z];});
  const {south,courts,rows,block,mercury}=site.root.userData;
  const {fixtures,pads,bikes,lanes}=south;
  assert.equal(lanes.length,11);assert.ok(bikes.length>100);
  assert.equal(yonganSouthStops.length,16);
  for(const [kind,count] of Object.entries({'cycle-shed':4,'street-sign':2,rail:10,track:1}))
   assert.equal(fixtures.filter(f=>f.kind===kind).length,count,kind);
  for(const ring of pads.concat(fixtures.map(p=>p.ring))){
   const r=world(ring);
   assert.ok(xiguanRoadClearance.clear(r),JSON.stringify(ring));
   assert.ok(buildingRoadClearance.clear(r),JSON.stringify(ring));
  }
  const neighbours=block.fixtures.concat(block.windows,rows.fixtures,courts.fixtures,mercury.fixtures);
  for(const [i,f] of fixtures.entries()){
   const r=world(f.ring);
   assert.ok(!xiguanHostBuildings.some(b=>overlap(b.ring,r)),f.kind);
   assert.ok(!fixtures.slice(i+1).concat(neighbours).some(g=>overlap(f.ring,g.ring)),JSON.stringify(f));
  }
  for(const [idx,[[x,z],[u,v]]] of lanes.entries()){
   const vertical=Math.abs(x-u)<Math.abs(v-z);
   const width=idx<2?.47:1;
   for(const offset of [-width,0,width])for(const y of [.54,1.43,2.018]){
    const p=(x,z)=>vertical?xyz(x+offset,y,z):xyz(x,y,z+offset);
    const a=p(x,z),dir=p(u,v).sub(a);
    const ray=new T.Raycaster(a,dir.clone().normalize(),0,dir.length());
    const hits=ray.intersectObject(scene,true);
    assert.equal(hits.length,0,[idx,y,offset,hits[0]&&site.root.worldToLocal(hits[0].point).toArray()].join(','));
   }
  }
  for(const [i,j] of [[-82,49],[-82,53],[-79,53],[-77,48],[-76,48],[-76,49],[-76,50],[-76,51]])
   assert.equal(landPatch(i,j),undefined);
  const top=(u,v)=>new T.Raycaster(xyz(u,6,v),new T.Vector3(0,-1,0)).intersectObject(scene,true)[0]?.point.y;
  assert.ok(Math.abs(top(216,300.4)-2.82)<.12);
  assert.ok(top(-20,322)>.2&&top(-20,322)<.3);
  site.dispose();assert.equal(scene.children.length,0);
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
