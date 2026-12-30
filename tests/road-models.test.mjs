import test from 'node:test';
import assert from 'node:assert/strict';
import {Color,Group,Vector3} from 'three';
import {vehicles,paints} from '../dist/fleet.js';
import {roadModel} from '../dist/road-models.js';
import {makeVehicle} from '../dist/showroom.js';
import {isBike,peerVehicle} from '../dist/garage.js';

const plateDocument={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
test('the cargo trike rests on one front tyre and two rolling hubs under the bed',()=>{
  globalThis.document=plateDocument;
  try{
    const model=makeVehicle('trike',4);
    const rear=model.root.getObjectByName('ebike-rear-wheel');
    const right=model.root.getObjectByName('trike-right-wheel');
    assert.ok(right);
    assert.equal(right.position.x,-rear.position.x);
    assert.ok(right.position.x>.4&&right.position.x<.5);
    assert.equal(right.position.z,rear.position.z);
    assert.ok(right.position.z>1.2&&right.position.z<1.5);
    assert.equal(right.position.y,.222);
    model.update(6,.15,false,.1,false);
    assert.equal(rear.rotation.x,right.rotation.x);
    assert.ok(right.rotation.x<0);
    assert.ok(!makeVehicle('ebike').root.getObjectByName('trike-right-wheel'));
  }finally{delete globalThis.document;}
});

test('peer wheels follow signed travel and turn without affecting a second identical vehicle',()=>{
  try{
    for(const {id,category} of vehicles){
      if(id==='helicopter')continue;
      if(isBike(id))globalThis.document=plateDocument;
      else delete globalThis.document;
      const make=()=>peerVehicle(id,isBike(id)?{root:new Group(),update(){}}:null,4);
      const first=make(),parked=make();
      const wheels=rig=>{
        const all=[];
        rig.root.traverse(p=>{
          if(p.name.endsWith(' · 轮组')||['ebike-front-wheel','ebike-rear-wheel','trike-right-wheel'].includes(p.name))all.push(p);
        });
        return all;
      };
      const moving=wheels(first);
      assert.equal(moving.length,id==='trike'?3:isBike(id)?2:4,id);
      const origin=new Vector3();
      first.root.position.z=-1;
      first.roll(origin,0);
      const radius=isBike(id)?category==='自行车'?.332:.222:moving[0].parent.position.y;
      assert.ok(moving.every(w=>Math.abs(w.rotation.x+1/radius)<1e-6),id);
      first.root.position.z=1;
      first.roll(origin,0);
      assert.ok(moving.every(w=>Math.abs(w.rotation.x)<1e-6),id);
      first.root.position.z=-1;first.root.rotation.y=.1;
      first.roll(origin,0);
      assert.equal(moving.filter(w=>w.parent.rotation.y>0&&w.parent!==first.root).length,isBike(id)?1:2,id);
      assert.ok(wheels(parked).every(w=>w.rotation.x===0&&w.parent.rotation.y===0),id);
    }
  }finally{delete globalThis.document;}
});

test('all showroom cars have distinct bodies, the selected paint and four working wheels',()=>{
  const dimensions=new Set();
  for(const car of vehicles.filter(v=>v.category==='汽车')){
    const paint=paints[4][1],color=new Color(paint);
    const model=roadModel(car.id,paint);
    assert.equal(model.halfWidth,car.width,car.id);
    assert.equal(model.halfLength,car.front,car.id);
    assert.equal(model.halfLength,car.rear,car.id);
    dimensions.add([model.halfWidth,model.halfLength].join(','));
    let painted=false;
    const wheels=[],seen=new Set();
    model.root.traverseVisible(part=>{
      if(part.name.endsWith(' · 轮组'))wheels.push(part);
      if(!part.isMesh||seen.has(part.geometry))return;
      seen.add(part.geometry);
      const {position,normal,color:tint}=part.geometry.attributes;
      assert.ok(position.array.every(Number.isFinite),car.id);
      assert.ok(normal.array.every(Number.isFinite),car.id);
      if(!part.material.userData.clearcoat||!tint)return;
      for(let i=0;i<tint.count;i++){
        if(Math.abs(tint.getX(i)-color.r)+Math.abs(tint.getY(i)-color.g)+Math.abs(tint.getZ(i)-color.b)<1e-5){
          painted=true;break;
        }
      }
    });
    assert.ok(painted,car.id);
    assert.equal(wheels.length,4,car.id);
    model.update(5,.21,false,.1,true);
    assert.ok(wheels.every(w=>w.rotation.x<0),car.id);
    assert.equal(wheels.filter(w=>w.parent.rotation.y!==0).length,2,car.id);
  }
  assert.equal(dimensions.size,8);
});
