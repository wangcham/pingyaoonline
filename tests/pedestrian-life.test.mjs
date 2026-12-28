import test from 'node:test';
import assert from 'node:assert/strict';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {compilePlan,createStreetPlans,streetZone,expireReactions} from '../dist/street-plan.js';
import {roomTime} from '../dist/room-time.js';
import {pedestrianDay,pedestrianDistrict,flowAt} from '../dist/pedestrian-life.js';
import {plazaWalks,clearWalks,crossingEdges} from '../dist/pedestrian-paths.js';
import {pedestrianRoom,chooseReaction} from '../server/pedestrian-scene.mjs';
import {buildingCheck} from '../server/blocks.mjs';
import {streetPopulation} from '../dist/street-life-rules.js';

test('traffic and the offline pool taper continuously through rush hour and midnight',()=>{
  for(let m=0;m<=1440;m++){
    const a=streetPopulation(m-1),b=streetPopulation(m);
    assert.ok(Math.abs(a.walkers-b.walkers)<=1);
    assert.ok(Math.abs(a.traffic-b.traffic)<.01);
  }
  assert.deepEqual(streetPopulation(0),streetPopulation(1440));
});

const time=h=>Date.UTC(2026,11,28)+(h-8)*3600000;
test('school and commuting periods follow full holiday days, not every named festival',()=>{
  const at=date=>Date.parse(date+'T07:30:00+08:00');
  const ordinary=pedestrianDay(time(7.5),{festival:'腊八节'});
  assert.equal(ordinary.levels.school,1);
  assert.equal(ordinary.levels.commute,1);
  assert.equal(pedestrianDay(at('2026-10-05')).levels.school,0);
  assert.equal(pedestrianDay(at('2026-10-08')).levels.school,1);
  assert.equal(pedestrianDay(at('2027-05-03')).levels.commute,0);
  assert.equal(pedestrianDay(at('2027-05-04')).levels.commute,1);
  const weekend=pedestrianDay(at('2026-12-27'));
  assert.ok(weekend.levels.school>0&&weekend.levels.school<ordinary.levels.school);
});

test('the room uses a same-day calendar override and discards it at Beijing midnight',()=>{
  const time=Date.parse('2027-02-20T19:30:00+08:00');
  const weather={time,mode:'clear',festival:'',season:'summer'};
  const world={at:n=>time+n,weather};
  const p={pose:[0,0,0,0],plan:{paths:[]},world:true,reply(packet){
    this.snapshot=JSON.parse(JSON.stringify(packet.pedestrians.conditions));
  }};
  const room=pedestrianRoom({world,members:new Map([[1,p]]),blocked:()=>false});
  room.tick(0);
  assert.equal(p.snapshot.kind,'cool');
  assert.equal(p.snapshot.festival,'');
  assert.equal(p.snapshot.season,'summer');
  const midnight=270*60000;
  room.tick(midnight);
  assert.equal(p.snapshot.minutes,0);
  assert.equal(p.snapshot.season,'winter');
  assert.equal(p.snapshot.kind,'ordinary');
  assert.equal(p.snapshot.festival,'');
});

