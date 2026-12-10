import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {oldTownFrontages,oldTownStreetRoutes} from '../dist/old-town-streets-data.js';
import {addOldTownStreetDetails} from '../dist/old-town-streets.js';
import {yingxunInnerLaneParcel,yingxunOpenCourtParcel,yingxunLaneFootprints,yingxunCourtFixtureFootprints} from '../dist/yingxun-inner-lane.js';
import {yingxunInner,yingxunWorld} from '../dist/yingxun-layout.js';
import {mapData} from '../dist/map-data.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from '../dist/road-clearance.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';

test('迎薰门内侧两栋、考古展示地五栋模板撤出，保留相邻民居以及道路用地',()=>{
 for(const [x,z,angle] of [[-63.55637055,622.73128997,-2.9554606975],[-81.74804103,630.6914248,-2.3689597542]]){
  // Recreate the exact two pre-correction candidate envelopes.
  const ring=clearanceRect(x,z,13.5,9.9,angle);
  assert.ok(clearancePolygonsOverlap(ring,yingxunInnerLaneParcel));
  assert.ok(!oldTownFrontages.some(p=>Math.hypot(p.x-x,p.z-z)<.1));
 }
 assert.equal(oldTownFrontages.filter(p=>clearancePolygonsOverlap(p.ring,yingxunInnerLaneParcel)).length,0);
 for(const [x,z,angle] of [[-96.61951,608.50643,1.85894],[-76.96466,602.68090,5.00053],[-99.23390,599.68572,1.85894],[-79.57905,593.86019,5.00053],[-101.84828,590.86501,1.85894]]){
  assert.ok(clearancePolygonsOverlap(clearanceRect(x,z,9.05,11.4,angle),yingxunOpenCourtParcel));
 }
 assert.equal(oldTownFrontages.filter(p=>clearancePolygonsOverlap(p.ring,yingxunOpenCourtParcel)).length,0);
 for(const [x,z,v] of [[-107.549,569.015,9628],[-87.624,564.193,9756],[-56.377,580.131,10402],[-26.0068,605.6209,11221]]){
  assert.equal(oldTownFrontages.find(p=>Math.hypot(p.x-x,p.z-z)<.01)?.detailSeed,v);
 }
 const roads=createRoadClearance(mapData.roads.map(([,w,n,p])=>['residential',w,n,p]));
 const pieces=yingxunLaneFootprints();
 for(let i=0;i<pieces.length;i++){
  assert.deepEqual(roads.conflicts(pieces[i]),[],'new fixtures preserve all mapped roads and footways');
  for(let j=0;j<i;j++)assert.equal(clearancePolygonsOverlap(pieces[i],pieces[j]),false);
 }
 for(const ring of yingxunCourtFixtureFootprints())assert.deepEqual(roads.conflicts(ring),[],'retain the mapped street across the open parcel');
});

test('西侧砖券向东开口，北山面为实墙，东侧植篱与石凳避让南马道街和内券',()=>{
 const prev=globalThis.document,noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const near=(x,z)=>Math.hypot(x-yingxunInner.x,z-yingxunInner.z)<54;
  const scene=new T.Scene(),details=addOldTownStreetDetails(scene,{frontages:oldTownFrontages.filter(p=>near(p.x,p.z)),routes:oldTownStreetRoutes.filter(r=>r[3].some(q=>near(...q)))});
  scene.updateMatrixWorld(true);
  const b=details.report.yingxunInnerLane.sideBuilding;
  assert.ok(collectBuildingRecords(scene).includes(b));
  const blocked=createAvatarClearance([[b.ring,b.height,b.holes,b.holeHeights]],()=>0),floor=createPavementSampler(scene,()=>0);
  const at=(u,y,v)=>{const [x,z]=yingxunWorld(yingxunInner,u,v);return new T.Vector3(x,y,z);};
  const ray=(a,b)=>new T.Raycaster(a,b.clone().sub(a).normalize(),.01,b.distanceTo(a)-.01).intersectObject(details.root,true);
  for(const u of [-.84,0,.84])for(const y of [1.12,1.72,2.48]){
   assert.deepEqual(ray(at(u,y,-13.8),at(u,y,-5.8)),[],'no templates or details across the town end of the inner passage');
  }
  const wall=ray(at(-4.35,3.14,-8.9),at(-6.6,3.14,-8.9))[0];
  const arch=ray(at(-4.35,1.48,-7.86),at(-6.6,1.48,-7.86))[0];
  assert.ok(arch.distance-wall.distance>.70&&arch.distance-wall.distance<.85,'real shaded depth behind the east opening');
  const gable=ray(at(-6.46,5.95,-10.35),at(-6.46,5.95,-8.65))[0];
  assert.ok(gable&&gable.distance<.67,'northern gable closes the arched volume above the eaves');
  for(const [u,v,solid] of [[-6.46,-7.86,true],[-5.28,-7.86,false],[-4.8,-7.86,false],[0,-7.6,false]]){
   const p=at(u,1.6,v);assert.equal(blocked(p.x,p.y,p.z),solid);
  }
  for(const u of [-.84,0,.84])for(let i=0;i<=36;i++){
   const {x,z}=at(u,1.6,-13.65+i*7.4/36),h=floor(x,z);
   assert.ok(h<.30&&!floor.blocked(x,z,h)&&!blocked(x,h+1.63,z));
  }
  const {x,z}=at(6.36,1,-8.51),hedge=ray(new T.Vector3(x,2,z),new T.Vector3(x,.13,z))[0];assert.ok(hedge.point.y>.69&&hedge.point.y<.95);
  const view=at(2.4,1.78,-37.2);
  assert.deepEqual(ray(view,at(0,1.65,-6.3)),[],'the axial stone walk faces the inner gate in the actual street scene');
  let low=Infinity,high=-Infinity;
  for(let n=0;n<=48;n++){
   const v=-49+n*.65,u=v< -26?3.17:3.17-(v+26)*.30,{x,z}=at(u,.2,v),h=floor(x,z);
   assert.ok(!floor.blocked(x,z,h)&&!blocked(x,h+1.6,z));low=Math.min(low,h);high=Math.max(high,h);
  }
  assert.ok(low>.10&&high-low<.20,'all road-centre and shoulder samples stand on upward-facing stone surfaces');
 }finally{if(prev)globalThis.document=prev;else delete globalThis.document;}
});
