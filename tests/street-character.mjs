import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';
import {createPavementSampler,createStreetCharacter,createStreetPlayer,createPedestrianRig,streetAvatarCatalog} from '../dist/street-character.js';
const bytes=readFileSync(new URL('../dist/avatar/figure.glb',import.meta.url));
const asset=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const passer=createPedestrianRig(asset);
const hand=side=>passer.root.getObjectByName('Elbow'+side).localToWorld(new T.Vector3(0,-.25,0));
const passerHead=passer.root.getObjectByName('Head');
for(const name of ['wave','talk','nod','watch','look','stretch']){
  for(let i=1;i<=30;i++)passer.update(.05,0,name,i/60);
  if(name==='wave')assert.ok(hand('R').y>1.45&&hand('R').x>.3);
  if(name==='talk')assert.ok(hand('R').z>.25&&hand('L').z>.2);
  if(name==='nod')assert.ok(passerHead.rotation.x>.2);
  if(name==='watch')assert.ok(hand('L').y>1.1&&passerHead.rotation.x>.45);
  if(name==='look')assert.ok(hand('R').y>1.57&&hand('R').z>.12);
  if(name==='stretch')assert.ok(hand('R').y>passer.height&&hand('L').y>passer.height);
  passer.update(.05,0);
  assert.ok(hand('R').y<.85&&hand('L').y<.85&&Math.abs(passerHead.rotation.x)<.01,
    name+' does not leave a pose on the next idle frame');
}
const flat=()=>0,noWall=()=>false,min=new T.Vector3(-100,0,-100),max=new T.Vector3(100,10,100),keys=new Set();
const scene=new T.Scene();
const trunk=new T.InstancedMesh(new T.BoxGeometry(.6,3,.6),new T.MeshStandardMaterial(),1);
trunk.setMatrixAt(0,new T.Matrix4().makeTranslation(0,1.5,0));scene.add(trunk);
const curb=new T.Mesh(new T.BoxGeometry(4,.18,1),new T.MeshStandardMaterial());curb.position.set(4,.09,0);scene.add(curb);
const pavement=createPavementSampler(scene,flat);
assert.equal(pavement.blocked(0,0),true,'tree trunk blocks spawn even without a building record');
assert.equal(pavement.blocked(.5,0),true,'body clearance keeps shoulders away from a trunk');
assert.equal(pavement.occluded(0,2,0),true,'tree trunk also obstructs the camera');
assert.equal(pavement.occluded(4,2,0),false,'camera can look over low fixtures');
assert.equal(pavement.blocked(4,0),false,'a low pavement curb remains walkable');
assert.ok(Math.abs(pavement(4,0)-.18)<1e-6);
const player=createStreetCharacter(scene,flat,asset,noWall,pavement),camera=new T.PerspectiveCamera(56,16/9,.25,100);
assert.ok(player.teleport([0,4,0],[0,0,1]));
assert.ok(!pavement.blocked(player.root.position.x,player.root.position.z),'spawn moves out of the tree fixture');
player.update(0,keys,camera,min,max);
const cameraTarget=new T.Vector3(player.root.position.x,1.02,player.root.position.z);
assert.ok(camera.position.distanceTo(cameraTarget)>=3.8,'spawn provides an unobstructed follow view');
for(let t=.1;t<=1;t+=.1){const q=cameraTarget.clone().lerp(camera.position,t);assert.ok(!pavement.occluded(q.x,q.y,q.z),'spawn camera does not look through a tree');}
player.teleport([0,1,-2],[0,1,1]);player.root.visible=true;
for(let i=0;i<70;i++)player.update(.05,new Set(['KeyW']),camera,min,max);
assert.ok(player.root.position.z<-.57,'walking cannot pass through a tree trunk');
const skin=player.root.getObjectByName('StreetAvatar');
assert.ok(new T.Box3().setFromObject(skin).getSize(new T.Vector3()).y>1.6,'original adult model is not shrunk to fix perspective');
for(const side of ['L','R']){
 const shadow=player.root.getObjectByName('角色脚底接触阴影 · Foot'+side);
 const point=shadow.getWorldPosition(new T.Vector3());
 assert.ok(Math.abs(point.y-pavement(point.x,point.z)-.012)<1e-6,'contact shadow stays on the walking surface');
 assert.ok(shadow.material.transparent&&!shadow.material.depthWrite);
}
let wall=false;
const crowded=createStreetCharacter(new T.Scene(),flat,asset,(x,y,z)=>wall&&z<-.9),follow=new T.PerspectiveCamera(56,16/9,.25,100);
crowded.teleport([0,1,0],[0,1,1]);crowded.update(.05,keys,follow,min,max);
assert.ok(follow.position.distanceTo(new T.Vector3(0,1.02,0))>5.5,'open street leaves comfortable framing');
wall=true;crowded.update(.05,keys,follow,min,max);
assert.ok(follow.position.z>-.9,'camera does not cross the wall');
assert.equal(crowded.root.getObjectByName('StreetAvatar').material.opacity,0,'very close camera fades the avatar instead of showing a giant head');
const ridingMaterial=crowded.ridingSkin().material;
assert.equal(ridingMaterial.opacity,1,'mounting clears the walking camera fade');
assert.ok(!ridingMaterial.transparent&&ridingMaterial.depthWrite);
assert.notEqual(ridingMaterial,passer.root.getObjectByName('StreetAvatar').material);
const near=follow.position.clone();wall=false;crowded.update(.016,keys,follow,min,max);
assert.ok(follow.position.distanceTo(near)<.5,'camera recovers smoothly after leaving a wall');
for(let i=0;i<100;i++)crowded.update(.05,keys,follow,min,max);
assert.equal(crowded.root.getObjectByName('StreetAvatar').material.opacity,1);
assert.equal(asset.scene.getObjectByName('StreetAvatar').material.opacity,1,'fading never changes the shared source model');
const againstWall=createStreetCharacter(new T.Scene(),flat,asset,(x,y,z)=>z< -1.2);
assert.ok(againstWall.teleport([0,1,0],[0,1,1]));
assert.ok(againstWall.root.position.z>2,'initial spawn reserves room for the follow camera');

