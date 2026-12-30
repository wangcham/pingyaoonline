import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import WebSocket from 'ws';
import {start} from '../server/main.mjs';
import {buildingCheck} from '../server/blocks.mjs';
import {validPose} from '../server/progress.mjs';
import {catalog,openStore} from '../server/store.mjs';
import {byPlace,nearby,places,schools,gates,milestones,stampReward} from '../dist/exploration.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {spawnPoint} from '../dist/profiles.js';
import {gatePortals} from '../dist/gate-approaches.js';
import {schoolEntrance,schoolToWorld} from '../dist/pingyao-school-data.js';
import {westSiteStops} from '../dist/west-sites-data.js';
import {schoolSites,schoolWorld,schoolGatePoint,schoolSiteStops} from '../dist/school-sites-data.js';
import {dealership} from '../dist/fleet.js';

test('60 distinct ground points include every school and all six city gates',()=>{
  assert.equal(places.length,60);
  assert.equal(byPlace.size,places.length);
  const blocked=buildingCheck();
  for(const p of places){
    assert.ok(validPose([p.x,westGroundHeight(p.x,p.z),p.z,0]),p.name);
    assert.ok(!blocked(p.x,p.z),p.name);
    assert.equal(nearby(new Set(),p.x,p.z),p);
    assert.equal(nearby(new Set([p.id]),p.x,p.z),undefined);
  }
  for(let i=1;i<=64;i++)assert.equal(nearby(new Set(),...spawnPoint(i)).id,'second');
  const campus=places.filter(p=>p.category===schools);
  assert.equal(campus.length,10);
  assert.deepEqual(campus.map(p=>p.name).sort(),catalog.filter(p=>p.kind==='学校').map(p=>p.name).sort());
  for(const {eye:[x,,z],name} of schoolSiteStops.filter(s=>s.name.endsWith(' · 校门'))){
    assert.equal(nearby(new Set(),x,z)?.name,name.split(' · ')[0]);
  }
  for(const school of schoolSites){
    const gate=schoolWorld(school,...schoolGatePoint(school,0,0));
    assert.equal(nearby(new Set(),...gate)?.name,school.name);
  }
  const [x,,z]=westSiteStops.find(s=>s.name==='平遥三中 · 东南门').target;
  assert.equal(nearby(new Set(),x,z)?.id,'third');
  assert.equal(nearby(new Set(),...schoolToWorld(...schoolEntrance.gate))?.id,'pingyao');
  assert.equal(nearby(new Set(),dealership.x,dealership.z).id,'pingyao');
  assert.equal(places.filter(p=>p.category===gates).length,6);
  for(const p of places.filter(p=>p.category===gates)){
    const gate=gatePortals.find(g=>g.name===p.name);
    assert.equal(nearby(new Set(),gate.x,gate.z),p);
  }
});

test('one award per place and account, including concurrent visits, all milestones and restart',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'pingyao-explore-')),path=join(dir,'explore.sqlite');
  let db=openStore(path);
  t.after(async()=>{await db.close();await rm(dir,{recursive:true,force:true});});
  const a=(await db.issue()).id,b=(await db.issue()).id;
  assert.equal(await db.passport(a),null);
  await db.beginExploration(a);
  await db.beginExploration(b);
  assert.equal((await db.wallet(a)).coins,0);
  let sum=0;
  for(const [i,p] of places.entries()){
    const [credit,again]=await Promise.all([db.discover(a,p.id),db.discover(a,p.id)]);
    const bonus=milestones.find(([count])=>count===i+1)?.[1]??0;
    sum+=stampReward+bonus;
    assert.equal(credit.wallet.coins,sum);
    assert.equal(credit.receipt.delta,stampReward+bonus);
    assert.equal(again,undefined);
  }
  assert.equal(sum,780000);
  assert.equal((await db.discover(b,'second')).wallet.coins,5000);
  await db.close();db=openStore(path);
  await db.beginExploration(a);
  assert.deepEqual(await db.passport(a),places.map(p=>p.id));
  assert.deepEqual(await db.passport(b),['second']);
  assert.equal(await db.discover(a,'second'),undefined);
  const wallet=await db.wallet(a);
  assert.equal(wallet.coins,sum);
  assert.deepEqual(wallet.routes,[]);
  assert.match(wallet.ledger[0].reason,/平遥活地图/);
});

