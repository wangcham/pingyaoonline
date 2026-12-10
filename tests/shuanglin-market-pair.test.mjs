import * as T from 'three';
import assert from 'node:assert/strict';
import test from 'node:test';
import {addCampusCommerce} from '../dist/campus-commerce.js';
import {campusCommerceShops} from '../dist/campus-commerce-data.js';
import {cityRegionAt} from '../dist/city-plan-data.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {createRoadClearance,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {isShuanglinMarket} from '../dist/shuanglin-market-pair.js';

test('文景商务楼北端两门头相接，醋坛、井盖、门台和西侧巷口位置可核对',()=>{
 const previous=globalThis.document,noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const pair=campusCommerceShops.filter(p=>isShuanglinMarket(p.id)).sort((a,b)=>a.x-b.x),[beef,kitchen]=pair;
  assert.deepEqual(pair.map(p=>p.id),['B0M6M7VGKP','B0MRHNBVJB']);assert.equal(beef.angle,kitchen.angle);
  assert.ok(!clearancePolygonsOverlap(beef.ring,kitchen.ring));assert.ok(!clearancePolygonsOverlap(beef.apron,kitchen.apron));
  const scene=new T.Scene(),controller=addCampusCommerce(scene,pair);scene.updateMatrixWorld(true);
  const surfaces=[],signs=[];controller.root.traverse(m=>{if(m.isMesh){surfaces.push(m);if(m.name==='校园周边店铺 · 实名门头')signs.push(m);}});
  const jars=controller.root.getObjectByName('冠云门口八只黑釉醋坛');
  assert.ok(jars.isInstancedMesh&&jars.count===8&&jars.material.roughness<.3);
  const up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0),road=createRoadClearance(citySurfaceRoads);
  const c=Math.cos(beef.angle),s=Math.sin(beef.angle),at=(p,u,y,v)=>new T.Vector3(p.x+c*u+s*v,p.base+y,p.z-s*u+c*v);
  for(const p of pair){
   assert.equal(cityRegionAt(p.x,p.z),'E03');assert.ok(road.clear(p.ring)&&road.clear(p.apron));
   for(const y of [2.77,3.65]){
    const h=new T.Raycaster(at(p,0,y,1),new T.Vector3(-s,0,-c),0,1.8).intersectObjects(signs,false)[0];
    assert.ok(h&&h.distance>.70&&h.distance<.73,'the upper sign and lintel board are separate visible surfaces');
   }
   for(const v of [.70,1.6,4.8]){
    const h=new T.Raycaster(at(p,0,1.5,v),down,0,1.55).intersectObjects(surfaces,false)[0];
    assert.ok(h&&Math.abs(h.point.y-p.base-(v<1?.168:.025))<.003,'a shallow threshold meets a paved public approach');
   }
   for(const u of [-.62,0,.62]){
    const hit=new T.Raycaster(at(p,u,1.2,1.35),new T.Vector3(-s,0,-c),0,1.19).intersectObjects(surfaces,false);
    assert.equal(hit.length,0,'keep jars and pilasters out of the entry strip');
   }
  }
  for(const v of [-1.0,.2,1.12]){
   const hit=new T.Raycaster(at(beef,beef.w/2+.42,.16,v),up,0,6).intersectObjects(surfaces,false);
   assert.equal(hit.length,0,'the side lane beyond the west corner must remain open');
  }
  const lid=new T.Raycaster(at(kitchen,kitchen.w*.27,.28,2),down,0,.30).intersectObjects(surfaces,false)[0];
  assert.ok(lid&&lid.point.y-kitchen.base>.03,'a round utility lid sits in the forecourt paving');
  controller.dispose();
 }finally{globalThis.document=previous;}
});
