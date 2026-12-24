import {schoolToWorld,schoolBuildings} from '../dist/pingyao-school-data.js';
import {vehicles,dealership,nearDealer} from '../dist/fleet.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,cruise,dispatch,offer,driveInput,tripState} from '../server/taxi.mjs';
import {openStore,catalog} from '../server/store.mjs';
import {pickup,radius,stops,longStops,dailyReward,cargo} from '../dist/street-games.js';
import {deliveryRoute} from '../dist/delivery-navigation.js';

import {buildingCheck} from '../server/blocks.mjs';
function testTrip(to,vehicle='ebike'){
  return dispatch({vehicle,offer:{to,id:'test'}},'test',0,buildingCheck());
}
test('delivery names preserve full sign text and are limited to sourced filling labels',()=>{
  assert.deepEqual(cargo,['黄米枣泥豆沙馅','白糖芝麻花生馅','长山药馅','枣泥馅','豆沙馅','绿豆馅','红豆馅']);
});

test('offers are one-use, random without replacement and always leave the same shop',()=>{
  const player={},seen=new Set();
  for(const pool of [longStops,stops])for(let i=0;i<pool.length;i++){
    const order=pool===stops?offer(player,true):offer(player);
    assert.ok(pool.some(job=>job.id===order.to));
    assert.ok(cargo.includes(order.cargo));
    assert.equal(dispatch(player,'fake',0),null);
    const trip=dispatch(player,order.id,0);
    assert.deepEqual([trip.x,trip.z],[pickup.x,pickup.z]);
    assert.equal(dispatch(player,order.id,0),null);
    seen.add(trip.job.id);
  }
  assert.equal(seen.size,stops.length+longStops.length);
  const old=offer(player);offer(player);
  assert.equal(dispatch(player,old.id,0),null);
});

test('long orders follow roads and update directions after a missed turn',()=>{
  assert.ok(longStops.every(job=>job.length>=1000));
  const goal=longStops.find(job=>job.id==='shun-south');
  const start=deliveryRoute(pickup,goal,-Math.PI/2);
  assert.match(start.cue,/右转进入顺城北路/);
  assert.match(deliveryRoute(pickup,goal,Math.PI/2).cue,/掉头/);
  const south=deliveryRoute({x:-1492.5,z:449.3},goal);
  assert.ok(south.remaining<start.remaining);
  assert.match(south.cue,/环岛/);
  const missed=deliveryRoute({x:-1959.6,z:144.1},goal);
  assert.ok(missed.remaining>start.remaining);
  assert.deepEqual(missed.points.at(-1),{x:goal.x,z:goal.z});
  const flight=deliveryRoute(pickup,goal,0,true);
  assert.equal(flight.points.length,2);
  assert.ok(flight.remaining<start.remaining);
});

test('all destinations reachable with free steering and building collisions',()=>{
  const blocked=buildingCheck();
  for(const spec of vehicles)for(const job of [...stops,...longStops]){
    const t=testTrip(job.id,spec.id);
    if(spec.id==='helicopter'){
      // Take off vertically, turn toward the pin, and fly directly across the roofs.
      let paid=0;
      for(let now=50;now<=t.deadline+100;now+=50){
        const bearing=Math.atan2(t.x-job.x,t.z-job.z);
        const delta=Math.atan2(Math.sin(bearing-t.angle),Math.cos(bearing-t.angle));
        const turn=Math.abs(delta)>.03?-Math.sign(delta):0;
        const climb=job.nearby?4000:7500;
        driveInput(t,[Number(now>climb),turn,Number(now<=climb)],now);
        if(advance(t,now,blocked))paid++;
        assert.ok(t.speed<=spec.speed);
      }
      assert.equal(t.status,'delivered',spec.name+job.name+' at '+[t.x,t.z,t.altitude]);
      assert.equal(paid,1);
      assert.ok(t.altitude>10);
      continue;
    }
    const route=deliveryRoute(pickup,job,t.angle);
    assert.equal(Math.round(route.remaining),job.length);
    assert.ok(!route.cue.includes('掉头'));
    const points=route.points;
    let i=1,settled=0;
    for(let now=50;now<=t.deadline+100;now+=50){
      while(i<points.length-1&&Math.hypot(t.x-points[i].x,t.z-points[i].z)<12)i++;
      const aim=points[i];
      const offset=Math.atan2(t.x-aim.x,t.z-aim.z)-t.angle;
      const delta=Math.atan2(Math.sin(offset),Math.cos(offset));
      const steer=Math.abs(delta)>.03?-Math.sign(delta):0;
      driveInput(t,[1,steer],now);
      if(advance(t,now,blocked))settled++;
      assert.ok(t.speed<=spec.speed);
    }
    assert.equal(t.status,'delivered',spec.name+job.name+' at '+[t.x,t.z]);
    assert.equal(settled,1);
    assert.ok(Math.hypot(t.x-job.x,t.z-job.z)<=radius);
  }
});

