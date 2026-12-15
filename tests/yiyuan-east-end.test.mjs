import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {yiyuanStationeryWorld as at,yiyuanEndStops,addYiyuanStationeryRow} from '../dist/yiyuan-stationery-row.js';
import {campusCommerceStops} from '../dist/campus-commerce.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';
import {eastEndBays} from '../dist/yiyuan-east-end.js';

test('职中东巷两间餐馆可入店，招租铺关闭，电动车、盆栽和保温柜避开门前路线',()=>{
 const prior=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),row=addYiyuanStationeryRow(scene);
  scene.updateMatrixWorld(true);
  assert.deepEqual(eastEndBays.map(b=>b.id),['B0MUSDAGWC',undefined,'B0MRDD9A2A']);
  const pavement=createPavementSampler(scene,()=>0);
  const blocked=createAvatarClearance(row.records.map(p=>[p.ring,p.height,p.holes,p.holeHeights]),()=>0);
  const walk=(x,z,u,v)=>{
   const n=Math.ceil(Math.hypot(u-x,v-z)*15);
   let prev=pavement(...at(x,z),.358);
   for(let j=0;j<=n;j++){
    const a=x+(u-x)*j/n,b=z+(v-z)*j/n;
    const [wx,wz]=at(a,b),y=pavement(wx,wz,prev);
    assert.ok(y>.26&&Math.abs(y-prev)<.133,'step '+[a,b,y,prev]);
    assert.ok(!pavement.blocked(wx,wz,y),'fixture '+[a,b]);
    for(const [dx,dz] of [[0,0],[.27,0],[-.27,0],[0,.27],[0,-.27]])
     assert.ok(!blocked(wx+dx,y+1,wz+dz),'door '+[a,b]);
    prev=y;
   }
  };
  for(const p of eastEndBays.filter(b=>b.id)){
   const detail=row.details.get(p.id);
   assert.ok(detail.walkIn&&!detail.interiorPhoto&&detail.facadePhotoReviewed);
   const views=campusCommerceStops.filter(s=>s.id==='campus-shop-'+p.id);
   assert.equal(views.length,1);assert.ok(views[0].name.includes(p.name));
   const [x,,z]=detail.doorCenter;
   assert.ok(Math.hypot(views[0].target[0]-x,views[0].target[2]-z)<.62);
   const centre=(p.l+p.r)/2;
   for(const dx of [-.181,0,.181]){
    walk(p.door+dx,8.48,p.door+dx,-2.103);
    walk(p.door+dx,-2.103,centre+dx,-3.511);
    walk(centre+dx,-3.511,centre+dx,1.931-p.depth);
   }
   const [a,b]=at(p.door,-11);
   const ray=new T.Raycaster(new T.Vector3(x,1.224,z),new T.Vector3(a-x,0,b-z).normalize(),.013,11);
   const hit=ray.intersectObject(row.root,true)[0];
   assert.ok(hit&&Math.abs(hit.distance-(p.depth-2.166))<.043,[p.id,hit?.distance]);
  }
  for(const v of [1.873,2.41,4.68,6.971])walk(28.094,v,40.785,v);
  for(const x of [33.11,33.583,34.134])walk(x,5.471,x,-.112);
  for(const x of [32.171,33.562,35.11]){
   const [wx,wz]=at(x,-1.154);assert.ok(blocked(wx,1.35,wz));
  }
  for(const [x,z] of [[29.024,-.473],[31.216,-.473],[38.013,-.556],[38.525,.988]])
   assert.ok(pavement.blocked(...at(x,z),.374),[x,z]);
  assert.equal(yiyuanEndStops.length,22);
  for(const stop of yiyuanEndStops){
   assert.ok(campusCommerceStops.includes(stop));
   const [x,y,z]=stop.eye;
   if(y<3)assert.ok(!pavement.blocked(x,z,.38)&&!blocked(x,y,z),stop.name);
  }
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
