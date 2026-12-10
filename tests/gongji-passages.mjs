import assert from 'node:assert/strict';
import * as T from 'three';
import {segments,sample} from '../dist/geography.js';
import {gongjiGatePath,gongjiInner,gongjiOuter,gongjiPassages} from '../dist/gongji-gates.js';
import {insideGongjiCourt,gongjiMasonryBlocks,gongjiWallBase} from '../dist/gongji-layout.js';
import {oldTownFrontages} from '../dist/old-town-streets-data.js';
import {createOldTownLayout} from '../dist/old-town-layout.js';
import {clearancePolygonsOverlap,clearanceRect} from '../dist/road-clearance.js';
import {addGateApproachPaving,landscapeWalkingHeight} from '../dist/moat-terrain.js';
import {createArchitecture,createHeritageMaterials} from '../dist/landmarks/architecture.js';
import {addGongjiStonework} from '../dist/landmarks/GongjiStonework.js';

const noop=()=>{},context=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
globalThis.document={createElement:()=>({getContext:()=>context})};
const mats=createHeritageMaterials(),architecture=createArchitecture({...mats,brick:mats.wallBrick});
addGongjiStonework(architecture);
const walls=architecture.finish(),paving=addGateApproachPaving(new T.Scene());
walls.updateMatrixWorld(true);paving.updateMatrixWorld(true);
const down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0);
let floorSamples=0;
for(const segment of segments(gongjiGatePath)){
 const dx=(segment.end[0]-segment.start[0])/segment.length,dz=(segment.end[1]-segment.start[1])/segment.length;
 for(const lateral of [-2.2,0,2.2]){
  const origin=new T.Vector3(segment.start[0]-lateral*dz,1.85,segment.start[1]+lateral*dx);
  assert.equal(new T.Raycaster(origin,new T.Vector3(dx,0,dz),.01,segment.length-.01).intersectObject(walls,true).length,0,'the north-street route must pass through both actual arches');
  const steps=Math.ceil(segment.length/.55);
  for(let n=0;n<steps;n++){
   const [cx,cz]=sample(segment,(n+.5)/steps),x=cx-lateral*dz,z=cz+lateral*dx,y=landscapeWalkingHeight(x,z);
   assert.equal(gongjiMasonryBlocks(x,y+1.65,z),false,'avatar clearance on the mapped footway');
   const hit=new T.Raycaster(new T.Vector3(x,y+.09,z),down,0,.12).intersectObject(paving,true)[0];
   assert.ok(hit&&Math.abs(hit.point.y-y)<.012,`missing walking surface at ${x},${z}`);
   floorSamples++;
  }
 }
}
for(const p of gongjiPassages){
 const c=Math.cos(p.passageAngle),s=Math.sin(p.passageAngle);
 const arch=new T.Raycaster(new T.Vector3(p.x,1.8,p.z),up,0,8).intersectObject(walls,true)[0];
 assert.ok(arch&&Math.abs(arch.point.y-p.spring-p.opening)<.035,'the visible arch soffit must match its surveyed passage');
 assert.equal(gongjiMasonryBlocks(p.x,p.spring+p.opening+.15,p.z),true,'player must not enter masonry above the vault');
 for(const side of [-1,1]){
  const u=side*(p.opening+.6);
  assert.equal(gongjiMasonryBlocks(p.x+c*u,1.8,p.z-s*u),true,'jamb walls must stop characters and vehicles');
 }
}
for(const [x,z] of [[-551,-662],[-554,-670],[-548,-671]]){
 assert.equal(insideGongjiCourt(x,z),true);
 assert.equal(gongjiMasonryBlocks(x,1.8,z),false);
 assert.equal(new T.Raycaster(new T.Vector3(x,1.8,z),up,0,20).intersectObject(walls,true).length,0,'the court must remain open to the sky');
}
assert.equal(gongjiInner.deckY,10.70);
assert.ok(Math.hypot(gongjiInner.x-gongjiOuter.x,gongjiInner.z-gongjiOuter.z)>30);
const intrudes=ring=>clearancePolygonsOverlap(ring,gongjiWallBase);
assert.ok(oldTownFrontages.every(p=>!intrudes(p.ring)&&(!p.fitting||!intrudes(p.fitting.ring))),'shop shells, signs and furniture must clear the barbican');
assert.ok(createOldTownLayout().every(p=>!intrudes(clearanceRect(...p.world,p.w,p.d,p.angle))),'infill courtyards cannot replace the removed shop');
for(const [street,x,z] of [['北马道街',-523.2,-640.7],['北大街',-554.8,-633.6],['北大街',-536,-636.4]]){
 assert.ok(oldTownFrontages.some(p=>p.street===street&&Math.hypot(p.x-x,p.z-z)<.15),'keep neighbouring street frontages');
}
assert.ok(walls.children.some(m=>m.material===mats.gongjiBrick),'use the north-gate grey brick on the courtyard and its tunnels');
assert.notEqual(mats.gongjiBrick.map,mats.wallBrick.map);
assert.deepEqual(mats.gongjiBrick.map.repeat.toArray(),[.625,.625]);
console.log(`Gongji: ${floorSamples} walkable floor samples, two mapped open arches, four solid jambs and an open court.`);
