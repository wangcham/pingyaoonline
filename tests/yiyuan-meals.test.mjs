import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {surveyedYiyuanShop,addYiyuanStationeryRow,yiyuanMealStops,yiyuanStationeryWorld as at} from '../dist/yiyuan-stationery-row.js';
import {campusCommerceStops} from '../dist/campus-commerce.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';

test('职中两间餐馆从人行道走到柜台，堂食区、选菜架、门口空调和立牌有碰撞',()=>{
 const prior=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),row=addYiyuanStationeryRow(scene);
  scene.updateMatrixWorld(true);
  const blocked=createAvatarClearance(row.records.map(r=>[r.ring,r.height,r.holes,r.holeHeights]),()=>0);
  const pavement=createPavementSampler(scene,()=>0);
  assert.deepEqual(row.root.userData.meals,{tables:9,bowls:7,trays:36});
  const art=row.root.getObjectByName('艺苑东街 · 实拍门牌');
  for(const [id,u,role] of [['B0JD4LLW9U',21.555,'noodles'],['B0JDPZTMGO',26.105,'spicy']]){
   const detail=row.details.get(id);
   assert.ok(detail.walkIn&&detail.estimatedDepth>10);
   assert.equal(detail.interiorPhoto,role==='spicy');
   assert.equal(surveyedYiyuanShop({id}).depth,detail.estimatedDepth);
   assert.ok(art.userData.panels.some(p=>p.kind===role&&p.lit));
   const view=campusCommerceStops.find(p=>p.id==='campus-shop-'+id);
   assert.ok(view&&Math.hypot(view.target[0]-detail.doorCenter[0],view.target[2]-detail.doorCenter[2])<.24);
   for(const offset of [-.237,0,.237]){
    let h=.315;
    for(let j=0;j<=244;j++){
     const v=8.391-j*.07,[x,z]=at(u+offset,v),y=pavement(x,z,h);
     assert.ok(y>=.29&&Math.abs(y-h)<.134,'step '+[u,offset,v,h,y]);
     assert.ok(!pavement.blocked(x,z,y),'fixture '+[u,offset,v]);
     for(const [dx,dz] of [[0,0],[.27,0],[-.27,0],[0,.27],[0,-.27]])
      assert.ok(!blocked(x+dx,y+1,z+dz),'door '+[u,offset,v]);
     h=y;
    }
   }
   const [x,z]=at(u,1.2),[tx,tz]=at(u,-9.53);
   const ray=new T.Raycaster(new T.Vector3(x,1.23,z),new T.Vector3(tx-x,0,tz-z).normalize(),.02,13);
   const hit=ray.intersectObject(row.root,true)[0];
   assert.ok(hit.distance>10.26&&hit.distance<10.44,'counter '+[u,hit.distance]);
   for(const [a,b] of [[u,-9.472],[u+1.291,-3.325],[u-1.265,-5.481],[u+1.34,-7.606],[23.81,-6.744]]){
    const [wx,wz]=at(a,b);
    assert.ok(blocked(wx,1.4,wz)||pavement.blocked(wx,wz,.39),'missing obstacle '+[a,b]);
   }
  }
  for(const [u,v] of [[19.94,-.614],[24.763,-.687],[27.706,-5.697]])assert.ok(pavement.blocked(...at(u,v),.39));
  assert.equal(yiyuanMealStops.length,20);
  for(const stop of yiyuanMealStops){
   assert.ok(campusCommerceStops.includes(stop));
   const [x,y,z]=stop.eye;
   if(y<3)assert.ok(!pavement.blocked(x,z,.389)&&!blocked(x,y,z),stop.name);
  }
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