test('a storm staggers departures and a late observer sees the same returning crowd',()=>{
  const plan={paths:Array.from({length:25},(_,i)=>['platform'+i,-5,i*2-24,1,0,10,.3,1,'station'])};
  const sample=compilePlan(plan),world={weather:{mode:'clear'},at:n=>time(8)+n};
  const members=new Map(),room=pedestrianRoom({world,members,blocked:()=>false});
  function join(){
    const events=new Map();
    let conditions;
    const p={pose:[0,0,0,0],driver:true,plan,world:true,reply(packet){
      const data=JSON.parse(JSON.stringify(packet.pedestrians));
      conditions=data.conditions??conditions;
      for(const [id,e] of data.updates)events.set(id,e);
    }};
    members.set(p,p);
    return t=>sample(0,0,t,world.at(t*1000),events,conditions);
  }
  const read=join();
  room.tick(0);
  const before=read(1);
  world.weather={mode:'storm'};
  room.tick(1000);
  assert.deepEqual(read(1).map(w=>[w.id,w.x,w.z]),before.map(w=>[w.id,w.x,w.z]));
  assert.ok(read(11).length<before.length&&read(11).length>read(21).length);
  const mid=read(11);
  world.weather={mode:'clear'};
  room.tick(11000);
  assert.deepEqual(read(11).map(w=>w.id),mid.map(w=>w.id));
  assert.equal(flowAt(room.conditions,11).flow,.625);
  const late=join();
  room.tick(16000);
  for(const t of [16,21,25,31])assert.deepEqual(late(t),read(t));
  assert.equal(read(31).length,before.length);
});
test('the current room day controls winter sunset and summer daylight despite an older observation',()=>{
  const summer=Date.parse('2026-06-21T18:00:00+08:00'),winter=time(18);
  const world={at:()=>winter,weather:{mode:'clear',time:summer,temperature:34}};
  const p={pose:[0,0,0,0],plan:{paths:[]}};
  const room=pedestrianRoom({members:new Map([[1,p]]),blocked:()=>false,world});
  room.tick(0);
  assert.equal(room.conditions.night,true);
  assert.equal(room.conditions.umbrella,false);
  world.at=()=>summer;
  room.tick(500);
  assert.equal(room.conditions.night,false);
  assert.equal(room.conditions.umbrella,true);
});
test('daytime heat and evening cool use Beijing time even between forecast refreshes',()=>{
  let hour=18.99;
  const world={at:()=>Date.UTC(2026,6,8)+(hour-8)*3600000,weather:{mode:'clear',temperature:34}};
  const p={pose:[0,0,0,0],plan:{paths:[]}};
  const room=pedestrianRoom({world,members:new Map([[1,p]]),blocked:()=>false});
  room.tick(0);
  assert.ok(room.conditions.hot&&room.conditions.umbrella);
  hour=19;
  room.tick(36000);
  assert.equal(room.conditions.kind,'cool');
  assert.ok(!room.conditions.hot&&!room.conditions.umbrella);
  assert.equal(flowAt(room.conditions,36).park,1);
  assert.equal(flowAt(room.conditions,56).park,1.45);
});

const blocked=buildingCheck(),plan=createStreetPlans(citySurfaceRoads,blocked);
const places=[[-1861,134],[1925,51],[-2353,1341],[-171,254],
  ...plazaWalks().filter((_,i)=>i%2===0).map(([,x,z,dx,dz,span])=>[x+dx*span/2,z+dz*span/2])];
test('original roads and squares support local activities on a Beijing school day',()=>{
  const local=places.map(([x,z])=>{
    const sample=compilePlan(plan(x,z));
    return h=>sample(x,z,61,time(h));
  });
  for(const read of local.slice(0,3)){
    for(const h of [7.5,12,17.5]){
      assert.ok(read(h).some(w=>w.role==='学生'),String(h));
      assert.ok(read(h).some(w=>w.role==='家长'),String(h));
    }
    assert.ok(!read(2).some(w=>w.role==='学生'));
  }
  assert.ok(local[0](7.5).some(w=>w.activity==='买早点'));
  assert.ok(local[0](10).some(w=>w.activity==='买菜'));
  assert.ok(local[3](10).some(w=>w.role==='导游'));
  assert.ok(local[3](20).some(w=>w.activity==='观夜景'));
  assert.ok(local[4](9).some(w=>w.role==='旅客'));
  for(const read of local.slice(5,7)){
    assert.ok(read(7).some(w=>w.activity==='晨练'));
    assert.ok(read(19).some(w=>w.activity==='广场舞'));
    assert.ok(read(19).some(w=>w.activity==='夜跑'));
  }
  assert.equal(pedestrianDistrict(-2353,1341),'school');
  assert.ok(pedestrianDay(time(7.5)).levels.school>pedestrianDay(time(7.5)-86400000).levels.school);
  assert.equal(pedestrianDay(time(7.5),{festival:'春节'}).levels.school,0);
});

