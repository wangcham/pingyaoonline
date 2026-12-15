import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {greenGateWorld as at} from '../dist/green-estate.js';
import {greenLaneStops} from '../dist/green-lanes.js';
import {greenRimAxis} from '../dist/green-rim.js';
import {addWestLinkDistrict} from '../dist/west-link-district.js';
import {indexBikeParking} from '../dist/bike-parking.js';
import {addXiguanCorridor} from '../dist/xiguan-corridor.js';
import {xiguanRoofCandidates} from '../dist/xiguan-corridor-data.js';
import {isXiguanBuilding,xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {createPavementSampler} from '../dist/street-character.js';

test('绿色都城东侧七条巷道与旧街坊衔接，屋顶互不重叠，院门前能步行取车',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:120})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addXiguanCorridor(scene),{root}=site;
  const west=addWestLinkDistrict(scene,{extraReserved:isXiguanBuilding});
  scene.updateMatrixWorld(true);
  const {rows,features,bikes,pads}=root.userData.greenLanes;
  assert.deepEqual(rows.map(r=>r.doors.length),[2,2,2,2,2,2,6]);
  for(const {id} of rows){
   const raw=xiguanRoofCandidates.find(p=>p.id===id);
   const fit=xiguanHostBuildings.find(b=>b.id===id);
   assert.equal(fit.angle,raw.angle);
   assert.ok(fit.w>=17&&fit.w<raw.w);
   assert.ok(!xiguanHostBuildings.some(b=>b!==fit&&overlaps(b.ring,fit.ring)));
   assert.ok(xiguanRoadClearance.clear(fit.ring));
   for(const [u,v] of fit.ring){
    const c=Math.cos(raw.angle),s=Math.sin(raw.angle),x=u-raw.x,z=v-raw.z;
    assert.ok(Math.abs(x*c-z*s)<=raw.w/2+.001&&Math.abs(x*s+z*c)<=raw.d/2+.001);
   }
  }
  for(const ring of [...pads,...features.map(b=>b.ring)]){
   assert.ok(xiguanRoadClearance.clear(ring));
   assert.ok(!xiguanHostBuildings.some(b=>overlaps(b.ring,ring)));
   assert.ok(!root.userData.greenRim.fixtures.some(f=>overlaps(f.ring,ring)));
  }
  for(const [i,q] of features.entries()){
   assert.ok(!features.slice(i+1).some(f=>overlaps(f.ring,q.ring)));
   assert.ok(!root.userData.greenRim.pads.some(r=>overlaps(r,q.ring)));
  }
  for(const [kind,n] of Object.entries({bed:19,bike:12,stool:11,rack:6,refuse:10})){
   assert.equal(features.filter(f=>f.kind===kind).length,n,kind);
  }
  const parking=indexBikeParking(scene);
  for(const {u,v} of bikes){
   const q=new T.Vector3(u,.22,v);
   assert.ok(parking.nearest(q)?.position.distanceTo(q)<.01);
  }
  const pavement=createPavementSampler(scene,()=>0);
  pavement.prepare(...at(156,-97),99);
  for(const {name,eye:[x,y,z]} of greenLaneStops)if(y<3)assert.ok(!pavement.blocked(x,z,.22),name);
  function walk(u,v,x,z){
   let h=.223;const n=Math.ceil(Math.hypot(u-x,v-z)*10);
   for(let i=0;i<=n;i++){
    const q=at(u+(x-u)*i/n,v+(z-v)*i/n),y=pavement(...q,h);
    assert.ok(!pavement.blocked(...q,h),'blocked '+q);
    assert.ok(y>.17&&Math.abs(y-h)<.163,'step '+[...q,y,h]);h=y;
   }
  }
  for(const d of [-.29,0,.29]){
   walk(159.64+d,-179.14,159.64+d,-34.26);
   for(const {lane,index,doors,s} of rows){
    walk(greenRimAxis(lane),lane+d,index<5?161.32:197.03,lane+d);
    for(const u of doors)walk(u+d,lane,u+d,s+1.067);
   }
  }
  const paper=root.getObjectByName('东街坊 · 门上春联');
  assert.equal(paper.geometry.attributes.position.count,18*3*6);
  site.dispose();west.root.removeFromParent();
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
