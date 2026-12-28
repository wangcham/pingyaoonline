import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {setTimeout as sleep} from 'node:timers/promises';
import WebSocket from 'ws';
import {start} from '../server/main.mjs';

test('wave and horn are validated, shared, rate limited and replayed from room time',async t=>{
  const app=await start({port:0,environment:async()=>({
    time:Date.parse('2026-12-28T07:30:00+08:00'),mode:'clear',temperature:10
  })});
  const sockets=[];
  t.after(async()=>{for(const ws of sockets)ws.terminate();await app.close();});
  const {invite}=await (await fetch(app.url+'/status')).json();
  async function join(){
    const res=await fetch(app.url+'/api/session',{method:'POST',headers:{origin:app.url,'content-type':'application/json'},
      body:JSON.stringify({action:'guest',code:invite})});
    const cookie=res.headers.get('set-cookie').split(';')[0];
    const ws=new WebSocket(app.url.replace('http:','ws:')+'/live',{origin:app.url,headers:{cookie}});
    sockets.push(ws);
    const messages=[],events=[];
    ws.on('message',data=>{
      const msg=JSON.parse(data);
      messages.push(msg);
      if(msg.pedestrians)events.push(...msg.pedestrians.updates);
    });
    async function waitFor(find){
      for(let i=0;i<200;i++){
        const value=find();
        if(value)return value;
        await sleep(25);
      }
      assert.fail('room event timeout '+find);
    }
    const send=data=>ws.send(JSON.stringify(data));
    const read=key=>waitFor(()=>messages.find(m=>m[key])?.[key]);
    await once(ws,'open');
    send([invite,1,0,1,0,0]);
    await read('players');
    send({world:true});
    await read('world');
    return {ws,send,read,messages,events,wave:()=>waitFor(()=>events.find(([,e])=>e.kind==='wave'))};
  }
  const a=await join(),b=await join();
  a.send({horn:true});
  a.send({signal:0});
  const first=await a.wave();
  assert.deepEqual(await b.wave(),first);
  const late=await join();
  assert.deepEqual(await late.wave(),first);
  assert.ok(!b.messages.some(m=>m.horn));
  a.send({orders:true});
  const {id}=await a.read('offer');
  a.send({order:id});
  const trip=await a.read('trip');
  a.send({horn:true});a.send({horn:true});
  const horn=await b.read('horn');
  assert.deepEqual(horn,await a.read('horn'));
  assert.deepEqual(horn,{x:trip.pose[0],z:trip.pose[2]});
  await sleep(300);
  assert.equal(b.messages.filter(m=>m.horn).length,1);
  const rejected=once(late.ws,'close');
  late.send({pedestrians:{updates:[]}});
  assert.equal((await rejected)[0],1008);
});
