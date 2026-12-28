import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';
import {poseTogether,groupFrame,contactGap} from '../dist/together-pose.js';
import {Vector3} from 'three';
import {togetherRoom} from '../server/together.mjs';
import {togetherView} from '../dist/together.js';
import {createMapSheet} from '../dist/meetup.js';
import {togetherKinds} from '../dist/together-rules.js';
import {spawnPoint} from '../dist/profiles.js';

function setup(count=4){
  let now=100,wall=false;
  const players=Array.from({length:count},(_,n)=>{
    const [x,z]=spawnPoint(n+1);
    return {id:n+1,pose:[x,2.2,z,.1],messages:[],reply(m){this.messages.push(m);}};
  });
  const packets=[],members=new Map(players.map(p=>[p.id,p]));
  const room=togetherRoom({members,clock:()=>now,busy:p=>p.busy,blocked:()=>wall,broadcast:m=>packets.push(m)});
  const [a,b,c,d]=players;
  const ask=(from,to,kind)=>{room.action(from,{ask:to.id,kind});return to.messages.at(-1)?.togetherAsk?.id;};
  const answer=(to,answer,accept=true)=>room.action(to,{answer,accept});
  return {a,b,c,d,players,room,ask,answer,packets,block(){wall=true;},advance(ms,tick=true){now+=ms;if(tick)room.tick(now);}};
}
test('no bilateral action or position change before consent, stale and third-party replies fail',()=>{
  const {a,b,c,packets,ask,answer,advance,room}=setup();
  const invite=ask(a,b,'shake');
  assert.ok(invite);assert.deepEqual(room.list(),[]);
  answer(c,invite);assert.ok(c.messages.at(-1).socialError);
  answer(b,invite,false);answer(b,invite);assert.equal(packets.length,0);
  advance(2100);
  const stale=ask(a,b,'hug');advance(15001);answer(b,stale);
  assert.equal(packets.length,0);assert.ok(b.messages.at(-1).socialError);
  for(const kind of ['__proto__','constructor','bad'])room.action(a,{ask:b.id,kind});
  assert.equal(packets.length,0);
});
test('consent is rechecked for walls, role changes, distance, seat changes and departure',()=>{
  for(const change of [s=>s.block(),s=>s.b.driver=s.c,s=>s.a.busy=true,s=>s.b.pose[0]+=4,s=>s.room.leave(s.a)]){
    const s=setup(),q=s.ask(s.a,s.b,'five');
    assert.ok(q);change(s);s.answer(s.b,q);assert.deepEqual(s.room.list(),[]);
  }
});
for(const kind of Object.keys(togetherKinds))test('shared start, late snapshot and cleanup · '+kind,()=>{
  const {a,b,room,ask,answer,packets,advance}=setup();
  if(kind==='convoy')for(const p of [a,b])p.trip={vehicle:'sedan',speed:0,status:'roaming'};
  const before=[a,b].map(p=>p.pose.slice());
  const invite=ask(a,b,kind);
  assert.ok(invite);answer(b,invite);
  const state=packets.at(-1).together;
  assert.equal(state.kind,kind);assert.deepEqual(state.ids,[1,2]);
  assert.deepEqual(room.list(),[state]);assert.deepEqual([a.pose,b.pose],before);
  if(kind==='meet'){
    a.pose[0]+=50;
    assert.deepEqual(state.point,before[0].slice(0,3));
  }
  advance(500);assert.equal(room.list().length,1);
  advance(togetherKinds[kind].ms);
  assert.deepEqual(packets.at(-1),{togetherEnd:state.id});
});
for(const kind of ['photo','convoy','meet'])test('last slot closes competing invitations immediately · '+kind,()=>{
  const {a,b,players,room,ask,answer,advance,packets}=setup(9);
  for(const [i,p] of players.entries()){
    p.pose=[a.pose[0]+i%3,a.pose[1],a.pose[2]+Math.floor(i/3),0];
    if(kind==='convoy')p.trip={vehicle:'sedan',status:'roaming',speed:0};
  }
  for(const p of players.slice(1,7)){
    answer(p,ask(a,p,kind));advance(2000);
  }
  const [first,last]=players.slice(7),q=ask(a,first,kind);
  advance(2000);answer(last,ask(a,last,kind));
  const full=room.list()[0];
  assert.deepEqual(full.ids,[1,2,3,4,5,6,7,9]);
  assert.deepEqual(packets.at(-1).together,full);
  assert.equal(first.messages.at(-1).togetherAsk,null);
  room.leave(b);answer(first,q);
  assert.ok(first.messages.at(-1).socialError);
  assert.equal(room.list()[0].ids.length,7);
  advance(2000);answer(first,ask(a,first,kind));
  assert.deepEqual(room.list()[0],{...full,ids:[1,3,4,5,6,7,9,8]});
  room.leave(a);assert.deepEqual(room.list(),[]);
});
test('the meeting marker remains readable on arrival and flying overhead does not count as arrival',t=>{
  const previous=globalThis.document;
  globalThis.document={createElement:()=>({replaceChildren(){},append(){}})};
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  const labels=new Map(),ctx=new Proxy({fillText:(s,x,y)=>labels.set(s,{x,y})},
    {get:(target,key)=>target[key]??(()=>{})});
  const elements={'social-games':{before(){}},'map-open':{},meet:{showModal(){this.open=true;}},
    'street-map':{width:680,height:328,getContext:()=>ctx},company:{children:[]},headcount:{},dismiss:{}};
  const el=k=>elements[k],peers=new Map(),position=new Vector3(-1860,2,133),player={root:{position}};
  const view=togetherView({el,peers,player,id:()=>1,displayName:String,time:()=>500,notify(){}});
  view.receive({together:{id:9,kind:'meet',ids:[1,2],start:300,until:10000,point:position.toArray()}});
  const sheet=createMapSheet({el,peers,player,meeting:view.meeting,goal:()=>null,drawStreets(){},reset(){}});
  el('map-open').onclick();
  assert.match(view.line(),/已到达/);
  const marker=labels.get('集'),me=labels.get('我');
  assert.ok(Math.hypot(me.x-marker.x,me.y-marker.y)>=44);
  assert.ok(labels.has('集合 · 0 米'));
  position.y+=60;sheet.update(700);
  assert.match(view.line(),/下方 60 米/);
  assert.ok(labels.has('集合 · 60 米'));
  assert.deepEqual(view.meeting(),{x:-1860,y:2,z:133});
  view.receive({togetherEnd:9});
  assert.equal(view.meeting(),null);
});
test('an open invitation picker follows boarding, wrecks, departures and group restrictions',t=>{
  const previous=globalThis.document;
  let box;
  globalThis.document={createElement:()=>({children:[],replaceChildren(){this.children=[];},
    append(...items){this.children.push(...items);},scrollIntoView(){}})};
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  const target={id:2},peers=new Map([[2,target]]),business={};
  const view=togetherView({el:()=>({before(node){box=node;}}),time:()=>500,id:()=>1,
    peers,business,player:{},follow:{stop(){}},displayName:String,notify(){}});
  const options=()=>box.children.find(e=>e.className==='actions')?.children.map(e=>e.textContent)??[];
  view.offer(2);assert.ok(options().includes('握手'));
  target.driver=3;view.refreshOffer();assert.deepEqual(options(),['来我这里集合']);
  target.driver=null;target.driving='sedan';business.driving=true;business.vehicle='suv';
  view.refreshOffer();assert.deepEqual(options(),['车队出行','来我这里集合']);
  target.road={health:0};view.refreshOffer();assert.deepEqual(options(),['来我这里集合']);
  view.refreshOffer(true);assert.deepEqual(options(),[]);
  target.road.health=100;
  view.receive({together:{id:10,kind:'convoy',start:350,until:10000,ids:[1,3]}});
  assert.ok(view.canInvite(2));view.offer(2);assert.deepEqual(options(),['车队出行']);
  target.driving=false;view.refreshOffer();assert.ok(!view.canInvite(2));assert.deepEqual(options(),[]);
  target.driving='sedan';view.offer(2);peers.delete(2);view.refreshOffer();
  assert.ok(!view.canInvite(2));assert.deepEqual(options(),[]);
  assert.ok(box.children.some(e=>e.textContent==='结束同行'));
});
test('manual takeover survives delayed convoy updates and unrelated broadcasts',t=>{
  const previous=globalThis.document;
  let box,now=500;
  const sent=[],starts=[];
  globalThis.document={createElement:()=>({children:[],replaceChildren(){this.children=[];},
    append(...items){this.children.push(...items);}})};
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  const follow={start(id){starts.push(id);this.id=id;},stop(){this.id=null;}};
  const view=togetherView({el:()=>({before(node){box=node;}}),time:()=>now,id:()=>3,
    peers:new Map(),player:{},follow,displayName:String,notify(){},send:m=>sent.push(m.together)});
  const convoy={id:20,kind:'convoy',start:350,until:10000,ids:[1,2,3]};
  view.receive({gatherings:[convoy]});
  assert.equal(follow.id,2);
  follow.stop();view.frame();
  view.receive({together:{...convoy,id:21,ids:[5,6]}});
  view.receive({together:{...convoy,ids:[1,3]}});
  view.frame();
  assert.deepEqual(starts,[2]);assert.equal(follow.id,null);
  assert.deepEqual(sent,[{exit:true,id:20}]);
  view.receive({togetherEnd:20});
  view.receive({together:{...convoy,id:22,ids:[1,3]}});
  assert.equal(follow.id,1);
  box.children.find(b=>b.textContent==='结束同行').onclick();
  assert.equal(follow.id,null);
  view.receive({together:{...convoy,id:22}});
  assert.deepEqual(starts,[2,1]);
  view.receive({togetherEnd:22});
  view.receive({together:{...convoy,id:23}});
  assert.equal(follow.id,2);
  now=10000;view.frame();
  assert.equal(follow.id,null);assert.equal(view.line(),'');
  view.receive({together:{...convoy,id:23}});
  assert.deepEqual(starts,[2,1,2]);assert.equal(sent.length,2);
});
test('a delayed exit for a former activity cannot terminate a new one',()=>{
  const {a,b,c,room,ask,answer,advance}=setup();
  answer(b,ask(a,b,'walk'));
  const old=room.list()[0].id;
  room.leave(a);advance(2100);
  answer(b,ask(c,b,'meet'));
  room.action(b,{exit:true,id:old});
  assert.equal(room.list()[0].kind,'meet');
  room.action(b,{exit:true,id:room.list()[0].id});
  assert.deepEqual(room.list(),[]);
});
test('three-person portrait shares a clear angle and waits for every rig before saving',async t=>{
  const {a,b,c,room,ask,answer,advance,packets}=setup();
  b.pose=a.pose.slice();b.pose[0]+=2;
  c.pose=a.pose.slice();c.pose[2]+=2;
  answer(b,ask(a,b,'photo'));advance(2100);
  answer(c,ask(a,c,'photo'));
  const [photo]=room.list();
  assert.deepEqual(packets.at(-1).together,photo);
  const row=[a,b,c].map(({pose:[x,,z]})=>x*Math.cos(photo.yaw)-z*Math.sin(photo.yaw)).sort((x,y)=>x-y);
  assert.ok(row[1]-row[0]>.8&&row[2]-row[1]>.8);
  const previous=globalThis.document;
  let box,now=2600;
  const saved=[];
  globalThis.document={createElement:()=>({children:[],replaceChildren(){this.children=[];},
    append(...items){this.children.push(...items);}})};
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  const buf=readFileSync(new URL('../dist/avatar/figure.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
  const player={root:scene},peers=new Map();
  scene.position.fromArray(a.pose);
  for(const p of [b,c]){
    const root=scene.clone();root.position.fromArray(p.pose);
    peers.set(p.id,{target:root.position.clone(),rig:{root}});
  }
  const view=togetherView({el:()=>({before(node){box=node;},close(){}}),time:()=>now,id:()=>1,player,peers,
    follow:{stop(){}},displayName:String,notify(){},send(){},savePhoto:(points,yaw)=>saved.push([points.length,yaw])});
  view.receive({gatherings:[photo]});
  const save=box.children.find(b=>b.textContent==='保存合影');
  const last=peers.get(c.id).rig.root;
  last.visible=false;view.frame();assert.ok(save.disabled);view.resetPose();
  last.visible=true;view.frame();assert.ok(!save.disabled);
  save.onclick();assert.deepEqual(saved,[[3,photo.yaw]]);
  now=photo.until;save.onclick();assert.equal(saved.length,1);
  view.resetPose();
});
test('a pending photo invite cannot outlive the group between server ticks',()=>{
  const {a,b,c,room,ask,answer,advance,packets}=setup();
  answer(b,ask(a,b,'photo'));advance(29000);
  const q=ask(a,c,'photo');
  assert.equal(c.messages.at(-1).togetherAsk.until,room.list()[0].until);
  advance(1400,false);answer(c,q);
  assert.ok(c.messages.at(-1).socialError);
  assert.equal(packets.length,1);assert.deepEqual(room.list(),[]);
});
test('new participants do not reset other players movement thresholds',()=>{
  const {a,b,c,d,room,ask,answer,advance}=setup();
  answer(b,ask(a,b,'photo'));advance(2200);
  b.pose[2]+=.3;answer(c,ask(a,c,'photo'));
  b.pose[2]+=.3;advance(50);
  assert.deepEqual(room.list()[0].ids,[1,3]);
  advance(2200);const outstanding=ask(a,d,'photo');
  assert.ok(outstanding);room.leave(c);
  assert.equal(d.messages.at(-1).togetherAsk,null);
});
test('three-person photo loses only the moving participant, a disconnect ends the pair',()=>{
  const {a,b,c,d,room,ask,answer,advance}=setup();
  answer(b,ask(a,b,'photo'));advance(2200);
  assert.equal(ask(b,d,'photo'),undefined);
  answer(c,ask(a,c,'photo'));assert.deepEqual(room.list()[0].ids,[1,2,3]);
  b.pose[2]+=1;advance(50);advance(100);
  assert.deepEqual(room.list()[0].ids,[1,3]);
  room.leave(c);assert.equal(room.list().length,0);
});
test('both avatar types and mobile rig restore every joint and transform after contact poses',async()=>{
  const {yaw}=groupFrame({x:1,z:0},{x:2,z:0});
  for(const model of ['figure','naiwa','naiwa-mobile']){
    const buf=readFileSync(new URL('../dist/avatar/'+model+'.glb',import.meta.url));
    const {scene}=await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
    scene.position.set(-1800,2.2,121);
    const state=()=>{const values=[];scene.traverse(n=>values.push(...n.position.toArray(),...n.quaternion.toArray()));return values;};
    const original=state();
    for(const kind of ['shake','five','hug','sit','wave','photo']){
      const undo=poseTogether(scene,kind,1.15,2,yaw,{x:.4,z:0});
      assert.ok(undo,model);assert.ok(state().every(Number.isFinite));
      assert.notDeepEqual(state(),original);undo();assert.deepEqual(state(),original);
    }
    // Use a common contact plane and both sides of a slightly sloping road.
    // Verify the hand centres, not just that joint rotations have changed.
    for(const kind of ['shake','five'])for(const sign of [-1,1])for(const age of [.65,1.15,1.5]){
      const angle=.74+sign*Math.PI/2,gap=contactGap(kind);
      scene.position.y=2.2+.03*sign;
      const point={x:-1800-Math.sin(angle)*gap,y:2.2,z:121-Math.cos(angle)*gap};
      const undo=poseTogether(scene,kind,age,1,angle,point);
      const palm=scene.getObjectByName('ElbowR').localToWorld(new Vector3(0,model==='figure'?-.24:-.29,0));
      const miss=Math.hypot(palm.x+1800,palm.z-121);
      if(kind==='shake'||age===1.15){
        assert.ok(miss<.015,model+' '+kind+' misses by '+miss);
        const height=kind==='shake'?1.15+.045*Math.sin(age*10):1.465;
        assert.ok(Math.abs(palm.y-point.y-height)<.015);
      }else assert.ok(miss>.15,'high five must separate before and after contact');
      undo();assert.equal(scene.position.y,2.2+.03*sign);
      scene.position.y=2.2;assert.deepEqual(state(),original);
    }
  }
});
