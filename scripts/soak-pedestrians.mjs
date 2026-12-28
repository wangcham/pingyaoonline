// Local synthetic observers. No accounts, files, HTTP requests or save writes.
// Without a deadline, run one accelerated Beijing day and exit.
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
import {buildingCheck} from '../server/blocks.mjs';
import {pedestrianRoom} from '../server/pedestrian-scene.mjs';
import {roadRoom} from '../server/road-traffic.mjs';
import {citySurfaceRoads as roads} from '../dist/city-extension.js';
import {createStreetPlans,compilePlan,expireReactions} from '../dist/street-plan.js';
import {stationWorld} from '../dist/gucheng-station-data.js';

const until=process.argv[2]?Date.parse(process.argv[2]):0;
assert.ok(Number.isFinite(until),'Pass an ISO deadline including time zone');
const blocked=buildingCheck(),planAt=createStreetPlans(roads,blocked),members=new Map();
const sites=[[-1862,134],[1925,51],[-2353,1341],[-171,254],stationWorld(10,-61),[302,758],[-384,885],[-1523,96]];
const plans=sites.map(([x,z])=>planAt(x,z));
function join(i,slot){
  const pose=[sites[i][0],2.2,sites[i][1],0],plan=plans[i];
  const events=new Map(),sample=compilePlan(JSON.parse(JSON.stringify(plan)));
  const p={pose,plan,world:true,id:2*i+slot+1,events,
    reply({pedestrians:packet}){
      if(!packet)return;
      for(const [id,e] of packet.updates)events.set(id,e);
      if(packet.conditions)this.conditions=packet.conditions;
    },read(t){
      expireReactions(events,t/1000);
      return sample(pose[0],pose[2],t/1000,world.at(t),events,this.conditions);
    }};
  members.set(p.id,p);
  return p;
}
const observers=sites.map((_,i)=>[join(i,0),join(i,1)]);
let epoch;
const world={at:()=>epoch};
const pedestrians=pedestrianRoom({members,blocked,world,traffic:(x,z)=>vehicles.near(x,z)});
const vehicles=roadRoom({members,blocked,roads,world,pedestrians});
const start=Date.now();
let days=0,frames=0,peak=0,maxEvents=0,actorSamples=0,rejoins=0;
const reactions=new Set();
console.log('start',new Date(start).toISOString(),process.pid);
do{
  const date=Date.UTC(2026,11,28+days,-8);
  for(let m=0;m<1440;m+=5){
    epoch=date+m*60000;
    if(m%120===0)world.weather={time:epoch,mode:['clear','rain','snow','cloudy','storm'][(days+m/120)%5]};
    const now=frames++*200;
    // Replace one observer with a cold client, leaving its peer connected.
    if(m%60===25){
      const i=rejoins++%sites.length;
      observers[i][1]=join(i,1);
    }
    if(m%60===0)observers[0][0].waveUntil=now/1000+.3;
    pedestrians.tick(now);vehicles.tick(now);
    for(const [a,b] of observers){
      const left=a.read(now),right=b.read(now);
      assert.deepEqual(left,right);
      peak=Math.max(peak,left.length);
      assert.ok(left.length<=40);
      assert.equal(new Set(left.map(w=>w.id)).size,left.length);
      actorSamples+=left.length;
      for(const w of left){
        assert.ok(Number.isFinite(w.x+w.z+w.yaw+w.speed+w.progress));
        assert.ok(!blocked(w.x,w.z),'blocked '+JSON.stringify({epoch,now,w}));
        if(w.reaction)reactions.add(w.reaction);
      }
    }
    maxEvents=Math.max(maxEvents,pedestrians.events.size);
    assert.ok(pedestrians.events.size<500);
  }
  days++;
  console.log(JSON.stringify({utc:new Date().toISOString(),days,frames,actorSamples,rejoins,peak,maxEvents,
    reactions:[...reactions],heapMiB:Math.round(process.memoryUsage().heapUsed/1048576)}));
  if(until>Date.now())await sleep(Math.min(60000,until-Date.now()));
}while(Date.now()<until);
console.log('finished',new Date().toISOString());
