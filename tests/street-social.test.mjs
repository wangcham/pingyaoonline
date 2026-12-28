import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,unlink,rmdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join as joinPath} from 'node:path';
import WebSocket from 'ws';
import {Vector3} from 'three';
import {streetRounds} from '../server/street-rounds.mjs';
import {sharedRides} from '../server/shared-rides.mjs';
import {snapshot} from '../server/progress.mjs';
import {start} from '../server/main.mjs';
import {openStore} from '../server/store.mjs';
import {createEnvironment} from '../server/environment.mjs';
import {followCompanion} from '../dist/companions.js';
import {crownScoreText,socialUI} from '../dist/social.js';
import {vehicles} from '../dist/fleet.js';
import {advance,cruise,driveInput,tripState,strike} from '../server/taxi.mjs';

function setup(n=3,blocked=()=>false){
  let now=100;
  const players=Array.from({length:n},(_,i)=>({
    id:i+1,pose:[-1861+i,2.2,133,0],messages:[],
    reply(data){this.messages.push(data);if('round' in data)this.view=data.round;}
  }));
  const options={members:new Map(players.map(p=>[p.id,p])),clock:()=>now,busy:()=>false,blocked};
  const game=streetRounds({...options,broadcast(){},random:()=>0});
  const rides=sharedRides({...options,moved(){}});
  return {players,game,rides,advanceTo(t){now=t;},tick(t){now=t;game.tick(now);rides.tick();},
    play(create){
      game.action(players[0],{create});
      for(const b of players.slice(1))game.action(b,{join:1});
      game.action(players[0],{action:'start',id:1});
      return players[0].view.start;
    }};
}

test('global lobbies are opt-in, capped at 12, and reassign host before automatic start',()=>{
  const {players,game,tick}=setup(14);
  const [a,b]=players;
  game.action(a,{create:'chase'});
  assert.equal(b.round,undefined);
  for(const p of players.slice(1))game.action(p,{join:1});
  assert.equal(a.view.rows.length,12);
  assert.ok(players[12].messages.at(-1).socialError);
  game.leave(a);assert.equal(b.view.host,b.id);
  game.action(players[12],{join:1});
  tick(30100);
  assert.equal(b.view.rows.filter(r=>r.role==='cop').length,6);
  assert.equal(game.listings().length,0);
  assert.equal(players[13].round,undefined);
  tick(b.view.until);assert.match(b.view.result,/小偷获胜/);
  game.action(a,{create:'crown'});tick(300000);assert.match(a.view.result,/不足/);
});

test('chase respects 15 s head start, wall, uninterrupted contact, altitude, and disconnects',()=>{
  let wall=true;
  const {players:[a,b,c],play,game,tick}=setup(3,()=>wall);
  a.trip={vehicle:'sedan',status:'roaming'};
  c.trip={vehicle:'helicopter',status:'roaming',fly:true};c.pose[1]=28;
  const t=play('chase');
  assert.equal(t,15100);assert.ok(game.frozen(a,t-1));assert.ok(!game.frozen(b,t-1));
  tick(t);tick(t+3000);assert.equal(b.view.rows[1].hold,0);
  wall=false;tick(t+4000);tick(t+5000);
  b.pose[0]+=10;tick(t+5100);b.pose[0]-=10;tick(t+5200);tick(t+6600);
  assert.ok(!b.view.rows[1].caught);
  tick(t+6700);assert.ok(b.view.rows[1].caught);
  assert.ok(!c.view.rows[2].caught);game.leave(c);
  assert.match(a.view.result,/警察获胜/);assert.equal(a.round,null);
  assert.equal(a.trip.vehicle,'sedan');
});

test('a moving cop starts from rest after the countdown, including when hovering or turning',()=>{
  for(const vehicle of ['sedan','helicopter']){
    const {players:[a,b],play,game}=setup(2);
    const air=vehicle==='helicopter';
    const trip=a.trip=cruise({vehicle},[0,15,0,0],0,()=>false,air);
    b.trip=cruise({vehicle:'pickup'},[50,0,0,0],0);
    driveInput(trip,air?[1,1,1]:[1,1],0);
    driveInput(b.trip,[1,0],0);
    advance(trip,100);advance(b.trip,100);
    assert.ok(trip.speed>0&&b.trip.speed>0);
    const pose=a.pose=tripState(trip).pose;
    const start=play('chase');
    assert.ok(game.frozen(a,start-1));
    assert.ok(b.trip.speed>0,'the thief keeps moving');
    assert.equal(a.trip.vehicle,vehicle);
    assert.equal(a.trip.speed,0);
    assert.equal(a.messages.find(m=>m.trip)?.trip.speed,0,'the dashboard must stop too');
    trip.lastTick=start-50;
    advance(trip,start);
    assert.deepEqual(tripState(trip).pose,pose,'old throttle, rotation and climb cannot resume automatically');
    driveInput(trip,[1,0],start);
    advance(trip,start+50);
    assert.ok(trip.speed>0);
  }
});

