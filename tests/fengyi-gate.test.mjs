import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createArchitecture,createHeritageMaterials} from '../dist/landmarks/architecture.js';
import {addFengyiGate} from '../dist/landmarks/FengyiGate.js';
import {fengyiCityMouth,fengyiCourtMouth,fengyiInner as p,fengyiGatePoint as at,fengyiMasonryBlocks,fengyiRecess as n,fengyiEntryReserve,insideFengyiApron} from '../dist/fengyi-layout.js';
import {gatePortals,gateApproaches} from '../dist/gate-approaches.js';
import {cityRegionAt} from '../dist/city-plan-data.js';
import {oldTownFrontages} from '../dist/old-town-streets-data.js';
import {clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {addGateApproachPaving,landscapeWalkingHeight} from '../dist/moat-terrain.js';

test('Lower West Gate has a surveyed tunnel, city-side barred niche and two distinct roof eaves',()=>{
 const previous=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 let group,m,paving;
 try{m=createHeritageMaterials();const a=createArchitecture(m);addFengyiGate(a);group=a.finish();paving=addGateApproachPaving(new T.Scene());}
 finally{if(previous)globalThis.document=previous;else delete globalThis.document;}
 group.updateMatrixWorld(true);
 const cast=(from,to)=>{
  const x=new T.Vector3(...at(...from)),y=new T.Vector3(...at(...to));
  return new T.Raycaster(x,y.clone().sub(x).normalize(),.001,x.distanceTo(y)).intersectObject(group,true);
 };
 assert.equal(cityRegionAt(p.x,p.z),'B01');
 assert.equal(gatePortals.find(g=>g.name===p.name).x,p.x);
 for(const [v,xz] of [[p.depth,fengyiCityMouth],[-p.depth,fengyiCourtMouth]]){
  const [x,,z]=at(0,0,v);assert.ok(Math.hypot(x-xz[0],z-xz[1])<.001);
 }
 assert.deepEqual(gateApproaches.find(g=>g.name===p.name).points.slice(1,3),[fengyiCityMouth,fengyiCourtMouth]);
 assert.equal(oldTownFrontages.some(b=>clearancePolygonsOverlap(b.ring,fengyiEntryReserve)),false);
 for(let u=-12.63;u<13;u+=.55)for(let v=p.depth+.07;v<13.14;v+=.24){
  const [x,,z]=at(u,0,v);if(!insideFengyiApron(x,z))continue;
  const y=landscapeWalkingHeight(x,z),ray=new T.Raycaster(new T.Vector3(x,y+.12,z),new T.Vector3(0,-1,0),0,.24);
  const hits=ray.intersectObject(paving,true);
  assert.equal(hits.length,1,'single stone apron surface at '+u.toFixed(2)+','+v.toFixed(2));
  assert.ok(Math.abs(hits[0].point.y-y)<.004);
 }
 for(const u of [-2.12,0,2.12])for(const y of [1.1,1.85,3.1]){
  assert.equal(cast([u,y,p.depth+.16],[u,y,-p.depth-.16]).length,0);
  for(let v=-p.depth;v<p.depth;v+=.2)assert.equal(fengyiMasonryBlocks(...at(u,y,v)),false);
 }
 for(const u of [-2.48,2.48]){
  assert.equal(cast([u,1.85,p.depth+.3],[u,1.85,p.depth-.05])[0].object.material,m.fengyiWall);
  assert.equal(fengyiMasonryBlocks(...at(u,1.85,0)),true);
 }
 const crown=cast([0,4.6,.11],[0,6.4,.11])[0];
 assert.ok(Math.abs(crown.point.y-p.spring-p.opening)<.017);
 assert.equal(fengyiMasonryBlocks(...at(0,p.spring+p.opening+.05,0)),true);
 for(const u of [n.u, -n.u]){
  const hit=cast([u,3.54,p.depth+.60],[u,3.54,p.depth-.66])[0];
  const expected=u>0?n.depth+.6:.6-.019;
  assert.ok(Math.abs(hit.distance-expected)<.035,'recess only on right of city-side mouth');
 }
 const grille=cast([n.u,2.63,p.depth+.60],[n.u,2.63,p.depth-.40])[0];
 assert.equal(grille?.object.material,m.wood);
 assert.equal(m.fengyiWall.emissive.getHex(),0);assert.equal(m.fengyiWall.map.image.width,2048);
 const roofs=cast([0,25,5.71],[0,13,5.71]).filter(hit=>hit.object.material===m.tile).map(hit=>hit.point.y);
 assert.ok(roofs.some(y=>y>19.66&&y<20.05),'upper eave across face');
 assert.ok(roofs.some(y=>y>15.28&&y<15.70),'lower eave across face');
 assert.equal(roofs.some(y=>y>16&&y<19.3),false,'open air between the two roofs');
 assert.equal(cast([5.92,18.45,6.9],[5.92,18.45,-6.9]).length,0,'open upper end bay');
 assert.ok(cast([0,18.40,4.0],[0,18.40,2.8]).length>0,'central lattice screens set behind gallery');
 assert.ok(p.depth*2>18.4&&p.opening*2<4.7);
});
