import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {greenGateWorld as at} from '../dist/green-estate.js';
import {greenSouthStops} from '../dist/green-south-row.js';
import {indexBikeParking} from '../dist/bike-parking.js';
import {addXiguanCorridor} from '../dist/xiguan-corridor.js';
import {xiguanHostBuildings,xiguanRoadClearance,xiguanNamedShops} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {createPavementSampler} from '../dist/street-character.js';

test('绿色都城首排保留花店及六间沿街铺面，单元门、车棚、六条街巷互通',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:120})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addXiguanCorridor(scene),{root}=site;
  scene.updateMatrixWorld(true);
  const {doors,shops,pads,fixtures,bikes,front}=root.userData.greenSouth;
  // Entry, bike shed and gate fixtures stay lit even when nearby apartments are dark.
  const lights=new Map([[0xfae1af,doors.length],[0xd3dbbc,4],[0xffebbf,3],[0xe3c597,4],[0xffe2ad,3]]);
  const fixturesLit=[],color=new T.Color();
  root.traverse(o=>{
   if(!o.isInstancedMesh||!o.instanceColor)return;
   for(let i=0;i<o.count;i++){
    o.getColorAt(i,color);
    const tone=color.getHex();
    if(!lights.has(tone))continue;
    lights.set(tone,lights.get(tone)-1);
    assert.equal(!!o.material.userData.streetLamp,tone===0xffebbf);
    fixturesLit.push(o.material);
   }
  });
  assert.ok([...lights.values()].every(n=>n===0));
  site.setNight(true);
  assert.ok(fixturesLit.every(m=>m.emissiveIntensity>0));
  site.setNight(false);
  assert.ok(fixturesLit.every(m=>m.emissiveIntensity===0));
  assert.equal(doors.length,11);assert.equal(shops.length,7);
  assert.equal(pads.length,10);assert.equal(fixtures.length,17);
  for(const ring of [...pads,...fixtures]){
   assert.ok(xiguanRoadClearance.clear(ring));
   assert.ok(!xiguanHostBuildings.some(b=>overlaps(b.ring,ring)));
  }
  fixtures.forEach((r,i)=>assert.ok(!fixtures.slice(i+1).some(p=>overlaps(r,p))));
  const pavement=createPavementSampler(scene,()=>0),parking=indexBikeParking(scene);
  assert.equal(bikes.length,12);
  for(const {u,v} of bikes){
   const q=new T.Vector3(u,.232,v),bike=parking.nearest(q);
   assert.ok(bike?.position.distanceTo(q)<.01);
   assert.equal(bike.slot.label,'绿色都城');
  }
  function walk(u,v,x,z,dx=0,dz=0){
   let h=.218;const n=Math.ceil(Math.hypot(x-u,z-v)*10);
   for(let i=0;i<=n;i++){
    const q=at(u+(x-u)*i/n+dx,v+(z-v)*i/n+dz),y=pavement(...q,h);
    assert.ok(!pavement.blocked(...q,h),'blocked '+q);
    assert.ok(Math.abs(h-y)<.174&&y>.154,'step '+[...q,h,y]);h=y;
   }
  }
  for(const d of [-.28,0,.28]){
   for(const x of doors)walk(x,-5,x,front+1,d);
   for(const x of shops)walk(x,-5,x,front+1.58,d);
   walk(-168,-5.55,-6.82,-5.55,0,d);
   walk(-167,4.35,14.71,4.35,0,d);
   for(const u of [-149.09,-124.27,-101.09,-77.09,-53.72])walk(u,-5.38,u,20.78,d);
   walk(-29.09,4.35,-29.09,20.78,d);
  }
  for(const {name,eye:[x,y,z]} of greenSouthStops)if(y<3)assert.ok(!pavement.blocked(x,z,.22),name);
  const sign=root.getObjectByName('首排住宅 · 亲 亲 花 艺');
  const florist=xiguanNamedShops.find(p=>p.name==='亲亲花艺');
  assert.ok(Math.hypot(florist.x-sign.position.x,florist.z-sign.position.z)<.45);
  const eye=new T.Vector3(...greenSouthStops[10].eye),delta=sign.position.clone().sub(eye);
  assert.ok(new T.Raycaster(eye,delta.clone().normalize(),0,delta.length()+.025).intersectObject(root,true)[0]?.object===sign);
  site.setNight(true);assert.ok(sign.material.emissiveIntensity>0);
  site.dispose();
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
