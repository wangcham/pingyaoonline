import {spawnPoint} from './profiles.js';
import {pedestrianRoutes} from './pedestrians.js';
import {stationApproach,stationWalks} from './station-crowd.js';
import {projectOnSegment} from './geography.js';

const cellSize=24,zoneSize=12;
const [homeX,homeZ]=spawnPoint(1);
const snap=(value,origin,size)=>origin+Math.round((value-origin)/size)*size;
export const sight=38;
export const streetZone=(x,z)=>[snap(x,homeX,zoneSize),snap(z,homeZ,zoneSize)];
export const covers=(plan,x,z)=>plan&&Math.abs(x-plan.x)<=15&&Math.abs(z-plan.z)<=15;

// A plan covers the whole cell plus a 3 m hysteresis band, the viewing
// radius of every overlapping zone, and 6 m of motion in transit.
const reach=sight+Math.SQRT2*(15+zoneSize)+6;
export function createStreetPlans(roads){
  const grid=pedestrianRoutes(roads),cache=new Map();
  const sparse=stationWalks(roads);
  return function planAt(x,z){
    x=snap(x,homeX,cellSize);z=snap(z,homeZ,cellSize);
    const key=x+','+z;
    if(cache.has(key))return cache.get(key);
    // The pavement index has a 42 m margin and 64 m bins. Include adjacent
    // bins so a walker never disappears when crossing a bin boundary.
    const routes=new Set();
    for(const u of [-48,0,48])for(const v of [-48,0,48]){
      for(const route of grid.at(x+u,z+v))routes.add(route);
    }
    const paths=new Map();
    if(z>2300)for(const path of sparse){
      if(Math.hypot(path[1]-x,path[2]-z)<reach+10)paths.set(path[0],path);
    }
    for(const {line,dx,dz,offset,sides} of routes){
      if(projectOnSegment([x,z],line).distance>reach+offset+1)continue;
      const sections=Math.max(1,Math.round(line.length/32)),size=line.length/sections;
      const count=Math.max(1,Math.round(size/16));
      for(const side of sides)for(let k=0;k<sections;k++){
        const a=line.start[0]+dx*(k*size+1)-dz*side*offset;
        const b=line.start[1]+dz*(k*size+1)+dx*side*offset;
        const span=size-2;
        if(stationApproach(a+dx*span/2,b+dz*span/2))continue;
        const along=Math.max(0,Math.min(span,(x-a)*dx+(z-b)*dz));
        if(Math.hypot(a+dx*along-x,b+dz*along-z)>reach+1)continue;
        const id=[...line.start,...line.end,offset,side,k].join('/');
        // Overlapping roads at intersections share a budget. Base it on
        // the path midpoint so adjacent clients make the same decision.
        const mx=a+dx*span/2,mz=b+dz*span/2;
        const busy=mx> -2000&&mx< -1650&&Math.abs(mz-134+(mx+1862)*.11)<10;
        const density=grid.at(mx,mz).filter(r=>projectOnSegment([mx,mz],r.line).distance<29).length;
        if(density>=7&&hash(id)%3!==0)continue;
        const population=busy?Math.ceil(size/9):density>=4?1:count;
        paths.set(id,[id,a,b,dx,dz,span,Math.min(.34,offset*.26),population]);
      }
    }
    const plan={x,z,paths:[...paths.values()]};
    if(cache.size>=256)cache.delete(cache.keys().next().value);
    cache.set(key,plan);return plan;
  };
}

const gestures=['look','stretch','wave','watch'];
// Beijing minutes and relative turnout. Interpolate to avoid changing a whole
// street at once. Night and the midday break have separate troughs.
const turnout=[[0,.19],[120,.12],[300,.18],[420,.9],[480,1.25],[690,1.15],
  [720,.65],[750,.5],[810,.5],[840,.65],[870,1.15],[1050,1.25],[1140,.95],
  [1260,.55],[1380,.28],[1440,.19]];
export function streetDensity(epoch){
  if(!Number.isFinite(epoch))return 1;
  const minute=((epoch/60000+480)%1440+1440)%1440;
  const i=turnout.findIndex(([m])=>m>minute);
  const [lo,a]=turnout[i-1],[hi,b]=turnout[i];
  return a+(b-a)*(minute-lo)/(hi-lo);
}
function hash(text){
  let h=2166136261;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  return h>>>0;
}

// Expand only on a change of district. Identity, styling, walking speed and
// gestures are derived from the street section, never from the player.
export function compilePlan(plan,shared=true){
  const people=[];
  for(const [key,a,b,dx,dz,span,offset,count] of plan.paths){
    const seed=hash(key),speed=1.03+(seed%42)*.01;
    const travel=span/speed,rest=2.8,period=2*(travel+rest);
    for(let k=0;k<count+Math.ceil(count/4);k++){
      const id=key+'/'+k,h=hash(id);
      const extra=k>=count;
      const rank=hash(id+'/turnout')/4294967296;
      const threshold=extra?1+rank*Math.ceil(count/4)/count:rank;
      const slot=extra?(k-count)*4+.5:k;
      people.push({id,a,b,dx,dz,offset,threshold,style:h%30,scale:.92+((h>>>8)%15)*.01,
        span,travel,rest,speed,period,phase:period*((seed%997)/997+slot/count),gesture:gestures[(h>>>16)%gestures.length]});
    }
  }
  return (x,z,time,epoch)=>{
    const density=streetDensity(epoch);
    // Everyone in a zone loads the union of the 38 m circles in it.
    // Neighbouring zones still agree on every NPC within both players' sight.
    const [cx,cz]=shared?streetZone(x,z):[x,z],pad=shared?zoneSize/2:0;
    const nearby=[];
    for(const r of people){
      if(r.threshold>=density)continue;
      const {a,b,dx,dz,span,travel,rest,period,speed,phase}=r;
      const t=(time+phase)%period,leg=t%(travel+rest),out=t<travel+rest;
      const progress=Math.max(0,(leg-travel)/rest);
      const d=Math.min(leg,travel)*speed,along=out?d:span-d;
      const f=Math.max(0,Math.min(1,(progress-.72)/.28)),turn=f*f*(3-2*f);
      const across=(out?1:-1)*(1-2*turn)*r.offset;
      const px=a+dx*along-dz*across,pz=b+dz*along+dx*across;
      const range=(x-px)**2+(z-pz)**2;
      const ux=Math.max(0,Math.abs(px-cx)-pad),uz=Math.max(0,Math.abs(pz-cz)-pad);
      if(ux*ux+uz*uz>sight*sight)continue;
      nearby.push({id:r.id,style:r.style,scale:r.scale,x:px,z:pz,range,
        yaw:Math.atan2(dx,dz)+(out?0:Math.PI)+Math.PI*turn,
        distance:(out?0:span)+d,speed:progress?0:speed,gesture:progress?r.gesture:null,progress});
    }
    return nearby;
  };
}
export function streetSchedule(roads){
  const planAt=createStreetPlans(roads);
  let plan,sample;
  return (x,z,time,epoch)=>{
    if(!covers(plan,x,z)){plan=planAt(x,z);sample=compilePlan(plan,false);}
    return sample(x,z,time,epoch);
  };
}
