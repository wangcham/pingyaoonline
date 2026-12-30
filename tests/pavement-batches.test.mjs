import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {createPavementSampler} from '../dist/street-character.js';

function makeStrip(indexed){
  const box=new T.BoxGeometry(2,.25,2),positions=[],indices=[];
  const point=new T.Vector3();
  for(let i=-47;i<=47;i++){
    const offset=positions.length/3;
    for(let j=0;j<box.attributes.position.count;j++){
      point.fromBufferAttribute(box.attributes.position,j);
      positions.push(point.x+i*3,(point.y+.125)*(i%4===0?5:1),point.z);
    }
    for(const k of box.index.array)indices.push(offset+k);
  }
  const strip=new T.BufferGeometry();
  strip.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  strip.setIndex(indices);
  return indexed?strip:strip.toNonIndexed();
}

function makeSampler(geometry,stairs){
  const scene=new T.Scene(),root=new T.Group(),mesh=new T.Mesh(geometry,new T.MeshBasicMaterial());
  mesh.userData.walkableStairs=stairs;
  mesh.position.set(3,0,-7);mesh.rotation.y=-.27;
  root.position.set(45,0,-47);root.scale.set(1.8,1,.63);root.rotation.y=.9;
  root.add(mesh);scene.add(root);
  return {mesh,sample:createPavementSampler(scene,()=>0)};
}

test('mirrored, rotated and sheared fixtures keep the exact Three.js obstacle edges',()=>{
  const scene=new T.Scene(),group=new T.Group(),geometry=new T.BoxGeometry(1.5,1.1,.35);
  geometry.translate(.19,.17,-.22);geometry.computeBoundingBox();
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial());
  scene.add(group);group.add(mesh);
  group.position.set(-1875,.4,128.7);
  group.scale.set(-1.24,1.1,.8);
  group.rotation.y=.21;
  mesh.matrixAutoUpdate=false;
  const sample=createPavementSampler(scene,()=>0),center=new T.Vector3();
  for(const angle of [0,.31,-1.22,Math.PI/2,2.71]){
    mesh.matrix.makeRotationFromEuler(new T.Euler(.18,angle,.29));
    mesh.matrix.multiply(new T.Matrix4().makeShear(.24,-.17,.34,0,.15,-.17));
    mesh.updateWorldMatrix(true,false);
    const box=geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    box.getCenter(center);
    sample.invalidateObject(mesh);
    assert.ok(sample.blocked(center.x,center.z,0,0));
    for(const axis of ['x','z'])for(const sign of [-1,1]){
      const point=center.clone();
      point[axis]=sign<0?box.min[axis]:box.max[axis];
      assert.equal(sample.blocked(point.x,point.z,0,0),false);
      point[axis]-=sign*1e-8;
      assert.equal(sample.blocked(point.x,point.z,0,0),true);
    }
  }
});

for(const indexed of [true,false])for(const stairs of [false,true]){
  test(`large pavement matches the full triangle scan, indexed=${indexed}, stairs=${stairs}`,()=>{
    const geometry=makeStrip(indexed),dynamic=geometry.clone();
    dynamic.attributes.position.setUsage(T.DynamicDrawUsage);
    const {mesh,sample}=makeSampler(geometry,stairs);
    const full=makeSampler(dynamic,stairs).sample;
    let edges=0,steps=0;
    for(const i of [-47,-33,-8,0,8,19,46,47,-46]){
      const center=mesh.localToWorld(new T.Vector3(i*3,0,0));
      for(const get of [sample,full])get.prepare(center.x,center.z,8);
      for(const dx of [-1,0,.25,1,1.5]){
        const {x,z}=mesh.localToWorld(new T.Vector3(i*3+dx,0,.4));
        const read=get=>[get(x,z,0),get.stepHeight(x,z,0),get.blocked(x,z,0),get.carEdges(x,z,0)];
        const actual=read(sample);
        assert.deepEqual(actual,read(full));
        edges+=actual[3].length;
        if(actual[0]>.2)steps++;
      }
    }
    assert.ok(edges>0&&steps>0);
  });
}

test('rebuild local bounds after position edits or a changed index, including the last partial batch',()=>{
  const geometry=makeStrip(true),{mesh,sample}=makeSampler(geometry,false);
  const initial=mesh.localToWorld(new T.Vector3(3,0,0));
  assert.equal(sample(initial.x,initial.z),.25);
  const {x,z}=mesh.localToWorld(new T.Vector3(60,0,8));
  assert.equal(sample(x,z),0);
  const position=geometry.attributes.position;
  const start=position.count-24;
  for(let i=start;i<position.count;i++){
    position.setXYZ(i,position.getX(i)-81,position.getY(i),position.getZ(i)+8);
  }
  position.needsUpdate=true;geometry.computeBoundingBox();sample.invalidate();
  assert.equal(sample(x,z),.25);
  const index=geometry.index;
  const last=index.count-36;
  for(let i=0;i<36;i++){
    const a=index.getX(i);
    index.setX(i,index.getX(last+i));index.setX(last+i,a);
  }
  index.needsUpdate=true;sample.invalidate();
  assert.equal(sample(x,z),.25);
});

test('walking probes use the rotated rail itself and leave low curbs, overhead beams and openings clear',()=>{
  const scene=new T.Scene(),mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),3);
  const matrix=new T.Matrix4();
  mesh.setMatrixAt(0,matrix.makeScale(24,.04,.035).setPosition(0,1.08,0));
  mesh.setMatrixAt(1,matrix.makeScale(30,.25,.1).setPosition(0,.125,0));
  mesh.setMatrixAt(2,matrix.makeScale(30,.6,.1).setPosition(0,2.4,0));
  mesh.rotation.y=.7;
  scene.add(mesh);
  const sample=createPavementSampler(scene,()=>0);
  const point=(x,z)=>mesh.localToWorld(new T.Vector3(x,0,z));
  const hits=(a,b)=>sample.blocksStep(a,b.x,b.z,0);
  assert.ok(hits(point(0,-.35),point(.08,-.24)));
  assert.ok(hits(point(0,.05),point(0,-.08)));
  assert.ok(!hits(point(0,.1),point(0,.2)));
  assert.ok(!hits(point(13,.05),point(13,-.08)));
});

test('a tall batched wall blocks steps across the full span between distant mesh vertices',()=>{
  const scene=new T.Scene(),mesh=new T.Mesh(new T.PlaneGeometry(60,10),new T.MeshBasicMaterial());
  mesh.position.y=5;
  scene.add(mesh);
  const sample=createPavementSampler(scene,()=>0);
  for(const x of [-27,-15,0,15,27]){
    assert.ok(sample.blocksStep({x,z:.33},x,.21,0),'solid wall at '+x);
    assert.ok(!sample.blocksStep({x,z:.21},x+.1,.21,0),'walk along wall at '+x);
  }
});
