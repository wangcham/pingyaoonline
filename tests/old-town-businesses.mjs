import assert from 'node:assert/strict';
import * as T from 'three';
import {oldTownBusinesses} from '../dist/old-town-businesses.js';
import {oldTownBusinessPlacements,oldTownDetailStops} from '../dist/old-town-streets-data.js';
import {createOldTownLayout,townWorld,oldTownInfillStudies} from '../dist/old-town-layout.js';
import {addOldTownCourtyards} from '../dist/old-town.js';
import {addOldTownStreetDetails} from '../dist/old-town-streets.js';
import {buildingRoadClearance,clearanceRect} from '../dist/road-clearance.js';
const noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
assert.equal(oldTownBusinessPlacements.length,oldTownBusinesses.length,'every reviewed business must be placed');
assert.equal(new Set(oldTownBusinessPlacements.map(p=>p.frontage)).size,oldTownBusinesses.length);
for(const p of oldTownBusinessPlacements){
 assert.ok(p.offset<36);assert.equal(p.business.street,p.frontage.street);
 assert.ok(oldTownDetailStops.some(s=>s.name===p.business.name));
}
const scene=new T.Scene(),detail=addOldTownStreetDetails(scene,{frontages:oldTownBusinessPlacements.map(p=>p.frontage),routes:[]});
scene.updateMatrixWorld(true);
for(const {frontage:p} of oldTownBusinessPlacements){
 const start=new T.Vector3(p.x+Math.sin(p.angle)*(p.d/2+1.4),1.6,p.z+Math.cos(p.angle)*(p.d/2+1.4));
 const direction=new T.Vector3(-Math.sin(p.angle),0,-Math.cos(p.angle));
 // The photographed winery has a sales counter 3.3 m behind its door.
 const entryDepth=p.winery?4.45:p.d*.65;
 assert.equal(new T.Raycaster(start,direction,0,entryDepth).intersectObject(detail.root,true).length,0,`${p.business.name} entrance blocked`);
 if(p.winery)assert.ok(new T.Raycaster(start,direction,4.45,5.12).intersectObject(detail.root,true).length,'winery counter behind walk-in space');
}
const compact=createOldTownLayout().filter(p=>p.compact);
assert.ok(compact.length>=150);
for(const p of compact){
 assert.ok(oldTownInfillStudies.some(s=>s.id===p.study));
 assert.ok(buildingRoadClearance.clear(clearanceRect(...p.world,p.w,p.d,p.angle)),p.study+' crosses road');
}
const courtScene=new T.Scene(),courts=addOldTownCourtyards(courtScene,compact);courtScene.updateMatrixWorld(true);
for(const p of compact){
 const pos=townWorld(p.x,p.z+p.d/2+.9),dir=new T.Vector3(-Math.sin(p.angle),0,-Math.cos(p.angle));
 assert.equal(new T.Raycaster(new T.Vector3(pos[0],1.6,pos[1]),dir,0,p.d-6).intersectObject(courts.group,true).length,0,'infill courtyard gate and central passage stay open');
}
for(const root of [detail.root,courts.group])root.traverse(o=>{if(o.isMesh)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));});
detail.setNight(true);assert.ok(scene.getObjectByName('古城木匾文字').material.emissiveIntensity>0);detail.setNight(false);detail.dispose();
console.log(JSON.stringify({businesses:oldTownBusinessPlacements.length,infillCourtyards:compact.length,entrances:'passed',roads:'passed',search:'passed'}));
