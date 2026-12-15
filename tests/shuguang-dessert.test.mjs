import {createAvatarClearance} from '../dist/street-character.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {campusCommerceShops} from '../dist/campus-commerce-data.js';
import {addCampusCommerce} from '../dist/campus-commerce.js';
import {isDessertRow,dessertProjection} from '../dist/shuguang-dessert-fronts.js';
import {shuguangDessertStops} from '../dist/shuguang-dessert-court.js';
import {addYonganNorth} from '../dist/yongan-north.js';
import {xiguanNamedShops,xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlap,buildingRoadClearance} from '../dist/road-clearance.js';

test('两组照片相邻商铺按顺序排列，五间室内可进出，楼间葡萄架和停车区让开通道',()=>{
 const original=globalThis.document,noop=()=>{},gradient=()=>({addColorStop:noop});
 const ctx=new Proxy({measureText:()=>({width:100}),createLinearGradient:gradient,createRadialGradient:gradient},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const shops=campusCommerceShops.filter(p=>isDessertRow(p.id)).map(dessertProjection);
  const scene=new T.Scene(),site=addYonganNorth(scene,xiguanNamedShops),commerce=addCampusCommerce(scene,shops);
  scene.updateMatrixWorld(true);
  const xyz=(u,y,v)=>site.root.localToWorld(new T.Vector3(u,y,v));
  const world=ring=>ring.map(([u,v])=>{const p=xyz(u,0,v);return [p.x,p.z];});
  const {yard,market,south,courts,rows,block,mercury,shuguangWest,dessert}=site.root.userData;
  const {fixtures,pads,bikes,lanes}=dessert;
  assert.equal(lanes.length,9);assert.ok(bikes.length>39);
  assert.equal(shuguangDessertStops.length,16);
  assert.equal(fixtures.filter(f=>f.kind==='trellis').length,1);
  assert.equal(shops.length,5);
  for(const p of shops){
   const detail=commerce.root.userData.details.find(d=>p.id===d.id);
   const at=(u,y,v)=>new T.Vector3(p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle),p.base+y,p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle));
   const cast=(u,y)=>{
    const from=at(u,y,5);
    return new T.Raycaster(from,at(u,y,0).sub(from).normalize(),0,6).intersectObject(scene,true)[0];
   };
   const door=p.id==='B0KDSSUWOH'?-1.27:0;
   assert.deepEqual(detail.doorCenter,at(door,0,0).toArray());
   assert.equal(detail.facadePhotoReviewed,true);
   assert.ok(cast(0,4.175).object.name.includes('实名门头'),p.name);
   const rec=commerce.root.userData.heightRecords.find(r=>r.id==='campus-retail-'+p.id);
   assert.ok(rec.holes.length>=2);
   const check=createAvatarClearance([[rec.ring,rec.height,rec.holes,rec.holeHeights]],()=>0);
   for(const v of [.02,-.36,-1.017]){
    const q=at(door,1.6,v);assert.equal(check(q.x,q.y,q.z),false,p.name);
    assert.equal(check(q.x,4.7,q.z),true);
   }
   for(const offset of [-.52,0,.52]){
    const a=at(door+offset,1.53,1.76),dir=at(door+offset,1.53,-.882).sub(a);
    assert.equal(new T.Raycaster(a,dir.clone().normalize(),0,dir.length()).intersectObject(scene,true).length,0,p.name);
   }
   assert.ok(Math.hypot(p.x-p.poiPosition[0],p.z-p.poiPosition[1])<34);
  }
  const pairs=[['B0JAFUCU2Q','B0JRL57MT5'],['B0KDSSUWOH','B0FFG4W3BC']];
  for(const ids of pairs){
   const [a,b]=ids.map(id=>shops.find(p=>p.id===id));
   const gap=Math.hypot(a.x-b.x,a.z-b.z)-(a.w+b.w)/2;
   assert.ok(!overlap(a.ring,b.ring)&&gap>0&&gap<.4&&a.z<b.z);
  }
  for(const ring of pads.concat(fixtures.map(p=>p.ring))){
   const r=world(ring);
   assert.ok(xiguanRoadClearance.clear(r),JSON.stringify(ring));
   assert.ok(buildingRoadClearance.clear(r),JSON.stringify(ring));
  }
  const neighbours=block.fixtures.concat(block.windows,rows.fixtures,courts.fixtures,mercury.fixtures,south.fixtures,market.fixtures,yard.fixtures,shuguangWest.fixtures);
  for(const [i,f] of fixtures.entries()){
   const r=world(f.ring);
   assert.ok(!xiguanHostBuildings.some(b=>overlap(b.ring,r)),f.kind);
   for(const p of shops)assert.ok(!overlap(p.apron,r)&&!(p.ring&&overlap(p.ring,r)),p.name+f.kind);
   assert.ok(!fixtures.slice(i+1).concat(neighbours).some(g=>overlap(f.ring,g.ring)),JSON.stringify(f));
  }
  for(const [idx,[[x,z],[u,v]]] of lanes.entries()){
   const vertical=Math.abs(x-u)<Math.abs(v-z);
   const width=idx===8?.47:1.06;
   for(const offset of [-width,0,width])for(const y of [.54,1.43,2.018]){
    const p=(x,z)=>vertical?xyz(x+offset,y,z):xyz(x,y,z+offset);
    const a=p(x,z),dir=p(u,v).sub(a);
    const ray=new T.Raycaster(a,dir.clone().normalize(),0,dir.length());
    const hits=ray.intersectObject(scene,true);
    assert.equal(hits.length,0,[idx,y,offset,hits[0]&&site.root.worldToLocal(hits[0].point).toArray()].join(','));
   }
  }
  site.dispose();commerce.dispose();assert.equal(scene.children.length,0);
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
