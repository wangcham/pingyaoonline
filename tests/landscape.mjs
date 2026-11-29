import assert from 'node:assert/strict';
import * as T from 'three';
import {mapData} from '../dist/map-data.js';
import {segments,sample} from '../dist/geography.js';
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
let joints=0;
for(const line of segments(mapData.wall))for(const t of [0,.5]){
 const [x,z]=sample(line,t),ray=new T.Raycaster(new T.Vector3(x,10.95,z),new T.Vector3(0,-1,0),0,1);
 assert.ok(ray.intersectObject(wall,true).length,`wall walkway disconnected at ${x},${z}`);joints++;
}
for(const p of cityWallPortals()){
 const d=new T.Vector3(Math.sin(p.angle),0,Math.cos(p.angle)),start=new T.Vector3(p.x,1.7,p.z).addScaledVector(d,-p.depth-.05);
 assert.equal(new T.Raycaster(start,d,0,p.depth*2+.1).intersectObject(wall,true).length,0,p.name+' portal blocked');
 for(const offset of [-3,3]){
  const margin=start.clone().add(new T.Vector3(d.z,0,-d.x).multiplyScalar(offset));
  assert.equal(new T.Raycaster(margin,d,0,p.depth*2+.1).intersectObject(wall,true).length,0,p.name+' clear opening is narrower than 6 m');
 }
}
const scene=new T.Scene(),terrain=addMoatTerrain(scene),park=addYingxunGreenery(scene);scene.updateMatrixWorld(true);
const grass=park.getObjectByName('卫星判读地表-ground'),bridgePlan=planMoatBridges();let channels=0;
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
console.log(JSON.stringify({wallSamples:joints,portals:cityWallPortals().length,approachSamples,channelSamples:channels,park:park.userData,checks:'wall continuity, open portals, joined approach paving, below-water terrain, bridge levels, fountain animation/night/LOD'}));
