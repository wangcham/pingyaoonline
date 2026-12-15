import test from 'node:test';
import assert from 'node:assert/strict';
import {createTownBusiness,townJobs} from '../dist/local-business.js';
test('new accounts can buy both shops immediately and old saves keep their balances',()=>{
 const store=new Map();
 const b=createTownBusiness({getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)});
 assert.equal(b.state.cash,999_999_999);
 assert.equal(townJobs[3][4],9_999_999);
 for(const i of [3,4]){
  const [name,x,z]=townJobs[i];
  b.select(i);
  assert.equal(b.act({x,z},null,0),'已购买'+name);
  assert.match(b.act({x,z},null,0),/营业中/);
 }
 assert.equal(b.state.cash,989_999_640);
 assert.equal(b.state.ledger.length,2);
 assert.deepEqual(createTownBusiness({getItem:k=>store.get(k)}).state,b.state);
 const old=createTownBusiness({getItem:()=>JSON.stringify({cash:120,owned:[],trips:0,orders:0,fault:null})});
 old.select(3);
 assert.match(old.act({x:townJobs[3][1],z:townJobs[3][2]},null,0),/还差 ¥9,999,879/);
 assert.equal(old.state.cash,120);assert.deepEqual(old.state.owned,[]);
});
test('passengers, property income, interrupted supply, restocking and reload',()=>{
 let data=null;
 const store={getItem:()=>data,setItem:(k,v)=>data=v};
 const b=createTownBusiness(store);
 const at=(i,vehicle='cart',speed=0)=>b.act({x:townJobs[i][1],z:townJobs[i][2]},vehicle,speed);
 at(0,'sedan');at(0,'cart',2);assert.equal(b.job,null);
 at(0);at(0);assert.equal(b.state.cash,999_999_999);
 at(1);assert.equal(b.state.cash,1_000_000_079);
 b.select(3);at(3,null);at(3,null);assert.equal(b.state.cash,990_000_080);
 for(let i=0;i<3;i++){b.select(0);at(0);at(1);}
 assert.equal(b.state.cash,990_000_392);assert.equal(b.state.fault,3);
 assert.equal(b.target,5);at(5,'ebike');assert.equal(b.job,null);
 at(5,'sedan');assert.equal(b.job,'supply');b.cancel();
 assert.equal(b.state.fault,3);assert.equal(b.target,5);at(5,'sedan');at(3,'sedan');
 assert.equal(b.state.cash,990_000_427);assert.equal(b.state.fault,null);
 assert.deepEqual(createTownBusiness(store).state,b.state);
});

import {citySurfaceRoads} from '../dist/city-extension.js';
import {pointInRing} from '../dist/geography.js';
import {mapData} from '../dist/map-data.js';
test('all stops and the full passenger corridor lie inside the wall',()=>{
 const road=citySurfaceRoads.find(r=>r[2]==='西大街')[3];
 for(const [,x,z] of townJobs.slice(0,3))assert.ok(road.some(([a,b])=>a===x&&b===z)&&pointInRing(x,z,mapData.wall));
 for(let i=1;i<road.length;i++){
  const [a,b]=road[i-1],[c,d]=road[i];
  if(a<townJobs[0][1]||c>townJobs[2][1])continue;
  for(let k=0;k<=200;k++)assert.ok(pointInRing(a+(c-a)*k/200,b+(d-b)*k/200,mapData.wall));
 }
});
test('depot stays safe without a fault and a saved shortage restores pickup navigation',()=>{
 let data=null;
 const storage={getItem:()=>data,setItem:(key,value)=>data=value};
 const depot={x:townJobs[5][1],z:townJobs[5][2]};
 const b=createTownBusiness(storage);b.select(5);
 assert.match(b.act(depot,'cart',0),/无需取货/);
 assert.equal(b.job,null);assert.equal(b.target,5);
 for(const shop of [3,4]){
   data=JSON.stringify({cash:100,owned:[shop],fault:shop,orders:3,trips:4});
   const session=createTownBusiness(storage);assert.equal(session.target,5);
   assert.match(session.act(depot,'cart',0),shop===3?/糯米与红枣/:/教辅与文具/);
   assert.equal(session.target,shop);assert.equal(session.job,'supply');
   const resumed=createTownBusiness(storage);
   assert.equal(resumed.job,null);assert.equal(resumed.target,5);
   assert.equal(resumed.state.cash,100);
 }
});

