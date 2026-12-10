import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {campusCommerceShops,campusCommerceInfill} from '../dist/campus-commerce-data.js';
import {addCampusCommerce} from '../dist/campus-commerce.js';
import {chunleiNoodleId,isChunleiFlank} from '../dist/chunlei-noodle-front.js';
import {buildingRoadClearance} from '../dist/road-clearance.js';
import {cityRegionAt} from '../dist/city-plan-data.js';

test('春蕾路羊肉面店保留二层双招牌、低门槛、向内开启的门与两侧连续街面',()=>{
 const previous=globalThis.document,noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const p=campusCommerceShops.find(p=>p.id===chunleiNoodleId),flanks=campusCommerceInfill.filter(q=>isChunleiFlank(q.id));
  assert.equal(cityRegionAt(p.x,p.z),'E04');
  assert.equal(flanks.length,2);
  for(const shop of [p,...flanks]){assert.equal(shop.levels,2);assert.ok(buildingRoadClearance.clear(shop.ring)&&buildingRoadClearance.clear(shop.apron));}
  const scene=new T.Scene(),controller=addCampusCommerce(scene,[p]);scene.updateMatrixWorld(true);
  const data=controller.root.userData,detail=data.details.find(d=>d.id===p.id);
  assert.equal(detail.outdoorAC,3);assert.equal(detail.lanterns,2);
  assert.equal(data.heightRecords.find(r=>r.id==='campus-retail-'+p.id).height,6.85);
  const s=Math.sin(p.angle),c=Math.cos(p.angle),at=(u,y,v)=>new T.Vector3(p.x+c*u+s*v,p.base+y,p.z-s*u+c*v);
  function hit(u,y,v,max,meshes){
   return new T.Raycaster(at(u,y,v),new T.Vector3(-s,0,-c),.002,max).intersectObjects(meshes,false)[0];
  }
  const signs=[],surfaces=[];controller.root.traverse(o=>{if(!o.isMesh)return;surfaces.push(o);if(o.name==='校园周边店铺 · 实名门头')signs.push(o);});
  for(const [y,depth] of [[3.63,.392],[6.68,.392],[5.23,.265]]){
   const h=hit(0,y,1.15,1.5,signs);assert.ok(h&&Math.abs(1.15-h.distance-depth)<.001,'the two signs and upper landscape are three independent visible planes');
  }
  for(const u of [-.62,0,.62])assert.equal(hit(u,1.6,1.32,2.45,surfaces),undefined,'no template wall or fitting may block the open vestibule');
  assert.ok(hit(0,1.6,-1.1,.3,surfaces),'inner screen remains visible from the street');
  for(const [u,v] of [[0,.08],[0,.75],[-1,.55]]){
   const h=new T.Raycaster(at(u,.5,v),new T.Vector3(0,-1,0),0,.6).intersectObjects(surfaces,false)[0];
   assert.ok(h&&h.point.y-p.base<=.13,'low threshold and paving');
  }
  controller.dispose();
 }finally{globalThis.document=previous;}
});
