import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {createHeritageMaterials} from '../dist/landmarks/architecture.js';
import {createPingyaoCityWall} from '../dist/landmarks/PingyaoCityWall.js';
import {gateApproaches} from '../dist/gate-approaches.js';
import {yingxunPath,yingxunWorld,yingxunLocal,yingxunPassages,yingxunCourt,yingxunMasonryBlocks} from '../dist/yingxun-layout.js';
import {addYingxunGateSquare,inYingxunSquare,yingxunSquareBoundary,yingxunPlantBedBlocks} from '../dist/yingxun-square.js';
import {yingxunMoatPoint} from '../dist/yingxun-moat-bridge.js';

test('both South Gate vaults, the court and the square share the surveyed pedestrian connection',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const m=createHeritageMaterials(),wall=createPingyaoCityWall(m),square=addYingxunGateSquare(new T.Scene());
  wall.updateMatrixWorld(true);square.updateMatrixWorld(true);
  const ray=new T.Raycaster();
  const xyz=(p,u,y,v)=>{const [x,z]=yingxunWorld(p,u,v);return new T.Vector3(x,y,z);};
  const route=gateApproaches.find(q=>q.name==='迎薰门');
  assert.deepEqual(route.points.slice(1,6),yingxunPath.slice(0,5));
  assert.ok(route.bridge.yingxun);
  for(const p of yingxunPassages){
   for(const u of [-p.opening+.40,0,p.opening-.40]){
    const a=xyz(p,u,1.65,-p.depth-1.15),b=xyz(p,u,1.65,p.depth+1.15);
    ray.set(a,b.clone().sub(a).normalize());ray.far=a.distanceTo(b);
    assert.equal(ray.intersectObject(wall,true).length,0,p.name+' eye height');
    for(let i=0;i<=45;i++){
     const {x,z}=a.clone().lerp(b,i/45);assert.equal(yingxunMasonryBlocks(x,1.60,z),false);
    }
   }
   ray.set(xyz(p,0,1,0),new T.Vector3(0,1,0));ray.far=10;
   assert.ok(Math.abs(ray.intersectObject(wall,true)[0].point.y-p.spring-p.opening)<.02);
   for(const u of [-p.opening-.6,p.opening+.6]){
    const [x,z]=yingxunWorld(p,u,0);assert.equal(yingxunMasonryBlocks(x,1.65,z),true);
   }
  }
  const outer=yingxunPassages[1];
  function face(u,y){
   const a=xyz(outer,u,y,outer.depth+1),b=xyz(outer,u,y,-1);
   ray.set(a,b.sub(a).normalize());ray.far=2;
   return ray.intersectObject(wall,true)[0];
  }
  const plaque=face(0,6.43),upper=face(0,7.72);
  assert.equal(plaque.object.material,m.fengyiWall);assert.equal(upper.object.material,m.fengyiWall);
  assert.ok(plaque.distance-upper.distance>.20,'inscription stands inside a real reveal');
  assert.ok(plaque.uv.y>.5&&upper.uv.y>.5,'south gate uses its own wall atlas');
  const area=ring=>Math.abs(ring.reduce((sum,[x,z],i)=>{const [xx,zz]=ring[(i+1)%ring.length];return sum+x*zz-xx*z;},0))/2;
  assert.ok(Math.abs(area(yingxunCourt)-212.26)<.1);
  assert.ok(area(yingxunSquareBoundary)>4450&&area(yingxunSquareBoundary)<4700);
  for(const [x,z] of [[-66,641],[-54,661],[-18,650],[-97,668]]){
   ray.set(new T.Vector3(x,2,z),new T.Vector3(0,-1,0));ray.far=3;
   assert.ok(ray.intersectObject(square,true).some(hit=>hit.object.name==='迎薰门 · 实际步行广场石板'));
  }
  for(const u of [-18,-7,7,18]){
   const [x,z]=yingxunMoatPoint(u,0);
   assert.equal(inYingxunSquare(x,z),false);
   ray.set(new T.Vector3(x,1.9,z),new T.Vector3(0,-1,0));ray.far=6;
   assert.equal(ray.intersectObject(square,true).length,0,'north bank stops before the water');
  }
  for(const u of [-9,12]){
   const [x,z]=yingxunWorld(outer,u,outer.depth-u*.12+1.88);
   assert.ok(yingxunPlantBedBlocks(x,.60,z));
  }
  for(const q of yingxunPath.slice(1,-1)){
   const [u,v]=yingxunLocal(outer,...q);
   const [x,z]=yingxunWorld(outer,u,v);assert.equal(yingxunPlantBedBlocks(x,.6,z),false);
  }
  // Check the skewed threshold and not just the centre of each tunnel.
  // These three points previously fell to the county terrain at −0.13 m.
  for(const [x,z] of [[-63.05,653.15],[-62.29,652.72],[-68.51,635.65]]){
   ray.set(new T.Vector3(x,2,z),new T.Vector3(0,-1,0));ray.far=3;
   assert.ok(ray.intersectObject(square,true).some(h=>Math.abs(h.point.y-.172)<.012));
  }
 }finally{globalThis.document=prior;}
});
