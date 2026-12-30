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
import {arrival,homes,residence} from '../server/homes.mjs';
import {vehicleById} from '../dist/fleet.js';
import {carBlocksWalk,trafficBody} from '../dist/vehicle-body.js';
import {buildingCheck,wallContact} from '../server/blocks.mjs';
import {advance,cruise,driveInput,tripState} from '../server/taxi.mjs';
import {restore,snapshot} from '../server/progress.mjs';
import {westGroundHeight} from '../dist/west-terrain.js';

const clear=()=>false;
function driver(z,angle=0){
  const trip=cruise({vehicle:'sedan'},[0,0,z,angle],0);
  return {trip,pose:tripState(trip).pose,reply(){}};
}
function drive(p,others,speed,blocked=clear){
  const room=roadRoom({roads:[],members:[p,...others],blocked,knockDown(v,now){v.fallAt=now;}});
  p.trip.speed=speed;
  driveInput(p.trip,[Math.sign(speed),0],0);
  advance(p.trip,100,blocked,'clear',room.probe(p,100));
}
test('car collisions affect the vehicles only, old HP saves are ignored',()=>{
  const a=driver(0),b=driver(-4.6,Math.PI);
  const rider={driver:a,pose:a.pose};
  a.riders=new Set([rider]);b.trip.speed=7;
  drive(a,[rider,b],11);
  assert.ok(a.trip.health<100&&b.trip.health<100);
  for(const p of [a,b,rider])assert.ok(!('fallAt' in p)&&!('hp' in p));
  const saved=snapshot(a,120),again={vehicle:'sedan'};
  assert.ok(restore(again,{...saved,hp:1},0,clear));
  assert.equal(again.trip.health,a.trip.health);assert.ok(!('hp' in snapshot(again,0)));
});
test('fall respects height, activities, obstruction, speed and cooldown',()=>{
  function hit(opts={},speed=12,blocked){
    const walker={pose:[0,0,-3,0],...opts};
    drive(driver(0),[walker],speed,blocked);return walker.fallAt;
  }
  assert.equal(hit({pose:[0,5,-3,0]}),undefined);
  assert.equal(hit({round:{}}),undefined);
  assert.equal(hit({fallAt:50}),50);
  assert.equal(hit({},2),undefined);
  assert.equal(hit({},12,(_,z)=>z< -2.6),undefined);
  assert.equal(hit(),100);assert.equal(hit({pose:[0,0,2.6,0]},-5),100);
});
test('all home entries use clear existing ground, and ownership gates the return point',()=>{
  const blocked=buildingCheck();
  for(const h of homes){
    assert.equal(residence(h.id,[]),undefined);
    assert.equal(residence(h.id,[h.id]),h);
    const [x,y,z]=arrival(h,blocked);
    assert.equal(y,westGroundHeight(x,z));
    for(const u of [-.3,0,.3])for(const v of [-.3,0,.3])assert.ok(!blocked(x+u,z+v));
  }
});

test('live room: buying, synchronized fall without respawn, reconnect and voluntary return',async t=>{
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
  assert.ok(!('vitals' in walker.hello));
  assert.match((await car.ask({home:first.id},m=>m.error)).error,/尚未购买/);
  const sale=await walker.ask({buy:first.id},m=>m.receipt);
  assert.equal(sale.home,first.id);assert.equal(sale.receipt.delta,-first.price);
  const fall=m=>m.life?.[2][0]==='fall';
  const local=walker.wait(fall),other=car.wait(fall);
  const pedal=setInterval(()=>car.send({drive:[1,0]}),120);
  t.after(()=>clearInterval(pedal));
  const [one,two]=await Promise.all([local,other]);
  clearInterval(pedal);
  assert.deepEqual(one.life,two.life);assert.equal(one.life[0],walker.hello.id);
  const back=await enter(b);
  assert.equal(back.hello.home,first.id);
  assert.deepEqual(back.hello.resume.pose,pose(-1865));
  await back.ask({buy:second.id},m=>m.receipt);
  const result=await back.ask({home:second.id},m=>m.relocate);
  assert.deepEqual(result.relocate.pose,arrival(second,clear));
  assert.equal((await enter(b)).hello.home,second.id);
});

test('walking uses oriented car bodies, including bus tails, but leaves room to escape and pass above',()=>{
  const car=vehicleById.get('sedan');
  const cross=(z,y=0,angle=0,body=car)=>carBlocksWalk([-4,y,z],[4,y,z],0,0,0,angle,body);
  assert.ok(cross(2.6));
  assert.ok(!cross(2.8));
  assert.ok(!cross(2,0,Math.PI/2));
  assert.ok(cross(1,0,Math.PI/2));
  assert.ok(!cross(0,2));
  assert.ok(cross(3,0,0,trafficBody(4)));
  assert.ok(!cross(3,0,0,trafficBody(0)));
  assert.ok(!carBlocksWalk([.7,0,0],[2,0,0],0,0,0,0,car));
  assert.ok(carBlocksWalk([.7,0,0],[-2,0,0],0,0,0,0,car));
  const a=driver(0),walker={pose:[-3,0,0,0]};
  const room=roadRoom({roads:[],members:[a,walker],blocked:clear});
  assert.ok(room.blocksWalk(walker,[3,0,0,0]));
  a.trip.status='racing';
  assert.ok(!room.blocksWalk(walker,[3,0,0,0]));
});
test('a turning tail stops on a neighbouring car even as their centres separate',()=>{
  const a=driver(0),b=driver(3);
  b.trip.x=b.pose[0]=-2;
  const room=roadRoom({roads:[],members:[a,b],blocked:clear});
  a.trip.speed=11;driveInput(a.trip,[1,1],0);
  advance(a.trip,100,clear,'clear',room.probe(a,100));
  assert.equal(a.trip.speed,0);
  assert.equal(a.trip.impact.end,1);
  assert.equal(a.trip.impact.side,-1);
  assert.equal(b.trip.impact.object,'vehicle');
  driveInput(a.trip,[-1,0],150);
  advance(a.trip,150,clear,'clear',room.probe(a,150));
  assert.ok(a.trip.speed<0);
});
test('full car perimeter catches narrow walls and honours courtyard openings',()=>{
  const body=vehicleById.get('sedan');
  const rect=(l,t,r,b)=>[[l,t],[l,b],[r,b],[r,t]];
  const yard={ring:rect(-10,-10,10,10),holes:[rect(-3,-4,3,4)]};
  assert.ok(!wallContact(yard,0,0,0,-1,body));
  assert.ok(wallContact(yard,2.1,0,0,-1,body));
  const post={ring:rect(-1.3,1.5,-1,1.6),holes:[]};
  const blocked=()=>false;
  blocked.car=(...args)=>wallContact(post,...args);
  const a=driver(0);
  a.trip.speed=10;driveInput(a.trip,[1,1],0);
  advance(a.trip,100,blocked);
  assert.equal(a.trip.speed,0);
  assert.equal(a.trip.impact.end,1);
  assert.equal(a.trip.impact.side,-1);
});

test('summoning checks walls, parked cars and pending purchases before changing vehicles',()=>{
  const a=driver(0),b=driver(-4.8);
  const blocked=()=>false;
  const room=roadRoom({roads:[],members:[a,b],blocked});
  assert.equal(room.canPlace(a,a.trip),false);
  b.reservedTrip=b.trip;b.trip=null;
  assert.equal(room.canPlace(a,a.trip),false);
  b.reservedTrip=null;
  assert.equal(room.canPlace(a,a.trip),true);
  blocked.car=()=>({normal:1});
  assert.equal(room.canPlace(a,a.trip),false);
});