test('crown changes hands after protection, credits exact elapsed time, and replaces a lost holder',()=>{
  const {players:[a,b,c],game,play,tick}=setup();
  c.pose[0]+=10;
  const t=play('crown');
  tick(t+4999);assert.equal(a.view.holder,1);
  tick(t+5000);assert.equal(a.view.holder,2);assert.equal(a.view.rows[0].score,5000);
  tick(t+9999);assert.equal(a.view.holder,2);
  game.leave(b);assert.equal(a.view.holder,1);
  tick(t+180500);assert.equal(a.view.rows[0].score,175001);
  assert.match(c.view.result,/01 持冠最久/);
  assert.equal(c.round,null);
});

test('a late steal shows the current holder live but the actual winner on the final board',()=>{
  const {players:[a,b],play,tick}=setup(2);
  const start=play('crown');
  tick(start+90001);
  assert.equal(a.view.holder,b.id);
  assert.equal(crownScoreText(a.view,a.view.rows[1],90001),'♛ 0.0 秒');
  tick(start+180000);
  const final=a.view;
  assert.equal(final.holder,b.id);
  assert.match(final.result,/01 持冠最久/);
  const best=Math.max(...final.rows.map(r=>r.score));
  assert.deepEqual(final.rows.map(r=>crownScoreText(final,r,best)),['♛ 90.001 秒','89.999 秒']);
  const tie=setup(2),t=tie.play('crown');
  tie.tick(t+90000);tie.tick(t+180000);
  const shared=tie.players[0].view;
  assert.deepEqual(shared.rows.map(r=>crownScoreText(shared,r,90000)),['♛ 90.000 秒','♛ 90.000 秒']);
});

test('leaving the crown countdown cannot give the holder any extra time',()=>{
  const {players:[a,b,c,d],game,play,tick}=setup(4);
  const t=play('crown');
  tick(t-2600);game.leave(d);
  tick(t-1400);game.leave(c);
  assert.equal(a.view.rows[0].score,0);
  tick(t+1000);
  assert.equal(b.view.rows[0].score,1000);
  tick(t+180000);
  assert.equal(a.view.rows.reduce((sum,row)=>sum+row.score,0),180000);
});

test('disconnects after time runs out cannot reverse either game result before the next tick',()=>{
  for(const kind of ['crown','chase']){
    const {players:[a,b],game,advanceTo,play}=setup(2);
    const t=play(kind);
    advanceTo(t+180001);
    game.leave(kind==='crown'?a:b);
    if(kind==='crown'){
      assert.equal(b.view.rows[0].score,180000);
      assert.match(b.view.result,/01 持冠最久/);
    }else assert.match(a.view.result,/时间到.*小偷获胜/);
    assert.equal(a.round,null);assert.equal(b.round,null);
  }
});

test('crossed invitations clear when the rider boards, leaving the driver free to take the next passenger',()=>{
  const {players:[driver,b,c],rides}=setup();
  driver.trip={vehicle:'sedan',status:'roaming',speed:0};
  rides.action(driver,{ask:b.id});rides.action(b,{ask:driver.id});
  const stale=driver.invitation.id;
  rides.action(b,{answer:b.invitation.id,accept:true});
  assert.equal(driver.invitation,null);
  rides.action(c,{ask:driver.id});
  const current=driver.invitation.id;
  rides.action(driver,{answer:stale,accept:true});
  assert.equal(driver.invitation.id,current);
  rides.action(driver,{answer:current,accept:true});
  assert.deepEqual([b.seat,c.seat],[1,2]);
});

