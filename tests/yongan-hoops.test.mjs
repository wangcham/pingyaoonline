import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {basketballShot,newHoopsRound,freeThrowStop,yonganCourt} from '../dist/yongan-hoops.js';
import {createTownTrails} from '../dist/town-trails.js';

test('罚球从上方过圈才计分，支持空心、打板、碰筐和落地反弹',()=>{
 const clean=basketballShot(0,0);
 clean.advance(.6);
 assert.ok(clean.p.y>4&&clean.p.z>1);
 assert.equal(clean.made,false);
 clean.advance(.49);
 assert.ok(clean.made&&clean.p.y<yonganCourt.height);
 assert.ok(!clean.boardHit&&!clean.rimHit);
 let last=clean.p.y;
 while(!clean.landed&&!clean.done){last=clean.p.y;clean.advance(1/240);}
 assert.ok(clean.landed&&last>clean.p.y);
 const y=clean.p.y;clean.advance(.04);
 assert.ok(clean.p.y>y);
 const bank=basketballShot(0,1);bank.advance(2.25);
 assert.ok(bank.boardHit&&bank.made);
 const miss=basketballShot(0,-1);miss.advance(2.25);
 assert.ok(miss.rimHit&&!miss.made);
 const wide=basketballShot(-1,-1);wide.advance(2.25);
 assert.ok(!wide.rimHit&&!wide.boardHit&&!wide.made);
});

test('亮区四角和中心均可进球，改变帧率不改变结果、弹道或碰撞',()=>{
 for(const x of [-.145,-.08,0,.08,.145])for(const y of [-.145,-.08,0,.08,.145]){
  const shot=basketballShot(x,y);shot.advance(2.25);assert.ok(shot.made);
 }
 for(const [x,y] of [[0,0],[.19,.28],[-.7,.9],[0,-1],[1,-1]]){
  const a=basketballShot(x,y),b=basketballShot(x,y);
  for(let i=0;i<15;i++)a.advance(.15);
  for(let i=0;i<135;i++)b.advance(1/60);
  assert.equal(a.done,true);assert.equal(b.done,true);
  for(const key of ['made','rimHit','boardHit','landed','p'])assert.deepEqual(a[key],b[key]);
 }
});

test('五次出手只计五球，连中和失手分开，空中重复输入无效',()=>{
 const game=newHoopsRound();
 for(let i=0;i<5;i++){
  game.advance(i===2?0:.5/(.6+i*.052));game.press();assert.equal(game.phase,'power');
  game.advance(.5/(.655+i*.052));game.press();assert.equal(game.phase,'flight');
  const shot=game.shot;game.press();assert.equal(shot,game.shot);
  game.advance(2.25);
 }
 assert.deepEqual(game.tally,{attempts:[true,true,false,true,true],score:4,best:2,streak:2});
 assert.equal(game.phase,'done');assert.match(game.status.message,/4 \/ 5/);
 game.advance(3);game.press();assert.equal(game.tally.attempts.length,5);
});

test('投篮挑战保护经营任务，支持按钮和快捷键，离开、上车、取消均释放球和投影',()=>{
 const original=globalThis.document;
 function element(){
  return {style:{},classList:{add(){},remove(){},toggle(){}},replaceChildren(){},appendChild(){},addEventListener(type,fn){this[type]=fn;}};
 }
 globalThis.document={createElement:element};
 try{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),dom={},cars={},business={job:{},cash:37};
  const get=id=>dom[id]??=element(),start=()=>get('trail-hoops').click();
  let sounds=0;
  const trails=createTownTrails(get,camera,cars,stop=>{
   assert.equal(stop,freeThrowStop);
   camera.position.fromArray(stop.eye);camera.lookAt(new T.Vector3(...stop.target));
  },()=>990,business,scene,()=>sounds++);
  start();assert.equal(scene.children.length,0);
  business.job=null;start();assert.equal(scene.children.length,1);
  for(let i=0;i<5;i++){
   trails.step(.5/(.6+i*.052));
   get('trail-try').click();
   trails.step(.5/(.655+i*.052));
   assert.equal(trails.act(),true);
   assert.equal(get('trail-try').disabled,true);
   trails.step(1.1);assert.equal(get('trail-try').textContent,'进球 +1');
   assert.equal(get('shot-marks').textContent,'●'.repeat(i+1)+'○'.repeat(4-i));
   trails.step(1.15);assert.equal(sounds,i+1);
  }
  assert.match(get('trail-message').textContent,/五投全中/);
  assert.equal(get('shot-marks').textContent,'●●●●●');
  trails.act();assert.equal(get('shot-marks').textContent,'○○○○○');
  camera.position.x+=3;trails.step(.05);
  assert.equal(scene.children.length,0);
  start();cars.driving=true;trails.step(.01);assert.equal(scene.children.length,0);
  cars.driving=false;start();trails.act();trails.act();get('trail-close').click();
  assert.equal(get('trail-try').disabled,false);assert.equal(scene.children.length,0);
  assert.equal(get('shot-meter').hidden,true);assert.equal(get('trail-hud').hidden,true);
  assert.equal(business.cash,37);assert.equal(trails.act(),false);
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
