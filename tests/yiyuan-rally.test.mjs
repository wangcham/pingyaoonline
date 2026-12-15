import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {newRally,rallyArc,rallyStop} from '../dist/yiyuan-rally.js';
import {createTownTrails} from '../dist/town-trails.js';
import {yiyuanStationeryWorld as world} from '../dist/yiyuan-stationery-row.js';
import {yiyuanTables} from '../dist/yiyuan-park.js';

test('艺苑球台双向轨迹越网，近台落一次再进入击球区，早晚边缘的回球都落在界内',()=>{
 const check=(arc,sign)=>{
  const bounce=arc.at(arc.bounce);
  assert.ok(Math.abs(bounce.y-.971)<1e-8&&Math.abs(bounce.x)<.76);
  assert.ok(sign*bounce.z>.3&&sign*bounce.z<1.37);
  const start=arc.at(0);
  const net=arc.at(arc.bounce*start.z/(start.z-bounce.z));
  assert.ok(Math.abs(net.z)<1e-8&&net.y>1.13);
  for(let i=0;i<120;i++)assert.ok(arc.at(arc.duration*i/120).y>.9709);
  assert.ok(Math.abs(arc.at(arc.duration).z-sign*1.56)<1e-8);
 };
 for(let i=0;i<8;i++){
  const incoming=rallyArc(new T.Vector3(.41,1.33,-1.56),-.38,1,i);
  check(incoming,1);
  for(const e of [-1,0,1]){
   const strike=incoming.at(incoming.duration+e*.358*(incoming.duration-incoming.bounce)/(1.56-incoming.at(incoming.bounce).z));
   check(rallyArc(strike,.557*e+.057,-1,i),-1);
  }
 }
});

test('八个回合按落台计分，重复输入不叠分，慢帧和快帧结果相同',()=>{
 const whole=newRally(),split=newRally();
 for(const game of [whole,split])game.press();
 for(let i=0;i<8;i++){
  let n=0;
  while(split.phase!=='incoming'||split.cursor<.5){
   split.advance(.001);n++;assert.ok(n<3500);
  }
  whole.advance(n*.001);
  for(const game of [whole,split]){
   assert.ok(game.canHit);
   game.press();game.press();
   assert.equal(game.phase,'return');
   assert.equal(game.tally.played,i);
  }
  assert.ok(whole.position.distanceTo(split.position)<1e-8);
 }
 for(const game of [whole,split]){
  game.advance(4);game.press();game.advance(3);
  assert.equal(game.phase,'done');
  assert.equal(game.marks,'◆◆◆◆◆◆◆◆');
  assert.deepEqual(game.tally,{hits:8,perfect:8,best:8,run:8,played:8});
 }
});

test('每帧 150 毫秒至每秒 120 帧的击球提示都留出可用的一帧',()=>{
 for(const dt of [.15,.12,.10,.05,1/24,1/30,1/60,1/120]){
  for(let k=0;k<60;k++){
   const game=newRally();
   game.press();game.advance(dt*k/60);
   for(let i=0;i<3000&&game.phase!=='done';i++){
    if(game.canHit){
     assert.ok(game.cursor>=.34&&game.cursor<=.66);
     game.press();
    }
    game.advance(dt);
   }
   assert.equal(game.tally.best,8,[dt,k].join());
  }
 }
});

test('提前挥拍、超时和正常击球分开处理，漏接要主动开下一球',()=>{
 const game=newRally();
 game.press();game.advance(.18);game.press();
 assert.match(game.status[1],/早/);
 game.advance(8);assert.equal(game.phase,'ready');
 game.press();game.advance(3);assert.match(game.status[1],/过去/);
 game.press();
 while(game.cursor<.365)game.advance(.004);
 game.press();game.advance(.97);
 assert.equal(game.marks,'××●○○○○○');
 game.advance(4);
 assert.equal(game.tally.best,1);assert.equal(game.tally.run,0);
 assert.equal(game.phase,'ready');
});

test('西台开局隐藏静态球拍，触屏与快捷键共用状态，切换挑战和离场恢复球台',()=>{
 const previous=globalThis.document;
 function element(){
  return {style:{},classList:{add(){},remove(){},toggle(){}},replaceChildren(){},appendChild(){},addEventListener(type,fn){this[type]=fn;}};
 }
 globalThis.document={createElement:element};
 try{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),dom={},cars={},business={job:{},cash:32};
  const idle=new T.Group();idle.name='艺苑东街 · 西台球拍';scene.add(idle);
  const get=id=>dom[id]??=element(),start=()=>get('trail-rally').click();
  let sounds=0;
  const trails=createTownTrails(get,camera,cars,stop=>{
   camera.position.fromArray(stop.eye);camera.lookAt(new T.Vector3(...stop.target));
  },()=>990,business,scene,()=>sounds++);
  start();assert.equal(scene.children.length,1);assert.ok(idle.visible);
  business.job=null;start();assert.equal(scene.children.length,2);assert.ok(!idle.visible);
  assert.deepEqual(camera.position.toArray(),rallyStop.eye);
  const [x,z]=world(...yiyuanTables[0]),root=scene.children[1];
  assert.ok(root.position.distanceTo(new T.Vector3(x,0,z))<1e-7);
  assert.equal(get('trail-try').textContent,'开球 K');
  get('trail-try').click();trails.step(1.353);
  assert.match(get('trail-message').textContent,/现在/);
  trails.act();assert.ok(get('trail-try').disabled);
  trails.step(.93);assert.equal(sounds,1);assert.ok(get('shot-marks').textContent.startsWith('◆'));
  get('trail-hoops').click();assert.ok(idle.visible);assert.equal(scene.children.length,2);
  start();camera.position.z+=4;trails.step(.016);assert.ok(idle.visible&&get('trail-hud').hidden);
  start();cars.driving=true;trails.step(.04);assert.ok(idle.visible);
  cars.driving=false;start();business.job={};trails.step(.04);assert.ok(idle.visible);
  business.job=null;start();trails.act();get('trail-close').click();trails.end();
  assert.equal(scene.children.length,1);assert.ok(idle.visible);
  assert.ok(get('shot-meter').hidden&&!get('trail-try').disabled);
  assert.equal(business.cash,32);assert.equal(trails.act(),false);
 }finally{if(previous)globalThis.document=previous;else delete globalThis.document;}
});
