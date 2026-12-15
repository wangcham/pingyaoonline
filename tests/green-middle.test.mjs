import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {greenGateWorld as at} from '../dist/green-estate.js';
import {greenMiddleStops} from '../dist/green-middle.js';
import {addXiguanCorridor} from '../dist/xiguan-corridor.js';
import {xiguanRoofCandidates} from '../dist/xiguan-corridor-data.js';
import {xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {createPavementSampler} from '../dist/street-character.js';
import {indexBikeParking} from '../dist/bike-parking.js';

test('绿色都城中区七排楼、32 处单元门和连接东西院的林荫路',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:120})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addXiguanCorridor(scene),{root}=site;
  scene.updateMatrixWorld(true);
  const {rows,facilities,pads,bikes}=root.userData.greenMiddle;
  assert.deepEqual(rows.map(r=>r.doors.length),[3,4,5,5,5,5,5]);
  assert.equal(pads.length,56);
  for(const ring of [...pads,...facilities.map(f=>f.ring)]){
   assert.ok(xiguanRoadClearance.clear(ring));
   assert.ok(!xiguanHostBuildings.some(b=>overlaps(b.ring,ring)));
  }
  for(const [i,f] of facilities.entries()){
   assert.ok(!facilities.slice(i+1).some(g=>overlaps(g.ring,f.ring)));
   assert.ok(!root.userData.paving.some(r=>overlaps(r,f.ring)));
   assert.ok(!root.userData.gardenBeds.some(r=>overlaps(r,f.ring)));
  }
  for(const [kind,count] of [['shed',6],['garden',37],['chess',3],['bins',3]]){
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
  for(const {name,eye:[x,y,z]} of greenMiddleStops)if(y<3)assert.ok(!pavement.blocked(x,z,.22),name);
  for(const row of rows.slice(0,3)){
   const before=xiguanRoofCandidates.find(b=>b.id===row.id),now=xiguanHostBuildings.find(b=>b.id===row.id);
   assert.ok(now.trimmedWest>0&&now.w>=43);
   for(const i of [1,2])assert.ok(Math.hypot(...now.ring[i].map((p,j)=>p-before.ring[i][j]))<1e-6,'east end moved');
  }
  const {greenLinks:{features,slabs},greenEast,greenYards}=root.userData;
  assert.equal(features.length,31);
  for(const ring of [...slabs,...features.map(f=>f.ring)]){
   assert.ok(xiguanRoadClearance.clear(ring));
   assert.ok(!xiguanHostBuildings.some(b=>overlaps(b.ring,ring)));
  }
  for(const [i,{ring}] of features.entries()){
   const other=[...features.slice(i+1),...facilities,...greenEast.facilities,...greenYards.facilities];
   assert.ok(!other.some(b=>overlaps(b.ring,ring)));
   assert.ok(![...root.userData.gardenBeds,...root.userData.paving].some(p=>overlaps(p,ring)));
  }
  for(const d of [-.29,0,.29]){
   walk(-10.66+d,-68.25,-10.66+d,-111.51);
   walk(-10.66,-111.51+d,-25.05,-111.51+d);
   walk(-25.05+d,-111.57,-25.05+d,-374.81);
   for(const [i,row] of rows.entries()){
    walk(row.right-3,row.lane+d,-25.05,row.lane+d);
    if(i<5)walk(row.left+3,row.lane+d,greenYards.rows[i+2].right-1.5,row.lane+d);
   }
   for(const row of greenEast.rows.slice(2))walk(-25.05,row.lane+d,row.left+3,row.lane+d);
  }
  for(const [i,{l,r,n,s}] of root.userData.greenLinks.alleys.entries()){
   // The fourth gap has only 2.13 m between the tiled edges. Projecting
   // gable windows leave a markedly narrower path for the collision capsule.
   const offset=r-l<3?.09:.29;
   for(const d of [-offset,0,offset])walk((l+r)/2+d,n+.31,(l+r)/2+d,s-.31);
   assert.ok(r-l>2,'gap between gables '+i);
  }
  site.dispose();
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
