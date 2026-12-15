import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {xinhuaBookstoreSurvey as survey,xinhuaViews} from '../dist/tiansen-life-data.js';
import {addTiansenBookstore} from '../dist/tiansen-street-life.js';
import {addTiansen} from '../dist/tiansen.js';
import {siteToWorld} from '../dist/west-sites-data.js';
import {buildingRoadClearance,clearancePolygonsOverlap as overlap} from '../dist/road-clearance.js';

test('平遥新华书店原屋面、转角灯字、夜间伸缩门、前坪退界和入口净空',()=>{
 const original=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const archive=JSON.parse(readFileSync(new URL('../data/tiansen-life-pois.json',import.meta.url))).results.bookstore;
  const shop=archive.find(p=>p.id==='B0FFG4GRCV');
  assert.deepEqual(survey.coordinate,shop.location.split(',').map(Number));
  assert.equal(shop.address,survey.address);
  const scene=new T.Scene(),site=addTiansenBookstore(scene),book=site.root;
  const life=book.userData.streetLife;
  assert.deepEqual(book.userData.heightRecords[0].footprint,survey.boundary);
  const world=r=>r.map(p=>siteToWorld(survey,...p));
  assert.ok(buildingRoadClearance.clear(world(life.apron)));
  assert.equal(life.stalls.length,8);
  assert.equal(book.getObjectByName('新华书店 · 分类桶').count,2);
  for(const [i,p] of life.furniture.entries()){
   assert.ok(buildingRoadClearance.clear(world(p.ring)));
   assert.ok(!overlap(p.ring,life.footprint)&&!overlap(p.ring,life.entryPass));
   assert.ok(!life.furniture.slice(0,i).some(other=>overlap(p.ring,other.ring)));
  }
  const gate=book.getObjectByName('新华书店 · 夜间伸缩栅'),title=book.getObjectByName('新华书店 · 弧形灯字');
  const eye=new T.Vector3(...xinhuaViews[1].eye);
  const target=new T.Vector3(...xinhuaViews[1].target);
  const ray=new T.Raycaster(eye,target.clone().sub(eye).normalize(),0,24);
  assert.equal(ray.intersectObject(scene,true)[0]?.object?.name,title.name);
  const [u,v]=life.entry,a=life.entryAngle;
  const origin=book.localToWorld(new T.Vector3(u+Math.sin(a)*3,1.67,v+Math.cos(a)*3));
  const down=new T.Raycaster(origin,new T.Vector3(-Math.sin(a),0,-Math.cos(a)),0,3.12);
  assert.equal(down.intersectObject(gate)[0]?.object,gate);
  for(const night of [false,true,false]){
   site.setNight(night);
   assert.equal(gate.visible,night);
   assert.equal(title.material.emissiveIntensity>1,night);
  }
  let released=0;
  for(const m of [gate,title,book.getObjectByName('新华书店 · 分类桶')])
   m.material.map.addEventListener('dispose',()=>released++);
  site.dispose();site.dispose();
  assert.equal(released,3);
  assert.equal(scene.children.length,0);
  const district=addTiansen(scene);
  scene.updateMatrixWorld(true);
  // The two survey slabs formerly hid the road and its white markings.
  for(const x of [-1530,-1513,-1502,-1488]){
   const z=866.1-(x+1476.9)*42.6/349.4;
   for(const dz of [-2.91,0,2.91]){
    const probe=new T.Raycaster(new T.Vector3(x,.62,z+dz),new T.Vector3(0,-1,0),0,.72);
    assert.equal(probe.intersectObject(scene,true).length,0);
   }
  }
  district.dispose();
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
