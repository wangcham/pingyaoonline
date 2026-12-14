import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';
import {createSchoolCrowd,dismissalStops} from '../dist/school-crowd.js';
const bytes=readFileSync(new URL('../dist/avatar/figure.glb',import.meta.url));
const asset=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const scene=new T.Scene(),cars={driving:false,spec:{id:'sedan'},heading:0,speed:4};
const update=createSchoolCrowd(scene,asset,()=>0,{covers:()=>false},cars);
assert.equal(dismissalStops.length,4);
for(const stop of dismissalStops){
 const eye=new T.Vector3(...stop.eye),group=scene.children[0];
 update(.05,eye,720,true);assert.ok(group.visible);assert.equal(group.children.length,10);
 const first=group.children[0],p=first.position.clone();
 update(.1,eye,720,true);assert.ok(first.position.distanceTo(p)>.09);
 const delta=first.position.clone().sub(p);
 update(.05,eye,440,true);const q=first.position.clone();
 update(.1,eye,440,true);assert.ok(first.position.clone().sub(q).dot(delta)<0||Math.abs(first.position.clone().sub(q).dot(delta))<.00001);
 cars.driving=true;cars.position=first.position.clone();update(.05,eye,440,true);update(.1,eye,440,true);
 assert.ok(first.rotation.z>0);cars.driving=false;
 for(let i=0;i<40;i++)update(.1,eye,440,true);
 assert.equal(first.rotation.z,0);update(.05,eye,900,true);assert.equal(group.visible,false);
 console.log(stop.name,'passed');
}
const base=asset.scene.getObjectByProperty('isSkinnedMesh',true).geometry.attributes;
for(const stop of dismissalStops){
 const eye=new T.Vector3(...stop.eye);
 update(.05,eye,720,true);
 const walker=scene.children[0].children[0],kit=walker.getObjectByProperty('isSkinnedMesh',true).geometry.attributes;
 assert.ok(walker.getObjectByName('学生书包').children.length>=6);
 let changed=0;
 for(let i=0;i<base.color.count;i++){
   const isSkin=base.color.getX(i)>.7&&base.color.getZ(i)<.5;
   if(isSkin||base.position.getY(i)<.09){
     for(const channel of ['getX','getY','getZ'])assert.ok(Math.abs(kit.color[channel](i)-base.color[channel](i))<.005);
   }else if(Math.abs(kit.color.getZ(i)-base.color.getZ(i))>.1)changed++;
 }
 assert.ok(changed>20);
 for(let i=0;i<185;i++){
   const before=walker.position.clone(),yaw=walker.rotation.y;
   update(.1,eye,720,true);
   const step=walker.position.distanceTo(before);
   assert.ok(step>.1&&step<.11,'steady gait through the turn');
   assert.ok(Math.abs(walker.rotation.y-yaw)<.07,'no sudden 90 degree pivot');
 }
 update(.1,eye,900,true);
}
console.log('Four school outfit masks, bag details and gradual turns passed.');
const eye=new T.Vector3(...dismissalStops[0].eye);
update(.05,eye,720,true,true);
const [student,peer]=scene.children[0].children;
const coat=student.getObjectByProperty('isSkinnedMesh',true).material;
assert.notEqual(coat,peer.getObjectByProperty('isSkinnedMesh',true).material);
let hidden=0,fading=0,reentered=false;
for(let i=0;i<320;i++){
 const pos=student.position.clone(),visible=student.visible;
 update(.1,eye,720,true,true);
 if(visible&&student.visible)assert.ok(student.position.distanceTo(pos)<.11);
 if(!student.visible)hidden++;
 else if(hidden)reentered=true;
 if(coat.opacity>0&&coat.opacity<1){
  fading++;
  assert.equal(student.getObjectByName('学生书包').material.opacity,coat.opacity);
  assert.equal(student.getObjectByName('雨天撑伞'),undefined);
 }
}
assert.ok(hidden>10&&fading>15&&reentered);
assert.equal(coat.opacity,1);
console.log('No visible endpoint jump; bag fades with coat, no umbrella');
import {schoolFlow,schoolGateNote} from '../dist/school-crowd.js';
assert.match(dismissalStops[2].keywords,/平遥现代职业技术学校/);
assert.ok(dismissalStops.filter(stop=>stop.keywords.includes('职中')).length===1);
for(const [from,to,direction,name] of [[400,480,-1,'早晨上学'],[695,755,1,'午间放学'],[810,865,-1,'午后返校'],[1030,1110,1,'傍晚放学']]){
 assert.equal(schoolFlow(from-1),0);
 assert.equal(schoolFlow(from),direction);
 assert.equal(schoolFlow(to-1),direction);
 assert.equal(schoolFlow(to),0);
 assert.ok(schoolGateNote(from).includes('正在'+name));
 assert.ok(schoolGateNote(from-1).includes('下一时段 · '+name));
}
assert.match(schoolGateNote(1200),/次日.*06:40/);
console.log('School search alias and four daily schedule windows passed');
