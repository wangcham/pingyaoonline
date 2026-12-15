import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {addCourtyardHotel,courtyardHotel as hotel,courtyardHotelGround as at,courtyardHotelStops,courtyardHotelLobby} from '../dist/pingyao-hotel.js';
import {shunchengBuildings} from '../dist/shuncheng-buildings-data.js';
import {addShunchengBuildings} from '../dist/shuncheng-buildings.js';
import {createPavementSampler,createAvatarClearance} from '../dist/street-character.js';
import {pointInRing} from '../dist/geography.js';
import {geographicToLocal} from '../dist/landmarks/coordinates.js';
import {createRoadClearance,clearanceRect} from '../dist/road-clearance.js';
import {citySurfaceRoads} from '../dist/city-extension.js';

test('平遥饭店在园区三号楼内，保留原楼顶，喷泉两侧与堂内可步行',()=>{
 const old=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const poi=JSON.parse(readFileSync(new URL('../data/current-four-site-amap.json',import.meta.url))).sites['又见平遥剧场'].find(p=>p.id===hotel.id);
  assert.equal(poi.address,hotel.address);assert.equal(poi.photos.length,3);
  assert.deepEqual(poi.location.split(',').map(Number),hotel.gcj);
  const host=shunchengBuildings.find(b=>b.id===hotel.host),scene=new T.Scene();
  assert.ok(pointInRing(...geographicToLocal(hotel.gcj,'GCJ-02'),host.ring));
  assert.equal(addCourtyardHotel(scene,[]),null);
  const site=addCourtyardHotel(scene,[host]);
  const shell=addShunchengBuildings(scene,[host],{replaceFront:site.replace});
  scene.updateMatrixWorld(true);
  const [record]=shell.userData.heightRecords;
  assert.deepEqual(record.footprint,host.ring);
  assert.equal(host.ring.filter((v,i,r)=>site.replace(host.id,v,r[(i+1)%r.length])).length,1);
  assert.equal(site.replace('other',host.ring[0],host.ring.at(-1)),false);
  assert.ok(createRoadClearance(citySurfaceRoads).clear(clearanceRect(...at(0,11.187),44.42,22.6,site.root.rotation.y)));
  const wall=createAvatarClearance([[host.ring,host.height,[courtyardHotelLobby],[4.27]]],()=>0);
  const floor=createPavementSampler(scene,()=>0);floor.prepare(...at(0,1),36);
  const blocked=(x,z)=>wall(x,1.22,z)||floor.blocked(x,z,.18);
  for(const {name,eye:[x,y,z]} of courtyardHotelStops)if(y<3)assert.ok(!blocked(x,z),name);
  for(const [u,v,p,q] of [[0,5.19,0,-4.7],[-4.18,5.19,4.18,5.19],[-4.18,5.19,-4.18,15.8],[4.18,5.19,4.18,15.8],[-4.18,15.8,4.18,15.8],[-3,-4.7,3,-4.7],[-3,-4.7,-3,-13],[3,-4.7,3,-13],[-3,-13,3,-13]]){
   const n=Math.ceil(Math.hypot(p-u,q-v)/.073);
   for(const d of [-.34,0,.34]){
    let h=.13;
    for(let i=0;i<=n;i++){
     const a=u+(p-u)*i/n+(u===p?d:0),b=v+(q-v)*i/n+(v===q?d:0),pos=at(a,b);
     assert.ok(!blocked(...pos),'blocked '+[a,b]);
     const y=floor(...pos,h);assert.ok(y>.09&&Math.abs(y-h)<.13,'step '+[a,b,y,h]);h=y;
    }
   }
  }
  for(const [a,b] of [[-3,-.2],[0,-17],[11,-4],[-16,-5]])assert.ok(blocked(...at(a,b)));
  const [x,z]=at(0,-3);assert.ok(wall(x,5,z));
  const sign=site.root.getObjectByName('平遥饭店楼顶横匾');
  const eye=new T.Vector3(...courtyardHotelStops[3].eye);
  assert.equal(new T.Raycaster(eye,sign.getWorldPosition(new T.Vector3()).sub(eye).normalize(),0,22).intersectObject(scene,true)[0]?.object,sign);
  site.setNight(true);const n=sign.material.emissiveIntensity;site.setNight(false);assert.ok(n>sign.material.emissiveIntensity);
  let draws=0,tris=0;
  site.root.traverse(o=>{
   if(!o.isMesh)return;draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)*(o.count??1)/3;
   if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  });
  assert.ok(draws<=22&&tris<55000,[draws,tris].join(','));
  site.dispose();site.dispose();assert.equal(site.root.parent,null);
 }finally{if(old)globalThis.document=old;else delete globalThis.document;}
});
