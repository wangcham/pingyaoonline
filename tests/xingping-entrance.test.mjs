import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createWestNeighbourhoodSteps} from '../dist/west-neighbourhood.js';
import {westNeighbourBlocks} from '../dist/west-neighbourhood-data.js';
import {xingpingWorld,xingpingGate,xingpingView} from '../dist/xingping-entrance.js';
import {xiguanBuildings,xiguanNamedShops} from '../dist/xiguan-corridor-layout.js';
import {campusNeighbourhoodStops} from '../dist/campus-neighbourhood.js';
import {cityRegionAt} from '../dist/city-plan-data.js';
import {createAvatarClearance} from '../dist/street-character.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {mapData} from '../dist/map-data.js';
import {pointInRing} from '../dist/geography.js';

test('兴平家园正门从上西关街经前场、分流岛两侧、门洞与岗亭可以穿入内院',()=>{
 const {x,z}=xingpingGate;assert.equal(cityRegionAt(x,z),'C03');
 const stop=campusNeighbourhoodStops.find(p=>p.id==='neighbourhood-poi-B0FFGAMFPI');
 assert.deepEqual(stop.eye,xingpingView.eye);assert.ok(stop.name.includes('正门'));
 const block=westNeighbourBlocks.find(p=>p.id==='C04-10');
 const halves=block.buildings.filter(p=>p.id.startsWith('C04-10-12-'));
 assert.equal(halves.length,2);assert.equal(block.buildings.filter(p=>p.xingpingTower).length,2);
 assert.ok(xiguanNamedShops.some(p=>p.name==='国大药房'&&p.distance<15));
 for(const p of xiguanBuildings)for(const v of [25,27,29,31,33,35])assert.equal(pointInRing(...xingpingWorld(0,v),p.ring),false);
 const prev=globalThis.document,noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),steps=createWestNeighbourhoodSteps(scene,block);let next=steps.next();
  while(!next.done)next=steps.next();const controller=next.value;scene.updateMatrixWorld(true);
  const gate=controller.root.getObjectByName('上西关街 · 兴平家园正门'),meshes=[],windows=[];
  gate.traverse(o=>{if(o.isMesh)meshes.push(o);if(o.name==='兴平家园圆拱玻璃')windows.push(o);});
  assert.equal(windows.length,2);assert.equal(gate.userData.heightRecords.filter(p=>p.name.includes('石球')).length,3);
  const at=(u,y,v)=>{const [x,z]=xingpingWorld(u,v);return new T.Vector3(x,y,z);},caster=(from,to,extra=0)=>{
   const dir=to.clone().sub(from);return new T.Raycaster(from,dir.clone().normalize(),.003,dir.length()+extra);
  };
  const sign=gate.getObjectByName('兴平家园四字红色门额'),eye=new T.Vector3(...xingpingView.eye);
  const signHit=caster(eye,at(0,7.745,3.476),.01).intersectObjects(meshes,false)[0];assert.equal(signHit.object,sign);
  for(const side of [-1,1]){
   const target=at(side*4.9,7.87,3.492);
   assert.ok(caster(eye,target,.14).intersectObjects(windows,false).length);
  }
  const records=collectBuildingRecords(scene),collision=createAvatarClearance([
   ...mapData.buildings.map(([,height,ring])=>[ring,height]),...records.map(p=>[p.ring,p.height]),...xiguanBuildings.map(p=>[p.ring,p.height])
  ],()=>0);
  for(const u of [-4.9,-3.45,3.45,4.9]){
   const ray=caster(at(u,1.75,38),at(u,1.75,-29));
   assert.equal(ray.intersectObjects(meshes,false).length,0,'full-length horizontal ray passes');
   for(let v=-29;v<=39;v+=2){
    const [x,z]=xingpingWorld(u,v);assert.ok(!collision(x,1.65,z),'avatar can traverse both open approaches');
    const hit=caster(at(u,1.1,v),at(u,-.25,v)).intersectObjects(meshes,false)[0];
    assert.equal(hit?.object.name,'兴平家园出入口混凝土前场');
    assert.ok(Math.abs(hit.point.y-(.285-.069*Math.max(0,(v-23)/16.4)))<.002);
   }
  }
  for(const [u,v] of [[-7.12,0],[7.12,0],[0,-2.40],[-12.54,0],[12.54,0]]){
   const [x,z]=xingpingWorld(u,v);assert.ok(collision(x,1.65,z),'solid piers and booth block the avatar');
  }
  for(const u of [-3.65,3.65]){
   const up=caster(at(u,1.55,0),at(u,6,0)).intersectObjects(meshes,false)[0];
   assert.ok(up.point.y>5.10&&up.point.y<5.24,'clearance under the real spanning room');
  }
  controller.dispose();controller.dispose();assert.equal(scene.children.length,0);
 }finally{globalThis.document=prev;}
});