test('dismounting a full car separates the riders and respects the wall along one side',()=>{
  for(const wall of [false,true]){
    const {players:[driver,...riders],rides}=setup(4,(x,z)=>wall&&z<132.5);
    driver.trip={vehicle:'suv',status:'roaming',speed:0};driver.pose[3]=Math.PI/2;
    for(const p of riders){
      rides.action(p,{ask:driver.id});
      rides.action(driver,{answer:driver.invitation.id,accept:true});
    }
    driver.pose[0]+=40;rides.tick();rides.leave(driver);
    for(const p of riders){
      assert.equal(p.driver,null);
      const [x,,z]=p.pose;
      assert.ok(Math.hypot(driver.pose[0]-x,driver.pose[2]-z)<4);
      assert.ok(Math.abs(z-driver.pose[2])>1.2);
      if(wall)assert.ok(z>driver.pose[2]);
      for(const q of riders)if(q!==p)assert.ok(Math.hypot(q.pose[0]-x,q.pose[2]-z)>.85);
    }
  }
});

test('departing, switching vehicles, becoming a driver or joining a game releases a pending invitation',()=>{
  for(const reason of ['switch','mount','play','drive','takeoff','walk']){
    const {players:[a,b,c],rides,game,tick}=setup(3);
    a.trip={vehicle:reason==='takeoff'?'helicopter':'sedan',status:'roaming',speed:0};
    const receiver=reason==='mount'||reason==='walk'?a:b;
    rides.action(receiver===a?b:a,{ask:receiver.id});
    const stale=receiver.invitation.id;
    if(reason==='switch')a.trip={...a.trip,vehicle:'suv'};
    if(reason==='mount')b.trip={...a.trip};
    if(reason==='play')game.action(a,{create:'crown'});
    if(reason==='drive')a.trip.speed=-2;
    if(reason==='takeoff')a.trip.airborne=true;
    if(reason==='walk')b.pose[0]+=15;
    tick(150);
    assert.equal(receiver.invitation,null,reason);
    assert.deepEqual(receiver.messages.at(-1),{invitation:null});
    if(receiver===b)c.trip={vehicle:'ebike',status:'roaming',speed:0};
    rides.action(c,{ask:receiver.id});
    const current=receiver.invitation.id;
    rides.action(receiver,{answer:stale,accept:true});
    assert.equal(receiver.invitation.id,current);
    rides.action(receiver,{answer:current,accept:true});
    assert.equal(receiver===b?b.driver===c:c.driver===a,true);
  }
});

test('seats require two-party consent, a fresh request, proximity, parking and a vacant seat',()=>{
  const {players:[a,b,c,d,e],rides,tick}=setup(5);
  a.trip={vehicle:'sedan',status:'roaming',speed:0};
  const ask=p=>rides.action(p,{ask:1});
  const accept=()=>rides.action(a,{answer:a.invitation.id,accept:true});
  ask(b);assert.ok(!b.driver);const stale=a.invitation.id;
  tick(15200);assert.equal(a.invitation,null);
  rides.action(a,{answer:stale,accept:true});assert.ok(!b.driver);
  ask(b);a.trip.speed=3;accept();assert.ok(!b.driver);a.trip.speed=0;
  tick(19000);ask(b);b.pose[0]+=50;accept();assert.ok(!b.driver);b.pose[0]-=50;
  tick(23000);
  for(const p of [b,c,d]){ask(p);accept();}
  assert.deepEqual([b.seat,c.seat,d.seat],[1,2,3]);
  ask(e);assert.match(e.messages.at(-1).socialError,/满座/);
  rides.drop(c);tick(27000);ask(e);accept();assert.equal(e.seat,2);
  a.pose[0]+=25;rides.tick();assert.deepEqual(b.pose,a.pose);
  rides.leave(a);assert.ok(!b.driver&&!d.driver&&!e.driver);
});

test('wreck cancels pending boarding in either direction and preserves seated passengers until exit',()=>{
  for(const initiatedByDriver of [true,false])for(const beforeTick of [true,false]){
    const {players:[driver,aboard,rider,other],rides,tick}=setup(4);
    driver.trip={vehicle:'sedan',status:'roaming',health:1,speed:0};
    rides.action(aboard,{ask:driver.id});rides.action(driver,{answer:driver.invitation.id,accept:true});
    const [from,to]=initiatedByDriver?[driver,rider]:[rider,driver];
    rides.action(from,{ask:to.id});const answer=to.invitation.id;
    assert.ok(strike(driver.trip,200,{speed:10}));assert.equal(driver.trip.health,0);
    if(!beforeTick){tick(250);assert.equal(to.invitation,null);}
    rides.action(to,{answer,accept:true});assert.ok(to.messages.at(-1).socialError);
    assert.ok(!rider.driver);assert.equal(aboard.driver,driver);
    rides.action(other,{ask:driver.id});assert.match(other.messages.at(-1).socialError,/报废/);
    rides.action(aboard,{exit:true});assert.equal(aboard.driver,null);
    assert.equal(driver.riders.size,0);
  }
});

