import test from 'node:test';
import assert from 'node:assert/strict';
import {cityActivity,activityProfile} from '../dist/city-activity.js';
import {pedestrianDay} from '../dist/pedestrian-life.js';
import {createCityListener,cityVoices,sceneVoices} from '../dist/city-soundscape.js';
import {yingxunClearings} from '../dist/yingxun-park-data.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {createBreakfastCall,createStreetAudio} from '../dist/street-audio.js';
import {createBikeTraffic} from '../dist/bike-traffic.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {streetEnvironment} from '../dist/street-environment.js';
import {createDaySky} from '../dist/sky.js';
import * as T from 'three';

test('same Beijing minute, holiday and seasonal windows, rain, school weekdays and midnight',()=>{
  const at=(date,w)=>cityActivity(Date.parse(date+'+08:00'),w);
  assert.equal(at('2027-02-06T00:02').kind,'spring');
  assert.equal(at('2027-02-20T19:30').kind,'lantern');
  assert.equal(at('2027-02-20T19:30'),at('2027-02-20T19:30:59'));
  assert.equal(at('2027-02-21T00:01').kind,'ordinary');
  assert.equal(at('2026-09-01T07:00').kind,'term');
  assert.equal(at('2026-09-05T07:00').school,1);
  assert.equal(at('2026-12-31T10:30','snow').kind,'snow');
  assert.equal(at('2026-06-22T20:00').kind,'cool');
  assert.equal(at('2026-06-22T20:00','rain').kind,'ordinary');
  assert.equal(at('2026-10-04T09:00').kind,'holiday');
  const moon=activityProfile({minutes:1150,festival:'中秋节'},'clear');
  assert.equal(moon.kind,'moon');assert.ok(moon.park>1&&moon.traffic<1);
});
test('festival mornings do not advertise a school rush on a simulated day off',()=>{
  for(const [date,festival,evening] of [['2026-03-03','元宵节','lantern'],['2033-09-08','中秋节','moon']]){
    const midnight=Date.parse(date+'T00:00:00+08:00');
    const report={festival};
    for(let minute=0;minute<1440;minute++){
      const epoch=midnight+60000*minute;
      const activity=cityActivity(epoch,'clear',report);
      assert.equal(pedestrianDay(epoch,report).levels.school,0);
      assert.notEqual(activity.kind,'term');
      if(minute===480)assert.equal(activity.kind,'holiday');
      if(minute===1140)assert.equal(activity.kind,evening);
    }
    const early=midnight+420*60000;
    for(const label of ['','七夕']){
      assert.equal(cityActivity(early,'clear',{festival:label}).kind,'term');
      assert.ok(pedestrianDay(early,{festival:label}).levels.school>0);
    }
  }
});
test('the street clock, lighting and activity use the same room calendar even after a same-minute correction',t=>{
  const time=Date.parse('2027-02-20T19:30:00+08:00');
  assert.equal(cityActivity(time).kind,'lantern');
  const previous=globalThis.document;
  globalThis.document={createElement:()=>({}),getElementById:()=>null};
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  const scene=new T.Scene(),label={};
  scene.background=new T.Color();scene.fog=new T.Fog(0xcccccc,100,720);
  const climate=streetEnvironment(scene,{domElement:{height:432},shadowMap:{}},new T.PerspectiveCamera(),label);
  const report={time,at:1000,mode:'clear',source:'fallback',season:'winter',festival:''};
  climate.receive(report);
  climate.activate({tiles:new T.Group(),ambient:new T.HemisphereLight(),sun:new T.DirectionalLight(),sky:createDaySky()});
  climate.update(performance.now(),720,1000);
  assert.equal(climate.activity.kind,'ordinary');
  assert.doesNotMatch(label.textContent,/元宵/);
  assert.equal(scene.getObjectByName('节日天灯'),undefined);
  climate.receive({...report,season:'summer'});
  climate.update(performance.now(),720,1001);
  assert.equal(climate.activity.kind,'cool');assert.match(label.textContent,/夏季/);
  climate.update(performance.now(),720,1000+270*60000);
  assert.equal(climate.activity.season,'winter');assert.equal(climate.activity.minutes,0);
  assert.match(label.textContent,/00:00 · 冬季/);
  assert.equal(cityActivity(time).kind,'lantern');
  assert.equal(cityActivity(time,'clear',{festival:'中秋节'}).kind,'moon');
  assert.equal(cityActivity(time).kind,'lantern');
  for(const [month,hour,night] of [[12,18,true],[6,18,false],[6,19,false],[6,20,true]]){
    const epoch=Date.UTC(2026,month-1,21,hour-8);
    climate.receive({...report,time:epoch,season:month===6?'summer':'winter'});
    climate.update(performance.now(),720,1000);
    assert.equal(climate.activity.night,night);
    assert.equal(cityActivity(epoch).night,undefined,'renderer does not mutate the shared activity cache');
  }
});
test('indexed location mix follows existing shops, parks, station and road geometry',()=>{
  const sample=createCityListener(),at=(x,z,m=735)=>sample({x,y:1,z},m);
  assert.equal(at(-1803,121,390).kind,'breakfast');
  assert.equal(at(-1803,121).kind,'restaurant');
  for(const minute of [660,839,1020,1229])assert.equal(at(-1803,121,minute).kind,'restaurant');
  for(const minute of [659,840,1019,1230])assert.notEqual(at(-1803,121,minute).kind,'restaurant');
  assert.equal(at(-1774,124).kind,'market');
  assert.notEqual(at(-1774,124,130).kind,'market');
  assert.ok(at(-1774,124).level>at(-1765,124).level);
  assert.equal(at(-3466,5309).kind,'station');
  assert.equal(at(-1523,96).kind,'road');
  assert.equal(at(0,0).kind,'oldTown');
  assert.ok(yingxunClearings.some(p=>p.ring.some(([x,z])=>at(x,z).kind==='park')));
  assert.ok(citySurfaceRoads.some(([kind,,,line])=>kind==='residential'&&at(...line[0]).kind==='residential'));
});
test('ambient volume clamps, persists and stays independent from activation',()=>{
  const values=new Map();
  globalThis.localStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  globalThis.document=new EventTarget();
  try{
    const slider={},button=new EventTarget();
    const sound=createStreetAudio(button,null,null,{volume:slider});
    sound.setVolume(-1);assert.equal(sound.volume,0);assert.equal(slider.value,'0');
    sound.setVolume(2);assert.equal(sound.volume,1);
    slider.value='24';slider.oninput();
    assert.equal(createStreetAudio(button).volume,.24);
  }finally{delete globalThis.document;delete globalThis.localStorage;}
});