test('lunch and dinner use existing peak slots by 下西关街 restaurants',()=>{
  for(const [x,z] of [[-1800,126.8],[-1988,147.1]]){
    const local=plan(x,z),received=JSON.parse(JSON.stringify(local));
    const sample=compilePlan(received),server=compilePlan(local);
    const capacity=local.paths.reduce((n,p)=>n+p[7]+Math.ceil(p[7]/4),0);
    for(const [h,meal] of [[8,null],[12,'午餐'],[15,null],[18,'晚餐'],[21,null]]){
      const rows=sample(x,z,51,time(h));
      assert.deepEqual(rows,server(x,z,51,time(h)));
      assert.ok(rows.length<=capacity);
      const dining=rows.filter(w=>w.zone==='west'&&['午餐','晚餐'].includes(w.activity));
      if(meal)assert.ok(dining.some(w=>w.activity===meal),x+' '+meal);
      else assert.equal(dining.length,0);
      for(const person of dining){
        const [path]=received.paths.filter(p=>person.id.slice(0,person.id.lastIndexOf('/'))===p[0]);
        assert.ok(path[10]&&person.id.endsWith('/'+path[7]));
      }
    }
  }
});

test('clipping and kerbs use the original wall and transverse road, never a new collider',()=>{
  const path=['test',0,0,1,0,20,.3,4,'street'];
  const parts=clearWalks(path,(x,z)=>x>=9&&x<=11&&z<0);
  assert.equal(parts.length,2);
  assert.ok(parts[0][1]+parts[0][5]<9&&parts[1][1]>11);
  const narrow=clearWalks(['lane',0,0,1,0,40,.32,2,'street'],
    (x,z)=>Math.abs(z-.32)<.04&&[8,17,26,34].some(u=>Math.abs(x-u)<.5));
  assert.equal(narrow.reduce((n,p)=>n+p[7],0),2);
  for(const [,x,,,,span] of narrow){
    for(const u of [8,17,26,34])assert.ok(x>u+.5||x+span<u-.5);
  }
  assert.deepEqual(crossingEdges(path,[{line:{start:[10,-5],length:10},dx:0,dz:1,width:6}]),[[6.25,1],[13.75,-1]]);
  for(const [x,z] of places){
    const sample=compilePlan(plan(x,z));
    for(let i=0;i<144;i++){
      const list=sample(x,z,i*13.51,time(i/6));
      assert.ok(list.length<=36);
      for(const w of list)assert.ok(!blocked(w.x,w.z),w.id);
    }
  }
});

test('companions face each other at either end, turn smoothly and notice an interrupted conversation',()=>{
  for(const yaw of [0,Math.PI/2,-Math.PI*.91]){
    const path=['dismissal/1',0,0,Math.sin(yaw),Math.cos(yaw),12,.34,2,'school'];
    const sample=compilePlan({paths:[path]});
    const ends=new Set();
    let previous,checked=false;
    for(let frame=0;frame<=60*45;frame++){
      const t=frame/60,people=sample(0,0,t);
      if(previous)for(const [i,w] of people.entries()){
        const change=w.yaw-previous[i].yaw;
        assert.ok(Math.abs(Math.atan2(Math.sin(change),Math.cos(change)))<.1);
      }
      previous=people;
      const [left,right]=people;
      if(left.progress<.3||left.progress>.7)continue;
      ends.add(left.distance>13?'back':'out');
      assert.equal(left.gesture,'nod');
      assert.equal(right.gesture,'talk');
      const dx=right.x-left.x,dz=right.z-left.z;
      assert.ok(dx*Math.sin(left.yaw)+dz*Math.cos(left.yaw)>.67);
      assert.ok(dx*Math.sin(right.yaw)+dz*Math.cos(right.yaw)<-.67);
      if(!checked){
        const events=new Map([[left.id,{kind:'wave',duration:2,hold:1.5,lag:0,pace:1,
          gesture:'wave',at:t-.2,x:0,z:0,yaw:0}]]);
        const [busy,waiting]=sample(0,0,t,undefined,events);
        assert.equal(busy.gesture,'wave');
        assert.notEqual(waiting.gesture,'talk');
        checked=true;
      }
    }
    assert.equal(ends.size,2);
  }
});

