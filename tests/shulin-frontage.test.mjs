import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {westNeighbourBlocks,westNeighbourRoadClearance} from '../dist/west-neighbourhood-data.js';
import {addWestNeighbourhood} from '../dist/west-neighbourhood.js';
import {shulinWorld,shulinShops,shulinBayCenter,shulinBeds} from '../dist/shulin-frontage.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';
import {westGroundHeight} from '../dist/west-terrain.js';

test('three-storey Shulin street row keeps its photographed through-opening clear at near and far detail',async()=>{
 const block=westNeighbourBlocks.find(p=>p.id==='C04-11'),scene=new T.Scene();
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:110})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 let site;
 try{site=await addWestNeighbourhood(scene,block);}finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
 try{
  scene.updateMatrixWorld(true);
  const records=site.root.userData.heightRecords,shopRow=records.find(r=>r.shulinFront);
  assert.equal(shopRow.floors,3);
  assert.equal(shopRow.height,10.55);
  assert.ok(westNeighbourRoadClearance.clear(shopRow.ring));
  const blocked=createAvatarClearance(records.map(r=>[r.ring,r.height,r.holes,r.holeHeights]),westGroundHeight);
  const walking=createPavementSampler(scene,westGroundHeight),pass=site.root.userData.shulinPassage;
  const at=(u,y,v)=>{const [x,z]=shulinWorld(u,v);return new T.Vector3(x,y,z);};
  const hits=(a,b)=>new T.Raycaster(a,b.clone().sub(a).normalize(),0,a.distanceTo(b)).intersectObject(scene,true)
   .filter(hit=>{for(let p=hit.object;p;p=p.parent)if(!p.visible)return false;return true;});
  for(const shop of shulinShops){
   const u=shulinBayCenter(shop.bay);
   assert.equal(hits(at(u,3.56,8),at(u,3.56,-.4))[0]?.object.name,'汇通路 · '+shop.name);
  }
  for(const u of [pass.passage-1.58,pass.passage,pass.passage+1.58]){
   let foot=.22;
   for(let v=25;v>=-14.5;v-=.5){
    const [x,z]=shulinWorld(u,v),height=walking(x,z,foot);
    assert.ok(Math.abs(height-foot)<.14,'level pavement at '+[u,v,foot,height]);
    foot=height;assert.ok(!blocked(x,foot+1.65,z)&&!walking.blocked(x,z,foot),'walkable '+[u,v]);
   }
   assert.equal(hits(at(u,1.8,25),at(u,1.8,-14.5)).length,0);
   assert.ok(Math.abs(hits(at(u,3,-5),at(u,7,-5))[0].point.y-pass.base-pass.soffit)<.015);
  }
  for(const du of [-3.3,3.3]){
   const [x,z]=shulinWorld(pass.passage+du,-5);assert.ok(blocked(x,1.75,z));
  }
  const [x,z]=shulinWorld(pass.passage,-5);
  assert.ok(blocked(x,6,z),'upper storeys retain collision over passage');
  for(const [a,b] of shulinBeds){
   const ring=[[a,8.65],[b,8.65],[b,15.95],[a,15.95]].map(([u,v])=>shulinWorld(u,v));
   assert.ok(westNeighbourRoadClearance.clear(ring),'planting remains outside the carriageway');
  }
  site.update({position:{x:10000,y:800,z:10000}},100000);
  assert.equal(hits(at(pass.passage,1.8,11),at(pass.passage,1.8,-14.5)).length,0);
  assert.ok(hits(at(pass.passage,3,-5),at(pass.passage,7,-5)).length>0);
 }finally{site.dispose();}
});
