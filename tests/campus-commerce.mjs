import assert from 'node:assert/strict';
import * as T from 'three';
import {campusCommerceShops,campusCommerceInfill} from '../dist/campus-commerce-data.js';
import {addCampusCommerce,campusCommerceStops,campusCommerceFaceReserved} from '../dist/campus-commerce.js';
import {clearancePolygonsOverlap,createRoadClearance} from '../dist/road-clearance.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {schoolSites} from '../dist/school-sites-data.js';
import {schoolBoundary} from '../dist/pingyao-school-data.js';
import {thirdSchoolSurvey} from '../dist/west-sites-data.js';
import {mapData} from '../dist/map-data.js';
import {jinglinContext,jinglinContextLocal,jinglinContextRing} from '../dist/jinglin-context-data.js';
const noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});globalThis.document={createElement:()=>({getContext:()=>ctx})};
const roads=createRoadClearance(citySurfaceRoads),reserved=[...schoolSites.map(s=>s.boundary),schoolBoundary,thirdSchoolSurvey.boundary,mapData.campus,jinglinContextRing];
assert.equal(new Set(campusCommerceShops.map(p=>p.id)).size,campusCommerceShops.length);
assert.equal(new Set(campusCommerceShops.map(p=>p.school)).size,7);
assert.ok(campusCommerceShops.filter(p=>p.school==='pingyao').length>=25);
assert.equal(campusCommerceShops.find(p=>p.name==='三味文化生活馆(东城新村小区店)')?.role,'stationery','bookstore should display books instead of food');
assert.equal(campusCommerceShops.find(p=>p.name==='惠达通讯(下西关街店)')?.role,'phone');
const supermarket=campusCommerceShops.find(p=>p.id==='B0FFHJZ1MO');
assert.equal(supermarket?.facade.secondarySign,'鑫炳记太谷饼');
assert.equal(supermarket.facade.door,'center');
assert.ok(supermarket.facadePhotoReviewed&&supermarket.w>11&&supermarket.w<12);
assert.ok(supermarket.replacedNeutralBays.every(id=>!campusCommerceInfill.some(p=>p.id===id)));
const helao=campusCommerceShops.find(p=>p.id==='B0FFHIXR83');
const [acrossOffset,acrossDistance]=jinglinContextLocal(helao.x,helao.z);
assert.ok(acrossDistance>15&&acrossDistance<30&&Math.abs(acrossOffset)<6,'Helao noodles must be across the street from Jinglin, not shifted into the same-side row');
assert.ok(Math.cos(helao.angle-jinglinContext.yaw)<-.95,'the opposite storefront faces Jinglin');
const allCampusFacades=[...campusCommerceShops,...campusCommerceInfill];
for(const p of allCampusFacades){
 for(const r of [p.apron,...p.newBuilding?[p.ring]:[]]){assert.ok(roads.clear(r),p.name+' blocks road');assert.ok(reserved.every(b=>!clearancePolygonsOverlap(b,r)),p.name+' blocks school / Jinglin lane');}
 if(!p.contextOnly)assert.ok(p.offsetMetres<=34,p.name+' too far from POI');assert.ok(campusCommerceFaceReserved(p));
 for(const q of allCampusFacades){if(p===q)continue;assert.ok(!clearancePolygonsOverlap(p.apron,q.apron),p.name+' overlaps another entrance');if(p.newBuilding&&q.newBuilding)assert.ok(!clearancePolygonsOverlap(p.ring,q.ring),p.name+' overlaps another building');}
 if(!p.contextOnly)assert.ok(campusCommerceStops.some(s=>s.name===p.name));
}
const scene=new T.Scene(),controller=addCampusCommerce(scene);scene.updateMatrixWorld(true);
assert.equal(controller.root.userData.shops.length,campusCommerceShops.length);assert.equal(controller.root.userData.details.length,campusCommerceShops.length);
for(const d of controller.root.userData.details){assert.ok(d.goods>0);assert.ok(d.doorWidth>=1.1);}
let meshes=0,triangles=0;controller.root.traverse(o=>{if(!o.isMesh)return;meshes++;assert.ok(Array.from(o.geometry.attributes.position.array).every(Number.isFinite));if(o.isInstancedMesh)assert.ok(Array.from(o.instanceMatrix.array).every(Number.isFinite));triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);});
const sign=controller.root.getObjectByName('校园周边店铺 · 实名门头');controller.setNight(true);assert.ok(sign.material.emissiveIntensity>.5);controller.setNight(false);assert.equal(sign.material.emissiveIntensity,0);
controller.update({position:new T.Vector3(20000,1000,20000)});assert.ok(controller.root.children.every(o=>!o.isMesh||!o.visible));
const p=campusCommerceShops[0];controller.update({position:new T.Vector3(p.x,3,p.z)});assert.ok(controller.root.children.some(o=>o.isMesh&&o.visible));
controller.dispose();controller.dispose();assert.equal(scene.children.length,0);
console.log(`Campus commerce: ${campusCommerceShops.length} real names, 7 schools, ${meshes} spatial meshes, ${Math.round(triangles)} triangles; roads, gates, name uniqueness, night, LOD and cleanup passed.`);
