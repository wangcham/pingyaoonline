import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {greenGateWorld as at,greenGateStops} from '../dist/green-estate.js';
import {addXiguanCorridor} from '../dist/xiguan-corridor.js';
import {xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {createPavementSampler} from '../dist/street-character.js';

test('绿色都城南口和上西关街衔接，车行、人行、门后通道和临街门牌视线贯通',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:120})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addXiguanCorridor(scene),{root}=site;
  scene.updateMatrixWorld(true);
  const {paving,footprints}=root.userData.greenGate;
  assert.equal(paving.length,11);assert.equal(footprints.length,16);
  for(const ring of [...paving,...footprints]){
   assert.ok(xiguanRoadClearance.clear(ring),'public roadway');
   assert.ok(!xiguanHostBuildings.some(b=>overlaps(b.ring,ring)),'building envelope');
  }
  const pavement=createPavementSampler(scene,()=>0);
  const walk=(u,v,x,z,dx=0,dz=0)=>{
   let h=.22;
   const n=Math.ceil(Math.hypot(x-u,z-v)*14);
   for(let i=0;i<=n;i++){
    const q=at(u+(x-u)*i/n+dx,v+(z-v)*i/n+dz),y=pavement(...q,h);
    assert.ok(!pavement.blocked(...q,h),'blocked '+q);
    assert.ok(Math.abs(h-y)<.136&&y>.155,'step '+[...q,h,y]);h=y;
   }
  };
  for(const d of [-.38,0,.38]){
   walk(-5.08,21.64,-5.08,5.12,d);
   walk(-5.08,5.12,-6.89,-7.51,d);
   walk(-6.89,-7.51,-6.77,-34.41,d);
   walk(-2.17,5.26,-2.17,-7.12,d);
   walk(-28.23,4.311,21.72,4.311,0,d);
   walk(-29.71,-5.33,-5.17,-5.33,0,d);
  }
  for(const [x,z] of [[-9.57,-1.218],[1.347,-2.291],[.947,-4.244],[-11.427,.241]])
   assert.ok(pavement.blocked(...at(x,z),.22));
  for(const {name,eye:[x,y,z]} of greenGateStops)if(y<3)assert.ok(!pavement.blocked(x,z,.22),name);
  const sign=root.getObjectByName('绿色都城 · 绿 色 都 城');
  for(const i of [1,2,3]){
   const eye=new T.Vector3(...greenGateStops[i].eye),d=sign.position.clone().sub(eye);
   const ray=new T.Raycaster(eye,d.clone().normalize(),0,d.length()+.03);
   assert.ok(ray.intersectObject(root,true)[0]?.object===sign,'gate sign '+i);
  }
  site.setNight(true);assert.ok(sign.material.emissiveIntensity>0);
  site.setNight(false);assert.equal(sign.material.emissiveIntensity,0);
  site.dispose();assert.equal(scene.children.length,0);
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
