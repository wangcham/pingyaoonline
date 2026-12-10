import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {wenjingFieldParcels,wenjingFieldTracks,addWenjingFields} from '../dist/wenjing-fields.js';
import {wenjingFrontPoint,wenjingFrontSection,addWenjingRoadsides} from '../dist/wenjing-roadside.js';
import {mapData} from '../dist/map-data.js';
import {createRegionalLayout,regionalClearanceRoads} from '../dist/regional-survey.js';
import {createRoadClearance,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {createPavementSampler} from '../dist/street-character.js';

test('文景大道19片可辨农地避让道路、轨道、已知房屋与毗邻田块',()=>{
 const roads=createRoadClearance(regionalClearanceRoads.map(r=>['residential',...r.slice(1)]));
 const roofs=[...mapData.buildings.map(b=>b[2]),...createRegionalLayout().roofs.map(b=>b.ring)];
 const fieldRings=[];
 for(const {id,ring} of wenjingFieldParcels){
  const world=ring.map(q=>wenjingFrontPoint(...q));
  assert.deepEqual(roads.conflicts(world),[],id);
  assert.ok(!roofs.some(r=>clearancePolygonsOverlap(world,r)),id);
  assert.ok(!fieldRings.some(r=>clearancePolygonsOverlap(world,r)),id);
  fieldRings.push(world);
  for(const [u,v] of ring){
   const section=wenjingFrontSection(v);
   assert.ok(u<section[3]-5 || u>section[4]+9,id+' keeps both paved verges and east foliage strip');
  }
 }
 const root=addWenjingFields(new T.Scene(),wenjingFrontPoint);
 assert.equal(root.userData.fieldReport.parcels,19);
 assert.equal(root.userData.fieldReport.bunds,14);
 assert.equal(root.userData.fieldReport.westShoulders,2);
 assert.equal(root.userData.fieldReport.parcelAreaM2,44310.625);
 assert.equal(root.children.length,3);
 const soil=root.getObjectByName('有影像边界的耕地'),xyz=soil.geometry.attributes.position;
 const p=new T.Vector3(),q=new T.Vector3(),s=new T.Vector3();let triangleArea=0;
 for(let i=0;i<xyz.count;i+=3){
  p.fromBufferAttribute(xyz,i);q.fromBufferAttribute(xyz,i+1);s.fromBufferAttribute(xyz,i+2);
  const cross=q.sub(p).cross(s.sub(p));
  assert.ok(cross.y>0,'every field face points upward');triangleArea+=cross.y/2;
 }
 assert.ok(Math.abs(triangleArea-root.userData.fieldReport.parcelAreaM2)<.25,'concave field triangulation conserves area');
});

test('两处实际铺面接口、东西地头和分叉各留可步行的中央及两侧',t=>{
 const scene=new T.Scene();
 addWenjingFields(scene,wenjingFrontPoint);
 const previous=globalThis.document,context={fillRect(){},strokeRect(){}};
 globalThis.document={createElement:()=>({getContext:()=>context})};
 t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
 addWenjingRoadsides(scene);
 const pavement=createPavementSampler(scene,()=>0),paths=new Map(wenjingFieldTracks.map(t=>[t.id,t.line]));
 assert.deepEqual(paths.get('west-entry').at(-1),paths.get('west-north-fork')[0]);
 assert.deepEqual(paths.get('west-entry').at(-1),paths.get('west-south-fork')[0]);
 assert.deepEqual(paths.get('east-inner-track')[0],paths.get('east-entry')[2]);
 for(const [id,line] of paths){
  const branch=[...line];
  if(id==='west-entry')branch.unshift([-27,124.5]);
  if(id==='east-entry')branch.unshift([25,78.4]);
  for(let i=1;i<branch.length;i++){
   const [a,b]=[branch[i-1],branch[i]],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
   const steps=Math.ceil(length/.75);
   for(let n=0;n<steps;n++)for(const offset of [-.55,0,.55]){
    const t=(n+.5)/steps,u=a[0]+dx*t-dz*offset/length,v=a[1]+dz*t+dx*offset/length;
    const [x,z]=wenjingFrontPoint(u,v),h=pavement(x,z);
    const message=id+' at '+[u,v].map(x=>x.toFixed(2)).join(',');
    assert.ok(h>=.08&&h<=.16,message+' surface height '+h);
    assert.equal(pavement.blocked(x,z,h),false,message+' body clearance');
   }
  }
 }
});
