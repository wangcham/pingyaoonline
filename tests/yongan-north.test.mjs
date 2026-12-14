import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addYonganNorth,yonganNorthStops} from '../dist/yongan-north.js';
import {xiguanNamedShops,xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlap,buildingRoadClearance} from '../dist/road-clearance.js';
import {pointInRing} from '../dist/geography.js';
import {addXinhuaResidence} from '../dist/xinhua-residence.js';

test('永安北路两家橱窗沿用地图铺位，今度烘焙退到东南角，过街、沿街与进店路线通畅',()=>{
 const original=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addYonganNorth(scene,xiguanNamedShops),west=addXinhuaResidence(scene);
  scene.updateMatrixWorld(true);
  const xyz=(u,y,v)=>site.root.localToWorld(new T.Vector3(u,y,v));
  const world=ring=>ring.map(([u,v])=>{const p=xyz(u,0,v);return [p.x,p.z];});
  const {windows,fixtures,pads,bikes}=site.root.userData.block;
  assert.equal(windows.length,2);assert.equal(bikes.length,20);
  assert.equal(yonganNorthStops.length,12);
  for(const w of windows){
   const p=xiguanNamedShops.find(p=>p.name===w.name);
   assert.equal(p.buildingId,w.host);
   assert.ok(p.distance<9);
   assert.ok(site.root.getObjectByName(w.name+' · 永安北路'));
  }
  // Between the corner slab and the skewed road edge there used to be
  // small exposed wedges of the far-ground mesh, especially in the NE.
  for(const [x,z] of [[91,10.449],[102,10.31],[102,17.913],[113,9.546],[124,7.698],[114,17.35],[128,15.72]]){
   assert.ok(pads.some(r=>pointInRing(x,z,r)),[x,z].join(','));
  }
  const fixed=fixtures.concat(windows);
  for(const ring of pads.concat(fixed.map(p=>p.ring))){
   assert.ok(xiguanRoadClearance.clear(world(ring)),JSON.stringify(ring));
   assert.ok(buildingRoadClearance.clear(world(ring)),JSON.stringify(ring));
  }
  for(const [i,f] of fixed.entries()){
   const r=world(f.ring);
   assert.ok(!xiguanHostBuildings.some(b=>overlap(b.ring,r)),f.kind??f.name);
   assert.ok(!fixed.slice(i+1).some(g=>overlap(f.ring,g.ring)));
   assert.ok(!west.root.userData.walk.fixtures.some(g=>overlap(f.ring,g.ring)));
  }
  const bakery=fixtures.find(f=>f.kind==='bakery');
  assert.ok(bakery.ring.every(([x,z])=>x>111.5&&z>18));
  for(const [x,z,u,v] of [[74,9.363,101,9.363],[74,18.805,101,18.805],
   [103.885,-54,102.367,107],[112.952,-54,111.367,107],
   [133.47,13.03,133.47,31.313],[132.942,22.821,132.942,31.376],[134.02,22.821,134.02,31.376]]){
   for(const y of [.53,1.416,2.01]){
    const a=xyz(x,y,z),dir=xyz(u,y,v).sub(a);
    const ray=new T.Raycaster(a,dir.clone().normalize(),0,dir.length());
    const hits=ray.intersectObject(scene,true);
    assert.equal(hits.length,0,[x,y,z,hits[0]?.point.toArray()].join(','));
   }
  }
  const sign=site.root.getObjectByName('今度烘焙 · 上西关街');
  site.setNight(true);assert.ok(sign.material.emissiveIntensity>0);
  site.setNight(false);assert.equal(sign.material.emissiveIntensity,0);
  site.dispose();site.dispose();west.dispose();assert.equal(scene.children.length,0);
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
