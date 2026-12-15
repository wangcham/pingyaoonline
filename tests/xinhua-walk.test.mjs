import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addXinhuaResidence,xinhuaWalkStops} from '../dist/xinhua-residence.js';
import {xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearanceRect,clearancePolygonsOverlap as overlap,buildingRoadClearance} from '../dist/road-clearance.js';
import {landPatch} from '../dist/open-land.js';

test('上西关街西5号两侧步道与三条院巷连通，街具、车棚和花池不占路或穿楼',()=>{
 const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})}),old=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const scene=new T.Scene();
 try{
  const site=addXinhuaResidence(scene);
  const {fixtures,pads,bins,scooters}=site.root.userData.walk;
  const xyz=(x,y,z)=>site.root.localToWorld(new T.Vector3(x,y,z));
  const world=ring=>ring.map(([x,z])=>{const p=xyz(x,0,z);return [p.x,p.z];});
  assert.equal(xinhuaWalkStops.length,12);
  assert.equal(bins.length,7);assert.equal(scooters.length,17);
  assert.equal(fixtures.filter(f=>f.kind==='tree').length,20);
  assert.equal(fixtures.filter(f=>f.kind==='arbor').length,2);
  for(const p of [...pads,...fixtures.map(f=>f.ring)]){
   assert.ok(xiguanRoadClearance.clear(world(p)),JSON.stringify(p));
   assert.ok(buildingRoadClearance.clear(world(p)),JSON.stringify(p));
  }
  const court=site.root.userData.court;
  const reserved=[...court.stalls,...court.beds.map(p=>clearanceRect(...p))];
  for(const [i,f] of fixtures.entries()){
   assert.ok(!xiguanHostBuildings.some(b=>overlap(b.ring,world(f.ring))),f.kind);
   assert.ok(!fixtures.slice(i+1).some(g=>overlap(f.ring,g.ring)),f.kind);
   assert.ok(!reserved.some(r=>overlap(f.ring,r)),f.kind);
  }
  for(const [i,j] of [[-90,38],[-89,38],[-85,37],[-84,37]])assert.equal(landPatch(i,j),undefined);
  for(const [x,z,u,v] of [[-78,9.36,75,9.36],[-67,18.805,75,18.805],[-66,36.887,74,36.887],
   [-1.574,4.17,-1.574,-8.78],[-1.574,-8.78,.461,-14.14],[.461,-14.14,.461,-21.013],[18.386,17.81,17.76,47.25]]){
   for(const y of [.46,1.32,1.85]){
    const a=xyz(x,y,z),dir=xyz(u,y,v).sub(a);
    const ray=new T.Raycaster(a,dir.clone().normalize(),0,dir.length());
    assert.equal(ray.intersectObject(site.root,true).length,0,[x,y,z].join(','));
   }
  }
  const lamps=[];
  scene.traverse(m=>{if(m.material?.userData.windowBrightness===1.5)lamps.push(m);});
  assert.equal(lamps.length,1);assert.equal(lamps[0].count,9);
  site.setNight(true);assert.ok(lamps[0].material.emissiveIntensity>0);
  site.setNight(false);assert.equal(lamps[0].material.emissiveIntensity,0);
  site.dispose();site.dispose();assert.equal(scene.children.length,0);
 }finally{if(old)globalThis.document=old;else delete globalThis.document;}
});
