import test from 'node:test';
import assert from 'node:assert/strict';
import {createStreetAudio,streetSoundPosition} from '../dist/street-audio.js';
test('sound direction follows camera, including elevation and distance cutoff',()=>{
 const eye={x:0,y:0,z:0},east={x:8,y:0,z:0};
 assert.equal(streetSoundPosition(eye,0,east).pan,1);
 assert.equal(streetSoundPosition(eye,Math.PI,east).pan,-1);
 assert.equal(streetSoundPosition(eye,0,{...east,y:60}).level,0);
 assert.ok(streetSoundPosition(eye,0,east).level>streetSoundPosition(eye,0,{...east,x:25}).level);
});
test('no autoplay, rain bed, close scooter bell, page suspension, mute and restart',async()=>{
 const parameter=()=>({value:0,setTargetAtTime(v){this.value=v;},setValueAtTime(){},exponentialRampToValueAtTime(){}});
 const node=()=>({connect(){},start(){},stop(){},gain:parameter(),frequency:parameter(),pan:parameter()});
 const contexts=[];
 globalThis.document=new EventTarget();
 globalThis.AudioContext=class {
  constructor(){this.currentTime=10;this.sampleRate=100;this.gains=[];this.osc=[];contexts.push(this);}
  createGain(){const n=node();this.gains.push(n);return n;}
  createStereoPanner(){return node();}
  createBuffer(){return {getChannelData:()=>new Float32Array(300)};}
  createBufferSource(){return node();}
  createBiquadFilter(){return node();}
  createOscillator(){const n=node();this.osc.push(n);return n;}
  async resume(){this.status='playing';}async close(){this.status='closed';}async suspend(){this.status='paused';}
 };
 const button=new EventTarget();button.setAttribute=()=>{};
 const traffic={visible:true,children:[{visible:true,position:{x:3,y:0,z:0},userData:{roadSpeed:4,scooter:true}}]};
 const sound=createStreetAudio(button,traffic);
 const frame=mode=>sound.update({position:{x:0,y:0,z:0},rotation:{y:0}},{driving:false},120,mode,true);
 frame('rain');assert.equal(contexts.length,0);
 await sound.toggle();frame('rain');
 const ctx=contexts[0];assert.equal(ctx.osc.length,4);assert.ok(ctx.gains[2].gain.value>0);
 ctx.currentTime++;frame('clear');assert.equal(ctx.gains[2].gain.value,0);assert.equal(ctx.osc.length,4);
 document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));assert.equal(ctx.status,'paused');
 document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));assert.equal(ctx.status,'playing');
 await sound.toggle();assert.equal(ctx.status,'closed');frame('rain');assert.equal(contexts.length,1);
 await sound.toggle();assert.equal(contexts.length,2);await sound.toggle();
});
import {createBreakfastCall} from '../dist/street-audio.js';
test('vendor calls only near breakfast, offline, with cooldown and cancellation',()=>{
 const calls=[],voices=[{lang:'zh-CN',localService:false}];
 let stops=0;
 globalThis.speechSynthesis={getVoices:()=>voices,speak:v=>calls.push(v),cancel:()=>stops++};
 globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
 const eye={x:0,y:1,z:0},market={visible:true,position:{...eye,x:4}};
 const vendor=createBreakfastCall(market);
 vendor.update(1,eye,0,400);assert.equal(calls.length,0);
 voices.push({lang:'zh-CN',localService:true});
 vendor.update(10,eye,0,720);vendor.update(11,{...eye,x:50},0,400);
 assert.equal(calls.length,0);
 vendor.update(12,eye,0,400);assert.equal(calls[0].voice,voices[1]);
 calls[0].onend();vendor.update(20,eye,0,400);assert.equal(calls.length,1);
 vendor.update(70,{...eye,x:15},0,400);assert.ok(calls[1].volume<calls[0].volume);
 assert.notEqual(calls[0].text,calls[1].text);
 vendor.update(71,eye,0,570);vendor.stop();assert.equal(stops,1);
 delete globalThis.speechSynthesis;delete globalThis.SpeechSynthesisUtterance;
});
