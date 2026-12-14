import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';
import {createPedestrianView,createPedestrianRig} from '../dist/street-character.js';
import {createPedestrians} from '../dist/pedestrians.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {projectOnSegment,segments} from '../dist/geography.js';

const bytes=readFileSync(new URL('../dist/avatar/figure.glb',import.meta.url));
const asset=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const camera=new T.PerspectiveCamera(60,1,.1,1000);
camera.position.y=1.6;
const view=createPedestrianView(camera),parent=new T.Group();
const person=createPedestrianRig(asset,0,view);
parent.add(person.root);
parent.position.set(0,0,-10);
view.refresh(false);
function checkVisible(expected){
  person.update(.1,1);
  assert.equal(person.root.visible,expected);
}
checkVisible(true);
parent.position.x=6;checkVisible(true); // A shoulder is still inside the frame.
parent.position.x=10;checkVisible(false);
parent.position.set(0,0,8);checkVisible(false);
parent.position.z=-43;checkVisible(false);
view.refresh(true);checkVisible(true);
parent.position.z=-61;checkVisible(false);
parent.position.z=-12;
camera.rotation.x=Math.PI/2;view.refresh(false);checkVisible(false);
camera.rotation.x=0;view.refresh(false);checkVisible(true);

globalThis.document={createElement:()=>({getContext:()=>({scale(){}})})};
const scene=new T.Scene(),ground=()=>0,pavement=Object.assign(()=>.1765,{prepare(){},covers:()=>true,blocked:()=>false});
const road=citySurfaceRoads.find(r=>r[2]==='南大街');
const lines=segments(road[3]);
const crowd=createPedestrians({scene,camera,world:{},roads:[road],asset,ground,pavement,
  blocked:()=>false,cars:{driving:false,contains:()=>false},player:{visible:false},phrases:()=>[]});
const walkers=()=>scene.getObjectByName('街道路人').children.filter(o=>!o.isSprite);
camera.position.set(-171,1.85,254);
camera.lookAt(-192,1.85,165);
crowd.update(.05,true);
const visible=walkers().filter(o=>o.visible);
assert.ok(visible.length>=2);
for(const {position:p} of walkers()){
  const distance=Math.min(...lines.map(line=>projectOnSegment([p.x,p.z],line).distance));
  assert.ok(distance>1&&distance<2.1,'South Street walkers stay inside the 5 m stone paving');
}
const near=visible.find(o=>o.position.distanceTo(camera.position)<15);
const start=near.position.clone(),pool=walkers().length;
camera.rotateY(Math.PI);
for(let i=0;i<10;i++)crowd.update(.05,true);
assert.ok(!near.visible&&near.position.distanceTo(start)>.2,'hidden walkers keep moving');
assert.ok(walkers().some(o=>o.visible),'people also walk behind the starting camera');
camera.rotateY(Math.PI);
crowd.update(.01,true);
assert.ok(near.visible&&near.position.distanceTo(start)<1.2,'same walker returns in one frame');
assert.equal(walkers().length,pool);
console.log('Old town pavement, turning, distance and pedestrian frustum checks passed.');
// Follow the long paved section south of the market tower. The walkers
// falling behind should release slots before the road ahead empties.
camera.position.set(-101,1.85,552);
const forward=new T.Vector3(-.24,0,-1).normalize();
camera.lookAt(camera.position.clone().add(forward));
let emptyFrames=0;
for(let i=0;i<600;i++){
  camera.position.addScaledVector(forward,.3);
  crowd.update(.1,true);
  const people=walkers();
  assert.ok(people.length<=10);
  emptyFrames=people.some(o=>o.visible)?0:emptyFrames+1;
  assert.ok(emptyFrames<20,'pedestrian pool replenishes during a 180 m walk');
}