test('a visible breakfast stall does not silence a closer supermarket and speech survives a sound restart',async()=>{
  const calls=[];
  let stopped=0,clock=3600;
  const param={setTargetAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){}};
  const node=()=>({gain:param,frequency:param,pan:param,connect(){},start(){},stop(){}});
  globalThis.document=new EventTarget();
  globalThis.speechSynthesis={getVoices:()=>[{lang:'zh-CN',localService:true}],speak:u=>calls.push(u),cancel:()=>stopped++};
  globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
  globalThis.AudioContext=class{
    currentTime=clock;sampleRate=300;
    createGain=node;createStereoPanner=node;createBiquadFilter=node;createBufferSource=node;createOscillator=node;
    createBuffer(_n,size){return {getChannelData:()=>new Float32Array(size)};}
    async resume(){}async close(){}
  };
  try{
    const button=new EventTarget();button.setAttribute=()=>{};
    const stall={visible:true,position:{x:-1803.3,y:1,z:121}};
    const sound=createStreetAudio(button,null,stall);
    const camera={position:{x:-1774,y:1,z:124},rotation:{y:0}};
    const frame=()=>sound.update(camera,null,465,'clear',true,{season:'spring'});
    await sound.toggle();frame();
    assert.ok(cityVoices.market.includes(calls[0].text));
    await sound.toggle();assert.equal(stopped,1);
    clock=.5;camera.position=stall.position;
    await sound.toggle();frame();
    assert.equal(calls.length,2);assert.match(calls[1].text,/包子/);
    sound.setVolume(0);assert.equal(stopped,2);
    await sound.toggle();
  }finally{
    delete globalThis.document;delete globalThis.AudioContext;
    delete globalThis.speechSynthesis;delete globalThis.SpeechSynthesisUtterance;
  }
});

