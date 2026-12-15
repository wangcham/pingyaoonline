import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addYonganNorth} from '../dist/yongan-north.js';
import {xiguanRowStops} from '../dist/xiguan-rows.js';
import {xiguanNamedShops,xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlap,buildingRoadClearance} from '../dist/road-clearance.js';
import {addXinhuaResidence} from '../dist/xinhua-residence.js';

test('上西关街东段临街铺位、五条楼间通道与场院设施避让建筑和道路',()=>{
 const original=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addYonganNorth(scene,xiguanNamedShops),west=addXinhuaResidence(scene);
  scene.updateMatrixWorld(true);
  const xyz=(u,y,v)=>site.root.localToWorld(new T.Vector3(u,y,v));
  const world=ring=>ring.map(([u,v])=>{const p=xyz(u,0,v);return [p.x,p.z];});
  const {fixtures,pads,bikes,lanes}=site.root.userData.rows;
  assert.equal(lanes.length,5);assert.ok(bikes.length>30);
  assert.equal(xiguanRowStops.length,13);
  assert.equal(fixtures.filter(f=>f.kind==='bin').length,20);
  assert.equal(fixtures.filter(f=>f.kind==='pingpong').length,2);
  assert.equal(fixtures.filter(f=>f.kind==='badminton').length,1);
  const shop=xiguanNamedShops.find(p=>p.name==='牛牛麻辣拌');
  assert.equal(shop.buildingId,'xiguan-roof-40');
  assert.ok(shop.distance<3);
  const sign=site.root.getObjectByName(shop.name+' · 上西关街');
  site.setNight(true);assert.ok(sign.material.emissiveIntensity>0);
  site.setNight(false);assert.equal(sign.material.emissiveIntensity,0);
  for(const ring of pads.concat(fixtures.map(p=>p.ring))){
   assert.ok(xiguanRoadClearance.clear(world(ring)),JSON.stringify(ring));
   assert.ok(buildingRoadClearance.clear(world(ring)),JSON.stringify(ring));
  }
  const {windows,fixtures:street}=site.root.userData.block;
  const neighbours=street.concat(windows,west.root.userData.walk.fixtures);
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
  site.dispose();site.dispose();west.dispose();assert.equal(scene.children.length,0);
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
