import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,unlink,rmdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import WebSocket from 'ws';
import {start} from '../server/main.mjs';
import {openStore} from '../server/store.mjs';
import {roadRoom} from '../server/road-traffic.mjs';
import {arrival,homes,injure,recover,residence} from '../server/health.mjs';
import {buildingCheck} from '../server/blocks.mjs';
import {advance,cruise,driveInput,tripState} from '../server/taxi.mjs';
import {restore,snapshot} from '../server/progress.mjs';
import {westGroundHeight} from '../dist/west-terrain.js';

const clear=()=>false;
function driver(z,angle=0){
  const trip=cruise({vehicle:'sedan'},[0,0,z,angle],0);
  return {hp:100,trip,pose:tripState(trip).pose,reply(){}};
}
function drive(p,others,speed,blocked=clear){
  const room=roadRoom({roads:[],members:[p,...others],blocked});
  p.trip.speed=speed;
  driveInput(p.trip,[Math.sign(speed),0],0);
  advance(p.trip,100,blocked,'clear',room.probe(p,100));
}
test('head-on collision damages both drivers, passengers and vehicles independently',()=>{
  const a=driver(0),b=driver(-4.6,Math.PI);
  const rider={hp:100,driver:a,pose:a.pose};
  a.riders=new Set([rider]);b.trip.speed=7;
  drive(a,[rider,b],11);
  assert.ok(a.hp<100&&a.hp>0);
  assert.equal(b.hp,a.hp);assert.equal(rider.hp,a.hp);
  assert.ok(a.trip.health<100&&b.trip.health<100);
  assert.notEqual(a.trip.health,a.hp);
  const saved=snapshot(a,120),again={vehicle:'sedan'};
  assert.ok(restore(again,saved,0,clear));
  assert.equal(again.hp,a.hp);assert.equal(again.trip.health,a.trip.health);
});
test('walking collisions respect height, activities, obstruction, speed and recovery time',()=>{
  function hit(opts={},speed=12,blocked){
    const walker={hp:100,pose:[0,0,-3,0],...opts};
    drive(driver(0),[walker],speed,blocked);
    return walker;
  }
  assert.equal(hit({pose:[0,5,-3,0]}).hp,100);
  assert.equal(hit({round:{}}).hp,100);
  assert.equal(hit({protectedUntil:2000}).hp,100);
  assert.equal(hit({},2).hp,100);
  assert.equal(hit({},12,(_,z)=>z< -2.6).hp,100);
  const p=hit(),hp=p.hp;
  assert.ok(hp<100&&hp>0);
  injure(p,500,{speed:15,normal:1},7);assert.equal(p.hp,hp);
  recover(p,15099);assert.equal(p.hp,hp);
  recover(p,15100);assert.equal(p.hp,hp+2);
  assert.ok(hit({pose:[0,0,2.6,0]},-5).hp<100);
});
test('all home entries use clear existing ground, and ownership gates the return point',()=>{
  const blocked=buildingCheck();
  for(const h of homes){
    assert.equal(residence(h.id,[]),undefined);
    assert.equal(residence(h.id,[h.id]),h);
    const [x,y,z]=arrival({},h,blocked);
    assert.equal(y,westGroundHeight(x,z));
    for(const u of [-.3,0,.3])for(const v of [-.3,0,.3])assert.ok(!blocked(x+u,z+v));
  }
});

test('live room: buying, collision respawn, reconnect and voluntary return',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'py-health-')),database=join(dir,'room.sqlite');
  const db=openStore(database),a=await db.issue(),b=await db.issue();
  const [first,second]=homes;
  const pose=x=>[x,westGroundHeight(x,134),134,-Math.PI/2];
  await db.save(a.id,{pose:pose(-1875),ride:{vehicle:'ebike'}});
  await db.save(b.id,{pose:pose(-1865),hp:5});
  for(let i=0;i<16;i++)await db.settleTrip(b.id,'yimin');
  await db.close();
  const app=await start({port:0,database,inviteCode:'health',environment:async()=>({mode:'clear',time:Date.now()})});
  const clients=[];
  t.after(async()=>{
    for(const ws of clients)ws.terminate();
    await app.close();await unlink(database);await rmdir(dir);
  });
  async function enter(user){
    const ws=new WebSocket(app.url+'/live',{origin:app.url,headers:{cookie:'pingyao-local='+user.token}});
    clients.push(ws);await once(ws,'open');
    function wait(check){
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{ws.off('message',read);reject(Error('Timed out: '+check));},7000);
        function read(data){
          const m=JSON.parse(data);
          if(check(m)){clearTimeout(timer);ws.off('message',read);resolve(m);}
        }
        ws.on('message',read);
      });
    }
    const send=data=>ws.send(JSON.stringify(data));
    const ask=(data,check)=>{const p=wait(check);send(data);return p;};
    const hello=await ask(['health',0,0],m=>m.id);
    return {ws,send,wait,ask,hello};
  }
  const car=await enter(a),walker=await enter(b);
  assert.equal(walker.hello.vitals.at(-1)[1],5);
  assert.match((await car.ask({home:first.id},m=>m.error)).error,/尚未购买/);
  const sale=await walker.ask({buy:first.id},m=>m.receipt);
  assert.equal(sale.home,first.id);assert.equal(sale.receipt.delta,-first.price);
  const relocated=walker.wait(m=>m.relocate);
  const restored=car.wait(m=>m.vitals?.some(([id,hp])=>id===walker.hello.id&&hp===100));
  const pedal=setInterval(()=>car.send({drive:[1,0]}),120);
  t.after(()=>clearInterval(pedal));
  const [{relocate}]=await Promise.all([relocated,restored]);
  clearInterval(pedal);
  assert.ok(relocate.respawn);assert.deepEqual(relocate.pose,arrival({},first,clear));
  const back=await enter(b);
  assert.equal(back.hello.home,first.id);
  assert.deepEqual(back.hello.resume.pose,relocate.pose);
  assert.equal(back.hello.vitals.at(-1)[1],100);
  await back.ask({buy:second.id},m=>m.receipt);
  const result=await back.ask({home:second.id},m=>m.relocate);
  assert.equal(result.relocate.respawn,false);
  assert.deepEqual(result.relocate.pose,arrival({},second,clear));
  assert.equal((await enter(b)).hello.home,second.id);
});
