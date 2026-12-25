// Run on Node 22.15+ after building the mobile cache. Time only the work
// between JSON decoding and attaching the scene, with a stub canvas. Hash
// the output separately so a missing triangle or changed colour is visible.
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {regionKey,regionAt} from '../dist/tile-grid.js';

const hooks=registerHooks({load(url,ctx,next){
  const result=next(url,ctx);
  if(!url.endsWith('/dist/mobile-tiles.js'))return result;
  return {...result,source:readFileSync(new URL(url),'utf8')+'\nexport {buildTile,tileLighting};'};
}});
const {buildTile,tileLighting}=await import('../dist/mobile-tiles.js');
hooks.deregister();
const noop=()=>{},gradient={addColorStop:noop};
const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
  measureText:()=>({width:100}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})},
  {get:(o,k)=>o[k]??noop});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const read=key=>JSON.parse(gunzipSync(readFileSync(new URL('../.mobile-cache/'+key+'.gz',import.meta.url))));
const keys=['0_0','11_5','16_1','-2_4','-3_4','6_22','6_21','7_27','7_26','7_28','6_20','15_-2','35_-1','31_0','26_-13'];
const near=keys.map(read),far=[];
const regions=new Set(keys.map(key=>regionKey(...key.split('_').map(Number).map(regionAt))));
for(const key of regions)far.push(...Object.values(read(key)));
const lighting=tileLighting();
lighting.dark.value=1;
lighting.fixed=true;
function run(payloads,distant,hash){
  let ms=0,count=0,faces=0;
  for(const payload of payloads){
    const start=performance.now();
    const tile=buildTile(payload,lighting,distant);
    ms+=performance.now()-start;
    if(hash){
      count+=payload.parts.length/14;
      faces+=payload.ground.length/10;
      tile.group.traverse(mesh=>{
        if(!mesh.isMesh)return;
        const g=mesh.geometry;
        hash.update(JSON.stringify([mesh.name,mesh.count,mesh.boundingSphere,mesh.userData,g.groups]));
        for(const attr of [mesh.instanceMatrix,mesh.instanceColor,g.index,...Object.values(g.attributes)])
          if(attr)hash.update(attr.array);
      });
    }
    tile.dispose();
  }
  if(hash)console.log({distant,tiles:payloads.length,count,faces,digest:hash.digest('hex')});
  return ms;
}
for(const [data,distant] of [[near,false],[far,true]]){
  run(data,distant,createHash('sha256'));
  run(data,distant);
  const samples=Array.from({length:11},()=>run(data,distant)).sort((a,b)=>a-b);
  console.log({distant,medianMs:+samples[5].toFixed(2),p90Ms:+samples[9].toFixed(2)});
}
