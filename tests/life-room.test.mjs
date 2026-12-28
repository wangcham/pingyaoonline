import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import WebSocket from 'ws';
import {lifeWeather} from '../dist/life-weather.js';
import {sceneClock} from '../dist/sky.js';
import {trafficProfile} from '../server/traffic-flow.mjs';
import {activeAction,validAction} from '../dist/life-actions.js';
import {lifeRoom,streetKinds} from '../server/life-room.mjs';
import {createEnvironment} from '../server/environment.mjs';
import {start} from '../server/main.mjs';
import {stationWorld} from '../dist/gucheng-station-data.js';
import {liugenGardenPoint} from '../dist/liugen-garden.js';
import {plazaWalks} from '../dist/pedestrian-paths.js';
import {sampleScene} from '../dist/life-street.js';

const day=Date.parse('2026-12-28T12:00:00+08:00');
test('observations keep precipitation quantities, extremes and night lighting',async()=>{
  const snapshot=createEnvironment(async url=>({ok:true,json:async()=>url.includes('open-meteo')?
    {current:{temperature_2m:6,weather_code:61,rain:1.2,showers:.4,wind_speed_10m:18,time:'2026-12-28T12:00'}}:
    {sysTime2:'2026-12-28 12:00:00'}}),()=>day);
  const report=await snapshot();
  assert.equal(report.rain,1.6);
  assert.equal(report.wind,18);
  const heavy=lifeWeather(report),rain=lifeWeather('rain'),storm=lifeWeather('storm');
  assert.ok(rain.umbrella&&rain.pace>1&&!rain.shelter&&rain.wipers>0);
  assert.ok(heavy.heavy&&heavy.lights&&heavy.traffic<rain.traffic&&heavy.flow<rain.flow&&heavy.wipers>rain.wipers);
  assert.ok(storm.flow<heavy.flow&&storm.traffic<heavy.traffic&&storm.shelter);
  const snow=lifeWeather({mode:'snow',wind:47});
  assert.ok(snow.blizzard&&snow.cold&&snow.pace<1&&!snow.umbrella);
  assert.equal(lifeWeather({mode:'clear',temperature:null}).cold,false);
  assert.ok(lifeWeather({temperature:34},14).hot&&lifeWeather({temperature:34},14).umbrella);
  assert.ok(lifeWeather('clear',23).lights&&!lifeWeather({temperature:34},23).hot);
});
test('headlights and shade follow the dated Pingyao sky, including between weather reports',()=>{
  const summer=Date.parse('2026-06-21T12:00:00+08:00');
  for(const date of [day,summer,day]){
    const report={time:date,mode:'clear',temperature:34};
    for(const minutes of [0,330,390,720,1040,1080,1150,1260]){
      const epoch=date+(minutes-720)*60000;
      const expected=sceneClock(minutes,epoch).night;
      const weather=lifeWeather(report,minutes/60);
      assert.equal(weather.night,expected);
      assert.equal(weather.lights,expected);
      assert.equal(trafficProfile(epoch,report).lights,expected);
      assert.equal(lifeWeather({...report,time:epoch}).lights,expected);
      if(expected)assert.ok(!weather.hot&&!weather.umbrella);
    }
  }
  assert.ok(lifeWeather({time:summer,mode:'rain',rain:2},12).lights);
  assert.ok(!lifeWeather({time:summer,mode:'clear'},12).lights);
});
test('activities depend on place and time, severe weather cancels outdoor gatherings',()=>{
  assert.ok(streetKinds('school',day,{}).includes('school'));
  assert.ok(!streetKinds('school',day-86400000,{}).includes('school'));
  assert.ok(streetKinds('oldTown',day,{}).includes('tour'));
  assert.ok(streetKinds('park',day+7*3600000,{}).includes('dance'));
  assert.ok(!streetKinds('park',day+7*3600000,{mode:'snow'}).includes('dance'));
  assert.ok(!streetKinds('park',day+7*3600000,{mode:'clear',temperature:-8}).includes('dance'));
  assert.ok(!streetKinds('gardenBoard',day+6*3600000,{mode:'clear'}).includes('chess'));
  assert.ok(!streetKinds('oldTown',day+6*3600000,{mode:'clear',temperature:34}).includes('shade'));
  assert.ok(streetKinds('gardenBoard',Date.parse('2026-06-21T18:00:00+08:00'),{mode:'clear'}).includes('chess'));
  assert.deepEqual(streetKinds('park',day,{mode:'rain'}),['rain']);
  assert.deepEqual(streetKinds('park',day,{mode:'rain',rain:2}),[]);
  assert.deepEqual(streetKinds('waitingBay',day,{mode:'rain',rain:2}),['shelter']);
  assert.deepEqual(streetKinds('park',day,{mode:'storm'}),[]);
  assert.deepEqual(streetKinds('park',day-9*3600000,{}),[]);
});
test('student scenes follow the school gate clock, activity calendar and Beijing date rollover',()=>{
  const school=(date,weather={})=>streetKinds('school',Date.parse(date+'+08:00'),weather).includes('school');
  assert.equal(school('2026-12-28T11:35'),true);
  assert.equal(school('2026-12-28T12:35'),false);
  assert.equal(school('2026-12-28T17:09:59'),false);
  assert.equal(school('2026-12-28T17:10'),true);
  assert.equal(school('2026-12-28T18:30'),false);
  assert.equal(school('2026-12-28T12:00',{time:day,festival:'腊八节'}),true);
  assert.equal(school('2026-12-28T12:00',{time:day,festival:'春节'}),false);
  assert.equal(school('2026-12-29T12:00',{time:day,festival:'春节'}),true);
  for(const date of ['2026-10-05','2027-05-03','2026-12-27']){
    assert.equal(school(date+'T12:00'),false);
    assert.ok(!streetKinds('west',Date.parse(date+'T17:45+08:00'),{}).includes('school'));
  }
  assert.equal(school('2026-10-08T17:45'),true);
});
test('a second player or parked driver in the planned path diverts the group before spawning',()=>{
  for(const [x,z,trip,expectedZ] of [[6,0,null,9],[12,1.7,{},9],[12,1.7,null,0]]){
    const paths=[0,9].map(offset=>['path',0,offset,1,0,24,.3,2,'park']);
    const world={at:()=>day,weather:{mode:'clear'}};
    let now=0;
    const members=new Map([[1,{id:1,pose:[0,0,0,0]}],[2,{id:2,pose:[x,0,z,0],trip}]]);
    for(const peer of members.values())Object.assign(peer,{world:true,plan:{paths},
      reply(packet){this.event=packet.streetScene;}});
    const room=lifeRoom({members,world,clock:()=>now,random:()=>0,blocked:()=>false});
    room.tick();now=10000;room.tick();
    assert.equal(members.get(1).event.kind,'tour');
    assert.equal(members.get(1).event.z,expectedZ);
    assert.deepEqual(members.get(1).event,members.get(2).event);
  }
});
test('nearby peers get one event with identical timing, late join, expiry and cooldown',()=>{
  const replies=[],members=new Map();
  let now=0;
  const world={at:t=>day+t,weather:{mode:'clear'}};
  const room=lifeRoom({members,clock:()=>now,broadcast(){},world,blocked:()=>false,random:()=>0});
  const join=(id,x)=>{
    const paths=[['cross',0,0,1,0,26,.3,2,'park',[[4,1]]],['path',0,0,1,0,24,.3,2,'park']];
    members.set(id,{id,pose:[x,0,0,0],plan:{paths},world:true,reply:m=>replies.push([id,m.streetScene])});
  };
  join(1,0);join(2,2);join(3,100);
  room.tick();now=10000;room.tick();
  assert.equal(replies.length,2);
  const event=replies[0][1];
  assert.equal(event.x,12);
  assert.deepEqual(replies[1],[2,event]);
  join(4,4);now+=5000;room.tick();
  assert.deepEqual(replies[2],[4,event]);
  now=event.end;room.tick();
  assert.deepEqual(replies.slice(3),[[1,null],[2,null],[4,null]]);
  now+=50000;room.tick();assert.equal(replies.length,6);
  now+=60000;room.tick();assert.equal(replies.length,6); // Last arrival is still on the route.
  members.get(4).pose[2]=3;
  now+=35000;room.tick();assert.equal(replies.length,9);
  world.weather.mode='storm';now+=5000;room.tick();
  assert.deepEqual(replies.at(-1),[4,null]);
});
test('the nearest tour member answers within twelve metres of their current position, including for late observers',()=>{
  let now=0;
  const world={at:()=>day,weather:{mode:'clear'}};
  const paths=[['path',0,0,1,0,24,.3,2,'park']];
  const members=new Map(),room=lifeRoom({members,world,clock:()=>now,random:()=>0,blocked:()=>false,broadcast(){}});
  function join(id,x){
    const peer={id,pose:[x,0,0,0],world:true,plan:{paths},messages:[],
      reply({streetScene}){this.messages.push(structuredClone(streetScene));}};
    members.set(id,peer);return peer;
  }
  const near=join(1,-5),far=join(2,23);
  room.tick();now=10000;room.tick();
  const initial=near.messages[0];
  assert.equal(initial.kind,'tour');
  room.action(far,['photo',false,0,0]);
  assert.equal(near.messages.length,1,'a distant actor cannot respond just because the route midpoint is close');
  room.action(near,['photo',false,0,0]);
  assert.equal(near.messages.length,2);
  const reply=near.messages[1];
  assert.equal(reply.replyIndex,2);
  const late=join(3,-4);
  now+=600;room.flush(now);
  assert.deepEqual(late.messages,[reply]);
  const greeting=sampleScene(reply,now,2);
  assert.equal(greeting.state[0],'wave');
  assert.equal(greeting.x,sampleScene(initial,now,2).x);
  assert.equal(greeting.yaw,sampleScene(initial,now,2).yaw);
  assert.deepEqual(sampleScene(reply,now,0),sampleScene(initial,now,0));
  now+=3200;
  assert.deepEqual(sampleScene(reply,now,2),sampleScene(initial,now,2));
  now=initial.end-900;
  room.action(near,['wave',false,0,0]);
  assert.equal(near.messages.length,2);
  room.action(far,['photo',false,0,0]);
  assert.equal(far.messages.at(-1).replyIndex,0);
});
test('a short network burst retains the final action, while clear and boarding discard pending poses',()=>{
  let now=200;
  const p={id:1,pose:[0,0,0,0]},members=new Map([['a',p]]),out=[];
  const room=lifeRoom({members,clock:()=>now,broadcast:(packet,except)=>out.push([packet.life,except])});
  const play=name=>room.action(p,[name,false,0,0],'a');
  play('phone');now+=10;play('crouch');now+=5;play('call');
  room.flush(now);assert.equal(out.length,1);
  now=300;room.flush(now);
  assert.deepEqual(out.at(-1),[[1,215,['call',false,0,0]],'a']);
  assert.deepEqual(room.snapshot(),[out.at(-1)[0]]);
  now+=10;play('phone');play('');now+=120;room.flush(now);
  assert.equal(out.length,3);assert.deepEqual(room.snapshot(),[]);
  play('crouch');now+=10;play('phone');
  p.driver={id:2};room.flush(now);
  assert.equal(out.at(-1)[0][2][0],'');
  p.driver=null;now+=120;room.flush(now);
  assert.equal(out.length,5);assert.deepEqual(room.snapshot(),[]);
  play('wave');now+=10;play('jump');now+=900;room.flush(now);
  assert.equal(out.at(-1)[0][2][0],'');
  assert.deepEqual(room.snapshot(),[]);
});
test('a late observer sees a scene without waiting for the next five-second planning tick',()=>{
  const world={at:()=>day,weather:{mode:'clear'}};
  let now=0;
  const initial={id:1,pose:[0,0,0,0],world:true,plan:{paths:[['path',0,0,1,0,24,.3,2,'park']]},
    reply(packet){this.event=packet.streetScene;}};
  const members=new Map([['a',initial]]);
  const room=lifeRoom({members,world,clock:()=>now,random:()=>0,blocked:()=>false});
  room.tick();now=10000;room.tick();room.flush(now);
  const packets=[],late={id:2,pose:[4,0,0,0],world:true,reply:packet=>packets.push(packet.streetScene)};
  members.set('b',late);now+=500;room.flush(now);
  assert.deepEqual(packets,[initial.event]);
  now+=500;room.flush(now);assert.equal(packets.length,1);
  late.pose[0]=70;now+=500;room.flush(now);assert.equal(packets.at(-1),null);
  late.pose[0]=4;now=initial.event.end;room.flush(now);
  assert.equal(packets.length,2);assert.equal(initial.event,null);
});
test('bounded action messages reject unknown names, forged height, types and extra coordinates',()=>{
  for(const state of [['unknown',false,0,0],['constructor',false,0,0],['sit',true,90,12],
    ['lean',false,0,-1],['phone',1,0,0],['',false,0,0,0],['jump',false,0,NaN],null]){
    assert.equal(validAction(state),false);
  }
  assert.ok(validAction(['sit',false,43,32]));
  assert.ok(validAction(['sit',false,60,42,20]));
  assert.ok(!validAction(['sit',false,60,42,66]));
  assert.deepEqual(activeAction(['photo',true,0,0],4),['',true,0,0]);
});
test('the original waiting bay shelters people, responders and observers share a single reply',()=>{
  let now=0;
  const world={weather:{mode:'rain',rain:2},at:()=>day};
  const [x,z]=stationWorld(100,-70),members=new Map();
  for(let id=1;id<=3;id++)members.set(id,{id,world:true,plan:{paths:[]},
    pose:[x,0,z,0],messages:[],reply({streetScene}){this.messages.push(structuredClone(streetScene));}});
  const room=lifeRoom({world,clock:()=>now,members,blocked:()=>false,broadcast(){},random:()=>0});
  room.tick();now=10000;room.tick();
  const [a,b,c]=members.values();
  assert.equal(a.messages[0].kind,'shelter');
  assert.deepEqual([a.messages[0].x,a.messages[0].z],stationWorld(103.25,-70));
  room.action(a,['wave',false,0,0]);
  assert.equal(b.messages[1].replyAt,now);
  const responder=sampleScene(b.messages[1],now+700,0);
  assert.ok(Math.cos(responder.yaw-Math.atan2(x-responder.x,z-responder.z))>.999);
  assert.deepEqual(a.messages,c.messages);
  now+=1000;room.action(c,['wave',false,0,0]);
  assert.equal(b.messages.length,2);
  const other=sampleScene(c.messages[0],now,1);
  c.pose=[other.x+2*c.messages[0].dx,0,other.z+2*c.messages[0].dz+1,0];
  now+=4100;room.action(c,['wave',false,0,0]);
  assert.equal(a.messages.at(-1).replyIndex,1);
  const turning=sampleScene(a.messages.at(-1),now+700,1);
  assert.ok(Math.cos(turning.yaw-Math.atan2(c.pose[0]-turning.x,c.pose[2]-turning.z))>.999);
  world.weather={mode:'clear'};room.tick();
  assert.equal(b.messages.at(-1),null);
});
test('park centre still has room for dancing, chess is confined to the unoccupied garden board',()=>{
  const paths=plazaWalks().filter(p=>p[8]==='park');
  const [,x,z,dx,dz,span]=paths[0];
  function trigger([u,v],hour,weather,plan=[]){
    let now=0,scene;
    const world={weather,at:()=>day+(hour-12)*3600000};
    const p={id:1,world:true,plan:{paths:plan},pose:[u,0,v,0],reply:m=>scene=m.streetScene};
    const members=new Map([[1,p]]);
    const room=lifeRoom({world,clock:()=>now,members,blocked:()=>false,broadcast(){},random:()=>0});
    room.tick();now=10000;room.tick();
    return scene;
  }
  const middle=[x+dx*span/2,z+dz*span/2];
  const dance=trigger(middle,19,{mode:'clear'},paths);
  assert.equal(dance.kind,'dance');
  assert.ok(Math.hypot(dance.x-middle[0],dance.z-middle[1])>=5);
  const observer=liugenGardenPoint(13.32,9);
  const chess=trigger(observer,10,{mode:'clear'});
  assert.equal(chess.kind,'chess');
  assert.deepEqual([chess.x,chess.z],liugenGardenPoint(13.32,13.19));
  for(let i=0;i<3;i++){
    const sample=sampleScene(chess,15000,i);
    assert.equal(sample.state[0],i===2?'':'sit');
    assert.ok(Math.abs(Math.atan2(chess.x-sample.x,chess.z-sample.z)-sample.yaw)<.001);
  }
  assert.equal(trigger(observer,21,{mode:'clear'}),undefined);
  assert.equal(trigger(observer,12,{mode:'rain'}),undefined);
  assert.equal(trigger(liugenGardenPoint(12.42,13.19),12,{mode:'clear'}),undefined);
});
test('live sockets replicate actions, retain four-number poses, and replay active state only',async t=>{
  const app=await start({port:0,environment:async()=>({time:day,mode:'clear'})});
  const sockets=[];
  t.after(async()=>{for(const ws of sockets)ws.terminate();await app.close();});
  const {invite}=await (await fetch(app.url+'/status')).json();
  function read(ws,key){
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{ws.off('message',onMessage);reject(Error(key));},4000);
      function onMessage(raw){
        const msg=JSON.parse(raw);
        if(key in msg){ws.off('message',onMessage);clearTimeout(timer);resolve(msg[key]);}
      }
      ws.on('message',onMessage);
    });
  }
  async function join(){
    const login=await fetch(app.url+'/api/session',{method:'POST',headers:{origin:app.url,'content-type':'application/json'},
      body:JSON.stringify({action:'guest',code:invite})});
    const cookie=login.headers.get('set-cookie').split(';')[0];
    const ws=new WebSocket(app.url.replace('http:','ws:')+'/live',{origin:app.url,headers:{cookie}});
    sockets.push(ws);await once(ws,'open');
    const snapshot=read(ws,'lifeSnapshot');
    ws.send(JSON.stringify([invite,1,1,0,0,0]));
    return [ws,await snapshot];
  }
  const [a]=await join(),[b]=await join();
  const state=['phone',true,0,0],message=read(b,'life');
  a.send(JSON.stringify({life:state}));
  const action=await message;
  assert.equal(action[0],1);assert.deepEqual(action[2],state);
  const [,late]=await join();
  assert.deepEqual(late,[action]);
  const status=await (await fetch(app.url+'/status')).json();
  assert.equal(status.players[0].pose.length,4);
  const stop=read(b,'life');
  a.send(JSON.stringify({life:['',false,0,0]}));
  assert.deepEqual((await stop)[2],['',false,0,0]);
  const [,after]=await join();
  assert.deepEqual(after,[]);
});
