import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {addEastShuncheng,eastShunchengStores,eastShunchengStops} from '../dist/tiansen-opposite.js';
import {shunchengBuildings} from '../dist/shuncheng-buildings-data.js';
import {buildingRoadClearance,clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';

test('田森对面两处招牌对照高德，绿化、车棚和院内铺装不占机动车道',()=>{
 const original=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addEastShuncheng(scene);
  const pois=JSON.parse(readFileSync(new URL('../data/tiansen-life-pois.json',import.meta.url))).results.street;
  const buildings=shunchengBuildings.filter(p=>p.id.startsWith('shuncheng-north-5'));
  scene.updateMatrixWorld(true);
  assert.equal(eastShunchengStores.length,2);
  for(const [i,store] of eastShunchengStores.entries()){
   const poi=pois.find(p=>p.id===store.id);
   assert.deepEqual(store.coordinate,poi.location.split(',').map(Number));
   assert.ok(poi.photos.length&&poi.name.includes(store.name));
   const sign=site.root.getObjectByName('顺城北路店招 · '+store.name);
   const eye=new T.Vector3(...eastShunchengStops[i].eye);
   const ray=new T.Raycaster(eye,sign.position.clone().sub(eye).normalize(),0,10);
   assert.ok(ray.intersectObject(site.root,true)[0]?.object===sign);
   site.setNight(true);assert.ok(sign.material.emissiveIntensity>0);
   site.setNight(false);assert.equal(sign.material.emissiveIntensity,0);
  }
  for(const [x,z,w,d] of site.root.userData.street.beds){
   const ring=clearanceRect(x,z,w+.15,d+.15,z<750?.121:.027);
   assert.ok(!buildings.some(p=>clearancePolygonsOverlap(ring,p.ring)));
  }
  let draws=0,triangles=0;
  const point=new T.Vector3(),matrix=new T.Matrix4();
  site.root.traverse(m=>{
   if(!m.isMesh)return;
   draws++;
   const geo=m.geometry,positions=geo.attributes.position;
   triangles+=(geo.index?.count??positions.count)*(m.count??1)/3;
   for(let i=0;i<(m.count??1);i++){
    if(m.isInstancedMesh)m.getMatrixAt(i,matrix);else matrix.identity();
    for(let j=0;j<positions.count;j++){
     point.fromBufferAttribute(positions,j).applyMatrix4(matrix).applyMatrix4(m.matrixWorld);
     assert.ok(Number.isFinite(point.x+point.y+point.z));
     assert.ok(buildingRoadClearance.clear(clearanceRect(point.x,point.z,.002,.002)));
    }
   }
  });
  assert.ok(draws<=10&&triangles<30000);
  site.dispose();site.dispose();assert.equal(scene.children.length,0);
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
