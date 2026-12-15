import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {greenGateWorld as at} from '../dist/green-estate.js';
import {greenWestStops} from '../dist/green-yards.js';
import {addXiguanCorridor} from '../dist/xiguan-corridor.js';
import {xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {createPavementSampler} from '../dist/street-character.js';
import {indexBikeParking} from '../dist/bike-parking.js';

test('绿色都城西院七条院路、楼前楼后步道、64处单元门与原测绘通道',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:120})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addXiguanCorridor(scene),{root}=site;
  scene.updateMatrixWorld(true);
  const {rows,facilities,pads,bikes}=root.userData.greenYards;
  assert.deepEqual(rows.map(r=>r.doors.length),[11,13,8,8,8,8,8]);
  assert.equal(pads.length,96);
  for(const ring of [...pads,...facilities.map(f=>f.ring)]){
   assert.ok(xiguanRoadClearance.clear(ring));
   assert.ok(!xiguanHostBuildings.some(b=>overlaps(b.ring,ring)));
  }
  for(const [i,f] of facilities.entries()){
   assert.ok(!facilities.slice(i+1).some(g=>overlaps(g.ring,f.ring)));
   assert.ok(!root.userData.paving.some(r=>overlaps(r,f.ring)));
   assert.ok(!root.userData.gardenBeds.some(r=>overlaps(r,f.ring)));
  }
  for(const [kind,count] of [['shed',6],['garden',54],['chess',11],['bins',11]]){
   assert.equal(facilities.filter(f=>f.kind===kind).length,count,kind);
  }
  const pavement=createPavementSampler(scene,()=>0),parking=indexBikeParking(scene);
  assert.equal(bikes.length,30);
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
  for(const {name,eye:[x,y,z]} of greenWestStops)if(y<3)assert.ok(!pavement.blocked(x,z,.22),name);
  site.dispose();
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
