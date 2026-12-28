// Offline room simulation. A deadline enables repeated runs on the same
// loaded code. No sockets, accounts, renders, saves or map writes.
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {createStreetPlans} from '../dist/street-plan.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {stationWorld} from '../dist/gucheng-station-data.js';
import {plazaWalks} from '../dist/pedestrian-paths.js';
import {lifeRoom} from '../server/life-room.mjs';
import {buildingCheck} from '../server/blocks.mjs';
import {sampleScene} from '../dist/life-street.js';
import {nearbyActor,sceneCount,validAction} from '../dist/life-actions.js';
import {liugenGardenPoint} from '../dist/liugen-garden.js';

const blocked=buildingCheck(),planAt=createStreetPlans(citySurfaceRoads,blocked);
const [,u,v,dx,dz,span]=plazaWalks().find(p=>p[8]==='park');
const sites=[[-1862,134],[1925,51],[-171,254],[u+dx*span/2,v+dz*span/2],
  stationWorld(-101,-70),stationWorld(100,-70),stationWorld(12,-61),[-1523,96],liugenGardenPoint(13.32,9)];
const plans=sites.map(([x,z])=>planAt(x,z));
const deadline=process.argv[2]?Date.parse(process.argv[2]):0;
assert.ok(Number.isFinite(deadline));
let cycles=0;
function run(day){
  const members=new Map(),kinds=new Set(),seen=new Set();
  let now=0,seed=904+day,peak=0,interactions=0,samples=0,movingReplies=0;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const world={at:t=>Date.UTC(2026,11,28+day,-8)+t};
  const room=lifeRoom({members,world,blocked,clock:()=>now,broadcast(){},random});
  const observers=sites.map(([x,z],i)=>Array.from({length:2},()=>{
    const p={id:members.size+1,world:true,plan:plans[i],pose:[x,0,z,0],
      reply({streetScene}){this.event=JSON.parse(JSON.stringify(streetScene));}};
    members.set(p.id,p);
    return p;
  }));
  const conditions=[{mode:'clear'},{mode:'rain',rain:.2},{mode:'rain',rain:2},{mode:'storm'},
    {mode:'snow',wind:48},{mode:'clear',temperature:35},{mode:'clear',temperature:-8},{mode:'fog'}];
  for(;now<86400000;now+=5000){
    if(now%1800000===0)world.weather=conditions[(now/1800000+day)%conditions.length];
    room.tick();
    const live=new Map();
    for(const [p,q] of observers){
      assert.deepEqual(p.event,q.event);
      const e=p.event;
      if(!e)continue;
      assert.ok(now>=e.start&&now<e.end);
      for(let i=0;i<sceneCount(e.kind);i++){
        const a=sampleScene(e,now,i),b=sampleScene(q.event,now,i);
        assert.deepEqual(a,b);
        assert.ok(Number.isFinite(a.x+a.z+a.yaw+a.age)&&validAction(a.state));
        assert.ok(!blocked(a.x,a.z,1));
        samples++;
      }
      const actor=nearbyActor(e,now,p.pose[0],p.pose[2]);
      if(actor&&e.replyAt===undefined&&!['dance','rain','shade'].includes(e.kind)){
        room.action(p,['wave',false,0,0]);
        assert.deepEqual(p.event,q.event);
        assert.equal(p.event.replyAt,now);
        assert.equal(q.event.replyIndex,actor.index);
        const greeting=sampleScene(q.event,now,actor.index);
        assert.equal(greeting.state[0],'wave');
        assert.ok(Math.hypot(greeting.x-p.pose[0],greeting.z-p.pose[2])<12);
        interactions++;
        if(e.length>4)movingReplies++;
      }
      kinds.add(e.kind);seen.add(e.id);live.set(e.id,e);
    }
    for(const e of live.values())for(const other of live.values())if(e!==other){
      assert.ok(Math.hypot(e.x-other.x,e.z-other.z)>=96);
    }
    peak=Math.max(peak,live.size);
  }
  assert.ok(seen.size>0&&peak<=8);
  return {at:new Date().toISOString(),day,events:seen.size,peak,interactions,movingReplies,samples,kinds:[...kinds].sort()};
}
do{
  console.log(JSON.stringify(run(cycles++)));
  if(Date.now()>=deadline)break;
  await wait(Math.min(300000,Math.max(0,deadline-Date.now())));
}while(Date.now()<deadline);
console.log('finished',cycles,new Date().toISOString());
