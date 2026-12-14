import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {bakeryCounter,bakeryMenu,basketStart,bakeryPick,newBakeryBasket} from '../dist/bakery-basket.js';
import {xinhuaResidence} from '../dist/xinhua-residence.js';
import {addYonganNorth} from '../dist/yongan-north.js';
import {createTownTrails} from '../dist/town-trails.js';

const transform=new T.Matrix4().makeRotationY(xinhuaResidence.angle)
 .setPosition(xinhuaResidence.origin[0],0,xinhuaResidence.origin[1]);
const world=(...xyz)=>new T.Vector3(...xyz).applyMatrix4(transform);
const start=new T.Vector3(...basketStart.eye);
const aim=(p,target)=>bakeryPick(p,target.clone().sub(p).normalize());
const tray=(i,side=1,y=1.25)=>world(bakeryCounter.x+side*(bakeryCounter.span-.56),y,bakeryCounter.first+bakeryCounter.gap*i);
const pay=world(bakeryCounter.x,1.05,bakeryCounter.till);

test('两侧柜台共用菜单和价签位置，从门外、房顶、柜后与收银台后不能隔墙选货',()=>{
 assert.equal(aim(start,new T.Vector3(...basketStart.target)),0);
 for(const k of [-1,1])for(const h of bakeryCounter.levels)for(let i=0;i<6;i++){
  assert.equal(aim(start,tray(i,k,h)),i);
 }
 assert.equal(aim(start,pay),'till');
 for(const pos of [world(133.47,1.62,24.8),world(133.47,6,29.3),world(137.48,1.68,29.3),world(133.47,1.68,33.1)]){
  assert.equal(aim(pos,tray(0)),null);assert.equal(aim(pos,pay),null);
 }
 assert.equal(aim(start,world(133.47,1.73,25.8)),null);
});

test('每一轮都有多种解法，超额或不足时允许放回，单品不重复，结账后收据锁定',()=>{
 for(const budget of [15,17,16,18]){
  let solutions=0;
  for(let a=0;a<4;a++)for(let b=a+1;b<5;b++)for(let c=b+1;c<6;c++){
   const basket=newBakeryBasket(budget);
   basket.select(null);basket.select(a);basket.select('till');
   assert.equal(basket.status(null).done,false);
   basket.select(a);basket.select(a);basket.select(b);basket.select(c);
   const before=basket.status(null);
   basket.select([0,1,2,3,4,5].find(i=>![a,b,c].includes(i)));
   assert.deepEqual(basket.status(null),before);
   basket.select('till');
   const receipt=basket.status(null);
   const right=[a,b,c].reduce((n,i)=>n+bakeryMenu[i].price,0)===budget;
   assert.equal(receipt.done,right);
   if(right){solutions++;basket.select(b);assert.deepEqual(basket.status(null),receipt);}
  }
  assert.ok(solutions>1);
 }
 const basket=newBakeryBasket(15);
 for(const i of [0,1,4,'till'])basket.select(i);
 assert.match(basket.status(null).message,/还差 2 元/);
 for(const i of [1,3,'till'])basket.select(i);
 assert.ok(basket.status(null).done);
});

test('价签合并为一次绘制，近处开灯，远处关灯，挑战不影响经营或拍照',()=>{
 const original=globalThis.document;
 const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 const element=()=>({classList:{add(){},remove(){},toggle(){}},getContext:()=>ctx,addEventListener(k,fn){this[k]=fn;},replaceChildren(){},appendChild(){}});
 globalThis.document={createElement:element};
 try{
  const scene=new T.Scene(),shop=addYonganNorth(scene,[]),camera=new T.PerspectiveCamera();
  const cards=scene.getObjectByName('今度烘焙 · 游戏价签'),light=scene.getObjectByName('今度烘焙 · 柜台暖光');
  assert.equal(cards.geometry.index.count,24*6);
  shop.update(camera);assert.equal(light.visible,false);
  camera.position.copy(start);shop.update(camera);assert.equal(light.visible,true);
  shop.setNight(false);const day=light.intensity;shop.setNight(true);assert.ok(light.intensity>day);
  const dom={},get=id=>dom[id]??=element();
  const business={job:{id:1},cash:12},visits=[];
  const trails=createTownTrails(get,camera,{},stop=>{
   visits.push(stop);camera.position.fromArray(stop.eye);camera.lookAt(new T.Vector3(...stop.target));
  },()=>830,business);
  get('trail-basket').click();assert.equal(visits.length,0);
  business.job=null;get('trail-basket').click();assert.equal(visits[0],basketStart);
  for(const target of [tray(0),tray(3,-1),tray(4),pay]){
   camera.lookAt(target);trails.update();assert.equal(trails.act(),true);
  }
  assert.match(get('trail-message').textContent,/装袋完成/);
  assert.equal(business.cash,12);assert.equal(get('basket-aim').hidden,true);
  trails.act();assert.equal(get('trail-hud').hidden,true);
  get('trail-basket').click();camera.position.set(0,0,0);trails.update();
  assert.equal(trails.act(),false);
  shop.dispose();assert.equal(scene.children.length,0);
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
