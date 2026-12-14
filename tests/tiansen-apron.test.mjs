import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addTiansenApron,tiansenApronStops} from '../dist/tiansen-apron.js';
import {tiansenSurvey,siteToWorld,worldToSite,tiansenEastStops} from '../dist/west-sites-data.js';
import {shunchengIsland} from '../dist/shuncheng-island.js';
import {buildingRoadClearance,clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {segments,projectOnSegment} from '../dist/geography.js';

function build(scene){
 const original=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{return addTiansenApron(scene);}
 finally{if(original)globalThis.document=original;else delete globalThis.document;}
}

test('田森门前铺装避让转盘，长椅、分类桶和车辆不挤占店门与沿街通道',()=>{
 const scene=new T.Scene(),site=build(scene);
 const {footprint,doors,fixtures,existingTrees}=site.root.userData.apron;
 const world=ring=>ring.map(p=>siteToWorld(tiansenSurvey,...p));
 const edges=world([...footprint,footprint[0]]);
 assert.ok(buildingRoadClearance.clear(world(footprint)));
 for(const line of segments(edges))assert.ok(projectOnSegment(shunchengIsland.center,line).distance>shunchengIsland.asphalt);
 const through=clearanceRect(52.435,0,1.706,157);
 const protectedRings=[through,...doors,...existingTrees.map(p=>clearanceRect(...p,2.2,2.2))];
 for(const stop of [...tiansenEastStops,...tiansenApronStops]){
  const [x,,z]=stop.eye;
  protectedRings.push(clearanceRect(...worldToSite(tiansenSurvey,x,z),.46,.46));
 }
 assert.equal(site.root.getObjectByName('田森 · 双投口分类标识').count,4);
 const count=kind=>fixtures.filter(f=>f.kind===kind).length;
 assert.ok(count('car')>=14&&count('empty')>=2&&count('tree')>=8);
 assert.equal(count('seat'),4);assert.equal(count('bin'),4);
 for(const f of fixtures){
  assert.ok(buildingRoadClearance.clear(world(f.ring)));
  assert.ok(!protectedRings.some(r=>clearancePolygonsOverlap(f.ring,r)),f.kind+' '+f.v);
  protectedRings.push(f.ring);
 }
 site.dispose();
});

test('田森停车带通道净空、贴图回收和实例化预算',()=>{
 const scene=new T.Scene(),site=build(scene);
 scene.updateMatrixWorld(true);
 const local=(x,y,z)=>site.root.localToWorld(new T.Vector3(x,y,z));
 for(const ring of site.root.userData.apron.doors){
  const v=(ring[0][1]+ring[2][1])/2;
  for(const offset of [-.53,.53]){
   const from=local(51.599,1.53,v+offset),to=local(58.416,1.53,v+offset);
   const ray=new T.Raycaster(from,to.clone().sub(from).normalize(),0,from.distanceTo(to));
   assert.equal(ray.intersectObject(site.root,true).length,0,'blocked shop approach '+v);
  }
 }
 let triangles=0,draws=0,released=0;
 site.root.traverse(m=>{
  if(!m.isMesh)return;
  if(m.material.map)m.material.map.addEventListener('dispose',()=>released++);
  if(m.isInstancedMesh)assert.ok(m.instanceMatrix.array.every(Number.isFinite));
  assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
  draws++;triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)*(m.count??1)/3;
 });
 assert.ok(draws<=13&&triangles<68000,draws+' draws, '+triangles+' triangles');
 site.dispose();site.dispose();
 assert.equal(scene.children.length,0);assert.equal(released,3);
});
