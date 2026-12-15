import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addCivicSite} from '../dist/civic-sites.js';
import {civicSiteSurveys,civicWorld,civicPublicRoads} from '../dist/civic-sites-data.js';
import {addCommunityCourts,communityCourts} from '../dist/community-courts.js';
import {clearanceRect as rect,clearancePolygonsOverlap as overlaps,createRoadClearance} from '../dist/road-clearance.js';
import {createWestNeighbourhoodSteps} from '../dist/west-neighbourhood.js';
import {westNeighbourBlocks} from '../dist/west-neighbourhood-data.js';
import {ziyuechenSouthStops,ziyueLaneZ as lane} from '../dist/ziyuechen-south.js';
import {createPavementSampler} from '../dist/street-character.js';

test('紫悦宸南排楼下、车棚和门外绿地，步道避让车位和两侧楼墙',()=>{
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
  const {items,pads,trees,cars,paths}=root.userData.ziyuechenSouth;
  const data=root.userData.siteDetails,entry=root.userData.ziyuechen;
  assert.equal(paths.length,13);
  assert.equal(trees.length,25);
  assert.equal(cars.length,11);
  assert.ok(cars.every(c=>data.parking.some(([x,z])=>x===c.u&&z===c.v)));
  for(const [kind,n] of Object.entries({letterbox:13,garden:31,parking:18,seat:10,lamp:15,bins:8,arbor:2,locker:1,rack:4,table:1})){
   assert.equal(items.filter(q=>q.kind===kind).length,n,kind);
  }
  const buildings=[...civicSiteSurveys,...westNeighbourBlocks].flatMap(q=>q.buildings);
  const fixed=[...data.trees.map(([x,z])=>rect(x,z,2.255,2.255)),
   ...data.furniture.map(({u,v,kind})=>rect(u,v,kind==='bench'?2.55:.667,kind==='bench'?1.213:.667)),
   ...entry.objects.map(q=>q.ring),...entry.approach.slice(-2)];
  for(const r of [...items.map(q=>q.ring),...pads]){
   const ring=r.map(q=>at(...q));
   assert.ok(roads.clear(ring));
   assert.ok(!buildings.some(b=>overlaps(b.ring,ring)));
   assert.ok(!overlaps(communityCourts[2].ring,ring));
  }
  for(const [i,q] of items.entries()){
   assert.ok(!items.slice(i+1).some(b=>overlaps(q.ring,b.ring)),q.kind+' at '+q.x);
   assert.ok(!fixed.some(r=>overlaps(q.ring,r)));
  }
  const p=createPavementSampler(scene,()=>0);
  for(const {name,eye:[x,y,z]} of ziyuechenSouthStops)if(y<3)assert.ok(!p.blocked(x,z,.31),name);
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
  for(const d of [-.37,0,.37]){
   walk(-94.8,lane(-94.8)+d,98.08,lane(98.08)+d);
   walk(-91,68.64+d,-34,68.64+d);
   for(const f of entry.facades.slice(9))for(const [x,z] of f.doors)walk(x+d,z-1.84,x+d,f.number===10?68.64:lane(x));
   for(const x of [-90.74,-34])walk(x+d,68.64,x+d,lane(x));
   walk(84.88+d,lane(84.88),84.88+d,51.91);
  }
  for(const d of [-.291,0,.291]){
   walk(127.41+d,70,127.41+d,57.137);
   walk(104.62,57.137+d,141.81,57.137+d);
   walk(111.283+d,44,111.283+d,57.137);
   walk(119.412+d,44,119.412+d,57.137);
   walk(126.393+d,57.137,126.393+d,51.57);
   walk(114.119+d,57.137,114.119+d,60.79);
   walk(-24.263+d,56.2,-24.263+d,69.036);
   walk(39.08+d,56.2,39.08+d,58.81);
  }
  next.value.dispose();
  site.dispose();
 }finally{
  if(prior===undefined)delete globalThis.document;
  else globalThis.document=prior;
 }
});
