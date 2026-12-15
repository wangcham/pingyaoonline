import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {addTiansen} from '../dist/tiansen.js';
import {addPingyaoThirdSchool} from '../dist/pingyao-third-school.js';
import {thirdSchoolSurvey,thirdSchoolGate,siteToWorld,westSiteStops,tiansenSurvey,tiansenBuildings} from '../dist/west-sites-data.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {createLandmarkManager} from '../dist/landmarks/LandmarkManager.js';
import {clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {schoolClearance} from '../dist/school-sites-data.js';
import {tiansenShopDoor,tiansenFlowerSteps,xinhuaBookstoreSurvey} from '../dist/tiansen-life-data.js';
const noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
const scene=new T.Scene(),sites=[addTiansen(scene),addPingyaoThirdSchool(scene)],manager=createLandmarkManager(scene);
for(const s of sites)manager.registerExternal(s.record,s.root,s.dispose);
scene.updateMatrixWorld(true);
const parking=sites[0].root.userData.streetParking;
assert.ok(parking.placements.some(p=>p.side==='mall')&&parking.placements.some(p=>p.side==='opposite'));
const mallFootprints=sites[0].root.userData.heightRecords.map(b=>clearanceRect(b.u,b.v,b.w,b.d));
for(const [i,p]of parking.placements.entries()){
 if(p.side==='opposite'){
  const [,z]=siteToWorld(tiansenSurvey,p.u,p.v);
  assert.ok(!(z>742.1&&z<755.9)&&!(z>797.4&&z<807.6),'keep the opposite service lanes open');
 }
 assert.ok(schoolClearance.clear(p.ring.map(q=>siteToWorld(tiansenSurvey,...q))),'scooter occupies carriageway');
 assert.ok(![parking.entrancePass,parking.stairsPass,...parking.shopPasses,...mallFootprints,...parking.placements.slice(i+1).map(q=>q.ring)].some(r=>clearancePolygonsOverlap(r,p.ring)),'scooter crosses entrance, building or another scooter');
}
// The user-confirmed B1 supermarket shares Tiansen's entrance; its carts stay
// outside the approach and the canopy fascia does not hide its lettering.
const market=sites[0].root.userData.supermarket,marketSign=sites[0].root.getObjectByName('快乐购超市-B1门头');assert.equal(market.floor,'B1');assert.ok(marketSign);
const signStart=sites[0].root.localToWorld(marketSign.position.clone().add(new T.Vector3(4,0,0))),signEnd=marketSign.getWorldPosition(new T.Vector3());
assert.equal(new T.Raycaster(signStart,signEnd.clone().sub(signStart).normalize(),0,4.1).intersectObject(sites[0].root,true)[0]?.object,marketSign);
const [entryU,entryV]=market.entrance;
for(const dv of [-.7,.7]){
 const start=sites[0].root.localToWorld(new T.Vector3(entryU+8,marketSign.position.y-2.6,entryV+dv)),end=sites[0].root.localToWorld(new T.Vector3(entryU+1.2,marketSign.position.y-2.6,entryV+dv));
 assert.equal(new T.Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end)).intersectObject(sites[0].root,true).length,0,'B1 shared entrance approach blocked');
}
const records=collectBuildingRecords(scene);assert.equal(records.length,22);assert.equal(records.filter(r=>r.id==='xinhua-pingyao').length,1,'one separate bookstore across Shangxiguan');
const book=scene.getObjectByName(xinhuaBookstoreSurvey.name),bookLife=book.userData.streetLife,life=sites[0].root.userData.streetLife;
assert.ok(book.position.z>tiansenSurvey.origin[1]+100&&book.position.x<-1460,'bookstore belongs south of the mall, west of the roundabout');
assert.ok(schoolClearance.clear(xinhuaBookstoreSurvey.boundary),'bookstore roof footprint must not invade the mapped road');
assert.equal(life.people.length+bookLife.people.length,0,'street scenes contain no people');
const archived=JSON.parse(readFileSync(new URL('../data/tiansen-life-pois.json',import.meta.url))).results.street;
assert.equal(life.fronts.length,6);
assert.equal(parking.shopPasses.length,life.fronts.length);
const mallRay=(u,v,y,depth)=>{
 const eye=sites[0].root.localToWorld(new T.Vector3(u,y,v));
 const end=sites[0].root.localToWorld(new T.Vector3(u-depth,y,v));
 return new T.Raycaster(eye,end.clone().sub(eye).normalize(),0,depth).intersectObject(sites[0].root,true);
};
for(const [i,shop] of life.fronts.entries()){
 const poi=archived.find(p=>p.id===shop.poi);
 assert.deepEqual(shop.coordinate,poi.location.split(',').map(Number));
 assert.ok(shop.facadePhotoReviewed&&poi.photos.length);
 for(const other of life.fronts.slice(i+1))assert.ok(Math.abs(shop.v-other.v)>(shop.width+other.width)/2);
 const label=sites[0].root.getObjectByName('田森店招-'+shop.id);
 assert.ok(mallRay(label.position.x+3,label.position.z,label.position.y,3.15)[0]?.object===label,shop.id+' sign visibility');
 const threshold=entryU+(shop.projection??0)+.78;
 for(const offset of [-.35,.35]){
  const doorV=tiansenShopDoor(shop)+offset;
  assert.equal(mallRay(entryU+10.7,doorV,1.61,entryU+10.7-threshold).length,0,shop.id+' door approach');
 }
 if(shop.interiorDepth){
  for(const offset of [-.43,.43]){
   const hits=mallRay(entryU+1.52,tiansenShopDoor(shop)+offset,1.77,11);
   assert.ok(hits.length&&hits[0].distance>shop.interiorDepth,shop.id+' aisle is open through glass and ends at a fitted back wall');
  }
 }
}
// Verify the southeast corner from both streets, including the signs mounted
// on the return wall. Raycast against all building layers, not just the atlas.
const mallRoot=sites[0].root,corner=mallRoot.userData.corner;
const cornerSigns=mallRoot.getObjectByName('田森 · 转角招牌与灯箱');
const lattice=mallRoot.getObjectByName('田森 · 转角双面红格栅');
assert.equal(lattice.geometry.index.count,12);
assert.ok(lattice.material.alphaTest>0);
let latticeReleases=0;
lattice.material.map.addEventListener('dispose',()=>latticeReleases++);
const cornerRay=(point,normal,range)=>{
 const eye=mallRoot.localToWorld(point.clone().addScaledVector(normal,range));
 const dir=normal.clone().negate().transformDirection(mallRoot.matrixWorld);
 return new T.Raycaster(eye,dir,0,range+.018).intersectObject(mallRoot,true);
};
const {position,normal}=cornerSigns.geometry.attributes;
assert.equal(position.count,32);
for(let i=0;i<position.count;i+=4){
 const center=new T.Vector3();
 for(let j=0;j<4;j++)center.add(new T.Vector3().fromBufferAttribute(position,i+j));
 const hits=cornerRay(center.multiplyScalar(.25),new T.Vector3().fromBufferAttribute(normal,i),4);
 assert.ok(hits[0]?.object===cornerSigns,'corner sign occluded '+i/4);
}
for(const du of [-.52,.52]){
 const point=new T.Vector3(corner.door[0]+du,corner.y+1.64,corner.door[1]+.3);
 assert.equal(cornerRay(point,new T.Vector3(0,0,1),4.3).length,0,'south door approach');
}
sites[0].setNight(true);assert.ok(cornerSigns.material.emissiveIntensity>0);
sites[0].setNight(false);assert.equal(cornerSigns.material.emissiveIntensity,0);
const flowers=life.fronts.find(shop=>shop.id==='flowers');
assert.ok(sites[0].root.getObjectByName('花时间 · 切花与包装纸')?.geometry.attributes.position.count>0);
for(const offset of [.36,.85,1.32]){
 assert.equal(mallRay(entryU+10.7,flowers.v+flowers.width/2+offset,1.61,10).length,0,'florist side aisle must remain clear');
}
assert.ok(life.furniture.some(f=>f.kind==='flower-table'));
assert.equal(life.furniture.filter(f=>f.kind==='flowers').length,2);
assert.ok(tiansenFlowerSteps.v-tiansenFlowerSteps.width/2>flowers.v+flowers.width/2);
for(const item of life.furniture){
 assert.ok(!life.doors.some(door=>clearancePolygonsOverlap(item.ring,door)));
 assert.ok(!clearancePolygonsOverlap(item.ring,parking.stairsPass));
 assert.ok(schoolClearance.clear(item.ring.map(q=>siteToWorld(tiansenSurvey,...q))));
}
assert.equal(scene.getObjectByName('田森街区人物'),undefined,'remove the person meshes, not just their visibility');
const e=bookLife.entry,bookAngle=bookLife.entryAngle;
for(const dx of [-.6,.6]){
 const start=book.localToWorld(new T.Vector3(e[0]+Math.sin(bookAngle)*4+Math.cos(bookAngle)*dx,1.5,e[1]+Math.cos(bookAngle)*4-Math.sin(bookAngle)*dx));
 const end=book.localToWorld(new T.Vector3(e[0]+Math.sin(bookAngle)*.65+Math.cos(bookAngle)*dx,1.5,e[1]+Math.cos(bookAngle)*.65-Math.sin(bookAngle)*dx));
 assert.equal(new T.Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end)).intersectObject(book,true).length,0,'bookshop entrance approach blocked');
}
for(const r of records){for(const key of ['height','levels','buildingType','heightSource','confidence','estimated','footprintSource','coordinate'])assert.ok(key in r);assert.ok(r.height>2&&r.height<50&&r.estimated);}
let draws=0,triangles=0;scene.traverse(o=>{if(!o.isMesh)return;draws++;const g=o.geometry;assert.ok(Array.from(g.attributes.position.array).every(Number.isFinite));if(o.isInstancedMesh)assert.ok(Array.from(o.instanceMatrix.array).every(Number.isFinite));triangles+=(g.index?.count??g.attributes.position.count)/3*(o.count??1);});
// Includes the three-storey bookstore; all pedestrian meshes have been removed.
assert.ok(draws<140&&triangles<550000,`${draws} draw calls, ${triangles} triangles`);
// Actual ray tests include posts, canopies, windows, trees and the entire open gate.
const [gu,gv]=thirdSchoolGate;
for(const du of [-3,0,3])for(const y of [1,2,4]){
  const a=siteToWorld(thirdSchoolSurvey,gu+du,gv+18),b=siteToWorld(thirdSchoolSurvey,gu+du,gv-11);
  const start=new T.Vector3(a[0],y,a[1]),end=new T.Vector3(b[0],y,b[1]);
  const ray=new T.Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end));
  assert.equal(ray.intersectObject(sites[1].root,true)[0],undefined,`school entry blocked at ${du}, ${y}`);
}
const camera=new T.PerspectiveCamera();
const views=[{site:sites[0],eye:westSiteStops[0].eye,target:westSiteStops[0].target},
  {site:sites[1],eye:westSiteStops[2].eye,target:[...siteToWorld(thirdSchoolSurvey,gu,gv)]}];
