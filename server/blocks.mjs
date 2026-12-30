import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {crossing} from '../dist/walk-contact.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {bodyEntry} from '../dist/vehicle-body.js';
import {tileAt,tileKey,tileSize,home} from '../dist/tile-grid.js';
import {pointInRing} from '../dist/geography.js';

// Clip existing wall edges (including courtyards) in the vehicle frame.
// This catches a thin wall through the side even when every corner is clear.
export function wallContact(wall,x,z,dx,dz,body){
  const {ring,holes}=wall;
  for(const outline of [ring,...holes]){
    let prev=outline.at(-1);
    for(const next of outline){
      const u=dx*(prev[1]-z)-dz*(prev[0]-x),v=dx*(prev[0]-x)+dz*(prev[1]-z);
      const du=dx*(next[1]-prev[1])-dz*(next[0]-prev[0]);
      const dv=dx*(next[0]-prev[0])+dz*(next[1]-prev[1]);
      prev=next;
      if(!du&&!dv)continue;
      const entry=bodyEntry(u,v,u+du,v+dv,body);
      if(entry===null)continue;
      const exit=1-bodyEntry(u+du,v+dv,u,v,body);
      const mid=(entry+exit)/2,offset=u+du*mid;
      return {side:Math.abs(offset)<body.width*.2?0:Math.sign(offset),
        end:v+dv*mid<0?1:-1,normal:Math.abs(du)/Math.hypot(du,dv)};
    }
  }
  if(pointInRing(x,z,ring)&&!holes.some(h=>pointInRing(x,z,h)))return {normal:1};
}

// A thin footprint can fall entirely between two sampled positions.
export function crossesWall({ring,holes,h},[a,b,c],[x,y,z]){
  for(const outline of [ring,...holes]){
    let prev=outline.at(-1);
    for(const next of outline){
      const t=crossing(a,c,x,z,prev[0],prev[1],next[0],next[1]);
      if(t!==null&&b+t*(y-b)+1-westGroundHeight(a+t*(x-a),c+t*(z-c))<=h)return true;
      prev=next;
    }
  }
  return false;
}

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
  blocked.crosses=(from,to)=>{
    const x0=Math.min(from[0],to[0]),x1=Math.max(from[0],to[0]);
    const z0=Math.min(from[2],to[2]),z1=Math.max(from[2],to[2]);
    const [left,top]=tileAt(x0,z0),[right,bottom]=tileAt(x1,z1);
    for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++){
      for(const wall of tile(home[0]+i*tileSize,home[1]+j*tileSize).walls){
        if(wall.left>x1||wall.right<x0||wall.top>z1||wall.bottom<z0)continue;
        if(crossesWall(wall,from,to))return true;
      }
    }
    return false;
  };
  blocked.car=(x,z,dx,dz,body)=>{
    const w=Math.abs(dx)*body.front+Math.abs(dz)*body.width;
    const d=Math.abs(dz)*body.front+Math.abs(dx)*body.width;
    const [left,top]=tileAt(x-w,z-d),[right,bottom]=tileAt(x+w,z+d);
    for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++){
      for(const wall of tile(home[0]+i*tileSize,home[1]+j*tileSize).walls){
        if(wall.left>x+w||wall.right<x-w||wall.top>z+d||wall.bottom<z-d)continue;
        const hit=wallContact(wall,x,z,dx,dz,body);
        if(hit)return hit;
      }
    }
  };
  blocked.signals=(x,z)=>tile(x,z).signals;
  return blocked;
}
