import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {tileAt,tileKey} from '../dist/tile-grid.js';
import {pointInRing} from '../dist/geography.js';

// Reuse the street tiles' building footprints. Keep only collision data in memory.
export function buildingCheck(){
  const cache=new Map();
  function tile(x,z){
    const key=tileKey(...tileAt(x,z));
    if(!cache.has(key)){
      let walls=[],parts=[];
      try{
        const path=new URL('../.mobile-cache/'+key+'.gz',import.meta.url);
        ({walls=[],parts=[]}=JSON.parse(gunzipSync(readFileSync(path))));
      }catch(error){if(error.code!=='ENOENT')throw error;}
      if(cache.size>=256)cache.delete(cache.keys().next().value);
      // Red lens of each existing three-lens stack. Column Z points upstream.
      const signals=[];
      for(let i=0;i<parts.length;i+=14)if(parts[i]===5||parts[i]===8){
        const length=Math.hypot(parts[i+8],parts[i+10]);
        if(length)signals.push({axis:parts[i]===5?0:1,x:parts[i+11]/1000,z:parts[i+13]/1000,
          dx:parts[i+8]/length,dz:parts[i+10]/length});
      }
      cache.set(key,{signals,walls:walls.filter(([ring,h])=>ring?.length>=3&&h>=.5).map(([ring,h,holes=[]])=>{
        const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
        return {ring,h,holes,left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...zs),bottom:Math.max(...zs)};
      })});
    }
    return cache.get(key);
  }
  function blocked(x,z,height=0){
    return tile(x,z).walls.some(({ring,h,holes,left,right,top,bottom})=>
      height<=h&&x>=left&&x<=right&&z>=top&&z<=bottom&&pointInRing(x,z,ring)&&!holes.some(h=>pointInRing(x,z,h)));
  }
  blocked.signals=(x,z)=>tile(x,z).signals;
  return blocked;
}
