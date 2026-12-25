import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {createMeadowBatch,landRandom} from '../dist/meadow.js';

test('streamed meadows retain the seeded grass transforms, colours and independent tile buffers',()=>{
  const batch=createMeadowBatch(),rand=landRandom(7,9);
  const palette=['#85b449','#68983d','#9db753','#608f41','#82ac58'];
  const tiles=[];
  for(const count of [2,4096,0,257]){
    const root=new T.Group(),instances=[];
    for(let i=0;i<count;i++){
      const x=rand()*200-100,y=-.135,z=rand()*300,w=.66+rand()*.6,h=.28+rand()*.58,a=rand()*6.28;
      batch.add(x,y,z,w,h,a);
      instances.push(new T.Matrix4().makeRotationY(a).scale(new T.Vector3(w,h,w)).setPosition(x,y,z));
    }
    batch.finish(root);
    assert.equal(root.children.length,Number(count>0));
    if(count)tiles.push([root.children[0],instances]);
  }
  for(const [mesh,instances] of tiles){
    assert.equal(mesh.count,instances.length);
    for(const [i,matrix] of instances.entries()){
      assert.deepEqual(mesh.instanceMatrix.array.subarray(i*16,i*16+16),new Float32Array(matrix.elements));
      assert.deepEqual(mesh.instanceColor.array.subarray(i*3,i*3+3),new Float32Array(new T.Color(palette[i%5]).toArray()));
    }
  }
});
