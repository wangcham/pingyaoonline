import test from 'node:test';
import assert from 'node:assert/strict';
// Use the bundled engine even when the local npm cache is empty.
import {register} from 'node:module';
register('../scripts/three-loader.mjs',import.meta.url);
const {Group}=await import('three');
const {createHelicopterFlight}=await import('../dist/helicopter-flight.js');

function airfield(){
  let wall=false;
  const ground=()=>0;
  const pavement=Object.assign(()=>.12,{blocked:()=>false});
  const blocked=(_x,y,z)=>wall&&y<9&&z< -10;
  const flight=createHelicopterFlight({pavement,ground,blocked,min:{x:-120,z:-120},max:{x:120,y:300,z:120}});
  const model=new Group(),spec={limit:32,reverseLimit:9};
  flight.place(model,0);
  function fly(keys,seconds){
    const pressed=new Set(keys);
    for(let i=0;i<Math.round(seconds*60);i++)flight.step(model,1/60,pressed,spec);
  }
  return {flight,model,fly,addWall(){wall=true;}};
}

test('helicopter takes off vertically, hovers, turns in place and lands on its skids',()=>{
  const {flight,model,fly}=airfield();
  const pad=model.position.clone();
  fly(['KeyW','KeyA'],1);
  assert.deepEqual(model.position.toArray(),pad.toArray());
  assert.equal(flight.heading,0);
  fly(['Space'],2);
  assert.ok(flight.airborne&&model.position.y>9);
  fly([],2);
  const hover=model.position.clone();
  fly(['KeyA'],1);
  assert.ok(flight.heading>.7&&model.position.distanceTo(hover)<.01);
  fly(['KeyW'],.75);
  assert.ok(model.position.x< -1&&model.position.z< -1);
  fly(['KeyQ'],6);
  assert.equal(flight.airborne,false);
  assert.equal(flight.speed,0);
  assert.equal(model.position.y,pad.y);
});

test('rotor clearance stops horizontal flight below rooftops and permits crossing above them',()=>{
  const {flight,model,fly,addWall}=airfield();
  addWall();
  assert.ok(!flight.canLand(0,-8,0));
  fly(['Space'],.55);
  fly(['KeyW'],2);
  assert.ok(model.position.z>=-6.53&&flight.airborne);
  fly(['Space'],3);
  fly(['KeyW'],1.6);
  assert.ok(model.position.z< -20);
  fly(['KeyQ'],5);
  assert.ok(flight.airborne&&model.position.y>8);
  flight.returnToLanding(model);
  assert.equal(flight.airborne,false);
  assert.deepEqual(model.position.toArray(),[0,.135,0]);
});
