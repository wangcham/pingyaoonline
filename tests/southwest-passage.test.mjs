import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {southwestMouths,southwestLaneRoads,southwestLaneWidth,southwestPassageBuilding,southwestPassageBlocks,addSouthwestPassage} from '../dist/southwest-passage.js';
import {cityRegionAt} from '../dist/city-plan-data.js';
import {mapData} from '../dist/map-data.js';
import {segments} from '../dist/geography.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';
import {roadEvidenceFor} from '../dist/road-evidence.js';
import {oldTownStonePavingRuns,surveyedPavingWidth} from '../dist/street-survey.js';

test('A03 Nan Jie is a continuous residential lane through the southwest survey footprint',()=>{
 const [west,east]=southwestMouths,axis=new T.Vector2(east[0]-west[0],east[1]-west[1]);
 const length=axis.length();axis.normalize();const mid=[(west[0]+east[0])/2,(west[1]+east[1])/2];
 const at=(u,y,v)=>new T.Vector3(mid[0]-u*axis.y+v*axis.x,y,mid[1]+u*axis.x+v*axis.y);
 assert.ok(length>4.6&&length<4.7);assert.equal(cityRegionAt(...mid),'A03');
 assert.equal(southwestPassageBuilding[3].heightSource,'snapshot-default-no-height-tag');
 assert.ok(southwestMouths.every(p=>southwestPassageBuilding[2].some(q=>p[0]===q[0]&&p[1]===q[1])));
 const ordered=southwestLaneRoads.toSorted((a,b)=>a[3][0][0]-b[3][0][0]);
 assert.deepEqual(ordered.map(r=>roadEvidenceFor(r).id),[751432145,751432144,180972557]);
 let lengthM=0;for(let i=0;i<ordered.length;i++){
  const road=ordered[i],width=surveyedPavingWidth(road);
  assert.equal(width,i===1?3:3.5);
  assert.equal(southwestLaneWidth(roadEvidenceFor(road).id),width);
  if(i)assert.deepEqual(road[3][0],ordered[i-1][3].at(-1));
  for(const s of segments(road[3])){
   assert.deepEqual(oldTownStonePavingRuns(road[2],s,road[1]),[[s.start,s.end,width]]);
   lengthM+=s.length;
  }
 }
 assert.ok(Math.abs(lengthM-310)<4, 'end-to-end street length matches the gazetteer');
 const sideRoad=mapData.roads.find(r=>roadEvidenceFor(r).id===180972567);
 assert.equal(surveyedPavingWidth(sideRoad),sideRoad[1]);
 const scene=new T.Scene(),passage=addSouthwestPassage(scene);scene.updateMatrixWorld(true);
 const obstacles=createAvatarClearance(mapData.buildings.filter(b=>b!==southwestPassageBuilding).map(b=>[b[2],b[1]]),()=>0);
 const sampler=createPavementSampler(scene,()=>0);
 const hit=(a,b)=>new T.Raycaster(a,b.clone().sub(a).normalize(),.0001,b.distanceTo(a)-.0001).intersectObject(passage);
 for(const u of [-1.30,0,1.30])for(const y of [1.02,1.76,2.75]){
  assert.equal(hit(at(u,y,-7),at(u,y,7)).length,0);
  for(let v=-6;v<6;v+=.12){
   const p=at(u,y,v);assert.equal(obstacles(...p.toArray())||southwestPassageBlocks(...p.toArray()),false);
   assert.equal(sampler.blocked(p.x,p.z,.16),false);
  }
 }
 const soffit=hit(at(.1,1.75,0),at(.1,7.5,0))[0];
 assert.ok(Math.abs(soffit.point.y-3.32)<.001);
 for(const u of [-1.84,1.84])for(const v of [-1.4,0,1.4]){
  assert.equal(southwestPassageBlocks(...at(u,1.76,v).toArray()),true);
  assert.ok(hit(at(u,1.76,-6),at(u,1.76,6)).length);
 }
 assert.equal(southwestPassageBlocks(...at(.1,3.36,0).toArray()),true);
 assert.equal(southwestPassageBlocks(...at(.1,6.52,0).toArray()),false);
 const roof=hit(at(.11,7.5,0),at(.11,4.5,0))[0];assert.ok(Math.abs(roof.point.y-6.435)<.001);
 assert.ok(passage.userData.hasDetailedCollider);
 assert.ok(passage.geometry.attributes.position.array.every(Number.isFinite));
});
