// One simulated day by default. With a deadline, keep the same room alive
// between days, logging measured progress without opening sockets or accounts.
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
import {togetherRoom} from '../server/together.mjs';
import {togetherKinds} from '../dist/together-rules.js';
import {cityActivity} from '../dist/city-activity.js';
import {createCityListener} from '../dist/city-soundscape.js';

const deadline=process.argv[2]?Date.parse(process.argv[2]):0;
assert.ok(Number.isFinite(deadline));
const sample=createCityListener(),replica=new Map(),members=new Map();
const kinds=Object.keys(togetherKinds);
let now=0,cycles=0,packets=0,accepted=0;
const room=togetherRoom({members,busy:p=>p.busy,clock:()=>now,blocked:()=>false,broadcast(data){
  packets++;
  const {together,togetherEnd}=JSON.parse(JSON.stringify(data));
  if(together)replica.set(together.id,together);
  else assert.ok(replica.delete(togetherEnd));
}});
const players=Array.from({length:64},(_,i)=>{
  const p={id:i+1,pending:null,pose:[-1862+i%2,2.2,134,.1],reply(m){
    if('togetherAsk' in m)this.pending=m.togetherAsk;
  }};
  members.set(p.id,p);return p;
});
function verify(){
  const snapshot=JSON.parse(JSON.stringify(room.list()));
  assert.deepEqual(snapshot,[...replica.values()]);
  const ids=snapshot.flatMap(s=>s.ids);
  assert.equal(ids.length,new Set(ids).size);
  assert.ok(snapshot.every(s=>s.ids.length>=2&&s.ids.length<=8&&s.until>now));
}
function runDay(){
  const epoch=Date.UTC(2026,11,28+cycles,-8);
  for(let minute=0;minute<1440;minute+=15){
    const weather=['clear','rain','storm','snow'][(cycles+minute/15)%4];
    const a=cityActivity(epoch+minute*60000,weather);
    assert.equal(a.minutes,minute);
    const place=sample({x:-1900+minute/10,y:2,z:134},minute);
    assert.ok(Number.isFinite(place.level)&&place.level>=0&&place.level<=1);
    for(let n=0;n<32;n++){
      const i=cycles+n+minute/15,kind=kinds[i%kinds.length];
      const from=players[2*n],to=players[2*n+1];
      for(const p of [from,to]){
        p.busy=false;
        p.trip=kind==='convoy'?{status:'roaming',speed:0,vehicle:'sedan'}:null;
      }
      const prior=replica.size;
      room.action(from,{kind,ask:to.id});
      const {id}=to.pending;
      const accept=i%5!==0;
      if(i%13===0)to.busy=true;
      if(i%17!==0){
        room.action(to,{answer:id,accept});
        if(accept&&!to.busy){assert.equal(replica.size,prior+1);accepted++;}
        else assert.equal(replica.size,prior);
        room.action(to,{answer:id,accept:true}); // stale response
      }
    }
    now+=400;room.tick(now);verify();
    for(let i=0;i<64;i+=7)room.leave(players[i]);
    now+=16000;room.tick(now);verify();
    for(const p of players){assert.equal(p.pending,null);room.leave(p);}
    verify();assert.equal(replica.size,0);now+=900000-16400;
  }
  cycles++;
}
do{
  runDay();
  if(cycles===1||cycles%10===0)console.log(JSON.stringify({at:new Date(),cycles,accepted,packets,heap:process.memoryUsage().heapUsed}));
  if(deadline<=Date.now())break;
  await sleep(Math.min(60000,deadline-Date.now()));
}while(Date.now()<deadline);
console.log(JSON.stringify({finished:new Date(),cycles,accepted,packets}));
