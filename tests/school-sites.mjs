import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import * as T from 'three';
import {schoolSites,schoolSiteIntersects,schoolClearance,schoolDetailBlocks,schoolSiteStops} from '../dist/school-sites-data.js';
import {addSchoolSite} from '../dist/school-sites.js';
import {createWestLinkLayout} from '../dist/west-link-survey.js';
import {createSouthCityLayout} from '../dist/south-city-survey.js';
import {createRegionalLayout} from '../dist/regional-survey.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {pointInRing} from '../dist/geography.js';
import {geographicToLocal} from '../dist/landmarks/coordinates.js';
import {clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';
const noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
const reports=[],records=[];
for(const survey of schoolSites){
 assert.ok(survey.origin.every((v,i)=>Math.abs(v-geographicToLocal(survey.center,'GCJ-02')[i])<1e-6),'viewport center uses one GCJ conversion');
 for(const b of survey.buildings)assert.ok(b.ring.every(p=>survey.protectedRings.some(r=>pointInRing(...p,r))),'every authored roof is protected from old infill');
 const scene=new T.Scene(),c=addSchoolSite(scene,survey),d=c.root.userData.schoolDetails,buildings=survey.buildings.map(b=>clearanceRect(b.u,b.v,b.w,b.d));
 for(let i=0;i<buildings.length;i++)for(let j=i+1;j<buildings.length;j++)assert.ok(!clearancePolygonsOverlap(buildings[i],buildings[j]),`${survey.id}: overlapping ${survey.buildings[i].name}/${survey.buildings[j].name}`);
 for(const p of [...d.paths,...d.sports.map(s=>s.ring)])assert.ok(!buildings.some(b=>clearancePolygonsOverlap(b,p)),`${survey.id}: path/sport through building`);
 for(const path of d.paths)assert.ok(!d.sports.some(p=>clearancePolygonsOverlap(path,p.ring)), 'circulation avoids sports fields');
 for(const p of d.furniture)assert.ok(!buildings.some(b=>clearancePolygonsOverlap(b,p.ring)),`${survey.id}: furniture through building`);
 if(survey.track)assert.ok(d.sports.some(p=>p.kind==='track'),`${survey.id}: track must render`);
 if(survey.id==='hecheng'){assert.equal(d.sports.filter(p=>p.kind==='open-ground').length,2,'both traced open grounds remain unbuilt');assert.ok(!d.sports.some(p=>p.kind==='track'),'do not invent an unverified running track');assert.equal(survey.rejected.length,0);assert.equal(survey.buildings.length,7);assert.equal(new Set(d.connections.map(p=>p.buildingId).filter(Boolean)).size,6,'all six main wings have a connected doorway');}
 assert.ok(d.paths.length&&d.trees.length&&d.green.length&&d.sports.length&&d.gates.length);
 assert.ok(d.enclosures.length>100&&(!survey.contextBoundaries.length||d.enclosures.some(p=>p.parcel>0)),'campus and surrounding compounds have fences');
 assert.ok(d.connections.length>=(survey.id==='gutao-second'?2:survey.id==='hecheng'?6:11)&&d.gardenBeds.length>=(['gutao-second','hecheng'].includes(survey.id)?5:6),'building entrances connect into landscaped grounds');
 assert.ok(d.amenities.some(p=>p.kind==='cycle-shelter')&&d.parking.length,'neighbourhood transport facilities render');
 for(const fence of [...d.enclosures,...d.sportsFences]){
  assert.ok(d.compoundGates.every(g=>!clearancePolygonsOverlap(fence.ring,g.ring)),'fence must leave every compound entrance open');
  assert.ok(d.connections.every(c=>c.rings.every(r=>!clearancePolygonsOverlap(fence.ring,r))),'fence must not sever an entrance path');
 }
 const fencedParcels=new Set(d.enclosures.map(p=>p.parcel));
 for(const parcel of fencedParcels)assert.ok(d.compoundGates.some(g=>g.parcel===parcel),'every fenced parcel needs an opening');
 const gate=d.gates[0],pass=clearanceRect(...gate.position,gate.clearWidth,6,gate.facing);assert.ok(!buildings.some(b=>clearancePolygonsOverlap(b,pass)),'gate passage remains open');
 if(['vocational','experimental'].includes(survey.id)){
  assert.equal(schoolSiteStops.filter(p=>p.name.startsWith(survey.name)).length,4,'priority campuses expose gate, panorama and two close views');
  const refinement=c.root.userData.campusRefinement;
  if(survey.id==='vocational'){
   assert.ok(schoolSiteStops.some(p=>p.keywords.includes('平遥现代工程职业技术学院')),'user name remains searchable');
   const hall=survey.buildings.find(b=>b.name==='中央圆弧楼');assert.equal(hall.footprintShape,'ellipse');assert.equal(hall.levels,3);
   assert.ok(c.root.getObjectByName('圆弧楼体')&&c.root.getObjectByName('圆弧楼蓝色屋面'),'round hall uses curved geometry and an inset roof');
   assert.equal(refinement.features.filter(p=>p.kind==='projecting-pale-galleries').length,5,'galleries are limited to the evidenced courtyard wings');
   assert.ok(d.furniture.some(p=>p.kind==='scholar-stone-plaza')&&d.furniture.some(p=>p.kind==='courtyard-ring-garden'),'priority garden features are placed, not rejected by clearance');
   assert.ok(refinement.features.some(p=>p.kind==='dark-vertical-gate-tower'));
  }else assert.ok(c.root.getObjectByName('实验中学连续弧形雨棚'));
  // Ray-test the actual gate at walking height, catching posts/fences that metadata misses.
  c.root.updateMatrixWorld(true);const gateGroup=c.root.getObjectByName('校园近景建筑细部'),a=survey.facing,worldGate=c.root.localToWorld(new T.Vector3(gate.position[0],0,gate.position[1])),base=westGroundHeight(worldGate.x,worldGate.z);
  for(const x of [-5,-2,0,2,5]){
   const local=new T.Vector3(gate.position[0]+x*Math.cos(a)+2*Math.sin(a),base+1.5,gate.position[1]-x*Math.sin(a)+2*Math.cos(a));
   const origin=c.root.localToWorld(local),direction=new T.Vector3(-Math.sin(a+survey.angle),0,-Math.cos(a+survey.angle));
   assert.equal(new T.Raycaster(origin,direction,0,4).intersectObject(gateGroup,true).length,0,'gate geometry leaves walking passage clear');
  }
 }
 assert.ok(c.root.userData.schoolAppearance.openings>20,'articulated window frames are present');
 const textured=[];c.root.traverse(o=>{if(o.isMesh&&o.name.startsWith('校园立面'))textured.push(o);});assert.ok(textured.length>=3&&textured.every(o=>o.material.map&&o.material.bumpMap),'facades have repeatable material and relief');
 scene.updateMatrixWorld(true);let meshes=0,triangles=0;
 c.root.traverse(o=>{if(!o.isMesh)return;meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);for(const p of o.geometry.attributes.position.array)assert.ok(Number.isFinite(p));
 if(!o.isInstancedMesh||o.geometry.type!=='BoxGeometry')return;
 const mat=new T.Matrix4();for(let i=0;i<o.count;i++){o.getMatrixAt(i,mat);const scale=new T.Vector3().setFromMatrixScale(mat);if(scale.y<.4)continue;mat.premultiply(o.matrixWorld);const r=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,z])=>{const v=new T.Vector3(x,0,z).applyMatrix4(mat);return [v.x,v.z];});assert.ok(schoolClearance.clear(r),`${survey.id}: solid intrudes public road`);}});
 c.setNight(true);c.update({position:{x:survey.origin[0],z:survey.origin[1]}});assert.ok(!c.root.children.some(o=>o.isPointLight));
 const gardenLights=c.root.children.filter(o=>o.name.startsWith('生活街区材质-lamp'));assert.ok(gardenLights.length&&gardenLights.every(o=>o.material.emissiveIntensity>0),'garden lights follow night state without individual point lights');c.setNight(false);assert.ok(gardenLights.every(o=>o.material.emissiveIntensity===0));
 records.push(...c.root.userData.heightRecords);reports.push({id:survey.id,buildings:survey.buildings.length,meshes,triangles,details:Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v.length]))});c.dispose();c.dispose();assert.equal(scene.children.length,0);
}
for(const layout of [createSouthCityLayout(),createRegionalLayout(),createWestLinkLayout()])assert.ok(layout.roofs.every(p=>!schoolSiteIntersects(p.ring)),'old coarse buildings excluded');
if(process.argv.includes('--export'))writeFileSync(new URL('../data/school-sites.json',import.meta.url),JSON.stringify({checked:'2026-12-01',verification:'CPU geometry/data; visual review and limitations in six-schools-review.json',reports,blocks:schoolDetailBlocks,surveys:schoolSites,records},null,2));
console.log(JSON.stringify(reports,null,2));
