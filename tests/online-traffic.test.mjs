import test from 'node:test';
import assert from 'node:assert/strict';
import {streetTraffic} from '../dist/bike-traffic.js';
import {citySurfaceRoads as roads} from '../dist/city-extension.js';
import {createStreetPlans,compilePlan} from '../dist/street-plan.js';
import {courses} from '../dist/race-course.js';

test('Wenjing approach, crossing and station loop have sparse shared pedestrians and only occasional bikes',()=>{
  const plan=createStreetPlans(roads),traffic=streetTraffic(roads);
  let walkers=0,bikes=0,samples=0;
  const locations=roads.filter(r=>r[2]==='文景大道').flatMap(r=>r[3]);
  for(const {x,z} of courses[0].points)locations.push([x,z]);
  for(const [x,z] of locations){
    const sample=compilePlan(plan(x,z));
    const neighbor=compilePlan(plan(x+19,z+15));
    for(let t=0;t<420;t+=13){
      const a=sample(x,z,t);
      assert.ok(a.length<=2,'sparse sidewalks at '+x+','+z);
      assert.deepEqual(a,neighbor(x,z,t));
      const vehicles=traffic(x,z,t);
      assert.ok(vehicles.length<=2&&vehicles.every(v=>!v.motor&&v.type<3));
      walkers+=a.length;bikes+=vehicles.length;samples++;
    }
  }
  assert.ok(walkers/samples>=1&&bikes/samples>.3&&bikes/samples<=1.2);
});

test('urban traffic is deterministic across devices, about 3:2, bounded, with walkers on both sides',()=>{
  const traffic=streetTraffic(roads),late=streetTraffic(roads);
  const plan=createStreetPlans(roads);
  const x=-1861.8,z=133.8;
  const sample=compilePlan(plan(x,z));
  let bikes=0,cars=0;
  for(let t=0;t<300;t++){
    const list=traffic(x,z,t);
    assert.deepEqual(list,late(x,z,t));
    assert.ok(list.length<=10);
    for(const v of list)if(v.motor)cars++;else bikes++;
    const walkers=sample(x,z,t);
    assert.ok(walkers.some(r=>r.z>z+4)&&walkers.some(r=>r.z<z-4));
  }
  const ratio=bikes/(bikes+cars);
  assert.ok(ratio>.57&&ratio<.63);
  assert.ok(cars>600&&bikes>900);
  for(const [type,,name,path] of roads){
    if(!name||!['primary','secondary','tertiary'].includes(type))continue;
    for(const [a,b] of path){
      const sample=compilePlan(plan(a,b));
      for(const t of [1,30,60])assert.ok(sample(a,b,t).length<=30,name);
    }
  }
});
