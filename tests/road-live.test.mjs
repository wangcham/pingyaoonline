import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import WebSocket from 'ws';
import {createRoom} from '../server/room.mjs';

test('two loopback peers, late join, non-drivable wreck, dismount and free garage recall',async t=>{
  const server=createServer(),sockets=[],saved=new Map(),purchases=[];
  const wallet={active:'sedan',vehicles:['ebike','sedan'],coins:135,paints:{sedan:3}};
  const store={
    nickname:async()=>null,passport:async()=>null,wallet:async()=>wallet,
    load:async id=>saved.get(id)??{pose:[-1875+Number(id)*2,2.2,134,0],ride:{vehicle:'sedan',health:id==='1'?0:71}},
    save:async(id,data)=>saved.set(id,data),
    vehicle:async(id,key,buy)=>{purchases.push([key,buy]);return {wallet};}
  };
  const auth={identify:async req=>({id:req.headers['x-test-id'],expires:Date.now()/1000+600})};
  const world={time:Date.parse('2026-12-28T07:30:00+08:00'),mode:'storm',temperature:8};
  const room=createRoom(server,()=>true,'123456',{site:()=>origin,clientIP:()=> '127.0.0.1',auth,store,environment:async()=>world});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  t.after(async()=>{for(const ws of sockets)ws.terminate();await room.stop();server.close();});
  async function join(id){
    const socket=new WebSocket(origin.replace('http:','ws:')+'/live',{origin,headers:{'x-test-id':id}});
    sockets.push(socket);
    const history=[];
    socket.on('message',raw=>history.push(JSON.parse(raw)));
    const send=data=>socket.send(JSON.stringify(data));
    async function wait(match,start=0){
      for(let n=0;n<300;n++){
        const packet=history.slice(start).find(match);
        if(packet)return packet;
        await new Promise(resolve=>setTimeout(resolve,20));
      }
      throw new Error('Missing room response '+match);
    }
    await once(socket,'open');send(['123456',1,1]);
    const hello=await wait(d=>d.players);
    send({world:true});await wait(d=>d.world);
    return {send,wait,history,hello};
  }
  const a=await join('1');
  assert.equal(a.hello.resume.trip.health,0);
  a.send({drive:[1,1]});
  const b=await join('2');
  const both=await b.wait(d=>d.roadTraffic?.states.some(([id,h])=>id===1&&h===0)&&d.roadTraffic.rows.length);
  const same=await a.wait(d=>d.roadTraffic?.at===both.roadTraffic.at);
  const shared=both.roadTraffic.rows.filter(v=>same.roadTraffic.rows.some(w=>w[0]===v[0]));
  assert.ok(shared.length);
  for(const row of shared)assert.deepEqual(row,same.roadTraffic.rows.find(w=>w[0]===row[0]));
  assert.equal(same.roadTraffic.lights,true);
  assert.deepEqual(room.stats().players[0].pose,a.hello.resume.pose);
  a.send({taxi:false});
  assert.ok((await a.wait(d=>d.trip===null)).dismount);
  // One valid walking packet has both ends clear but crosses the other car.
  a.send([-1869,2.2,134,0]);
  assert.deepEqual((await a.wait(d=>d.correction)).correction,a.hello.resume.pose);
  const after=b.history.length;
  a.send({mount:'sedan'});
  const recalled=await a.wait(d=>d.trip?.health===100);
  assert.equal(recalled.trip.vehicle,'sedan');
  assert.equal(recalled.wallet.coins,135);assert.deepEqual(recalled.wallet.vehicles,['ebike','sedan']);
  assert.deepEqual(purchases,[['sedan',false]]);
  await b.wait(d=>d.roadTraffic?.states.some(([id,h])=>id===1&&h===100),after);
  assert.equal(saved.get('1').ride.health,undefined);
  // Losing input must brake the car, then clear the lamps on the idle tick.
  const moving=b.history.length;
  b.send({drive:[1,0]});
  await b.wait(d=>d.trip?.speed>0,moving);
  await b.wait(d=>d.trip?.braking&&d.trip.speed===0,moving);
  await b.wait(d=>d.trip?.braking===false&&d.trip.speed===0,moving);
});