test('reverse, deviation, and arrival from arbitrary bearings work without route checkpoints',()=>{
  const t=testTrip('books');
  for(let n=50;n<=1200;n+=50){
    driveInput(t,[-1,1],n);advance(t,n);
  }
  assert.ok(t.x<pickup.x&&t.z>pickup.z&&t.speed<0);
  for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const t=testTrip('mall');
    t.x=t.job.x+(radius+.1)*Math.sin(angle);
    t.z=t.job.z+(radius+.1)*Math.cos(angle);
    t.angle=angle;t.speed=5;
    assert.equal(advance(t,50),true);
  }
});

test('deadline is inclusive, stale input brakes and a timed out order never pays',()=>{
  const trip=testTrip('books');
  driveInput(trip,[1,0],0);
  for(let t=50;t<3000;t+=50)advance(trip,t);
  assert.equal(trip.speed,0);
  assert.ok(Math.hypot(trip.x-pickup.x,trip.z-pickup.z)<2);
  trip.x=trip.job.x-radius-.02;trip.z=trip.job.z;trip.speed=4;trip.lastTick=trip.deadline-50;
  const exact={...trip};
  assert.equal(advance(exact,exact.deadline),true);
  assert.equal(advance(trip,trip.deadline+1),false);
  assert.equal(tripState(trip).status,'expired');
  assert.equal(tripState(trip).seconds,0);
  driveInput(trip,[1,0],trip.deadline+2);
  assert.equal(advance(trip,trip.deadline+50),false);
});

test('four distinct daily destinations, one reward per Shanghai date and account',async t=>{
  const db=openStore(':memory:');t.after(()=>db.close());
  const a=(await db.issue()).id,b=(await db.issue()).id;
  let now=Date.parse('2026-12-23T15:59:59Z');
  t.mock.method(Date,'now',()=>now);
  assert.throws(()=>db.settleTrip(a,'fake'));
  assert.equal((await db.wallet(a)).coins,0);
  for(const id of ['books','books','bike','electric'])assert.equal((await db.settleTrip(a,id)).receipt.daily,0);
  const last=await db.settleTrip(a,'food');
  assert.equal(last.receipt.daily,dailyReward);
  assert.equal(last.wallet.coins,157000);
  assert.equal((await db.settleTrip(a,'food')).receipt.daily,0);
  assert.deepEqual((await db.wallet(b)).routes,[]);
  now+=1000;
  assert.deepEqual((await db.wallet(a)).routes,[]);
  for(const job of stops.slice(0,3))await db.settleTrip(a,job.id);
  assert.equal((await db.settleTrip(a,'food')).receipt.daily,dailyReward);
});

test('prices, account isolation, one-time purchases and additive freight income',async t=>{
  const db=openStore(':memory:');t.after(()=>db.close());
  const a=(await db.issue()).id,b=(await db.issue()).id;
  assert.equal((await db.wallet(a)).coins,0);
  assert.equal((await db.purchase(a,'second')).error,'金币不足');
  assert.equal((await db.purchase(a,'__proto__')).error,'资产不存在');
  for(let i=0;i<6;i++)await db.settleTrip(a,'yimin');
  assert.equal((await db.purchase(a,'second')).error,'金币不足');
  await db.settleTrip(a,'yimin');
  const sale=await db.purchase(a,'second');
  assert.equal(sale.wallet.coins,48000);
  assert.equal(sale.wallet.bonus,1700);
  assert.equal((await db.purchase(a,'second')).error,'你已拥有这项资产');
  for(let i=0;i<6;i++)await db.settleTrip(a,'yimin');
  assert.equal((await db.purchase(a,'cake')).wallet.coins,102200);
  const next=await db.settleTrip(a,'books');
  assert.equal(next.receipt.delta,21900);
  assert.equal(next.wallet.ledger.length,10);
  assert.equal((await db.wallet(b)).coins,0);
  assert.equal(catalog.filter(a=>a.kind==='学校').length,10);
  assert.ok(catalog.every(a=>a.price>=580000&&a.price<=980000));
  assert.equal(new Set(catalog.map(a=>a.id)).size,catalog.length);
});

