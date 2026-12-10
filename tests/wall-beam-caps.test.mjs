import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createArchitecture} from '../dist/landmarks/architecture.js';

test('wall beam end caps preserve filled faces, side normals and both UV projections',()=>{
 const material=new T.MeshBasicMaterial();
 function pair(shape,localUV){
  return [false,true].map(compactCaps=>{
   const a=createArchitecture({wood:material},{compactCaps});
   a.add(shape,'wood',[0,0,0],[1,1,1],0,false,localUV);
   const root=a.finish();root.updateMatrixWorld(true);return root.children[1];
  });
 }
 const V=(...v)=>new T.Vector3(...v),axis=V(1,2,3).normalize(),turn=new T.Quaternion().setFromUnitVectors(V(0,1,0),axis);
 for(const segments of [4,10])for(const localUV of [false,true]){
  const shape=new T.CylinderGeometry(.44,.50,1.2,segments);shape.applyQuaternion(turn);
  const meshes=pair(shape,localUV);
  assert.equal(meshes[0].geometry.attributes.position.count-meshes[1].geometry.attributes.position.count,12);
  function hits(x,y,z,dx,dy,dz){
   const ray=new T.Raycaster(V(x,y,z).applyQuaternion(turn),V(dx,dy,dz).normalize().applyQuaternion(turn));
   const [before,after]=meshes.map(o=>ray.intersectObject(o)[0]);
   assert.equal(Boolean(before),Boolean(after));
   if(before){
    assert.ok(before.point.distanceTo(after.point)<.000002);
    assert.ok(before.normal.distanceTo(after.normal)<.000002);
    assert.ok(before.uv.distanceTo(after.uv)<.000002);
   }
   return Boolean(before);
  }
  for(const side of [-1,1]){
   for(const [x,z] of [[.011,.019],[.078,.070],[-.229,.071],[-.013,-.359]])assert.ok(hits(x,side*2,z,0,-side,0));
   assert.equal(hits(.56,side*2,.01,0,-side,0),false);
  }
  assert.ok(hits(2,.127,.013,-1,0,0));
  for(const m of meshes)m.geometry.dispose();
  shape.dispose();
 }
 for(const args of [[.5,.5,1,8,1,true],[.5,.5,1,8,1,false,.4,Math.PI]]){
  const g=new T.CylinderGeometry(...args),[a,b]=pair(g,true);
  for(const key of ['position','normal','uv'])assert.deepEqual(a.geometry.attributes[key].array,b.geometry.attributes[key].array);
  a.geometry.dispose();b.geometry.dispose();g.dispose();
 }
 material.dispose();
});