import {tourGuidance} from '../dist/local-business.js';
test('cart directions follow bends, reverse on return and give the stop cue inside pickup range',()=>{
 const road=citySurfaceRoads.find(r=>r[2]==='西大街')[3].filter(([x])=>x>=townJobs[0][1]&&x<=townJobs[2][1]);
 const west={x:road[0][0],z:road[0][1]},east={x:road.at(-1)[0],z:road.at(-1)[1]};
 const out=tourGuidance(road,west,-1.36,2),back=tourGuidance(road,east,1.77,0);
 assert.equal(out.remaining,back.remaining);
 assert.deepEqual(out.path,road);assert.deepEqual(back.path,road.slice().reverse());
 assert.match(out.cue,/直行/);assert.match(back.cue,/直行/);
 assert.match(tourGuidance(road,east,-1.36,0).cue,/调头/);
 assert.match(tourGuidance(road,west,0,0).cue,/送达/);
 assert.match(tourGuidance(road,{x:-800,z:100},0,2).cue,/返回/);
});

import {supplyCorridor} from '../dist/local-business.js';
test('lower west street navigation covers both shops, reverse pickup and off-route fallback',()=>{
 const road=supplyCorridor(mapData.lowerWestRoad);
 const depot={x:-2027,z:151};
 for(const i of [3,4]){
  const [,x,z]=townJobs[i];
  const out=tourGuidance(road,depot,-1.46,i,'卸货复业');
  assert.deepEqual(out.path.at(-1),[x,z]);
  assert.match(out.cue,/沿下西关街直行/);
  assert.equal(out.remaining,tourGuidance(road,{x,z},1.68,5,'开车装货').remaining);
  assert.match(tourGuidance(road,{x,z},0,i,'卸货复业').cue,/卸货复业/);
 }
 assert.equal(tourGuidance(road,{x:-824,z:-5},0,5),null);
 assert.match(tourGuidance(road,depot,0,5,'开车装货').cue,/开车装货/);
});

test('mirror recovers damaged progress and survives a failed main write',()=>{
 const key='pingyao.business.v1',files=new Map();
 const store={getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)};
 const at=(b,i)=>b.act({x:townJobs[i][1],z:townJobs[i][2]},'cart',0);
 const b=createTownBusiness(store);
 at(b,0);at(b,1);b.select(3);at(b,3);
 for(let i=0;i<3;i++){b.select(0);at(b,0);at(b,1);}
 assert.equal(files.get(key),files.get(key+'.backup'));
 for(const broken of ['{','null',JSON.stringify({...b.state,owned:[3,3]}),null]){
  files.set(key,broken);
  const r=createTownBusiness(store);
  assert.ok(r.recovered&&r.saved);
  assert.deepEqual(r.state,b.state);assert.equal(r.target,5);
 }
 const blocked=createTownBusiness({...store,setItem:()=>{}});
 at(blocked,5);at(blocked,3);
 assert.equal(blocked.saved,false);
 const restored=createTownBusiness(store);
 assert.equal(restored.state.fault,3);
 at(restored,5);at(restored,3);
 assert.ok(restored.saved&&!restored.recovered);
 assert.equal(createTownBusiness(store).state.fault,null);
});
test('disabled browser storage keeps play available and marks progress unsaved',()=>{
 const deny=()=>{throw new Error('storage denied')};
 const b=createTownBusiness({getItem:deny,setItem:deny});
 assert.equal(b.saved,false);
 for(const [,x,z] of townJobs.slice(0,2))b.act({x,z},'cart',0);
 assert.equal(b.state.cash,1_000_000_079);assert.equal(b.saved,false);
});

