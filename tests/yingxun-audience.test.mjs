import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';
import {createYingxunAudience,pingyaoMinutes} from '../dist/yingxun-audience.js';
import {createYingxunShow,showAtYingxun} from '../dist/yingxun-show.js';

test('北京时间常规场次按秒同步，投影不绘制文字，晚到与离开再返回不会从头投影',()=>{
 const noText=()=>assert.fail('迎薰门投影不应绘制文字');
 const prev=globalThis.document,ctx=new Proxy({fillText:noText,strokeText:noText},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),wall=new T.Group();scene.add(wall);
  const update=createYingxunShow(wall),beams=scene.getObjectByName('迎薰门 · 扇形光束');
  const eye=new T.Vector3(-43,3,722),away=new T.Vector3(-950,1,310);
  const stamp=s=>Date.parse('2026-12-15T'+s+'Z');
  for(const [utc,playing] of [['11:59:59.999',false],['12:00:00.000',true],['12:17:59.999',true],['12:18:00.000',false]]){
   const ms=stamp(utc),minutes=pingyaoMinutes(ms);
   assert.equal(showAtYingxun(minutes),playing);
   update(ms,minutes,eye,ms);
   assert.equal(beams.visible,playing);
  }
  const ms=stamp('12:01:12.345');
  assert.equal(update(350,1201,eye,ms),3);
  update(460,1201,away,ms+110);assert.equal(beams.visible,false);
  assert.equal(update(600,1201,eye,ms+250),3);
  assert.equal(update(7900,1201,eye,stamp('12:01:20.001')),0);
  // Manual preview advances while the selected game minute stays fixed.
  assert.equal(update(8000,1204,eye),0);
  update(9100,1204,away);
  assert.equal(update(19200,1204,eye),1);
  assert.equal(update(29200,1204,eye),2);
 }finally{if(prev)globalThis.document=prev;else delete globalThis.document;}
});

test('广场观众双手握住横拍手机，结束后放下，散场后清空',async()=>{
 const bytes=readFileSync(new URL('../dist/avatar/figure.glb',import.meta.url));
 const asset=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const scene=new T.Scene(),tick=createYingxunAudience(scene,asset);
 const eye=new T.Vector3(-43,2.7,722),audience=scene.getObjectByName('迎薰门广场 · 观演游客');
 const visible=()=>audience.visible?audience.children.filter(m=>m.visible):[];
 const phones=()=>visible().filter(m=>m.getObjectByName('游客横拍手机')?.visible);
 const settle=m=>{for(let i=0;i<18;i++)tick(.033,eye,m);};
 settle(1179);assert.equal(visible().length,0);
 settle(1190);assert.equal(visible().length,40);assert.equal(phones().length,0);
 settle(1200);assert.equal(visible().length,80);assert.equal(phones().length,20);
 const screens=new Set();
 for(let i=0;i<91;i++){
  tick(1/15,eye,1209,i%4);
  for(const person of phones()){
   const phone=person.getObjectByName('游客横拍手机');
   screens.add(phone.children[1].material.map);
   for(const side of [-1,1]){
    const palm=person.getObjectByName('Elbow'+(side<0?'L':'R')).localToWorld(new T.Vector3(0,-.231,0));
    const grip=phone.localToWorld(new T.Vector3(side*.084,-.011,-.007));
    assert.ok(palm.distanceTo(grip)<.001);
   }
  }
 }
 assert.equal(screens.size,4);
 const cameraPerson=phones()[0];
 settle(1218);assert.equal(visible().length,80);assert.equal(phones().length,0);
 assert.ok(cameraPerson.getObjectByName('ElbowR').localToWorld(new T.Vector3(0,-.231,0)).y<1.06);
 settle(1223);assert.equal(visible().length,40);
 settle(1228);assert.equal(visible().length,0);
 tick(.033,new T.Vector3(-1050,3,220),1200);assert.equal(visible().length,0);
});
