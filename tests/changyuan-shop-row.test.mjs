import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addSouthCity} from '../dist/south-city.js';
import {southCityStops} from '../dist/south-city-survey.js';
import {changyuanWorld,changyuanView} from '../dist/changyuan-shop-row.js';
import {cityRegionAt} from '../dist/city-plan-data.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {addCampusNeighbourhood} from '../dist/campus-neighbourhood.js';
import {createRoadClearance} from '../dist/road-clearance.js';
import {citySurfaceRoads} from '../dist/city-extension.js';

test('昌源西街两座敞开醋坊门、闭合玻璃门和街口转入的步道与实景通行关系一致',()=>{
 const old=globalThis.document,ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const sc=new T.Scene(),district=addSouthCity(sc),row=district.root.getObjectByName('昌源西街北四巷 · 临街商铺'),worldMeshes=[],meshes=[];
  addCampusNeighbourhood(sc);
  sc.updateMatrixWorld(true);row.traverse(m=>{if(m.isMesh)meshes.push(m);});sc.traverseVisible(m=>{if(m.isMesh)worldMeshes.push(m);});
  assert.equal(meshes.length,7);assert.equal(southCityStops[0].name,'南城 · 连续街坊全景');
  const signs=row.getObjectByName('昌源街实拍招牌');
  assert.deepEqual(signs.userData.changyuanBoards.map(b=>b.name),['汾酒竹叶青','裕隆堂醋坊','三宝碗托','舒康足浴','见一面饭馆']);
  const at=(u,y,v)=>{const [x,z]=changyuanWorld(u,v);return new T.Vector3(x,y,z);};
  const look=(a,b,which=worldMeshes)=>{const d=b.clone().sub(a);return new T.Raycaster(a,d.clone().normalize(),.002,d.length()+.005).intersectObjects(which,false);};
  const cam=new T.PerspectiveCamera(56,1.6,.1,9000);cam.position.set(...changyuanView.eye);cam.lookAt(...changyuanView.target);cam.updateMatrixWorld();
  for(const [i,b] of signs.userData.changyuanBoards.entries()){
   const p=at(b.u,b.y,b.v),ray=look(cam.position,p)[0];
   assert.equal(cityRegionAt(p.x,p.z),'B02');assert.equal(ray?.object,signs);assert.equal(Math.floor(ray.faceIndex/2),i);
   assert.ok(Math.abs(p.clone().project(cam).x)<.91,'all boards in the same photographed street view');
  }
  const clearance=createAvatarClearance(collectBuildingRecords(sc).map(p=>[p.ring,p.height,p.holes]),()=>0);
  const surface=createPavementSampler(sc,()=>0),publicRoad=createRoadClearance(citySurfaceRoads);
  for(const r of row.userData.heightRecords)assert.ok(publicRoad.clear(r.ring),r.name+' stays clear of mapped roads');
  for(const u of [2.59,7.705])for(const off of [-.25,0,.25]){
   const mid=u+off;
   assert.equal(look(at(mid,1.65,6.20),at(mid,1.65,-1.72)).length,0,'open leaves and tied curtains leave a physical opening');
   for(const [v,y] of [[5.4,.11],[1.70,.242],[.60,.33],[-.5,.30],[-1.60,.30]]){
    const p=at(mid,1.65,v),feet=surface(p.x,p.z);
    assert.ok(Math.abs(feet-y)<.018,'road, footway, sill and inside paving '+[mid,v,feet,y]);
    assert.ok(!clearance(p.x,p.y,p.z)&&!surface.blocked(p.x,p.z,feet));
   }
   const rear=at(mid,1.65,-2.2);assert.ok(clearance(rear.x,rear.y,rear.z));
  }
  for(const u of [20.73,25.98,35.015]){
   const p=at(u,1.55,-.015);assert.ok(clearance(p.x,p.y,p.z));
   assert.ok(look(at(u,1.55,.61),at(u,1.55,-.15)).length,'closed photographed panes cannot be crossed');
  }
  for(const v of [-10,-6,-2,.3,1.2]){
   const p=at(-.65,1.65,v);assert.ok(Math.abs(surface(p.x,p.z)-.242)<.005);assert.ok(!clearance(p.x,p.y,p.z));
  }
  assert.equal(look(at(-.65,1.65,-10),at(-.65,1.65,3.75)).length,0);
  district.setNight(true);assert.ok(signs.material.emissiveIntensity>0);district.setNight(false);assert.equal(signs.material.emissiveIntensity,0);
 }finally{globalThis.document=old;}
});