async function roomFixture(t){
  const app=await start({port:0,database:':memory:',inviteCode:'book',environment:async()=>({mode:'clear',time:Date.now()})});
  const sockets=[];
  t.after(async()=>{for(const ws of sockets)ws.terminate();await app.close();});
  async function joinRoom(cookie,campus){
    if(!cookie){
      const response=await fetch(app.url+'/api/session',{method:'POST',headers:{origin:app.url,'content-type':'application/json'},body:JSON.stringify({action:'guest',code:'book'})});
      cookie=response.headers.get('set-cookie').split(';')[0];
    }
    const ws=new WebSocket(app.url+'/live',{origin:app.url,headers:{cookie}});
    sockets.push(ws);await once(ws,'open');
    const messages=[];
    ws.on('message',bytes=>messages.push(JSON.parse(bytes)));
    async function ask(data,key){
      const offset=messages.length;
      ws.send(JSON.stringify(data));
      for(let n=0;n<100;n++){
        const reply=messages.slice(offset).find(m=>key in m);
        if(reply)return reply;
        await new Promise(resolve=>setTimeout(resolve,40));
      }
      assert.fail('missing '+key);
    }
    const join=campus===undefined?['book',0,0]:['book',0,0,0,0,0,campus];
    return {ws,cookie,hello:await ask(join,'id'),messages,ask};
  }
  return joinRoom;
}

test('live room uses server position, private progress, and sends no duplicate on reconnect',async t=>{
  const joinRoom=await roomFixture(t);
  const a=await joinRoom(),b=await joinRoom();
  assert.equal(a.hello.passport,null);
  const stamp=await a.ask({explore:true},'discovered');
  assert.equal(stamp.discovered,'second');
  assert.equal(stamp.wallet.coins,5000);
  const school=await a.ask({visit:true},'discovered');
  assert.equal(school.discovered,'pingyao');
  assert.equal(school.wallet.coins,10000);
  assert.ok(!b.messages.some(m=>m.discovered));
  const back=await joinRoom(a.cookie);
  assert.deepEqual(back.hello.passport,['second','pingyao']);
  assert.equal(back.hello.wallet.coins,10000);
  back.ws.send(JSON.stringify({explore:true}));
  await new Promise(resolve=>setTimeout(resolve,600));
  const order=await back.ask({orders:true},'offer');
  assert.equal(order.wallet.coins,10000);
  assert.ok(!back.messages.some(m=>m.discovered));
});

test('campus choices are private by default, optional, independent of assets, and survive reconnects',async t=>{
  const join=await roomFixture(t);
  const observer=await join(),privateChoice={id:'gutao1',visible:false};
  const player=await join(null,privateChoice);
  assert.deepEqual(player.hello.campus,privateChoice);
  assert.deepEqual(player.hello.wallet.assets,[]);
  assert.equal(player.hello.passport,null);
  assert.equal(player.hello.wallet.coins,0);
  const late=await join();
  assert.deepEqual(late.hello.badges,[]);
  assert.ok(!JSON.stringify(late.hello.players).includes('gutao1'));
  assert.equal(observer.messages.find(m=>m.joined?.[0]===player.hello.id).campusTag,null);
  assert.equal(late.hello.campus,null);
  // Every hello contains all purchasable schools in the public catalog.
  assert.ok(!JSON.stringify(observer.messages.slice(1)).includes('gutao1'));
  for(const campus of [{id:'tower',visible:true},{id:'second',visible:1},{id:'unknown',visible:false},'pingyao']){
    await player.ask({campus},'campusError');
  }
  assert.deepEqual((await join()).hello.badges,[]);
  const shared={id:'pingyao',visible:true};
  assert.deepEqual((await player.ask({campus:shared},'campus')).campus,shared);
  const tag=[player.hello.id,shared.id];
  assert.deepEqual((await join()).hello.badges,[tag]);
  assert.deepEqual(observer.messages.find(m=>m.campusChanged).campusChanged,tag);
  const back=await join(player.cookie);
  assert.deepEqual(back.hello.campus,shared);
  await observer.ask([],'clock');
  assert.equal(observer.messages.find(m=>m.joined?.[0]===back.hello.id).campusTag,shared.id);
  await back.ask({campus:privateChoice},'campus');
  await observer.ask([],'clock');
  assert.deepEqual(observer.messages.filter(m=>m.campusChanged).at(-1).campusChanged,[back.hello.id,null]);
  assert.ok(!JSON.stringify(observer.messages.slice(1)).includes('gutao1'));
  const again=await join(player.cookie);
  assert.deepEqual(again.hello.campus,privateChoice);
  assert.equal((await again.ask({campus:null},'campus')).campus,null);
  assert.equal((await join(player.cookie)).hello.campus,null);
});
