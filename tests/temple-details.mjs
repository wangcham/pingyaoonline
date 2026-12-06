// node --no-warnings --experimental-loader ./scripts/three-loader.mjs tests/temple-details.mjs
import assert from 'node:assert/strict';
import * as T from 'three';
import {createLandmarkManager} from '../dist/landmarks/LandmarkManager.js';
const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const scene=new T.Scene(),manager=createLandmarkManager(scene),camera=new T.PerspectiveCamera();
for(const id of ['shuanglin','zhenguo']){
 const {object}=manager.load(id),{heritage,detail}=object.userData,features=heritage.templeFeatures;
 const cast=(p,q)=>{
  const a=object.localToWorld(new T.Vector3(...p)),b=object.localToWorld(new T.Vector3(...q));
  return new T.Raycaster(a,b.clone().sub(a).normalize(),0,a.distanceTo(b)+.001).intersectObject(object,true);
 };
 const shuanglin=id==='shuanglin',x=shuanglin?-10:0,front=shuanglin?70:43;
 // Sample both shoulders too. A razor-thin gap in a solid wall can pass one
 // centre ray even when a visitor cannot see the courtyard through the gate.
 for(const y of [1.43,2.2])for(const dx of [-.94,-.48,0,.48,.94]){
  assert.equal(cast([x+dx,y,front],[x+dx,y,shuanglin?-62:-36]).length,0,id+' blocked main aisle');
  assert.ok(cast([x+dx,y,shuanglin?-63:-38],[x+dx,y,1-front]).length,id+' missing rear boundary');
 }
 const views=shuanglin?[
  [[-10,3,83.5],[-10,6.85,65.68]],[[-10,2.1,60.5],[-10,5.24,47.98]],[[-4,2,-7],[-10,7.06,-25.52]]
 ]:[
  [[0,3,58],[0,4.02,38.64]],[[-10.7,2.05,12.6],[0,4.04,6.44]],[[2,2.2,-12],[0,9.02,-29.17]]
 ];
 for(const [from,to] of views){
  const hit=cast(from,to)[0];
  assert.ok(hit?.object.material.emissiveMap,id+' blocked plaque from '+from.join(','));
 }
 if(shuanglin){
  assert.ok(heritage.plaques.includes('天竺勝境'));
  assert.equal(features.screenedBays,4);
  for(const dx of [-5.5,-1.5,1.5,5.5])assert.equal(cast([x+dx,1.75,68],[x+dx,1.75,62]).length,0);
 }else{
  assert.ok(Math.abs(features.wanfo.w-features.wanfo.d)<1);
  assert.equal(features.rearVaults,3);
  for(const side of [-1,1]){
   for(const [u,z] of [[9.55,37.77],[10.07,0]]){
    assert.equal(cast([side*u,1.75,z+1],[side*u,1.75,z-1]).length,0,'moon gate obstructed');
    assert.ok(cast([side*(u+2),1.75,z+1],[side*(u+2),1.75,z-1]).length,'missing moon gate wall');
   }
  }
 }
 let triangles=0,draws=0;
 object.traverse(o=>{
  if(!o.isMesh)return;
  draws++;triangles+=o.geometry.attributes.position.count/3;
  if(o.material.vertexColors)assert.equal(o.geometry.attributes.color.count,o.geometry.attributes.position.count);
 });
 assert.ok(draws<=32&&triangles<(shuanglin?215000:165000));
 camera.position.copy(object.position);manager.update(camera);assert.ok(detail.visible);
 camera.position.y=500;manager.update(camera);assert.ok(!detail.visible);
 console.log(id,{draws,triangles});
}
manager.dispose();assert.equal(scene.children.length,0);
