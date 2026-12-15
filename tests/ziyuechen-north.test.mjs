import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addCivicSite} from '../dist/civic-sites.js';
import {civicSiteSurveys,civicWorld,civicPublicRoads,civicLocal} from '../dist/civic-sites-data.js';
import {addCommunityCourts,communityCourts} from '../dist/community-courts.js';
import {clearanceRect as rect,clearancePolygonsOverlap as overlaps,createRoadClearance} from '../dist/road-clearance.js';
import {createWestNeighbourhoodSteps} from '../dist/west-neighbourhood.js';
import {westNeighbourBlocks} from '../dist/west-neighbourhood-data.js';
import {ziyuechenNorthStops,ziyuechenNorthLane} from '../dist/ziyuechen-north.js';
import {pointInRing} from '../dist/geography.js';
import {createPavementSampler} from '../dist/street-character.js';

test('紫悦宸北排入口、车位和柳根花园相接处保持畅通',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),block=civicSiteSurveys.find(b=>b.id==='ziyuechen');
  const site=addCivicSite(scene,block),{root}=site;
  const hood=westNeighbourBlocks.find(b=>b.id==='C04-09');
  const steps=createWestNeighbourhoodSteps(scene,hood);
  let next=steps.next();
  while(!next.done)next=steps.next();
  addCommunityCourts(scene);
  scene.updateMatrixWorld(true);
  const at=(u,v)=>civicWorld(block,u,v),roads=createRoadClearance(civicPublicRoads);
  const {items,pads,trees,routes,paths,cars,bays}=root.userData.ziyuechenNorth;
  const data=root.userData.siteDetails,entry=root.userData.ziyuechen;
  assert.equal(paths.length,22);
  assert.equal(trees.length,33);
  assert.equal(routes.length,12);
  assert.equal(bays.length,39);
  assert.equal(cars.length,19);
  assert.equal(bays.filter(q=>q.charging).length,4);
  for(const car of cars)assert.ok(bays.some(b=>b.x===car.u&&Math.abs(car.v-b.z)<.5));
  for(const bay of bays){
   assert.ok(Math.abs(bay.z-bay.sourceZ)<3.25);
   assert.ok(bay.z-ziyuechenNorthLane(bay.x)>5.4);
  }
  for(const pix of block.lanes[2].points){
   const [x,z]=civicLocal(block,pix);
   assert.ok(Math.abs(ziyuechenNorthLane(x)-z)<.01);
  }
  for(const [kind,n] of Object.entries({letterbox:22,garden:46,seat:11,lamp:28,bins:12,parking:39,locker:1})){
   assert.equal(items.filter(q=>q.kind===kind).length,n,kind);
  }
  const buildings=[...civicSiteSurveys,...westNeighbourBlocks].flatMap(q=>q.buildings);
  const fixed=[...root.userData.ziyuechenMiddle.items.map(q=>q.ring),...data.trees.map(([x,z])=>rect(x,z,2.255,2.255)),
   ...data.furniture.map(({u,v,kind})=>rect(u,v,kind==='bench'?2.55:.667,kind==='bench'?1.213:.667)),
   ...entry.objects.map(q=>q.ring),...entry.approach.slice(-2)];
  for(const r of [...items.map(q=>q.ring),...pads]){
   const ring=r.map(q=>at(...q));
   assert.ok(roads.clear(ring));
   assert.ok(!buildings.some(b=>overlaps(b.ring,ring)));
   assert.ok(!overlaps(communityCourts[2].ring,ring));
   assert.ok(!next.value.root.userData.gardenWalk.items.some(q=>overlaps(q.ring,ring)));
  }
  for(const [i,q] of items.entries()){
   assert.ok(!items.slice(i+1).some(b=>overlaps(q.ring,b.ring)),q.kind+' at '+q.x);
   assert.ok(q.ring.every(pt=>pointInRing(...at(...pt),block.boundary)));
   assert.ok(!fixed.some(r=>overlaps(q.ring,r)));
   assert.ok(!routes.some(p=>overlaps(q.ring,p.ring)),q.kind+' on path at '+q.x);
  }
  const p=createPavementSampler(scene,()=>0);
  for(const {name,eye:[x,y,z]} of ziyuechenNorthStops)if(y<3)assert.ok(!p.blocked(x,z,.31),name);
  function walk(u,v,x,z){
   let h=.244;
   const n=Math.ceil(Math.hypot(u-x,v-z)*10);
   for(let j=0;j<=n;j++){
    const a=u+(x-u)*j/n,b=v+(z-v)*j/n,q=at(a,b);
    if(j%370===0)p.prepare(...q,42);
    const y=p(...q,h);
    assert.ok(!p.blocked(...q,h),'blocked '+[a,b]);
    assert.ok(Math.abs(y-h)<.171&&y>.13,'step '+[a,b,h,y]);
    h=y;
   }
  }
  for(const d of [-.359,0,.359]){
   for(const path of routes){
    const {x,z,u,v}=path;
    if(Math.abs(x-u)>Math.abs(z-v))walk(x,z+d,u,v+d);
    else walk(x+d,z,u+d,v);
   }
   for(const [x,z,u,v] of paths)walk(x+d,z,u+d,v);
   walk(-94.67+d,-75.79,-94.67+d,-47);
   walk(-1.692+d,-57,-1.692+d,-44);
   walk(-76.93,-96.62+d,-75.4,-96.62+d);
  }
  const meshes=root.children.filter(m=>m.name.includes('北侧停车带')||m.name.includes('充电车位'));
  assert.equal(meshes.length,cars.length);
  const camera=new T.PerspectiveCamera();
  site.update(camera);
  assert.ok(meshes.every(m=>!m.visible));
  const [x,z]=at(-5,-68);
  camera.position.set(x,2,z);
  site.update(camera);
  assert.ok(meshes.every(m=>m.visible));
  next.value.dispose();
  site.dispose();
 }finally{
  if(prior===undefined)delete globalThis.document;
  else globalThis.document=prior;
 }
});
