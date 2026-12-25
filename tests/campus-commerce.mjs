import assert from 'node:assert/strict';
import * as T from 'three';
import {campusCommerceShops,campusCommerceInfill} from '../dist/campus-commerce-data.js';
import {southProjection} from '../dist/shuguang-south.js';
import {agencyProjection} from '../dist/shuguang-agency.js';
import {dessertProjection} from '../dist/shuguang-dessert-fronts.js';
import {surveyedYiyuanShop} from '../dist/yiyuan-stationery-row.js';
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
const allCampusFacades=[...campusCommerceShops.map(dessertProjection).map(agencyProjection).map(southProjection),...campusCommerceInfill];
for(const p of allCampusFacades){
 for(const r of [p.apron,...p.newBuilding?[p.ring]:[]]){assert.ok(roads.clear(r),p.name+' blocks road');assert.ok(reserved.every(b=>!clearancePolygonsOverlap(b,r)),p.name+' blocks school / Jinglin lane');}
 if(!p.contextOnly)assert.ok(p.offsetMetres<=34,p.name+' too far from POI');
 // Check the front actually rendered by the photo-surveyed Yiyuan row.
 // One POI has no identifiable door and must not reserve a guessed bay.
 const placed=surveyedYiyuanShop(p);
 assert.equal(campusCommerceFaceReserved(placed),p.id!=='B0MGT18PFB',p.name);
 for(const q of allCampusFacades){if(p===q)continue;assert.ok(!clearancePolygonsOverlap(p.apron,q.apron),p.name+' overlaps another entrance');if(p.newBuilding&&q.newBuilding)assert.ok(!clearancePolygonsOverlap(p.ring,q.ring),p.name+' overlaps another building');}
 if(!p.contextOnly)assert.ok(campusCommerceStops.some(s=>s.name===p.name));
}
const scene=new T.Scene(),controller=addCampusCommerce(scene);scene.updateMatrixWorld(true);
// The photographed two-bay bookstore replaces the generic merchandise on its
// frontage. Verify actual tread heights, not just the shop inventory metadata.
const wuyu=campusCommerceShops.find(p=>p.id==='B01620NBO5');
const wuyuFacade=controller.root.userData.details.find(p=>p.id===wuyu.id);
assert.equal(wuyuFacade.signStyle,'two-panels');assert.equal(wuyuFacade.front,'paired-glazed-bays');
const c=Math.cos(wuyu.angle),s=Math.sin(wuyu.angle);
const stoneMeshes=controller.root.children.filter(m=>m.name.startsWith('生活街区材质-stone:'));
for(const u of [-wuyu.w*.25,wuyu.w*.25])for(const [v,height] of [[1.12,.125],[.78,.25],[.50,.375]]){
 const x=wuyu.x+u*c+v*s,z=wuyu.z-u*s+v*c;
 const ray=new T.Raycaster(new T.Vector3(x,wuyu.base+2.0,z),new T.Vector3(0,-1,0),0,2.1);
 const tread=ray.intersectObjects(stoneMeshes,false)[0];
 assert.ok(tread&&Math.abs(tread.point.y-wuyu.base-height)<.004,'a clear stone tread must reach each bay');
}
assert.equal(controller.root.userData.shops.length,campusCommerceShops.length);
assert.deepEqual(controller.root.userData.details.map(d=>d.id).sort(),
 [...campusCommerceShops,...campusCommerceInfill.filter(p=>p.verifiedPhotoName)].map(p=>p.id).sort());
