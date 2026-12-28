// Read the authored structures without replacing their meshes or colliders.
import * as T from 'three';
import assert from 'node:assert/strict';
import {addPingyaoSchool} from '../dist/pingyao-school.js';
import {schoolAngle,schoolToWorld,schoolNorthEntrance} from '../dist/pingyao-school-data.js';
import {addGuchengStation} from '../dist/gucheng-station.js';
import {stationWorld,stationSite} from '../dist/gucheng-station-data.js';
import {createPavementSampler} from '../dist/street-character.js';
import {findSupport} from '../dist/life-actions.js';
import {createWestNeighbourhoodSteps} from '../dist/west-neighbourhood.js';
import {westNeighbourBlocks} from '../dist/west-neighbourhood-data.js';
import {liugenGardenPoint} from '../dist/liugen-garden.js';
import {sampleScene} from '../dist/life-street.js';
import {streamCity} from '../dist/mobile-tiles.js';
import {home,tileSize} from '../dist/tile-grid.js';
const noop=()=>{},ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
const scene=new T.Scene(),campus=addPingyaoSchool(scene);
const station=addGuchengStation(scene);
scene.updateMatrixWorld(true);
const root=new T.Group(),ground=createPavementSampler(scene,()=>0);
function probe([x,z],angle){
  root.position.set(x,0,z);root.rotation.y=angle;
  const floor=ground(x,z);
  const result=findSupport(root,ground,()=>false,'sit');
  const height=Math.max(...[-.025,0,.025].map(delta=>{
    const d=result?.back/100+delta;
    return ground.support(x-Math.sin(angle)*d,z-Math.cos(angle)*d,floor);
  }));
  console.log([x,z],floor,height,result);
  assert.ok(result&&Math.cos(angle-result.yaw)>.9);
  assert.ok(findSupport(root,ground,()=>false,'sit',true));
  assert.ok(Math.abs(height-floor-result.height/100)<.03);
}
const benches=campus.root.userData.campusDetails.facilities.filter(item=>item.kind==='bench');
assert.ok(benches.length);
for(const {u,v} of benches.slice(0,2))probe(schoolToWorld(u,v+.59),schoolAngle);
for(const u of [-101,100]){
  probe(stationWorld(u,-71.1),stationSite.angle+Math.PI);
  const [x,z]=stationWorld(u+3.25,-70);
  const ray=new T.Raycaster(new T.Vector3(x,4,z),new T.Vector3(0,-1,0),0,2);
  assert.ok(ray.intersectObject(scene,true).some(hit=>hit.point.y>3),'existing shelter above waiting bay');
}
console.log('authored seats and both station waiting bays verified');
const [wu,wv]=schoolNorthEntrance.wall;
const [wx,wz]=schoolToWorld(wu,wv-.97);
root.position.set(wx,0,wz);
const stone=findSupport(root,ground,()=>false,'lean');
assert.ok(stone&&Math.cos(stone.yaw-schoolAngle)<-.999,'north wall should face away from the original stonework');
assert.ok(Math.abs(stone.back-25)<=2);
console.log('north entrance wall',stone);
const bays=station.root.children.find(o=>o.userData.parkingSpaces)?.userData.parkingSpaces;
assert.ok(bays?.length>=5);
for(const {x,z,angle} of [bays[0],bays[4]]){
  for(const side of [-1,1]){
    const yaw=angle+side*Math.PI/2;
    root.position.set(x+Math.sin(yaw)*1.35,0,z+Math.cos(yaw)*1.35);
    const lean=findSupport(root,ground,()=>false,'lean');
    assert.ok(lean&&Math.cos(lean.yaw-yaw)>.999,'face away from the existing car door');
    assert.ok(Math.abs(lean.back-20)<=2);
    assert.equal(findSupport(root,ground,()=>false,'sit'),undefined);
  }
}
console.log('both sides of two original station cars verified');
const garden=new T.Scene();
for(const step of createWestNeighbourhoodSteps(garden,westNeighbourBlocks.find(b=>b.id==='C04-09'))){}
garden.updateMatrixWorld(true);
const surface=createPavementSampler(garden,()=>0);
const [x,z]=liugenGardenPoint(13.32,13.19);
assert.ok(Math.abs(surface.support(x,z,0)-1.33)<.02);
for(let i=0;i<3;i++){
  const pose=sampleScene({x,z,start:0,end:30000,kind:'chess'},10000,i);
  assert.ok(Math.abs(surface(pose.x,pose.z)-pose.y)<.01);
  if(i===2)continue;
  const [,,height,back]=pose.state;
  const seat=surface.support(pose.x-Math.sin(pose.yaw)*back/100,pose.z,0);
  assert.ok(Math.abs(seat-pose.y-height/100)<.01);
}
console.log('original chess board, stone seats and standing clearance verified');

// A single test payload ends just before a tile seam. Reading the adjacent
// visible wall must not request another tile or turn an absent tile into one.
const city=streamCity(new T.Scene(),noop),fetchBefore=globalThis.fetch;
const seam=home[0]+tileSize/2,z0=Math.round(home[1]);
const face=Math.round((seam-.23)*1000),lo=(z0-2)*1000,hi=(z0+2)*1000;
let requests=0;
globalThis.fetch=async()=>{
  requests++;
  return {ok:true,json:async()=>({parts:[],walls:[],ground:[
    0xabcdef,face,-5000,lo,face,5000,lo,face,5000,hi,
    0xabcdef,face,-5000,lo,face,5000,hi,face,-5000,hi
  ]})};
};
try{
  await city.load(0,0);
  root.position.set(seam+.2,city.ground(seam+.2,z0),z0);
  const edge=findSupport(root,city.pavement,city.blocked,'lean');
  assert.ok(edge&&Math.sin(edge.yaw)>.999&&edge.back===18);
  root.position.set(seam-.41,city.ground(seam-.41,z0+8),z0+8);
  assert.equal(city.blocked(seam+.1,1,z0+8),true);
  assert.equal(findSupport(root,city.pavement,city.blocked,'lean'),undefined);
  assert.equal(requests,1);
}finally{globalThis.fetch=fetchBefore;}
console.log('tile boundary probes keep original loading and collision behaviour');