test('nearby events share one speech channel with festival and location voices',t=>{
  const calls=[];
  let stops=0;
  globalThis.speechSynthesis={getVoices:()=>[{lang:'zh-CN',localService:true}],speak:u=>calls.push(u),cancel:()=>stops++};
  globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
  t.after(()=>{delete globalThis.speechSynthesis;delete globalThis.SpeechSynthesisUtterance;});
  const eye={x:0,y:2,z:0},place={kind:'oldTown',level:.7},activity={kind:'spring'};
  const speaker={...eye,x:3,id:3,kind:'tour'};
  const voice=createBreakfastCall();
  const step=(time,actor)=>voice.update(time,eye,0,1170,place,activity,1,actor);
  step(0,speaker);step(1,speaker);
  assert.equal(calls.length,1);assert.equal(calls[0].text,sceneVoices.tour[1]);
  step(2,null);assert.equal(stops,1);assert.equal(calls.length,1);
  step(55,{...speaker,x:30});assert.ok(cityVoices.oldTown.includes(calls[1].text));
  calls[1].onend();step(110);assert.equal(calls[2].text,cityVoices.spring[1]);
  calls[2].onend();step(165);calls[3].onend();step(220);
  assert.equal(calls[4].text,cityVoices.spring[0]);
  voice.stop();
});

function mockMixer(t){
  let oscillators=0,listener,ctx;
  const params=()=>({value:0,setValueAtTime(){},setTargetAtTime(v){assert.ok(Number.isFinite(v));this.value=v;},exponentialRampToValueAtTime(v){assert.ok(v>0);}});
  const tones=[];
  const node=()=>({gain:params(),pan:params(),frequency:params(),start(){},stop(){},connect(){}});
  globalThis.document=new EventTarget();
  globalThis.addEventListener=(event,fn)=>{if(event==='street-horn')listener=fn;};
  globalThis.AudioContext=class{
    constructor(){ctx=this;this.currentTime=1;this.sampleRate=300;}
    createGain=node;createStereoPanner=node;createBiquadFilter=node;createBufferSource=node;
    createBuffer(_n,size){return {getChannelData:()=>new Float32Array(size)};}
    createOscillator(){oscillators++;const tone=node();tones.push(tone);return tone;}
    async resume(){}async close(){}
  };
  t.after(()=>{delete globalThis.document;delete globalThis.addEventListener;delete globalThis.AudioContext;});
  return {tones,clock:()=>ctx,count:()=>oscillators,horn:e=>listener(e)};
}

test('bird and insect sounds follow the seasonal sunset used by the scene',async t=>{
  const {count,clock}=mockMixer(t);
  const button=new EventTarget();button.setAttribute=()=>{};
  const sound=createStreetAudio(button,null,null);
  await sound.toggle();t.after(()=>sound.toggle());
  const camera=new T.PerspectiveCamera();
  camera.position.set(100000,1,100000);
  clock().currentTime=10;
  sound.update(camera,null,1080,'clear',true,{season:'winter',night:true});
  assert.equal(count(),2,'no bird over the two continuous motor channels after winter sunset');
  clock().currentTime=40;
  sound.update(camera,null,1140,'clear',true,{season:'summer',night:false});
  assert.equal(count(),4,'two bird notes in summer daylight at 19:00');
  camera.position.set(-136.52,1,694.9);clock().currentTime=70;
  sound.update(camera,null,1200,'clear',true,{season:'summer',night:true});
  assert.equal(count(),7,'three cricket notes after dark, no bird');
});

