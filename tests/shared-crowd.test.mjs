import assert from 'node:assert/strict';
import test from 'node:test';
import {streetSchedule} from '../dist/shared-crowd.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {validProfile,shirts,bottoms,avatars,faces,genders,original} from '../dist/profiles.js';

test('residents follow room time across devices, late joins and returns',()=>{
  const first=streetSchedule(citySurfaceRoads),late=streetSchedule(citySurfaceRoads);
  first(-1861.8,133.8,0);
  first(-1400,90,4);
  const normalized=({range,...state})=>state;
  let gestures=0;
  for(const t of [7,22.5,99,789.5,12000]){
    const a=first(-1861.8,133.8,t),b=late(-1860.35,133.8,t);
    const others=new Map(b.map(r=>[r.id,r]));
    assert.ok(a.length>=16);
    assert.equal(new Set(a.map(r=>r.id)).size,a.length);
    const shared=a.filter(r=>others.has(r.id));
    assert.ok(shared.length>=15);
    for(const r of shared){
      assert.deepEqual(normalized(r),normalized(others.get(r.id)));
      if(r.gesture)gestures++;
    }
  }
  assert.ok(gestures>0);
});

test('all garment, expression and avatar indices are checked independently',()=>{
  assert.deepEqual(avatars,['原角色','奶蛙']);
  assert.ok(validProfile(original,0,original,1,0));
  for(const shirt of shirts.keys())for(const face of faces.keys())
    for(const pants of bottoms.keys())for(const avatar of avatars.keys())for(const gender of genders.keys())
      assert.ok(validProfile(shirt,face,pants,avatar,gender));
  for(const [i,options] of [shirts,faces,bottoms,avatars,genders].entries()){
    for(const bad of [null,{},'1',false,-1,1.5,Infinity,options.length]){
      const profile=[0,0,0,0,0];profile[i]=bad;
      assert.ok(!validProfile(...profile));
    }
  }
});

import {createStreetPlans,compilePlan,streetDensity} from '../dist/street-plan.js';
test('Beijing lunch and overnight reduce the shared cast without shifting walkers',()=>{
  const sample=compilePlan(createStreetPlans(citySurfaceRoads)(-1862,134));
  const epoch=h=>Date.UTC(2026,11,24,h-8);
  const at=h=>sample(-1862,134,51,epoch(h));
  const morning=at(8),lunch=at(13),night=at(2);
  assert.ok(morning.length>lunch.length&&lunch.length>night.length);
  for(const p of [...lunch,...night])assert.deepEqual(morning.find(q=>q.id===p.id),p);
  assert.ok(streetDensity(epoch(10))>1&&streetDensity(epoch(12))<1);
  assert.equal(streetDensity(epoch(0)),streetDensity(epoch(24)));
});
import {roomTime} from '../dist/room-time.js';

test('overlapping server plans preserve every common resident even at crowded junctions',()=>{
  const plan=createStreetPlans(citySurfaceRoads);
  const read=(x,z)=>compilePlan(JSON.parse(JSON.stringify(plan(x,z))));
  let peak=0;
  for(const [x,z] of [[1149.5,-2101.9],[-1861.8,133.8],[-1500,98],[0,0]]){
    const u=Math.round(x/24)*24,v=Math.round(z/24)*24;
    const a=read(u,v),b=read(u+24,v+24);
    for(const t of [0,16,87.75,6500]){
      const sort=rows=>rows.sort((m,n)=>m.id.localeCompare(n.id));
      const left=sort(a(u+12,v+12,t)),right=sort(b(u+12,v+12,t));
      assert.deepEqual(left,right);peak=Math.max(left.length,peak);
    }
  }
  assert.ok(peak>=15&&peak<=30,'junctions retain walkers without the old 36+ crowd');
});

test('room clock recovers from slow initial delivery and ignores a stalled pulse',()=>{
  const clock=roomTime();
  clock.begin(30);clock.receive(1010,330);
  assert.equal(clock.due(700),true);clock.receive(1705,710);
  assert.equal(clock.at(800),1800);
  assert.equal(clock.due(1100),true);clock.receive(2105,1950);
  assert.equal(clock.at(2000),3000);
});
