import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as flush} from 'node:timers/promises';
import {streetCash} from '../server/street-cash.mjs';
import {openStore} from '../server/store.mjs';
import {westGroundHeight} from '../dist/west-terrain.js';
import {createMapSheet} from '../dist/meetup.js';
import {PerspectiveCamera,Vector3} from 'three';

function setup(credit){
  let now=0,seed=42,wall=false;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const messages=[],players=[1,2].map(id=>({
    id,pose:[0,0,0,0],walked:true,plan:{paths:[['street',20,0,1,0,180]]},
    reply(result){messages.push({id,result});}
  }));
  const room=streetCash({members:new Map(players.map(p=>[p.id,p])),clock:()=>now,
    random,credit,blocked:()=>wall,broadcast:packet=>messages.push(packet)});
  function tick(time){now=time;room.tick(now);}
  for(let i=0;i<10;i++)tick(i*500);
  const coin=room.list()[0];
  for(const p of players)p.pose=[coin.x,westGroundHeight(coin.x,coin.z),coin.z,0];
  return {players,messages,room,tick,coin,block:value=>wall=value};
}

test('one winner while payment is pending, private receipt and shared replacement after 45 s',async()=>{
  const paid=[];
  let resolve;
  const {players:[a,b],messages,room,tick,coin}=setup((p,value)=>{
    paid.push([p.id,value]);return new Promise(done=>resolve=done);
  });
  assert.equal(room.list().length,24);
  a.pose[0]+=1;
  tick(5000);tick(5050);
  assert.deepEqual(paid,[[b.id,coin.amount]]);
  resolve({wallet:{coins:coin.amount},receipt:{delta:coin.amount}});
  await flush();
  assert.equal(messages.at(-1).id,b.id);
  assert.deepEqual(messages.at(-2).cash,room.list());
  assert.ok(!room.list().includes(coin));
  tick(49000);assert.equal(room.list().length,23);
  tick(50050);assert.equal(room.list().length,24);
  const replacement=room.list().find(c=>c.id>24);
  assert.ok(Math.hypot(replacement.x-coin.x,replacement.z-coin.z)>=18);
  assert.equal(paid.length,1);
  tick(700000);
  assert.ok(room.list().every(c=>c.id>25));
});

test('no pickup through walls, from a vehicle or upstairs, and failed writes can retry',async()=>{
  let tries=0;
  const {players:[a,b],room,tick,coin,block}=setup(async()=>{
    if(++tries===1)throw Object.assign(Error('test rollback'),{code:'rollback'});
    return {wallet:{}};
  });
  b.driver=a;
  a.trip={};tick(5000);a.trip=null;
  a.pose[1]+=6;tick(5100);a.pose[1]-=6;
  block(true);tick(5200);block(false);
  a.pose[0]+=2.51;tick(5300);a.pose[0]-=2.51;
  assert.equal(tries,0);
  tick(5400);await flush();
  assert.ok(room.list().includes(coin));
  tick(6000);assert.equal(tries,1);
  tick(8500);await flush();
  assert.equal(tries,2);assert.ok(!room.list().includes(coin));
});

test('cash updates the existing wallet and ledger without advancing daily delivery rewards',async t=>{
  const store=openStore(':memory:');
  t.after(()=>store.close());
  const {id}=await store.issue('collector','example',null,{approved:'Collector',pending:null});
  const other=await store.issue('other','example',null,{approved:'Other',pending:null});
  const {receipt}=await store.collectCash(id,3000,'test');
  assert.deepEqual(await store.collectCash(other.id,3000,'test'),{claimed:true});
  assert.equal((await store.wallet(other.id)).coins,0);
  const wallet=await store.wallet(id);
  assert.equal(wallet.coins,3000);
  assert.equal(wallet.ledger[0].reason,'街头拾金');
  assert.equal(receipt.delta,3000);
  assert.deepEqual(wallet.routes,[]);
  for(const invalid of [-1,0,1.5,5001])assert.throws(()=>store.collectCash(id,invalid,'test'));
});

test('map tracks distant cash, drops stale taps and returns to nearby hints when claimed',()=>{
  let walking=true,facing,marker;
  const ctx=new Proxy({fillText(text,x,y){if(text==='¥')marker={clientX:x,clientY:y-7};}},
    {get:(obj,key)=>obj[key]??(()=>{})});
  const player={root:{position:new Vector3(-1862,2,134)},facePoint(c){facing=c.id;}};
  const canvas={width:680,height:328,getContext:()=>ctx,
    getBoundingClientRect:()=>({left:0,top:0,width:680,height:328})};
  const guide={lastElementChild:{}},elements={
    meet:{showModal(){this.open=true;},close(){this.open=false;}},
    'map-open':{},dismiss:{},'street-map':canvas,headcount:{},company:{children:[]},
    'cash-panel':{querySelector:()=>({})},'cash-view':{setAttribute(){}},'cash-stop':{},'cash-guide':guide
  };
  const sheet=createMapSheet({el:id=>elements[id],player,camera:new PerspectiveCamera(),onFoot:()=>walking,
    peers:new Map(),goal:()=>null,drawStreets(){},reset(){}});
  const near={id:1,x:-1842,z:134,amount:1000},far={id:2,x:-1440,z:230,amount:3000};
  sheet.setCash([near,far]);sheet.update(0);
  assert.match(guide.lastElementChild.textContent,/1000 金币 → 20 米/);
  elements['map-open'].onclick();elements['cash-view'].onclick();
  canvas.onclick(marker);sheet.update(200);
  assert.equal(facing,far.id);
  assert.match(guide.lastElementChild.textContent,/3000 金币/);
  walking=false;sheet.update(400);
  assert.match(guide.lastElementChild.textContent,/下车拾取/);
  sheet.setCash([near]);sheet.update(600);assert.ok(guide.hidden);
  facing=null;canvas.onclick(marker);assert.equal(facing,null);
  walking=true;sheet.update(800);
  assert.match(guide.lastElementChild.textContent,/1000 金币/);
  sheet.setCash([]);sheet.update(1000);assert.ok(guide.hidden);
});
