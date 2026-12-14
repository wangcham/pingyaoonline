import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addYonganNorth} from '../dist/yongan-north.js';
import {liugenMarketStops} from '../dist/liugen-market.js';
import {xiguanNamedShops,xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlap,buildingRoadClearance} from '../dist/road-clearance.js';

test('柳根街南侧十座长屋的装卸廊避开行车道和楼体，市场入口和货运巷连续',()=>{
 const original=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addYonganNorth(scene,xiguanNamedShops);
  scene.updateMatrixWorld(true);
  const xyz=(u,y,v)=>site.root.localToWorld(new T.Vector3(u,y,v));
  const world=ring=>ring.map(([u,v])=>{const p=xyz(u,0,v);return [p.x,p.z];});
  const {market,south,courts,rows,block,mercury}=site.root.userData;
  const {fixtures,pads,bikes,lanes}=market;
  assert.equal(lanes.length,14);assert.ok(bikes.length>45);
  assert.equal(liugenMarketStops.length,16);
  assert.equal(fixtures.filter(f=>f.kind==='post').length,2);
  assert.ok(fixtures.filter(f=>f.kind==='loading').length>=180);
  for(const ring of pads.concat(fixtures.map(p=>p.ring))){
   const r=world(ring);
   assert.ok(xiguanRoadClearance.clear(r),JSON.stringify(ring));
   assert.ok(buildingRoadClearance.clear(r),JSON.stringify(ring));
  }
  const neighbours=block.fixtures.concat(block.windows,rows.fixtures,courts.fixtures,mercury.fixtures,south.fixtures);
  for(const [i,f] of fixtures.entries()){
   const r=world(f.ring);
   assert.ok(!xiguanHostBuildings.some(b=>overlap(b.ring,r)),f.kind);
   assert.ok(!fixtures.slice(i+1).concat(neighbours).some(g=>overlap(f.ring,g.ring)),JSON.stringify(f));
  }
  for(const [idx,[[x,z],[u,v]]] of lanes.entries()){
   const vertical=Math.abs(x-u)<Math.abs(v-z);
   const width=idx>=12?.47:1.21;
   for(const offset of [-width,0,width])for(const y of [.54,1.43,2.018]){
    const p=(x,z)=>vertical?xyz(x+offset,y,z):xyz(x,y,z+offset);
    const a=p(x,z),dir=p(u,v).sub(a);
    const ray=new T.Raycaster(a,dir.clone().normalize(),0,dir.length());
    const hits=ray.intersectObject(scene,true);
    assert.equal(hits.length,0,[idx,y,offset,hits[0]&&site.root.worldToLocal(hits[0].point).toArray()].join(','));
   }
  }
  const top=(u,v)=>new T.Raycaster(xyz(u,6,v),new T.Vector3(0,-1,0)).intersectObject(scene,true)[0]?.point.y;
  assert.ok(top(134.8,421.262)>5.68);
  assert.ok(top(134.8,438.1)>.17&&top(134.8,438.1)<.23);
  const fruit=site.root.getObjectByName('柳根街市场 · 近景果蔬').children;
  assert.ok(fruit.length>5);
  site.update({position:xyz(182,2,456)});
  assert.ok(fruit.some(m=>m.visible)&&fruit.some(m=>!m.visible));
  site.update({position:xyz(182,141,456)});
  assert.ok(fruit.every(m=>!m.visible));
  site.dispose();assert.equal(scene.children.length,0);
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
