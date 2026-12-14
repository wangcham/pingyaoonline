import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {xinhuaResidence as estate,addXinhuaResidence} from '../dist/xinhua-residence.js';
import {addXiguanCorridor} from '../dist/xiguan-corridor.js';
import {xiguanBuildings} from '../dist/xiguan-corridor-layout.js';
import {buildingRoadClearance,clearanceRect,clearancePolygonsOverlap as overlap} from '../dist/road-clearance.js';
import {landPatch} from '../dist/open-land.js';
import {createWestLinkLayout} from '../dist/west-link-survey.js';
import {resolveSurveyBuildingRecord} from '../dist/west-link-district.js';

test('新华书店小区按独立入口坐标开巷，沿街楼房、横幅与车位避让西侧步行口',()=>{
 const original=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const archived=JSON.parse(readFileSync(new URL('../data/tiansen-life-pois.json',import.meta.url))).results.bookstore;
  const p=archived.find(p=>p.id===estate.id);
  assert.deepEqual(estate.entrance,p.navi.entr_location.split(',').map(Number));
  assert.deepEqual(estate.coordinate,p.location.split(',').map(Number));
  assert.equal(estate.address,p.address);
  assert.equal(landPatch(-87,38),undefined);
  const scene=new T.Scene(),corridor=addXiguanCorridor(scene),site=addXinhuaResidence(scene);
  const {paving,host,stalls,beds}=site.root.userData.court;
  const house=resolveSurveyBuildingRecord(createWestLinkLayout().roofs.find(p=>p.id===host));
  assert.ok(house.estimated&&house.confidence<=.4&&house.floors===4);
  assert.ok(xiguanBuildings.some(p=>p.entranceTrim===estate.id&&p.w>11&&p.w<12));
  scene.updateMatrixWorld(true);
  const xyz=(...a)=>site.root.localToWorld(new T.Vector3(...a));
  const world=r=>r.map(([u,v])=>{const p=xyz(u,0,v);return [p.x,p.z];});
  assert.ok(buildingRoadClearance.clear(world(paving)));
  const fixed=[...stalls,...beds.map(p=>clearanceRect(...p))];
  for(const [i,f] of fixed.entries()){
   const ring=world(f);
   assert.ok(buildingRoadClearance.clear(ring));
   assert.ok(!fixed.slice(i+1).some(r=>overlap(r,f)));
   assert.ok(!xiguanBuildings.some(b=>overlap(b.ring,ring)));
   assert.ok(!overlap(house.ring,ring));
  }
  for(const x of [-1.984,-1.574,-1.175])for(const y of [.58,1.53,2.03]){
   const a=xyz(x,y,10.28),dir=xyz(x,y,-8.83).sub(a);
   const ray=new T.Raycaster(a,dir.clone().normalize(),0,dir.length());
   assert.equal(ray.intersectObject(scene,true).length,0);
  }
  const sign=site.root.getObjectByName('新华书店小区 · 入院横幅');
  const eye=xyz(.5,.82,4);
  const ray=new T.Raycaster(eye,sign.getWorldPosition(new T.Vector3()).sub(eye).normalize(),0,5);
  assert.ok(ray.intersectObject(scene,true)[0]?.object===sign);
  site.setNight(true);assert.ok(sign.material.emissiveIntensity>0);
  site.setNight(false);assert.equal(sign.material.emissiveIntensity,0);
  site.dispose();site.dispose();corridor.dispose();assert.equal(scene.children.length,0);
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
