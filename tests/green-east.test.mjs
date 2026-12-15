import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {greenGateWorld as at} from '../dist/green-estate.js';
import {greenEastStops} from '../dist/green-east.js';
import {addXiguanCorridor} from '../dist/xiguan-corridor.js';
import {xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {createPavementSampler} from '../dist/street-character.js';
import {indexBikeParking} from '../dist/bike-parking.js';

test('绿色都城东院九条院路、66处单元门、车库驿站与南门通道',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:120})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addXiguanCorridor(scene),{root}=site;
  scene.updateMatrixWorld(true);
  const {rows,facilities,pads,bikes}=root.userData.greenEast;
  assert.deepEqual(rows.map(r=>r.doors.length),[8,8,7,8,7,7,7,7,7]);
  assert.equal(pads.length,112);
  for(const ring of [...pads,...facilities.map(f=>f.ring)]){
   assert.ok(xiguanRoadClearance.clear(ring));
   assert.ok(!xiguanHostBuildings.some(b=>overlaps(b.ring,ring)));
  }
  for(const [i,f] of facilities.entries()){
   assert.ok(!facilities.slice(i+1).some(g=>overlaps(g.ring,f.ring)));
   assert.ok(!root.userData.paving.some(r=>overlaps(r,f.ring)));
   assert.ok(!root.userData.gardenBeds.some(r=>overlaps(r,f.ring)));
  }
  for(const [kind,count] of [['shed',9],['garden',70],['chess',9],['bins',13],['exercise',4],['pergola',4]]){
   assert.equal(facilities.filter(f=>f.kind===kind).length,count,kind);
  }
  const pavement=createPavementSampler(scene,()=>0),parking=indexBikeParking(scene);
  assert.equal(bikes.length,45);
  for(const {u,v} of bikes){
   const q=new T.Vector3(u,.222,v);
   assert.ok(parking.nearest(q)?.position.distanceTo(q)<.01);
  }
  function walk(u,v,x,z){
   let h=.223;const n=Math.ceil(Math.hypot(u-x,v-z)*10);
   for(let i=0;i<=n;i++){
    const q=at(u+(x-u)*i/n,v+(z-v)*i/n),y=pavement(...q,h);
    assert.ok(!pavement.blocked(...q,h),'blocked '+q);
    assert.ok(y>.17&&Math.abs(y-h)<.163,'step '+[...q,y,h]);h=y;
   }
  }
  for(const {x,front,back,lane,width,left,right,doors} of rows){
   pavement.prepare(...at(x,lane),width/2);
   for(const d of [-.28,0,.28]){
    for(const v of [lane,front+2.343,back-1.58])walk(left+.51,v+d,right-.51,v+d);
    for(const u of doors)walk(u+d,back-1.59,u+d,front+.937);
   }
  }
  for(const {name,eye:[x,y,z]} of greenEastStops)if(y<3)assert.ok(!pavement.blocked(x,z,.22),name);
  const {greenParcel,greenPassage}=root.userData;
  assert.equal(greenParcel.parcels,15);
  assert.equal(greenParcel.shopId,'xiguan-roof-9');
  for(const ring of [greenParcel.ring,...greenPassage]){
   assert.ok(!xiguanHostBuildings.some(b=>overlaps(b.ring,ring)));
   assert.ok(!facilities.some(b=>overlaps(b.ring,ring)));
  }
  const sign=root.getObjectByName('绿色都城驿站 · 菜 鸟 驿 站');
  const eye=new T.Vector3(...greenEastStops[5].eye);
  const ray=new T.Raycaster(eye,sign.getWorldPosition(new T.Vector3()).sub(eye).normalize(),0,10);
  assert.ok(ray.intersectObject(sign).length);
  for(const d of [-.28,0,.28]){
   walk(-6.67,-34.63+d,-10.66,-34.63+d);
   walk(-10.66+d,-34.63,-10.66+d,-68.25);
   walk(-10.66,-62.18+d,-3.6,-62.18+d);
   walk(-10.66,-68.25+d,-2,-68.25+d);
  }
  site.dispose();
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