const changhelin=campusCommerceShops.find(p=>p.id==='B0MAUDS2ZX');
const changhelinFacade=controller.root.userData.details.find(p=>p.id===changhelin.id);
assert.equal(changhelinFacade.goods,0,'no merchandise is visible outside the photographed windows');
assert.equal(changhelinFacade.front,'barred-windows-central-curtain');
assert.equal(changhelinFacade.facadePhotoReviewed,true);
const changhelinSolids=[],changhelinGlass=[];
controller.root.traverse(mesh=>{
 if(mesh.isInstancedMesh&&mesh.userData.chunkId==='12:-10')changhelinSolids.push(mesh);
 if(mesh.name==='生活街区材质-glass:12:-10')changhelinGlass.push(mesh);
});
function changhelinDepth(u,y,meshes){
 const {angle,x,z,base}=changhelin,c=Math.cos(angle),s=Math.sin(angle);
 const ray=new T.Raycaster(new T.Vector3(x+u*c+s,base+y,z-u*s+c),new T.Vector3(-s,0,-c),0,1.1);
 const hit=ray.intersectObjects(meshes,false)[0];
 return hit?1-hit.distance:-Infinity;
}
const windowWidth=changhelin.w*.213;
for(const u of [-changhelin.w*.32,changhelin.w*.36]){
 const bar=u-windowWidth/2+7*windowWidth/15;
 assert.ok(changhelinDepth(bar,1.56,changhelinSolids)>.33,'the security bars must stand forward of the downstairs glazing');
 assert.ok(changhelinDepth(u,1.56,changhelinSolids)<.30,'the halfway gap between bars must remain open');
 assert.ok(changhelinDepth(u,1.56,changhelinGlass)>.27);
}
for(const cell of [0,3,5,7,10]){
 const u=(cell-5)*(changhelin.w-.14)/11;
 assert.ok(changhelinDepth(u,4.73,changhelinGlass)>.17,'continuous upstairs glazing must reach both ends of the frontage');
}
const optics=campusCommerceShops.find(p=>p.id==='B0FFFRK5XX'),stationery=campusCommerceShops.find(p=>p.id==='B0FFH6U4Y3');
const opticsFront=controller.root.userData.details.find(p=>p.id===optics.id),stationeryFront=controller.root.userData.details.find(p=>p.id===stationery.id);
assert.equal(opticsFront.goods,0);assert.equal(stationeryFront.goods,16);
assert.ok(optics.w/stationery.w>1.7&&optics.w/stationery.w<1.95);
function pairedFrontHit(p,u,y,meshes){
 const c=Math.cos(p.angle),s=Math.sin(p.angle);
 return new T.Raycaster(new T.Vector3(p.x+c*u+s,y,p.z-s*u+c),new T.Vector3(-s,0,-c),0,1.1).intersectObjects(meshes,false)[0];
}
const signs=controller.root.children.filter(m=>m.name==='校园周边店铺 · 实名门头');
const dessertShop=campusCommerceShops.find(p=>p.name==='雾咖甜品店');
for(const u of [-2,0,2]){
 const height=dessertShop.base+3.28;
 assert.equal(pairedFrontHit(dessertShop,u,height,signs),undefined);
 const wall=pairedFrontHit(dessertShop,u,height,controller.root.children.filter(o=>o.isMesh));
 assert.ok(wall&&wall.object.name.startsWith('生活街区材质-stone:'),'bare wall without a backing panel');
}
for(const [p,direction] of [[optics,-1],[stationery,1]]){
 // Sample the short span between the two registered host parcels, in world height.
 assert.ok(pairedFrontHit(p,direction*(p.w/2+.038),5.15,signs),'the fascia must reach the shared seam');
}
const opticsGlass=controller.root.children.filter(m=>m.name.startsWith('生活街区材质-glass:'));
const dessertMeshes=controller.root.children.filter(o=>o.isMesh);
const dessertGlass=pairedFrontHit(dessertShop,-1.7,dessertShop.base+1.4,dessertMeshes);
assert.ok(dessertGlass?.object.name.startsWith('生活街区材质-glass:'),'plain glazing instead of display shelves');
const dessertDoor=pairedFrontHit(dessertShop,2.2,dessertShop.base+1.81,dessertMeshes);
assert.ok(dessertDoor?.object.name.startsWith('生活街区材质-glass:'),'no door stickers');
for(const [u,y] of [[-2.75,.85],[-1,1.2],[-1.2,2.55],[-1.2,2.69]]){
 const {x,z,base,angle}=dessertShop,c=Math.cos(angle),s=Math.sin(angle);
 const ray=new T.Raycaster(new T.Vector3(x+c*u+s*1.6,base+y,z-s*u+c*1.6),new T.Vector3(-s,0,-c),0,1);
 assert.equal(ray.intersectObjects(dessertMeshes,false).length,0,'no menu board, food stand or awning');
}
const frost=pairedFrontHit(optics,optics.w*.235,optics.base+.99,opticsGlass);
const clear=pairedFrontHit(optics,optics.w*.235,optics.base+1.64,opticsGlass);
assert.ok(frost&&clear);
assert.ok(frost.object.geometry.attributes.color.getX(frost.face.a)>clear.object.geometry.attributes.color.getX(clear.face.a)+.2,'the optical display must have a pale bottom strip');
const door=pairedFrontHit(optics,-optics.w*.235,optics.base+1.63,opticsGlass);
assert.ok(door&&Math.hypot(opticsFront.doorCenter[0]-door.point.x,opticsFront.doorCenter[2]-door.point.z)<.4);
for(const d of controller.root.userData.details){
 if(d.id===dessertShop.id){
  assert.equal(d.front,'plain-glass');assert.equal(d.signStyle,'none');
  assert.equal(d.goods,0);assert.ok(d.doorWidth>=1.1);continue;
 }
 if(d.id==='B0MGT18PFB'){assert.equal(d.front,'unlocated-photo');assert.equal(d.doorWidth,null);assert.equal(d.goods,null);continue;}
 if(['B0FFFTRRKO','B0JD4LLW9U','B0JDPZTMGO'].includes(d.id)){assert.equal(d.goods,0);assert.ok(d.doorWidth>=1.1);continue;}
 if(d.id==='B0FFJ037SH'){
  assert.equal(d.front,'lantern-glazing');assert.equal(d.goods,0,'no outside merchandise beside the lanterns');
  assert.ok(d.doorWidth>1.1&&d.facadePhotoReviewed);continue;
 }
 if(d.id==='B0JAFUCU2Q'){
  assert.equal(d.goods,0);assert.ok(d.interiorPhoto&&d.doorWidth>1.5);continue;
 }
 if(d.id==='B0MDUR150X'){
  assert.ok(d.facadePhotoReviewed&&d.doorWidth>=1.1);
  assert.equal(d.front,'curtain-and-gold-seal');
  assert.equal(d.goods,0,'dairy photo shows scooters and steps, no outside counter');
  continue;
 }
 if(['B0FFFY4V0A','B0FFL71EAL'].includes(d.id))assert.equal(d.goods,0,'photographs show restaurant doors without retail merchandise');
 else if(![changhelin.id,optics.id,'B0FFK2KA3L','B0FFKMWYER','B0MRHNBVJB'].includes(d.id))assert.ok(d.goods>0);
 assert.ok(d.doorWidth>=1.1);
}
let meshes=0,triangles=0;controller.root.traverse(o=>{if(!o.isMesh)return;meshes++;assert.ok(Array.from(o.geometry.attributes.position.array).every(Number.isFinite));if(o.isInstancedMesh)assert.ok(Array.from(o.instanceMatrix.array).every(Number.isFinite));triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);});
const sign=controller.root.getObjectByName('校园周边店铺 · 实名门头');controller.setNight(true);assert.ok(sign.material.emissiveIntensity>.5);controller.setNight(false);assert.equal(sign.material.emissiveIntensity,0);
controller.update({position:new T.Vector3(20000,1000,20000)});assert.ok(controller.root.children.every(o=>!o.isMesh||!o.visible));
controller.setNight(true);
assert.ok(sign.visible,'night restores the existing sign without moving the camera');
controller.update({position:new T.Vector3(8000,20,8000)});
controller.root.traverse(m=>{
 if(m.isMesh&&m.material.emissiveIntensity>0&&m.material.emissive?.getHex())assert.ok(m.visible,m.name);
});
controller.setNight(false);assert.ok(!sign.visible);
const p=campusCommerceShops[0];controller.update({position:new T.Vector3(p.x,3,p.z)});assert.ok(controller.root.children.some(o=>o.isMesh&&o.visible));
controller.dispose();controller.dispose();assert.equal(scene.children.length,0);
// Streaming groups shops by school, so each group has its own atlas indices.
for(const school of new Set(campusCommerceShops.map(p=>p.school))){
 const group=campusCommerceShops.filter(p=>p.school===school);
 const full=addCampusCommerce(new T.Group(),group);
 const streamed=addCampusCommerce(new T.Group(),group,{signsOnly:true});
 function labels(root){
  const maps=new Map();
  return root.children.filter(o=>o.name===sign.name).map(({geometry,material})=>{
   const {map,emissiveMap,emissive,roughness}=material;
   assert.equal(map,emissiveMap);
   if(!maps.has(map))maps.set(map,maps.size);
   const {position,normal,uv}=geometry.attributes;
   return [maps.get(map),map.image.width,map.image.height,emissive.getHex(),roughness,position.array,normal.array,uv.array];
  });
 }
 assert.deepEqual(labels(streamed.root),labels(full.root),school);
 full.dispose();
}
console.log(`Campus commerce: ${campusCommerceShops.length} real names, 7 schools, ${meshes} spatial meshes, ${Math.round(triangles)} triangles; roads, gates, name uniqueness, night, LOD and cleanup passed.`);
