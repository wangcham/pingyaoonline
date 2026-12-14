import assert from 'node:assert/strict';
import * as T from 'three';
import {createBikeTraffic} from '../dist/bike-traffic.js';
import {createPedestrianView} from '../dist/street-character.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {addParkedScooters} from '../dist/street-scooters.js';
import {indexBikeParking} from '../dist/bike-parking.js';
import {createDriving} from '../dist/driving.js';
import {westGroundHeight} from '../dist/west-terrain.js';

const fills=[];
globalThis.document={createElement:()=>({getContext:()=>({
  fillText(){fills.push(this.fillStyle);},fillRect(){fills.push(this.fillStyle);}
})})};
let seed=119;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1.7,.1,5000);
const mall=new T.Group();
mall.position.set(55,0,20);mall.rotation.y=Math.PI/2;scene.add(mall);
const {meshes}=addParkedScooters(mall,[{u:1,v:3,angle:0},{u:2,v:3,angle:0}]);
const grid=indexBikeParking(scene),first=new T.Vector3(58,1.66,19);
const bike=grid.nearest(first);
assert.ok(bike.position.distanceTo(new T.Vector3(58,0,19))<.001);
grid.updateNumbers(new T.Vector3(55,1.6,19));
assert.equal(scene.getObjectByName('停放电动车 · 后牌号码').geometry.drawRange.count,60);
let wall=true;
const pavement=Object.assign(()=>0,{covers:()=>false,blocked:()=>false,invalidate(){}});
const drive=createDriving({scene,camera,roads:[],pavement,ground:()=>0,blocked:()=>wall,min:{x:-200,z:-200},max:{x:200,z:200}});
assert.equal(drive.takeBike(bike,0,false),false);
assert.equal(grid.nearest(first),bike,'blocked launch restores every part');
wall=false;assert.ok(drive.takeBike(bike,0,false));assert.ok(drive.enter());
assert.equal(drive.spec.id,'ebike');
grid.updateNumbers(new T.Vector3(55,1.6,19));
assert.equal(scene.getObjectByName('停放电动车 · 后牌号码').geometry.drawRange.count,30);
const plate=scene.getObjectByName('电动车后牌');
assert.equal(plate.userData.number,bike.slot.number);
assert.deepEqual(fills.slice(-5),['#0752c2','#ffffff','#0752c2','#ffffff','#ffffff']);
const matrix=new T.Matrix4();
for(const mesh of meshes){
  mesh.getMatrixAt(0,matrix);assert.equal(matrix.determinant(),0);
  mesh.getMatrixAt(mesh.count-1,matrix);assert.notEqual(matrix.determinant(),0);
}
drive.park();
assert.notEqual(grid.nearest(first),bike);
assert.ok(drive.enter());drive.park();
assert.ok(drive.takeBike(grid.nearest(first),0,false));
assert.equal(grid.nearest(first),bike);
for(const mesh of meshes){mesh.getMatrixAt(0,matrix);assert.notEqual(matrix.determinant(),0);}
assert.equal(drive.takeBike(bike,0,false),true);
const view=createPedestrianView(camera),cars={driving:false,contains:()=>false};
const update=createBikeTraffic({scene,roads:citySurfaceRoads,ground:westGroundHeight,pavement,blocked:()=>false,cars,player:{visible:false},view});
const group=scene.getObjectByName('平遥街头骑行');
const trikes=group.getObjectByName('街头骑行 · 货运三轮车');
const tires=group.getObjectByName('街头车流 · 车轮');
const step=(ms,minutes=840)=>{
  view.refresh(cars.driving);
  update(ms/1000,camera.position,minutes,true,ms);
  const {drawn,low}=group.userData;
  assert.ok(drawn<=(low?6:10));
  assert.equal(group.getObjectByName('街头骑行 · 转动车轮').count,drawn*2+trikes.count);
  assert.equal(tires.count,group.userData.cars*4);
  assert.ok(group.userData.cars<=(low?3:5));
  return drawn;
};
function measure(x,y,z,tx,tz,speed,ms,minutes=840){
  camera.position.set(x,y,z);camera.lookAt(tx,y,tz);
  const forward=camera.getWorldDirection(new T.Vector3());
  let autoFrames=0,trikeFrames=0;
  let sum=0,frames=0,peak=0,empty=0,wait=0,maxWait=0,maxDraws=0;
  const t=performance.now();
  for(let i=0;i<1200;i++){
    const n=step(ms,minutes);
    autoFrames+=group.userData.cars;trikeFrames+=trikes.count;
    if(!n){empty++;wait+=ms;maxWait=Math.max(wait,maxWait);}else wait=0;
    maxDraws=Math.max(maxDraws,group.children.filter(m=>m.visible).length);
    peak=Math.max(n,peak);sum+=n;frames++;
    camera.position.addScaledVector(forward,speed*ms/1000);
  }
  const avg=sum/frames;
  console.log({x,z,speed,ms,minutes,avg,autoFrames,trikeFrames,peak,empty,maxWait,maxDraws,simulationMs:(performance.now()-t)/frames});
  assert.ok(maxDraws<=10);
  if(x===-510)assert.equal(autoFrames,0,'no sedans in the walled city');
  if(minutes===840){
    assert.ok(avg>=2&&maxWait<2000);
    assert.ok(trikeFrames>0);
    if(x===-1875)assert.ok(autoFrames>frames,'sedans on the main street');
  }
  return avg;
}
const day=measure(-1875,3.8,134.5,-1810,128,0,16);
measure(-510,2,-65,-399,-87,0,16);
measure(-1875,3.8,134.5,-1810,128,3,16);
cars.driving=true;
measure(-510,2,-65,-399,-87,5,16);
measure(-1875,3.8,134.5,-1810,128,0,42);
assert.equal(group.userData.low,true);
cars.driving=false;
measure(-510,2,-65,-399,-87,0,16,120);
assert.equal(group.userData.low,false);
const night=measure(-1875,3.8,134.5,-1810,128,0,16,120);
assert.ok(day>night);
camera.position.y=60;step(16);assert.equal(group.visible,false);
