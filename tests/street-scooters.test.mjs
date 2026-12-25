import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addParkedScooters} from '../dist/street-scooters.js';
import {indexBikeParking} from '../dist/bike-parking.js';

test('parking blocks preserve every scooter, both wheels and the original take/return bindings',()=>{
  const previous=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
  try{
    const rows=[-176.1,180,-177,10,175.95].map((u,i)=>({u,v:i*5,angle:i*.4,detail:true,cover:'#564321'}));
    const snapshot=meshes=>{
      const all=[];
      for(const mesh of meshes){
        for(let i=0;i<mesh.count;i++){
          const matrix=new T.Matrix4(),color=new T.Color();
          mesh.getMatrixAt(i,matrix);mesh.getColorAt(i,color);
          if(matrix.elements[13]!==-500)all.push([mesh.name,...matrix.elements,...color.toArray()].join('/'));
        }
      }
      return all.sort();
    };
    const parking=size=>{
      const scene=new T.Scene(),model=addParkedScooters(scene,rows,()=>.214,size);
      const {nearest}=indexBikeParking(scene);
      const slots=rows.map(({u,v})=>nearest(new T.Vector3(u,1,v)).slot);
      return {model,slots,read:()=>snapshot(model.meshes)};
    };
    const single=parking(0),blocks=parking(176);
    const wheels=blocks.model.meshes.filter(m=>m.name.endsWith('-wheel'));
    assert.ok(wheels.length>1&&wheels.every(m=>m.count%2===0));
    assert.deepEqual(blocks.slots.map(s=>s.number),single.slots.map(s=>s.number));
    const original=single.read();
    assert.deepEqual(blocks.read(),original);
    for(let i=0;i<rows.length;i++){
      for(const site of [single,blocks])site.slots[i].setTaken(true);
      assert.deepEqual(blocks.read(),single.read());
      assert.ok(blocks.read().length<original.length);
      for(const site of [single,blocks])site.slots[i].setTaken(false);
      assert.deepEqual(blocks.read(),original);
    }
    single.model.dispose();blocks.model.dispose();
  }finally{
    if(previous===undefined)delete globalThis.document;
    else globalThis.document=previous;
  }
});