test('offline street traffic drives the passing channel and stops when the original group hides',async t=>{
  const {tones,clock}=mockMixer(t);
  globalThis.document.createElement=()=>({getContext:()=>({fillText(){},fillRect(){}})});
  let seed=119;
  t.mock.method(Math,'random',()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  camera.position.set(-1875,3.8,134.5);
  const update=createBikeTraffic({scene,roads:citySurfaceRoads,ground:westGroundHeight,
    pavement:{covers:()=>false},blocked:()=>false,cars:{driving:false,contains:()=>false},
    player:{visible:false},view:{contains:()=>true}});
  const localTraffic=scene.getObjectByName('平遥街头骑行'),slots=localTraffic.userData.vehicles;
  const button=new EventTarget();button.setAttribute=()=>{};
  const sound=createStreetAudio(button,null,null,{localTraffic});
  await sound.toggle();
  try{
    let passes=0;
    for(let i=0;i<120;i++){
      update(.016,camera.position,840,true,16);
      assert.equal(localTraffic.userData.vehicles,slots);
      clock().currentTime+=.016;
      sound.update(camera,null,840,'clear',true);
      if(tones[1].frequency.value>55)passes++;
    }
    assert.ok(passes>0);
    update(.016,camera.position,840,false,16);
    assert.ok(!localTraffic.visible&&slots.some(v=>v.active));
    clock().currentTime+=.2;sound.update(camera,null,840,'clear',true);
    assert.equal(tones[1].frequency.value,55);
  }finally{await sound.toggle();}
});

test('live mixer bounds horns, ignores distant cars, plays one hit and suppresses old room events',async t=>{
  const {tones,clock,count,horn:listener}=mockMixer(t);
  const button=new EventTarget();button.setAttribute=()=>{};
  const vehicles=[],localTraffic={visible:true,userData:{vehicles:[]}};
  const sound=createStreetAudio(button,{visible:true,children:[],userData:{vehicles}},null,{localTraffic});
  const eye={x:-1774,z:124,y:1},camera={position:eye,rotation:{y:0}};
  const peer={driving:'sedan',target:{...eye,x:-1770},road:{impact:{at:100,loss:4}}};
  const room={business:{},peers:new Map([[2,peer]]),time:()=>ctx.currentTime*1000};
  const frame=()=>sound.update(camera,null,144,'clear',true,{season:'winter'},room);
  await sound.toggle();t.after(()=>sound.toggle());
  const ctx=clock();frame();assert.equal(count(),2);
  listener({detail:{...eye,x:0}});assert.equal(count(),2);
  listener({detail:eye});listener({detail:eye});assert.equal(count(),4);
  peer.road.impact={at:1040,loss:10};ctx.currentTime=1.1;frame();assert.equal(count(),6);
  ctx.currentTime=1.5;frame();assert.equal(count(),6);
  sound.setVolume(0);ctx.currentTime=2;frame();listener({detail:eye});assert.equal(count(),6);
  sound.setVolume(1);
  vehicles.push({...eye,x:-1784,speed:7,motor:true});
  ctx.currentTime=2.2;frame();
  assert.equal(tones[1].frequency.value,97,'moving vehicle remains audible behind a parked one');
  peer.road.health=0;peer.soundSpeed=16;ctx.currentTime=2.4;frame();
  assert.equal(tones[1].frequency.value,97,'wreck does not emit a motor');
  const flight={position:{x:-136.52,y:90,z:694.9},rotation:{y:0}};
  ctx.currentTime=16;
  sound.update(flight,null,1280,'clear',true,{season:'summer'},room);
  assert.equal(count(),6,'silent insect calls above a park allocate no oscillators');
  flight.position.y=1;ctx.currentTime=30;
  sound.update(flight,null,1280,'clear',true,{season:'summer'},room);
  assert.equal(count(),9,'insects return after landing');
  vehicles.length=0;
  const slot={active:true,motor:true,pose:{position:{...eye,x:eye.x+3}},speed:8};
  localTraffic.userData.vehicles.push(slot);
  const offline=t=>{ctx.currentTime=t;sound.update(camera,null,144,'clear',true);};
  offline(31);assert.equal(tones[1].frequency.value,103);
  slot.speed=4;offline(31.1);assert.equal(count(),10,'sharp braking');
  slot.speed=8;offline(33);slot.active=false;offline(33.1);
  assert.equal(tones[1].frequency.value,55,'inactive pool slot is silent');
  slot.active=true;slot.speed=4;offline(33.2);
  assert.equal(count(),10,'reused slot should not brake');
  slot.motor=false;offline(34);assert.equal(count(),12,'nearby rider bell');
  localTraffic.visible=false;slot.motor=true;offline(35);
  assert.equal(tones[1].frequency.value,55,'hidden traffic pool is silent');
  room.business.trip={vehicle:'suv',speed:6,health:100};
  ctx.currentTime=36;frame();assert.equal(tones[0].frequency.value,79);
  room.business.trip.vehicle='ebike';
  ctx.currentTime=37;frame();assert.equal(tones[0].frequency.value,284);
});
