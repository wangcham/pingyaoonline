import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import WebSocket from 'ws';
import {createRaces} from '../server/races.mjs';
import {buildingCheck} from '../server/blocks.mjs';
import {assembly,classes,courses} from '../dist/race-course.js';
import {start} from '../server/main.mjs';

function setup(n=3){
  let now=100;
  const players=Array.from({length:n},(_,i)=>({id:i+1,account:i+1,vehicle:'ebike',pose:[assembly.x,2.2,assembly.z,.1]}));
  const game=createRaces({members:new Map(players.map(p=>[p.id,p])),clock:()=>now,blocked:buildingCheck(),
    moved(){},reply(p,data){if(data.race)p.race=data.race;if(data.raceError)p.raceError=data.raceError;}});
  return {players,game,tick(t){game.tick(now=t);},ask(p,race){game.handle(p,{race});}};
}
const invite={track:0,vehicle:'sedan',ids:[2]};
test('only selected walkers can accept and leaving the circle cancels the invitation',()=>{
  const {players:[a,b,c],ask,tick,game}=setup();
  for(const invalid of [{ids:[1]},{ids:[2,2]},{ids:[9]},{vehicle:'helicopter'},{track:42}]){
    a.raceError=null;ask(a,{...invite,...invalid});assert.ok(a.raceError);
  }
  b.pose[0]+=20;ask(a,invite);assert.equal(a.race,undefined);
  b.pose[0]-=20;ask(a,invite);
  assert.equal(b.race.phase,'waiting');assert.equal(c.race,undefined);
  ask(c,{id:b.race.id,accept:true});assert.equal(a.race.phase,'waiting');
  b.pose[0]+=20;tick(500);assert.equal(a.race.phase,'cancelled');
  b.pose[0]-=20;tick(5000);ask(a,invite);tick(36000);assert.equal(b.race.phase,'cancelled');
  ask(a,invite);ask(b,{id:b.race.id,accept:true});
  game.leave(b);assert.equal(a.race.phase,'cancelled');assert.equal(a.trip,null);
});

test('three drivers must all accept, cannot switch cars or skip gates, and time out safely',()=>{
  const {players:[a,b,c],game,ask,tick}=setup();
  ask(a,{...invite,ids:[2,3]});
  const id=a.race.id;
  ask(b,{id,accept:true});assert.equal(a.race.phase,'waiting');
  ask(c,{id,accept:true});assert.equal(a.race.phase,'running');
  const start=a.race.start,origin=a.pose.slice();
  for(const request of [{equip:'ebike'},{taxi:false},{visit:true},{order:'job'},[1,2,3,4],{drive:[1,0]}])
    assert.ok(game.handle(a,request));
  tick(start-1);assert.deepEqual(a.pose,origin);
  assert.equal(a.trip.vehicle,'sedan');
  tick(start+50);game.leave(b);assert.ok(a.race.rows.find(r=>r.id===b.id).out);
  tick(a.race.until+100);
  assert.equal(a.race.phase,'results');assert.ok(a.race.rows.every(r=>r.out));
  assert.equal(a.trip,null);assert.equal(c.vehicle,'ebike');
});

for(const vehicle of classes)for(const [track,route] of courses.entries()){
  test(vehicle+' completes '+route.name+' with the original building collisions and equal times',()=>{
    const {players:[a,b],ask,tick,game}=setup(2);
    ask(a,{...invite,vehicle,track});ask(b,{id:b.race.id,accept:true});
    const {start,until}=a.race;
    assert.deepEqual(a.pose,b.pose);
    for(let t=start;t<=until&&a.race.phase==='running';t+=50){
      const [x,,z,angle]=a.pose,goal=route.points[a.race.rows[0].next];
      const delta=Math.atan2(x-goal.x,z-goal.z)-angle;
      const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
      const drive=[1,Math.abs(turn)<.03?0:-Math.sign(turn)];
      for(const p of [a,b])game.handle(p,{drive});
      tick(t);
    }
    assert.equal(a.race.phase,'results');
    assert.ok(a.race.rows[0].ms>0);
    assert.equal(a.race.rows[0].ms,a.race.rows[1].ms);
    assert.deepEqual(a.race.rows.map(r=>r.rank),[1,1]);
    assert.equal(a.vehicle,'ebike');assert.equal(a.pose[0],assembly.x);
  });
}

test('finish order is based on crossing time, with withdrawals last',()=>{
  const {players:[a,b,c],ask,tick,game}=setup();
  ask(a,{...invite,ids:[2,3],track:1});ask(b,{id:a.race.id,accept:true});ask(c,{id:a.race.id,accept:true});
  const {start,until}=a.race;
  tick(start+50);game.leave(c);
  for(let t=start+100;t<until&&a.race.phase==='running';t+=50){
    for(const p of [a,b]){
      const row=p.race.rows.find(r=>r.id===p.id);
      if(row.ms!=null||p===a&&t<start+2000)continue;
      const [x,,z,angle]=p.pose,goal=courses[1].points[row.next];
      const delta=Math.atan2(x-goal.x,z-goal.z)-angle;
      const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
      game.handle(p,{drive:[1,Math.abs(turn)<.03?0:-Math.sign(turn)]});
    }
    tick(t);
  }
  assert.equal(a.race.phase,'results');
  assert.deepEqual(a.race.rows.map(r=>r.id),[b.id,a.id,c.id]);
  assert.ok(a.race.rows[0].ms<a.race.rows[1].ms);
  assert.equal(a.race.rows[2].out,true);
});

test('two WebSocket clients meet, confirm one loan car and cancel during countdown',async t=>{
  const app=await start({port:0,inviteCode:'racing'});
  const sockets=[];
  t.after(()=>{for(const ws of sockets)ws.terminate();app.close();});
  const wait=(ws,match)=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Timed out: '+match)),4000);
    function read(raw){
      const data=JSON.parse(raw);
      if(match(data)){clearTimeout(timer);ws.off('message',read);resolve(data);}
    }
    ws.on('message',read);
  });
  const users=[];
  for(let i=0;i<2;i++){
    const origin=app.url;
    const response=await fetch(origin+'/api/session',{method:'POST',headers:{origin,'content-type':'application/json'},
      body:JSON.stringify({action:'guest',code:'racing'})});
    const cookie=response.headers.get('set-cookie').split(';')[0];
    const ws=new WebSocket(origin+'/live',{origin,headers:{cookie}});
    sockets.push(ws);await once(ws,'open');
    const joined=wait(ws,d=>d.id);ws.send(JSON.stringify(['racing',0,0]));
    const {players,id}=await joined;
    const [x,y,z,angle]=players.find(p=>p[0]===id).slice(3,7);
    users.push({ws,x,y,z,angle,id});
  }
  for(let i=1;i<=4;i++){
    for(const {ws,x,y,z,angle} of users)ws.send(JSON.stringify([x+2.9*i,y,z,angle]));
    await new Promise(resolve=>setTimeout(resolve,360));
  }
  const [a,b]=sockets;
  const invitation=wait(b,d=>d.race?.phase==='waiting');
  a.send(JSON.stringify({race:{...invite,ids:[users[1].id]}}));
  const {race}=await invitation;
  const staged=sockets.map(ws=>wait(ws,d=>d.trip?.race));
  b.send(JSON.stringify({race:{id:race.id,accept:true}}));
  const [left,right]=await Promise.all(staged);
  assert.equal(left.trip.vehicle,'sedan');assert.deepEqual(left.trip,right.trip);
  const cancelled=wait(a,d=>d.race?.phase==='cancelled');
  b.close();await cancelled;
});
