// Measure the room's actual plan sampler and wire payloads with simulated
// observers. Does not include rendering, accounts or network latency.
import assert from 'node:assert/strict';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {buildingCheck} from '../server/blocks.mjs';
import {pedestrianRoom} from '../server/pedestrian-scene.mjs';
import {createStreetPlans,compilePlan,covers,expireReactions,streetZone} from '../dist/street-plan.js';
import {cityActivity} from '../dist/city-activity.js';

const epoch=Date.parse('2026-12-28T07:35:00+08:00');
const world={at:now=>epoch+now,weather:{time:epoch,mode:'clear'}};
const blocked=buildingCheck(),planAt=createStreetPlans(citySurfaceRoads,blocked);
const sites=[[-1862,134],[1925,51],[-2353,1341],[-171,254],[302,758],[-384,885],[-1523,96],[-3401,5430]];
for(const count of [1,8]){
  const members=new Map(),ticks=[],compiled=new WeakMap();
  const room=pedestrianRoom({members,blocked,world});
  let bytes=0,peak=0,comparisons=0,changed=0;
  for(let i=0;i<64;i++){
    const [x,z]=sites[i%count],events=new Map();
    members.set(i,{x,z,world:true,events,pose:[x,2.2,z,0],
      reply(packet){
        const json=JSON.stringify(packet),size=Buffer.byteLength(json);
        bytes+=size;peak=Math.max(peak,size);
        const {conditions,updates}=JSON.parse(json).pedestrians;
        if(conditions)this.conditions=conditions;
        for(const [id,e] of updates)events.set(id,e);
      }});
  }
  for(let now=0;now<60000;now+=150){
    for(const [i,p] of members){
      const phase=now/6600+i*.39;
      const x=p.x+23*Math.sin(phase),z=p.z+4*Math.cos(phase);
      p.pose[0]=x;p.pose[2]=z;
      if(!covers(p.plan,x,z)){
        p.plan=planAt(x,z);
        if(!compiled.has(p.plan))compiled.set(p.plan,compilePlan(JSON.parse(JSON.stringify(p.plan))));
        changed++;
      }
      if((now/150+i)%48===0)p.waveUntil=now/1000+.24;
    }
    const start=performance.now();
    room.tick(now);
    ticks.push(performance.now()-start);
    for(const [i,p] of members){
      if((now/150+i)%7)continue;
      const sample=compiled.get(p.plan),args=[p.pose[0],p.pose[2],now/1000,world.at(now)];
      expireReactions(p.events,now/1000);
      const expected=sample(...args,room.events,room.conditions);
      const actual=sample(...args,p.events,p.conditions);
      assert.deepEqual(actual,expected,'observer '+i+' diverged at '+now);
      for(const w of actual)assert.ok(!blocked(w.x,w.z),'wall on '+w.id+' during '+w.reaction+' at '+now);
      comparisons++;
    }
  }
  ticks.sort((a,b)=>a-b);
  assert.ok(changed>64&&comparisons>3000);
  console.log({clients:64,sites:count,changed,comparisons,peakPacketBytes:peak,
    bytesPerSecondPerClient:Math.round(bytes/60/64),p95TickMs:ticks[Math.floor(ticks.length*.95)]});
}

// Sample one road vertex per occupied 48 m cell in the central districts.
// This is a density and footprint survey, not full map or device coverage.
if(process.argv.includes('--survey')){
  const cells=new Map();
  for(const [,,,points] of citySurfaceRoads)for(const vertex of points){
    const [x,z]=streetZone(...vertex);
    if(x< -2300||x>1900||z< -2200||z>1750)continue;
    const key=Math.round(x/48)+'/'+Math.round(z/48);
    if(!cells.has(key))cells.set(key,[x,z]);
  }
  const dates=['2026-09-01T07:35','2026-10-01T10:30','2026-12-28T12:10','2027-02-20T19:30'];
  const times=dates.map(s=>Date.parse(s+':00+08:00'));
  let index=0,peak=0,samples=0;
  for(const [x,z] of cells.values()){
    const seconds=++index*.22;
    const read=compilePlan(planAt(x,z));
    for(const time of times){
      const rows=read(x,z,seconds,time,null,cityActivity(time));
      peak=Math.max(peak,rows.length);
      samples+=rows.length;
      assert.ok(rows.length<=40,'density at '+[x,z,time]);
      assert.equal(new Set(rows.map(w=>w.id)).size,rows.length);
      for(const w of rows)assert.ok(!blocked(w.x,w.z),'wall on '+w.id+' at '+[x,z,time]);
    }
  }
  console.log({cells:cells.size,periods:times.length,samples,peak});
}
