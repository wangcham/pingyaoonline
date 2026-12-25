// Node-only CPU benchmark. Run from the repo root after building mobile tiles.
// Replay the city centre's far payloads on a shifted grid to isolate tile
// scheduling from native landmarks. Positions inside the meshes stay intact.
// No renderer, GPU, network, file decompression or texture painting is timed.
import * as T from 'three';
import {streamCity} from '../dist/mobile-tiles.js';
import {tileKey,flightRange} from '../dist/tile-grid.js';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const packets=new Map();
for(let i=-16;i<=-4;i++)for(let j=-16;j<=-4;j++){
 let key='far_'+i+'_'+j,path='.mobile-cache/far_'+(i+16)+'_'+(j+10)+'.gz';
 if(!existsSync(path))continue;
 const blocks=JSON.parse(gunzipSync(readFileSync(path))),m={};
 for(const [name,b] of Object.entries(blocks)){
  let [x,z]=name.split('_').map(Number);
  m[tileKey(x-48,z-30)]=b;
 }
 packets.set(key,m);
}
const empty={parts:[],ground:[],walls:[]};
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},drawImage(){},createLinearGradient:()=>({addColorStop(){}})})})};
globalThis.fetch=async url=>({ok:true,json:async()=>{let key=url.split('/')[2].split('?')[0];return packets.get(key)??(key.startsWith('far_')?{}:empty)}});
const result=[];
for(let run=0;run<7;run++){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(),city=streamCity(scene,m=>{if(m)throw new Error(m)});
 city.setNight(true);cam.position.set(-5235,1.8,-3231.3);
 async function frame(n){city.update(cam.position,n*16,flightRange,cam);await new Promise(r=>setImmediate(r));}
 let t=performance.now();
 for(let n=0;n<140;n++)await frame(n);
 let init=performance.now()-t;
 let count=scene.children.filter(o=>o.name.startsWith('远景')).length;
 t=performance.now();
 for(let n=140;n<1140;n++)await frame(n);
 let idle=performance.now()-t;
 t=performance.now();
 for(let n=1140;n<1740;n++){cam.position.x+=n%2===0?5:-5;await frame(n);}
 let moving=performance.now()-t;
 result.push([count,...[init,idle,moving].map(Math.round)]);
}
const median=k=>result.map(r=>r[k]).sort((a,b)=>a-b)[3];
console.table(result.map(([blocks,initialMs,idleMs,movingMs])=>({blocks,initialMs,idleMs,movingMs})));
console.log({blocks:median(0),initial140:median(1),idle1000:median(2),moving600:median(3)});
if(!median(0))throw new Error('No far tiles loaded. Build the mobile cache first.');
