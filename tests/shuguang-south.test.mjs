import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addCampusCommerce,campusCommerceStops} from '../dist/campus-commerce.js';
import {campusCommerceShops} from '../dist/campus-commerce-data.js';
import {isSouthShop,southProjection} from '../dist/shuguang-south.js';
import {shuguangBarberStops,shuguangSouthStops,shuguangPengStops} from '../dist/shuguang-dessert-court.js';
import {addYonganCrossing} from '../dist/yongan-crossing.js';
import {addYonganNorth} from '../dist/yongan-north.js';
import {xiguanNamedShops} from '../dist/xiguan-corridor-layout.js';
import {createWestLinkLayout} from '../dist/west-link-survey.js';
import {addSurveyDistrict} from '../dist/west-link-district.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';
import {landscapeWalkingHeight} from '../dist/moat-terrain.js';
import {clearancePolygonsOverlap as overlap} from '../dist/road-clearance.js';

test('曙光西街十二家铺面沿两栋住宅首层入内，柜台与停车区避让步行路线',()=>{
 const prev=globalThis.document,noop=()=>{},ctx=new Proxy({measureText:()=>({width:110})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),shops=campusCommerceShops.filter(p=>isSouthShop(p.id)).map(southProjection).filter(p=>p.hostId==='link-south-46').sort((a,b)=>a.x-b.x);
  const roofs=createWestLinkLayout().roofs.filter(r=>['link-south-46','link-south-50'].includes(r.id));
  const host=roofs.find(r=>r.id==='link-south-46');
  const east=campusCommerceShops.filter(p=>isSouthShop(p.id)).map(southProjection).filter(p=>p.hostId==='link-south-50').sort((a,b)=>a.x-b.x);
  addSurveyDistrict(scene,{name:'曙光南楼',layout:()=>({roofs,omitted:[]}),openGround:[],alleys:[],roads:[],contains:()=>false,roadClear:()=>true,reserved:()=>false});
  const site=addYonganNorth(scene,xiguanNamedShops);
  addYonganCrossing(scene);
  const near=campusCommerceShops.map(southProjection).filter(p=>roofs.some(r=>r.id===p.hostId));
  const commerce=addCampusCommerce(scene,near);
  scene.updateMatrixWorld(true);
  const records=collectBuildingRecords(scene);
  const solid=createAvatarClearance(records.map(r=>[r.ring??r.footprint,r.height,r.holes,r.holeHeights]),landscapeWalkingHeight);
  const pave=createPavementSampler(scene,landscapeWalkingHeight);
  const point=(u,y,v)=>site.root.localToWorld(new T.Vector3(u,y,v));
  const first=(a,b)=>{
   const dir=b.clone().sub(a);
   return new T.Raycaster(a,dir.clone().normalize(),.001,dir.length()).intersectObject(scene,true)[0];
  };
  assert.deepEqual(east.map(p=>p.id),['B0FFK0ZIZX','B0LAJZIISC','B0FFFY55DZ','B0JUV6ZN4X']);
  for(const [i,p] of east.entries()){
   assert.ok(p.offsetMetres<23&&p.southRow&&!p.newBuilding);
   if(i)assert.ok(Math.abs(Math.hypot(p.x-east[i-1].x,p.z-east[i-1].z)-11.6)<.001);
  }
  assert.equal(shuguangPengStops.length,20);
  assert.deepEqual(records.find(p=>p.id==='link-south-50').holeHeights,Array(4).fill(4.2));
  for(const [key,count] of [['gate',2],['cargo-bike',1],['bollard',5],['wheelie-bin',2]])
   assert.equal(site.root.userData.dessert.fixtures.filter(f=>f.kind===key).length,count);
  assert.equal(shops.length,8);
  assert.deepEqual(shops.slice(3).map(s=>s.id),['B0G21XDBJ0','B0MAZ7E7VR','B0K6KSXANE','B0GR1X11ZN','B0JD0AZL4E']);
  assert.equal(shuguangBarberStops.length,20);
  assert.equal(site.root.userData.dessert.fixtures.filter(f=>f.kind==='tent-post').length,4);
  for(const [i,p] of shops.entries()){
   assert.equal(southProjection(p),p);
   assert.ok(!p.newBuilding&&p.offsetMetres<34&&p.hostId===host.id);
   if(i)assert.ok(Math.abs(Math.hypot(p.x-shops[i-1].x,p.z-shops[i-1].z)-5.03)<.001);
  }
  assert.equal(shuguangSouthStops.length,16);
  assert.deepEqual(records.find(p=>p.id===host.id).holeHeights,Array(9).fill(4.2));
  for(const f of site.root.userData.dessert.fixtures){
   const ring=f.ring.map(([u,v])=>{const q=point(u,0,v);return [q.x,q.z];});
   for(const p of near)assert.ok(!overlap(ring,p.apron)&&(!p.ring||!overlap(ring,p.ring)),p.name+f.kind);
  }
  for(const p of [...shops,...east]){
   const detail=commerce.root.userData.details.find(q=>q.id===p.id);
   assert.ok(detail.walkIn&&detail.facadePhotoReviewed&&detail.estimatedInterior);
   assert.equal(detail.interiorPhoto,['B0I25UD8C8','B0FFFY55DZ'].includes(p.id));
   const at=(u,y,v)=>new T.Vector3(p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle),p.base+y,p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle));
   const stop=campusCommerceStops.find(s=>s.id==='campus-shop-'+p.id);
   assert.ok(!solid(...stop.eye));
   assert.equal(first(new T.Vector3(...stop.eye),at(0,3.61,0))?.object.name,'校园周边店铺 · 实名门头',p.name);
   for(const u of [-.34,0,.34]){
    let feet=.23;
    for(let i=0;i<=88;i++){
     const v=4.4-i*.104,q=at(u,1.68,v),next=pave(q.x,q.z,feet);
     assert.ok(Math.abs(next-feet)<.127&&next>=(east.includes(p)?.175:.181)&&next<=.36,[p.name,u,v,feet,next].join());
     assert.ok(!pave.blocked(q.x,q.z,next),[p.name,u,v].join());
     for(const [x,z] of [[0,0],[.27,0],[-.27,0],[0,.27],[0,-.27]])assert.ok(!solid(q.x+x,next+1,q.z+z));
     feet=next;
    }
    assert.equal(first(at(u,1.46,4.402),at(u,1.46,-4.752))?.object.name,undefined);
   }
   for(const pos of [[0,4.6,-2.4],[0,1.53,-5.5],[1.5,1.53,-.411]]){
    const q=at(...pos);assert.ok(solid(q.x,q.y,q.z));
   }
   if(p.id==='B0LAJZIISC'){
    const dish=first(at(-1.839,1.81,-1.941),at(-1.839,.62,-1.941));
    assert.ok(dish.point.y>1.34&&dish.point.y<1.47);
   }
   if(p.id==='B0FFK0ZIZX'){
    const water=first(at(-2.418,1.644,.542),at(-2.418,.479,.542));
    assert.ok(water.point.y>.938&&water.point.y<1.036);
   }
   if(p.id==='B0JD0AZL4E'){
    const eggs=first(at(-1.682,2.182,.607),at(-1.682,1.41,.607));
    assert.ok(eggs.point.y>1.696&&eggs.point.y<1.798);
   }
   if(p.id==='B0K6KSXANE'){
    const seat=first(at(1.256,1.673,-2.068),at(1.256,.46,-2.068));
    assert.ok(seat.point.y>.963&&seat.point.y<1.033);
   }
   if(p.id==='B0I25UD8C8'){
    const chest=first(at(-1.68,2,-1.915),at(-1.68,.421,-1.915));
    const basket=first(at(2.207,1.132,.607),at(2.207,.324,.607));
    assert.ok(chest.point.y>1.27&&chest.point.y<1.43);
    assert.ok(basket.point.y>.765&&basket.point.y<.818);
   }
  }
  for(const y of [.563,1.24,1.86])for(const shift of [-1,0,1]){
   for(const [x,z,u,v] of [[213.791,884.479,268.901,885.361],[211.519,915.014,269.145,915.969]]){
    const hit=first(point(x,y,z+shift),point(u,y,v+shift));
    assert.ok(!hit,hit&&site.root.worldToLocal(hit.point).toArray().join());
   }
   assert.equal(first(point(203.331+shift,y,883.514),point(202.216+shift,y,923.581))?.object.name,undefined);
   assert.equal(first(point(149.906+shift,y,891.162),point(149.906+shift,y,895.273))?.object.name,undefined);
   assert.equal(first(point(144.302,y,895.72+shift),point(193.021,y,896.52+shift))?.object.name,undefined);
  }
  site.dispose();commerce.dispose();
 }finally{if(prev)globalThis.document=prev;else delete globalThis.document;}
});
