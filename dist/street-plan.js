import {spawnPoint} from './profiles.js';
import {pedestrianRoutes} from './pedestrians.js';
import {stationApproach,stationWalks} from './station-crowd.js';
import {projectOnSegment} from './geography.js';
import {pedestrianDay,pedestrianDistrict,pedestrianProfile,pedestrianStyle,pedestrianTurnout} from './pedestrian-life.js';
import {clearWalks,crossingEdges,plazaWalks} from './pedestrian-paths.js';
import {createCityListener} from './city-soundscape.js';

const cellSize=24,zoneSize=12;
const [homeX,homeZ]=spawnPoint(1);
const snap=(value,origin,size)=>origin+Math.round((value-origin)/size)*size;
export const sight=38;
export const streetZone=(x,z)=>[snap(x,homeX,zoneSize),snap(z,homeZ,zoneSize)];
export const covers=(plan,x,z)=>plan&&Math.abs(x-plan.x)<=15&&Math.abs(z-plan.z)<=15;

// A plan covers the whole cell plus a 3 m hysteresis band, the viewing
// radius of every overlapping zone, and 6 m of motion in transit.
const reach=sight+Math.SQRT2*(15+zoneSize)+6;
let locateMeal;
export function createStreetPlans(roads,blocked){
  const grid=pedestrianRoutes(roads),cache=new Map();
  const sparse=stationWalks(roads);
  const squares=plazaWalks(),sectionsCache=new Map();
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
    function include(path){
      const [key,a,b,dx,dz,span]=path;
      let parts=sectionsCache.get(key);
      if(!parts){
        parts=clearWalks(path,blocked);
        for(const part of parts){
          const edges=crossingEdges(part,grid.at(a+dx*span/2,b+dz*span/2));
          if(edges.length)part[9]=edges;
          // Resolve the existing restaurant index once per pavement section
          // on the plan producer. No shop search in the render loop.
          if(['west','street','school'].includes(part[8])&&part[7]>=2){
            locateMeal??=createCityListener();
            const x=part[1]+dx*part[5]/2,z=part[2]+dz*part[5]/2;
            if(locateMeal({x,z},720).kind==='restaurant')part[10]=1;
          }
        }
        if(sectionsCache.size>=4096)sectionsCache.delete(sectionsCache.keys().next().value);
        sectionsCache.set(key,parts);
      }
      for(const part of parts)paths.set(part[0],part);
    }
    for(const path of squares){
      if(Math.hypot(path[1]-x,path[2]-z)<reach+path[5])include(path);
    }
    if(z>2300)for(const path of sparse){
      if(Math.hypot(path[1]-x,path[2]-z)<reach+10)include([...path,'station']);
    }
    for(const route of routes){
      const {line,dx,dz,offset,sides}=route;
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
        include([id,a,b,dx,dz,span,Math.min(.34,offset*.26),population,pedestrianDistrict(mx,mz,route)]);
      }
    }
    const plan={x,z,paths:[...paths.values()]};
    if(cache.size>=256)cache.delete(cache.keys().next().value);
    cache.set(key,plan);return plan;
  };
}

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