const strideCamera=new T.PerspectiveCamera();
const forwardKeys=new Set(['KeyW']),runKeys=new Set(['KeyW','ShiftLeft']),backKeys=new Set(['KeyS']);
function onStreet(obstacle=noWall){
 const controller=createStreetCharacter(new T.Scene(),flat,asset,obstacle);
 assert.ok(controller.teleport([0,1,0],[0,1,4]));
 return controller;
}
function travel(controller,controls,seconds,fps){
 for(let frame=0;frame<Math.round(seconds*fps);frame++)controller.update(1/fps,controls,strideCamera,min,max);
}

// Measure the *same material point* across contact frames. The centre of a
// rolling shoe can move while its heel or toe is correctly planted.
function measureStride(controls,fps){
 const controller=onStreet(),skin=controller.root.getObjectByName('StreetAvatar');
 const {position,skinIndex}=skin.geometry.attributes;
 const shoes=['FootL','FootR'].map(name=>{
  const shoe=[];
  for(let i=0;i<position.count;i++){
   if(position.getY(i)<.001&&skin.skeleton.bones[skinIndex.getX(i)].name===name)shoe.push(i);
  }
  assert.ok(shoe.length>=3,'the foot has measurable sole geometry');
  return shoe;
 });
 function shoePositions(){
  controller.root.updateMatrixWorld(true);
  return shoes.map(shoe=>shoe.map(i=>skin.getVertexPosition(i,new T.Vector3()).applyMatrix4(skin.matrixWorld)));
 }
 travel(controller,controls,1.5,fps);
 const start=controller.root.position.clone(),contacts=[[],[]],lift=[0,0];
 let previous=shoePositions();
 for(let frame=0;frame<2*fps;frame++){
  controller.update(1/fps,controls,strideCamera,min,max);
  const current=shoePositions();
  current.forEach((shoe,side)=>{
   const lowest=shoe.reduce((index,p,i)=>p.y<shoe[index].y?i:index,0);
   const a=shoe[lowest],b=previous[side][lowest];
   lift[side]=Math.max(lift[side],a.y);
   assert.ok(a.y>-.003,'shoe sole does not penetrate the street');
   if(a.y<.012&&b.y<.012)contacts[side].push(Math.hypot(a.x-b.x,a.z-b.z)*fps);
  });
  previous=current;
 }
 const speed=controller.root.position.distanceTo(start)/2;
 for(const [side,speeds] of contacts.entries()){
  assert.ok(speeds.length>fps*.22,'each shoe regularly makes contact during steady locomotion');
  assert.ok(lift[side]>.025,'each shoe comes off the ground for its swing');
  speeds.sort((a,b)=>a-b);
  const drift=speeds[Math.floor(speeds.length/2)];
  assert.ok(drift<.08,
   `Foot${side===0?'L':'R'} slides at ${drift.toFixed(3)} m/s when planted (travel ${speed.toFixed(2)} m/s at ${fps} Hz)`);
 }
 return speed;
}
const walk30=measureStride(forwardKeys,30),walk90=measureStride(forwardKeys,90);
const run30=measureStride(runKeys,30),run90=measureStride(runKeys,90);
for(const [walkSpeed,runSpeed] of [[walk30,run30],[walk90,run90]]){
 assert.ok(walkSpeed>1&&walkSpeed<2&&runSpeed>walkSpeed*1.6,'a sustained run overtakes a walk');
}
assert.ok(Math.abs(walk30-walk90)<.03&&Math.abs(run30-run90)<.07,'steady travel speed is independent of frame rate');

