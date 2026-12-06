// Run with scripts/three-loader.mjs. Verify rendered geometry, not only descriptors.
import assert from 'node:assert/strict';
import * as T from 'three';
import {mapData} from '../dist/map-data.js';
import {pointInRing} from '../dist/geography.js';
import {moatGroundOffset} from '../dist/moat-data.js';
import {createHeritageMaterials} from '../dist/landmarks/architecture.js';
import {cityCornerTowerStops,createPingyaoCityWall} from '../dist/landmarks/PingyaoCityWall.js';
const context=new Proxy({},{get:()=>()=>{}});
globalThis.document={createElement:()=>({getContext:()=>context})};
const materials=createHeritageMaterials(),root=createPingyaoCityWall(materials);
root.updateMatrixWorld(true);
const {corners}=root.userData.wallSurvey;
assert.deepEqual(corners.map(t=>t.name),['霞叠楼','栖月楼','瑞霭楼','凝秀楼']);
assert.equal(new Set(cityCornerTowerStops.map(p=>p.id)).size,8);
assert.equal(corners.filter(t=>t.waistRoof==='porch').length,1);
let triangles=0,meshes=0;
root.traverse(o=>{
 if(!o.isMesh)return;
 meshes++;triangles+=o.geometry.attributes.position.count/3;
 for(const key of ['position','normal'])assert.ok(o.geometry.attributes[key].array.every(Number.isFinite));
});
assert.ok(triangles<410000&&meshes<=16,'keep four corners in the wall’s shared render batches');
function cast(p,q){
 const delta=q.clone().sub(p);
 return new T.Raycaster(p,delta.clone().normalize(),0,delta.length()+.001).intersectObject(root,true);
}
for(const t of corners){
 const {x,z,yaw,radius,windowY,first,last}=t,c=Math.cos(yaw),s=Math.sin(yaw);
 const local=(u,y,v)=>new T.Vector3(x+u*c+v*s,y,z-u*s+v*c);
 assert.ok(pointInRing(x,z,mapData.wall.slice(first,last+1)),t.name+' is within the mapped bastion');
 for(let face=0;face<4;face++){
  const u=Math.sin(face*Math.PI/2),v=Math.cos(face*Math.PI/2);
  const across=(dy,off)=>cast(local(u*4+v*off,windowY+dy,v*4-u*off),local(v*off,windowY+dy,-u*off));
  assert.equal(across(0,0).length,0,t.name+' round opening must be hollow');
  assert.equal(across(.48*radius,.48*radius).length,0);
  assert.ok(across(.85*radius,.85*radius).length>0,t.name+' masonry must remain outside the circular reveal');
  const hit=cast(local(3*u,12,3*v),local(3*u,10.4,3*v))[0];
  assert.ok(hit&&hit.point.y>=10.49,t.name+' perimeter walk has a continuous deck');
  if(face!==0)assert.equal(hit.object.material,materials.paving,t.name+' deck has a brick wearing surface');
 }
 const [a,b]=cityCornerTowerStops.filter(p=>p.id.startsWith('corner-'+t.id));
 assert.equal(moatGroundOffset(b.eye[0],b.eye[2]),0,t.name+' exterior stop must be on dry ground');
 for(const view of [a,b]){
  // Probe the jambs rather than the hollow centre of the round openings.
  const eye=new T.Vector3(...view.eye);
  const visible=[[-1.32,0],[1.32,0],[0,-1.32],[0,1.32]].some(([u,v])=>{
   const hit=cast(eye,local(u,17.42,v))[0];
   return hit&&Math.hypot(hit.point.x-x,hit.point.z-z)<4;
  });
  assert.ok(visible,t.name+' view blocked by foreground wall');
 }
 assert.ok(cast(local(0,26,0),local(0,19,0))[0].point.y>20.5,t.name+' central ridge present');
}
root.traverse(o=>o.geometry?.dispose());
const textures=new Set();
for(const m of Object.values(materials)){if(m.map)textures.add(m.map);m.dispose();}
textures.forEach(t=>t.dispose());
console.log({corners:corners.length,openings:corners.length*4,stops:cityCornerTowerStops.length,triangles,meshes});
