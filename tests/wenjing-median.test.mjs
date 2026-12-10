import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {roadEvidenceFor} from '../dist/road-evidence.js';
import {segments} from '../dist/geography.js';
import {cityRegionAt} from '../dist/city-plan-data.js';
import {buildCityRoadSurfaces,cityRoadMarkings,cityRoadMarkingGaps} from '../dist/road-surfaces.js';
import {addWenjingMedian,wenjingMedianInfill,wenjingOwnsCentre} from '../dist/wenjing-median.js';
import {wenjingFrontPoint,wenjingFrontReserved,wenjingFrontSection,wenjingRoadsideInfill,wenjingLanePaint} from '../dist/wenjing-roadside.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {addRegionalDistricts} from '../dist/regional-districts.js';

test('Wenjing Avenue has two full paved openings and a continuous, raised median between them',()=>{
 const ids=[306205980,421602218,421602229,421602226],roads=citySurfaceRoads.filter(r=>ids.includes(roadEvidenceFor(r).id));
 assert.equal(roads.length,4);
 const gaps=cityRoadMarkingGaps(roads);
 const runs=roads.flatMap((r,i)=>{
  let distance=0;
  return segments(r[3]).map(l=>{
   const run={a:l.start,b:l.end,width:r[1],surface:'road-asphalt',markings:cityRoadMarkings(r[0],r[1],false,roadEvidenceFor(r)),gaps:gaps[i],chainage:distance};
   distance+=l.length;return run;
  });
 });
 const scene=new T.Scene(),options={ground:westGroundHeight,materialFor:()=>new T.MeshStandardMaterial()};
 const old=buildCityRoadSurfaces(new T.Scene(),runs,options),now=buildCityRoadSurfaces(scene,[...runs,...wenjingMedianInfill()],options);
 const island=addWenjingMedian(scene),tips=island.userData.tips;
 const bedMesh=island.children[0],colors=bedMesh.geometry.attributes.color,vertices=bedMesh.geometry.attributes.position;
 const soilTints=new Map();
 for(let i=0;i<colors.count;i++){
  if(colors.getY(i)<=colors.getX(i))continue;
  const key=[vertices.getX(i),vertices.getY(i),vertices.getZ(i)].join(',');
  const previous=soilTints.get(key),value=colors.getY(i);
  if(previous!==undefined)assert.equal(value,previous,'green shared vertices match across survey sample boundaries');
  soilTints.set(key,value);
 }
 assert.ok(new Set(soilTints.values()).size>100,'multiple continuous tints across and along the bed');
 assert.deepEqual(now.getObjectByName('单向道路分道线').geometry.attributes.position.array,
  old.getObjectByName('单向道路分道线').geometry.attributes.position.array,'both three-lane carriageways keep the same paint throughout');
 const down=(root,p)=>new T.Raycaster(new T.Vector3(p[0],5,p[1]),new T.Vector3(0,-1,0),0,12).intersectObject(root,true);
 function cross(a,b,t,n){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  return [a[0]+t*dx-n*dz/l,a[1]+t*dz+n*dx/l];
 }
 for(const [a,b] of [[tips[0],tips[1]],[tips[2],tips[3]]]){
  let bareBefore=0;
  for(let i=1;i<=19;i++)for(const offset of [-5,-2.9,.2,2.9,5]){
   const p=cross(a,b,i/20,offset);
   assert.equal(cityRegionAt(...p),'G02');assert.equal(down(island,p).length,0);
   const hits=down(now,p).filter(h=>h.object.userData.roadSurface==='road-asphalt');
   assert.ok(hits.length>0,'the full cross-section has an asphalt deck');
   assert.ok(Math.abs(hits[0].point.y-westGroundHeight(...p)-.1075)<.003);
   const oldHits=down(old,p).filter(h=>h.object.userData.roadSurface==='road-asphalt');
   assert.equal(hits.length,Math.max(1,oldHits.length),'new infill is clipped even against another asphalt surface');
   if(!oldHits.length)bareBefore++;
  }
  assert.ok(bareBefore>60,'most of the old central gap was bare ground');
 }
 const [a,b]=tips.slice(1,3);
 for(let i=1;i<40;i++){
  const p=cross(a,b,i/40,0),edge=cross(a,b,i/40,3.46),outside=cross(a,b,i/40,3.70);
  assert.ok(down(island,p)[0].point.y>westGroundHeight(...p)+.30);
  assert.ok(Math.abs(down(island,edge)[0].point.y-westGroundHeight(...edge)-.295)<.003);
  assert.equal(down(island,outside).length,0);
  assert.ok(down(now,outside).length,'pavement reaches the raised kerb');
 }
});

