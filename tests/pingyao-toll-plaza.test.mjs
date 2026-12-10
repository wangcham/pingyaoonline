import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {roadEvidenceFor} from '../dist/road-evidence.js';
import {segments,projectOnSegment,sample} from '../dist/geography.js';
import {pingyaoInterchangeNavigation,pingyaoInterchangeRoadRuns} from '../dist/pingyao-interchange.js';
import {addPingyaoTollPlaza,tollPlazaWorld,tollPlazaReserved,tollPlazaRoadRuns,tollPlazaDrivingLanes} from '../dist/pingyao-toll-plaza.js';
import {buildCityRoadSurfaces} from '../dist/road-surfaces.js';
import {createPavementSampler} from '../dist/street-character.js';
import {createDriving,vehicleCatalog} from '../dist/driving.js';
import {addSouthCity} from '../dist/south-city.js';

test('South district finished roadside trees and paving leave the toll fan and both tapers clear',()=>{
 const noop=()=>{},ctx=new Proxy({measureText:()=>({width:100}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(obj,key)=>obj[key]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const {root}=addSouthCity(new T.Scene()),{planting,curbSamples}=root.userData;
 assert.ok(planting.length>0&&curbSamples.length>0);
 assert.ok(planting.every(p=>!tollPlazaReserved(p.x,p.z,p.crown/2)));
 assert.ok(curbSamples.every(p=>!tollPlazaReserved(...p,2.4)));
 const retained=planting.filter(p=>Math.hypot(p.x+200.6424,p.z-3403.3388)<.02);
 assert.equal(retained.length,1,'nearby roadside tree outside the fan retains its placement');
 root.updateMatrixWorld(true);
 const ray=new T.Raycaster(new T.Vector3(-154.3,.65,3526),new T.Vector3(0,-1,0),0,.8);
 assert.equal(ray.intersectObject(root,true).length,0,'old sidewalk is gone at the photographed tree');
});

test('G5 Pingyao toll plaza connects four incoming surfaces and ten clear spaces between or beside nine islands',()=>{
 const noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(obj,key)=>obj[key]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const scene=new T.Scene(),plaza=addPingyaoTollPlaza(scene);
 const cityRoads=citySurfaceRoads.filter(r=>[123740442,229950811].includes(roadEvidenceFor(r).id));
 assert.equal(cityRoads.length,2);
 const base=cityRoads.flatMap(r=>segments(r[3]).map(({start:a,end:b})=>({a,b,width:r[1],
  surface:'road-asphalt',markings:[],gaps:[],chainage:0}))).concat(pingyaoInterchangeRoadRuns());
 const remaining=tollPlazaRoadRuns(base);
 const ordinary=buildCityRoadSurfaces(scene,remaining,{ground:()=>0,materialFor:()=>new T.MeshStandardMaterial()});
 scene.updateMatrixWorld(true);
 const apron=plaza.children.filter(m=>m.userData.roadSurface),islands=plaza.children.filter(m=>m.name.startsWith('收费岛'));
 assert.equal(apron.length,2);assert.equal(islands.length,9);assert.equal(tollPlazaDrivingLanes.length,10);
 const down=new T.Vector3(0,-1,0);
 const hit=(p,y,dir,far,objects)=>new T.Raycaster(new T.Vector3(p[0],y,p[1]),dir,0,far).intersectObjects(objects,true);
 for(const m of apron){
  const normals=m.geometry.attributes.normal;for(let i=0;i<normals.count;i++)assert.ok(normals.getY(i)>.99);
 }
 for(const road of [...cityRoads,...pingyaoInterchangeNavigation.filter(r=>[229950806,229950807].includes(r[4]))]){
  for(const line of segments(road[3])){
   if(projectOnSegment(tollPlazaWorld(0,0),line).distance>210)continue;
   const count=Math.ceil(line.length/.65),nx=(line.end[1]-line.start[1])/line.length,nz=(line.start[0]-line.end[0])/line.length;
   for(let i=0;i<=count;i++){
    const p=sample(line,i/count);
    for(const offset of [-1.9,0,1.9]){
     const q=[p[0]+nx*offset,p[1]+nz*offset];
     const floor=hit(q,.68,down,.85,[...apron,ordinary]);
     assert.ok(floor.length&&Math.abs(floor[0].point.y-.1075)<.001,'gap or step at apron handoff '+q);
    }
   }
  }
 }
 for(const v of [-120,-55,0,36,90]){
  const p=tollPlazaWorld(7.8,v);
  assert.equal(hit(p,.67,down,.75,[ordinary]).length,0,'no hidden same-height generic road');
  assert.ok(tollPlazaReserved(...p));assert.equal(tollPlazaReserved(...tollPlazaWorld(55,v)),false);
 }
 const heading=19*Math.PI/180,dir=new T.Vector3(Math.sin(heading),0,Math.cos(heading));
 const pavement=createPavementSampler(scene,()=>0);
 for(const road of tollPlazaDrivingLanes){
  const line=segments(road[3])[0],start=sample(line,18/line.length);
  assert.equal(hit(start,1.6,dir,48,[plaza]).length,0,'driver eye clearance');
  assert.equal(hit(start,4.8,dir,48,[plaza]).length,0,'under-canopy clearance');
  for(let i=0;i<=48;i+=.5){
   const q=[start[0]+i*dir.x,start[1]+i*dir.z];
   assert.ok(Math.abs(pavement(...q,0)-.1075)<.001);
   assert.equal(pavement.blocked(...q,0,.38),false,'open lane between the islands');
  }
 }
 for(const [u,v] of [[-16.2,10],[0,15],[21.6,15]]){
  assert.ok(hit(tollPlazaWorld(u,v),1.6,down,1.6,islands).length);
 }
 assert.equal(hit(tollPlazaWorld(-16.2,16),1.6,down,1.6,islands).length,0,'two short western tails');
 for(const [u,v,direction] of [[-13.5,-34,1],[8.1,34,-1]]){
  const p=tollPlazaWorld(u,v),cars=createDriving({scene,camera:new T.PerspectiveCamera(),roads:[...citySurfaceRoads,...pingyaoInterchangeNavigation,...tollPlazaDrivingLanes],
   pavement,ground:()=>0,blocked:()=>false,min:new T.Vector3(-500,0,3200),max:new T.Vector3(200,100,4100)});
  assert.ok(cars.spawn(vehicleCatalog[0],new T.Vector3(p[0],.1,p[1]),heading+(direction>0?Math.PI:0),false));
  assert.ok(cars.enter());const start=cars.position.clone();
  for(let i=0;i<200&&cars.position.distanceTo(start)<=82;i++)cars.update(.05,new Set(['KeyW']),false);
  assert.equal(cars.health,100);assert.ok(cars.position.distanceTo(start)>82);
 }
});