test('passenger HUD reflects the driver damage feed and clears on exit',()=>{
  const elements=new Map(),el=key=>{
    if(!elements.has(key))elements.set(key,{classList:{toggle(){}}});
    return elements.get(key);
  };
  const driver={id:1,driving:'sedan',road:{health:100}},rides={seat:{driver:1,vehicle:'sedan'}};
  const ui=socialUI({el,peers:new Map([[1,driver]]),visible:new Map(),player:{root:{position:new Vector3()}},
    rides,follow:{},time:()=>0,displayName:()=>'司机',together:{line:()=>''}});
  const text=()=>{ui.update(true);return el('social-status').textContent;};
  assert.equal(text(),'搭乘中 · 司机');
  driver.road.health=46;assert.match(text(),/耐久 46%/);
  driver.road.health=0;assert.match(text(),/已报废 · 可下车/);
  rides.seat.vehicle='helicopter';assert.doesNotMatch(text(),/报废/);
  rides.seat=null;assert.equal(text(),'');assert.equal(el('social-status').hidden,true);
});

test('boarding checks the walking path through building footprints at invitation and acceptance',()=>{
  for(const initiatedByDriver of [false,true]){
    const {players:[driver,rider],rides,tick}=setup(2,x=>x>-1859&&x<-1858);
    const [sender,receiver]=initiatedByDriver?[driver,rider]:[rider,driver];
    driver.trip={vehicle:'sedan',status:'roaming',speed:0};
    const ask=()=>rides.action(sender,{ask:receiver.id});
    const accept=()=>rides.action(receiver,{answer:receiver.invitation.id,accept:true});
    rider.pose[0]=-1856;
    ask();
    assert.ok(!receiver.invitation);
    assert.match(sender.messages.at(-1).socialError,/阻挡/);
    tick(3200);rider.pose[0]=-1860;ask();
    rider.pose[0]=-1856;accept();
    assert.ok(!rider.driver&&!driver.riders?.size);
    assert.match(receiver.messages.at(-1).socialError,/阻挡/);
    tick(6500);rider.pose[0]=-1860;ask();accept();
    assert.equal(rider.driver,driver);
  }
});

test('airborne passengers have a safe save and recover when the pilot disconnects',()=>{
  const {players:[a,b],rides}=setup();
  const home=b.pose.slice();
  a.trip={status:'roaming',vehicle:'helicopter',speed:0,fly:true};
  rides.action(a,{ask:2});rides.action(b,{answer:b.invitation.id,accept:true});
  a.trip.airborne=true;a.pose[1]=28;rides.tick();rides.drop(b);
  assert.equal(b.driver,a);assert.deepEqual(snapshot(b,0).pose,home);
  rides.leave(a);assert.deepEqual(b.pose,home);assert.equal(b.driver,null);
});

test('following turns and brakes with normal road physics and disengages against an obstacle',()=>{
  for(const {id:vehicle} of vehicles.filter(v=>v.id!=='helicopter')){
    for(const yaw of [0,Math.PI/2,Math.PI]){
      const position=new Vector3(),target=new Vector3(0,0,-35),business={},notes=[];
      const f=followCompanion({player:{root:{position}},peers:new Map([[2,{target,driving:true}]]),
        controls:new Set(),business,notify:s=>notes.push(s)});
      const t=cruise({vehicle},[0,0,0,yaw],0);
      function step(now,blocked){
        business.trip=tripState(t);f.steer(.05);
        driveInput(t,[Number(f.input.has('KeyW')),Number(f.input.has('KeyD'))-Number(f.input.has('KeyA'))],now);
        advance(t,now,blocked);position.set(t.x,0,t.z);
      }
      f.start(2);
      for(let ms=50;ms<=25000;ms+=50)step(ms);
      assert.equal(f.id,2);assert.equal(t.speed,0);
      assert.ok(position.distanceTo(target)>4&&position.distanceTo(target)<=5,vehicle+' '+yaw);
      target.z-=30;
      for(let ms=25050;ms<=29000;ms+=50)step(ms,()=>true);
      assert.ok(!f.id&&!f.input.has('KeyW'));
      assert.equal(notes.length,1);assert.match(notes[0],/受阻/);
    }
  }
});

