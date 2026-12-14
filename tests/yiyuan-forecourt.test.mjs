import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {indexBikeParking} from '../dist/bike-parking.js';
import {schoolStreetFixtures} from '../dist/school-street-layout.js';
import {clearanceRect,clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {createPavementSampler} from '../dist/street-character.js';
import {campusCommerceStops} from '../dist/campus-commerce.js';
import {forecourtBikes} from '../dist/yiyuan-forecourt.js';
import * as street from '../dist/yiyuan-stationery-row.js';

test('艺苑东街树篱和电动车让出各间店门，车辆可取还，标识和取景点可用',()=>{
 const prior=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),{root}=street.addYiyuanStationeryRow(scene),at=street.yiyuanStationeryWorld;
  scene.updateMatrixWorld(true);
  assert.deepEqual(root.userData.forecourt,{bikes:19,covered:8,hoops:6,drains:4,pits:4,hedges:2});
  assert.deepEqual(root.getObjectByName('艺苑东街 · 分类投放标识').userData.labels,['可回收物','其他垃圾']);
  const parking=indexBikeParking(scene),pavement=createPavementSampler(scene,()=>0);
  const bays=[],slots=new Set();
  for(const {u,v,angle} of forecourtBikes){
   const [x,z]=at(u,v),y=pavement(x,z,.31),q=new T.Vector3(x,y,z);
   const ring=clearanceRect(x,z,.867,1.72,.18+angle);
   for(const p of schoolStreetFixtures)if(p.ring)assert.ok(!overlaps(ring,p.ring),p.kind+' '+[u,v]);
   assert.ok(!bays.some(r=>overlaps(ring,r)),'bike spacing '+[u,v]);
   bays.push(ring);
   const bike=parking.nearest(q);
   assert.equal(bike?.slot.id,'ebike');
   assert.ok(bike.position.distanceTo(q)<.01);
   assert.ok(!slots.has(bike.slot));slots.add(bike.slot);
   bike.slot.setTaken(true);assert.notEqual(parking.nearest(q),bike);
   bike.slot.setTaken(false);assert.equal(parking.nearest(q),bike);
  }
  for(const u of [-21.24,-16.975,-13.005,-9.195,-5.24,-.545,2.96,6.89,10.305,14.015,17.59,21.555,26.105,30.12,33.4,36.465]){
   for(const dx of [-.18,0,.18])for(let k=0;k<=77;k++){
    const v=8.41-k*.1,[x,z]=at(u+dx,v);
    assert.ok(!pavement.blocked(x,z,.317),'entrance '+[u+dx,v]);
   }
  }
  for(const [key,stops] of Object.entries(street))if(key.endsWith('Stops'))for(const stop of stops){
   const [x,y,z]=stop.eye;
   if(y<3)assert.ok(!pavement.blocked(x,z,.38),stop.name);
  }
  for(const stop of street.yiyuanForecourtStops)assert.ok(campusCommerceStops.includes(stop));
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