test('sight, running, waves, brakes, horn, crossing and impact have distinct thresholds',()=>{
  const w={x:0,z:0,yaw:0};
  const react=(a,prev)=>chooseReaction(w,[{x:0,z:2,speed:0,...a}],prev,10)?.kind;
  assert.equal(react({wave:true,z:7}),'wave');
  assert.equal(react({wave:true,z:11}),undefined);
  assert.equal(react({}),'yield');
  assert.equal(react({x:3,speed:5}),'look');
  assert.equal(react({x:2,speed:1}),'turn');
  const car={vehicle:true,width:2,length:4,y:0,yaw:0,vx:0,vz:-7,speed:7};
  assert.equal(react({...car,x:4,horn:true,z:14}),'look');
  assert.equal(react({...car,x:4,brake:true,z:3}),'startle');
  assert.equal(react({...car,z:10}),'yield');
  w.kerb=1;
  assert.equal(react({...car,z:10}),'wait');
  assert.equal(react({...car,z:-3,before:{x:0,y:0,z:3}}),'impact');
  assert.equal(react(car,{kind:'impact',at:5}),undefined);
});

test('observers and late joiners reconstruct a paused walker and the same recovery',()=>{
  const path={paths:[['team',-6,0,1,0,12,.32,2,'station']]};
  const sample=compilePlan(path),members=new Map(),clock=time(8);
  const world={at:n=>clock+n,weather:{mode:'rain',time:clock}};
  const room=pedestrianRoom({members,blocked:()=>false,world});
  function join(){
    const events=new Map();
    const p={world:true,plan:path,pose:[0,0,5,0],reply({pedestrians:{updates,conditions}}){
      if(conditions)p.conditions=conditions;
      for(const [id,event] of updates)events.set(id,event);
    },read:t=>sample(0,0,t,clock+t*1000,events,p.conditions)};
    members.set(p,p);return p;
  }
  const a=join(),b=join();a.waveUntil=1;
  room.tick(0);
  const first=a.read(.2).find(w=>w.reaction==='wave');
  assert.ok(first);
  const c=join();room.tick(400);
  assert.deepEqual(a.read(.5),b.read(.5));assert.deepEqual(a.read(.5),c.read(.5));
  assert.equal(first.x,a.read(1).find(w=>w.id===first.id).x);
  assert.ok(a.conditions.umbrella);
  a.pose=b.pose=c.pose=[0,0,23,0];
  for(let n=600;n<20000;n+=200)room.tick(n);
  assert.ok(!room.events.has(first.id));
  assert.deepEqual(a.read(20),sample(0,0,20,clock+20000,null,a.conditions));
});

