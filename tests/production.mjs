import {openStore} from '../server/store.mjs';
import {pickup,stopById} from '../dist/street-games.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {request} from 'node:http';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import WebSocket from 'ws';
import {start} from '../server/main.mjs';

const origin='https://play.example.org';
const headers={origin,host:'play.example.org','x-forwarded-for':'192.0.2.1','x-forwarded-proto':'https'};
function http(url,path,body,extra={}){
  const content=body?JSON.stringify(body):'';
  return new Promise((resolve,reject)=>{
    const req=request(url+path,{method:body?'POST':'GET',headers:{
      ...headers,...extra,'content-type':'application/json','content-length':Buffer.byteLength(content)
    }},res=>{
      let text='';
      res.setEncoding('utf8');
      res.on('data',s=>text+=s);
      res.on('end',()=>resolve({status:res.statusCode,text,cookie:res.headers['set-cookie']?.[0]}));
    });
    req.on('error',reject);req.end(content);
  });
}
function waitFor(ws,check,timeout=3000){
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{ws.off('message',read);reject(Error('no message for '+check));},timeout);
    function read(raw){
      const packet=JSON.parse(raw);
      if(check(packet)){clearTimeout(timer);ws.off('message',read);resolve(packet);}
    }
    ws.on('message',read);
  });
}
test('production registration, server-only settlement, purchase, restart and login',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'pingyao-'));
  const config={port:0,origin,database:join(dir,'test.sqlite')};
  let app=await start(config),socket;
  t.after(async()=>{socket?.terminate();app.close();await rm(dir,{recursive:true,force:true});});
  const api=(data,extra)=>http(app.url,'/api/session',data,extra);
  const credentials={name:'driver_one',password:'test-only-long-pass'};
  const login={...credentials,action:'login'};
  async function connect(cookie){
    const ws=new WebSocket(app.url+'/live',{headers:{...headers,cookie}});
    await once(ws,'open');return ws;
  }
  const joinStreet=ws=>ws.send(JSON.stringify(['',1,0,2,0,0]));
  for(const path of ['/admin','/status','/qr'])assert.equal((await http(app.url,path)).status,403);
  assert.equal((await http(app.url,'/index.html')).status,302);
  assert.equal((await http(app.url,'/healthz')).status,200);
  assert.equal((await http(app.url,'/healthz',null,{'x-forwarded-proto':'http'})).status,403);
  assert.equal((await api(login,{origin:'https://wrong.example.org'})).status,403);
  assert.equal((await api({action:'guest'})).status,400);
  const registration=await api({...credentials,action:'register'});
  assert.equal(registration.status,200);
  assert.match(registration.cookie,/HttpOnly.*Secure/);
  const cookie=registration.cookie.split(';')[0];
  socket=await connect(cookie);
  const joined=waitFor(socket,m=>!!m.id);joinStreet(socket);
  const starter=(await joined).wallet;
  assert.equal(starter.coins,0);assert.equal(starter.active,'ebike');
  const remote=waitFor(socket,m=>m.error);
  socket.send('{"purchaseVehicle":"sedan"}');
  assert.match((await remote).error,/平遥中学/);
  const denied=waitFor(socket,m=>m.error);
  socket.send('{"buy":"second"}');assert.equal((await denied).error,'金币不足');
  const invalid=waitFor(socket,m=>m.error);socket.send('{"order":"second"}');
  assert.equal((await invalid).error,'配送单不存在');
  // Ask for shorter drops for the real-time smoke test. Every destination
  // and branch is also exercised through the server physics unit tests.
  let offer,job;
  do{
    if(offer)await new Promise(resolve=>setTimeout(resolve,520));
    const allocation=waitFor(socket,m=>m.offer);
    socket.send('{"orders":true}');
    ({offer}=await allocation);job=stopById.get(offer.to);
  }while(job.length>165);
  const driving=waitFor(socket,m=>!!m.trip);
  socket.send(JSON.stringify({order:offer.id}));
  const initialTrip=(await driving).trip;
  assert.equal(initialTrip.vehicle,'ebike');
  assert.deepEqual(initialTrip.pose.slice(0,3),[pickup.x,2.2,pickup.z]);
  const busy=waitFor(socket,m=>m.error);
  socket.send(JSON.stringify({order:offer.id}));assert.ok((await busy).error);
  socket.send(JSON.stringify([job.x,2,job.z,0]));
  const stationary=await waitFor(socket,m=>m.trip);
  assert.deepEqual(stationary.trip.pose,initialTrip.pose);
  const payment=waitFor(socket,m=>m.receipt,20000);
  const pedal=setInterval(()=>socket.send('{"drive":[1,0]}'),150);
  let settled;
  try{settled=await payment;}finally{clearInterval(pedal);}
  assert.equal(settled.wallet.coins,job.pay);assert.equal(settled.trip.status,'delivered');
  const replay=waitFor(socket,m=>m.error);
  socket.send(JSON.stringify({order:offer.id}));assert.equal((await replay).error,'配送单不存在');
  const seed=openStore(config.database);
  let coins=job.pay;
  try{
    const id=seed.find(credentials.name).id;
    while(coins<580000)coins=seed.settleTrip(id,'yimin').wallet.coins;
  }finally{seed.close();}
  coins-=580000;
  const sale=waitFor(socket,m=>m.receipt);
  socket.send('{"buy":"cake"}');assert.equal((await sale).wallet.coins,coins);
  const visit=waitFor(socket,m=>m.shop);
  socket.send('{"visit":true}');
  assert.equal((await visit).trip.status,'roaming');
  const store=openStore(config.database);
  try{
    const id=store.find(credentials.name).id;
    for(let i=0;i<9;i++)coins=store.settleTrip(id,'yimin').wallet.coins;
  }finally{store.close();}
  await new Promise(resolve=>setTimeout(resolve,310));
  const purchase=waitFor(socket,m=>m.receipt);
  socket.send('{"purchaseVehicle":"sedan"}');
  const car=await purchase;
  assert.equal(car.trip.vehicle,'sedan');
  assert.equal(car.wallet.active,'sedan');
  coins-=880000;assert.equal(car.wallet.coins,coins);
  const closed=once(socket,'close');socket.close();await closed;
  app.close();app=await start(config);
  assert.equal((await api({...login,password:'wrongpassword'})).status,401);
  const fresh=(await api(login)).cookie.split(';')[0];
  assert.equal(JSON.parse((await api(null,{cookie})).text).active,false);
  socket=await connect(fresh);
  const again=waitFor(socket,m=>!!m.id);joinStreet(socket);
  const {wallet}=await again;
  assert.equal(wallet.coins,coins);assert.equal(wallet.bonus,1200);
  assert.deepEqual(wallet.assets,['cake']);assert.equal(wallet.ledger.length,10);
  assert.equal(wallet.active,'sedan');assert.deepEqual(wallet.vehicles,['ebike','sedan']);
  assert.deepEqual(wallet.routes.sort(),[job.id,'yimin'].sort());
  const duplicate=waitFor(socket,m=>m.error);
  socket.send('{"buy":"cake"}');assert.equal((await duplicate).wallet.coins,coins);
  // Observe altitude from a second account without sharing the pilot's wallet or order.
  const watcher=await api({action:'register',name:'observer',password:'observer-only-local'});
  const observer=await connect(watcher.cookie.split(';')[0]);
  t.after(()=>observer.terminate());
  const watching=waitFor(observer,m=>m.id);joinStreet(observer);
  const roster=await watching;
  assert.equal(roster.wallet.active,'ebike');
  const pilot=roster.players.find(row=>row[0]!==roster.id)[0];
  const credit=openStore(config.database);
  try{
    const id=credit.find(credentials.name).id;
    while(coins<980000)coins=credit.settleTrip(id,'yimin').wallet.coins;
  }finally{credit.close();}
  const shop=waitFor(socket,m=>m.shop);
  socket.send('{"visit":true}');await shop;
  await new Promise(resolve=>setTimeout(resolve,320));
  const bought=waitFor(socket,m=>m.receipt);
  socket.send('{"purchaseVehicle":"helicopter"}');
  const helicopter=await bought;
  assert.equal(helicopter.wallet.active,'helicopter');
  assert.equal(helicopter.wallet.coins,coins-980000);
  assert.equal(helicopter.trip.airborne,false);
  const high=waitFor(observer,m=>m.moves?.some(row=>row[0]===pilot&&row[5]==='helicopter'&&row[2]>1));
  socket.send('{"drive":[0,0,1]}');
  assert.ok(!(await high).trip);
  const leave=waitFor(socket,m=>m.error);
  socket.send('{"taxi":false}');assert.match((await leave).error,/降落/);
  const landed=waitFor(socket,m=>m.trip?.airborne===false,4000);
  const descent=setInterval(()=>socket.send('{"drive":[0,0,-1]}'),110);
  try{await landed;}finally{clearInterval(descent);}
  const park=waitFor(socket,m=>m.dismount);
  socket.send('{"taxi":false}');await park;
  const draw=waitFor(socket,m=>m.offer);
  socket.send('{"orders":true}');
  const takeoff=waitFor(socket,m=>m.trip?.order);
  socket.send(JSON.stringify({order:(await draw).offer.id}));
  assert.equal((await takeoff).trip.vehicle,'helicopter');
  observer.close();
  const revoked=once(socket,'close');
  await api({action:'logout'},{cookie:fresh});assert.equal((await revoked)[0],4001);
});

