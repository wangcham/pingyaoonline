import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import WebSocket from 'ws';
import {start} from '../server/main.mjs';
import {validPose} from '../server/room.mjs';
import {spawnPoint,validProfile} from '../dist/profiles.js';

async function guest(url,code){
  const response=await fetch(url+'/api/session',{method:'POST',headers:{origin:url,'content-type':'application/json'},
    body:JSON.stringify({action:'guest',code})});
  assert.equal(response.status,200);
  return response.headers.get('set-cookie').split(';')[0];
}

test('invite-only multiplayer, validated movement, presence and local dashboard',async t=>{
  const app=await start({port:0});
  const sockets=[];
  t.after(()=>{for(const socket of sockets)socket.terminate();app.close();});
  const status=()=>fetch(app.url+'/status').then(r=>r.json());
  const {invite}=await status();
  assert.ok(/^\d{6}$/.test(invite));
  assert.ok((await fetch(app.url+'/admin')).ok);
  assert.equal((await fetch(app.url+'/server/main.mjs')).status,404);
  assert.equal((await fetch(app.url+'/.env')).status,404);
  const tile=await fetch(app.url+'/tiles/0_0').then(r=>r.json());
  assert.ok(tile.parts.length>0&&tile.parts.length%14===0);
  assert.ok(tile.ground.length>0&&tile.ground.length%10===0);
  const connect=async()=>{
    const ws=new WebSocket(app.url.replace('http:','ws:')+'/live',{origin:app.url,headers:{cookie:await guest(app.url,invite)}});
    sockets.push(ws);await once(ws,'open');return ws;
  };
  const wait=(ws,type)=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{ws.off('message',read);reject(new Error('Timed out: '+type));},2000);
    function read(bytes){
      const msg=JSON.parse(bytes);
      if(type in msg){clearTimeout(timer);ws.off('message',read);resolve(msg);}
    }
    ws.on('message',read);
  });
  async function reject(profile,code){
    const ws=await connect(),closed=once(ws,'close');
    ws.send(JSON.stringify(profile));assert.equal((await closed)[0],code);
  }
  await reject(['000000',0,0],4003);
  await reject([invite,8,1],4003);
  await reject([invite,1,'a'],4003);
  await reject([invite,1,0,8,0,0],4003);
  await reject([invite,1,0,4,2,0],4003);
  await reject([invite,1,0,4,1,3],4003);
  await reject([invite,1,0,4],4003);
  assert.equal((await status()).players.length,0);
  const players=[];
  for(let n=1;n<=5;n++){
    const ws=await connect(),joined=wait(ws,'players');
    const notice=n>1?wait(players[0],'joined'):null;
    ws.send(JSON.stringify([invite,n,2,5-n,n%2,n%3]));
    const packet=await joined;
    assert.equal(packet.players.length,n);
    assert.equal(packet.id,n);
    assert.ok(!('city' in packet)&&!('games' in packet));
    assert.ok(!('claimed' in packet.wallet)&&!('contribution' in packet.wallet));
    assert.ok(Number.isFinite(packet.clock));
    assert.deepEqual(packet.players.at(-1).slice(7,10),[5-n,n%2,n%3]);
    if(notice)assert.deepEqual((await notice).joined.slice(0,3),[n,n,2]);
    players.push(ws);
  }
  const [a,b,c]=players;
  const signal=wait(b,'signal'),echo=wait(a,'signal');
  a.send(JSON.stringify({signal:2}));
  assert.deepEqual((await signal).signal,[1,2]);
  assert.deepEqual((await echo).signal,[1,2]);
  const allocation=wait(b,'offer');
  b.send(JSON.stringify({orders:true}));
  const {offer}=await allocation;
  const taxi=wait(b,'trip');
  b.send(JSON.stringify({order:offer.id}));
  assert.equal((await taxi).trip.order.to,offer.to);
  const pulse=wait(a,'clock');
  a.send('[]');assert.ok(Number.isFinite((await pulse).clock));
  const [x,z]=spawnPoint(1),pose=[x+.5,2.1,z,1.2];
  const move=wait(c,'moves');
  a.send(JSON.stringify(pose));
  let poses=(await move).moves;
  if(!poses.some(row=>row[0]===1))poses=(await wait(c,'moves')).moves;
  assert.deepEqual(poses.find(row=>row[0]===1),[1,...pose,false]);
  const report=await status();
  assert.equal(report.players.length,5);
  assert.deepEqual(report.players.map(p=>[p.bottom,p.kind,p.gender]),[[4,1,1],[3,0,2],[2,1,0],[1,0,1],[0,1,2]]);
  assert.deepEqual(report.players[0].pose,pose);
  const changed=wait(b,'look');
  a.send(JSON.stringify({look:[7,1,7,0,2]}));
  assert.deepEqual((await changed).look,[1,7,1,7,0,2]);
  const edited=(await status()).players[0];
  assert.equal(edited.kind,0);assert.equal(edited.gender,2);
  assert.deepEqual(edited.pose,pose);
  const kicked=wait(a,'left');
  const invalidLook=once(players[4],'close');
  players[4].send(JSON.stringify({look:[0,1,2,1,9]}));
  assert.equal((await invalidLook)[0],1008);
  assert.equal((await kicked).left,5);
  const left=wait(a,'left');b.close();
  assert.equal((await left).left,2);
  const afterLeave=await status();
  assert.equal(afterLeave.players.length,3);

  const noChat=once(c,'close');c.send(JSON.stringify({text:'hello'}));
  assert.equal((await noChat)[0],1008);
  const invalid=once(a,'close');a.send(JSON.stringify([1000,2,1000,0]));
  assert.equal((await invalid)[0],1008);
  assert.equal(validPose([0,0,0,NaN]),false);
  assert.equal(validPose([0,0,0,0,'text']),false);
  assert.equal(validProfile(-1,0),false);
  assert.equal(validProfile(0,.2),false);
  const another=await connect(),joined=wait(another,'players');
  another.send(JSON.stringify([invite,1,0]));
  assert.equal((await joined).id,6);
});

