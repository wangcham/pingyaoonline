import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildCity} from '../dist/model.js';
import {yingxunMoatBridge, yingxunMoatPoint, yingxunMoatDeckLift} from '../dist/yingxun-moat-bridge.js';
import {moatBridgeSurface,planMoatLandscape} from '../dist/moat-data.js';
import {landscapeWalkingHeight} from '../dist/moat-terrain.js';
import {createPavementSampler} from '../dist/street-character.js';

test('the two plaza landings cross one open Nanguan Road arch in the production scene',async()=>{
 const noop=()=>{},gradient=()=>({addColorStop:noop});
 const ctx=new Proxy({measureText:()=>({width:100}),createLinearGradient:gradient,createRadialGradient:gradient,
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>o[k]??noop});
 const previous=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const scene=new T.Scene();
 try{
  const world=await buildCity(scene),camera=new T.PerspectiveCamera();camera.position.set(-43,2,684);
  const status=world.regionalCity.status;
  for(let i=0;status.ready+status.failed<status.total&&i<3000;i++)world.regionalCity.update(camera,i*300);
  assert.equal(status.ready,status.total);assert.equal(status.failed,0);
 }finally{if(previous)globalThis.document=previous;else delete globalThis.document;}
 scene.updateMatrixWorld(true);
 const bridge=scene.getObjectByName('迎薰门 · 南关大路单孔桥'),skin=bridge.getObjectByName('迎薰门桥 · 石板桥面');
 const plan=planMoatLandscape();
 assert.equal(plan.bridges.filter(b=>b.yingxun).length,1);
 assert.equal(plan.bridges.filter(b=>b.smallSouth).length,1);
 assert.equal(bridge.userData.width,6.4);assert.ok(bridge.userData.clearArch<bridge.userData.length);
 // Existing tree silhouettes in three other reaches retain their pre-survey seeds.
 for(const [seed,x,z] of [[17,-1247.3423,-397.4596],[300,453.0599,301.6718],[450,-515.134,-701.3609]]){
  const t=plan.trees.find(p=>p.seed===seed);assert.ok(t&&Math.hypot(t.x-x,t.z-z)<.001);
 }
 const box=new T.Box3(new T.Vector3(-71,-4,655),new T.Vector3(-24,4,695)),near=[];
 scene.traverseVisible(o=>{if(o.isMesh&&new T.Box3().setFromObject(o).intersectsBox(box))near.push(o);});
 const ray=(origin,direction,length)=>new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...direction),.002,length).intersectObjects(near,false);
 const p=yingxunMoatPoint,down=(x,z)=>ray([x,2.7,z],[0,-1,0],8);
 const pave=createPavementSampler({traverseVisible:visit=>near.forEach(visit)},landscapeWalkingHeight);
 for(const u of [-2,0,2]){
  for(let i=0;i<57;i++){
   const v=-6.98+i*.249,[x,z]=p(u,v),h=yingxunMoatDeckLift(v);
   assert.equal(moatBridgeSurface(x,z).bridge,yingxunMoatBridge);
   assert.equal(down(x,z)[0].object,skin);
   assert.ok(Math.abs(pave(x,z,h)-h)<.003);
   assert.equal(pave.blocked(x,z,h),false);
  }
  const a=p(u,-7),b=p(u,7);
  assert.equal(ray([a[0],1.55,a[1]],[(b[0]-a[0])/14,0,(b[1]-a[1])/14],14).length,0);
 }
 // Check the physical seam from the new fan to the retained angled road.
 for(const x of [-46.8,-45.1,-43.4])for(const dz of [-.03,.03]){
  const hits=down(x,682.7666666667+dz);
  assert.ok(hits.length&&Math.abs(hits[0].point.y-.1075)<.003);
 }
 // Test the hole from both sides and distinguish a real spandrel from a
 // blanket hole through the embankment. No generic street can cover the water.
 for(const direction of [-1,1]){
  for(const [v,y,open] of [[-.75,-1.25,true],[-.75,-.50,true],[2.2,-1.1,false]]){
   const a=p(-10*direction,v),b=p(10*direction,v);
   const hits=ray([a[0],y,a[1]],[(b[0]-a[0])/20,0,(b[1]-a[1])/20],20);
   assert.equal(hits.length===0,open);
  }
  for(const v of [-2,-.75,2.1]){
   const hits=down(...p(direction*7,v));assert.equal(hits[0].object.name,'连续护城河水面');
  }
 }
});
