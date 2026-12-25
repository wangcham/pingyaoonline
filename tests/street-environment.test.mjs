import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {streetEnvironment} from '../dist/street-environment.js';
import {createDaySky} from '../dist/sky.js';

function setup(t){
  const previous=globalThis.document;
  globalThis.document={createElement:()=>({}),getElementById:()=>null};
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),label={},night=[];
  scene.background=new T.Color();
  scene.fog=new T.Fog(0xcccccc,100,720);
  const renderer={domElement:{height:432},shadowMap:{}};
  const climate=streetEnvironment(scene,renderer,camera,label);
  const rig={tiles:new T.Group(),ambient:new T.HemisphereLight(),sun:new T.DirectionalLight(),
    sky:createDaySky(),setNight:dark=>night.push(dark)};
  return {climate,rig,label,night};
}

test('device time lights the street before a server report and yields to the synchronized street clock',t=>{
  const {climate,rig,label,night}=setup(t);
  const evening=Date.UTC(2026,11,25,14),noon=Date.UTC(2026,11,25,4);
  t.mock.method(Date,'now',()=>evening);
  climate.activate(rig);
  const first=climate.update(performance.now(),720,300);
  assert.ok(first>=evening&&first<evening+60000);
  assert.deepEqual(night,[true]);
  assert.match(label.title,/设备/);
  climate.receive({time:noon,at:1000,mode:'clear',source:'fallback',season:'winter',festival:'',synced:true});
  assert.equal(climate.update(performance.now(),720,1250),noon+250);
  assert.deepEqual(night,[true,false]);
  assert.match(label.title,/北京时间/);
  assert.doesNotMatch(label.title,/设备/);
  assert.equal(climate.update(performance.now(),720,1000+evening-noon),evening);
  assert.deepEqual(night,[true,false,true]);
  assert.match(label.textContent,/22:00/);
});

test('a report received before activation survives quality changes and never uses an absent street timestamp',t=>{
  const {climate,rig,night}=setup(t);
  const noon=Date.UTC(2026,11,25,4);
  t.mock.method(Date,'now',()=>noon+10*3600000);
  climate.receive({time:noon,mode:'clear',source:'fallback',season:'winter',festival:''});
  for(const target of [rig,{...rig,tiles:undefined,root:new T.Group()}]){
    climate.activate(target);
    const time=climate.update(performance.now(),720,500);
    assert.ok(time>=noon&&time<noon+60000);
  }
  assert.deepEqual(night,[false,false]);
});