test('two drivers sharing a destination have private offers, timers, cancellations and payouts',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'pingyao-shared-'));
  const app=await start({port:0,origin,database:join(dir,'two.sqlite')});
  const sockets=[];
  t.after(async()=>{
    for(const ws of sockets)ws.terminate();
    app.close();
    await rm(dir,{recursive:true,force:true});
  });
  async function joinPlayer(name,cookie){
    if(!cookie){
      const account=await http(app.url,'/api/session',{action:'register',name,password:'local-test-only'});
      assert.equal(account.status,200);
      cookie=account.cookie.split(';')[0];
    }
    const ws=new WebSocket(app.url+'/live',{headers:{...headers,cookie}});
    sockets.push(ws);
    const packets=[];
    ws.on('message',raw=>packets.push(JSON.parse(raw)));
    await once(ws,'open');
    const ask=(data,check)=>{
      const result=waitFor(ws,check);
      ws.send(JSON.stringify(data));
      return result;
    };
    const {wallet}=await ask(['',1,0,2,0,0],m=>m.id);
    return {ws,packets,ask,wallet,cookie};
  }
  const [a,b]=await Promise.all(['driver_alpha','driver_beta'].map(name=>joinPlayer(name)));
  const job=stopById.get('second');
  async function draw(player){
    for(let i=0;i<stopById.size;i++){
      if(i)await new Promise(resolve=>setTimeout(resolve,550));
      const {offer}=await player.ask({orders:true},m=>m.offer);
      if(offer.to===job.id)return offer.id;
    }
    assert.fail('missing destination in personal draw');
  }
  const [first,second]=await Promise.all([draw(a),draw(b)]);
  assert.notEqual(first,second);
  assert.equal((await a.ask({order:second},m=>m.error)).error,'配送单不存在');
  const [one,two]=await Promise.all([a.ask({order:first},m=>m.trip),b.ask({order:second},m=>m.trip)]);
  assert.deepEqual(one.trip.pose,two.trip.pose);
  assert.equal(two.trip.seconds,job.seconds);
  await a.ask({taxi:false},m=>m.trip===null);
  await new Promise(resolve=>setTimeout(resolve,1100));
  await a.ask({orders:true},m=>m.offer);
  const closed=once(a.ws,'close');
  a.ws.close();await closed;
  const again=await joinPlayer(null,a.cookie);
  const ongoing=await waitFor(b.ws,m=>m.trip);
  assert.equal(ongoing.trip.order.id,second);
  assert.ok(ongoing.trip.seconds<job.seconds);
  const paid=waitFor(b.ws,m=>m.receipt,8000);
  const pedal=setInterval(()=>b.ws.send('{"drive":[1,0]}'),150);
  let result;
  try{result=await paid;}finally{clearInterval(pedal);}
  assert.equal(result.trip.status,'delivered');
  assert.equal(result.wallet.coins,job.pay);
  assert.deepEqual(result.wallet.routes,[job.id]);
  assert.equal((await b.ask({order:second},m=>m.error)).error,'配送单不存在');
  const {wallet}=await again.ask({orders:true},m=>m.offer);
  assert.equal(wallet.coins,0);
  assert.deepEqual(wallet.routes,[]);
  assert.deepEqual(wallet.ledger,[]);
  for(const p of [...a.packets,...again.packets]){
    assert.notEqual(p.offer?.id,second);
    assert.notEqual(p.trip?.order.id,second);
    assert.ok(!p.receipt);
  }
  assert.ok(b.packets.every(p=>p.offer?.id!==first&&(!('trip' in p)||p.trip?.order.id===second)));
  assert.equal(b.packets.filter(p=>p.receipt).length,1);
});
