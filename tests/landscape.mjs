import assert from 'node:assert/strict';
import * as T from 'three';
import {mapData} from '../dist/map-data.js';
import {segments,sample} from '../dist/geography.js';
import {createHeritageMaterials} from '../dist/landmarks/architecture.js';
import {createPingyaoCityWall,cityWallPortals} from '../dist/landmarks/PingyaoCityWall.js';
import {moatSegments,moatSection,moatGroundOffset,planMoatBridges} from '../dist/moat-data.js';
import {addMoatTerrain,moatTerrainGroundHeight,landscapeWalkingHeight} from '../dist/moat-terrain.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {addYingxunGreenery} from '../dist/yingxun-greenery.js';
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
for(const b of bridgePlan)assert.equal(landscapeWalkingHeight(b.x,b.z),westGroundHeight(b.x,b.z),'bridge walk height stays above the water');
const jets=park.getObjectByName('动态喷泉水柱'),camera=new T.PerspectiveCamera(),center=park.userData.fountain.center;camera.position.set(center[0],3,center[1]+30);
park.update(camera,1000);const before=jets.instanceMatrix.array.slice();park.update(camera,2200);assert.ok(before.some((v,i)=>Math.abs(v-jets.instanceMatrix.array[i])>.001),'fountain jets animate');
assert.ok(park.userData.pathSegments>300&&park.userData.flowerBeds>20);assert.equal(park.userData.people,0);
park.setNight(true);assert.ok(jets.material.emissiveIntensity>.5);park.setNight(false);camera.position.set(5000,400,5000);park.update(camera,3000);assert.equal(jets.visible,false,'distant fountain animation is culled');
console.log(JSON.stringify({wallSamples:joints,portals:cityWallPortals().length,channelSamples:channels,park:park.userData,checks:'wall continuity, open portals, below-water terrain, bridge levels, fountain animation/night/LOD'}));
