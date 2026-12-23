import assert from 'node:assert/strict';
import * as T from 'three';
import {schoolSites,schoolClearance,schoolWorld} from '../dist/school-sites-data.js';
import {addSchoolSite} from '../dist/school-sites.js';
import {campusCommerceShops,campusCommerceInfill} from '../dist/campus-commerce-data.js';
import {campusNeighbourhoodData} from '../dist/campus-neighbourhood-data.js';
import {clearancePolygonsOverlap} from '../dist/road-clearance.js';

const ctx=new Proxy({measureText:()=>({width:100})},{get:(obj,key)=>obj[key]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const survey=schoolSites.find(site=>site.id==='gutao-second');
const scene=new T.Scene(),controller=addSchoolSite(scene,survey);
const details=controller.root.userData.schoolDetails,features=details.gutaoSecond;
assert(features,'school loads its campus and street details');
const count=kind=>features.filter(item=>item.kind===kind).length;
assert.equal(count('stone-bollard'),5);
assert.ok(controller.root.getObjectByName('平遥古陶二中 · 黑石校名墙'));
assert.ok(controller.root.getObjectByName('野草丛').count>1000);
const signals=controller.root.getObjectsByProperty('name','三色交通信号');
assert.deepEqual(signals.map(m=>[m.userData.signalAxis,m.count,m.userData.active]),[[0,6,2],[1,6,0]]);
const camera=new T.PerspectiveCamera();
camera.position.set(survey.origin[0],2,survey.origin[1]);
for(const [second,phase] of [[28,[1,0]],[31,[0,0]],[34,[0,2]],[64,[2,0]]]){
 controller.update(camera,second*1000);
 assert.deepEqual(signals.map(m=>m.userData.active),phase);
}
assert.equal(count('track-seating'),2);
assert.equal(count('north-ground'),1);
assert.ok(count('field-strip')>=50&&count('adjacent-building')>=7);
assert.ok(controller.root.userData.gutaoOuterPlots.trees>500);
assert.equal(count('waiting-shelter'),2);
assert.equal(count('gate-pavilion'),1);
assert.equal(count('scooter-bay'),3);
assert(count('street-tree')>=10&&count('street-lamp')>=5);
assert.equal(controller.root.getObjectByName('沿街电动车-wheel').count,48);
const shops=[...campusCommerceShops,...campusCommerceInfill].filter(p=>p.school===survey.id);
const obstacles=[
 ...survey.buildings.map(p=>p.ring),
 ...shops.flatMap(p=>[p.ring,p.apron]),
 ...campusNeighbourhoodData.details.filter(p=>p.school===survey.id).map(p=>p.ring),
].filter(Boolean);
for(const {kind,ring} of features){
 const world=ring.map(p=>schoolWorld(survey,...p));
 assert(schoolClearance.clear(world),kind+' occupies a street');
 assert(!obstacles.some(other=>clearancePolygonsOverlap(other,world)),kind+' overlaps an existing building, shop entrance or street fixture');
 assert(!details.paths.some(path=>clearancePolygonsOverlap(path,ring)),kind+' interrupts a campus walk');
 assert(!details.sports.some(sport=>clearancePolygonsOverlap(sport.ring,ring)),kind+' occupies the playing surface');
 obstacles.push(world);
}
scene.updateMatrixWorld(true);
for(const side of [-5,-2,0,2,5]){
 const point=z=>controller.root.localToWorld(new T.Vector3(survey.gate[0]+side,1.48,survey.gate[1]+z));
 const origin=point(10),target=point(-13);
 const ray=new T.Raycaster(origin,target.clone().sub(origin).normalize(),0,origin.distanceTo(target));
 assert.equal(ray.intersectObject(controller.root,true).length,0,'gate and crossing stay clear at '+side);
}
controller.dispose();controller.dispose();
assert.equal(scene.children.length,0);
console.log('古陶二中校门、运动场、周边道路及店面避让检查通过，共 '+features.length+' 处设施。');
