import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {addGuchengStation} from '../dist/gucheng-station.js';
import {stationSite,stationWorld,stationLocal} from '../dist/gucheng-station-data.js';
import {stationFacadeLampBlocks} from '../dist/gucheng-station-facade.js';
import {regionalRoadClear} from '../dist/regional-survey.js';

test('station roof letters retain open counters and project in front of the roof',()=>{
 const prior=globalThis.document;
 const context=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>context})};
 try{
  const scene=new T.Scene(),station=addGuchengStation(scene);
  scene.updateMatrixWorld(true);
  const sign=station.root.getObjectByName('平遥古城站 · 五个独立站名字与钢支架');
  const struts=sign.getObjectByName('屋脊站名支架');
  assert.equal(struts.count,20);
  const normal=new T.Vector3(0,0,1).transformDirection(sign.matrixWorld);
  const ray=new T.Raycaster();
  let previousRight=-Infinity;
  for(const glyph of '平遥古城站'){
   const mesh=sign.getObjectByName('站名字 · '+glyph),g=mesh.geometry;
   g.computeBoundingBox();
   const {min,max}=g.boundingBox;
   assert.ok(min.x>previousRight&&max.y-min.y>2&&max.z-min.z>.12);
   previousRight=max.x;
   const holes=g.parameters.shapes.holes.map(h=>h.getPoints());
   assert.ok(holes.length>0);
   const largest=holes.sort((a,b)=>Math.abs(T.ShapeUtils.area(b))-Math.abs(T.ShapeUtils.area(a)))[0];
   const center=triangleInside(largest);
   const origin=mesh.localToWorld(new T.Vector3(center.x,center.y,1));
   ray.set(origin,normal.clone().negate());ray.far=1.5;
   assert.equal(ray.intersectObject(mesh).length,0,'open counter in '+glyph);
   const source=g.getAttribute('position'),normals=g.getAttribute('normal');
   let seen=false;
   for(let i=0;i<source.count-2&&!seen;i+=3){
    if(normals.getZ(i)<.999)continue;
    const a=new T.Vector3().fromBufferAttribute(source,i),b=new T.Vector3().fromBufferAttribute(source,i+1),c=new T.Vector3().fromBufferAttribute(source,i+2);
    if(new T.Triangle(a,b,c).getArea()<.024)continue;
    const target=mesh.localToWorld(a.add(b).add(c).multiplyScalar(1/3));
    const [x,z]=stationWorld(0,-64),eye=new T.Vector3(x,8.7,z);
    ray.set(eye,target.clone().sub(eye).normalize());ray.far=eye.distanceTo(target)+.15;
    seen=ray.intersectObject(station.root,true)[0]?.object===mesh;
   }
   assert.ok(seen,'unobstructed view of roof sign character '+glyph);
  }
  const facade=station.root.getObjectByName('古城站 · 临广场实拍立面');
  const upper=[],matrix=new T.Matrix4(),position=new T.Vector3();
  facade.traverse(o=>{
   if(!o.isInstancedMesh||o.material.userData.windowBrightness===undefined)return;
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,matrix);position.setFromMatrixPosition(matrix);
    if(Math.abs(position.y-13.55)<.01)upper.push(stationLocal(position.x,position.z)[0]);
   }
  });
  assert.equal(upper.length,10);
  upper.sort((a,b)=>a-b);
  for(let i=1;i<upper.length;i++)assert.ok(Math.abs(upper[i]-upper[i-1]-4.58)<.005);
  const bulbs=facade.getObjectByName('站前多球花灯');
  assert.equal(bulbs.count,21);
  for(const [u,v] of [[27.1,-74.85],[-20.45,-74.85],[-24.8,-89.5]]){
   assert.ok(regionalRoadClear(...stationWorld(u,v),.72));
   assert.ok(stationFacadeLampBlocks(...stationWorld(u,v)));
   assert.equal(stationFacadeLampBlocks(...stationWorld(u+.8,v)),false);
  }
  for(const state of [true,false]){
   station.setNight(state);
   assert.equal(bulbs.material.emissiveIntensity>0,state);
   assert.equal(sign.getObjectByName('站名字 · 平').material.emissiveIntensity>0,state);
  }
  const record=station.root.userData.buildingRecord;
  assert.ok(Math.abs(record.baseElevation+stationSite.height-record.roofElevation)<.01);
  assert.ok(record.roofElevation<new T.Box3().setFromObject(sign).max.y);
 }finally{globalThis.document=prior;}
});

function triangleInside(points){
 let bestArea=0,best;
 for(const indices of T.ShapeUtils.triangulateShape(points,[])){
  const [a,b,c]=indices.map(i=>points[i]);
  const area=Math.abs(T.ShapeUtils.area([a,b,c]));
  if(area>bestArea){bestArea=area;best=a.clone().add(b).add(c).multiplyScalar(1/3);}
 }
 return best;
}
