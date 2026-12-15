import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {schoolStreetFixtures} from '../dist/school-street-layout.js';
import {schoolStreetApproachRings} from '../dist/school-street-approaches.js';
import {clearanceRect,clearancePolygonsOverlap as overlaps,createRoadClearance} from '../dist/road-clearance.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {createPavementSampler} from '../dist/street-character.js';
import {campusCommerceStops} from '../dist/campus-commerce.js';
import {yiyuanParkedCars,apronRamps} from '../dist/yiyuan-parking.js';
import {forecourtTrees} from '../dist/yiyuan-forecourt.js';
import {yiyuanStationeryWorld as at,addYiyuanStationeryRow,yiyuanParkingStops} from '../dist/yiyuan-stationery-row.js';

test('职中对面停车不侵入树池、校门和道路，四处坡道与东巷连续可通行',()=>{
 const prior=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),{root}=addYiyuanStationeryRow(scene);
  scene.updateMatrixWorld(true);
  const pavement=createPavementSampler(scene,()=>0),roads=createRoadClearance(citySurfaceRoads);
  const blocked=[...schoolStreetApproachRings,...schoolStreetFixtures.map(p=>p.ring),
   ...forecourtTrees.map(([u,v])=>clearanceRect(...at(u,v),1.44,1.53,.18))];
  assert.equal(yiyuanParkedCars.length,6);
  for(const {u,v,angle,label} of yiyuanParkedCars){
   const mesh=root.getObjectByName(label),g=mesh.geometry;
   g.computeBoundingBox();
   const size=g.boundingBox.getSize(new T.Vector3());
   assert.ok(size.y>1.4&&size.y<1.8);
   assert.ok(Math.abs(mesh.position.y+g.boundingBox.min.y-.189)<.005,'wheel contact');
   const ring=clearanceRect(...at(u,v),size.x,size.z,.18+angle);
   assert.ok(roads.clear(ring),label);
   assert.ok(!blocked.some(r=>overlaps(ring,r)),label);
   blocked.push(ring);
   assert.ok(pavement.blocked(...at(u,v),.189),label);
   assert.ok(pavement.carEdges(...at(u,v),0).length>0);
  }
  assert.equal(apronRamps.length,4);
  for(const u of apronRamps)for(const d of [-.32,0,.32]){
   let y=.315;
   for(let i=0;i<=258;i++){
    const v=8.4+i*.05,[x,z]=at(u+d,v),h=pavement(x,z,y);
    assert.ok(!pavement.blocked(x,z,h),'route '+[u+d,v]);
    if(v<=21.34)assert.ok(h>.18&&Math.abs(h-y)<.028,'step '+[u+d,v,h,y]);
    y=h;
   }
  }
  for(const x of [40.1,40.8,41.5])for(let i=0;i<116;i++)assert.ok(!pavement.blocked(...at(x,9.71+i*.1),.21));
  for(const stop of yiyuanParkingStops)assert.ok(campusCommerceStops.includes(stop));
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