test('delayed vehicle follow negotiates a corner, then stops without overrunning the leader',()=>{
  // Use the real 50 ms server ticks and the garage input rate limit. Queue
  // up to 200 ms of old positions and smooth the visible model as in garage.
  for(const vehicle of ['sedan','sport','helicopter'])for(const delay of [0,2,4]){
    const air=vehicle==='helicopter';
    const t=cruise({vehicle},[0,15,0,air?Math.PI:0],0,()=>false,air);
    const states=Array(delay+1).fill(tripState(t)),position=new Vector3(),target=new Vector3();
    const business={},notes=[],controls=new Set();
    const f=followCompanion({player:{root:{position}},peers:new Map([[2,{target,driving:true}]]),
      controls,business,notify:s=>notes.push(s)});
    let last='',sent=-Infinity,minGap=Infinity,offPath=0;
    f.start(2);
    for(let ms=50;ms<=45000;ms+=50){
      const along=12*ms/1000;
      target.set(Math.min(120,Math.max(0,along-120)),0,-24-Math.min(along,120));
      business.trip=states.shift();
      position.lerp(new Vector3().fromArray(business.trip.pose),1-Math.exp(-.05*16));
      f.steer(.05);
      const key=k=>Number(f.input.has(k));
      const input=[key('KeyW')-key('KeyS'),key('KeyD')-key('KeyA')];
      if(air)input.push(key('Space')-key('KeyQ'));
      if(ms-sent>220||input.join()!==last&&ms-sent>55){
        assert.ok(driveInput(t,input,ms));
        sent=ms;last=input.join();
      }
      advance(t,ms);
      states.push(tripState(t));
      minGap=Math.min(minGap,Math.hypot(t.x-target.x,t.z-target.z));
      offPath=Math.max(offPath,Math.min(Math.abs(t.x),Math.abs(t.z+144)));
    }
    const label=vehicle+' delay '+delay*50;
    assert.equal(f.id,2,label);
    assert.deepEqual(notes,[]);
    assert.ok(minGap>(air?7:4),label+' gap '+minGap);
    assert.ok(offPath<6,label+' turn '+offPath);
    assert.ok(Math.hypot(t.x-target.x,t.z-target.z)<=(air?12:5),label+' not caught up');
    assert.ok(Math.abs(t.speed)<.01);
    if(air){
      assert.equal(t.y,15);
      controls.add('KeyQ');f.steer(.05);
      assert.ok(!f.id&&f.input.has('KeyQ'));
    }
  }
});

test('a parked car waits for a companion beside it instead of circling them',()=>{
  const target=new Vector3(0,0,-5.35),position=new Vector3();
  const business={trip:tripState(cruise({vehicle:'sport'},[0,0,0,Math.PI/2],0))};
  const f=followCompanion({player:{root:{position}},business,peers:new Map([[2,{target}]]),
    controls:new Set(),notify:assert.fail});
  f.start(2);
  for(let i=0;i<100;i++){f.steer(.05);assert.ok(!f.input.has('KeyW'));}
  assert.equal(f.id,2);
  target.z=-14;f.steer(.05);assert.ok(f.input.has('KeyW'));
  business.trip.health=0;f.steer(.05);assert.ok(!f.id&&!f.input.has('KeyW'));
  f.start(2);
  business.trip=tripState(cruise({vehicle:'helicopter'},[0,0,0,0],0));
  f.steer(.05);assert.ok(!f.id&&!f.input.has('KeyW'));
});

test('follow uses normal walk and steering controls, stops close by, on manual input or disconnect',()=>{
  const target=new Vector3(8,0,0),keys=new Set(),business={};
  const player={root:{position:new Vector3()},facePoint(p){this.aim=p;}};
  const peers=new Map([[2,{target}]]);
  const f=followCompanion({player,controls:keys,peers,business,notify(){}});
  f.start(2);f.steer(.05);assert.equal(player.aim,target);assert.ok(f.input.has('KeyW'));
  player.root.position.x=7;f.steer(.05);assert.ok(!f.input.has('KeyW'));
  player.root.position.x=0;business.trip={status:'roaming',pose:[0,0,0,0],speed:0};
  f.steer(.05);assert.ok(f.input.has('KeyD'));
  keys.add('KeyS');f.steer(.05);assert.ok(!f.id&&!f.input.has('KeyW'));
  keys.clear();f.start(2);peers.clear();f.steer(.05);assert.ok(!f.id);
});

