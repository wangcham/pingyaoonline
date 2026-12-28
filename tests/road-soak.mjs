// Deterministic simulation only. Does not start a server, touch saves or change a map.
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {dealership} from '../dist/fleet.js';
import {buildingCheck} from '../server/blocks.mjs';
import {createFlow} from '../server/traffic-flow.mjs';

const deadline=process.argv[2]?.includes('T')?Date.parse(process.argv[2]):0;
const duration=deadline?(deadline-Date.now())/1000:Number(process.argv[2]??300);
assert.ok(duration>0&&Number.isFinite(duration));
const observer=(x,z)=>({x,z,width:.35,rear:.35,speed:0,dx:0,dz:1,pedestrian:true});
const viewers=[observer(-1875,134),observer(-1523,97),observer(-2080,186),
  observer(dealership.x,dealership.z),observer(-510,-65),observer(-4190,2530)];
const epoch=Date.parse('2026-12-28T07:30:00+08:00');
let seed=713;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const flow=createFlow(citySurfaceRoads,buildingCheck(),random);
let peak=0,samples=0,halted=0,overlaps=0,jumps=0,frames=0,byteCount=0,worst=0;
const start=performance.now(),stops=new Set(),modes=['clear','rain','storm','snow'];
const models={},categories={},departures={},stopped=new Set();
let longestStandstill=0,turningVehicles=0,removedStopped=0,queued=0,resumed=0;
const ticks=[];
// Test both separating axes of both actual oriented bodies, including turns.
function overlap(a,b){
  const dx=a.x-b.x+(a.front-a.rear)*a.dx*.5-(b.front-b.rear)*b.dx*.5;
  const dz=a.z-b.z+(a.front-a.rear)*a.dz*.5-(b.front-b.rear)*b.dz*.5;
  if(Math.abs(dx)>7||Math.abs(dz)>7)return false;
  const dot=Math.abs(a.dx*b.dx+a.dz*b.dz),cross=Math.abs(a.dx*b.dz-a.dz*b.dx);
  const la=(a.front+a.rear)*.5,lb=(b.front+b.rear)*.5;
  return Math.abs(a.dx*dx+a.dz*dz)<la+lb*dot+b.width*cross&&
    Math.abs(a.dx*dz-a.dz*dx)<a.width+b.width*dot+lb*cross&&
    Math.abs(b.dx*dx+b.dz*dz)<lb+la*dot+a.width*cross&&
    Math.abs(b.dx*dz-b.dz*dx)<b.width+a.width*dot+la*cross;
}
let step=0;
for(;step<duration*10;step++){
  if(deadline&&step%10===0){
    if(Date.now()>=deadline)break;
    const wait=start+step*100-performance.now();
    if(wait>0)await sleep(wait);
    if(step%9000===0)console.log(new Date().toISOString(),{step,peak,samples,overlaps,jumps,stops:stops.size});
  }
  const before=performance.now(),now=step*100;
  flow.tick(now,epoch+now,{mode:modes[Math.floor(step/900)%4]},viewers);
  for(const p of viewers)p.established=true;
  const ms=performance.now()-before;
  ticks.push(ms);peak=Math.max(peak,flow.cars.size);
  assert.ok(flow.cars.size<=480);
  const lane=[];
  if(step%1200===0)flow.incident([...flow.cars][0],now);
  for(const v of stopped)if(!flow.cars.has(v)){removedStopped++;stopped.delete(v);}
  for(const v of flow.cars){
    assert.ok(Number.isFinite(v.x+v.z+v.speed+v.yaw+v.s+v.travel+v.offset));
    if(!v.prev){
      const model=(v.motor?'motor':'rider')+v.type;
      models[model]=(models[model]??0)+1;
    }else{
      const distance=Math.hypot(v.x-v.prev.x,v.z-v.prev.z);
      worst=Math.max(distance,worst);
      if(distance>1.6)jumps++;
    }
    v.prev={x:v.x,z:v.z};
    samples++;
    if(v.speed<.01){
      halted++;
      v.stillSince??=now;
      longestStandstill=Math.max(longestStandstill,(now-v.stillSince)/1000);
    }else v.stillSince=undefined;
    if(!v.turned&&v.cut&&v.out&&v.s>v.entry.line.length-v.cut){
      const a=v.entry.line,b=v.out.line;
      if(a.dx*b.dx+a.dz*b.dz<.75){v.turned=true;turningVehicles++;}
    }
    if(v.depart&&!stops.has(v.id)){
      stops.add(v.id);
      stopped.add(v);
      v.stopKind=v.activity;
      categories[v.stopKind]=(categories[v.stopKind]??0)+1;
    }
    if(v.stopKind&&v.stopLine===undefined&&v.speed>.5){
      departures[v.stopKind]=(departures[v.stopKind]??0)+1;
      stopped.delete(v);
      v.stopKind=undefined;
    }
    if(v.queued&&v.speed<.01&&!v.waitingForGreen){queued++;v.waitingForGreen=true;}
    if(v.waitingForGreen&&!v.queued&&v.speed>.5){resumed++;v.waitingForGreen=false;}
    const conflict=lane.find(q=>overlap(v,q));
    if(conflict){
      if(overlaps<4)console.log('overlap',step,v.entry.route.name,[v,conflict].map(q=>
        [q.id,q.type,q.hops,q.s,q.offset,q.speed,q.x,q.z,q.wait].map(n=>Math.round(n*100)/100)));
      overlaps++;
    }
    lane.push(v);
  }
  if(step%2===0){
    const rows=[...flow.cars].filter(v=>Math.hypot(v.x+1875,v.z-134)<71)
      .map(v=>[v.id,v.type+(v.motor?8:0),Math.round(v.x*100),Math.round(v.z*100),Math.round(v.yaw*1000),Math.round(v.travel*10),+v.braking,v.activity]);
    byteCount+=Buffer.byteLength(JSON.stringify(rows));frames++;
  }
}
ticks.sort((a,b)=>a-b);
console.log(JSON.stringify({simulatedSeconds:step/10,viewers:viewers.length,peak,samples,stops:stops.size,
  models,categories,departures,removedStopped,stillStopped:stopped.size,turningVehicles,queued,resumed,longestStandstill,
  haltedPercent:100*halted/samples,overlaps,jumps,maxStep:worst,meanRowsBytes:byteCount/frames,
  p95TickMs:ticks[Math.floor(.95*ticks.length)],elapsedMs:performance.now()-start}));
assert.ok(samples>0&&stops.size>0);
assert.equal(Object.values(departures).reduce((a,b)=>a+b,0)+removedStopped+stopped.size,stops.size);
assert.ok(longestStandstill<128,'one vehicle stayed stopped for two complete signal cycles');
assert.equal(jumps,0);
assert.equal(overlaps,0);
