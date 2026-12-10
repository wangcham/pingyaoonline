import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';
import {addGuchengStation} from '../dist/gucheng-station.js';
import {guchengStationForecourtBlocks} from '../dist/gucheng-station-forecourt.js';
import {stationWorld,stationLocal} from '../dist/gucheng-station-data.js';
import {createPavementSampler,createStreetCharacter} from '../dist/street-character.js';

const noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const scene=new T.Scene(),station=addGuchengStation(scene);
const context=station.root.getObjectByName('高铁站周边与绿化'),forecourt=context.userData.forecourt;
const ground=()=>0,pavement=createPavementSampler(scene,ground),surface=station.root.getObjectByName('车站连续可步行踏面');
assert.ok(surface.userData.walkableStairs);
scene.updateMatrixWorld(true);
const world=([u,v],y=0)=>{const [x,z]=stationWorld(u,v);return new T.Vector3(x,y,z);};
for(const id of ['southwest','northeast']){
 const flights=forecourt.ramps.filter(r=>r.id===id);
 assert.equal(flights.length,9);assert.equal(forecourt.stairs.filter(s=>s.id===id).length,35);
 assert.ok(flights.every(r=>r.y1>r.y0&&Math.abs((r.y1-r.y0)/(r.b-r.a))<.06));
 for(const f of flights){
  for(const t of [.12,.53,.88]){
   const point=world([f.a+(f.b-f.a)*t,f.v]),y=f.y0+(f.y1-f.y0)*t;
   let hit=new T.Raycaster(new T.Vector3(point.x,y+.2,point.z),new T.Vector3(0,-1,0),0,.4).intersectObject(surface)[0];
   assert.ok(hit&&Math.abs(hit.point.y-y)<.002,'ramp is a sloped walking surface');
  }
  const barrier=world([(f.a+f.b)*.5,f.front+.035],(f.y0+f.y1)*.5+1);
  assert.ok(guchengStationForecourtBlocks(barrier.x,barrier.y,barrier.z),'the rail prevents crossing directly between lanes');
 }
}
assert.notDeepEqual(forecourt.ramps.filter(r=>r.id==='southwest').map(r=>r.v),forecourt.ramps.filter(r=>r.id==='northeast').map(r=>r.v));
const lawn=station.root.getObjectByName('连续绿坡与前沿矮绿篱');
assert.ok(forecourt.green.planting.clusters>=18);
for(const [u,v,blocked] of [[0,-72.36,true],[-35.91,-72.68,false],[40.5,-72.0,false]]){
 const p=world([u,v],1.1);assert.equal(guchengStationForecourtBlocks(p.x,p.y,p.z),blocked);
}
for(const u of [-32,-15,0,15,29]){
 for(const v of [-47,-44,-39]){
  const hit=new T.Raycaster(world([u,v],6),new T.Vector3(0,-1,0),0,6).intersectObject(lawn)[0];
  assert.ok(hit&&Math.abs(hit.point.y-(.26+(v+48.2)/11.4*3.68))<.002,'continuous grass surface between both flights');
 }
}
const bytes=readFileSync(new URL('../dist/avatar/figure.glb',import.meta.url));
const asset=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const player=createStreetCharacter(scene,ground,asset,guchengStationForecourtBlocks,pavement),camera=new T.PerspectiveCamera();
player.setFirstPerson(true);
const min=new T.Vector3(-5000,-2,4000),max=new T.Vector3(-2500,15,6500),forward=new Set(['KeyW']),stopped=new Set();
const walked={};
for(const [id,route] of Object.entries({...forecourt.routes,...forecourt.approaches})){
 const elevated=id in forecourt.routes;
 const start=world(route[0],1.7),next=world(route[1],1.7);
 assert.ok(player.teleport(start.toArray(),next.toArray(),true),id+' lower entrance');
 const waypoints=route.slice(1).concat(route.slice(0,-1).reverse());
 let distance=0,maximum=0,previous=player.root.position.clone(),frames=0,step=.05;
 for(const [index,waypoint] of waypoints.entries()){
  const target=world(waypoint);
  let remaining=Infinity,f=0;
  while(f++<600){
   const place=player.root.position;
   remaining=Math.hypot(target.x-place.x,target.z-place.z);
   if(remaining<.075)break;
   player.facePoint(target);player.update(step,forward,camera,min,max);
   maximum=Math.max(maximum,place.y);
   const travelled=previous.distanceTo(place);assert.ok(Math.abs(previous.y-place.y)<.28,id+' feet stay on the tread');
   distance+=travelled;previous.copy(place);frames++;
  }
  assert.ok(remaining<.075,id+' stalled at '+index+' target '+waypoint+' from '+stationLocal(player.root.position.x,player.root.position.z)+' y='+player.root.position.y);
  if(index===route.length-2)assert.ok(elevated?Math.abs(player.root.position.y-3.94)<.04:player.root.position.y<.24,id+' reaches its destination');
  // Release the controls at each turn. Heading is driven through facePoint
  // and ordinary W input. Teleport is used only once at the plaza entrance.
  for(let i=0;i<5;i++)player.update(step,stopped,camera,min,max);
 }
 assert.ok(player.root.position.y<.24&&(elevated?maximum>3.90:maximum<.24),id+' returns to the plaza or the station road');
 walked[id]={metres:+distance.toFixed(2),inputFrames:frames,top:+maximum.toFixed(3)};
}
console.log(JSON.stringify({walking:walked,groundSamples:69,rails:18}));
