// Run with a loader mapping 'three' to the same 0.180.0 module as the page.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createLandmarkManager} from '../dist/landmarks/LandmarkManager.js';
import {pointInRing,segments,projectOnSegment} from '../dist/geography.js';
import {clearanceRect,createRoadClearance} from '../dist/road-clearance.js';
import {citySurfaceRoads,cityExperienceBounds} from '../dist/city-extension.js';
import {heritageWorld,heritageStops} from '../dist/landmarks/data.js';

// CanvasTexture does not upload until a renderer is created; no WebGL context is needed here.
const noop=()=>{},ctx=new Proxy({},{get:(o,k)=>o[k]??noop});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
const scene=new T.Scene(),manager=createLandmarkManager(scene);
const roads=createRoadClearance(citySurfaceRoads);
const start=performance.now();manager.loadAll();scene.updateMatrixWorld(true);
assert.equal(manager.entries.size,9);
let triangles=0,meshes=0;
for(const [id,{record,object}] of manager.entries) {
  let count=0;
  object.traverse(child=>{
    if(!child.geometry)return;meshes++;
    const p=child.geometry.attributes.position;
    assert.ok(Array.from(p.array).every(Number.isFinite),id+' has invalid geometry');count+=p.count/3;
  });
  triangles+=count;
  const bounds=new T.Box3().setFromObject(object);
  // The six city gate arches extend 35 cm into the terrain.
  assert.ok(bounds.min.y>=(id==='wall'?-.351:-.01),id+' below ground');
  if(id==='tower')assert.ok(Math.abs(bounds.max.y-18.5)<.01,'tower height must remain 18.5 m');
  if(id!=='wall') {
    assert.equal(object.userData.heritage.people,0);
    if(id==='tower')assert.equal(object.userData.heritage.plaques.length,0,'tower lettering must stay removed');
    else assert.ok(object.userData.heritage.plaques.length>0,id+' missing readable signs');
    const [west,north,east,south]=cityExperienceBounds;
    for(const stop of heritageStops.filter(s=>s.name.startsWith(record.name)))assert.ok(stop.eye[0]>west&&stop.eye[0]<east&&stop.eye[2]>north&&stop.eye[2]<south,'destination must be inside movement bounds');
    if(record.site){
      for(const hall of object.userData.heritage.halls){
        const [x,,z]=heritageWorld(record,hall.x,0,hall.z);
        assert.ok(roads.clear(clearanceRect(x,z,hall.w,hall.d,record.rotation+hall.yaw)),id+' hall crosses mapped road');
      }
      assert.ok(roads.clear(clearanceRect(...record.position,record.site.w-5,record.site.d-5,record.rotation)),id+' enclosure crosses road');
    }
    for(const h of object.userData.heritage.halls.filter(h=>h.through)){
      const local=(z)=>new T.Vector3(h.x+Math.sin(h.yaw)*z,h.base+1.7,h.z+Math.cos(h.yaw)*z);
      const start=object.localToWorld(local(h.d/2+.15)),end=object.localToWorld(local(-h.d/2-.15));
      assert.equal(new T.Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end)).intersectObject(object,true).length,0,id+' centre passage blocked');
    }
    assert.ok(pointInRing(...record.position,record.ring));
    const edges=segments([...record.ring,record.ring[0]]),v=new T.Vector3();
    object.traverse(child=>{
      if(!child.geometry)return;
      for(let n=child;n;n=n.parent)if(n.userData.heritageContext)return;
      const p=child.geometry.attributes.position;
      for(let i=0;i<p.count;i++) {
        v.fromBufferAttribute(p,i).applyMatrix4(child.matrixWorld);
        if(v.y>.2||pointInRing(v.x,v.z,record.ring))continue;
        const distance=Math.min(...edges.map(e=>projectOnSegment([v.x,v.z],e).distance));
        assert.ok(distance<1.6,`${id}: ground footprint exceeds geographic envelope by ${distance.toFixed(2)} m`);
      }
    });
  }
  console.log(id,Math.round(count)+' triangles',JSON.stringify({min:bounds.min.toArray(),max:bounds.max.toArray()}));
}
assert.ok(triangles<1500000,'nine-landmark triangle budget exceeded');
assert.ok(meshes<230,'merged mesh budget exceeded');
manager.setNight(true);assert.ok([...manager.entries.values()].some(({object})=>{let on=false;object.traverse(o=>{if(o.material?.emissiveIntensity>0)on=true;});return on;}));manager.setNight(false);
const camera=new T.PerspectiveCamera(56,1,.1,10000),tower=manager.entries.get('tower');
const worldPoint=(x,y,z)=>tower.object.localToWorld(new T.Vector3(x,y,z));
camera.position.copy(worldPoint(0,2,25));camera.lookAt(worldPoint(0,2,0));camera.updateMatrixWorld();
let ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(),camera);
assert.equal(ray.intersectObject(tower.object,true).length,0,'market tower passage is blocked');
for(const z of [-.25,0,.25]){
  const start=worldPoint(-6,1.7,z),end=worldPoint(6,1.7,z);
  const crossPassage=new T.Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end));
  assert.equal(crossPassage.intersectObject(tower.object,true).length,0,'market tower side arches are blocked');
}
camera.position.copy(worldPoint(0,10,35));camera.lookAt(worldPoint(0,10,0));camera.updateMatrixWorld();
assert.equal(manager.pick(camera,new T.Vector2())?.id,'tower','visible tower must be identifiable');
const obstacle=new T.Mesh(new T.BoxGeometry(20,20,1),new T.MeshBasicMaterial());
obstacle.position.copy(worldPoint(0,10,20));obstacle.rotation.y=tower.record.rotation;scene.add(obstacle);
assert.equal(manager.pick(camera,new T.Vector2()),undefined,'foreground building must occlude picking');
scene.remove(obstacle);obstacle.geometry.dispose();obstacle.material.dispose();
camera.position.set(0,900,0);manager.update(camera);
assert.ok([...manager.entries.values()].every(e=>!e.object.userData.detail.visible));
const original=manager.load('tower');assert.equal(original,tower,'load must be idempotent');
let released=0;tower.object.traverse(c=>c.geometry?.addEventListener('dispose',()=>released++));
manager.unload('tower');assert.ok(released>0);assert.equal(manager.entries.size,8);
manager.load('tower');assert.equal(manager.entries.size,9);
manager.dispose();assert.equal(scene.children.length,0);assert.throws(()=>manager.load('tower'));
console.log(JSON.stringify({triangles,meshes,buildAndTestsMs:Math.round(performance.now()-start),lifecycle:'passed',picking:'passed',passage:'passed'}));