const stopped=onStreet((x,y,z)=>z>2);
travel(stopped,runKeys,2,60);
const stoppedAt=stopped.root.position.clone(),stoppedHip=stopped.root.getObjectByName('HipL');
const restingPose=stoppedHip.quaternion.clone();
for(let i=0;i<45;i++){
 stopped.update(1/60,runKeys,strideCamera,min,max);
 assert.ok(stoppedHip.quaternion.angleTo(restingPose)<.12,'holding Shift and W against a wall settles the legs');
}
assert.ok(stoppedAt.z>1&&stopped.root.position.distanceTo(stoppedAt)<.003,'the player reached the wall and stopped');

const turning=onStreet();
travel(turning,forwardKeys,1,60);
const turnStart=turning.root.position.clone();
for(let i=0;i<75;i++){
 const before=turning.root.position.clone();
 turning.update(1/60,backKeys,strideCamera,min,max);
 const movement=turning.root.position.clone().sub(before);
 const facing=new T.Vector3(Math.sin(turning.root.rotation.y),0,Math.cos(turning.root.rotation.y));
 assert.ok(movement.dot(facing)*60>-.15,'a direction reversal turns the body before it strides backwards');
}
assert.ok(turning.root.position.z<turnStart.z-.6&&Math.cos(turning.root.rotation.y)<-.9,'S completes the turn and moves towards the camera');
console.log('Avatar: scale, camera, obstacles, planted soles at two frame rates, turning and stopping passed.');

assert.deepEqual(streetAvatarCatalog.map(model=>model.id).sort(),['naiwa','traveller','woman']);
for(const model of streetAvatarCatalog){
 const data=readFileSync(new URL('../dist/avatar/'+model.file,import.meta.url));
 const gltf=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
 const walker=createStreetPlayer(new T.Scene(),flat,{[model.id]:gltf},noWall);
 assert.ok(walker.teleport([0,1,0],[0,1,4]));
 assert.ok(['idle','walk','run','jump'].every(name=>gltf.animations.some(clip=>clip.name===name)),model.id+' has every player animation');
 travel(walker,forwardKeys,1.5,60);
 const distance=walker.root.position.length();
 travel(walker,runKeys,1.5,60);
 assert.ok(distance>.6&&walker.root.position.length()-distance>distance*1.7,model.id+' walks and runs');
 walker.setFirstPerson(true);
 travel(walker,keys,.4,60);
 assert.ok(Math.abs(strideCamera.position.y-model.eyeHeight)<.001,model.id+' uses its own eye height');
 walker.jump();
 travel(walker,keys,.3,60);
 assert.ok(strideCamera.position.y>model.eyeHeight+.5,model.id+' leaves the pavement');
 travel(walker,keys,1,60);
 assert.ok(Math.abs(strideCamera.position.y-model.eyeHeight)<.001,model.id+' lands on the pavement');
}
console.log('Playable avatars: walk, run, jump, landing and first-person height passed.');

const rainWalker=createPedestrianRig(asset);
rainWalker.root.position.set(-355,1.4,164);rainWalker.root.rotation.y=1.27;rainWalker.root.scale.setScalar(.92);
const dryHeight=rainWalker.height;
for(let frame=0;frame<80;frame++){
 rainWalker.update(.05,1.2,frame<40?'wave':'talk',frame%40/40);
 assert.equal(rainWalker.root.getObjectByName('雨天撑伞'),undefined);
 assert.equal(rainWalker.height,dryHeight);
}

{
 const street=new T.Scene();
 const rail=new T.Mesh(new T.BoxGeometry(20,.045,.025),new T.MeshBasicMaterial());
 rail.position.y=1.05;
 street.add(rail);
 const runner=createStreetCharacter(new T.Scene(),flat,asset,noWall,createPavementSampler(street,flat));
 for(const x of [0,11]){
  assert.ok(runner.teleport([x,0,-2],[x,0,1]));
  for(let i=0;i<30;i++)runner.update(.05,runKeys,camera,min,max);
  if(x===0)assert.ok(runner.root.position.z<-.27&&runner.root.position.z>-.5,'sprinting stops just before a thin rail');
  else assert.ok(runner.root.position.z>1,'can run through the opening past the rail');
 }
}
