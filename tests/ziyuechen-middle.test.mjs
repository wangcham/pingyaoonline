import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addCivicSite} from '../dist/civic-sites.js';
import {civicSiteSurveys,civicWorld,civicPublicRoads,civicLocal} from '../dist/civic-sites-data.js';
import {addCommunityCourts,communityCourts} from '../dist/community-courts.js';
import {clearanceRect as rect,clearancePolygonsOverlap as overlaps,createRoadClearance} from '../dist/road-clearance.js';
import {createWestNeighbourhoodSteps} from '../dist/west-neighbourhood.js';
import {westNeighbourBlocks} from '../dist/west-neighbourhood-data.js';
import {ziyuechenMiddleStops,ziyuechenLane} from '../dist/ziyuechen-middle.js';
import {createPavementSampler} from '../dist/street-character.js';

test('紫悦宸中庭两条横巷和西侧通道串起二十七个单元门',()=>{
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
  const {items,pads,trees,routes,paths}=root.userData.ziyuechenMiddle;
  const data=root.userData.siteDetails,entry=root.userData.ziyuechen;
  assert.equal(paths.length,27);
  assert.equal(trees.length,47);
  assert.equal(routes.length,9);
  for(const [i,l] of block.lanes.slice(3,5).entries()){
   for(const pix of l.points){
    const [x,z]=civicLocal(block,pix);
    assert.ok(Math.abs(ziyuechenLane(i,x)-z)<.01);
   }
  }
  for(const [kind,n] of Object.entries({letterbox:27,garden:53,seat:14,lamp:17,bins:11,bike:2,rail:2,sorting:1,table:2})){
   assert.equal(items.filter(q=>q.kind===kind).length,n,kind);
  }
  const buildings=[...civicSiteSurveys,...westNeighbourBlocks].flatMap(q=>q.buildings);
  const fixed=[...root.userData.ziyuechenSouth.items.map(q=>q.ring),...data.trees.map(([x,z])=>rect(x,z,2.255,2.255)),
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
   assert.ok(!routes.some(p=>overlaps(q.ring,p.ring)),q.kind+' on path at '+q.x);
  }
  const p=createPavementSampler(scene,()=>0);
  for(const {name,eye:[x,y,z]} of ziyuechenMiddleStops)if(y<3)assert.ok(!p.blocked(x,z,.31),name);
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
   walk(14.218+d,53.499,14.218+d,56.035);
   walk(-96.579+d,52,-96.579+d,56.47);
  }
  next.value.dispose();
  site.dispose();
 }finally{
  if(prior===undefined)delete globalThis.document;
  else globalThis.document=prior;
 }
});
