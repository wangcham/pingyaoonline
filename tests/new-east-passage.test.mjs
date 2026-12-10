import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {mapData} from '../dist/map-data.js';
import {roadEvidenceFor} from '../dist/road-evidence.js';
import {cityRoadMarkingGaps,cityRoadPaintIntervals} from '../dist/road-surfaces.js';
import {createPingyaoCityWall} from '../dist/landmarks/PingyaoCityWall.js';
import {createHeritageMaterials} from '../dist/landmarks/architecture.js';
import {createPavementSampler} from '../dist/street-character.js';
import {landscapeWalkingHeight} from '../dist/moat-terrain.js';
import {cityRegionAt} from '../dist/city-plan-data.js';

test('New East Gate opens on Chenghuang Temple Street under the existing east wall walk',()=>{
 const noop=()=>{},context=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>context})};
 const wall=createPingyaoCityWall(createHeritageMaterials()),scene=new T.Scene();scene.add(wall);scene.updateMatrixWorld(true);
 const pavement=createPavementSampler(scene,landscapeWalkingHeight);
 const through=new T.Vector3(4.03,0,-.71).normalize(),across=new T.Vector3(-through.z,0,through.x);
 const at=(d,u,h)=>new T.Vector3(407.6,h,216.36).addScaledVector(through,d).addScaledVector(across,u);
 const ray=(p,d,length)=>new T.Raycaster(p,d,0,length).intersectObject(wall,true);
 assert.equal(cityRegionAt(407.6,216.36),'B03');
 for(const u of [-2.45,0,2.45])for(const h of [.8,1.75,2.8]){
  assert.equal(ray(at(-14,u,h),through,29).length,0,'open at wheel, eye and head heights');
  for(let d=-10;d<=12;d+=.5){
   const p=at(d,u,h);
   assert.equal(pavement.blocked(p.x,p.z,0,.22),false,'character/vehicle radius clears the jambs');
  }
 }
 for(const u of [-3.6,3.6])assert.ok(ray(at(-14,u,1.75),through,29).length,'the adjacent masonry remains solid');
 for(const u of [-2.75,-2,-1,0,1,2,2.75]){
  const ceiling=ray(at(-2,u,1.8),new T.Vector3(0,1,0),10)[0];
  assert.ok(ceiling&&Math.abs(ceiling.point.y-(3.1+Math.sqrt(9-u*u)))<.032,'continuous curved soffit');
  const front=ray(at(15,u,7),through.clone().negate(),21)[0];
  assert.ok(front&&Math.abs(front.point.clone().sub(at(0,u,7)).dot(through))<.9,'the north bastion must not cover half of the arch face');
 }
 assert.ok(ray(at(15,-4.4,7),through.clone().negate(),13).length,'the neighbouring bastion still projects east');
 for(let u=-5;u<=5;u+=.5){
  const path=ray(at(-2,u,11),new T.Vector3(0,-1,0),1)[0];
  assert.ok(path&&Math.abs(path.point.y-10.5)<.02,'the walk above remains continuous');
 }
 const eye=new T.Vector3(390,2.1,219.5);
 for(const u of [-8,0,8])for(let y=10.4;y<=10.63;y+=.015){
  const sight=at(-3.5,u,y).sub(eye).normalize();
  assert.ok(ray(eye,sight,42).length,'the base of the overhanging parapet must not leak sky');
 }
 assert.ok(mapData.roads.some(r=>roadEvidenceFor(r).id===792886912));
 const roadIndex=mapData.roads.findIndex(r=>roadEvidenceFor(r).id===792886911);
 assert.ok(roadIndex>=0);
 const gaps=cityRoadMarkingGaps(mapData.roads)[roadIndex];
 assert.deepEqual(cityRoadPaintIntervals(0,8,gaps),[],'clear the unsupported center paint under the opening');
 assert.ok(cityRoadPaintIntervals(9,24,gaps).length>0,'the outer approach retains its existing markings');
});