test('pickup guidance returns to corridor and distinguishes approaching, braking and stopped',()=>{
 const corridor=[[-1075.4,42.9],[-1075.4,42.9],[-823.7,-5.3]];
 const guide=(x,z,speed)=>tourGuidance(corridor,{x,z},-1.38,1,'小巴接客',speed);
 assert.equal(guide(-1040,115,0),null);
 const offset=guide(-1000,45,3);
 assert.equal(offset.path.length,3);assert.match(offset.cue,/返回西大街/);
 const near=guide(-850,0,6);
 assert.ok(near.approaching&&!near.arrived);assert.match(near.cue,/减速/);
 assert.match(guide(-826,-5,2).cue,/请停车/);
 assert.match(guide(-826,-5,0).cue,/按 E 小巴接客/);
});

test('ledger migrates old saves, excludes cancellations and records each operating shop separately',()=>{
 let data=JSON.stringify({cash:10_000_600,owned:[],trips:0,orders:0,fault:null});
 const store={getItem:()=>data,setItem:(k,v)=>data=v};
 const b=createTownBusiness(store),at=i=>{
   b.select(i);return b.act({x:townJobs[i][1],z:townJobs[i][2]},'cart',0);
 };
 assert.deepEqual(b.state.ledger,[]);
 at(3);at(4);at(0);b.cancel();
 assert.deepEqual(b.state.ledger.map(r=>r.amount),[-360,-9_999_999]);
 for(let i=0;i<3;i++){at(0);at(1);}
 assert.equal(b.state.ledger.length,8);
 assert.deepEqual(b.state.ledger.slice(0,3).map(r=>r.amount),[36,24,80]);
 at(0);at(1);
 assert.deepEqual(b.state.ledger.slice(0,2).map(r=>r.amount),[36,80]);
 at(5);at(3);
 const {ledger,cash}=createTownBusiness(store).state;
 assert.equal(ledger[0].amount,35);assert.equal(ledger[0].balance,cash);
 assert.match(ledger[0].label,/景林.*补货/);
 for(let i=1;i<ledger.length;i++)assert.equal(ledger[i-1].balance-ledger[i-1].amount,ledger[i].balance);
});

import {checkBusinessTrip} from '../dist/local-business.js';
test('outside wall or unusable cart releases passengers, cargo and job lock without settlement',()=>{
 const car={position:{x:-823.7,z:-5.3},destroyed:false,setGuests(v){this.guests=v;},setCargo(v){this.cargo=v;}};
 const inside=p=>pointInRing(p.x,p.z,mapData.wall);
 const b=createTownBusiness({getItem:()=>null});
 b.select(1);b.act(car.position,'cart',0);car.guests=true;
 assert.equal(checkBusinessTrip(b,car,inside),'');
 assert.ok(car.guests);
 car.position={x:-1888,z:136};
 assert.match(checkBusinessTrip(b,car,inside),/驶出城墙/);
 assert.equal(b.target,1);assert.equal(b.job,null);assert.equal(car.guests,false);
 b.act({x:-823.7,z:-5.3},'cart',0);car.destroyed=true;
 assert.match(checkBusinessTrip(b,car,inside),/原站/);
 assert.equal(b.state.cash,999_999_999);assert.equal(b.state.trips,0);assert.equal(b.target,1);
 const shop=createTownBusiness({getItem:()=>JSON.stringify({cash:30,trips:4,orders:3,fault:3,owned:[3]})});
 shop.act({x:-2027,z:151},'cart',0);car.cargo=3;car.destroyed=false;
 assert.equal(checkBusinessTrip(shop,car,inside),'');
 car.destroyed=true;
 assert.match(checkBusinessTrip(shop,car,inside),/重新取货/);
 assert.equal(shop.target,5);assert.equal(shop.job,null);assert.equal(shop.state.fault,3);
 assert.equal(car.cargo,null);assert.equal(shop.state.cash,30);
});
