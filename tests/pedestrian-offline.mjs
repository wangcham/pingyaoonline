// Exercise the single-player city controller using real avatar animations.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';
import {createPedestrians} from '../dist/pedestrians.js';
import {activityProfile} from '../dist/city-activity.js';

const bytes=readFileSync(new URL('../dist/avatar/figure.glb',import.meta.url));
const asset=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
globalThis.document={createElement:()=>({getContext:()=>({scale(){}})})};
globalThis.window=new EventTarget();
let seed=8471;
Date.now=()=>Date.parse('2026-12-28T07:35:00+08:00');
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function street(view){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100);
  camera.position.set(4006.1,1.6,5000);
  camera.updateMatrixWorld();
  const ground=()=>0;
  const pavement=Object.assign(()=>0,{prepare(){},covers:()=>true,blocked:()=>false});
  const player={visible:false,position:new T.Vector3(),waving:false};
  const cars={driving:false,position:new T.Vector3(),speed:0,heading:0,contains:()=>false};
  const roads=[['secondary',9,'下西关街',[[4000,5100],[4000,4900]]]];
  const clock={minutes:455,weather:'clear'};
  const crowd=createPedestrians({scene,camera,world:{},view,asset,ground,pavement,blocked:()=>false,
    roads,player,cars,phrases:()=>[],wave:()=>player.waving,minutes:()=>clock.minutes,weather:()=>clock.weather,spacing:6});
  function frames(n=1){for(let i=0;i<n;i++)crowd.update(.05,true,clock.activity);}
  frames();
  const actors=scene.getObjectByName('街道路人').children.filter(o=>!o.isSprite);
  const [target,witness]=actors.filter(o=>o.visible&&Math.abs(o.position.x-4006.1)<1)
    .sort((a,b)=>b.position.z-a.position.z);
  assert.ok(target&&witness);
  for(const actor of actors){
    const {residentRole,activity,role}=actor.userData;
    assert.equal(!!actor.getObjectByName('学生书包')?.visible,residentRole==='学生');
    assert.equal(role==='散步老人',residentRole==='老人');
    assert.equal(!!actor.getObjectByName('居民购物袋')?.visible,['买菜','购物','买早点'].includes(activity));
  }
  return {target,witness,cars,player,frames,crowd,camera,clock,actors};
}
{
  const {target,player,frames}=street();
  player.visible=true;
  player.position.copy(target.position);player.position.x+=1.5;
  frames();
  assert.equal(target.userData.reaction,'look');
  player.waving=true;
  frames();
  assert.equal(target.userData.reaction,'wave','a greeting can interrupt a glance');
  frames(50);
  for(let i=0;i<140;i++){
    player.position.copy(target.position);player.position.x+=1.5;
    frames();
    assert.equal(target.userData.reaction,null,'a held signal must not loop');
  }
}
{
  const {target,witness,cars,frames}=street();
  cars.driving=true;cars.speed=4;cars.position.copy(target.position);
  frames();
  assert.equal(target.userData.reaction,'impact');
  assert.equal(witness.userData.reaction,'watch');
  frames(80);
  assert.equal(target.rotation.z,0);
  assert.equal(target.userData.reaction,null);
  frames(40);
  assert.equal(target.userData.reaction,null,'post-impact immunity');
}
{
  const {target,cars,camera,frames}=street();
  cars.driving=true;cars.speed=8;cars.position.copy(target.position);cars.position.x+=9;
  camera.rotateY(Math.PI);
  frames();
  cars.speed=0;
  frames(5);
  assert.equal(target.userData.reaction,'look','off-camera walker sees a short brake pulse');
}
{
  const {target,cars,crowd,frames}=street();
  cars.driving=true;cars.position.copy(target.position);cars.position.x+=4;
  let horns=0;
  window.addEventListener('street-horn',()=>horns++);
  crowd.honk();crowd.honk();frames();
  assert.equal(horns,1);
  assert.equal(target.userData.reaction,'startle');
}
{
  const {actors,clock,frames}=street({contains:()=>true});
  const visible=()=>actors.filter(w=>w.visible);
  let count=visible().length;
  assert.ok(count>=8);
  clock.minutes=120;
  for(let i=0;i<520;i++){
    frames();
    const next=visible().length;
    assert.ok(count-next<=1,'time jump must stagger departures');
    count=next;
  }
  assert.ok(count<=3);
  for(const w of visible())assert.ok(!['接送','上下学','购物','买早点','上班'].includes(w.userData.activity));
  clock.minutes=455;
  frames(320);
  assert.ok(visible().length>3);
  clock.weather='storm';
  frames(520);
  assert.ok(visible().length<=4);
}
{
  const {actors,clock,frames}=street({contains:()=>true});
  const schoolRun=()=>actors.filter(o=>o.visible&&['上下学','接送','上班'].includes(o.userData.activity));
  assert.ok(schoolRun().length>0);
  clock.activity=activityProfile({minutes:455,festival:'春节',season:'winter'},'clear');
  frames(600);
  assert.equal(schoolRun().length,0,'manual Spring Festival preview must replace weekday commuting');
}
console.log('Offline outfits, greeting, impact, braking, horn, time jumps, storm and holiday checks passed.');