test('parallel walking stays on the original side through turns and releases on mounting',()=>{
  for(const sign of [-1,1]){
    const peer={target:new Vector3(),angle:0},business={},keys=new Set();
    const player={root:{position:new Vector3(sign*1.15,0,0)},facePoint(q){this.aim=q.clone();}};
    const f=followCompanion({player,controls:keys,peers:new Map([[2,peer]]),business,notify(){}});
    f.start(2,true);f.steer(.05);
    assert.equal(f.input.has('KeyW'),false);
    peer.angle=Math.PI/2;peer.target.set(0,0,-sign*2);
    f.steer(.05);assert.ok(f.input.has('KeyW'));
    assert.ok(Math.abs(player.aim.z+sign*3.15)<1e-6);
    assert.equal(peer.target.z,-sign*2);
    peer.driving='ebike';f.steer(.05);
    assert.ok(!f.id&&!f.input.has('KeyW'));
    peer.driving=false;f.start(2,true);keys.add('KeyA');f.steer(.05);
    assert.ok(!f.id&&!f.input.has('KeyW'));
  }
});

async function liveRoom(t,options={}){
  const app=await start({port:0,environment:createEnvironment(async()=>{throw Error('offline')}),...options}),clients=[];
  t.after(async()=>{for(const c of clients)c.ws.terminate();await app.close();});
  const url=app.url,info=()=>fetch(url+'/status').then(r=>r.json());
  const {invite}=await info();
  async function join(nickname){
    const headers={origin:url,'content-type':'application/json'};
    const data=nickname?{name:'car_test_'+clients.length,nickname,action:'register',password:'local-only-ride-test'}:
      {action:'guest',code:invite};
    const res=await fetch(url+'/api/session',{method:'POST',headers,body:JSON.stringify(data)});
    assert.equal(res.status,200,await res.text());
    const ws=new WebSocket(url.replace('http','ws')+'/live',{origin:url,headers:{cookie:res.headers.get('set-cookie').split(';')[0]}});
    const c={ws,send:data=>ws.send(JSON.stringify(data)),inbox:[]};
    clients.push(c);ws.on('message',s=>c.inbox.push(JSON.parse(s)));
    c.wait=async predicate=>{
      for(let i=0;i<200;i++){
        const at=c.inbox.findIndex(predicate);
        if(at>=0)return c.inbox.splice(at,1)[0];
        await new Promise(resolve=>setTimeout(resolve,15));
      }
      assert.fail('Missing '+predicate);
    };
    await once(ws,'open');c.send([invite,0,0]);c.hello=await c.wait(m=>m.id);return c;
  }
  return {join,info};
}

test('live street: private invitation, accepted group snapshot and host disconnect',async t=>{
  const {join,info}=await liveRoom(t);
  const a=await join(),b=await join();
  a.send({together:{ask:b.hello.id,kind:'photo'}});
  const {togetherAsk}=await b.wait(m=>m.togetherAsk);
  const c=await join();
  assert.deepEqual(c.hello.gatherings,[]);
  c.send({together:{answer:togetherAsk.id,accept:true}});
  await c.wait(m=>m.socialError);
  b.send({together:{answer:togetherAsk.id,accept:true}});
  const snapshots=await Promise.all([a,b,c].map(p=>p.wait(m=>m.together)));
  assert.deepEqual(snapshots[0],snapshots[1]);assert.deepEqual(snapshots[1],snapshots[2]);
  const d=await join();
  assert.deepEqual(d.hello.gatherings,[snapshots[0].together]);
  a.ws.close();
  await Promise.all([b,c,d].map(p=>p.wait(m=>m.togetherEnd===snapshots[0].together.id)));
  assert.equal((await info()).rejected,0);
});