test('progressive G02 detail reserves the measured carriageways and planted side paths',()=>{
 const previous=globalThis.document,noop=()=>{},gradient=()=>({addColorStop:noop});
 const ctx=new Proxy({measureText:()=>({width:100}),createLinearGradient:gradient,createRadialGradient:gradient},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const region=addRegionalDistricts(new T.Scene(),{progressive:true});
  const g=region.groups.find(g=>g.config.contains(-3837,3822,30));
  const camera={position:new T.Vector3(g.center[0],2,g.center[1])};
  for(let i=0;i<3000&&g.state!=='ready'&&g.state!=='failed';i++)region.update(camera,i*16);
  assert.equal(g.state,'ready');
  const {curbSamples,planting}=g.detail.root.userData;
  assert.ok(curbSamples.every(p=>!wenjingOwnsCentre(...p,1.5)&&!wenjingFrontReserved(...p,1.5)));
  assert.ok(planting.every(p=>!wenjingOwnsCentre(p.x,p.z)&&!wenjingFrontReserved(p.x,p.z)));
  const mesh=g.detail.root.children.find(o=>o.isInstancedMesh&&o.material.emissive?.getHex()===0xf7dba1);
  const pos=new T.Vector3(),matrix=new T.Matrix4(),lights=[],farTrees=[];
  for(const [instances,output] of [[mesh,lights],[g.far,farTrees]])for(let i=0;i<instances.count;i++){
   instances.getMatrixAt(i,matrix);pos.setFromMatrixPosition(matrix);
   assert.equal(wenjingOwnsCentre(pos.x,pos.z)||wenjingFrontReserved(pos.x,pos.z),false);
   output.push([pos.x,pos.z]);
  }
  const matches=(points,expected)=>expected.every(p=>points.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<.02));
  assert.ok(lights.length>0&&farTrees.length>0);
  for(const p of [[-3813.033,3842.032],[-3825.839,3794.465],[-3861.258,3803.794],[-3848.667,3850.031]])assert.equal(matches(lights,[p]),false);
  for(const p of [[-3876.775,3759.292],[-3862.574,3812.427],[-3855.247,3839.402],[-3840.548,3892.402]])assert.equal(matches(farTrees,[p]),false);
  assert.ok(matches(lights,[[-3844.019,3726.867],[-3879.332,3736.168]]));
  assert.ok(matches(farTrees,[[-3869.297,3692.587],[-3883.615,3639.484]]));
 }finally{if(previous)globalThis.document=previous;else delete globalThis.document;}
});

test('both Wenjing carriageways reach the measured outer curbs without duplicate asphalt',()=>{
 const ids=[306205980,421602218,421602226,421602229],runs=[];
 for(const road of citySurfaceRoads){
  const tags=roadEvidenceFor(road);if(!ids.includes(tags.id))continue;
  let chainage=0;
  for(const line of segments(road[3])){
   const run={a:line.start,b:line.end,width:road[1],surface:'road-asphalt',
    chainage,markings:cityRoadMarkings(road[0],road[1],false,tags),gaps:[]};
   runs.push(...wenjingLanePaint(tags.id,run));chainage+=line.length;
  }
 }
 const full=buildCityRoadSurfaces(new T.Scene(),[...runs,...wenjingMedianInfill(),...wenjingRoadsideInfill()],
  {ground:westGroundHeight,materialFor:()=>new T.MeshStandardMaterial()});
 full.updateMatrixWorld(true);
 const ray=new T.Raycaster();
 function count(u,v){
  const [x,z]=wenjingFrontPoint(u,v);ray.set(new T.Vector3(x,1,z),new T.Vector3(0,-1,0));ray.far=2;
  return ray.intersectObject(full,true).filter(h=>h.object.userData.roadSurface==='road-asphalt').length;
 }
 for(let v=17.39;v<385;v+=9.73){
  const [,west,east]=wenjingFrontSection(v);
  for(const u of [west+.55,-13.17,-5.13,5.18,11.27,east-.55])assert.equal(count(u,v),1,JSON.stringify([u,v]));
  for(const u of [west-.60,east+.60])assert.equal(count(u,v),0,JSON.stringify([u,v]));
 }
});
