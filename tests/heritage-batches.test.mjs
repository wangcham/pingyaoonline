import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createArchitecture} from '../dist/landmarks/architecture.js';

test('heritage batches preserve transformed vertices, pigments and both UV modes through growth',()=>{
  const finish=new T.MeshStandardMaterial({vertexColors:true});
  const pigment=new T.Color(0x764327);
  const builder=createArchitecture({wood:finish},{basePigments:{wood:pigment}});
  const box=new T.BoxGeometry(),panel=new T.PlaneGeometry().toNonIndexed();
  panel.setAttribute('color',new T.Float32BufferAttribute(
    Array.from({length:18},(_,i)=>i/18),3));
  const expected={position:[],normal:[],uv:[],color:[]};
  for(let j=0;j<58;j++){
    const keepUV=j%3===0,source=keepUV?panel:box;
    const position=[2301.238+j,3.28,-407.61],scale=[3.1,2.82,.165],yaw=j*.19;
    builder.add(source,'wood',position,scale,yaw,false,keepUV);
    const transform=new T.Object3D();
    transform.position.set(...position);transform.scale.set(...scale);
    transform.rotation.set(0,yaw,0);transform.updateMatrix();
    const copy=source.index?source.toNonIndexed():source.clone();
    copy.applyMatrix4(transform.matrix);
    const {position:p,normal:n,uv,color}=copy.attributes;
    expected.position.push(...p.array);expected.normal.push(...n.array);
    for(let i=0;i<p.count;i++){
      expected.color.push(...(color?[color.getX(i),color.getY(i),color.getZ(i)]:pigment.toArray()));
      if(keepUV)expected.uv.push(uv.getX(i),uv.getY(i));
      else expected.uv.push((Math.abs(n.getX(i))>.7?p.getZ(i):p.getX(i))/2,
        Math.abs(n.getY(i))>.7?p.getZ(i):p.getY(i));
    }
    copy.dispose();
  }
  const root=builder.finish(),mesh=root.children.find(o=>o.isMesh);
  for(const [attr,values] of Object.entries(expected)){
    assert.deepEqual(mesh.geometry.attributes[attr].array,new Float32Array(values),attr);
  }
  mesh.geometry.dispose();finish.dispose();panel.dispose();box.dispose();
});
