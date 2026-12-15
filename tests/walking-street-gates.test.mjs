import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {walkingGateSites,walkingGateStops,addWalkingStreetGates} from '../dist/walking-street-gates.js';
import {oldTownFrontages,wuTemple} from '../dist/old-town-streets-data.js';
import {clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {schoolWalkPoint} from '../dist/school-crowd.js';

const context=new Proxy({},{get:(target,key)=>target[key]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>context})};
test('four pedestrian gates block the centre but retain both pedestrian gaps and clear frontages',()=>{
  const gates=addWalkingStreetGates(new T.Scene());
  assert.equal(gates.root.children.length,4);
  for(const [i,site] of walkingGateSites.entries()){
    const {world,half,angle,x,z,street}=site;
    const envelope=clearanceRect(x,z,half*2-.18,1.5,angle);
    assert.ok(![...oldTownFrontages,wuTemple].some(p=>clearancePolygonsOverlap(envelope,p.ring)),street);
    const [ex,,ez]=walkingGateStops[i].eye;
    assert.ok(!gates.blocked(ex,1,ez));
    for(const side of [-1,1]){
      for(let u=0;u<site.hinge;u+=.1){
        const [a,b]=world(u*side,0);
        assert.ok(gates.blocked(a,1,b),street);
      }
      for(let v=-1;v<=1;v+=.1)for(const radius of [-.32,0,.32]){
        const [a,b]=world((half-.85)*side+radius,v);
        assert.ok(!gates.blocked(a,1,b),street);
      }
    }
  }
});
test('West Street shuttle opens both leaves and the barrier closes behind it',()=>{
  const gates=addWalkingStreetGates(new T.Scene());
  const {x,z}=walkingGateSites.find(g=>g.street==='西大街');
  const eye={x,z},cars={position:{x,z},driving:true,spec:{id:'ebike'}};
  gates.update(eye,cars,1);assert.ok(gates.blocked(x,1,z));
  cars.spec.id='cart';gates.update(eye,cars,1);
  assert.ok(!gates.blocked(x,1,z));
  cars.position.x+=30;gates.update(eye,cars,1);
  assert.ok(gates.blocked(x,1,z));
});
test('West Street admits a sedan for the three-stop challenge and closes after it leaves',()=>{
  const gates=addWalkingStreetGates(new T.Scene());
  const {x,z}=walkingGateSites.find(g=>g.street==='西大街');
  const car={position:{x:x-12,z},driving:true,spec:{id:'sedan'}};
  gates.update({x,z},car,1);
  assert.ok(gates.blocked(x,1,z,'sedan'));
  gates.update({x,z},car,1,true);
  assert.ok(!gates.blocked(x,1,z,'sedan'));
  car.position.x=x+30;
  gates.update({x,z},car,1,true);
  assert.ok(gates.blocked(x,1,z,'sedan'));
});
test('second school routes round both ends of the name stone and gradually return to the entrance',()=>{
  for(const side of [-1,1]){
    let prev;
    for(let i=0;i<=280;i++){
      const [x,z,yaw]=schoolWalkPoint(1,side,i/10);
      const dx=x+1858-1.2,dz=z-165;
      const u=dx*Math.cos(.108)-dz*Math.sin(.108),v=dz*Math.cos(.108)+dx*Math.sin(.108);
      if(v> -2&&v<1)assert.ok(-side*u>7);
      if(prev){
        const step=Math.hypot(x-prev.x,z-prev.z);
        assert.ok(step>.099&&step<.101);
        assert.ok(Math.abs(yaw-prev.yaw)<.06);
      }
      prev={x,z,yaw};
    }
  }
});