test('32 players share one street, late join receives the cast, vacant spawn is reused',async t=>{
  const app=await start({port:0}),clients=[];
  t.after(()=>{for(const c of clients)c.ws.terminate();app.close();});
  const status=()=>fetch(app.url+'/status').then(r=>r.json());
  const {invite}=await status();
  async function join(){
    const ws=new WebSocket(app.url.replace('http:','ws:')+'/live',{origin:app.url,headers:{cookie:await guest(app.url,invite)}});
    const c={ws,roster:new Set(),seen:new Set(),plan:null};
    clients.push(c);
    ws.on('message',bytes=>{
      const m=JSON.parse(bytes);
      if(m.id){c.id=m.id;c.slot=m.slot;for(const [id] of m.players)c.roster.add(id);}
      if(m.joined)c.roster.add(m.joined[0]);
      if(m.left)c.roster.delete(m.left);
      if(m.plan)c.plan=m.plan;
      if(m.offer)ws.send(JSON.stringify({order:m.offer.id}));
      if(m.trip)c.trip=m.trip;
      for(const [id] of m.moves??[])c.seen.add(id);
    });
    await once(ws,'open');ws.send(JSON.stringify([invite,6,0,6,1,0]));
    await once(ws,'message');return c;
  }
  async function until(check){
    for(let i=0;i<200;i++){
      if(check())return;
      await new Promise(resolve=>setTimeout(resolve,15));
    }
    assert.fail('street updates not received');
  }
  await Promise.all(Array.from({length:32},join));
  await until(()=>clients.every(c=>c.roster.size===32));
  const first=await status();
  assert.equal(first.peak,32);
  assert.equal(first.players.length,32);
  assert.equal(new Set(first.players.map(p=>p.pose.join(','))).size,32);
  assert.ok(first.crowd.shared>=15);
  const {compilePlan}=await import('../dist/street-plan.js');
  const normalized=c=>compilePlan(c.plan)(...spawnPoint(c.slot),71)
    .map(({range,...rest})=>rest).sort((a,b)=>a.id.localeCompare(b.id));
  assert.equal(first.crowd.cells,1);
  assert.equal(first.crowd.residents.length,first.crowd.shared);
  for(const c of clients){
    assert.deepEqual(normalized(c),normalized(clients[0]));
    const [x,z]=spawnPoint(c.slot);
    c.ws.send(JSON.stringify([x+.15,2.2,z,.5]));
  }
  await until(()=>clients.every(c=>c.seen.size===32));
  for(const c of clients.slice(0,12))c.ws.send(JSON.stringify({orders:true}));
  await until(()=>clients.slice(0,12).every(c=>c.trip));
  assert.equal((await status()).players.filter(p=>p.driving).length,12);
  const out=clients.pop();
  out.ws.close();await once(out.ws,'close');
  await until(()=>clients.every(c=>!c.roster.has(out.id)));
  const late=await join();
  assert.equal(late.slot,out.slot);
  assert.equal(late.id,33);
  assert.equal((await status()).players.filter(p=>p.driving).length,12);
  assert.deepEqual(normalized(late),normalized(clients[0]));
  const denied=once(late.ws,'close');
  late.ws.send(JSON.stringify({plan:{paths:[]}}));
  assert.equal((await denied)[0],1008);
});

test('the server replaces the street plan on crossing and on returning home',async t=>{
  const app=await start({port:0});
  const {invite}=await fetch(app.url+'/status').then(r=>r.json());
  const ws=new WebSocket(app.url.replace('http:','ws:')+'/live',{origin:app.url,headers:{cookie:await guest(app.url,invite)}});
  t.after(()=>{ws.terminate();app.close();});
  if(ws.readyState!==WebSocket.OPEN)await once(ws,'open');
  const plans=[];
  ws.on('message',data=>{
    const packet=JSON.parse(data);
    if(packet.plan)plans.push(packet.plan);
  });
  ws.send(JSON.stringify([invite,6,0,6,1,0]));
  await once(ws,'message');
  const [x,z]=spawnPoint(1);
  for(let i=1;i<=8;i++){
    await new Promise(resolve=>setTimeout(resolve,230));
    ws.send(JSON.stringify([x+2*i,2.2,z,1.5]));
  }
  ws.send(JSON.stringify([x,2.2,z,1.5]));
  const pulse=new Promise(resolve=>ws.on('message',data=>{if('clock' in JSON.parse(data))resolve();}));
  ws.send('[]');
  await Promise.race([pulse,new Promise((_,reject)=>setTimeout(()=>reject(Error('pulse timeout')),2000).unref())]);
  assert.equal(plans.length,3);
  assert.notEqual(plans[0].x,plans[1].x);
  assert.deepEqual(plans[0],plans[2]);
});

test('fixed alphabetic LAN invite and precomputed distant streets',async t=>{
  const app=await start({port:0,inviteCode:'localtest'});
  t.after(()=>app.close());
  const info=await fetch(app.url+'/status').then(r=>r.json());
  assert.equal(info.invite,'localtest');
  assert.ok(await guest(app.url,info.invite));
  const far=await fetch(app.url+'/tiles/far_1_0').then(r=>r.json());
  assert.ok(far['3_0'].parts.length>0);
  assert.ok(far['3_0'].ground.length>0);
  assert.ok(!('walls' in far['3_0']));
  assert.deepEqual(await fetch(app.url+'/tiles/far_999_999').then(r=>r.json()),{});
});
