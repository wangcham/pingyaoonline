import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {shunchengBuildings} from '../dist/shuncheng-buildings-data.js';
import {addShunchengBuildings} from '../dist/shuncheng-buildings.js';
import {pingyaoGallery,shunchengGalleryStops,addShunchengGallery} from '../dist/shuncheng-gallery.js';

test('顺城路文创中心保留屋面，门匾可见，展厅入口无墙体封堵',()=>{
 const original=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const pois=JSON.parse(readFileSync(new URL('../data/tiansen-life-pois.json',import.meta.url))).results.street;
  const poi=pois.find(p=>p.id===pingyaoGallery.id);
  assert.deepEqual(pingyaoGallery.coordinate,poi.location.split(',').map(Number));
  assert.equal(poi.name,pingyaoGallery.name);
  assert.equal(poi.photos.length,3);
  const scene=new T.Scene(),hosts=shunchengBuildings.filter(p=>p.id===pingyaoGallery.host);
  assert.equal(addShunchengGallery(scene,[]),null);
  const site=addShunchengGallery(scene,hosts);
  const generic=addShunchengBuildings(scene,hosts,{replaceFront:site.replace});
  scene.updateMatrixWorld(true);
  assert.equal(generic.userData.heightRecords.length,1);
  assert.deepEqual(generic.userData.heightRecords[0].footprint,hosts[0].ring);
  const world=(...args)=>site.root.localToWorld(new T.Vector3(...args));
  const old=addShunchengBuildings(new T.Scene(),hosts);
  old.updateMatrixWorld(true);
  for(const x of [-.68,0,.68]){
   const start=world(x,2.15,4.5),dir=world(x,2.15,-2.45).sub(start);
   const ray=new T.Raycaster(start,dir.clone().normalize(),0,dir.length());
   assert.ok(ray.intersectObject(old,true).length);
   assert.equal(ray.intersectObject(scene,true).length,0);
  }
  const sign=site.root.getObjectByName('文创 · 藏蓝门匾');
  const eye=new T.Vector3(...shunchengGalleryStops[1].eye);
  const ray=new T.Raycaster(eye,sign.getWorldPosition(new T.Vector3()).sub(eye).normalize(),0,10);
  assert.ok(ray.intersectObject(scene,true)[0]?.object===sign);
  site.setNight(true);const night=sign.material.emissiveIntensity;
  site.setNight(false);assert.ok(night>sign.material.emissiveIntensity);
  let draws=0,triangles=0,released=0;
  site.root.traverse(m=>{
   if(!m.isMesh)return;
   draws++;
   triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)*(m.count??1)/3;
   m.material.map?.addEventListener('dispose',()=>released++);
  });
  assert.ok(draws<=11&&triangles<30000);
  site.dispose();site.dispose();
  assert.equal(released,5);assert.equal(site.root.parent,null);
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
