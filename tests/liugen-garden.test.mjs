import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {westNeighbourImage,westNeighbourBlocks,westNeighbourRoadClearance as roads} from '../dist/west-neighbourhood-data.js';
import {createWestNeighbourhoodSteps} from '../dist/west-neighbourhood.js';
import {addCommunityCourts,communityCourts} from '../dist/community-courts.js';
import {clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {gardenWalkStops,liugenGardenPoint as at} from '../dist/liugen-garden.js';
import {createPavementSampler} from '../dist/street-character.js';
import {addCivicSite} from '../dist/civic-sites.js';
import {civicSiteSurveys} from '../dist/civic-sites-data.js';

test('柳根花园与紫悦宸交界，环道、十字路、晨练场和花架入口可步行',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),block=westNeighbourBlocks.find(b=>b.id==='C04-09');
  const it=createWestNeighbourhoodSteps(scene,block);
  let next=it.next();
  while(!next.done)next=it.next();
  const site=next.value,root=site.root;
  const zyc=civicSiteSurveys.find(q=>q.id==='ziyuechen'),other=addCivicSite(scene,zyc);
  addCommunityCourts(scene);
  scene.updateMatrixWorld(true);
  const {items,paths,centreline}=root.userData.gardenWalk;
  const [x0,z0]=westNeighbourImage('garden',540,350);
  assert.deepEqual(at(0,0),[x0,z0]);
  const sources=site.streetLights.filter(p=>Math.hypot(p.x-x0,p.z-z0)<30);
  assert.equal(sources.length,10);
  for(const {x,z} of items.filter(p=>p.kind==='lamp')){
   assert.equal(sources.filter(p=>Math.hypot(p.x-x0-x,p.z-z0-z)<.001).length,1);
  }
  const lenses=[],strips=[],position=new T.Vector3(),matrix=new T.Matrix4(),colour=new T.Color();
  root.traverse(o=>{
   if(!o.instanceColor)return;
   for(let i=0;i<o.count;i++){
    o.getColorAt(i,colour);
    const tint=colour.getHex();
    if(tint!==0xf5dfa7&&tint!==0xeed1a0)continue;
    o.getMatrixAt(i,matrix);position.setFromMatrixPosition(matrix.premultiply(o.matrixWorld));
    if(Math.hypot(position.x-x0,position.z-z0)<30)(tint===0xf5dfa7?lenses:strips).push(o.material);
   }
  });
  assert.equal(lenses.length,10);assert.equal(strips.length,4);
  site.setNight(true);
  assert.ok(lenses.every(m=>m.userData.streetLamp&&m.emissiveIntensity>0));
  assert.ok(strips.every(m=>!m.userData.streetLamp&&m.emissiveIntensity>0));
  site.setNight(false);
  assert.ok([...lenses,...strips].every(m=>m.emissiveIntensity===0));
  assert.equal(centreline.length,48);
  assert.deepEqual(centreline,block.lanes.find(q=>q.frame==='garden'&&q.points.length===49).points.slice(0,-1));
  for(const {x,z} of root.userData.neighbourhoodDetails.parking)assert.ok(Math.hypot(x-x0,z-z0)>32.1);
  for(const [kind,n] of Object.entries({tree:19,hedge:118,seat:11,lamp:10,bins:4,chess:2,arbor:2})){
   assert.equal(items.filter(q=>q.kind===kind).length,n,kind);
  }
  const buildings=[...block.buildings,...zyc.buildings];
  for(const ring of [...paths,...items.map(f=>f.ring)]){
   assert.ok(roads.clear(ring));
   assert.ok(!buildings.some(b=>overlaps(b.ring,ring)));
  }
  for(const [i,f] of items.entries()){
   assert.ok(!overlaps(f.ring,communityCourts[1].ring));
   for(const g of items.slice(i+1)){
    if(f.kind==='hedge'&&g.kind==='hedge')continue;
    if(f.kind==='arbor'&&g.kind==='seat')continue;
    assert.ok(!overlaps(f.ring,g.ring),f.kind+' with '+g.kind);
   }
  }
  const p=createPavementSampler(scene,()=>0);
  p.prepare(x0,z0,42);
  for(const {name,eye:[x,y,z]} of gardenWalkStops)if(y<3)assert.ok(!p.blocked(x,z,.31),name);
  function walk(u,v,x,z){
   let h=.322;
   const n=Math.ceil(Math.hypot(u-x,v-z)*10);
   for(let j=0;j<=n;j++){
    const a=u+(x-u)*j/n,b=v+(z-v)*j/n,q=at(a,b),y=p(...q,h);
    assert.ok(!p.blocked(...q,h),'blocked '+[a,b]);
    assert.ok(Math.abs(y-h)<.163&&y>.26,'step '+[a,b,h,y]);
    h=y;
   }
  }
  for(const d of [-.32,0,.32]){
   walk(-31,d,31,d);
   walk(d,-31,d,31);
   walk(-25,-12.01+d,-15.71,-12.01+d);
   walk(0,13.27+d,10.15,13.27+d);
   walk(0,-13.27+d,8.6,-13.27+d);
   walk(0,14.36+d,-10,14.36+d);
   walk(-31,6+d,-18.1,3.5+d);
   walk(12.52+d,-1,12.52+d,-15.76);
   walk(-13.72+d,0,-13.72+d,16.13);
   walk(12.52+d,0,12.52+d,11.47);
   walk(-12.9+d,0,-12.9+d,-10.22);
   const polar=i=>{
    const [x,z]=centreline[i%48];
    return [(x-x0)*(1+d/29.5),(z-z0)*(1+d/29.5)];
   };
   for(let j=0;j<48;j++)walk(...polar(j),...polar(j+1));
  }
  other.dispose();
  site.dispose();
 }finally{
  if(prior===undefined)delete globalThis.document;
  else globalThis.document=prior;
 }
});
