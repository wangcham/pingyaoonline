import {citySurfaceRoads as roads} from '../dist/city-extension.js';
import {buildingCheck} from '../server/blocks.mjs';
import {pedestrianRoom} from '../server/pedestrian-scene.mjs';
import {createStreetPlans,compilePlan,expireReactions} from '../dist/street-plan.js';
import {roadRoom} from '../server/road-traffic.mjs';
import assert from 'node:assert/strict';
// Two independent observers at each of three real junctions. Drive the
// actual road and pedestrian simulators together for four room minutes.
let seed=618;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const blocked=buildingCheck(),planAt=createStreetPlans(roads,blocked);
const world={at:now=>Date.parse('2026-12-28T07:30:00+08:00')+now,weather:{mode:'clear'}};
const previous=new Map();let speedPeak=0,fastest=null;
const spots=[[-1523,96],[-1950,138],[1965,130]],members=new Map(),kinds={};
for(const [x,z] of spots)for(const off of [0,1]){
  const plan=planAt(x+off,z),events=new Map(),sample=compilePlan(JSON.parse(JSON.stringify(plan)));
  members.set(members.size,{pose:[x+off,2,z,0],world:true,plan,events,sample,
    reply(packet){
      if(!packet.pedestrians)return;
      const {conditions,updates}=JSON.parse(JSON.stringify(packet.pedestrians));
      if(conditions)this.conditions=conditions;
      for(const [id,e] of updates){
        events.set(id,e);
        if(!off)kinds[e.kind]=(kinds[e.kind]??0)+1;
      }
    }
  });
}
const people=pedestrianRoom({members,blocked,world,traffic:(x,z)=>cars.near(x,z)});
const cars=roadRoom({roads,members,world,blocked,pedestrians:people});
let matched=0,waitFrames=0,wall=0,peak=0;
for(let now=0;now<240000;now+=50){
  people.tick(now);cars.tick(now);
  if(now%150!==0)continue;
  const t=now/1000;
  for(const [i,p] of members){
    expireReactions(p.events,t);const [x,,z]=p.pose;
    const rows=p.sample(x,z,t,world.at(now),p.events,p.conditions);
    peak=Math.max(peak,rows.length);
    const byId=new Map(rows.map(w=>[w.id,w]));
    if(i%2===0){p.lastRows=byId;continue;}
    const other=members.get(i-1);
    for(const w of other.lastRows.values()){
      if(Math.hypot(w.x-x,w.z-z)<38)assert.ok(byId.has(w.id),'second observer missing '+w.id);
    }
    for(const w of rows){
      if(blocked(w.x,w.z))wall++;
      const old=previous.get(i+'|'+w.id);
      if(old&&now-old.at===150){
        const speed=Math.hypot(w.x-old.w.x,w.z-old.w.z)/.15;
        if(speed>speedPeak){speedPeak=speed;fastest=[w.id,now,old.w.reaction,w.reaction];}
      }
      previous.set(i+'|'+w.id,{at:now,w});
      const peer=other.lastRows.get(w.id);
      if(Math.hypot(w.x-other.pose[0],w.z-other.pose[2])<38)assert.ok(peer,'first observer missing '+w.id);
      if(!peer)continue;
      assert.equal(w.x,peer.x);assert.equal(w.z,peer.z);assert.equal(w.reaction,peer.reaction);
      assert.equal(w.yaw,peer.yaw);assert.equal(w.gesture,peer.gesture);assert.equal(w.progress,peer.progress);
      matched++;if(w.kerb!==undefined&&w.reaction==='wait')waitFrames++;
    }
  }
}
console.log({matched,waitFrames,wall,peak,kinds,speedPeak,fastest});
assert.ok(matched>10000&&waitFrames>0);
assert.ok(kinds.wait&&kinds.yield&&kinds.startle);
assert.equal(wall,0);
assert.ok(peak<=40);
assert.ok(speedPeak<5,'position jump during '+fastest);
