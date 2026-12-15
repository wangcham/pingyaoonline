import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {campusCommerceShops} from '../dist/campus-commerce-data.js';
import {addCampusCommerce} from '../dist/campus-commerce.js';
import {isShuguangWestShop} from '../dist/shuguang-west-fronts.js';
import {shuguangWestStops} from '../dist/shuguang-west-court.js';
import {addYonganNorth} from '../dist/yongan-north.js';
import {xiguanNamedShops,xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlap,buildingRoadClearance} from '../dist/road-clearance.js';

test('同楼羊奶店、眼镜店保持各自朝向和门阶，小杜土豆保留估计外观与投影位置',()=>{
 const original=globalThis.document,noop=()=>{},gradient=()=>({addColorStop:noop});
 const ctx=new Proxy({measureText:()=>({width:100}),createLinearGradient:gradient,createRadialGradient:gradient},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const shops=campusCommerceShops.filter(p=>isShuguangWestShop(p.id));
  const scene=new T.Scene(),site=addYonganNorth(scene,xiguanNamedShops),commerce=addCampusCommerce(scene,shops);
  scene.updateMatrixWorld(true);
  const xyz=(u,y,v)=>site.root.localToWorld(new T.Vector3(u,y,v));
  const world=ring=>ring.map(([u,v])=>{const p=xyz(u,0,v);return [p.x,p.z];});
  const {yard,market,south,courts,rows,block,mercury,shuguangWest}=site.root.userData;
  const {fixtures,pads,bikes,lanes}=shuguangWest;
  assert.equal(lanes.length,8);assert.ok(bikes.length>39);
  assert.equal(shuguangWestStops.length,16);
  assert.equal(fixtures.filter(f=>f.kind==='winter-bike').length,4);
  assert.equal(shops.length,3);
  for(const p of shops){
   const detail=commerce.root.userData.details.find(d=>p.id===d.id);
   const at=(u,y,v)=>new T.Vector3(p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle),p.base+y,p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle));
   const cast=(u,y)=>{
    const from=at(u,y,5);
    return new T.Raycaster(from,at(u,y,0).sub(from).normalize(),0,6).intersectObject(scene,true)[0];
   };
   assert.deepEqual(detail.doorCenter,at(0,0,0).toArray());
   const photo=p.id!=='B0MAKLNZOO';
   assert.equal(detail.facadePhotoReviewed,photo);
   const sign=cast(0,photo?4.08:3.301);
   assert.ok(sign.object.name.includes('实名门头'),p.name);
   if(photo){
    assert.equal(p.hostId,'link-south-13');
    for(const [v,h] of [[1.216,.2345],[.829,.3715]]){
     const top=new T.Raycaster(at(0,1,v),new T.Vector3(0,-1,0),0,1).intersectObject(scene,true)[0].point.y;
     assert.ok(Math.abs(top-p.base-h)<.002,p.name);
    }
    if(p.id==='B0FFJT3A0P')assert.ok(cast(0,3.054).object.name.includes('实名门头'));
    else assert.equal(detail.goods,0);
   }else assert.ok(detail.goods>50);
  }
  for(const ring of pads.concat(fixtures.map(p=>p.ring))){
   const r=world(ring);
   assert.ok(xiguanRoadClearance.clear(r),JSON.stringify(ring));
   assert.ok(buildingRoadClearance.clear(r),JSON.stringify(ring));
  }
  const neighbours=block.fixtures.concat(block.windows,rows.fixtures,courts.fixtures,mercury.fixtures,south.fixtures,market.fixtures,yard.fixtures);
  for(const [i,f] of fixtures.entries()){
   const r=world(f.ring);
   assert.ok(!xiguanHostBuildings.some(b=>overlap(b.ring,r)),f.kind);
   for(const p of shops)assert.ok(!overlap(p.apron,r)&&!(p.ring&&overlap(p.ring,r)),p.name+f.kind);
   assert.ok(!fixtures.slice(i+1).concat(neighbours).some(g=>overlap(f.ring,g.ring)),JSON.stringify(f));
  }
  for(const [idx,[[x,z],[u,v]]] of lanes.entries()){
   const vertical=Math.abs(x-u)<Math.abs(v-z);
   const width=idx>=6?.47:1.06;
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
