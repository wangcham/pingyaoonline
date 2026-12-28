// Exercise real skeletons and accessories across many distinct district plans.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';
import {createSharedCrowd} from '../dist/shared-crowd.js';
import {compilePlan} from '../dist/street-plan.js';

const bytes=readFileSync(new URL('../dist/avatar/figure.glb',import.meta.url));
const asset=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,2,.1,100);
camera.position.set(0,1.6,5);
const origin=new T.Vector3(),all=new Set(),byStyle=new Map(),packColors=new Map();
const documentBefore=globalThis.document;
globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})};
let crowd,grounds=0;
try{
  crowd=createSharedCrowd({scene,camera,asset,roads:[],ground:()=>{grounds++;return 0;},blocked:()=>false});
}finally{globalThis.document=documentBefore;}
const group=scene.getObjectByName('街道路人');
let peak=0,samples=0;
for(let i=0;i<100;i++){
  const zone=['station','school','park','oldTown','west','residential'][i%6];
  const paths=Array.from({length:6},(_,j)=>[zone+'-'+i+'-'+j,-6,-8-j*3,1,0,12,.34,2,zone]);
  const plan={paths},time=i*4.2;
  const expected=compilePlan(plan)(0,0,time);
  crowd.setPlan(plan);
  crowd.receive({updates:[],conditions:{umbrella:i%3===0}});
  crowd.update(origin,time);
  assert.equal(group.children.length,expected.length);
  peak=Math.max(peak,expected.length);
  for(const root of group.children){
    all.add(root);samples++;
    const w=expected.find(p=>p.id===root.userData.residentId);
    assert.equal(root.userData.role,w.role);
    assert.equal(root.rotation.z,0);
    const skin=root.getObjectByProperty('isSkinnedMesh',true);
    const pack=root.getObjectByName('学生书包'),bag=root.getObjectByName('居民购物袋');
    assert.equal(!!pack?.visible,w.role==='学生');
    assert.equal(!!bag?.visible,w.style%5===1);
    if(pack?.visible){
      const color=pack.material.color.getHex();
      if(packColors.has(w.style))assert.equal(color,packColors.get(w.style));
      packColors.set(w.style,color);
    }
    if(bag?.visible)assert.equal(bag.children[0].material.color.getHex(),w.style%2?0xb89058:0x568278);
    if(!byStyle.has(w.style))byStyle.set(w.style,skin.geometry);
    else assert.ok(skin.geometry===byStyle.get(w.style),'outfits must reuse the same buffers');
  }
}
console.log({samples,peak,rigs:all.size,styles:byStyle.size,grounds});
assert.equal(all.size,peak,'recycle by concurrent count across outfits');
assert.equal(grounds,samples,'one ground lookup per candidate');
assert.equal(byStyle.size,30);
// Distant actors still move every frame. Pose sampling runs at 15 Hz.
crowd.setPlan({paths:[['distant',-6,-24,1,0,12,.34,2,'station']]});
crowd.receive({updates:[],conditions:{umbrella:false}});
crowd.update(origin,430);
const walker=group.children.find(root=>root.visible);
assert.ok(walker);
const before=walker.position.clone(),hip=walker.getObjectByName('HipR'),q=hip.quaternion.clone();
crowd.update(origin,430.02);
assert.ok(!walker.position.equals(before));
assert.ok(hip.quaternion.equals(q));
crowd.update(origin,430.08);
assert.ok(!hip.quaternion.equals(q));

// A fresh clock sample can move backwards. A reconnect can even restart
// room time, while keeping the same plan id and weather-independent mesh.
const rainPlan={paths:[['rain',-6,-9,1,0,12,.34,2,'school']]};
const umbrella=root=>root.children.find(g=>g.children.some(m=>m.geometry?.type==='ConeGeometry'));
const open=()=>group.children.some(root=>umbrella(root)?.visible);
crowd.setPlan(rainPlan,true);
crowd.receive({updates:[],conditions:{umbrella:true}});
crowd.update(origin,440);
assert.ok(open());
crowd.receive({updates:[],conditions:{umbrella:false}});
crowd.update(origin,440.5);
assert.ok(!open());
crowd.update(origin,440.2);
assert.ok(!open(),'negative animation time reopened an umbrella in dry weather');
const id=group.children[0].userData.residentId;
crowd.receive({updates:[[id,{kind:'impact',at:441,duration:3.8,hold:3.8,lag:0,pace:1,x:0,z:0,yaw:0}]],
  conditions:{umbrella:true}});
crowd.update(origin,442);
assert.ok(group.children.some(root=>root.rotation.z>1));
crowd.setPlan(rainPlan,true);
crowd.update(origin,1);
assert.ok(!open(),'stale rain after reconnect');
assert.ok(group.children.every(root=>!root.rotation.z&&!root.userData.reaction));
crowd.setPlan(null);
assert.equal(group.children.length,0);

// Scene traversal normally refreshes bones even on invisible descendants.
// A camera turn must draw the previously hidden half on its first frame.
camera.position.set(0,1.6,0);
const paths=Array.from({length:8},(_,i)=>['view-'+i,-7,(i<4?-1:1)*(10+i%4*5),1,0,14,.34,4,'school']);
crowd.setPlan({paths},true);
crowd.update(origin,501);
assert.equal(group.children.length,32);
assert.equal(group.children.filter(o=>o.visible).length,16);
const rear=group.children.filter(o=>!o.visible),beforeTurn=rear.map(o=>o.position.clone());
let visibleBones=0,invisibleBones=0;
for(const root of group.children)root.traverse(node=>{
  if(!node.isBone)return;
  const update=node.updateMatrixWorld;
  node.updateMatrixWorld=function(force){
    if(root.visible)visibleBones++;else invisibleBones++;
    update.call(this,force);
  };
});
scene.updateMatrixWorld(true);
console.log({visibleBones,invisibleBones});
assert.ok(visibleBones>0);
assert.equal(invisibleBones,0,'off-screen bones updated in scene traversal');
camera.rotateY(Math.PI);
crowd.update(origin,501.8);
scene.updateMatrixWorld(true);
assert.equal(invisibleBones,0);
for(const [i,root] of rear.entries()){
  assert.ok(root.visible);
  const p=new T.Vector3().setFromMatrixPosition(root.matrixWorld);
  assert.ok(p.distanceTo(root.position)<1e-6);
  const hip=new T.Vector3().setFromMatrixPosition(root.getObjectByName('HipR').matrixWorld);
  assert.ok(hip.distanceTo(p)<1.4&&hip.y>.35,JSON.stringify({hip,p}));
}
assert.ok(rear.some((o,i)=>o.position.distanceTo(beforeTurn[i])>.45));
