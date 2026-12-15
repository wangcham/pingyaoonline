import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addYonganNorth} from '../dist/yongan-north.js';
import {westLinkRoofs,createWestLinkLayout,linkRoofRing} from '../dist/west-link-survey.js';
import {marketYardStops} from '../dist/market-yard.js';
import {xiguanNamedShops,xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlap,buildingRoadClearance} from '../dist/road-clearance.js';

test('货场车行道、渠岸及过桥通路保持净空，南北两岸护栏与桥面衔接',()=>{
 const original=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addYonganNorth(scene,xiguanNamedShops);
  scene.updateMatrixWorld(true);
  const xyz=(u,y,v)=>site.root.localToWorld(new T.Vector3(u,y,v));
  const world=ring=>ring.map(([u,v])=>{const p=xyz(u,0,v);return [p.x,p.z];});
  const {yard,market,south,courts,rows,block,mercury}=site.root.userData;
  const {fixtures,pads,bikes,lanes}=yard;
  assert.equal(lanes.length,12);assert.ok(bikes.length>32);
  assert.equal(marketYardStops.length,16);
  assert.equal(fixtures.filter(f=>f.kind==='footbridge').length,4);
  assert.equal(fixtures.filter(f=>f.kind==='canal-rail').length,6);
  assert.ok(fixtures.filter(f=>f.kind==='lorry').length>=12);
  for(const ring of pads.concat(fixtures.map(p=>p.ring))){
   const r=world(ring);
   assert.ok(xiguanRoadClearance.clear(r),JSON.stringify(ring));
   assert.ok(buildingRoadClearance.clear(r),JSON.stringify(ring));
  }
  const neighbours=block.fixtures.concat(block.windows,rows.fixtures,courts.fixtures,mercury.fixtures,south.fixtures,market.fixtures);
  for(const [i,f] of fixtures.entries()){
   const r=world(f.ring);
   assert.ok(!xiguanHostBuildings.some(b=>overlap(b.ring,r)),f.kind);
   assert.ok(!fixtures.slice(i+1).concat(neighbours).some(g=>overlap(f.ring,g.ring)),JSON.stringify(f));
  }
  for(const [idx,[[x,z],[u,v]]] of lanes.entries()){
   const vertical=Math.abs(x-u)<Math.abs(v-z);
   const width=idx>=10?.47:idx<4?.781:1.21;
   for(const offset of [-width,0,width])for(const y of [.54,1.43,2.018]){
    const p=(x,z)=>vertical?xyz(x+offset,y,z):xyz(x,y,z+offset);
    const a=p(x,z),dir=p(u,v).sub(a);
    const ray=new T.Raycaster(a,dir.clone().normalize(),0,dir.length());
    const hits=ray.intersectObject(scene,true);
    assert.equal(hits.length,0,[idx,y,offset,hits[0]&&site.root.worldToLocal(hits[0].point).toArray()].join(','));
   }
  }
  const top=(u,v)=>new T.Raycaster(xyz(u,6,v),new T.Vector3(0,-1,0)).intersectObject(scene,true)[0]?.point.y;
  for(const u of [134.8,224.725]){
   const water=614.38-(u-120.07)*.31383;
   assert.ok(top(u,water)>.23&&top(u,water)<.31);
   assert.ok(top(u+2,water-.63)>1.31);
  }
  site.dispose();assert.equal(scene.children.length,0);
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});

test('市场三栋西山墙沿支巷后退，东端和其余长屋不动',()=>{
 const built=createWestLinkLayout().roofs;
 for(let k=0;k<10;k++){
  const id='link-south-'+k;
  const original=westLinkRoofs.find(p=>p.id===id),roof=built.find(p=>p.id===id);
  assert.ok(xiguanRoadClearance.clear(roof.ring),id);
  const raw=linkRoofRing(original);
  if([3,4,5].includes(k)){
   assert.equal(xiguanRoadClearance.conflicts(raw)[0].width,4.5);
   assert.ok(Math.abs(original.w-roof.w-[5.09748,4.6479,2.32306][k-3])<.001);
   for(const i of [1,2])assert.ok(Math.hypot(...raw[i].map((p,j)=>p-roof.ring[i][j]))<1e-6);
  }else assert.deepEqual(roof.ring,raw);
 }
});
