import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addCivicSite} from '../dist/civic-sites.js';
import {civicSiteSurveys,civicWorld,civicPublicRoads} from '../dist/civic-sites-data.js';
import {addCommunityCourts} from '../dist/community-courts.js';
import {clearancePolygonsOverlap as overlaps,createRoadClearance} from '../dist/road-clearance.js';
import {ziyuechenStops} from '../dist/ziyuechen-east.js';
import {createWestNeighbourhoodSteps} from '../dist/west-neighbourhood.js';
import {westNeighbourBlocks} from '../dist/west-neighbourhood-data.js';
import {createPavementSampler} from '../dist/street-character.js';
import {pointInRing} from '../dist/geography.js';

test('紫悦宸十二栋与东门字墙，门口两条通路分开并接至健身角',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),block=civicSiteSurveys.find(b=>b.id==='ziyuechen');
  const site=addCivicSite(scene,block),{root}=site;
  const hood=westNeighbourBlocks.find(b=>b.id==='C04-10');
  const steps=createWestNeighbourhoodSteps(scene,hood);
  let next=steps.next();
  while(!next.done)next=steps.next();
  addCommunityCourts(scene);
  scene.updateMatrixWorld(true);
  const at=(u,v)=>civicWorld(block,u,v),roads=createRoadClearance(civicPublicRoads);
  const {objects,facades,cars,roof}=root.userData.ziyuechen;
  assert.equal(facades.length,12);
  for(const {number,units,doors} of facades){
   const b=block.buildings.find(b=>Number(b.id)===number);
   assert.equal(b.levels,6);
   assert.equal(units,doors.length);
   assert.ok(doors.every(([x,z])=>Math.abs(b.u-x)<b.w/2&&Math.abs(z-b.v+b.d/2)<.001));
  }
  assert.equal(cars.length,4);
  assert.equal(roof.geometry.attributes.position.count,72);
  const sign=root.getObjectByName('紫悦宸 · 东山墙竖排楼名');
  const ref=block.buildings.find(b=>b.id==='12');
  assert.ok(sign.position.x>ref.u+ref.w/2&&sign.position.z>ref.v);
  const kinds=objects.map(q=>q.kind);
  for(const kind of ['barrier','welcome','hut','shelter','planting','car','bin'])assert.ok(kinds.includes(kind));
  for(const [i,f] of objects.entries()){
   const ring=f.ring.map(q=>at(...q));
   assert.ok(ring.every(v=>pointInRing(...v,block.boundary)));
   assert.ok(roads.clear(ring));
   assert.ok(!block.buildings.some(b=>overlaps(b.ring,ring)));
   assert.ok(!objects.slice(i+1).some(q=>overlaps(f.ring,q.ring)));
  }
  for(const r of root.userData.ziyuechen.approach){
   const ring=r.map(q=>at(...q));
   assert.ok(roads.clear(ring));
   assert.ok(!hood.buildings.some(b=>overlaps(b.ring,ring)));
  }
  const p=createPavementSampler(scene,()=>0);
  for(const {name,eye:[x,y,z]} of ziyuechenStops)if(y<3)assert.ok(!p.blocked(x,z,.31),name);
  p.prepare(...at(113,78),47);
  function walk(u,v,x,z){
   let h=.322;
   const n=Math.ceil(Math.hypot(u-x,v-z)*10);
   for(let j=0;j<=n;j++){
    const a=u+(x-u)*j/n,b=v+(z-v)*j/n,q=at(a,b),y=p(...q,h);
    assert.ok(!p.blocked(...q,h),'blocked '+[a,b]);
    assert.ok(Math.abs(y-h)<.18&&y>.1,'step '+[a,b,h,y]);
    h=y;
   }
  }
  for(const d of [-.31,0,.31]){
   walk(153,79.7+d,97,79.7+d);
   walk(144,84.63+d,127.96,84.63+d);
   walk(127.96,84.63+d,126.3,82.62+d);
   walk(126.3,82.62+d,98,82.62+d);
   walk(96.86+d,79.67,96.86+d,70.44);
   walk(96.86+d,70.44,98.039+d,68.62);
   walk(98.039+d,68.62,98.039+d,56);
   walk(98.039,56+d,68,56+d);
  }
  next.value.dispose();
  let disposed=0;
  sign.material.map.addEventListener('dispose',()=>disposed++);
  site.dispose();
  site.dispose();
  assert.equal(disposed,1);
  assert.ok(!root.parent);
 }finally{
  if(prior===undefined)delete globalThis.document;
  else globalThis.document=prior;
 }
});
