import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {addWenhua,wenhuaHotel as hotel,wenhuaGround as at,wenhuaStops,wenhuaLobby} from '../dist/wenhua-hotel.js';
import {shunchengBuildings} from '../dist/shuncheng-buildings-data.js';
import {addShunchengBuildings} from '../dist/shuncheng-buildings.js';
import {createPavementSampler,createAvatarClearance} from '../dist/street-character.js';
import {pointInRing} from '../dist/geography.js';
import {geographicToLocal} from '../dist/landmarks/coordinates.js';
import {createRoadClearance,clearanceRect} from '../dist/road-clearance.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {addWestBlocks} from '../dist/west-blocks.js';

test('南院替换推测的北排住宅，保留后院低楼和相邻门牌编号',()=>{
 const {heightRecords}=addWestBlocks(new T.Scene()).userData;
 const find=n=>heightRecords.find(b=>b.id==='west-interior-'+n);
 assert.equal(find(337),undefined);
 assert.ok(find(338)&&find(339));
 const [x,z]=at(7.21,36.31);
 assert.ok(Math.hypot(find(338).x-x,find(338).z-z)<.1);
});

test('文华酒店一号楼保留原轮廓，门廊与白墙两侧连通',()=>{
 const old=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const poi=JSON.parse(readFileSync(new URL('../data/current-four-site-amap.json',import.meta.url))).sites['又见平遥剧场'].find(p=>p.id===hotel.id);
  assert.equal(poi.address,hotel.address);assert.equal(poi.photos.length,3);
  assert.deepEqual(poi.location.split(',').map(Number),hotel.gcj);
  const host=shunchengBuildings.find(b=>b.id===hotel.host),scene=new T.Scene();
  assert.ok(pointInRing(...geographicToLocal(hotel.gcj,'GCJ-02'),host.ring));
  assert.equal(addWenhua(scene,[]),null);
  const site=addWenhua(scene,[host]);
  const shell=addShunchengBuildings(scene,site.buildings,{replaceFront:site.replace});
  scene.updateMatrixWorld(true);
  const [record]=shell.userData.heightRecords;
  assert.deepEqual(record.footprint,host.ring);
  assert.equal(record.floors,4);assert.equal(record.estimated,true);
  assert.equal(host.height,6.35);
  assert.equal(host.ring.filter((v,i,r)=>site.replace(host.id,v,r[(i+1)%r.length])).length,1);
  assert.equal(site.replace('other',host.ring[0],host.ring.at(-1)),false);
  assert.ok(createRoadClearance(citySurfaceRoads).clear(clearanceRect(...at(0,15),43.6,30,site.root.rotation.y)));
  const wall=createAvatarClearance([[host.ring,record.height,[wenhuaLobby],[6.54]]],()=>0);
  const floor=createPavementSampler(scene,()=>0);floor.prepare(...at(0,1),36);
  const blocked=(x,z)=>wall(x,1.22,z)||floor.blocked(x,z,.18);
  for(const {name,eye:[x,y,z]} of wenhuaStops)if(y<3)assert.ok(!blocked(x,z),name);
  for(const [u,v,p,q] of [[0,26,0,-6.33],[-6.08,12.36,6.08,12.36],[-6.1,7.47,6.1,7.47],[-5.86,-4.89,5.86,-4.89],[-5.86,-4.89,-5.86,-12.78],[5.86,-4.89,5.86,-12.78],[-5.86,-12.78,5.86,-12.78]]){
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
  for(const [a,b] of [[-3,-.2],[0,-17],[13,-4],[-16,-5]])assert.ok(blocked(...at(a,b)));
  const [x,z]=at(0,-3);assert.ok(wall(x,8,z));
  const sign=site.root.getObjectByName('又见文华楼顶字');
  const eye=new T.Vector3(...wenhuaStops[3].eye);
  assert.ok(new T.Raycaster(eye,sign.getWorldPosition(new T.Vector3()).sub(eye).normalize(),0,22).intersectObject(scene,true)[0]?.object===sign);
  site.setNight(true);const n=sign.material.emissiveIntensity;site.setNight(false);assert.ok(n>sign.material.emissiveIntensity);
  let draws=0,tris=0;
  site.root.traverse(o=>{
   if(!o.isMesh)return;draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)*(o.count??1)/3;
   if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  });
  assert.ok(draws<=28&&tris<64000,[draws,tris].join(','));
  site.dispose();site.dispose();assert.equal(site.root.parent,null);
 }finally{if(old)globalThis.document=old;else delete globalThis.document;}
});
