import assert from 'node:assert/strict';
import * as T from 'three';
import {addOldTownStreetDetails} from '../dist/old-town-streets.js';
import {oldTownFrontages,wuTemple,oldTownDetailIntersects,oldTownDetailStops} from '../dist/old-town-streets-data.js';
import {heritageStops} from '../dist/landmarks/data.js';
import {createOldTownLayout,townWorld} from '../dist/old-town-layout.js';
import {mapData} from '../dist/map-data.js';
import {createRoadClearance,clearanceRect,clearancePolygonsOverlap,buildingRoadClearance} from '../dist/road-clearance.js';
const noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
for(const p of [...oldTownFrontages,wuTemple])assert.ok(buildingRoadClearance.clear(p.ring),'frontage crosses a mapped road');
for(let i=0;i<oldTownFrontages.length;i++)for(const p of oldTownFrontages.slice(i+1))assert.ok(!clearancePolygonsOverlap(oldTownFrontages[i].ring,p.ring));
for(const p of createOldTownLayout())assert.equal(oldTownDetailIntersects(clearanceRect(...townWorld(p.x,p.z),p.w,p.d,p.angle)),false,'legacy courtyard overlaps detailed frontage');
const scene=new T.Scene(),detail=addOldTownStreetDetails(scene);scene.updateMatrixWorld(true);
for(const stop of [heritageStops.find(stop=>stop.name==='日昇昌票号 · 地标近景'),oldTownDetailStops.find(stop=>stop.name==='武庙 · 书院街')]){
 const eye=new T.Vector3(...stop.eye),target=new T.Vector3(...stop.target);
 const sightline=new T.Raycaster(eye,target.sub(eye).normalize(),0,8);
 assert.equal(sightline.intersectObject(detail.root,true).length,0,stop.name+' must have a clear view from the public street');
}
assert.ok(detail.report.frontages>3000);for(const street of ['南大街','衙门街','书院街','东大街','西大街','北大街','城隍庙街','海子街','北海街'])assert.ok(detail.report.streets[street]>15);
assert.ok(detail.report.latticePanels>300&&detail.report.drains>50);
assert.equal(detail.report.people,0);
assert.equal(detail.report.latticeStyles.reduce((a,b)=>a+b,0),detail.report.latticePanels);
assert.ok(detail.report.latticeStyles.every(n=>n>100)&&detail.report.doorStyles.every(n=>n>50));
for(const street of ['西大街','南大街','北大街']){
 const shops=oldTownFrontages.filter(p=>p.street===street&&!p.business&&p.entranceType!=='courtyard');
 assert.equal(new Set(shops.map(p=>(p.lifeSeed>>>11)&3)).size,4,street+' window mix');
 assert.equal(new Set(shops.map(p=>(p.lifeSeed>>>22)&3)).size,4,street+' door mix');
}
const walkways=createRoadClearance(mapData.roads.map(([,w,name,path])=>['residential',w,name,path]));
const furniture=oldTownFrontages.filter(p=>p.fitting);
assert.ok(furniture.length>1500);
for(const kind of ['table','cart','cycle','planter','vat','hitch','lacquer','silks','jars','basket','bench']){
 const count=furniture.filter(p=>p.fitting.kind===kind).length;
 assert.ok(count>20&&count===detail.report.streetLife[kind],kind+' street furniture is batched');
}
for(const p of furniture){
 assert.ok(walkways.clear(p.fitting.ring),'street props stay off mapped roads, alleys and footpaths');
 assert.ok(Math.abs(p.fitting.u)>2,'doorway stays clear');
}
for(const id of ['market','cart','silks','lacquer','lane','tea']){
 const stop=oldTownDetailStops.find(s=>s.id==='gutown-'+id);
 assert.ok(stop&&stop.eye.concat(stop.target).every(Number.isFinite),id+' needs a pedestrian viewpoint');
 const eye=new T.Vector3(...stop.eye),dir=new T.Vector3(...stop.target).sub(eye).normalize();
 assert.equal(new T.Raycaster(eye,dir,0,1.7).intersectObject(detail.root,true).length,0,stop.name+' starts in open space');
}
for(const street of ['东大街','北大街','西大街','城隍庙街','文庙街','照壁南街']){
 const rows=oldTownFrontages.filter(p=>p.street===street);
 assert.equal(detail.report.refinedStreets[street],rows.length);
 assert.ok(new Set(rows.map(p=>p.height)).size>=(rows.length<20?3:5),'refined street retains visible height differences');
 assert.ok(rows.some(p=>p.entranceType==='courtyard'));
}
assert.ok(detail.report.gatePiers.every(n=>n>0));
assert.equal(detail.report.gatePiers.reduce((a,b)=>a+b),2*detail.report.courtyardEntrances.length);
for(const p of detail.report.courtyardEntrances){
 const direction=new T.Vector3(-Math.sin(p.angle),0,-Math.cos(p.angle));
 const start=new T.Vector3(p.x+Math.sin(p.angle)*(p.d/2+1),1.6,p.z+Math.cos(p.angle)*(p.d/2+1));
 assert.equal(new T.Raycaster(start,direction,0,p.d*.75).intersectObject(detail.root,true).length,0,'courtyard entrance must actually open into the yard');
}
assert.ok(detail.report.mingqingDisplays.length>60&&detail.report.hangingBoards>30&&detail.report.awnings>30,'Mingqing Street needs varied shop displays and hanging signs');
for(const p of detail.report.mingqingDisplays)assert.ok(buildingRoadClearance.clear(clearanceRect(p.x,p.z,p.w,p.d,p.angle)),'shop display intrudes into the road');
for(const p of oldTownFrontages.filter((p,i)=>p.street==='南大街'||i%25===0))for(const u of [-.55,.55]){
 const c=Math.cos(p.angle),s=Math.sin(p.angle),point=v=>new T.Vector3(p.x+u*c+v*s,1.6,p.z-u*s+v*c),start=point(p.d/2+1.4),end=point(p.d/2+.45);
 assert.equal(new T.Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end)).intersectObject(detail.root,true).length,0,'new goods obstruct the shop approach');
}
const camera=new T.PerspectiveCamera();camera.position.set(-175,1.8,260);detail.update(camera);
let draws=0,triangles=0;const maps=new Set();scene.traverse(o=>{if(!o.isMesh)return;draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));for(const key of ['map','bumpMap','emissiveMap'])if(o.material[key])maps.add(o.material[key]);});
// All-city detail budget; spatial chunks cull fine geometry outside the current street.
assert.ok(draws<3000&&triangles<20000000,JSON.stringify({draws,triangles}));
detail.setNight(true);assert.ok(scene.getObjectByName('古城木匾文字').material.emissiveIntensity>0);
const windows=scene.getObjectByName('古城花窗与院落透光'),panes=windows.children;
const totalPanes=panes.reduce((n,m)=>n+m.count,0),litPanes=panes.reduce((n,m)=>n+(m.material.emissiveIntensity>0?m.count:0),0);
assert.ok(totalPanes>=detail.report.latticePanels&&litPanes/totalPanes>.72&&litPanes/totalPanes<.88,'most traditional lattice windows emit warm room light');
const street=oldTownFrontages.find(p=>p.street==='南大街');camera.position.set(street.x+Math.sin(street.angle)*(street.d/2+2),2,street.z+Math.cos(street.angle)*(street.d/2+2));detail.update(camera,1000);
const nearbyLights=detail.root.children.filter(o=>o.isPointLight);
assert.equal(nearbyLights.length,4);assert.ok(nearbyLights.some(l=>l.visible&&l.intensity>0),'lanterns illuminate the surrounding street');
assert.ok(nearbyLights.every(l=>!l.castShadow),'lantern lighting keeps a fixed shadow-free budget');
detail.setNight(false);assert.ok(panes.every(m=>m.material.emissiveIntensity===0));assert.ok(nearbyLights.every(l=>!l.visible&&l.intensity===0));
camera.position.set(5000,150,5000);detail.update(camera);assert.equal(scene.getObjectByName('古城木匾文字').visible,false);
assert.ok(windows.visible&&windows.children.every(m=>m.visible),'distant views retain window lights when fine joinery is culled');
const disposed=new Set();maps.forEach(t=>t.addEventListener('dispose',()=>disposed.add(t)));detail.dispose();assert.equal(detail.root.parent,null);assert.equal(disposed.size,maps.size);
console.log(JSON.stringify({...detail.report,courtyardDetails:detail.report.courtyardDetails.length,courtyardEntrances:detail.report.courtyardEntrances.length,mingqingDisplays:detail.report.mingqingDisplays.length,draws,triangles,textures:maps.size,clearance:'passed',lod:'passed',dispose:'passed'}));