test('impact during a sidestep keeps its contact point through a weather change and recovery',()=>{
  const path={paths:[['avoid',-9,0,1,0,18,.32,1,'station']]};
  const sample=compilePlan(path),world={at:n=>time(8)+n,weather:{mode:'clear',time:time(8)}};
  const p={plan:path,pose:[0,0,0,0],trip:{vehicle:'sedan',speed:4}};
  const room=pedestrianRoom({members:new Map([[1,p]]),blocked:()=>false,world});
  const id='avoid/0';
  room.events.set(id,{kind:'pass',at:0,duration:1.85,hold:0,pace:1,lag:0,x:0,z:.64,yaw:1.1});
  const read=t=>sample(0,0,t,world.at(t*1000),room.events,room.conditions).find(w=>w.id===id);
  const at=read(.6);
  p.pose=[at.x,0,at.z,0];
  room.tick(600);
  assert.equal(read(.6).reaction,'impact');
  p.pose=[0,0,19,0];
  for(const t of [.6,1.4,2,3.8,4.39]){
    if(t===1.4)world.weather={mode:'rain',time:time(8)};
    room.tick(Math.round(t*1000));
    const w=read(t);
    assert.ok(Math.hypot(at.x-w.x,at.z-w.z)<1e-6);
    assert.equal(w.speed,0);
    assert.ok(Math.abs(Math.sin(w.yaw-at.yaw))<1e-6);
  }
  assert.notEqual(room.conditions.pace,1);
  const recovered=read(5.5);
  assert.equal(recovered.reaction,null);
  assert.ok(Math.abs(recovered.z)<=.32);
  p.pose=[recovered.x,0,recovered.z,0];
  room.tick(5500);
  assert.equal(room.events.get(id).at,.6);
  p.pose=[0,0,19,0];
  room.tick(25000);
  assert.ok(!room.events.has(id));
});

test('a returning observer never sees a walker early when a delay keeps them outside the viewing zone',()=>{
  const [x,z]=streetZone(0,0),path={paths:[['edge',x+36,z,1,0,17,.34,1,'station']]};
  const sample=compilePlan(path),events=new Map(),members=new Map();
  const world={at:()=>undefined},room=pedestrianRoom({members,blocked:()=>false,world});
  const p={pose:[x,0,z,0],world:true,plan:path,reply({pedestrians:{updates}}){
    for(const [id,e] of updates)events.set(id,e);
  }};
  const impact={kind:'impact',at:19,hold:3.8,duration:3.8,x:0,z:0,yaw:0,lag:0,pace:1};
  room.events.set('edge/0',impact);
  room.events.set('unrelated/0',impact);
  members.set(1,p);
  assert.equal(sample(x,z,22).length,1);
  assert.equal(sample(x,z,22,undefined,room.events).length,0);
  for(let now=22000;now<30000;now+=150){
    room.tick(now);
    assert.deepEqual(sample(x,z,now/1000,undefined,events),sample(x,z,now/1000,undefined,room.events));
  }
  assert.equal(events.has('unrelated/0'),false);
});

test('a cross street interrupts a pass, holds both observers at the kerb and clears after traffic',()=>{
  const x=-1523,z=96,t=25.2,epoch=time(7.5);
  const street=plan(x,z),sample=compilePlan(street);
  const start=sample(x,z,t,epoch).find(w=>w.kerb!==undefined&&w.speed>0);
  assert.ok(start,'original transverse road at 下西关街');
  const dx=Math.sin(start.yaw),dz=Math.cos(start.yaw);
  const car={dx:-dz,dz:dx,yaw:start.yaw-Math.PI/2,width:.94,front:2.2,rear:2.2,speed:4};
  const members=new Map(),world={at:()=>epoch};
  const room=pedestrianRoom({members,blocked,world,traffic:()=>[car]});
  function join(){
    const events=new Map();
    const p={pose:[x,0,z,0],plan:street,driver:true,world:true,reply({pedestrians}){
      for(const [k,e] of JSON.parse(JSON.stringify(pedestrians.updates)))events.set(k,e);
    }};
    members.set(p,p);
    return s=>sample(x,z,s,epoch,events).find(w=>w.id===start.id);
  }
  const a=join();
  const avoid={kind:'pass',at:t-.55,duration:1.85,hold:0,pace:1,lag:0,x:.45*dz,z:-.45*dx,yaw:start.yaw};
  room.events.set(start.id,avoid);
  const initial=sample(x,z,t,epoch,room.events).find(w=>w.id===start.id);
  const along=w=>(w.x-initial.x)*dx+(w.z-initial.z)*dz;
  let b,previous=initial;
  for(let i=0;i<=50;i++){
    if(i===5)b=join();
    const s=t+i*.15;
    car.x=start.x+dx*4.5+car.dx*(i*.6-8);
    car.z=start.z+dz*4.5+car.dz*(i*.6-8);
    room.tick(Math.round(s*1000));
    const w=a(s);
    if(b)assert.deepEqual(w,b(s));
    if(i<14){
      assert.equal(w.reaction,'wait');
      assert.equal(w.speed,0);
      assert.ok(Math.abs(along(w))<1e-6);
      assert.ok(Math.hypot(w.x-previous.x,w.z-previous.z)<.24);
    }
    assert.ok(!blocked(w.x,w.z));
    previous=w;
  }
  assert.ok(along(previous)>2);
  const parallel={vehicle:true,speed:4,vx:dx*4,vz:dz*4,yaw:start.yaw,y:0,width:1.8,length:4,
    x:start.x-6*dx+5*dz,z:start.z-6*dz-5*dx};
  assert.equal(chooseReaction(start,[parallel],null,t),undefined,'adjacent parallel traffic');
});

