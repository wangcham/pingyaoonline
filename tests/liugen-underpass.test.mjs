import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {createDriving,vehicleCatalog} from '../dist/driving.js';
import {landscapeWalkingHeight} from '../dist/moat-terrain.js';
import {createAvatarClearance,createPavementSampler,createStreetCharacter} from '../dist/street-character.js';
import {roadEvidenceFor} from '../dist/road-evidence.js';
import {pointInRing,segments} from '../dist/geography.js';
import {addLiugenUnderpass,liugenUnderpassHeight,liugenBelowGradeRoad,liugenRoadsideReserved,liugenGroundPieces,liugenMasonryBlocks,liugenRoadRuns,liugenStations,liugenWorld} from '../dist/liugen-underpass.js';

const noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const root=addLiugenUnderpass(new T.Scene());root.updateMatrixWorld(true);
const stations=liugenStations,main=root.getObjectByName('柳根街 · 机动车连续路面');
const side=root.getObjectByName('柳根街 · 支道连续路面'),ceiling=root.getObjectByName('柳根街 · 两段平直洞顶');
function down(x,z,top,bottom,obj){
 return new T.Raycaster(new T.Vector3(x,top,z),new T.Vector3(0,-1,0),0,top-bottom).intersectObject(obj,true);
}

test('four mapped directional tunnel ways form two covered sections with an open run between',()=>{
 assert.ok(Math.abs(root.userData.longCoverLength-465.6)<.15);
 assert.ok(Math.abs(root.userData.shortCoverLength-49.6)<.15);
 for(const [start,end,covered] of [[stations.west,0,false],[0,stations.eastPortal,true],[stations.eastPortal,stations.shortWest,false],[stations.shortWest,stations.shortEast,true],[stations.shortEast,stations.east,false]]){
  for(let u=start+.5;u<end;u+=1.25){
   const [x,z]=liugenWorld(u,0),floor=liugenUnderpassHeight(x,z,-5);
   assert.ok(Number.isFinite(floor),`missing floor ${u}`);
   assert.ok(liugenBelowGradeRoad(x,z,floor));
   assert.ok(Math.abs(down(x,z,1,-8,main)[0].point.y-floor)<.005);
   assert.equal(down(x,z,.2,-1,ceiling).length>0,covered);
   assert.equal(liugenUnderpassHeight(x,z,.18),covered?undefined:floor);
   assert.equal(liugenMasonryBlocks(x,-.35,z),covered);
  }
 }
 for(const id of [749951296,749951299,749951300,749951372,749951373,749951377,945644404]){
  const road=citySurfaceRoads.find(r=>roadEvidenceFor(r).id===id);
  assert.ok(road);assert.ok(segments(road[3]).flatMap(line=>liugenRoadRuns(id,line)).every(piece=>piece.length<1.5));
 }
 const road=citySurfaceRoads.find(r=>roadEvidenceFor(r).id===749951356);
 assert.ok(segments(road[3]).every(line=>liugenRoadRuns(749951356,line)[0]===line),'surface south frontage remains');
});

test('the approaches join at grade, with no discontinuity under the pedestrian deck',()=>{
 let previous;
 for(let u=stations.west+.01;u<stations.east;u+=.4){
  const [x,z]=liugenWorld(u,0),floor=liugenUnderpassHeight(x,z,-5);
  if(previous!==undefined)assert.ok(Math.abs(floor-previous)<.023,`sudden rise ${u}`);
  previous=floor;
 }
 for(const u of [stations.west+.01,stations.east-.01]){
  const p=liugenWorld(u,0);assert.ok(Math.abs(liugenUnderpassHeight(...p,0)-.1075)<1e-6);
 }
 const v=side.geometry.attributes.position;let low=Infinity,high=-Infinity;
 for(let i=0;i<v.count;i+=6){
  const x=(v.getX(i)+v.getX(i+2)+v.getX(i+4))/3,z=(v.getZ(i)+v.getZ(i+2)+v.getZ(i+4))/3;
  const hit=down(x,z,1,-8,side)[0];assert.ok(hit);low=Math.min(low,hit.point.y);high=Math.max(high,hit.point.y);
  assert.ok(Math.abs(liugenUnderpassHeight(x,z,hit.point.y)-hit.point.y)<.006,'continuous separate feeder floor');
 }
 assert.ok(low< -5.6&&high>.1);
 const p=liugenWorld((stations.shortEast+stations.shortWest)/2,0);
 assert.ok(down(...p,.4,-.1,root).length,'public upper deck crosses the roadway');
 assert.ok(down(-430.9,1034.7,.35,.16,root).length,'upper square paving and the aerial circular inlay');
});