test('school forecourt, starter vehicle, selection and purchases use the server wallet',async t=>{
  const db=openStore(':memory:');t.after(()=>db.close());
  const a=(await db.issue()).id,b=(await db.issue()).id;
  const {x,z}=dealership;
  assert.ok(nearDealer([x,0,z]));
  const blocked=buildingCheck(),a0=dealership.angle;
  assert.equal(blocked(x,z),false);
  for(let i=0;i<=20;i++)assert.equal(blocked(x-i*Math.sin(a0),z-i*Math.cos(a0)),false);
  // Purchasing a vehicle must never add walls or a false gate to either side.
  for(const side of [-6,6])assert.equal(blocked(x+side*Math.cos(a0)-17*Math.sin(a0),z-side*Math.sin(a0)-17*Math.cos(a0)),false);
  assert.equal(blocked(x-19*Math.sin(a0),z-19*Math.cos(a0),5),false);
  const {u,v}=schoolBuildings[0];
  assert.equal(blocked(...schoolToWorld(u,v)),true);
  assert.equal(nearDealer([pickup.x,0,pickup.z]),false);
  assert.deepEqual((await db.wallet(a)).vehicles,['ebike']);
  assert.equal((await db.wallet(a)).active,'ebike');
  assert.equal((await db.vehicle(a,'trike',true)).error,'金币不足');
  assert.equal((await db.vehicle(a,'sedan',false)).error,'请先购买载具');
  assert.equal((await db.vehicle(a,'fake',true)).error,'没有这款车');
  for(let i=0;i<15;i++)await db.settleTrip(a,'yimin');
  const trike=await db.vehicle(a,'trike',true);
  assert.equal(trike.wallet.active,'trike');
  assert.equal(trike.receipt.delta,-580000);
  assert.ok((await db.vehicle(a,'trike',true)).error);
  assert.equal((await db.vehicle(a,'sedan',true)).wallet.coins,100000);
  assert.equal((await db.vehicle(a,'ebike',false)).wallet.active,'ebike');
  assert.equal((await db.vehicle(a,'trike',false)).wallet.coins,100000);
  assert.equal((await db.wallet(a)).assets.length,0);
  assert.deepEqual((await db.wallet(b)).vehicles,['ebike']);
});

test('vehicle finishes are per account and model, validated and saved with one charge',async t=>{
  const db=openStore(':memory:');t.after(()=>db.close());
  const {id}=await db.issue();
  const before=(await db.settleTrip(id,'yimin')).wallet;
  for(const bad of [-1,8,null,'2',.5]){
    assert.ok((await db.vehicle(id,'bicycle',true,bad)).error);
    assert.deepEqual(await db.wallet(id),before);
  }
  const result=await db.vehicle(id,'bicycle',true,3);
  assert.equal(result.wallet.coins,before.coins-30000);
  assert.equal(result.wallet.paints.bicycle,3);
  await db.vehicle(id,'ebike',false,6);
  const again=await db.vehicle(id,'bicycle',false,5);
  assert.deepEqual(again.wallet.paints,{ebike:6,bicycle:5});
  assert.equal(again.wallet.coins,result.wallet.coins);
  assert.equal(again.wallet.ledger.length,result.wallet.ledger.length);
});

test('school helipad supports lift, hover and landing, with limits and independent controls',()=>{
  const {x,z,angle}=dealership,blocked=buildingCheck();
  const pose=[x,0,z,angle],pilot={vehicle:'helicopter'};
  assert.equal(cruise(pilot,pose,0,()=>true),null);
  const a=cruise(pilot,pose,0,blocked),b=cruise(pilot,pose,0,blocked);
  const start=tripState(a);
  assert.equal(start.airborne,false);
  assert.equal(driveInput(a,[0,0,2],0),false);
  for(let time=50;time<=7500;time+=50){
    driveInput(a,[0,0,1],time);
    advance(a,time,blocked);
    advance(b,time,blocked);
  }
  assert.deepEqual(tripState(b),start);
  const raised=tripState(a);
  assert.ok(raised.airborne&&raised.altitude>28&&raised.pose[1]<=30);
  for(let time=7550;time<=9950;time+=50)advance(a,time,blocked);
  assert.equal(tripState(a).pose[1],raised.pose[1]);
  for(let time=10000;time<=19000;time+=50){
    driveInput(a,[0,0,-1],time);advance(a,time,blocked);
  }
  assert.deepEqual(tripState(a),start);
});
