import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addYiyuanStationeryRow,yiyuanXipinStops,yiyuanStationeryWorld as world} from '../dist/yiyuan-stationery-row.js';
import {campusCommerceStops} from '../dist/campus-commerce.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';

test('艺苑东街熙品铺子可从红棚下进店、绕中岛一圈，两侧货架、收银台及后门有碰撞',()=>{
 const prior=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),row=addYiyuanStationeryRow(scene);
  scene.updateMatrixWorld(true);
  const info=row.details.get('B0GKPHXSBJ');
  assert.ok(info.walkIn&&info.interiorPhoto&&info.goods>500);
  const sample=createPavementSampler(scene,()=>0);
  const blocked=createAvatarClearance(row.records.map(r=>[r.ring,r.height,r.holes,r.holeHeights]),()=>0);
  const at=(x,z)=>world(-21.24+x,-.33+z);
  const route=[[0,9],[0,-2.95],[.97,-3.59],[.97,-8.29],[-.97,-8.29],[-.97,-3.57],[.012,-3.48],[0,-2.92],[0,9]];
  for(const offset of [-.136,0,.136]){
   let h=.313;
   for(let i=1;i<route.length;i++){
    const [x,z]=route[i-1],[u,v]=route[i],n=Math.ceil(Math.hypot(u-x,v-z)*13);
    for(let k=0;k<=n;k++){
     const a=x+(u-x)*k/n+offset,b=z+(v-z)*k/n,[wx,wz]=at(a,b),f=sample(wx,wz,h);
     assert.ok(f>=.31&&Math.abs(f-h)<.102,[a,b,h,f].join());
     assert.ok(!sample.blocked(wx,wz,f),'object '+[a,b]);
     for(const [dx,dz] of [[0,0],[.27,0],[-.27,0],[0,.27],[0,-.27]])
      assert.ok(!blocked(wx+dx,f+1,wz+dz),'wall '+[a,b]);
     h=f;
    }
   }
  }
  for(const [x,z] of [[-.957,-1.844],[0,-5.601],[-1.825,-6.888],[1.799,-2.708],[-1.804,4.215]])
   assert.ok(sample.blocked(...at(x,z),.38),'obstacle '+[x,z]);
  for(const [x,z,y] of [[0,-9.71,1.3],[1.22,-.38,1.6],[0,-4.785,3.64]]){
   const [wx,wz]=at(x,z);assert.ok(blocked(wx,y,wz));
  }
  assert.equal(yiyuanXipinStops.length,16);
  for(const stop of yiyuanXipinStops){
   assert.ok(campusCommerceStops.includes(stop));
   if(stop.eye[1]<3)assert.ok(!sample.blocked(stop.eye[0],stop.eye[2],.38),stop.name);
  }
  const [wx,wz]=at(0,2.72),[tx,tz]=at(0,-6.91);
  const ray=new T.Raycaster(new T.Vector3(wx,1.46,wz),new T.Vector3(tx-wx,0,tz-wz).normalize(),.03,12);
  const hit=ray.intersectObject(row.root,true)[0];
  assert.ok(hit.distance>6.7&&hit.distance<7.3,'front door must have a clear line of sight to the island');
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
