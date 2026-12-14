import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {campusCommerceShops} from '../dist/campus-commerce-data.js';
import {addCampusCommerce} from '../dist/campus-commerce.js';
import {createWestLinkLayout} from '../dist/west-link-survey.js';
import {addSurveyDistrict} from '../dist/west-link-district.js';
import {isPastryRow} from '../dist/shuguang-pastry.js';
import {shuguangPastryStops} from '../dist/shuguang-dessert-court.js';

test('曙光西巷三间门面与二号楼山墙、铜色门扇、双开间橱窗及双层招牌',()=>{
 const original=globalThis.document,noop=()=>{},ctx=new Proxy({measureText:()=>({width:110})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),shops=campusCommerceShops.filter(p=>isPastryRow(p.id));
  const host=createWestLinkLayout().roofs.find(r=>r.id==='link-south-14');
  const block=addSurveyDistrict(scene,{name:'曙光西巷',layout:()=>({roofs:[host],omitted:[]}),
   openGround:[],alleys:[],roads:[],contains:()=>false,roadClear:()=>true,reserved:()=>false});
  const commerce=addCampusCommerce(scene,shops);
  scene.updateMatrixWorld(true);
  assert.equal(shops.length,3);
  assert.equal(shuguangPastryStops.length,12);
  const hit=(start,end)=>{
   const d=end.clone().sub(start);
   return new T.Raycaster(start,d.clone().normalize(),0,d.length()+.003).intersectObject(scene,true)[0];
  };
  const hasText=(a,b)=>assert.equal(hit(a,b)?.object.name,'校园周边店铺 · 实名门头');
  for(const p of shops){
   const front=commerce.root.userData.details.find(d=>d.id===p.id);
   assert.equal(front.hostId,host.id);
   assert.ok(front.facadePhotoReviewed&&!front.walkIn&&!front.interiorPhoto);
   const bronze=p.id==='B0FFJ1A74T',cake=p.id==='B0FFIP2A1C';
   const at=(u,y,v)=>new T.Vector3(p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle),p.base+y,p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle));
   const u=bronze?-.373:cake?-1.34:0;
   assert.deepEqual(front.doorCenter,at(u,0,0).toArray());
   assert.equal(front.goods,bronze?2:cake?28:0);
   const eye=i=>new T.Vector3(...shuguangPastryStops[i].eye);
   hasText(eye(bronze?1:cake?3:6),at(0,front.signHeight,0));
   if(cake)hasText(eye(7),at(-.455,10.667,0));
   if(!cake&&!bronze)hasText(eye(6),at(0,4.132,0));
   for(const x of cake?[u,-u]:[u]){
    for(const [v,h] of [[1.214,.304],[.871,.427]]){
     const step=hit(at(x,1.33,v),at(x,0,v));
     assert.ok(Math.abs(step.point.y-p.base-h)<.002);
    }
    for(const delta of [-.52,0,.52]){
     assert.equal(hit(at(x+delta,1.596,2.475),at(x+delta,1.596,.632)),undefined);
     assert.ok(hit(at(x+delta,1.596,.632),at(x+delta,1.596,0)));
    }
   }
  }
  // The district also renders unnamed infill for the same school.
  const records=commerce.root.userData.heightRecords;
  for(const p of shops)assert.ok(!records.some(r=>r.id==='campus-retail-'+p.id));
  assert.equal(block.root.userData.heightRecords.length,1);
  commerce.dispose();
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
