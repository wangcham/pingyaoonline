import './boot.mjs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {campusNeighbourhoodData as data} from '../dist/campus-neighbourhood-data.js';
import {addCampusNeighbourhood,campusNeighbourhoodStops} from '../dist/campus-neighbourhood.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from '../dist/road-clearance.js';
import {southCityAlleys} from '../dist/south-city-survey.js';
import {westLinkAlleys} from '../dist/west-link-survey.js';
import {regionalAlleys} from '../dist/regional-survey.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {campusCommerceInfill} from '../dist/campus-commerce-data.js';
import {schoolSites} from '../dist/school-sites-data.js';
import {schoolBoundary} from '../dist/pingyao-school-data.js';
import {thirdSchoolSurvey} from '../dist/west-sites-data.js';
import {mapData} from '../dist/map-data.js';
import {jinglinContextRing} from '../dist/jinglin-context-data.js';
import {makeGrid} from '../dist/geography.js';
const root=testRenderer.scene.getObjectByName('七校周边街道与住宅细节');assert(root,'full game includes the neighbourhood layer');
assert.equal(data.zones.length,7);
for(const z of data.zones){assert(data.facades.some(p=>p.school===z.id));assert(data.details.some(p=>p.school===z.id));assert(data.sidewalks.some(p=>p.school===z.id));assert(campusNeighbourhoodStops.some(p=>p.id==='school-neighbourhood-'+z.id));}
const records=collectBuildingRecords(testRenderer.scene).filter(b=>Number.isFinite(b.x)&&Number.isFinite(b.z)&&b.w&&b.d).map((b,i)=>({...b,key:b.id||`existing-${i}`,ring:b.ring||b.footprint||clearanceRect(b.x,b.z,b.w,b.d,b.angle||0)}));
const grid=makeGrid(50);for(const b of records){const xs=b.ring.map(p=>p[0]),zs=b.ring.map(p=>p[1]);grid.add(b,Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs));}
const near=ring=>{const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]),set=new Set();for(let x=Math.floor(Math.min(...xs)/50)*50;x<=Math.max(...xs);x+=50)for(let z=Math.floor(Math.min(...zs)/50)*50;z<=Math.max(...zs);z+=50)for(const b of grid.at(x+.01,z+.01))set.add(b);return [...set];};
const protectedRings=[schoolBoundary,thirdSchoolSurvey.boundary,mapData.campus,...schoolSites.map(s=>s.boundary),jinglinContextRing,...[...testRenderer.scene.getObjectByName('校园周边实名商铺').userData.shops,...campusCommerceInfill].map(p=>p.apron).filter(Boolean)];
const roadClear=createRoadClearance([...citySurfaceRoads,...[...southCityAlleys,...westLinkAlleys,...regionalAlleys].map(p=>['service',p.width,'既有内部通道',p.points])]);
// Remove 1 cm from generated boundaries to ignore serialization / shared-edge
// rounding. This still catches buildings, blocked doors and lanes at human scale.
function inset(ring){const x=ring.reduce((s,p)=>s+p[0],0)/ring.length,z=ring.reduce((s,p)=>s+p[1],0)/ring.length;return ring.map(p=>{const l=Math.hypot(p[0]-x,p[1]-z),f=Math.max(0,1-.01/l);return [x+(p[0]-x)*f,z+(p[1]-z)*f];});}
// Mapped Shuncheng roofs can supersede approximate school-neighbourhood
// fixtures. Validate every piece that the combined city actually renders.
const drawn=root.userData;
for(const p of [...drawn.details,...drawn.sidewalks,...drawn.links,...drawn.lanes,...drawn.facades]){
 const ring=inset(p.ring);assert(ring.flat().every(Number.isFinite));
 const hit=near(ring).find(b=>b.key!==p.hostId&&clearancePolygonsOverlap(ring,inset(b.ring)));
 assert(!hit,`${p.school} ${p.kind} overlaps building ${hit?.key}`);
 assert(!protectedRings.some(r=>clearancePolygonsOverlap(ring,inset(r))),`${p.school} ${p.kind} blocks campus, named shop apron or Jinglin alley`);
 if(p.kind!=='lane')assert(roadClear.clear(ring),`${p.school} ${p.kind} blocks a mapped road`);
}
for(const p of data.facades){assert(records.some(b=>b.key===p.hostId),'facade stays attached to an existing host');const er=clearanceRect(p.view[0],p.view[2],.5,.5);assert(!near(er).some(b=>clearancePolygonsOverlap(er,b.ring)),'street preview starts outside buildings');}
// A building-footprint test alone misses old free-standing yard walls. Cast
// through the new clear aprons against the original west-side block geometry.
const oldBlocks=testRenderer.scene.getObjectByName('下西关街两侧内部街坊（近似）');
assert(oldBlocks);testRenderer.scene.updateMatrixWorld(true);
for(const p of data.facades.filter(p=>p.hostId.startsWith('west-interior-'))){
 const s=Math.sin(p.angle),c=Math.cos(p.angle),ray=new T.Raycaster(new T.Vector3(p.x+s*2.08,p.base+1.0,p.z+c*2.08),new T.Vector3(-s,0,-c),0,1.40);
 assert.equal(ray.intersectObject(oldBlocks,true).length,0,`existing courtyard wall blocks ${p.hostId} entrance`);
}
let meshes=0,triangles=0;root.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);}});assert(meshes<1800);assert.equal(root.userData.heightRecords.length,0,'no invented residential masses');
const tiny=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,Array.isArray(v)?v.slice(0,1):v]));
const sampleScene=new T.Scene(),controller=addCampusNeighbourhood(sampleScene,tiny);
sampleScene.updateMatrixWorld(true);
const glowing=[];
controller.root.traverse(o=>{
 if(o.material?.userData.fixtureLens||o.material?.userData.windowBrightness>0)glowing.push(o);
});
assert(glowing.some(o=>o.material.userData.fixtureLens),'door lamp');
assert(glowing.some(o=>o.material.userData.windowBrightness>0),'room windows');
const {x,z}=tiny.facades[0];
for(const distance of [900,390,295,5,310,420,1500]){
 controller.update({position:new T.Vector3(x+distance,2,z)});
 controller.setNight(true);
 const visible=new Set();
 controller.root.traverseVisible(o=>visible.add(o));
 for(const o of glowing){
  assert(visible.has(o),'lamp or window hidden at '+distance);
  assert.equal(o.material.emissiveIntensity,o.material.userData.windowBrightness??.8);
 }
 controller.setNight(false);
 for(const o of glowing)assert.equal(o.material.emissiveIntensity,0);
}
controller.dispose();controller.dispose();assert.equal(sampleScene.children.length,0);
console.log(`Neighbourhood: ${data.facades.length} residential faces, ${data.sidewalks.length} paving runs, ${data.links.length} entrance links, ${data.lanes.length} alley segments, ${data.details.length} fixtures; ${meshes} meshes / ${Math.round(triangles)} triangles. Buildings, streets, all school gates and shop aprons clear.`);