test('live lantern festival: four concurrent activities, private invitations and a ninth late observer',async t=>{
  const time=Date.parse('2027-02-20T19:30:00+08:00');
  const {join,info}=await liveRoom(t,{environment:async()=>({
    time,season:'winter',festival:'元宵节',mode:'clear',temperature:3
  })});
  const clients=[];
  for(let i=0;i<8;i++)clients.push(await join());
  async function subscribe(c){
    c.send({world:true});
    const {world}=await c.wait(m=>m.world);
    assert.equal(world.festival,'元宵节');
    const {pedestrians:{conditions}}=await c.wait(m=>m.pedestrians?.conditions?.kind);
    assert.equal(conditions.kind,'lantern');assert.ok(conditions.oldTown>1);
    const {roadTraffic}=await c.wait(m=>m.roadTraffic);
    assert.ok(roadTraffic.lights);
    return {world,conditions};
  }
  const reports=await Promise.all(clients.map(subscribe));
  for(const report of reports)assert.deepEqual(report,reports[0]);
  const pairs=[[0,1,'sit'],[2,4,'photo'],[3,5,'walk'],[6,7,'meet']];
  for(const [i,j,kind] of pairs)clients[i].send({together:{ask:clients[j].hello.id,kind}});
  await Promise.all(pairs.map(async([i,j,kind])=>{
    const {togetherAsk}=await clients[j].wait(m=>m.togetherAsk);
    assert.equal(togetherAsk.from,clients[i].hello.id);
    assert.equal(togetherAsk.kind,kind);
    clients[j].send({together:{answer:togetherAsk.id,accept:true}});
  }));
  const states=await Promise.all(clients.map(c=>Promise.all(pairs.map(async([,,kind])=>
    (await c.wait(m=>m.together?.kind===kind)).together))));
  for(const state of states)assert.deepEqual(state,states[0]);
  for(const c of clients)assert.ok(!c.inbox.some(m=>m.togetherAsk));
  const observer=await join();
  assert.deepEqual(await subscribe(observer),reports[0]);
  assert.deepEqual(observer.hello.gatherings.sort((a,b)=>a.id-b.id),states[0].slice().sort((a,b)=>a.id-b.id));
  const photo=states[0][1];
  clients[4].send({together:{exit:true,id:photo.id}});
  for(const c of [...clients,observer]){
    assert.equal((await c.wait(m=>m.togetherEnd)).togetherEnd,photo.id);
    assert.ok(!c.inbox.some(m=>m.togetherEnd||m.socialError));
  }
  const status=await info();
  assert.equal(status.connections,9);assert.equal(status.rejected,0);
});

test('live street: stationary boarding and dismount send both poses in one observer packet',async t=>{
  const {join}=await liveRoom(t);
  const driver=await join(),rider=await join(),viewer=await join();
  driver.send({mount:'ebike'});await driver.wait(m=>m.trip);
  driver.send({seat:{ask:rider.hello.id}});
  const {invitation}=await rider.wait(m=>m.invitation);
  rider.send({seat:{answer:invitation.id,accept:true}});
  const both=m=>m.moves?.some(v=>v[0]===driver.hello.id)&&m.moves.some(v=>v[0]===rider.hello.id);
  const seated=(await viewer.wait(m=>both(m)&&m.moves.some(v=>v[6]===driver.hello.id))).moves;
  assert.deepEqual(seated.find(v=>v[0]===rider.hello.id).slice(6),[driver.hello.id,1]);
  rider.send({seat:{exit:true}});
  const drop=await rider.wait(m=>m.seat===null);
  const departed=await viewer.wait(m=>both(m)&&m.moves.some(v=>v[0]===rider.hello.id&&!v[6]));
  assert.deepEqual(departed.moves.find(v=>v[0]===rider.hello.id).slice(1,5),drop.dismount);
});

test('live street: leaving a vehicle frees the passenger to accept another ride immediately',async t=>{
  const {join}=await liveRoom(t);
  const a=await join(),b=await join(),c=await join();
  for(const driver of [a,c]){
    driver.send({mount:'ebike'});
    await driver.wait(m=>m.trip?.vehicle==='ebike');
  }
  a.send({seat:{ask:b.hello.id}});
  const old=(await b.wait(m=>m.invitation)).invitation.id;
  a.send({taxi:false});
  await b.wait(m=>m.invitation===null);
  c.send({seat:{ask:b.hello.id}});
  const current=(await b.wait(m=>m.invitation)).invitation.id;
  b.send({seat:{answer:old,accept:true}});
  await b.wait(m=>m.socialError);
  b.send({seat:{answer:current,accept:true}});
  assert.equal((await b.wait(m=>m.seat)).seat.driver,c.hello.id);
});

