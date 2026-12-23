import test from 'node:test';
import assert from 'node:assert/strict';
import {accountQueue,restore,snapshot,walkable,validPose} from '../server/progress.mjs';
import {advance,cruise,dispatch,driveInput,offer,tripState} from '../server/taxi.mjs';
import {worldFeed} from '../server/world.mjs';
import {community} from '../server/community.mjs';
import {dealership} from '../dist/fleet.js';
import {spawnPoint} from '../dist/profiles.js';
import {buildingCheck} from '../server/blocks.mjs';

const clear=()=>false;
const player=()=>({outfit:1,face:2,bottom:3,kind:1,gender:0,pose:[0,0,0,.5],vehicle:'ebike'});

test('walking state contains validated pose and look, no private data or pending offers',()=>{
  const live=player();
  live.account=7;live.offer={id:'pending'};live.tea={ticket:'pending'};
  const state=snapshot(live,0);
  assert.deepEqual(state,{look:[1,2,3,1,0],pose:[0,0,0,.5]});
  assert.ok(restore(player(),state,0,clear));
  assert.equal(restore(player(),state,0,()=>true),false);
  assert.equal(restore(player(),{pose:[0,0,NaN,0]},0,clear),false);
});

test('active job resumes with original absolute deadline and no stale throttle after clock reset',()=>{
  const p=player(),ticket=offer(p).id;
  p.trip=dispatch(p,ticket,9000,clear);
  driveInput(p.trip,[1,1],9000);advance(p.trip,9100,clear);
  p.pose=tripState(p.trip).pose;
  const saved=snapshot(p,9100,100000);
  const again=player();
  assert.ok(restore(again,saved,250,clear,104000));
  assert.equal(again.trip.order.id,ticket);
  assert.equal(again.trip.deadline-250,p.trip.deadline-9100-4000);
  assert.deepEqual(again.pose,p.pose);
  assert.equal(again.trip.speed,0);
  assert.equal(again.trip.pedal,0);
  assert.equal(restore(player(),saved,250,clear,saved.ride.until+1),false);
  assert.equal(restore({...player(),vehicle:'sedan'},saved,250,clear,104000),false);
  p.trip.status='delivered';
  assert.equal(snapshot(p,9200).ride,undefined);
});

test('helicopter resumes safely in hover or rejects a blocked location',()=>{
  const {x,z,angle}=dealership;
  const p={...player(),vehicle:'helicopter'};
  p.trip=cruise(p,[x,0,z,angle],0,clear);
  for(let now=50;now<=2000;now+=50){
    driveInput(p.trip,[0,0,1],now);advance(p.trip,now,clear);
  }
  p.pose=tripState(p.trip).pose;
  const state=snapshot(p,2000);
  assert.equal(state.ride.airborne,true);
  const again={vehicle:p.vehicle};
  assert.equal(restore(again,state,0,clear),true);
  advance(again.trip,50,clear);
  assert.deepEqual(tripState(again.trip).pose,p.pose);
  assert.equal(restore({vehicle:p.vehicle},state,0,()=>true),false);
});

test('movement validates intervening walls and height, preserves the existing spawn road',()=>{
  assert.equal(walkable([0,0,0,0],[4,0,0,0],x=>x>1&&x<1.5),false);
  assert.equal(walkable([0,0,0,0],[0,25,0,0],clear),false);
  assert.equal(validPose([0,0,0,10]),false);
  const blocked=buildingCheck();
  for(let i=1;i<=64;i++){
    const [x,z]=spawnPoint(i);
    assert.ok(walkable([x,2.2,z,0],[x+.15,2.2,z,.5],blocked));
  }
  const [x,z]=spawnPoint(1);
  assert.ok(walkable([x,2.2,z,0],[x+16,2.2,z,.5],blocked));
});

test('account queue orders final save before rejoin, including failure recovery',async()=>{
  const q=accountQueue(),steps=[];
  let release;
  const blocker=new Promise(resolve=>{release=resolve;});
  q.enqueue(1,async()=>{await blocker;steps.push('saved');});
  const failing=q.enqueue(1,()=>{throw Error('failure');});
  q.enqueue(1,()=>steps.push('read'));
  await q.enqueue(2,()=>steps.push('independent'));
  assert.deepEqual(steps,['independent']);
  release();
  await assert.rejects(failing,/failure/);
  await q.drain();
  assert.deepEqual(steps,['independent','saved','read']);
});

function fixture(){
  let now=0;
  const members=new Map(),payments=[];
  for(const id of [1,2,3]){
    const inbox=[];
    members.set(id,{id,account:id+10,pose:[id,0,0,0],expires:Infinity,inbox,
      available:()=>true,reply:m=>inbox.push(m)});
  }
  const interact=community({transfer:async(...args)=>{
    payments.push(args);
    return {sender:{wallet:{coins:0}},recipient:{wallet:{coins:1000}}};
  }},members,()=>now);
  return {a:members.get(1),b:members.get(2),c:members.get(3),interact,payments,tick:ms=>now+=ms};
}

test('high five requires a timely reciprocal action by a nearby pedestrian',async()=>{
  const {a,b,c,interact,tick}=fixture();
  await interact(a,{highFive:b.id});
  assert.equal(b.inbox.at(-1).community.from,a.id);
  assert.equal(c.inbox.length,0);
  await interact(b,{highFive:a.id});
  assert.match(a.inbox.at(-1).community.message,/成功/);
  assert.match(b.inbox.at(-1).community.message,/成功/);
  tick(2000);b.trip={};
  await interact(a,{highFive:b.id});
  assert.match(a.inbox.at(-1).community.message,/下车/);
  b.trip=null;tick(2000);
  await interact(a,{highFive:b.id});
  tick(16000);
  await interact(b,{highFive:a.id});
  assert.equal(a.inbox.at(-1).community.from,b.id);
});

test('tea confirmation expires, rechecks range and only pays the original recipient once',async()=>{
  const {a,b,c,interact,tick,payments}=fixture();
  const invite=async()=>{
    tick(1600);
    await interact(a,{tea:b.id});
    return a.inbox.at(-1).community.ticket;
  };
  const first=await invite();
  await interact(c,{confirmTea:first});
  tick(16000);await interact(a,{confirmTea:first});
  const second=await invite();
  b.pose[0]=80;await interact(a,{confirmTea:second});
  assert.equal(payments.length,0);
  b.pose[0]=2;
  const ticket=await invite();
  await interact(a,{confirmTea:ticket});
  await interact(a,{confirmTea:ticket});
  assert.deepEqual(payments,[[a.account,b.account,ticket]]);
  assert.equal(b.inbox.at(-1).wallet.coins,1000);
});

test('the room broadcasts one observation per refresh and gives late joins the same time anchor',async()=>{
  let now=10,calls=0;
  const messages=[[],[],[]];
  const members=messages.map(inbox=>({reply:packet=>inbox.push(packet)}));
  const feed=worldFeed(async()=>({time:++calls*30000,season:'winter',festival:'春节',mode:'snow'}),()=>now,members);
  await feed.tick();
  assert.equal(calls,0);
  await Promise.all([feed.subscribe(members[0]),feed.subscribe(members[1])]);
  assert.equal(calls,1);
  assert.equal(messages[2].length,0);
  now=510;await feed.subscribe(members[2]);
  assert.deepEqual(messages[0],messages[2]);
  assert.equal(messages[2][0].world.at,10);
  assert.equal(messages[2][0].world.festival,'春节');
  now=30010;await feed.tick();
  assert.equal(calls,2);
  assert.deepEqual(messages[0],messages[1]);
  assert.equal(messages[2].at(-1).world.at,now);
});
