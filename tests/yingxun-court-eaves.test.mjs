import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createHeritageMaterials,createArchitecture} from '../dist/landmarks/architecture.js';
import {createPingyaoCityWall} from '../dist/landmarks/PingyaoCityWall.js';
import {addYingxunCourtEaves,addYingxunRecessRim,yingxunCourtPostBlocks} from '../dist/landmarks/YingxunCourtEaves.js';
import {yingxunPath,yingxunCourt,yingxunEastCourt,yingxunEastCourtLevel,yingxunMasonryBlocks} from '../dist/yingxun-layout.js';
import {addYingxunGateSquare} from '../dist/yingxun-square.js';
import {landscapeWalkingHeight} from '../dist/moat-terrain.js';
import {createPavementSampler} from '../dist/street-character.js';

test('five eave positions and an independent eastern court leave the South Gate through-route open',()=>{
 const saved=globalThis.document,noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const m=createHeritageMaterials(),arch=createArchitecture({...m,wood:m.gatePolychrome},{compactCaps:true}),scene=new T.Scene();
  addYingxunCourtEaves(arch);
  yingxunEastCourt.forEach((from,index)=>{
   const to=yingxunEastCourt[(index+1)%4],dx=to[0]-from[0],dz=to[1]-from[1],l=Math.hypot(dx,dz);
   addYingxunRecessRim(arch,{from,to,index,normal:[dz/l,0,-dx/l]});
  });
  const pieces=arch.finish();let triangleCount=0;
  pieces.traverse(o=>{if(o.isMesh)triangleCount+=o.geometry.attributes.position.count/3;});
  assert.ok(triangleCount>3000&&triangleCount<9900,'keep all new eaves and rims under ten thousand triangles');
  console.log(JSON.stringify({eavesAndRimsTriangles:triangleCount}));
  const wall=createPingyaoCityWall(m);scene.add(wall);addYingxunGateSquare(scene);scene.updateMatrixWorld(true);
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const at=(r,u,v)=>mix(mix(r[0],r[1],u),mix(r[3],r[2],u),v);
  const main=[yingxunCourt[0],yingxunCourt[4],yingxunCourt[3],yingxunCourt[1]];
  const down=(p,h=10.40)=>new T.Raycaster(new T.Vector3(p[0],h,p[1]),new T.Vector3(0,-1,0),.001,12).intersectObject(scene,true)[0]?.point.y;
  for(const [r,u,v,min,max] of [[main,.12,.53,7.4,9.6],[main,.90,.53,7.2,9.4],
   [yingxunEastCourt,.53,.11,8.4,9.75],[yingxunEastCourt,.53,.88,8.25,9.7],[yingxunEastCourt,.14,.48,8.15,8.95]]){
   const h=down(at(r,u,v));assert.ok(h>min&&h<max,'expected a sloping roof in the documented bay');
  }
  const sampler=createPavementSampler(scene,landscapeWalkingHeight);
  for(const u of [.42,.58,.75,.90])for(const v of [.36,.49,.64]){
   const p=at(yingxunEastCourt,u,v);
   assert.ok(Math.abs(down(p,10.58)-yingxunEastCourtLevel)<.015,'the former solid deck must be removed');
   assert.ok(Math.abs(sampler(...p,yingxunEastCourtLevel)-yingxunEastCourtLevel)<.015);
   assert.equal(yingxunMasonryBlocks(p[0],yingxunEastCourtLevel+1.5,p[1]),false);
   assert.equal(yingxunMasonryBlocks(p[0],yingxunEastCourtLevel-.30,p[1]),true);
  }
  const dividing=mix(at(main,1,.5),at(yingxunEastCourt,0,.5),.5);
  assert.equal(yingxunMasonryBlocks(dividing[0],6.7,dividing[1]),true);
  for(let i=1;i<5;i++){
   const a=yingxunPath[i-1],b=yingxunPath[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
   for(const u of [-1.60,0,1.60]){
    const x=a[0]-dz*u/length,z=a[1]+dx*u/length;
    const ray=new T.Raycaster(new T.Vector3(x,1.73,z),new T.Vector3(dx/length,0,dz/length),.001,length-.001);
    assert.equal(ray.intersectObject(wall,true).length,0,'both portals and their main court retain head clearance');
    for(let j=0;j<=24;j++){
     const px=x+dx*j/24,pz=z+dz*j/24;assert.equal(yingxunCourtPostBlocks(px,1.73,pz),false);
    }
   }
  }
 }finally{if(saved)globalThis.document=saved;else delete globalThis.document;}
});
