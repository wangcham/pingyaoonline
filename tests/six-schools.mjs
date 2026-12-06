import assert from 'node:assert/strict';
import * as T from 'three';
import {schoolSites,schoolSiteStops} from '../dist/school-sites-data.js';
import {addSchoolSite} from '../dist/school-sites.js';
import {addSecondSchool,secondSchoolSurvey} from '../dist/second-school.js';
import {addPingyaoThirdSchool} from '../dist/pingyao-third-school.js';
import {thirdSchoolSurvey,thirdSchoolGate} from '../dist/west-sites-data.js';
import {westGroundHeight} from '../dist/west-terrain.js';
const noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const reports=[];
for(const survey of [...schoolSites,secondSchoolSurvey,thirdSchoolSurvey]){
 const scene=new T.Scene(),c=survey.id==='second-school'?addSecondSchool(scene):survey.id==='pingyao-third-school'?addPingyaoThirdSchool(scene):addSchoolSite(scene,survey);
 const d=c.root.userData.campusRefinement,detail=c.root.getObjectByName('校园近景建筑细部');
 assert.ok(d?.buildings.length>0&&d.entrances.length>0,'every campus has articulated teaching buildings and visible entrances');
 if(survey.id==='experimental')assert.ok(d.features.some(p=>p.kind==='asymmetric-entrance-canopy'));
 if(survey.id==='gutao-second'){
  assert.equal(c.root.userData.heightRecords.filter(b=>!b.neighbour).length,8);
  assert.ok(c.root.userData.gutaoOuterPlots.roofs>=7,'north and southeast blocks surround the eight campus buildings');
  assert.ok(d.features.some(p=>p.kind==='clock-frontispiece'));
  assert.ok(schoolSiteStops.some(p=>p.name==='古陶二中 · 校门'));
  assert.ok(Math.hypot(...survey.origin.map((x,i)=>x-secondSchoolSurvey.origin[i]))>2000,'Gutao No.2 and Pingyao No.2 are separate sites');
 }
 scene.updateMatrixWorld(true);
 const gate=survey.gate??(survey.id==='second-school'?[0,0]:thirdSchoolGate),a=survey.facing??(survey.id==='second-school'?Math.PI:0);
 for(const dx of [-3,0,3])for(const y of [1.1,2]){
  const at=dv=>{const v=c.root.localToWorld(new T.Vector3(gate[0]+dx*Math.cos(a)+dv*Math.sin(a),0,gate[1]-dx*Math.sin(a)+dv*Math.cos(a)));v.y=westGroundHeight(v.x,v.z)+y;return v;};
  const start=at(6),end=at(-6),ray=new T.Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end));
  assert.equal(ray.intersectObject(c.root,true).length,0,`${survey.id}: gate blocked at ${dx}/${y}`);
 }
 c.setNight(true);c.update({position:new T.Vector3(...[survey.origin[0],3,survey.origin[1]])});assert.equal(detail.visible,true);
 c.update({position:new T.Vector3(survey.origin[0]+2000,900,survey.origin[1])});assert.equal(detail.visible,false);
 c.setNight(false);c.update({position:new T.Vector3(survey.origin[0],3,survey.origin[1])});assert.equal(detail.visible,true);
 let meshes=0,triangles=0;c.root.traverse(o=>{if(!o.isMesh)return;meshes++;const g=o.geometry;triangles+=(g.index?.count??g.attributes.position.count)/3*(o.count??1);assert.ok(Array.from(g.attributes.position.array).every(Number.isFinite));if(o.isInstancedMesh)assert.ok(Array.from(o.instanceMatrix.array).every(Number.isFinite));});
 reports.push({school:survey.name,buildings:d.buildings.length,entrances:d.entrances.length,meshes,triangles,gate:'clear'});
 c.dispose();c.dispose();assert.equal(scene.children.length,0);
}
console.log(JSON.stringify(reports,null,2));
