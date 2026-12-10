import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {mapData} from '../dist/map-data.js';
import {segments,sample,projectOnSegment} from '../dist/geography.js';
import {buildCityRoadSurfaces} from '../dist/road-surfaces.js';
import {createPavementSampler} from '../dist/street-character.js';
import {landscapeWalkingHeight} from '../dist/moat-terrain.js';
import {createDriving,vehicleCatalog} from '../dist/driving.js';
import {addPingyaoInterchange,addPingyaoRailCrossing,pingyaoInterchangeRoadRuns,pingyaoInterchangeNavigation,pingyaoOwnsRail} from '../dist/pingyao-interchange.js';

test('eleven Pingyao toll ramps meet G5 and the toll approach; G5 and high-speed rail retain separate underpasses',()=>{
 const scene=new T.Scene(),junction=addPingyaoInterchange(scene);
 const motorway=citySurfaceRoads.filter(r=>segments(r[3]).some(l=>projectOnSegment([8,3898],l).distance<490));
 const base=motorway.flatMap(r=>segments(r[3]).map(({start:a,end:b})=>({a,b,width:r[1],surface:'road-asphalt',markings:[],gaps:[],chainage:0})));
 const highway=buildCityRoadSurfaces(scene,[...base,...pingyaoInterchangeRoadRuns()],{ground:()=>0,materialFor:()=>new T.MeshStandardMaterial()});
 const rail=addPingyaoRailCrossing(scene,citySurfaceRoads),deck=junction.getObjectByName('收费站双向匝道 · 桥面与渐坡');
 for(const name of ['大西高架 · 双线道床','大西高架 · 标准轨距四股钢轨']){
  const top=rail.getObjectByName(name),normals=top.geometry.attributes.normal;
  for(let i=0;i<normals.count;i++)assert.ok(normals.getY(i)>.97,'upward rail surface for directional lighting');
 }
 scene.updateMatrixWorld(true);
 const ray=(x,z,objects)=>new T.Raycaster(new T.Vector3(x,16,z),new T.Vector3(0,-1,0),0,18).intersectObjects(objects,true);
 assert.equal(pingyaoInterchangeNavigation.length,11);
 for(const r of pingyaoInterchangeNavigation){
  let previous;
  for(const l of segments(r[3])){
   const count=Math.ceil(l.length/.7);
   for(let i=0;i<=count;i++){
    const [x,z]=sample(l,i/count),hit=ray(x,z,[deck,highway])[0];
    assert.ok(hit,'missing rendered centreline at '+[r[4],x,z]);
    if(previous!==undefined)assert.ok(Math.abs(hit.point.y-previous)<.1,'continuous grade into shared branch nodes');
    previous=hit.point.y;
   }
  }
 }
 const pavement=createPavementSampler(scene,landscapeWalkingHeight);
 for(const [x,z] of [[4.06,3878.79],[8.77,3892.5]]){
  const hits=ray(x,z,[junction,highway]),soffit=hits.find(h=>h.object.name.includes('梁腹')).point.y;
  const lower=pavement(x,z,0),upper=pavement(x,z,6.70);
  assert.ok(Math.abs(upper-6.7075)<.003&&Math.abs(lower-.1075)<.003);
  assert.ok(soffit-lower>5.6&&upper-soffit>.9);
  assert.ok(Math.abs(pavement(x,z,lower)-lower)<.001,'cache also returns correctly from the upper deck to the lower level');
 }
 const stations=[[-69.82,3748.64],[-38.98,3731.87],[-59.14,3743.06],[-48.44,3737.02]];
 for(const [x,z] of stations){
  const hits=ray(x,z,[rail,junction,highway]),base=hits.find(h=>h.object===deck||h.object.userData.roadSurface);
  assert.ok(hits.find(h=>h.object.name.includes('梁侧梁底')).point.y-base.point.y>6.35,'rail soffit clears both grade-level and rising ramps');
  assert.equal(hits.filter(h=>h.object.name.includes('支承')).length,0,'no column on a vehicle centreline');
 }
 const viaduct=mapData.rail.filter(path=>segments(path).some(l=>pingyaoOwnsRail(path,l)));
 assert.equal(viaduct.length,2);
 for(const path of viaduct)assert.ok(segments(path).some(l=>!pingyaoOwnsRail(path,l)),'the rest of the regional railway keeps its existing rendering path');
 const routes=[...motorway,...pingyaoInterchangeNavigation];
 for(const [point,yaw,distance,expectedY] of [
  [[.5,6.71,3875],Math.atan2(-24.7,-72.4),48,6.7175],
  [[-31,.108,3927.7],Math.atan2(-196.7,173.9),75,.1175]
 ]){
  const cars=createDriving({scene,camera:new T.PerspectiveCamera(),roads:routes,pavement,ground:landscapeWalkingHeight,blocked:()=>false,
   min:new T.Vector3(-600,0,3400),max:new T.Vector3(500,100,4400)});
  assert.ok(cars.spawn(vehicleCatalog[0],new T.Vector3(...point),yaw,false));
  assert.ok(cars.enter());const start=cars.position.clone();
  for(let i=0;i<200&&cars.position.distanceTo(start)<distance;i++){
   cars.update(.05,new Set(['KeyW']),false);
   assert.ok(Math.abs(cars.position.y-expectedY)<.02);
  }
  assert.equal(cars.health,100);assert.ok(cars.position.distanceTo(start)>=distance);
 }
});
