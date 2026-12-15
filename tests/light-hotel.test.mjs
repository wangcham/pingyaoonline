import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {addLightHotel,lightHotelGround as at,lightHotelStops} from '../dist/light-hotel.js';
import {createPavementSampler,createAvatarClearance} from '../dist/street-character.js';
import {geographicToLocal} from '../dist/landmarks/coordinates.js';
import {createRoadClearance,clearanceRect} from '../dist/road-clearance.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {addWestBlocks} from '../dist/west-blocks.js';

test('西街坊给光影酒店两座楼让位，后续门牌沿用已有编号',()=>{
 const {heightRecords}=addWestBlocks(new T.Scene()).userData;
 const find=n=>heightRecords.find(b=>b.id==='west-interior-'+n);
 assert.equal(find(211),undefined);assert.equal(find(212),undefined);
 assert.ok(find(206)&&find(217));
 const [x,z]=at(0,28);assert.ok(Math.hypot(find(217).x-x,find(217).z-z)<.1);
});

test('光影酒店两进穿堂、接待厅和咖啡厅互通，楼上和两侧不穿墙',()=>{
 const old=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const pois=JSON.parse(readFileSync(new URL('../data/current-four-site-amap.json',import.meta.url))).sites['又见平遥剧场'];
  const scene=new T.Scene(),site=addLightHotel(scene);
  scene.updateMatrixWorld(true);
  const records=site.root.userData.heightRecords;
  assert.equal(records.length,2);
  for(const r of records){
   const poi=pois.find(p=>p.id===r.poi);
   assert.ok(poi.address.endsWith(r.no+'号楼'));
   assert.equal(poi.photos.length,3);
   assert.deepEqual(poi.location.split(',').map(Number),r.gcj);
   const [x,z]=geographicToLocal(r.gcj,'GCJ-02');
   assert.ok(Math.hypot(r.x-x,r.z-z)<17&&r.estimated);
  }
  assert.ok(createRoadClearance(citySurfaceRoads).clear(clearanceRect(...at(0,0),29,44.1,site.root.rotation.y)));
  const wall=createAvatarClearance(records.map(r=>[r.ring,r.height,r.holes,r.holeHeights]),()=>0);
  const floor=createPavementSampler(scene,()=>0);floor.prepare(...at(0,1),36);
  const blocked=(x,z)=>wall(x,1.22,z)||floor.blocked(x,z,.18);
  for(const {name,eye:[x,y,z]} of lightHotelStops)if(y<3)assert.ok(!blocked(x,z),name);
  for(const [u,v,p,q] of [[8,-21.9,8,21.9],[-13.53,1.57,13.54,1.57],[-2.96,-9.33,-2.96,12],[-5.62,-8.37,0.22,-8.37],[-4.61,8.49,0.39,8.49],[0.25,-8.14,0.25,-11.47],[8,-1.21,8,4.55]]){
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
  for(const [a,b] of [[-8.5,7],[2,-8],[3.1,8],[11,-6],[-7,-4]])assert.ok(blocked(...at(a,b)));
  for(const v of [-9,9])for(const u of [-3,8]){
   const [x,z]=at(u,v);assert.ok(wall(x,5,z));
  }
  const sign=site.root.getObjectByName('光影灯牌 · 3');
  const eye=new T.Vector3(...lightHotelStops[2].eye);
  assert.ok(new T.Raycaster(eye,sign.getWorldPosition(new T.Vector3()).sub(eye).normalize(),0,22).intersectObject(scene,true)[0]?.object===sign);
  site.setNight(true);const n=sign.material.emissiveIntensity;site.setNight(false);assert.ok(n>sign.material.emissiveIntensity);
  let draws=0,tris=0;
  site.root.traverse(o=>{
   if(!o.isMesh)return;draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)*(o.count??1)/3;
   if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  });
  assert.ok(draws<=34&&tris<68000,[draws,tris].join(','));
  site.dispose();site.dispose();assert.equal(site.root.parent,null);
 }finally{if(old)globalThis.document=old;else delete globalThis.document;}
});
