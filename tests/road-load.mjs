// Simulate subscription fan-out with independent observers and the real road
// network. No sockets or account writes. Includes serialization in wall time.
import assert from 'node:assert/strict';
import {roadRoom} from '../server/road-traffic.mjs';
import {citySurfaceRoads as roads} from '../dist/city-extension.js';
import {cruise} from '../server/taxi.mjs';
import {buildingCheck} from '../server/blocks.mjs';

const epoch=Date.parse('2026-12-28T07:30:00+08:00');
const world={at:now=>epoch+now,weather:{mode:'clear'}};
const locations=[[-1875,134],[-1523,97],[-2080,186],[-510,-65],[-4190,2530],[1925,51],[-2353,1341],[302,758]];
for(const sites of [1,8]){
  const members=new Map(),copies=new Map(),ticks=[];
  let total=0,largest=0,received=0;
  for(let id=0;id<64;id++){
    const [x,z]=locations[id%sites],pose=[x+(id%3)*2,2.2,z+(id%2)*3,0];
    const trip=cruise({vehicle:'sedan'},pose,0);
    trip.health=65;trip.impact={at:0,loss:35,object:'vehicle',side:1,end:-1};
    const states=new Map();
    members.set(id,{id,world:true,pose,trip,states,reply({roadTraffic:f}){
      received++;
      const bytes=Buffer.byteLength(JSON.stringify(f));total+=bytes;largest=Math.max(largest,bytes);
      for(const row of f.rows){
        const known=copies.get(row[0]);
        if(known)assert.deepEqual(row,known);
        copies.set(row[0],row);
      }
      for(const [key,h,b] of f.states)states.set(key,[h,b]);
    }});
  }
  const room=roadRoom({roads,blocked:buildingCheck(),members,world,pedestrians:{near:()=>[]}});
  for(let now=0;now<60000;now+=100){
    copies.clear();
    const changing=members.get(0).trip;
    if(now===30000){changing.health=24;changing.braking=true;}
    const start=performance.now();room.tick(now);ticks.push(performance.now()-start);
    if(now%200===0)assert.deepEqual(members.get(sites).states.get(0),now<30000?[65,0]:[24,1]);
  }
  ticks.sort((a,b)=>a-b);
  assert.equal(received,64*300);
  console.log({sites,clients:64,received,largest,bytesPerSecondPerClient:Math.round(total/60/64),p95TickMs:ticks[570]});
}