test('the terrain cut retains adjacent lips, the intersection and pedestrian cover',()=>{
 for(const [u,carved] of [[-185,true],[-36,true],[74,false],[287,false],[502,true],[588,true],[619,false],[684,true],[763,true]]){
  const p=liugenWorld(u,0),r=32,ring=[[p[0]-r,p[1]-r],[p[0]+r,p[1]-r],[p[0]+r,p[1]+r],[p[0]-r,p[1]+r]];
  const pieces=liugenGroundPieces(ring);
  assert.equal(pieces.some(q=>pointInRing(...p,q)),!carved);
  assert.equal(liugenRoadsideReserved(...p),carved);
  for(const v of [-24,22]){
   const sidePoint=liugenWorld(u,v);assert.ok(pieces.some(q=>pointInRing(...sidePoint,q)));
  }
 }
 const distant=[[0,0],[2,0],[2,2],[0,2]];assert.equal(liugenGroundPieces(distant)[0],distant);
});

function roadScene(){
 const scene=new T.Scene();addLiugenUnderpass(scene);scene.updateMatrixWorld(true);
 const ground=landscapeWalkingHeight,buildings=createAvatarClearance([],ground);
 return {scene,ground,pavement:createPavementSampler(scene,ground),
  min:new T.Vector3(-1500,0,700),max:new T.Vector3(500,100,1600),
  blocked:(x,y,z)=>buildings(x,y,z)||liugenMasonryBlocks(x,y,z)};
}
const u0=liugenWorld(0,0),u1=liugenWorld(1,0),dx=u1[0]-u0[0],dz=u1[1]-u0[1];
const stationAt=p=>(p.x-u0[0])*dx+(p.z-u0[1])*dz;

test('the normal car controls travel uphill and downhill through both covers in either direction',()=>{
 for(const direction of [1,-1]){
  const fixture=roadScene(),camera=new T.PerspectiveCamera();
  const vehicle=createDriving({...fixture,camera,roads:citySurfaceRoads,belowGradeRoad:liugenBelowGradeRoad});
  const start=direction>0?stations.west+3:stations.east-3,end=direction>0?stations.east-1:stations.west+1;
  const lateral=direction*2.2,entry=liugenWorld(start,lateral),yaw=Math.atan2(-dx*direction,-dz*direction);
  assert.ok(vehicle.spawn(vehicleCatalog[0],new T.Vector3(entry[0],fixture.ground(...entry),entry[1]),yaw,false)&&vehicle.enter());
  if(direction<0)vehicle.toggleView();
  let lowest=Infinity,frames=0;
  while((stationAt(vehicle.position)-end)*direction<0&&frames++<650){
   const u=stationAt(vehicle.position),look=liugenWorld(u+direction*14,lateral);
   const target=Math.atan2(vehicle.position.x-look[0],vehicle.position.z-look[1]);
   const angle=Math.atan2(Math.sin(target-vehicle.heading),Math.cos(target-vehicle.heading)),keys=new Set(['KeyW']);
   if(angle>.007)keys.add('KeyA');if(angle<-.007)keys.add('KeyD');
   vehicle.update(.05,keys,false);lowest=Math.min(lowest,vehicle.position.y);
   if(u>30&&u<430)assert.ok(camera.position.y<-.7,'camera stays below the cover');
  }
  assert.ok(frames<650&&lowest< -5.6);assert.equal(vehicle.health,100);
 }
});

test('the normal walking character enters the short cover and can also occupy its upper deck',async()=>{
 const bytes=readFileSync(new URL('../dist/avatar/figure.glb',import.meta.url));
 const avatar=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const {scene,ground,pavement,blocked,min,max}=roadScene(),camera=new T.PerspectiveCamera();
 const person=createStreetCharacter(scene,ground,avatar,blocked,pavement);
 const start=liugenWorld(stations.shortWest-8,.4),target=liugenWorld(stations.shortEast+18,.4);
 assert.ok(person.teleport([start[0],-4,start[1]],[target[0],-4,target[1]],true));
 person.setFirstPerson(true);
 const keys=new Set(['KeyW','ShiftLeft']);
 for(let i=0;i<410&&stationAt(person.root.position)<stations.shortEast+6;i++){
  person.update(.05,keys,camera,min,max);
  if(stationAt(person.root.position)>stations.shortWest+3&&stationAt(person.root.position)<stations.shortEast-3){
   assert.ok(person.root.position.y< -5.65&&camera.position.y< -3.4);
  }
 }
 assert.ok(stationAt(person.root.position)>stations.shortEast+5);
 const cross=liugenWorld((stations.shortWest+stations.shortEast)/2,0);
 assert.ok(person.teleport([cross[0],1.7,cross[1]],[cross[0],1,cross[1]-5],true));
 person.update(0,new Set(),camera,min,max);assert.ok(person.root.position.y>=0&&camera.position.y>1.65);
});
