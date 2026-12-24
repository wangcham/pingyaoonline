import assert from 'node:assert/strict';
import * as T from 'three';
import {addGuchengStation} from '../dist/gucheng-station.js';
import {stationSite,stationWorld,stationLocal,stationParking,stationDetailStops} from '../dist/gucheng-station-data.js';
import {regionalRoadClear} from '../dist/regional-survey.js';
import {pointInRing,createRingQuery} from '../dist/geography.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {roadEvidenceFor} from '../dist/road-evidence.js';
import {geographicToLocal} from '../dist/landmarks/coordinates.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from '../dist/road-clearance.js';
const noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});globalThis.document={createElement:()=>({getContext:()=>ctx})};
for(const q of [[0,0],[-230,54],[120,-280]])assert.ok(stationLocal(...stationWorld(...q)).every((v,i)=>Math.abs(v-q[i])<1e-8));
const scene=new T.Scene(),station=addGuchengStation(scene);scene.updateMatrixWorld(true);
const context=station.root.getObjectByName('高铁站周边与绿化'),report=context.userData;
assert.equal(station.root.userData.buildingRecord.height,16.9);assert.equal(station.root.userData.buildingRecord.levels,2);
assert.ok(report.trees.length>300);assert.ok(report.parkingSpaces.length>100);assert.equal(report.people,0);
for(const t of report.trees)assert.ok(regionalRoadClear(t.x,t.z,t.crown*.48),'trees must not block the station road');
const eastLot=stationParking.find(l=>l.id==='east'),lotQuery=createRingQuery(eastLot.ring);
assert.equal(eastLot.ring.length,8);
for(const [index,geo] of [[0,[112.1454511,37.1572152]],[3,[112.1442419,37.1561570]],[7,[112.1452720,37.1573160]]]){
 const ref=geographicToLocal(geo);
 assert.ok(Math.hypot(ref[0]-eastLot.ring[index][0],ref[1]-eastLot.ring[index][1])<.05);
}
assert.ok(report.trees.every(t=>!lotQuery.contains(t.x,t.z,t.crown*.48)),'keep planting off the east parking parcel');
const motorRoads=createRoadClearance(citySurfaceRoads),placed=[],easternBays=report.parkingSpaces.filter(p=>p.lot==='east');
assert.equal(new Set(easternBays.map(p=>p.angle)).size,3,'each of the three edge bearings carries parking');
for(const p of report.parkingSpaces){
 const lot=stationParking.find(l=>l.id===p.lot),corners=clearanceRect(p.x,p.z,2.5,5,p.angle);
 assert.ok(corners.every(q=>pointInRing(...q,lot.ring)),'bay entirely inside its parcel');
 assert.ok(motorRoads.clear(corners),'bay entirely clear of mapped vehicle access');
 assert.ok(placed.every(other=>!clearancePolygonsOverlap(other,corners)),'separate parking envelopes');
 placed.push(corners);
}
// Sample the actual paving buffer above the plaza, independently of the road dataset.
const plazaPaving=context.getObjectByName('卫星判读地表-paving');
for(const [side,wayId,nodeIndex] of [['west',1444685805,1],['east',1444685806,2]]){
 const road=id=>citySurfaceRoads.find(r=>roadEvidenceFor(r).id===id);
 const points=road(wayId)[3],crossing=points[nodeIndex];
 assert.ok(road(1272701068)[3].some(q=>q[0]===crossing[0]&&q[1]===crossing[1]),side+' crossing joins the station road');
 const ends=side==='west'?points.slice(-2):points.slice(0,2),x=(ends[0][0]+ends[1][0])/2,z=(ends[0][1]+ends[1][1])/2;
 const heights=new T.Raycaster(new T.Vector3(x,.5,z),new T.Vector3(0,-1,0),0,.5).intersectObject(plazaPaving).map(hit=>hit.point.y);
 assert.ok(heights.some(y=>Math.abs(y-.135)<.001),side+' approach resurfaced at the surveyed alignment');
}
for(const u of [-41,41]){
 const [x,z]=stationWorld(u,-81.8);
 const hits=new T.Raycaster(new T.Vector3(x,.5,z),new T.Vector3(0,-1,0),0,.5).intersectObject(plazaPaving);
 assert.ok(hits.every(hit=>hit.point.y<.15),'no station overlay paints the old assumed crossing');
}
function surfaceAt(u,v,y){const [x,z]=stationWorld(u,v);const hits=new T.Raycaster(new T.Vector3(x,y+.3,z),new T.Vector3(0,-1,0),0,.6).intersectObject(station.root,true);assert.ok(hits.length,`missing walking surface at ${u},${v},${y}`);assert.ok(Math.abs(hits[0].point.y-y)<.05,`wrong walking level at ${u},${v}: ${hits[0].point.y} expected ${y}`);}
for(const step of report.forecourt.stairs)surfaceAt(step.u,step.v,step.y);
for(const r of report.ramps)for(const t of [.1,.5,.9])surfaceAt(r.a+(r.b-r.a)*t,r.v,r.y0+(r.y1-r.y0)*t);
for(const id of ['southwest','northeast'])assert.equal(report.ramps.filter(r=>r.id===id).length,9);
assert.ok(report.ramps.every(r=>(r.y1-r.y0)/Math.abs(r.b-r.a)<.06));
assert.equal(report.platforms,2);assert.equal(report.tracks,4);
for(const v of [30.3,36,41.7,47.3]){
 const [x,z]=stationWorld(-224,v),dir=new T.Vector3(Math.cos(stationSite.angle),0,-Math.sin(stationSite.angle));
 assert.equal(new T.Raycaster(new T.Vector3(x,4.5,z),dir,0,448).intersectObject(station.root,true).length,0,'clear rail corridor');
}
let draws=0,triangles=0;station.root.traverse(o=>{if(!o.isMesh)return;draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);for(const name of ['position','normal'])assert.ok(Array.from(o.geometry.attributes[name].array).every(Number.isFinite));if(o.isInstancedMesh)assert.ok(Array.from(o.instanceMatrix.array).every(Number.isFinite));});
assert.ok(draws<160&&triangles<1100000,`${draws} draws / ${triangles} triangles`);
assert.equal(station.streetLights.length,17,'three globe clusters, twelve plaza lights and two shelters');
assert.equal(station.root.getObjectByName('高铁站照明').userData.streetLampIndices.length,14);
const changed=['古城站原檐口与脊线','站前多球花灯','站房石壁 · 盘长结',...[...'平遥古城站'].map(c=>'站名字 · '+c)].map(name=>station.root.getObjectByName(name).material);
assert.ok(station.root.getObjectByName('连续绿坡与前沿矮绿篱').userData.seasonTurf);
station.setNight(true);
assert.ok(changed.every(m=>m.emissiveIntensity>0));
assert.ok(station.root.getObjectByName('高铁站照明').material.emissiveIntensity>0);station.setNight(false);assert.equal(station.root.getObjectByName('高铁站照明').material.emissiveIntensity,0);
assert.ok(changed.every(m=>m.emissiveIntensity===0));
const camera=new T.PerspectiveCamera();camera.position.y=400;station.update(camera);assert.equal(station.root.getObjectByName('高铁站近景设施').visible,false);camera.position.y=20;station.update(camera);assert.equal(station.root.getObjectByName('高铁站近景设施').visible,true);
assert.equal(stationDetailStops.length,3);
console.log(JSON.stringify({trees:report.trees.length,parking:report.parkingSpaces.length,eastParking:easternBays.length,cars:report.cars,ramps:report.ramps.length,draws,triangles,checks:'eight-vertex parking parcel, full bay clearance, two mapped forecourt paths, stair and ramp continuity, rail clearance, lighting and LOD'}));
