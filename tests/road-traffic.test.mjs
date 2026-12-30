import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,PerspectiveCamera,Vector3} from 'three';
import {createDriving,findVehicle} from '../dist/driving.js';
import {cruise,driveInput,advance,tripState,strike,dispatch} from '../server/taxi.mjs';
import {snapshot,restore} from '../server/progress.mjs';
import {roadRoom} from '../server/road-traffic.mjs';
import {worldFeed} from '../server/world.mjs';
import {createRaces} from '../server/races.mjs';
import {assembly} from '../dist/race-course.js';
import {createFlow,signalGap,trafficProfile,vehicleType,approachGap} from '../server/traffic-flow.mjs';
import {tileAt} from '../dist/tile-grid.js';
import {collisionLoss,condition} from '../dist/vehicle-condition.js';
import {riderRoads} from '../dist/traffic-lanes.js';
import {trafficFrames,createOnlineTraffic,createBikeTraffic} from '../dist/bike-traffic.js';
import {roadFeedback} from '../dist/road-feedback.js';
import {roadModel} from '../dist/road-models.js';
import {buildingCheck} from '../server/blocks.mjs';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {stops} from '../dist/street-games.js';

const morning=Date.parse('2026-12-28T07:30:00+08:00'),empty=()=>false;
function rng(seed=23){return ()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;}
const car=()=>cruise({vehicle:'sedan'},[-1875,2.2,134,0],0);
const eye=(x,z)=>({x,z,dx:0,dz:1,width:.35,rear:.35,speed:0,pedestrian:true});
test('offline bicycle can still take damage below the severe speed cap and be replaced',()=>{
  const scene=new Scene(),ground=()=>0;
  const drive=createDriving({scene,roads:[],camera:new PerspectiveCamera(),pavement:ground,ground,
    min:{x:-100,z:-100},max:{x:100,z:100},blocked:(x,y,z)=>z<=-15});
  const spawn=()=>drive.spawn(findVehicle('bicycle'),new Vector3(),0,false);
  assert.ok(spawn()&&drive.enter());
  const forward=new Set(['KeyW']),back=new Set(['KeyS']);
  let hits=0;
  while(!drive.destroyed&&hits<100){
    const before=drive.health;
    for(let i=0;i<300&&drive.health===before;i++)drive.update(.1,forward,false);
    assert.ok(drive.health<before,'no damage at '+before+'%');
    hits++;
    if(!drive.destroyed)for(let i=0;i<100;i++)drive.update(.1,back,false);
  }
  assert.ok(drive.destroyed);drive.park();assert.equal(drive.enter(),false);
  assert.ok(spawn());assert.equal(drive.health,100);
});
test('rain and snow increase stopping distance, reduce steering and retain reverse control',()=>{
  function stop(mode){
    const t=car();t.speed=12;
    for(let now=50;now<3000&&t.speed>0;now+=50){
      driveInput(t,[-1,0],now);advance(t,now,empty,{mode});
    }
    assert.ok(t.speed<=0&&t.speed>-.51);
    const turn=car();turn.speed=9;driveInput(turn,[1,1],50);advance(turn,50,empty,mode);
    return [134-t.z,Math.abs(turn.angle)];
  }
  const dry=stop('clear'),rain=stop('rain'),snow=stop('snow');
  assert.ok(dry[0]<rain[0]&&rain[0]<snow[0]&&snow[0]<dry[0]*1.4);
  assert.ok(dry[1]>rain[1]&&rain[1]>snow[1]);
});
test('braking never reverses in the stop tick and distance is independent of server tick length',()=>{
  for(const [mode,traction] of [['clear',1],['rain',.89],['storm',.83],['snow',.76]]){
    for(const dt of [33,50,97])for(const speed of [11.7,-4.2]){
      const t=car(),dir=Math.sign(speed);
      t.speed=speed;
      let now=0;
      while(t.speed*dir>0&&now<3000){
        now+=dt;driveInput(t,[-dir,0],now);advance(t,now,empty,{mode});
      }
      assert.equal(t.speed,0);
      assert.ok(t.braking);
      assert.ok(Math.abs(134-t.z-dir*speed**2/(20*traction))<1e-8,mode+' '+dt+'ms');
      advance(t,now+dt,empty,{mode});
      assert.ok(!t.braking&&t.speed*dir<0,'held input can reverse after stopping');
    }
  }
});
test('impact direction, target, pressure, damage stages, saved wreck and free replacement',()=>{
  assert.equal(collisionLoss(1,1),0);
  assert.ok(collisionLoss(15,1)>collisionLoss(15,.32));
  assert.ok(collisionLoss(15,1,'wall')>collisionLoss(15,1,'vehicle'));
  assert.ok(collisionLoss(15,1,'vehicle')>collisionLoss(15,1,'bike'));
  assert.equal(new Set([100,95,66,30,10,0].map(condition)).size,6);
  const t=car();t.speed=14;
  driveInput(t,[1,0],50);advance(t,50,(x,z)=>z<131.8);
  assert.ok(t.health<100&&t.health>0);const h=t.health;
  for(let i=2;i<40;i++){driveInput(t,[1,0],i*50);advance(t,i*50,(x,z)=>z<131.8);}
  assert.equal(t.health,h);
  t.health=15;
  for(let i=40;i<160;i++){driveInput(t,[1,0],i*50);advance(t,i*50);}
  assert.ok(t.speed>3&&t.speed<=15*.46);
  strike(t,9000,{speed:16});assert.equal(t.health,0);
  const p={vehicle:'sedan',pose:tripState(t).pose,trip:t},state=snapshot(p,9000);
  const again={vehicle:'sedan'};
  assert.ok(restore(again,state,0,empty));assert.equal(again.trip.health,0);
  driveInput(again.trip,[1,1],100);advance(again.trip,100);
  assert.equal(again.trip.speed,0);
  assert.equal(cruise(again,p.pose,100).health,100);
});
test('reconnect retains the dent location without replaying a collision or carrying over cooldown',()=>{
  const trip=car();
  assert.ok(strike(trip,50000,{speed:10,side:-1,end:1}));
  const saved=JSON.parse(JSON.stringify(snapshot({trip,pose:tripState(trip).pose},50000)));
  const p={vehicle:'sedan'};
  assert.ok(restore(p,saved,0,empty));
  const state=tripState(p.trip);
  assert.deepEqual(state.impact,{side:-1,end:1});
  assert.equal(state.health,trip.health);
  const scene=new Scene(),model=roadModel('sedan');
  scene.add(model.root);
  const feedback=roadFeedback(model,'sedan');
  feedback.update(.05,state,{lights:false},.05);
  assert.ok(scene.getObjectByName('车辆撞击效果').children.every(o=>!o.visible));
  feedback.dispose();
  assert.ok(strike(p.trip,100,{speed:8}),'new collision belongs to the new room clock');
  saved.ride.dent=[9,999];
  assert.ok(restore(p,saved,0,empty));assert.equal(p.trip.impact,undefined);
});
test('wreck ends delivery before it can be credited or block dismount',()=>{
  const t=dispatch({vehicle:'sedan',offer:{id:'a',to:stops[0].id}},'a',0);
  strike(t,10,{speed:28});assert.equal(t.status,'roaming');
  assert.equal(t.job,undefined);assert.equal(tripState(t).order,undefined);
  assert.equal(advance(t,700000),false);
});
test('shared survey nodes connect, isolated crossings do not, signals use room seconds and heading',()=>{
  const roads=[['primary',12,'东西',[[-2600,300],[-2500,300],[-2400,300]]],
    ['secondary',10,'南北',[[-2500,200],[-2500,300],[-2500,400]]]];
  const grid=riderRoads(roads,true);
  const entry=grid.at(-2510,300).find(e=>e.route.motor&&e.line.dx>.9&&e.index===0);
  assert.equal(entry.next.length,3);
  assert.ok(entry.next.every(e=>e.line.dx>-.5));
  const v={entry,x:-2512,z:302,dx:1,dz:0,front:2,speed:6};
  const signals=[{x:-2500,z:302,dx:-1,dz:0,axis:0}];
  assert.equal(signalGap(v,signals,12),Infinity);
  assert.equal(signalGap(v,signals,33),7.4);
  assert.equal(signalGap(v,[{...signals[0],dx:1}],33),Infinity);
  const real=buildingCheck().signals(-2082.6,190.894);
  assert.ok(real.some(a=>a.axis===0&&Math.abs(Math.hypot(a.dx,a.dz)-1)<.001));
});
test('signal across a tile boundary controls its full approach, including the shoulder',()=>{
  const v={x:-1830,z:183,dx:1,dz:0,front:2,speed:7,entry:{route:{width:12}}};
  const light={x:-1815,z:186,dx:-1,dz:0,axis:0};
  const key=(x,z)=>tileAt(x,z).join('/');
  const blocked={signals:(x,z)=>key(x,z)===key(light.x,light.z)?[light]:[]};
  assert.notEqual(key(v.x,v.z),key(light.x,light.z));
  assert.equal(approachGap(v,33,blocked),10.4);
  assert.equal(approachGap(v,12,blocked),Infinity);
  light.z=196;
  assert.equal(approachGap(v,33,blocked),Infinity,'parallel street is outside lane width');
});
test('weather outages keep the room clock and wet physics consistent for late arrivals',async()=>{
  let now=0,report;
  const messages=[[],[]],members=messages.map(inbox=>({reply:packet=>inbox.push(packet)}));
  const world=worldFeed(async()=>{if(!report)throw Error('offline');return report;},()=>now,members);
  await world.subscribe(members[0]);
  assert.ok(Number.isFinite(world.at(0)));
  assert.equal(world.weather.source,'fallback');
  assert.equal(trafficProfile(world.at(now),world.weather).grip,1);
  now=30000;
  report={time:morning,observed:morning,mode:'rain',rain:2.3,temperature:9,source:'open-meteo'};
  await world.tick();
  now+=30000;report=undefined;
  await world.tick();
  assert.equal(world.at(now),morning+30000);
  assert.equal(world.weather.source,'cached');
  assert.equal(trafficProfile(world.at(now),world.weather).grip,.89);
  assert.ok(trafficProfile(world.at(now),world.weather).lights);
  now+=500;await world.subscribe(members[1]);
  assert.deepEqual(messages[0].at(-1),messages[1].at(-1));
  now=90000;report={time:morning+60000,mode:'clear',source:'fallback'};
  await world.tick();
  assert.equal(world.weather.rain,2.3);
  assert.equal(world.weather.mode,'rain');
  now=3630000;report=undefined;
  await world.tick();
  assert.equal(world.weather.mode,'clear');
  assert.equal(world.weather.rain,undefined);
  assert.equal(world.at(now),morning+3600000);
  assert.deepEqual(messages[0].at(-1),messages[1].at(-1));
  now+=30000;report={time:NaN,season:'winter'};
  await world.tick();
  assert.ok(Number.isFinite(world.at(now)));
});
test('headlamps follow the current room sunset even when an observation has an older date',()=>{
  const winter=Date.parse('2026-12-28T18:00:00+08:00');
  const summer=Date.parse('2026-06-28T18:00:00+08:00');
  assert.equal(trafficProfile(winter,{mode:'clear',time:summer}).lights,true);
  assert.equal(trafficProfile(summer,{mode:'clear',time:winter}).lights,false);
  assert.equal(trafficProfile(summer+3600000).lights,false);
  assert.equal(trafficProfile(summer,{mode:'fog'}).lights,true);
});
test('traffic adjusts for school rush, weekend, holiday, weather and night',()=>{
  const normal=trafficProfile(morning),night=trafficProfile(morning-6*3600000);
  assert.ok(normal.flow>night.flow&&normal.school>0&&night.lights);
  assert.ok(trafficProfile(morning-86400000).flow<normal.flow);
  assert.ok(trafficProfile(morning,{mode:'storm'}).flow<normal.flow);
  assert.deepEqual(trafficProfile(morning,null),normal);
  const noon=morning+4.5*3600000;
  assert.ok(trafficProfile(noon,{festival:'春节'}).flow>trafficProfile(noon,{festival:''}).flow);
  assert.ok(trafficProfile(Date.parse('2026-10-01T12:00:00+08:00')).flow>
    trafficProfile(Date.parse('2026-09-28T12:00:00+08:00')).flow);
  const types=Array.from({length:1000},(_,n)=>vehicleType(true,n/1000,10));
  assert.equal(types.filter(n=>n===5).length,15);
  assert.equal(new Set(types).size,6);
  assert.equal(new Set(types.map((_,i)=>vehicleType(false,i/1000,10))).size,5);
});
test('shared flow brakes at red, queues, clears on green, turns, stops and expires incidents',()=>{
  const roads=[['primary',13,'东西',[[-2600,300],[-2500,300],[-2400,300]]],
    ['secondary',12,'南北',[[-2500,200],[-2500,300],[-2500,400]]]];
  const signal={x:-2511,z:302,dx:-1,dz:0,axis:0};
  const blocked=Object.assign(()=>false,{signals:()=>[signal]});
  const flow=createFlow(roads,blocked,rng()),p=eye(-2510,325);
  let queued=0,turned=false,stopped=false,released=false;const waiting=new Set();
  for(let i=0;i<=1200;i++){
    const now=32000+i*100;
    flow.tick(now,morning,{},[p]);p.established=true;
    if(!i)flow.incident([...flow.cars][0],now);
    const queue=[];
    for(const v of flow.cars){
      assert.ok(Number.isFinite(v.x+v.z+v.speed+v.yaw));
      if(now<64000&&v.motor&&v.dx>.99&&v.x<signal.x&&v.speed<.1&&v.x>signal.x-50){
        queue.push(v);waiting.add(v.id);
      }
      if(now>64000&&waiting.has(v.id)&&v.x>signal.x)released=true;
      if(v.cut&&Math.abs(v.dx)<.99&&Math.abs(v.dx)>.01)turned=true;
      if(v.depart)stopped=true;
    }
    queued=Math.max(queued,queue.length);
  }
  assert.ok(queued>=2);assert.ok(released);assert.ok(turned);assert.ok(stopped);
  assert.equal(flow.events.length,0);
});
test('a stopped queue restarts in sequence regardless of simulation order',()=>{
  for(const reverse of [false,true]){
    const roads=[['primary',12,'测试路',[[-2700,300],[-2300,300]]]];
    const light={x:-2510,z:302,dx:-1,dz:0,axis:0};
    const blocked=Object.assign(()=>false,{signals:()=>[light]});
    const f=createFlow(roads,blocked,()=>.56),p=eye(-2500,322);
    f.tick(31000,morning,{},[p]);p.established=true;
    const cars=[...f.cars].filter(v=>v.motor&&v.dx>.99).sort((a,b)=>b.x-a.x);
    assert.equal(cars.length,3);
    const order=reverse?cars.slice().reverse():cars,starts=[];
    for(let now=31100;now<=68000;now+=100){
      f.cars.clear();
      for(const v of order)f.cars.add(v);
      f.tick(now,morning,{},[p]);
      cars.forEach((v,i)=>{
        assert.ok(f.cars.has(v));
        if(now===63900)assert.ok(v.queued&&v.speed===0&&v.x+v.front<light.x);
        if(now>=64000&&v.speed>0)starts[i]??=now;
      });
    }
    assert.ok(starts[0]>=64000&&starts[0]<=64700);
    for(let i=1;i<3;i++)assert.ok(starts[i]-starts[i-1]>=300,starts.join(','));
  }
});
test('blocked driver waits for rear traffic and rechecks a late entrant before completing the pass',()=>{
  const roads=[['primary',16,'测试路',[[-2700,300],[-2300,300]]]];
  const f=createFlow(roads,empty,()=>.56),observer=eye(-2500,322);
  f.tick(100,morning,{},[observer]);
  const v=[...f.cars].find(q=>q.motor&&q.dx>.99);
  const parked={x:v.x+v.front+2.95,z:v.z,width:.9,front:2,rear:2,dx:1,dz:0,speed:0};
  const rear={...parked,x:v.x-11,z:v.z+3.2,speed:11};
  observer.established=true;
  let now=100;
  function drive(n,extra=[]){
    for(let i=0;i<n;i++){
      for(const q of f.cars)if(q!==v)f.cars.delete(q);
      f.tick(now+=100,morning,{},[observer],[parked,...extra]);
      assert.ok(f.cars.has(v));
    }
  }
  drive(35,[rear]);assert.equal(v.offset,0);assert.equal(v.speed,0);
  drive(5);assert.ok(v.offset>0&&v.offset<1);
  const firstOffset=v.offset;
  drive(8,[{...rear,x:v.x-7}]);
  assert.ok(v.offset<=firstOffset,'must not continue into a newly occupied lane');
  drive(120);assert.ok(v.x>parked.x+10);assert.equal(v.offset,0);
});
test('a taxi keeps its curb stop and warning lights until the traffic lane is clear',()=>{
  const f=createFlow([['primary',16,'测试路',[[-2700,300],[-2300,300]]]],empty,()=>.2);
  const p=eye(-2500,322);
  let now=100;
  f.tick(now,morning,{},[p]);p.established=true;
  const taxi=[...f.cars].find(v=>v.motor&&v.dx>.99&&v.activity==='出租');
  assert.ok(taxi);
  const laneZ=taxi.z;
  function step(people=[]){
    for(const car of f.cars)if(car!==taxi)f.cars.delete(car);
    f.tick(now+=100,morning,{},[p],people);
    assert.ok(f.cars.has(taxi));
  }
  while(!taxi.depart&&now<20000)step();
  assert.ok(taxi.depart&&taxi.offset>2.5);
  const rear={x:taxi.x-6,z:laneZ,dx:1,dz:0,width:.93,front:2.2,rear:2.2,speed:0,motor:true};
  const depart=taxi.depart;
  while(now<1000*(depart+1))step([rear]);
  assert.equal(taxi.speed,0);
  assert.equal(taxi.activity,'出租');
  assert.ok(taxi.stopLine!==undefined,'the stop flag drives shared warning lamps');
  const parkedX=taxi.x;
  // A stopped NPC with clearance behind the bumper is yielding.
  // It should not prevent the taxi from leaving for the entire timeout.
  const follower={...rear,entry:taxi.entry,wait:2};
  for(let n=0;n<45;n++)step([follower]);
  assert.equal(taxi.stopLine,undefined);
  assert.equal(taxi.activity,'');
  assert.equal(taxi.offset,0);
  assert.ok(taxi.x>parkedX+4);
});
test('traffic anticipates a walking player crossing sideways without reacting to a teleport',t=>{
  t.mock.method(Math,'random',()=>.56);
  function crossing(delta){
    const roads=[['primary',12,'测试路',[[-2700,300],[-2300,300]]]];
    const members=new Map([[1,{id:1,world:true,pose:[-2500,2.2,322,0],reply(){}}]]);
    const room=roadRoom({roads,members,world:{at:()=>morning},blocked:empty,pedestrians:{near:()=>[]}});
    room.tick(100);
    const v=room.near(-2535,302).find(v=>v.motor&&v.dx>.99);
    assert.ok(v);
    // The walker is looking down the street, not along their lateral motion.
    const walker={id:2,world:true,pose:[v.x+10,2.2,v.z-3-delta,-Math.PI/2],reply(){}};
    members.set(2,walker);room.tick(200);
    v.speed=7.4;v.max=10;
    walker.pose[2]+=delta;
    room.tick(300);
    const approach=v.speed;
    if(delta===.2){
      for(let step=1;step<=85;step++){
        if(step<=15||step>36&&step<=56)walker.pose[2]+=.2;
        room.tick(300+step*100);
        if(step<=36)assert.ok(v.x+v.front<walker.pose[0]-.85);
        if(step===36)assert.equal(v.speed,0);
      }
      assert.ok(v.x>walker.pose[0]&&v.speed>0,'continue after the pedestrian clears');
    }
    return approach;
  }
  assert.ok(crossing(.2)<7,'brake before the walker enters the lane');
  assert.ok(crossing(-.2)>7.4,'moving away');
  assert.ok(crossing(8)>7.4,'large position correction');
});
test('initial traffic waits for subscription and seeds newcomers at the next refill',()=>{
  function observer(x,z){
    return {pose:[x,2.2,z,0],reply(){}};
  }
  const a=observer(-1875,134),members=new Map([[1,a]]);
  const room=roadRoom({roads:citySurfaceRoads,members,world:{at:()=>morning},blocked:empty,pedestrians:{near:()=>[]}});
  room.tick(100);
  a.world=true;
  room.tick(200);
  assert.ok(room.near(-1875,134).length,'first subscriber has nearby traffic');
  const b=observer(-1523,97);
  b.world=true;members.set(2,b);
  room.tick(300);
  room.tick(800);
  assert.ok(room.near(-1523,97).length,'late arrival in a different neighbourhood');
});
test('same room shares positions, peer damage and collision effects without client damage input',()=>{
  const packets=[],members=new Map();
  for(const [i,z,a] of [[1,134,0],[2,129.5,Math.PI]]){
    const trip=cruise({vehicle:'sedan'},[-1875,2.2,z,a],0);
    const p={id:i,trip,pose:tripState(trip).pose,world:true,reply:data=>packets.push([i,data])};
    members.set(i,p);
  }
  const room=roadRoom({roads:citySurfaceRoads,members,world:{at:()=>morning},blocked:empty,pedestrians:{near:()=>[]}});
  const a=members.get(1),b=members.get(2);
  a.trip.speed=11;b.trip.speed=5;driveInput(a.trip,[1,0],50);
  advance(a.trip,50,empty,'clear',room.probe(a,50));
  assert.ok(a.trip.health<100&&b.trip.health<100);
  room.tick(100);
  const [x,y]=packets.filter(([,d])=>d.roadTraffic).map(([,d])=>d.roadTraffic);
  assert.equal(x.at,y.at);assert.ok(x.rows.length);
  for(const r of x.rows){
    const match=y.rows.find(v=>v[0]===r[0]);
    if(match)assert.deepEqual(match,r);
  }
  assert.equal(x.states[0][1],b.trip.health);
  assert.equal(y.states[0][3].at,50);
  assert.deepEqual(x.events,y.events);
});
test('offset impact records each driver’s own side and bumper even when facing opposite headings',()=>{
  function crash(heading,offset){
    const a=car(),b=cruise({vehicle:'sedan'},[a.x+offset,2.2,a.z-4.4,heading],0);
    const members=[a,b].map((trip,i)=>({id:i+1,pose:tripState(trip).pose,trip,reply(){}}));
    const room=roadRoom({roads:[],members,world:{},blocked:empty,pedestrians:{near:()=>[]}});
    a.speed=11;driveInput(a,[1,0],50);
    advance(a,50,empty,'clear',room.probe(members[0],50));
    return [a,b].map(t=>[t.impact.side,t.impact.end]);
  }
  assert.deepEqual(crash(Math.PI,.75),[[1,-1],[1,-1]]);
  assert.deepEqual(crash(0,.75),[[1,-1],[-1,1]]);
  assert.deepEqual(crash(Math.PI,0),[[0,-1],[0,-1]]);
});
test('spectators see race braking and wall impacts without changing loan or non-contact rules',()=>{
  let now=0,wall=false;
  const members=new Map();
  for(const id of [1,2,3]){
    const p={id,account:id,vehicle:'ebike',pose:[assembly.x,2.2,assembly.z,0],world:true,
      reply(data){if(data.roadTraffic)this.frame=data.roadTraffic;}};
    members.set(id,p);
  }
  const [a,b,watch]=members.values();
  const game=createRaces({members,clock:()=>now,blocked:()=>wall,moved(){},
    reply(p,data){if(data.race)p.race=data.race;if('trip' in data)p.local=data.trip;}});
  const traffic=roadRoom({roads:[],members,world:{at:()=>morning},blocked:empty,pedestrians:{near:()=>[]}});
  game.handle(a,{race:{track:0,vehicle:'sedan',ids:[2]}});
  game.handle(b,{race:{id:a.race.id,accept:true}});
  now=a.race.start;watch.pose=a.pose.slice();
  function step(pedal){
    now+=100;
    game.handle(a,{drive:[pedal,0]});game.tick(now);traffic.tick(now);
  }
  const remote=()=>watch.frame.states.find(row=>row[0]===a.id);
  step(1);
  assert.deepEqual(remote()?.slice(1,3),[100,0]);
  for(let i=0;i<19;i++)step(1);
  step(-1);assert.equal(remote()[2],1);
  step(1);wall=true;step(1);
  assert.ok(a.local.health<100);
  assert.deepEqual(remote(),[a.id,a.local.health,1,a.local.impact]);
  assert.equal(b.local.health,100);
  assert.equal(snapshot(a,now).ride,undefined);
  game.leave(a);assert.equal(a.trip,null);assert.equal(a.vehicle,'ebike');
});
test('crossing a cargo trike respects its longer rear bed and shorter nose in either direction',()=>{
  for(const direction of [1,-1])for(const reverse of [false,true]){
    function approach(offset){
      const a=car(),b=cruise({vehicle:'trike'},[a.x+offset*direction,2.2,a.z+(reverse?3:-3),-direction*Math.PI/2],0);
      const members=[a,b].map((trip,i)=>({id:i+1,pose:tripState(trip).pose,trip,reply(){}}));
      const room=roadRoom({roads:[],members,world:{},blocked:empty,pedestrians:{near:()=>[]}});
      a.speed=reverse?-5:12;driveInput(a,[reverse?-1:1,0],100);
      advance(a,100,empty,'clear',room.probe(members[0],100));
      return [a,b];
    }
    const [clear,other]=approach(-2);
    assert.ok(Math.abs(clear.speed)>0,'space beyond the handlebar must stay open');
    assert.equal(other.health,100);
    const [hit,trike]=approach(2.4);
    assert.equal(hit.speed,0,'the rear cargo bed extends across the lane');
    assert.ok(trike.health<100);
    assert.equal(trike.impact.end,1);
  }
});
test('interpolation handles angle wrap, reordered packets and reconnect',()=>{
  const frames=trafficFrames();
  frames.receive({at:0,rows:[[4,11,100,20,3130,0,0]]});
  frames.receive({at:200,rows:[[4,11,200,20,-3130,10,1]]});
  frames.receive({at:10,rows:[]});
  const [v]=frames.sample(0,0,.36);
  assert.equal(v.x,1.5);assert.equal(v.speed,5);assert.ok(Math.abs(v.yaw)>3.13);
  frames.receive(null);assert.equal(frames.sample(0,0,.4),null);
});
test('brake, boarding and hazard states follow the buffered timeline, even when one viewer receives early',()=>{
  const early=trafficFrames(),late=trafficFrames();
  const a={at:1000,lights:false,rows:[[11,11,100,0,0,10,0,''],[12,8,300,0,0,0,0,'']]};
  const b={at:1200,lights:true,rows:[[11,11,200,0,0,20,3,'出租'],[13,9,600,0,0,0,0,'']]};
  early.receive(a);early.receive(b);late.receive(a);
  const flags=v=>[v.key,v.braking,v.activity,v.lights,!!v.hazard];
  assert.deepEqual(early.sample(0,0,1.36).map(flags),late.sample(0,0,1.36).map(flags));
  late.receive(b);
  const visible=early.sample(0,0,1.46);
  assert.deepEqual(visible.map(flags),late.sample(0,0,1.46).map(flags));
  assert.deepEqual(visible.map(v=>v.key),[11,13]);
  assert.equal(visible[0].braking,1);assert.equal(visible[0].activity,'出租');
  assert.equal(early.sample(0,0,3)[0].speed,0,'frozen vehicles should not keep triggering pass-by audio');
});
test('single-optic headlights brighten in low visibility, brake lamps stay per driver and a wreck goes dark',()=>{
  const car=roadModel('compact'),peer={...car,root:car.root.clone()};
  const lamps=root=>Object.fromEntries(root.children.filter(m=>m.material?.name).map(m=>[m.material.name,m.material.emissiveIntensity]));
  const local=roadFeedback(car,'compact'),remote=roadFeedback(peer,'compact',true);
  const daylight=lamps(car.root);
  for(const feedback of [local,remote])feedback.update(.05,{health:100},{lights:true,wipers:.5},1);
  const lit=lamps(car.root);
  assert.ok(lit['日行灯导光片']>daylight['日行灯导光片']);
  assert.deepEqual(lamps(peer.root),lit);
  remote.update(.05,{health:100,braking:true},{lights:true,wipers:.5},1.1);
  assert.ok(lamps(peer.root)['尾部灯带']>lit['尾部灯带']);
  assert.deepEqual(lamps(car.root),lit);
  remote.update(.05,{health:0},{lights:true,wipers:.5},1.2);
  assert.deepEqual(Object.values(lamps(peer.root)),[0,0]);
  assert.equal(peer.root.getObjectByName('前窗雨刮').visible,false);
  remote.update(.05,{health:100},{lights:false},1.3);
  assert.deepEqual(lamps(peer.root),daylight);
  remote.dispose();local.dispose();
});
test('online wreck flash stays near the bumper and follows room time across slow frames',()=>{
  const state={health:0,impact:{at:1000,side:1,end:-1}};
  const views=[false,true].map(remote=>{
    const scene=new Scene(),model=roadModel('compact');
    scene.add(model.root);
    const fx=roadFeedback(model,'compact',remote);
    if(!remote)fx.update(.016,state,{},1);
    fx.update(.016,state,{},1.18);
    const group=scene.getObjectByName('车辆撞击效果');
    const flash=group.children.find(o=>o.isSprite&&o.renderOrder===3);
    assert.ok(flash.visible&&flash.scale.x<4);
    assert.ok(flash.position.x>0&&flash.position.z<0);
    return {fx,group,flash};
  });
  assert.equal(views[0].flash.material.opacity,views[1].flash.material.opacity);
  for(const {fx,group,flash} of views){
    fx.update(.016,state,{},1.5);
    assert.equal(flash.visible,false);
    fx.update(.016,state,{},3);
    assert.ok(group.children.every(m=>!m.isInstancedMesh||!m.visible));
    fx.dispose();
  }
});
test('joining a damaged vehicle allocates particles only when needed and frees them on recall',()=>{
  const scene=new Scene(),model=roadModel('compact');
  scene.add(model.root);
  const feedback=roadFeedback(model,'compact',true);
  const show=(health,at)=>feedback.update(.05,{health,impact:{at,side:1,end:-1}},{},at?at/1000:1);
  show(81);
  const group=scene.getObjectByName('车辆撞击效果');
  assert.equal(group.children.length,0,'saved dent has no particle resources');
  show(66,2000);
  assert.equal(group.children.length,1,'a fresh minor collision only needs sparks');
  assert.ok(group.children[0].isInstancedMesh&&group.children[0].visible);
  show(34,3000);
  assert.ok(group.children.some(o=>o.visible&&o.isSprite));
  assert.ok(group.children.every(o=>!o.material.isShaderMaterial));
  show(0,4000);
  const flames=group.children.find(o=>o.material.isShaderMaterial);
  assert.ok(flames.visible);
  const disposed=new Set();
  for(const resource of [flames.geometry,flames.material,flames.material.uniforms.billows.value,
    group.children.find(o=>o.isSprite).material.map]){
    resource.addEventListener('dispose',()=>disposed.add(resource));
  }
  show(100,5000);
  assert.equal(disposed.size,4);
  assert.equal(group.parent,null);
  feedback.dispose();
});
test('offline audio reads the live rider and car pool without a second simulation',t=>{
  const previous=globalThis.document;
  t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;});
  globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})};
  t.mock.method(Math,'random',rng(729));
  const scene=new Scene(),eye=new Vector3(-2500,2,302);
  const update=createBikeTraffic({scene,roads:[['primary',12,'测试路',[[-2700,300],[-2300,300]]]],
    ground:()=>0,pavement:{covers:empty},blocked:empty,cars:{contains:empty},player:{visible:false},
    view:{contains(pose){pose.updateMatrix();return true;}}});
  const group=scene.getObjectByName('平遥街头骑行'),pool=group.userData.vehicles;
  update(.05,eye,840,true,16);
  const nearby=pool.filter(v=>v.active&&v.speed>0);
  assert.ok(nearby.some(v=>v.motor)&&nearby.some(v=>!v.motor));
  const before=nearby.map(v=>v.pose.position.clone());
  update(.05,eye,840,true,16);
  assert.equal(group.userData.vehicles,pool);
  assert.ok(nearby.some((v,i)=>v.active&&v.pose.position.distanceTo(before[i])>.01));
  update(.05,eye,840,false,16);
  assert.equal(group.visible,false);
});
test('NPC batches, remote damage and wipers are isolated from shared models',()=>{
  const scene=new Scene(),template=roadModel('compact');
  const peer={...template,root:template.root.clone()};scene.add(peer.root);
  const body=root=>root.children.find(m=>m.userData.carPanel);
  const source=body(template.root).geometry;
  const feedback=roadFeedback(peer,'compact',true);
  feedback.update(.1,{health:33,impact:{at:100,loss:67,side:0,end:-1}},{lights:true,wipers:1},.1);
  assert.notEqual(body(peer.root).geometry,source);assert.equal(body(template.root).geometry,source);
  assert.ok(peer.root.getObjectByName('前窗雨刮').visible);
  assert.ok(scene.getObjectByName('车辆撞击效果'));
  feedback.update(.1,{health:100},{lights:false},.2);
  assert.equal(body(peer.root).geometry,source);
  feedback.dispose();assert.equal(scene.getObjectByName('车辆撞击效果'),undefined);
  const old=globalThis.document;
  try{
    globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})};
    const update=createOnlineTraffic({scene,roads:[],ground:()=>0,blocked:empty});
    update.receive({at:1,lights:true,rows:[0,1,2,3,4,8,9,10,11,12,13].map((type,id)=>[id,type,0,1000,0,50,1])});
    update({x:0,z:0},1);
    assert.equal(scene.getObjectByName('车流灯光').count,24);
    assert.equal(scene.getObjectByName('街头骑行 · 自行车轮').count,2);
    assert.equal(scene.getObjectByName('街头车流 · 公交').count,1);
    assert.ok(update.blocksWalk([-2,0,13],[2,0,13]));
    assert.ok(!update.blocksWalk([-2,0,14],[2,0,14]));
    update.receive(null);
    assert.ok(!update.blocksWalk([-2,0,13],[2,0,13]));
  }finally{globalThis.document=old;}
});
