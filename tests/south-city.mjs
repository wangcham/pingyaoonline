import assert from 'node:assert/strict';
import * as T from 'three';
import {createSouthCityLayout,southCityOpenGround,southCitySurvey,southCityAlleys,southImagePoint} from '../dist/south-city-survey.js';
import {createRoadClearance,clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {mapData} from '../dist/map-data.js';
import {geographicToLocal} from '../dist/landmarks/coordinates.js';
import {addSouthCity} from '../dist/south-city.js';
import {addSouthLandmarks} from '../dist/south-landmarks.js';
import {southLandmarkSites,southLandmarkStops,southLandmarkIntersects} from '../dist/south-landmark-data.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
const layout=createSouthCityLayout(),roads=createRoadClearance([...mapData.roads,...southCityAlleys.map(p=>['service',p.width,'内部巷道',p.points])]);
assert.ok(layout.roofs.length+layout.omitted.filter(p=>p.reason==='south-landmark').length>200);
assert.equal(southCitySurvey.imageryDate,null);
assert.deepEqual(southImagePoint('shuguang',640,360),geographicToLocal([112.184,37.187],'GCJ-02'));
for(const [i,p] of layout.roofs.entries()){
 assert.ok(roads.clear(clearanceRect(p.x,p.z,p.w,p.d,p.angle,1.3)),p.id+' facade road envelope');
 assert.ok(!southCityOpenGround.some(g=>clearancePolygonsOverlap(p.ring,g.ring)),p.id+' field/parking');
 assert.ok(!layout.roofs.slice(i+1).some(q=>clearancePolygonsOverlap(p.ring,q.ring)),p.id+' overlap');
 assert.ok(p.estimated&&p.footprintSource);
 assert.ok(!southLandmarkIntersects(p.ring),p.id+' landmark parcel');
}
const noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
const scene=new T.Scene(),result=addSouthCity(scene),data=result.root.userData;
assert.equal(data.heightRecords.length,layout.roofs.length);
assert.ok(data.heightRecords.some(r=>r.levels===1&&r.height<5));
assert.ok(data.heightRecords.some(r=>r.levels===6&&r.height>17));
assert.ok(data.heightRecords.every(r=>r.estimated&&r.confidence<=.4&&r.heightSource==='satellite-morphology-estimate'));
assert.ok(data.drawnAlleys.length>1000,'interior alleys');assert.ok(data.forecourtSamples.length>500,'building aprons');
let draws=0,triangles=0;scene.traverse(o=>{if(!o.isMesh)return;draws++;const g=o.geometry;assert.ok(Array.from(g.attributes.position.array).every(Number.isFinite));if(o.isInstancedMesh)assert.ok(Array.from(o.instanceMatrix.array).every(Number.isFinite));triangles+=(g.index?.count??g.attributes.position.count)/3*(o.count??1);});
assert.ok(draws<20&&triangles<1500000,`${draws} draws ${triangles} triangles`);
const fine=result.root.getObjectByName('卫星判读地表-fine-ground');
const {index,attributes}=fine.geometry;
const tone=new T.Color(),expectedColors={soil:0xa69b80,asphalt:0x94968b};
const lengths={soil:0,asphalt:0};
for(const {kind,start,count} of fine.userData.surfaceRanges){
 assert.equal(start,lengths.soil+lengths.asphalt);
 for(let i=start;i<start+count;i++){
  const vertex=index.getX(i);
  assert.equal(tone.fromBufferAttribute(attributes.color,vertex).getHex(),expectedColors[kind]);
  assert.ok(Math.abs(attributes.uv.getX(vertex)*5-attributes.position.getX(vertex))<.001);
  assert.ok(Math.abs(attributes.uv.getY(vertex)*5-attributes.position.getZ(vertex))<.001);
 }
 lengths[kind]+=count;
}
assert.ok(lengths.soil>0&&lengths.asphalt>0);
assert.equal(lengths.soil+lengths.asphalt,index.count);
function checkNightLighting(controller,expectSigns){
 const windows=new Set(),signs=new Set();
 controller.root.traverse(object=>{
  if(!object.isMesh)return;
  for(const material of Array.isArray(object.material)?object.material:[object.material]){
   if(material.userData.windowBrightness!==undefined)windows.add(material);
   else if(material.map&&material.emissiveMap===material.map)signs.add(material);
  }
 });
 const name=controller.root.name,levels=new Set([...windows].map(m=>m.userData.windowBrightness));
 assert.ok(levels.has(0)&&[...levels].filter(level=>level>0).length>=2,name+' has unlit rooms and varied occupied windows');
 if(expectSigns)assert.ok(signs.size>0,name+' has textured illuminated signs');
 const litMaterials=[...windows,...signs];
 for(const material of litMaterials)assert.equal(material.emissiveIntensity,0,name+' daylight');
 controller.setNight(true);
 for(const window of windows)assert.equal(window.emissiveIntensity,window.userData.windowBrightness,name+' room occupancy at night');
 for(const sign of signs)assert.ok(sign.emissiveIntensity>0,name+' lit sign at night');
 controller.setNight(false);
 for(const material of litMaterials)assert.equal(material.emissiveIntensity,0,name+' returns to daylight');
}
checkNightLighting(result,false);
const landmarkRoads=createRoadClearance([...citySurfaceRoads,...southCityAlleys.map(p=>['service',p.width,'内部巷道',p.points])]);
const landmarks=addSouthLandmarks(scene);
assert.equal(landmarks.length,4);
for(const [i,site] of southLandmarkSites.entries()){
 assert.equal(southLandmarkStops[i].id,site.id);
 assert.ok(landmarkRoads.clear(site.boundary),site.id+' parcel road clearance');
 assert.ok(!southLandmarkSites.slice(i+1).some(other=>clearancePolygonsOverlap(site.boundary,other.boundary)));
 const controller=landmarks[i],records=controller.root.userData.heightRecords;
 assert.equal(records.length,site.buildings.length);
 for(const r of records)assert.ok(landmarkRoads.clear(clearanceRect(r.x,r.z,r.w,r.d,r.angle,1.3)),r.name);
 checkNightLighting(controller,true);
 controller.dispose();
 assert.equal(controller.root.parent,null);
}
console.log(JSON.stringify({buildings:layout.roofs.length,classes:data.heightRecords.reduce((a,r)=>(a[r.heightClass]=(a[r.heightClass]||0)+1,a),{}),alleys:data.drawnAlleys.length,trees:data.treeCount,draws,triangles}));
