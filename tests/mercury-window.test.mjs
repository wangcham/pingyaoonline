import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addYonganNorth} from '../dist/yongan-north.js';
import {mercuryPOI,mercuryStops} from '../dist/mercury-window.js';
import {xiguanNamedShops,xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlap,buildingRoadClearance} from '../dist/road-clearance.js';

function withSite(fn){
 const original=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addYonganNorth(scene,xiguanNamedShops);
  scene.updateMatrixWorld(true);
  const xyz=(u,y,v)=>site.root.localToWorld(new T.Vector3(u,y,v));
  fn(site,xyz);
  site.dispose();site.dispose();assert.equal(scene.children.length,0);
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
}

test('水星家纺按店铺地图点投影到公共楼体西端，门前和巷道留出通行净空',()=>withSite((site,xyz)=>{
 const {mercury,rows,courts,block}=site.root.userData;
 const world=ring=>ring.map(([u,v])=>{const p=xyz(u,0,v);return [p.x,p.z];});
 const {fixtures,pads,distance,door,centre}=mercury;
 assert.equal(mercuryPOI.id,'B0KGRCL0SW');
 assert.ok(Math.abs(distance-4.4315)<.002);
 const host=xiguanHostBuildings.find(b=>b.id===mercuryPOI.host);
 const [[px,pz]]=world([centre]);
 const along=(px-host.x)*Math.cos(host.angle)-(pz-host.z)*Math.sin(host.angle);
 assert.ok(Math.abs(along+host.w/2)<.001);
 assert.ok(door[0]<centre[0]-2);
 assert.ok(mercuryStops[0].name.includes('柳根西街店'));
 for(const ring of pads.concat(fixtures.map(p=>p.ring))){
  const r=world(ring);
  assert.ok(xiguanRoadClearance.clear(r),JSON.stringify(ring));
  assert.ok(buildingRoadClearance.clear(r),JSON.stringify(ring));
 }
 const neighbours=rows.fixtures.concat(courts.fixtures,block.fixtures);
 for(const [i,f] of fixtures.entries()){
  const r=world(f.ring);
  assert.ok(!xiguanHostBuildings.some(b=>overlap(b.ring,r)),f.kind);
  assert.ok(!fixtures.slice(i+1).concat(neighbours).some(g=>overlap(f.ring,g.ring)),f.kind);
 }
 const title=site.root.getObjectByName('水星家纺 · 柳根西街店');
 site.setNight(true);assert.ok(title.material.emissiveIntensity>0);
 site.setNight(false);assert.equal(title.material.emissiveIntensity,0);
 for(const [x,z,u,v] of [[-77.866,226.1,-77.58,260.11],[-100.717,268.314,-94.523,268.57]]){
  for(const y of [.51,1.66,2.11]){
   const a=xyz(x,y,z),d=xyz(u,y,v).sub(a);
   const hits=new T.Raycaster(a,d.clone().normalize(),0,d.length()).intersectObject(site.root,true);
   assert.equal(hits.length,0,JSON.stringify([x,y,z,hits[0]?.point]));
  }
 }
}));

test('永安北路近远景按站点旋转和相机高度切换，树冠、枝干数守恒，远景两批绘制',()=>withSite((site,xyz)=>{
 const near=site.root.getObjectByName('实例化分枝阔叶树与灌木'),far=site.root.getObjectByName('街区远景树木');
 const trees=near.userData.treeCount;
 const [trunks,leaves]=far.children;
 assert.equal(far.children.length,2);assert.ok(trees>350);
 assert.ok(leaves.userData.seasonFoliage);
 const check=(x,y,z,changed)=>{
  assert.equal(site.update({position:xyz(x,y,z)}),changed);
  let branches=0,crowns=0;
  near.traverseVisible(m=>{
   if(m.userData.seasonFoliage)crowns+=m.count;
   else if(m.isMesh)branches+=m.count;
  });
  assert.equal(branches/43+trunks.count/3,trees);
  assert.equal(crowns/31+leaves.count/2,trees);
  return branches/43;
 };
 assert.equal(check(110,300,100,true),0);
 const matrices=leaves.instanceMatrix.array.slice(),colors=leaves.instanceColor.array.slice();
 assert.equal(check(110,100,100,false),0);
 const active=check(110,88,100,true);
 assert.ok(active>0&&active<trees);
 assert.equal(check(110,98,100,false),active);
 assert.equal(check(110,119,100,true),0);
 assert.deepEqual(leaves.instanceMatrix.array,matrices);
 assert.deepEqual(leaves.instanceColor.array,colors);
 check(-100,2,268,true);check(216,2,162,true);
}));
