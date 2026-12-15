import test from 'node:test';
import assert from 'node:assert/strict';
import {indexRadarBuildings,streetPopulation,pedestrianImpact,pedestrianFallPose,localMapPoint} from '../dist/street-life-rules.js';
test('radar centres actor and rotates forward upward',()=>{
 for(const h of [0,.8,Math.PI,-2]){
  const o={x:125,z:-300};assert.deepEqual(localMapPoint(o.x,o.z,o,h,.7),[80,80]);
  const p=localMapPoint(o.x-Math.sin(h)*10,o.z-Math.cos(h)*10,o,h,1);
  assert.ok(Math.abs(p[0]-80)<1e-9&&Math.abs(p[1]-70)<1e-9);
 }
});
test('swept impact catches fast crossings, excludes pavement and overhead vehicles',()=>{
 const a={x:0,y:0,z:10},b={x:0,y:0,z:-10};
 assert.equal(pedestrianImpact({x:0,y:0,z:0},a,b,0),true);
 assert.equal(pedestrianImpact({x:4,y:0,z:0},a,b,0),false);
 assert.equal(pedestrianImpact({x:0,y:5,z:0},a,b,0),false);
});
test('knockdown holds then recovers',()=>{
 assert.equal(pedestrianFallPose(0),0);
 assert.equal(pedestrianFallPose(.35),pedestrianFallPose(2.4));
 assert.ok(pedestrianFallPose(3)<pedestrianFallPose(2.4));
 assert.ok(pedestrianFallPose(3.8)<1e-14);
});
test('population peaks at noon and evening; nights quiet',()=>{
 assert.ok(streetPopulation(720).walkers>streetPopulation(120).walkers);
 assert.ok(streetPopulation(1080).traffic>streetPopulation(840).traffic);
});

test('radar shows buildings across cell boundaries once, including rotated corners and long roofs',()=>{
  const corner=[[145,0],[154,0],[145,6]],far=[[250,4],[270,4],[255,10]];
  const span=[[-400,-10],[10,0],[10,2],[-400,5]];
  const visit=indexRadarBuildings([[corner],[corner],[far],[span],[null],[]]);
  for(const scale of [.40,.72]){
    const rings=[];
    visit({x:0,z:0},scale,r=>rings.push(r));
    assert.equal(rings.length,scale===.40?3:2);
    assert.ok(rings.includes(span)&&rings.includes(corner));
    assert.equal(rings.includes(far),scale===.4);
  }
});