for(const {site,eye,target} of views){
  camera.position.fromArray(eye);camera.lookAt(target[0],site===sites[1]?6.8:target[1],site===sites[1]?target[1]:target[2]);camera.updateMatrixWorld(true);
  assert.equal(manager.pick(camera,new T.Vector2())?.id,site.record.id,'street view identifies the correct site');
  site.setNight(true);site.update(camera);assert.ok(site.root.children.some(o=>o.isPointLight&&o.visible));
  camera.position.set(0,200,0);site.update(camera);assert.ok(site.root.children.filter(o=>o.isPointLight).every(o=>!o.visible&&!o.castShadow));site.setNight(false);
}
// The east normal remains east-facing after the site rotation.
const main=tiansenBuildings[0],a=siteToWorld(tiansenSurvey,main.u,main.v),b=siteToWorld(tiansenSurvey,main.u+10,main.v);assert.ok(b[0]>a[0]+9.8);
for(const s of sites){manager.unload(s.record.id);assert.equal(s.root.parent,null);s.dispose();}
assert.equal(latticeReleases,1,'release the repeating lattice map with the mall');
assert.equal(scene.children.length,0,'mall surroundings must unload with the mall');
console.log(`Tiansen and No. 3 school: coordinates, open entrance, click identity, night lights, lifecycle and budget passed (${draws} draws, ${triangles} triangles).`);
