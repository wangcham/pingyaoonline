import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addCampusCommerce,campusCommerceStops} from '../dist/campus-commerce.js';
import {campusCommerceShops,campusCommerceInfill} from '../dist/campus-commerce-data.js';
import {cityRegionAt} from '../dist/city-plan-data.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {clearancePolygonsOverlap,createRoadClearance} from '../dist/road-clearance.js';
import {chunleiGrocerRole} from '../dist/chunlei-grocers.js';

test('职教艺墅东南门南排三店从南到北相连，琴行取同框实拍名，橱窗和人行前场通畅',()=>{
 const prev=globalThis.document,noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const all=[...campusCommerceShops,...campusCommerceInfill],row=all.filter(p=>['jiamei','piano','hongliang'].includes(chunleiGrocerRole(p.id))).sort((a,b)=>b.z-a.z);
  const [jiamei,piano,hongliang]=row;
  assert.deepEqual(row.map(p=>chunleiGrocerRole(p.id)),['jiamei','piano','hongliang']);
  assert.ok(piano.contextOnly&&piano.verifiedPhotoName&&campusCommerceStops.some(p=>p.name==='佳音钢琴'));
  assert.equal(piano.source,'https://store.is.autonavi.com/showpic/05320f01dd4a6ddb2d8b33cf80481520');
  assert.ok(all.some(p=>p.name.startsWith('半亩方塘')),'the independent restaurant POI stays in the catalogue');
  for(const id of ['context-B0KD4UWV1R--1-1','context-B0KD4UWV1R-1-1','context-B0KD4UWV1R-1-2'])assert.ok(!all.some(p=>p.id===id),'anonymous shells cannot occupy the driveway and parking apron');
  const scene=new T.Scene(),controller=addCampusCommerce(scene,[jiamei,hongliang]);scene.updateMatrixWorld(true);
  const meshes=[],signs=[],stickers=[];controller.root.traverse(m=>{if(!m.isMesh)return;meshes.push(m);if(m.name==='校园周边店铺 · 实名门头')signs.push(m);if(m.name==='春蕾路门窗商品字贴')stickers.push(m);});
  assert.equal(stickers.length,2);assert.ok(controller.root.getObjectByName('佳音钢琴橱窗木吉他'));
  for(const m of stickers)assert.ok(m.material.alphaTest>.4&&m.material.map.image.height===512);
  const dir=new T.Vector3(-Math.sin(jiamei.angle),0,-Math.cos(jiamei.angle)),road=createRoadClearance(citySurfaceRoads);
  const at=(p,u,y,v)=>new T.Vector3(p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle),p.base+y,p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle));
  for(const [i,p] of row.entries()){
   assert.equal(cityRegionAt(p.x,p.z),'E04');assert.equal(p.angle,jiamei.angle);assert.equal(p.levels,2);
   assert.ok(road.clear(p.ring)&&road.clear(p.apron));
   if(i)assert.ok(!clearancePolygonsOverlap(p.ring,row[i-1].ring)&&!clearancePolygonsOverlap(p.apron,row[i-1].apron));
   const fascia=new T.Raycaster(at(p,0,3.33,1),dir,.01,1.1).intersectObjects(signs,false)[0];assert.ok(fascia&&Math.abs(fascia.distance-.65)<.002);
   for(const u of [-.48,0,.48])assert.equal(new T.Raycaster(at(p,u,1.60,1.43),dir,.005,2.1).intersectObjects(meshes,false).length,0,'opening between swung glass leaves and boxed goods');
   for(const [v,h] of [[.75,.13],[1.7,.026],[4.1,.026],[6.52,.026]]){
    const hit=new T.Raycaster(at(p,0,.6,v),new T.Vector3(0,-1,0),0,.70).intersectObjects(meshes,false)[0];
    assert.ok(hit&&Math.abs(hit.point.y-p.base-h)<.002,'the low shared slab meets the open paved approach');
   }
  }
  controller.dispose();
 }finally{globalThis.document=prev;}
});