test('a sidestep checks its full return arc and waits when both sides are obstructed',()=>{
  const plan={paths:[['lane',-16,0,1,0,32,.32,1,'station']]};
  const sample=compilePlan(plan),start=sample(0,0,20)[0];
  const p={pose:[start.x+1.6,0,start.z-.1,0],plan};
  const run=blocked=>{
    const room=pedestrianRoom({members:new Map([[1,p]]),blocked,world:{at:()=>undefined}});
    room.tick(20000);
    return t=>sample(0,0,20+t,undefined,room.events)[0];
  };
  const wall=(x,z)=>x>start.x+2.04&&x<start.x+2.44&&z>start.z+.55;
  const move=run(wall);
  assert.equal(move(.5).reaction,'yield');
  for(let i=0;i<=240;i++){
    const w=move(i/100);
    assert.ok(!wall(w.x,w.z),'side path crosses wall at '+i/100);
  }
  assert.ok(move(.8).z<start.z);
  const wait=run((x,z)=>Math.abs(z-start.z)>.25);
  assert.equal(wait(.9).speed,0);
  assert.equal(wait(.9).x,start.x);
  const room=pedestrianRoom({members:new Map([[1,p]]),blocked:(x,z)=>Math.abs(z-start.z)>.25,
    world:{at:()=>undefined}});
  for(let now=20000;now<92000;now+=150){
    room.tick(now);
    const current=sample(0,0,now/1000,undefined,room.events)[0];
    assert.ok(Math.abs(current.x-start.x)<.01,'crept through the stationary player at '+now);
  }
  assert.ok(room.events.get(start.id).lag<65);
  p.pose[2]=15;
  for(let now=92000;now<=97000;now+=150)room.tick(now);
  assert.ok(sample(0,0,97,undefined,room.events)[0].x>start.x+2);
});

test('a late impact packet resumes the room recovery phase, including after a stalled time pulse',()=>{
  const read=compilePlan({paths:[['lane',-16,0,1,0,32,.32,1,'station']]});
  const stamp={at:20,kind:'impact',duration:3.8,hold:3.8,lag:0,pace:1,x:0,z:0,yaw:Math.PI/2};
  const server=new Map([['lane/0',stamp]]),client=new Map(),clock=roomTime();
  clock.begin(0);clock.receive(20050,100);
  assert.ok(clock.due(600));
  clock.receive(21050,1700);
  client.set('lane/0',JSON.parse(JSON.stringify(stamp)));
  for(const now of [3200,3700,3900,5000,11000,20500]){
    const t=clock.at(now)/1000;
    expireReactions(client,t);
    const expected=read(0,0,20+now/1000,undefined,server);
    const actual=read(0,0,t,undefined,client);
    assert.deepEqual(actual,expected);
    if(now===3200)assert.ok(actual[0].progress>.8);
    if(now>=3900)assert.equal(actual[0].reaction,null);
  }
  assert.equal(client.size,0);
});
