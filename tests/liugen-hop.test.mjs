import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {hopSquares} from '../dist/liugen-north.js';
import {hopThrow,hopRoute,hopStop,newHopGame} from '../dist/liugen-hop.js';
import {createTownTrails} from '../dist/town-trails.js';

test('九格地面和投包共用坐标。撞地后短跳并停稳，边缘落点留出包宽',()=>{
 assert.equal(hopSquares.length,9);
 for(const [i,{u,v}] of hopSquares.entries()){
  for(const e of [-.52,-.37,0,.37,.49]){
   const shot=hopThrow(i+1,e),last=shot.at(10);
   assert.ok(Math.abs(last.x+hopSquares[0].u-u-e)<1e-8);
   assert.ok(Math.abs(last.z+hopSquares[0].v-v)<1e-8);
   assert.ok(Math.abs(last.y-.439)<1e-7);
   assert.equal(shot.hit,Math.abs(e)<=.37);
   assert.ok(shot.stop>shot.fall&&shot.at(shot.fall+.04).y>last.y);
   const y=t=>shot.at(t).y;
   assert.ok(Math.abs((y(.21)-2*y(.2)+y(.19))*1e4+9.81)<1e-6);
   assert.ok(Math.abs(y(shot.fall)-last.y)<1e-7);
   for(let t=0;t<1.4;t+=.013)assert.ok(y(t)>=.439-1e-7);
  }
  const rows=hopRoute(i+1);
  assert.equal(rows.flat().length,8);
  assert.ok(rows.every(row=>row.length&&row.length<=2&&row.every(q=>q.row===row[0].row&&q.n!==i+1)));
  assert.ok(rows.every((r,j)=>!j||r[0].row>rows[j-1][0].row));
 }
});

test('低帧率和高帧率均能过三关，跳过沙包格，左右两套落点计分一致',()=>{
 for(const dt of [.15,1/30,1/120])for(const mirror of [false,true]){
  const game=newHopGame(mirror);
  for(let i=0;i<3;i++){
   assert.equal(game.target,(mirror?[2,4,8]:[2,5,7])[i]);
   let frames=0;
   while(game.phase!=='result'&&frames++<12500){
    game.advance(dt);
    if(game.good&&['aim','ready'].includes(game.phase)){
     const phase=game.phase;
     game.press();game.press();
     assert.equal(game.phase,phase==='aim'?'flight':'jump');
    }
   }
   assert.equal(game.score,i+1);
   assert.equal(game.steps,i?7:6);
   assert.equal(game.marks,'◆'.repeat(i+1)+'○'.repeat(2-i));
   game.press();
  }
  assert.equal(game.beats,23);
  assert.equal(game.phase,'result');
  assert.match(game.status[0],/3 \/ 3/);
 }
});

test('偏包和跳错节拍各只记一次，慢帧不能跳过下一次输入',()=>{
 const game=newHopGame();
 game.press();game.advance(4);assert.match(game.status[0],/偏左/);
 game.press();game.advance(1.415);game.press();game.advance(7);assert.match(game.status[0],/偏右/);
 game.press();game.advance(.655);game.press();game.advance(90);
 assert.equal(game.phase,'ready');assert.equal(game.steps,0);
 game.press();game.advance(3);assert.match(game.status[0],/早/);
 assert.equal(game.score,0);assert.equal(game.marks,'×××');assert.equal(game.beats,1);
});

test('键盘和触屏可交替操作，离场和切换玩法释放沙包、脚印与计时条',()=>{
 const previous=globalThis.document;
 function element(){
  return {style:{},classList:{add(){},remove(){},toggle(){}},replaceChildren(){},appendChild(){},addEventListener(type,fn){this[type]=fn;}};
 }
 globalThis.document={createElement:element};
 try{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),dom={},cars={},business={job:{},cash:27};
  const get=id=>dom[id]??=element(),start=()=>get('trail-hop').click();
  let chimes=0;
  const trails=createTownTrails(get,camera,cars,stop=>{
   camera.position.fromArray(stop.eye);camera.lookAt(new T.Vector3(...stop.target));
  },()=>990,business,scene,()=>chimes++);
  start();assert.equal(scene.children.length,0);
  business.job=null;start();assert.equal(scene.children.length,1);
  assert.deepEqual(camera.position.toArray(),hopStop.eye);
  const button=get('trail-try');
  trails.step(.76);button.click();assert.ok(button.disabled);
  trails.step(2);assert.equal(chimes,1);assert.ok(!button.disabled);
  trails.step(.605);trails.act();assert.ok(button.disabled);
  trails.step(.45);assert.equal(chimes,2);
  const root=scene.children[0],resources=new Set();
  root.traverse(m=>{if(m.isMesh){resources.add(m.material);resources.add(m.geometry);}});
  for(const item of resources)item.addEventListener('dispose',()=>resources.delete(item));
  get('trail-rally').click();assert.equal(resources.size,0);
  assert.equal(root.parent,null);assert.equal(scene.children.length,1);
  start();camera.position.z+=4;trails.step(.016);assert.equal(scene.children.length,0);
  start();cars.driving=true;trails.step(.04);assert.ok(get('trail-hud').hidden);
  cars.driving=false;start();business.job={};trails.step(.04);assert.equal(scene.children.length,0);
  business.job=null;start();button.click();get('trail-close').click();trails.end();
  assert.ok(!button.disabled&&get('shot-meter').hidden);
  assert.equal(business.cash,27);assert.equal(trails.act(),false);
 }finally{if(previous)globalThis.document=previous;else delete globalThis.document;}
});