test('live full sedan: competing requests, three riders, late observer and safe driver departure',async t=>{
  const dir=await mkdtemp(joinPath(tmpdir(),'pingyao-ride-')),database=joinPath(dir,'room.sqlite');
  const {join,info}=await liveRoom(t,{localAccounts:true,database});
  const store=openStore(database);
  t.after(async()=>{
    await store.close();
    for(const ext of ['','-wal','-shm','-journal'])await unlink(database+ext).catch(e=>{if(e.code!=='ENOENT')throw e;});
    await rmdir(dir);
  });
  const driver=await join('东关车主'),{id}=await store.find('car_test_0');
  let coins=0;
  while(coins<880000)coins=(await store.settleTrip(id,'yimin')).wallet.coins;
  const purchase=await store.vehicle(id,'sedan',true,4);
  assert.equal(purchase.wallet.active,'sedan');
  driver.send({mount:'sedan'});await driver.wait(m=>m.trip?.vehicle==='sedan');
  const riders=[];
  for(const name of ['北门旅客','南门旅客','西门旅客'])riders.push(await join(name));
  for(const c of riders)c.send({seat:{ask:driver.hello.id}});
  const outcomes=await Promise.all(riders.map(c=>c.wait(m=>m.socialNote||m.socialError)));
  assert.equal(outcomes.filter(m=>m.socialNote).length,1);
  const first=(await driver.wait(m=>m.invitation)).invitation;
  driver.send({seat:{answer:first.id,accept:true}});
  await riders[outcomes.findIndex(m=>m.socialNote)].wait(m=>m.seat);
  const busy=riders.filter((c,i)=>outcomes[i].socialError);
  assert.equal(busy.length,2);
  for(const rider of busy){
    rider.send({seat:{ask:driver.hello.id}});
    const {invitation}=await driver.wait(m=>m.invitation);
    driver.send({seat:{answer:invitation.id,accept:true}});await rider.wait(m=>m.seat);
  }
  const observer=await join('城南访客');
  const roster=observer.hello.players;
  assert.deepEqual(roster.filter(p=>p[12]===driver.hello.id).map(p=>p[13]).sort(),[1,2,3]);
  assert.equal(roster.find(p=>p[0]===driver.hello.id)[14],4);
  observer.send({seat:{ask:driver.hello.id}});
  assert.match((await observer.wait(m=>m.socialError)).socialError,/满座/);
  driver.ws.close();
  const drops=await Promise.all(riders.map(c=>c.wait(m=>m.seat===null)));
  assert.equal(new Set(drops.map(m=>m.dismount.join(','))).size,3);
  assert.equal((await info()).rejected,0);
});

test('live street: consent, movement, late join, drop, free vehicle choice and voluntary games',async t=>{
  const {join,info}=await liveRoom(t);
  const a=await join(),b=await join();
  a.send({mount:'ebike'});await a.wait(m=>m.trip);
  a.send({seat:{ask:2}});
  const {invitation}=await b.wait(m=>m.invitation);
  b.send({seat:{answer:invitation.id,accept:true}});await b.wait(m=>m.seat);
  b.send({ride:true});await b.wait(m=>m.socialError);
  a.send({drive:[1,0]});
  const c=await join();
  assert.deepEqual(c.hello.players[1].slice(12),[1,1]);
  const {moves}=await c.wait(m=>m.moves?.some(v=>v[0]===2));
  assert.deepEqual(moves.find(v=>v[0]===1).slice(1,5),moves.find(v=>v[0]===2).slice(1,5));
  a.send({taxi:false});await b.wait(m=>m.seat===null);
  a.send({round:{create:'chase'}});await c.wait(m=>m.lobbies?.length);
  b.send({round:{join:1}});await a.wait(m=>m.round?.rows.length===2);
  a.send({round:{id:1,action:'start'}});await b.wait(m=>m.round?.start);
  b.send({visit:true});await b.wait(m=>m.socialError);
  b.send({mount:'sedan'});await b.wait(m=>m.error);
  await new Promise(resolve=>setTimeout(resolve,300)); // vehicle switch cooldown
  b.send({ride:true});const packet=await b.wait(m=>m.trip);
  assert.equal(packet.trip.vehicle,'ebike');
  b.send({round:{id:1,action:'leave'}});await a.wait(m=>m.round?.result);
  assert.ok(!c.inbox.some(m=>m.round));
  c.send({round:{create:'crown'}});await c.wait(m=>m.round);
  b.send({round:{join:2}});await c.wait(m=>m.round?.rows.length===2);
  c.send({round:{id:2,action:'start'}});await c.wait(m=>m.round?.holder);
  b.ws.close();await c.wait(m=>m.round?.result);
  assert.equal((await info()).rejected,0);
});
