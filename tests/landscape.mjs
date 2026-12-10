import assert from 'node:assert/strict';
import * as T from 'three';
import {mapData} from '../dist/map-data.js';
import {segments,sample,projectOnSegment} from '../dist/geography.js';
import {geographicToLocal} from '../dist/landmarks/coordinates.js';
import {createHeritageMaterials} from '../dist/landmarks/architecture.js';
import {createPingyaoCityWall,cityWallPortals} from '../dist/landmarks/PingyaoCityWall.js';
import {moatSegments,moatSection,moatGroundOffset,moatBridgeSurface,planMoatBridges} from '../dist/moat-data.js';
import {addMoatTerrain,addGateApproachPaving,moatTerrainGroundHeight,landscapeWalkingHeight} from '../dist/moat-terrain.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {addYingxunGreenery} from '../dist/yingxun-greenery.js';
import {gateApproaches} from '../dist/gate-approaches.js';
import {addMoatLandscape} from '../dist/moat.js';
const noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});globalThis.document={createElement:()=>({getContext:()=>ctx})};
const wall=createPingyaoCityWall(createHeritageMaterials());wall.updateMatrixWorld(true);
// At New East Gate mapData.wall follows the surveyed OUTER face, including
// the north bastion. Locate the walk independently between the two OSM ways.
// New East and the South Gate barbican have separately mapped wall faces.
const eastInner=segments([[112.1857966,37.2033285],[112.1860516,37.2020500]].map(p=>geographicToLocal(p)))[0]; // 792886924
const eastOuter=[
 [112.1860971,37.2020564],[112.1860910,37.2020846],[112.1861676,37.2020940],
 [112.1861530,37.2021599],[112.1860767,37.2021492]
].map(p=>geographicToLocal(p)); // 1213225807
const wallSurveyKey=p=>p.map(n=>n.toFixed(1)).join(',');
const curtain=segments([eastOuter[1],eastOuter[4]])[0],bastion=segments([eastOuter[2],eastOuter[3]])[0];
const eastWalkMidpoint=p=>{
 const inner=sample(eastInner,projectOnSegment(p,eastInner).t);
 return [(p[0]+inner[0])/2,(p[1]+inner[1])/2];
};
const eastWalk=new Map(eastOuter.map((p,index)=>{
 // Through traffic continues along the curtain behind the bastion. Its
 // projecting transverse faces are the north/south limits of the platform.
 const curtainPoint=index===2||index===3?sample(curtain,projectOnSegment(p,curtain).t):p;
 return [wallSurveyKey(p),eastWalkMidpoint(curtainPoint)];
}));
// Relation 11006263 gives both faces at Yingxun. The pedestrian line on
// the outer parcel perimeter follows the wall face, not the top walkway.
const southWalk=new Map([
 [[-116.9,657.6],[-117.82,655.62]],[[-81.6,641.5],[-80.0,640.1]],
 [[-75.6,658.0],[-74.58,653.93]],[[-63.0,653.1],[-63.93,649.80]],
 [[-35.3,642.2],[-43.30,641.82]],[[-34.8,626.9],[-35.64,624.87]]
].map(([outer,mid])=>[wallSurveyKey(outer),mid]));
let southWalkSamples=0;
let joints=0,eastWalkSamples=0,eastWalkSegments=0,eastBastionSamples=0;
function checkWalk([x,z],checkLevel){
 const ray=new T.Raycaster(new T.Vector3(x,10.95,z),new T.Vector3(0,-1,0),0,1);
 const hits=ray.intersectObject(wall,true);
 assert.ok(hits.length,`wall walkway disconnected at ${x},${z}`);
 if(checkLevel)assert.ok(hits.some(hit=>Math.abs(hit.point.y-10.5)<.015),'surveyed wall must offer a level walk');
}
for(const line of segments(mapData.wall)){
 const a=eastWalk.get(wallSurveyKey(line.start)),b=eastWalk.get(wallSurveyKey(line.end));
 const sa=southWalk.get(wallSurveyKey(line.start)),sb=southWalk.get(wallSurveyKey(line.end));
 const path={start:a??sa??line.start,end:b??sb??line.end},corrected=Boolean(a||b||sa||sb);
 const length=Math.hypot(path.end[0]-path.start[0],path.end[1]-path.start[1]);
 const count=corrected?2*Math.max(1,Math.ceil(length/1.5)):2;
 if(a||b)eastWalkSegments++;
 for(let i=0;i<count;i++){
  checkWalk(sample(path,i/count),corrected);
  if(a||b)eastWalkSamples++;
  if(sa||sb)southWalkSamples++;
  joints++;
 }
}
assert.ok(southWalkSamples>110,'surveyed South Gate wall walks sampled across both handoffs');
assert.equal(eastWalkSegments,6,'all five surveyed outer nodes and both handoffs must be checked');
for(const t of [.25,.5,.75]){
 const start=eastWalkMidpoint(sample(curtain,t)),tip=sample(bastion,t);
 const end=sample({start,end:tip},.67),path={start,end};
 const steps=Math.ceil(Math.hypot(end[0]-start[0],end[1]-start[1])/.5);
 for(let i=0;i<=steps;i++){checkWalk(sample(path,i/steps),true);eastBastionSamples++;}
}
for(const p of cityWallPortals()){
 const d=new T.Vector3(Math.sin(p.angle),0,Math.cos(p.angle)),start=new T.Vector3(p.x,1.7,p.z).addScaledVector(d,-p.depth-.05);
 assert.equal(new T.Raycaster(start,d,0,p.depth*2+.1).intersectObject(wall,true).length,0,p.name+' portal blocked');
 const lateral=Math.min(3,p.opening-.18);
 for(const offset of [-lateral,lateral]){
  const margin=start.clone().add(new T.Vector3(d.z,0,-d.x).multiplyScalar(offset));
  assert.equal(new T.Raycaster(margin,d,0,p.depth*2+.1).intersectObject(wall,true).length,0,p.name+' passage blocked at lateral offset '+offset);
 }
}
const scene=new T.Scene(),terrain=addMoatTerrain(scene),park=addYingxunGreenery(scene);scene.updateMatrixWorld(true);
const grass=park.getObjectByName('卫星判读地表-grass'),bridgePlan=planMoatBridges();let channels=0;
for(const [i,line]of moatSegments.entries()){
 if(i%7)continue;const [x,z]=sample(line,.5);if(bridgePlan.some(b=>Math.hypot(x-b.x,z-b.z)<b.length))continue;
 assert.ok(moatGroundOffset(x,z)<moatSection.waterLevel-.5,'river bed must be below water');
 const hit=new T.Raycaster(new T.Vector3(x,2,z),new T.Vector3(0,-1,0),0,8).intersectObjects([terrain,grass],true)[0];
 assert.ok(hit&&hit.point.y<westGroundHeight(x,z)+moatSection.waterLevel-.3,'ground/park must not cover the recessed water');channels++;
 const nx=-(line.end[1]-line.start[1])/line.length,nz=(line.end[0]-line.start[0])/line.length;
 assert.ok(moatTerrainGroundHeight(x+nx*12,z+nz*12)>moatTerrainGroundHeight(x,z)+2,'readable bank height difference');
}
for(const b of bridgePlan)assert.ok(Math.abs(landscapeWalkingHeight(b.x,b.z)-westGroundHeight(b.x,b.z)-moatBridgeSurface(b.x,b.z).lift)<.001,'walking height follows the bridge deck');
const approachPaving=addGateApproachPaving(scene),moat=addMoatLandscape(scene);
scene.updateMatrixWorld(true);
let approachSamples=0;
for(const approach of gateApproaches)for(const [i,line] of segments(approach.points).entries()){
 const [x,z]=sample(line,.5),[sx,sz]=line.start,heading=new T.Vector3((line.end[0]-sx)/line.length,0,(line.end[1]-sz)/line.length);
 const passage=new T.Raycaster(new T.Vector3(sx,1.85,sz),heading,.001,line.length-.001);
 assert.equal(passage.intersectObject(wall,true).length,0,`${approach.name} approach ${i} intersects the wall`);
 const y=landscapeWalkingHeight(x,z),ray=new T.Raycaster(new T.Vector3(x,y+.12,z),new T.Vector3(0,-1,0),0,.23);
 const hits=ray.intersectObjects([approachPaving,moat.root],true);
 const walkingMeshes=new Set(hits.filter(h=>Math.abs(h.point.y-y)<.07).map(h=>h.object));
 assert.equal(walkingMeshes.size,1,`${approach.name} approach ${i} must have one walking surface`);
 approachSamples++;
}
const jets=park.getObjectByName('动态喷泉水柱'),camera=new T.PerspectiveCamera(),center=park.userData.fountain.center;camera.position.set(center[0],3,center[1]+30);
park.update(camera,1000);const before=jets.instanceMatrix.array.slice();park.update(camera,2200);assert.ok(before.some((v,i)=>Math.abs(v-jets.instanceMatrix.array[i])>.001),'fountain jets animate');
assert.ok(park.userData.pathSegments>300&&park.userData.flowerBeds>20);assert.equal(park.userData.people,0);
park.setNight(true);assert.ok(jets.material.emissiveIntensity>.5);park.setNight(false);camera.position.set(5000,400,5000);park.update(camera,3000);assert.equal(jets.visible,false,'distant fountain animation is culled');
console.log(JSON.stringify({wallSamples:joints,eastWalkSamples,eastBastionSamples,portals:cityWallPortals().length,approachSamples,channelSamples:channels,park:park.userData,checks:'wall continuity, open portals, joined approach paving, below-water terrain, bridge levels, fountain animation/night/LOD'}));
