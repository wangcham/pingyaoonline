import {atDealerWall} from '../dist/fleet.js';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {tileAt,tileKey} from '../dist/tile-grid.js';
import {pointInRing} from '../dist/geography.js';

// Reuse the street tiles' building footprints. Keep only collision data in memory.
export function buildingCheck(){
  const cache=new Map();
  return (x,z,height=0)=>{
    if(atDealerWall(x,z,height))return true;
    const key=tileKey(...tileAt(x,z));
    if(!cache.has(key)){
      let walls=[];
      try{
        const path=new URL('../.mobile-cache/'+key+'.gz',import.meta.url);
        walls=JSON.parse(gunzipSync(readFileSync(path))).walls??[];
      }catch(error){if(error.code!=='ENOENT')throw error;}
      if(cache.size>=256)cache.delete(cache.keys().next().value);
      cache.set(key,walls.filter(([ring,h])=>ring?.length>=3&&h>=.5).map(([ring,h,holes=[]])=>{
        const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
        return {ring,h,holes,left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...zs),bottom:Math.max(...zs)};
      }));
    }
    return cache.get(key).some(({ring,h,holes,left,right,top,bottom})=>
      height<=h&&x>=left&&x<=right&&z>=top&&z<=bottom&&pointInRing(x,z,ring)&&!holes.some(h=>pointInRing(x,z,h)));
  };
}
