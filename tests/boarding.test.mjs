import test from 'node:test';
import assert from 'node:assert/strict';
import {boardingTarget} from '../server/boarding.mjs';
import {roadRoom} from '../server/road-traffic.mjs';
import {cruise,tripState} from '../server/taxi.mjs';
import {snapshot} from '../server/progress.mjs';
import {westGroundHeight} from '../dist/west-terrain.js';

const clear=()=>false;
const player=id=>({id,vehicle:'ebike',pose:[-1875,2.2,134,0],world:true,reply({roadTraffic}){this.frame=roadTraffic;}});
function makeRoom(members,roads=[]){
  return roadRoom({members:new Map(members.map(p=>[p.id,p])),roads,blocked:clear,pedestrians:{near:()=>[]},
    world:{at:()=>Date.parse('2026-12-28T07:30:00+08:00')}});
}

test('F uses the nearest accessible car body and never bypasses driver approval',()=>{
  const driver=player(1),p=player(2),people=[driver,p];
  driver.trip=cruise({vehicle:'sedan'},driver.pose,0);
  p.pose[0]+=1.8;
  const room=makeRoom(people);
  assert.deepEqual(room.board(p,'seat:1',100),{ask:1});
  assert.equal(p.trip,undefined);
  assert.equal(boardingTarget(p,people,[],()=>true),undefined);
  const v={motor:true,type:1,id:2,x:p.pose[0]+1.4,z:p.pose[2],yaw:0,speed:0,width:.94,front:2.22,rear:2.22};
  assert.equal(boardingTarget(p,people,[v],clear).key,'street:2');
  for(const change of [{speed:5},{motor:false},{type:4}])
    assert.equal(boardingTarget(p,people,[{...v,...change}],clear).key,'seat:1');
  driver.trip.speed=5;
  assert.equal(room.board(p,'seat:1',101),undefined);
  driver.trip.speed=0;
  p.pose[0]+=3;
  assert.equal(room.board(p,'seat:1',102),undefined);
});

test('parking leaves a shared solid car, reboarding preserves its damage and position',()=>{
  const p=player(1),other=player(2),room=makeRoom([p,other]);
  other.pose[0]+=5;
  p.trip=cruise({vehicle:'sedan'},p.pose,0);p.trip.health=74;p.paint=3;
  const original=p.pose;
  room.park(p);p.trip=null;
  room.tick(100);
  assert.ok(p.frame.board.startsWith('park:'));
  assert.deepEqual(p.frame.parked,other.frame.parked);
  assert.equal(p.frame.parked[0][5],3);
  assert.equal(room.blocksWalk(p,original),true);
  assert.equal(room.board(other,p.frame.board,120),undefined);
  const {trip}=room.board(p,p.frame.board,130);
  assert.equal(trip.health,74);
  assert.equal(trip.vehicle,'sedan');
  assert.deepEqual(tripState(trip).pose,original);
  assert.equal(room.board(p,p.frame.board,140),undefined);
  assert.equal(p.parked,null);
});

test('two walkers cannot claim the same street car and the temporary ride is never saved as owned',t=>{
  t.mock.method(Math,'random',()=>.56);
  const a=player(1),b=player(2);
  a.pose=b.pose=[-2500,2.2,322,0];
  const room=makeRoom([a,b],[['primary',12,'测试路',[[-2700,300],[-2300,300]]]]);
  room.tick(100);
  const v=room.near(-2535,302).find(v=>v.motor&&v.dx>.99);
  assert.ok(v);
  const x=v.x+1.7*Math.cos(v.yaw),z=v.z-1.7*Math.sin(v.yaw);
  a.pose=b.pose=[x,westGroundHeight(x,z),z,0];
  const key='street:'+v.id;
  assert.equal(room.board(a,'street:-1',109),undefined);
  const {trip}=room.board(a,key,110);
  assert.equal(room.board(b,key,110),undefined);
  assert.ok(!room.near(x,z).includes(v));
  assert.equal(trip.vehicle,'compact');
  assert.equal(trip.x,v.x);assert.equal(trip.z,v.z);
  a.trip=trip;a.pose=tripState(trip).pose;
  assert.equal(snapshot(a,110).ride,undefined);
  assert.equal(a.vehicle,'ebike');
});