function smoothTurn(t){
  const f=Math.max(0,Math.min(1,t));
  return f*f*(3-2*f);
}
export function walkingClock(time,conditions){
  return time+(conditions.offset??0)+((conditions.pace??1)-1)*(time-(conditions.at??time));
}
// Both clients and the room use this exact path for bends, rests and reversals.
// The room also samples it ahead while looking for a safe lateral movement.
export function walkingPoint(r,clock){
  const {a,b,dx,dz,span,travel,rest,period,speed,phase}=r;
  const t=((clock+phase)%period+period)%period,leg=t%(travel+rest),out=t<travel+rest;
  const progress=Math.max(0,(leg-travel)/rest);
  const d=Math.min(leg,travel)*speed,along=out?d:span-d;
  const turn=smoothTurn((progress-.72)/.28);
  const across=r.partner?r.partner*r.offset:(out?1:-1)*(1-2*turn)*r.offset;
  return {x:a+dx*along-dz*across,z:b+dz*along+dx*across,leg,out,progress,d,along,turn};
}
// Expand only on a change of district. Identity, styling, walking speed and
// gestures are derived from the street section, never from the player.
export function compilePlan(plan,shared=true){
  const people=[];
  for(const [key,a,b,dx,dz,span,offset,count,zone='street',edges,restaurant] of plan.paths){
    const seed=hash(key);
    const school=key.startsWith('dismissal/'),square=zone==='park'&&key.startsWith('square/');
    const pair=count>=2&&span>9&&offset>.25&&(school||!square&&seed%3===0);
    for(let k=0;k<count+Math.ceil(count/4);k++){
      const id=key+'/'+k,h=hash(id);
      const partner=pair&&k<2;
      const family=partner?hash(key+'/0'):h;
      // Dedicate one existing peak slot to meals. Preserve the regular
      // households, companions and section budget at all other times.
      const diner=restaurant&&k===count&&!school;
      const profile=diner?['居民','用餐','phone','dining']:
        pedestrianProfile(zone,school?(k<2?10:52):square?[8,47,33,85][k]:hash((partner?key:id)+'/life'));
      const [role,activity]=profile;
      const speed=(activity==='夜跑'?2.1:role==='老人'?.74:1.05)+(family%34)*.01;
      const rest=(activity==='广场舞'?11:2.3)+(family%15)*.12;
      const travel=span/speed,period=2*(travel+rest);
      const extra=k>=count;
      const rank=hash((partner?key:id)+'/turnout')/4294967296;
      const threshold=extra?1+rank*Math.ceil(count/4)/count:rank;
      const slot=partner?0:extra?(k-count)*4+.5:k;
      const style=pedestrianStyle(profile,h);
      people.push({id,a,b,dx,dz,offset,threshold,style,zone,profile,edges,partner:partner?(k?1:-1):0,
        companion:partner?key+'/'+(1-k):null,
        scale:(role==='学生'?.85:.93)+((h>>>8)%12)*.01,
        span,travel,rest,speed,period,phase:period*((seed%997)/997+slot/count)});
    }
  }
  return (x,z,time,epoch,events,conditions={},tracks)=>{
    const density=streetDensity(epoch),day=pedestrianDay(epoch,conditions,time);
    const pace=conditions.pace??1,clock=walkingClock(time,conditions);
    // Everyone in a zone loads the union of the 38 m circles in it.
    // Neighbouring zones still agree on every NPC within both players' sight.
    const [cx,cz]=shared?streetZone(x,z):[x,z],pad=shared?zoneSize/2:0;
    const nearby=[];
    for(const r of people){
      const event=events?.get(r.id);
      const age=event?time-event.at:-1;
      const recovering=event?.kind==='impact'&&age>=0&&age<event.duration+1;
      if(!recovering&&r.threshold>=pedestrianTurnout(r.zone,r.profile,day,density))continue;
      const {dx,dz,span,travel,rest,speed}=r;
      const delay=age>=0?pedestrianDelay(event,age):0;
      const point=walkingPoint(r,clock-delay),{leg,out,progress,d,along,turn}=point;
      const [role,usual,gesture]=r.profile;
      const activity=usual==='用餐'?(day?.levels.dinner?'晚餐':'午餐'):
        role==='游客'&&day?.levels.nightView>.5?'观夜景':usual;
      const reacting=age>=0&&age<event.duration;
      // An impact can interrupt a lateral step. Hold the actual contact point
      // through the fall, then ease back to the lane during the first stride.
      const shift=reacting||recovering?reactionWeight(event,age):0;
      const px=point.x+(shift?shift*event.x:0);
      const pz=point.z+(shift?shift*event.z:0);
      const range=(x-px)**2+(z-pz)**2;
      const ux=Math.max(0,Math.abs(px-cx)-pad),uz=Math.max(0,Math.abs(pz-cz)-pad);
      if(ux*ux+uz*uz>sight*sight)continue;
      tracks?.set(r.id,r);
      let chatting=false;
      const yaw=Math.atan2(dx,dz)+(out?0:Math.PI);
      let face=yaw+Math.PI*turn;
      if(r.partner&&progress>0&&activity!=='广场舞'){
        // Turn toward the companion and continue in that same direction
        // to leave. Blending a moving target at ±π can flip the shoulders.
        const quarters=smoothTurn(progress/.23)+smoothTurn((progress-.77)/.23);
        face=yaw+Math.PI*.5*quarters*r.partner*(out?1:-1);
        const peer=events?.get(r.companion),peerAge=peer?time-peer.at:-1;
        const peerDelay=peerAge<0?0:pedestrianDelay(peer,peerAge);
        const peerLeg=leg+delay-peerDelay;
        chatting=(peerAge<0||peerAge>=peer.duration)&&peerLeg>=travel&&peerLeg<travel+rest;
      }
      if(reacting&&event.kind==='wait'){
        // Ease from the interrupted pose into the look, even on a renewed
        // hold. Leave the pavement only when the approach has cleared.
        const start=event.facing??face;
        const look=start+smoothTurn(age/.4)*Math.atan2(Math.sin(event.yaw-start),Math.cos(event.yaw-start));
        face+=smoothTurn((event.duration-age)/.45)*Math.atan2(Math.sin(look-face),Math.cos(look-face));
      }else if(shift)face+=shift*Math.atan2(Math.sin(event.yaw-face),Math.cos(event.yaw-face));
      const kerb=r.edges?.find(([at,dir])=>dir===(out?1:-1)&&(at-along)*dir>=0&&(at-along)*dir<1.1);
      const moving=!(progress||reacting&&age<event.hold);
      nearby.push({id:r.id,style:r.style,scale:r.scale,x:px,z:pz,range,zone:r.zone,role,activity,
        yaw:face,kerb:kerb?.[0],walkYaw:kerb?yaw:undefined,pair:r.partner,umbrella:!!conditions.umbrella&&r.style%5!==1,
        distance:(out?0:span)+d,speed:moving?speed*(pace+(delay>0&&age>event.hold?.32:0)):0,
        gesture:reacting?event.gesture:progress?chatting?(r.partner>0?'talk':'nod'):
          r.partner&&gesture==='talk'?'watch':gesture:null,
        progress:reacting?age/event.duration:progress,reaction:reacting?event.kind:null});
    }
    return nearby;
  };
}
// A finite delay freezes the gait during a reaction. Recover the distance
// gradually instead of snapping to where an uninterrupted walk would be.
export function pedestrianDelay(event,age){
  return Math.max(0,event.lag+Math.min(age,event.hold)*event.pace-Math.max(0,age-event.hold)*.32);
}
export function reactionWeight(event,age){
  if(age<0)return 0;
  if(event.kind==='wait')return 1-smoothTurn(age/.65);
  if(event.kind!=='impact')return Math.max(0,Math.min(1,age/.33,(event.duration-age)/.45));
  const blend=Math.min(1,Math.max(0,age-event.duration));
  return 1-blend*blend*(3-2*blend);
}
export function expireReactions(events,seconds){
  for(const [id,e] of events){
    const end=Math.max(e.duration+4,e.hold+(e.lag+e.hold*e.pace)/.32);
    if(seconds>e.at+end)events.delete(id);
  }
}
export function streetSchedule(roads){
  const planAt=createStreetPlans(roads);
  let plan,sample;
  return (x,z,time,epoch)=>{
    if(!covers(plan,x,z)){plan=planAt(x,z);sample=compilePlan(plan,false);}
    return sample(x,z,time,epoch);
  };
}
