import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {campusCommerceShops} from '../dist/campus-commerce-data.js';
import {addCampusCommerce,campusCommerceStops} from '../dist/campus-commerce.js';
import {isAgencyRow,agencyProjection} from '../dist/shuguang-agency.js';
import {westLinkRoofs,linkRoofRing,createWestLinkLayout} from '../dist/west-link-survey.js';
import {shuguangAgencyStops,shuguangTeaStops,shuguangNoodleStops,shuguangSoupStops} from '../dist/shuguang-dessert-court.js';
import {addYonganNorth} from '../dist/yongan-north.js';
import {xiguanNamedShops,xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlap,buildingRoadClearance} from '../dist/road-clearance.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';
import {landscapeWalkingHeight} from '../dist/moat-terrain.js';

test('曙光小区西门十四家可进商铺与一间卷帘门面、店内步行通道、车棚及巷口',()=>{
 const original=globalThis.document,noop=()=>{},gradient=()=>({addColorStop:noop});
 const ctx=new Proxy({measureText:()=>({width:100}),createLinearGradient:gradient,createRadialGradient:gradient},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const raw=campusCommerceShops.filter(p=>isAgencyRow(p.id));
  const scene=new T.Scene(),site=addYonganNorth(scene,xiguanNamedShops),commerce=addCampusCommerce(scene,raw);
  scene.updateMatrixWorld(true);
  const {shops,details,heightRecords}=commerce.root.userData;
  assert.deepEqual([...shops].sort((a,b)=>a.z-b.z).map(s=>s.id),['B0FFI8CU8O','B0KB1UBJDC','B0H0GHEQER','B0FFKMWY03','B0JGXLAQMH','B0MG4OYV0Q','B0G0SO3PH1','B0FFICI54B','B0I25UGZSK','B0LG4L8VJA','B0J6DHENFX','B0J095WLHO','B0G0P9HEW1','B0HKVS81CG']);
  assert.equal(shuguangAgencyStops.length,16);
  assert.equal(shuguangTeaStops.length,16);
  assert.equal(shuguangNoodleStops.length,16);
  assert.equal(shuguangSoupStops.length,16);
  assert.equal(site.root.userData.dessert.fixtures.filter(f=>f.kind==='tricycle').length,1);
  for(const [id,trim] of [['link-south-43',6.711],['link-south-44',5.944],['link-south-45',3.883]]){
   const host=createWestLinkLayout().roofs.find(b=>b.id===id);
   const base=westLinkRoofs.find(b=>b.id===host.id);
   for(const i of [1,2])assert.ok(Math.hypot(...linkRoofRing(base)[i].map((v,j)=>v-host.ring[i][j]))<1e-6);
   assert.ok(Math.abs(base.w-host.w-trim)<.001);
  }
  const clinic=heightRecords.find(b=>b.id==='shuguang-clinic-shutter');
  assert.ok(clinic&&!clinic.holes);
  const front=[...shops,{...clinic,x:clinic.x+Math.sin(clinic.angle)*3.75,z:clinic.z+Math.cos(clinic.angle)*3.75}].sort((a,b)=>a.z-b.z);
  assert.equal(front[6].id,clinic.id);
  assert.equal(site.root.userData.dessert.fixtures.filter(f=>f.kind==='exercise').length,1);
  for(const p of shops)assert.ok(!overlap(clinic.ring,p.ring)&&!overlap(clinic.ring,p.apron));
  for(let i=1;i<front.length;i++){
   const a=front[i-1],b=front[i];
   assert.ok(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-(['B0J095WLHO','B0G0P9HEW1'].includes(b.id)?13.56:6.78))<.001);
   assert.equal(a.angle,b.angle);
  }
  const courier=campusCommerceShops.find(p=>p.id==='B0MA11GIS6');
  const point=(x,y,z)=>site.root.localToWorld(new T.Vector3(x,y,z));
  const first=(a,b)=>{
   const dir=b.clone().sub(a);
   return new T.Raycaster(a,dir.clone().normalize(),0,dir.length()).intersectObject(scene,true)[0];
  };
  const solid=createAvatarClearance(heightRecords.map(r=>[r.ring,r.height,r.holes,r.holeHeights]),landscapeWalkingHeight);
  const pave=createPavementSampler(scene,landscapeWalkingHeight);
  assert.ok(solid(clinic.x,1.8,clinic.z));
  const view=shuguangNoodleStops[0],board=first(new T.Vector3(...view.eye),new T.Vector3(front[6].x,4.03,front[6].z));
  assert.equal(board?.object.name,'校园周边店铺 · 实名门头');
  for(const f of site.root.userData.dessert.fixtures){
   const world=f.ring.map(([x,z])=>{const v=point(x,0,z);return [v.x,v.z];});
   assert.ok(!overlap(world,courier.ring)&&!overlap(world,courier.apron),f.kind);
  }
  for(const p of shops){
   assert.equal(p,agencyProjection(p));assert.ok(!raw.find(q=>q.id===p.id).agencyRow);
   assert.ok(p.offsetMetres<34);assert.equal(p.levels,1);
   for(const ring of [p.ring,p.apron]){
    assert.ok(xiguanRoadClearance.clear(ring)&&buildingRoadClearance.clear(ring));
    assert.ok(!xiguanHostBuildings.some(h=>overlap(h.ring,ring)));
    for(const f of site.root.userData.dessert.fixtures){
     const world=f.ring.map(([x,z])=>{const v=point(x,0,z);return [v.x,v.z];});
     assert.ok(!overlap(world,ring),p.id+f.kind);
    }
   }
   const detail=details.find(d=>d.id===p.id);
   assert.ok(detail.walkIn&&detail.doorWidth>1.4);
   assert.equal(detail.facadePhotoReviewed,!['B0G0SO3PH1','B0J095WLHO'].includes(p.id));
   assert.equal(detail.interiorPhoto,['B0H0GHEQER','B0J6DHENFX','B0J095WLHO'].includes(p.id));
   const at=(u,y,v)=>new T.Vector3(p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle),p.base+y,p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle));
   if(p.id==='B0J095WLHO'){
    const bin=first(at(-1.218,1.395,-3.017),at(-1.218,.21,-3.017));
    assert.ok(bin.point.y>.685&&bin.point.y<.821);
   }
   if(p.id==='B0J6DHENFX'){
    // Exercise the shelf, bin and serving on the left table at full scale.
    const tabletop=first(at(-2.039,2,-1.997),at(-2.039,.6,-1.997));
    assert.ok(tabletop.point.y>1.21&&tabletop.point.y<1.37);
    const bin=first(at(-1.208,1.1,-3.128),at(-1.208,.15,-3.128));
    assert.ok(bin.point.y>.69&&bin.point.y<.76);
    const fridge=first(at(-2.12,2.86,-6.514),at(-2.12,2,-6.514));
    assert.ok(fridge.point.y>2.72&&fridge.point.y<2.81);
   }
   if(p.id==='B0I25UGZSK'){
    const bin=first(at(2.64,1.55,.783),at(2.64,.812,.783));
    assert.ok(bin.point.y>1.19&&bin.point.y<1.28);
    const awning=first(at(0,3.188,.74),at(0,2.511,.74));
    assert.ok(awning.point.y>2.94&&awning.point.y<3.06);
   }
   const stop=campusCommerceStops.find(s=>s.id==='campus-shop-'+p.id);
   assert.deepEqual(stop.target,[p.x,2.2,p.z]);
   const sign=first(new T.Vector3(...stop.eye),at(0,3.88,0));
   assert.equal(sign?.object.name,'校园周边店铺 · 实名门头');
   for(const u of [-.36,0,.36]){
    let floor=.17;
    for(let step=0;step<=70;step++){
     const v=1.81-step*.1,q=at(u,1.57,v),next=pave(q.x,q.z,floor);
     assert.ok(Math.abs(next-floor)<.139&&next<.3,[p.name,u,v,floor,next].join(','));
     assert.ok(!solid(q.x,q.y,q.z)&&!pave.blocked(q.x,q.z,next),[p.name,u,v].join(','));
     floor=next;
    }
    assert.equal(first(at(u,1.422,2.216),at(u,1.422,-5.386)),undefined);
   }
   const ceiling=at(0,3.57,-2),back=at(0,1.57,-7.415);
   assert.ok(solid(ceiling.x,ceiling.y,ceiling.z)&&solid(back.x,back.y,back.z));
  }
  for(const [x,z,u,v] of [[122.32,740.532,141.136,742.138],[140.782,741.305,140.259,763.573],
   [140.2,754.615,195.639,755.54],[143.9,762.884,195.604,763.711],
   [139.131,791.13,196.137,792.062],[119.036,764.493,118.407,798.431],
   [123.048,763.376,122.378,797.757],[118.407,798.421,117.737,833.037],
   [122.378,797.734,121.716,833.063],[138.227,824.42,195.354,825.365],
   [117.737,833.037,117.21,860.68],[121.716,833.063,121.193,860.85],
   [136.532,859.539,194.14,859.874]]){
   for(const y of [.51,1.412,2.025])for(const shift of [-1,0,1]){
    const a=Math.abs(x-u)<2?shift:0,b=a?0:shift;
    const hit=first(point(x+a,y,z+b),point(u+a,y,v+b));
    assert.equal(hit?.object.name,undefined,[x,z,y,shift,hit&&site.root.worldToLocal(hit.point).toArray()].join(','));
   }
  }
  for(const x of [158.473,161.192])for(const direction of [-1,1]){
   const z=830.115+direction*.795;
   const disc=first(point(x,1,z),point(x,.281,z));
   assert.ok(disc.point.y>.57&&disc.point.y<.62);
  }
  for(const x of [149.518,165.883,182.768]){
   const top=first(point(x,4,748.816),point(x,1.96,748.816));
   assert.ok(top&&top.point.y>2.6);
  }
  site.dispose();commerce.dispose();assert.equal(scene.children.length,0);
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
