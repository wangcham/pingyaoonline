import assert from 'node:assert/strict';
import * as T from 'three';
import {xiguanBuildings,xiguanHostBuildings,xiguanNamedShops,xiguanWestFrontages,xiguanRoadClearance,xiguanOmitted} from '../dist/xiguan-corridor-layout.js';
import {xiguanStops,xiguanSchoolGround} from '../dist/xiguan-corridor-data.js';
import {clearancePolygonsOverlap,clearanceRect} from '../dist/road-clearance.js';
import {pointInRing} from '../dist/geography.js';
import {addXiguanCorridor} from '../dist/xiguan-corridor.js';
assert.ok(xiguanBuildings.length>=150);
assert.ok(xiguanBuildings.filter(p=>p.zone==='绿色都城').length>=20);
assert.equal(xiguanBuildings.filter(p=>p.zone==='西关小学').length,3);
assert.equal(xiguanNamedShops.length,8);
assert.ok(xiguanWestFrontages.length>150);
for(const p of xiguanBuildings){
 assert.ok(xiguanRoadClearance.clear(clearanceRect(p.x,p.z,p.w,p.d,p.angle,1.1)),p.id+' road clearance');
 assert.ok(!xiguanHostBuildings.some(q=>q.id!==p.id&&clearancePolygonsOverlap(p.ring,q.ring)),p.id+' existing roof overlap');
 assert.ok(!pointInRing(...xiguanSchoolGround.track.center,p.ring),p.id+' playground');
}
for(const p of xiguanNamedShops){assert.ok(p.distance<15,p.name+' anchor distance');assert.ok(xiguanHostBuildings.some(q=>q.id===p.buildingId),p.name+' attached facade');}
for(const name of ['绿色都城','西关小学','紫悦城','田森','永安街'])assert.ok(xiguanStops.some(p=>p.name.includes(name)));
const noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});globalThis.document={createElement:()=>({getContext:()=>ctx})};
const scene=new T.Scene(),site=addXiguanCorridor(scene);scene.updateMatrixWorld(true);
assert.equal(site.root.userData.heightRecords.length,xiguanBuildings.length);
let draws=0,triangles=0;site.root.traverse(o=>{if(!o.isMesh)return;draws++;assert.ok(Array.from(o.geometry.attributes.position.array).every(Number.isFinite));if(o.isInstancedMesh)assert.ok(Array.from(o.instanceMatrix.array).every(Number.isFinite));triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);});
const [gx,gz]=xiguanSchoolGround.gate,base=site.root.userData.heightRecords.find(p=>p.zone==='西关小学').base;
for(const lateral of [-2,0,2]){const angle=1.23,x=gx+Math.cos(angle)*lateral,z=gz-Math.sin(angle)*lateral;const ray=new T.Raycaster(new T.Vector3(x+Math.sin(angle)*5,base+1.5,z+Math.cos(angle)*5),new T.Vector3(-Math.sin(angle),0,-Math.cos(angle)),0,10);assert.equal(ray.intersectObject(site.root,true).length,0,'school gate clear');}
site.setNight(true);assert.ok(site.root.children.some(o=>o.material?.emissiveIntensity>0));site.setNight(false);site.dispose();assert.equal(scene.children.length,0);
console.log(`Xiguan corridor passed: ${xiguanBuildings.length} buildings, ${xiguanWestFrontages.length} western facade bays, ${xiguanNamedShops.length} mapped shops; ${draws} draws / ${triangles} triangles. ${xiguanOmitted.length} conflicting candidates omitted.`);
