import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {guanyunGateWorld as at,guanyunGateApron,guanyunGateStop,guanyunGateOblique,addGuanyunFactoryGate} from '../dist/guanyun-factory-gate.js';
import {cityRegionAt} from '../dist/city-plan-data.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';
import {streamCity} from '../dist/mobile-tiles.js';
import {setWindowNight} from '../dist/building-lighting.js';
import {addAtlasFootprints} from '../dist/atlas-footprints.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {segments,projectOnSegment} from '../dist/geography.js';
import {clearancePolygonsOverlap} from '../dist/road-clearance.js';

test('双翼厂门对准东南半幅路缘，保留原西邻，正斜两机位可见厂名石及两道实体道闸',()=>{
 const prior=globalThis.document,noop=()=>{},ctx=new Proxy({},{get:(obj,k)=>obj[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const sc=new T.Scene(),gate=addGuanyunFactoryGate(sc);sc.updateMatrixWorld(true);
  const world=(u,y,v)=>{const [x,z]=at(u,v);return new T.Vector3(x,y,z);};
  assert.equal(cityRegionAt(...at(.85,.55)),'F02');
  const streets=citySurfaceRoads.filter(r=>r[2]==='东南线').flatMap(r=>segments(r[3]).map(s=>[s,r[1]]));
  const curbDist=p=>Math.min(...streets.map(([s,w])=>projectOnSegment(p,s).distance-w/2));
  for(const i of [0,1])assert.ok(Math.abs(curbDist(guanyunGateApron[i]))<1.50);
  const records=collectBuildingRecords(gate),neighbour=addAtlasFootprints(new T.Scene()).userData.heightRecords.find(p=>p.id==='atlas-1841');
  assert.equal(neighbour.height,12.4);
  for(const r of records)assert.equal(clearancePolygonsOverlap(neighbour.ring,r.ring),false,'west roof vs '+r.id);
  const meshes=[];sc.traverseVisible(o=>{if(o.isMesh)meshes.push(o);});
  function first(a,b){const d=b.clone().sub(a);return new T.Raycaster(a,d.clone().normalize(),.001,d.length()+.014).intersectObjects(meshes,false)[0]?.object;}
  const cam=new T.PerspectiveCamera(56,1.6,.1,9000);
  for(const view of [guanyunGateStop,guanyunGateOblique]){
   cam.position.set(...view.eye);cam.lookAt(...view.target);cam.updateMatrixWorld();
   for(const [name,u,y,v] of [['平遥牛肉集团',.85,1.76,.522],['山西省平遥牛肉集团有限公司',10.03,2.01,1.386],['中国共产党平遥牛肉集团委员会',-8.55,2.01,1.386]]){
    const target=world(u,y,v),q=target.clone().project(cam);
    assert.equal(first(cam.position,target),gate.getObjectByName(name),name);
    assert.ok(Math.abs(q.x)<.98&&Math.abs(q.y)<.97,name);
   }
  }
  for(const [mid,sign] of [[8.37,1],[-6.89,-1]]){
   const mesh=gate.getObjectByName(sign>0?'东北侧弧形翼墙':'西南侧弧形翼墙');
   function wingHit(d,y){const a=world(mid+sign*d,y,0),b=world(mid+sign*d,y,3);
    return new T.Raycaster(a,b.clone().sub(a).normalize(),.01,3).intersectObject(mesh,false).length>0;}
   assert.equal(wingHit(3.1,1.30),false,'curved cutout');assert.equal(wingHit(2.4,4.04),true,'wing above opening');
  }
  const blocked=createAvatarClearance(records.map(r=>[r.ring,r.height]),()=>0),walk=createPavementSampler(sc,()=>0);
  const walkLine=(u,v,uu,vv,n)=>{
   let y=.165;for(let i=0;i<=n;i++){
    const f=i/n,[x,z]=at(u+(uu-u)*f,v+(vv-v)*f),h=walk(x,z,y);
    assert.ok(h>=.15&&Math.abs(h-y)<.09,'paving '+[u,v,uu,vv,i]);assert.equal(walk.blocked(x,z,y),false,'obstacle '+[u,v,uu,vv,i]);
    for(const [dx,dz] of [[0,0],[.27,0],[-.27,0],[0,.27],[0,-.27]])assert.equal(blocked(x+dx,h+1,z+dz),false);y=h;
   }
  };
  for(const v of [-7.55,-4.05,-2.3])walkLine(-14.3,v,16,v,320);
  for(const u of [-6.25,7.30])walkLine(u,-11.20,u,1.57,180);
  for(const u of [-6.20,7.35])assert.ok(blocked(...world(u,1.37,2.28).toArray()),'barrier');
  assert.ok(blocked(...world(.85,1.4,.86).toArray()),'stone screen');
  assert.equal(records.length,10);
  const rim=gate.getObjectByName('两翼、门石及檐口暖白灯带');
  const apron=gate.getObjectByName('厂门车道与路缘平接').material;
  const wing=gate.getObjectByName('东北侧弧形翼墙').material;
  const lanterns=gate.getObjectByName('东北展示墙 · 红灯笼');
  assert.equal(lanterns.count,108);
  assert.equal(lanterns.material.emissive.getHexString(),'ff2416');
  const lights=[];gate.traverse(object=>{if(object.isLight)lights.push(object);});
  assert.equal(lights.length,0);
  const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <emissivemap_fragment>'};
  apron.onBeforeCompile(shader);
  assert.deepEqual(shader.uniforms.guanyunWarmSources.value.map(p=>p.toArray()),[-6.59,8.11].map(u=>world(u,3.55,-.7).toArray()));
  setWindowNight(gate,true);
  assert.ok(rim.material.emissiveIntensity>1);
  assert.ok(apron.emissiveIntensity>0&&wing.emissiveIntensity>0&&lanterns.material.emissiveIntensity>0);
  setWindowNight(gate,false);
  for(const material of [rim.material,apron,wing,lanterns.material])assert.equal(material.emissiveIntensity,0);
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});

test('冠云厂门切片夜间初访、白天复访保留两处局部照明和灯笼墙',t=>{
 const prior=globalThis.document,noop=()=>{},ctx=new Proxy({},{get:(obj,k)=>obj[k]??noop});
 t.after(()=>{if(prior)globalThis.document=prior;else delete globalThis.document;});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const scene=new T.Scene(),city=streamCity(scene,()=>{}),camera=new T.PerspectiveCamera();
 const visit=eye=>{
  camera.position.fromArray(eye);
  city.preview(camera.position,0,135,camera);
 };
 city.setNight(true);
 visit(guanyunGateStop.eye);
 const gate=scene.getObjectByName('中都东街 · 冠云平遥牛肉集团厂门');
 assert.ok(gate.visible);
 const apron=gate.getObjectByName('厂门车道与路缘平接').material;
 const lanterns=gate.getObjectByName('东北展示墙 · 红灯笼');
 const rim=gate.getObjectByName('两翼、门石及檐口暖白灯带').material;
 const sign=gate.getObjectByName('平遥牛肉集团').material;
 const lights=[rim,lanterns.material,apron,sign];
 assert.ok(lights.every(m=>m.emissiveIntensity>0));
 assert.equal(apron.customProgramCacheKey(),'guanyunLocalNightWash');
 assert.equal(lanterns.count,108);
 assert.equal(gate.userData.heightRecords.length,10);
 assert.ok(sign.map===sign.emissiveMap&&sign.map.isCanvasTexture);
 visit([-4200,2,-4200]);
 assert.ok(!gate.visible);
 city.setNight(false);visit(guanyunGateOblique.eye);
 assert.ok(gate.visible&&lights.every(m=>m.emissiveIntensity===0));
 city.setNight(true);
 assert.ok(lights.every(m=>m.emissiveIntensity>0));
 assert.equal(scene.children.filter(o=>o.name===gate.name).length,1);
 assert.equal(scene.children.filter(o=>o.isPointLight).length,4);
});
