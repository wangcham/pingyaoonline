import {trafficBody} from '../dist/vehicle-body.js';
import {riderRoads} from '../dist/traffic-lanes.js';
import {makeGrid,projectOnSegment} from '../dist/geography.js';
import {stationApproach} from '../dist/station-crowd.js';
import {arterialPhase} from '../dist/signal-cycle.js';
import {home,tileAt,tileSize} from '../dist/tile-grid.js';
import {streetPopulation} from '../dist/street-life-rules.js';
import {pedestrianDay,pedestrianDistrict} from '../dist/pedestrian-life.js';
import {cityActivity} from '../dist/city-activity.js';
import {lifeWeather} from '../dist/life-weather.js';
import {grip} from '../dist/vehicle-condition.js';

const sq=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const clamp=(v,hi)=>Math.max(0,Math.min(hi,v));
const point=(line,s,side=0)=>({x:line.start[0]+line.dx*s-line.dz*side,z:line.start[1]+line.dz*s+line.dx*side});
const toward=(a,b,step)=>a+Math.sign(b-a)*Math.min(step,Math.abs(b-a));
export function trafficProfile(epoch,weather){
  weather??={};
  const activity=cityActivity(epoch,weather.mode,weather),{minutes}=activity;
  const weekend=[0,6].includes(new Date(epoch+28800000).getUTCDay());
  const school=pedestrianDay(epoch,weather).levels.school;
  const climate=lifeWeather(weather,minutes/60,epoch);
  const rush=streetPopulation(minutes).traffic;
  const crowd=weekend||activity.festival?1.13-.37*clamp((rush-.75)/.25,1):1;
  const flow=Math.min(1.25,rush*crowd*climate.traffic*activity.traffic);
  return {flow,school,lights:climate.lights,grip:grip(weather)};
}
// Types match the shared instanced models. Bikes 3/4 are tricycles/pedal cycles.
// Cars 3/4/5 are taxis, short city buses and the occasional sport coupe.
export function vehicleType(motor,n,width){
  if(!motor)return n<.17?3:n<.44?4:Math.floor((n-.44)*3/.56);
  return n<.015?5:n<.115&&width>=8?4:n<.30?3:Math.floor((n-.30)*3/.70);
}
const signalReach=31;
const signalWidth=v=>Math.min(9,v.entry.route.width*.63+1);
export function signalGap(v,signals,seconds){
  let gap=Infinity;
  for(const light of signals){
    const x=light.x-v.x,z=light.z-v.z;
    if(light.dx*v.dx+light.dz*v.dz>-.78||Math.abs(x*v.dz-z*v.dx)>signalWidth(v))continue;
    const d=x*v.dx+z*v.dz-v.front;
    if(d<0||d>signalReach)continue;
    const phase=arterialPhase(seconds,light.axis);
    if(phase===0||phase===1&&d>v.speed*.55)gap=Math.min(gap,Math.max(0,d-2.6));
  }
  return gap;
}
export function approachGap(v,seconds,blocked){
  if(!blocked.signals)return Infinity;
  // The head can be across the tile edge even when the entire lane stays on
  // one side. Cover the approach rectangle, at most four original tiles.
  const width=signalWidth(v);
  const x=v.x+v.dx*v.front,z=v.z+v.dz*v.front;
  const endX=x+signalReach*v.dx,endZ=z+signalReach*v.dz;
  const padX=width*Math.abs(v.dz),padZ=width*Math.abs(v.dx);
  const [left,top]=tileAt(Math.min(x,endX)-padX,Math.min(z,endZ)-padZ);
  const [right,bottom]=tileAt(Math.max(x,endX)+padX,Math.max(z,endZ)+padZ);
  let gap=Infinity;
  for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++){
    const signals=blocked.signals(home[0]+i*tileSize,home[1]+j*tileSize);
    if(signals.length)gap=Math.min(gap,signalGap(v,signals,seconds));
  }
  return gap;
}
function plan(v,entry){
  v.entry=entry;
  const {line,next}=entry;
  const legal=v.motor&&v.type===4?next.filter(q=>q.route.width>=8):next;
  const choice=legal.length>1&&(v.id*31+v.hops*7)%10<3?1+(v.id+v.hops)%(legal.length-1):0;
  const out=v.out=legal[choice];
  v.hops++;
  v.cut=0;
  if(!out)return;
  const b=out.line;
  const dot=line.dx*b.dx+line.dz*b.dz;
  const shift=Math.hypot(line.end[0]-b.start[0],line.end[1]-b.start[1]);
  if(dot>.98&&shift<.12)return;
  v.cut=Math.min(line.length*.42,b.length*.42,v.motor?6:4);
  const a=point(line,line.length-v.cut),c=point(b,v.cut);
  const mid={x:(line.end[0]+b.start[0])/2,z:(line.end[1]+b.start[1])/2};
  v.arc={a,mid,c,length:Math.max(.2,(Math.sqrt(sq(a,mid))+Math.sqrt(sq(c,mid)))*.9)};
}
// Preserve distance across short survey segments. Use a quadratic connector
// between the two offset lanes instead of teleporting across the junction.
function progress(v,ds){
  v.s+=ds;
  for(let i=0;i<10;i++){
    const {line}=v.entry,tail=v.s-(line.length-v.cut);
    if(tail<=0)return {...point(line,v.s,v.offset),dx:line.dx,dz:line.dz};
    if(!v.out)return;
    if(v.cut&&tail<v.arc.length){
      const {a,mid:b,c,length}=v.arc,t=tail/length,u=1-t;
      const dx=u*(b.x-a.x)+t*(c.x-b.x),dz=u*(b.z-a.z)+t*(c.z-b.z),n=Math.hypot(dx,dz)||1;
      return {x:u*u*a.x+2*u*t*b.x+t*t*c.x,z:u*u*a.z+2*u*t*b.z+t*t*c.z,dx:dx/n,dz:dz/n};
    }
    v.s=v.cut+tail-(v.cut?v.arc.length:0);
    plan(v,v.out);
  }
}
function roomToSide(v,side,near,blocked){
  const delta=side-v.offset;
  for(const q of near){
    if(q===v)continue;
    const x=q.x-v.x,z=q.z-v.z,d=x*v.dx+z*v.dz,l=z*v.dx-x*v.dz;
    if(d < -Math.max(5,(q.speed??0)*1.4)-v.rear||d>v.front+9)continue;
    // On a narrow street a follower can be waiting for this very car.
    // Allow a curb departure only with a clear bumper gap and a yielding
    // same-direction NPC. Never assume a player has agreed to give way.
    if(side===0&&v.depart&&!v.pass&&d<0&&q.entry&&q.speed<=v.speed&&
      (q.wait>.8||v.stopLine===undefined)){
      const dot=v.dx*q.dx+v.dz*q.dz;
      const nose=q.front*dot+q.width*Math.abs(v.dx*q.dz-v.dz*q.dx);
      if(dot>.98&&-d>v.rear+nose+.7)continue;
    }
    if(Math.abs(l-delta)<v.width+q.width+.55)return false;
  }
  for(const along of [-v.rear,0,v.front+2,v.front+6])for(const edge of [-v.width,v.width]){
    if(blocked(v.x+along*v.dx-(delta+edge)*v.dz,v.z+along*v.dz+(delta+edge)*v.dx))return false;
  }
  return true;
}
// Projections on both bodies' axes. The pose origin is not the geometric
// centre on cargo trikes, so shift both centres before testing separation.
export function vehicleOverlap(v,p,q,padding=0){
  const nose=q.front??q.rear;
  const ax=(v.front-v.rear)/2,bx=(nose-q.rear)/2;
  const x=p.x-q.x+ax*p.dx-bx*q.dx,z=p.z-q.z+ax*p.dz-bx*q.dz;
  const dot=Math.abs(p.dx*q.dx+p.dz*q.dz),cross=Math.abs(p.dx*q.dz-p.dz*q.dx);
  const length=(v.front+v.rear)/2,other=(nose+q.rear)/2;
  return Math.abs(x*p.dx+z*p.dz)<=length+other*dot+q.width*cross+padding&&
    Math.abs(x*p.dz-z*p.dx)<=v.width+q.width*dot+other*cross+padding&&
    Math.abs(x*q.dx+z*q.dz)<=other+length*dot+v.width*cross+padding&&
    Math.abs(x*q.dz-z*q.dx)<=q.width+v.width*dot+length*cross+padding;
}
function occupied(v,p,near){
  for(const q of near){
    if(v===q||Math.abs(p.x-q.x)>7||Math.abs(p.z-q.z)>7)continue;
    if(vehicleOverlap(v,p,q,.08))return true;
  }
  return false;
}
function move(v,dt,seconds,profile,near,blocked,events){
  const {route,line}=v.entry;
  let gap=approachGap(v,seconds,blocked),hazard=false;
  let held=gap<.15;
  const ahead=line.length-v.s;
  const gate=route.gate;
  if(gate){
    const x=gate.x-v.x,z=gate.z-v.z,d=x*v.dx+z*v.dz;
    if(d>0&&Math.hypot(x,z)<22)gap=Math.min(gap,d-v.front-3);
  }
  let limit=v.max*profile.grip*(1-.13*profile.flow);
  if(v.cut&&ahead<11)limit=Math.min(limit,4.2);
  for(const e of events)if(sq(v,e)<36**2)limit*=.65;
  for(const q of near){
    if(q===v)continue;
    const x=q.x-v.x,z=q.z-v.z,along=x*v.dx+z*v.dz;
    if(along<=0||along>29)continue;
    const lateral=z*v.dx-x*v.dz;
    const dot=v.dx*q.dx+v.dz*q.dz,cross=q.dz*v.dx-q.dx*v.dz;
    const margin=v.width+Math.abs(dot)*q.width+Math.abs(cross)*q.rear+.24;
    const forecast=lateral+cross*q.speed*clamp(along/Math.max(v.speed,2),1.1);
    if(Math.abs(lateral)>margin&&Math.abs(forecast)>margin&&forecast*lateral>0)continue;
    // Yield in order of arrival on crossing approaches. The vehicle already
    // occupying the conflict area always clears first.
    if(q.entry&&Math.abs(dot)<.64&&Math.abs(lateral)>margin&&v.id<q.id)continue;
    const safe=along-v.front-Math.abs(dot)*q.rear-Math.abs(cross)*q.width-.95;
    if(safe<gap){
      gap=safe;
      if(q.queued&&dot>.85&&safe<.5)held=true;
      hazard=q.speed<.35&&!q.pedestrian&&!q.queued;
    }
  }
  for(const d of [0,2,5,9,15]){
    if(d>=gap)break;
    const p=v.front+d;
    if(p>ahead-v.cut)break;
    if(blocked(v.x+p*v.dx,v.z+p*v.dz)){gap=d;hazard=true;break;}
  }
  const space=route.oneWay?route.width/2:route.width/2-Math.min(1.85,route.width*.16);
  const lane=v.motor?Math.min(3.2,space-v.width-.45):0;
  if(v.stopAt!==undefined&&v.travel>=v.stopAt&&ahead>18&&gap>14&&v.offset===0){
    const side=Math.max(0,Math.min(2.8,lane));
    if(!side||roomToSide(v,side,near,blocked)){
      v.target=side;v.stopAt=undefined;v.stopLine=v.travel+9;
    }
  }
  if(v.stopLine!==undefined){
    gap=Math.min(gap,v.stopLine-v.travel);
    if(v.stopLine-v.travel<.12){
      v.depart??=seconds+(v.activity==='接送'?7:v.type===4?6:4);
      // The stop flag also controls hazard lamps and the nearby driver's
      // warning. Keep both active if the scheduled departure is unsafe.
      if(seconds>=v.depart&&(!v.offset||roomToSide(v,0,near,blocked))){
        v.stopLine=undefined;v.activity='';v.target=0;
      }
    }
  }
  if(v.wait>2.2&&!held&&hazard&&lane>=2.55&&!v.target&&ahead>24&&roomToSide(v,lane,near,blocked)){
    v.target=lane;v.pass=v.travel+14;
  }
  if(v.pass&&v.travel>v.pass||ahead<13&&v.target&&!v.stopLine)v.merge=true;
  if(v.merge){
    if(roomToSide(v,0,near,blocked)){v.target=0;v.merge=false;v.pass=0;}
    else if(ahead<13)gap=0;
  }
  // Do not enter a turning connector with an unfinished lateral offset.
  if(v.offset&&v.target===0)gap=Math.min(gap,ahead-v.cut-.3);
  // A stopped driver reacts only once the light or the preceding vehicle
  // releases them. Keep the queue visible to followers during that delay.
  if(held)v.releaseAt=undefined;
  else if(v.queued){
    v.releaseAt??=seconds+.32+(v.id%4)*.04;
    if(seconds<v.releaseAt){held=true;gap=0;}
  }
  gap=Math.max(0,gap);
  v.queued=held;
  if(seconds<v.pauseUntil)gap=0;
  const old=v.speed;
  v.speed=Math.min(limit,old+dt*(v.motor?2.35:1.55)*profile.grip,Math.sqrt(6*profile.grip*gap),gap/dt);
  v.braking=v.speed<old-.02||v.speed<.1;
  const ds=v.speed*dt;
  const {offset,entry,s,out,hops,cut,arc}=v;
  // A fast rider can enter the blind spot after the manoeuvre began.
  // Keep the current line until the target lane is clear again.
  if(offset!==v.target&&roomToSide(v,v.target,near,blocked)){
    v.offset=toward(offset,v.target,dt*(ds>0?1.35:.68));
  }
  const p=progress(v,ds);
  if(!p||v.motor&&stationApproach(p.x,p.z))return false;
  if(occupied(v,p,near)||blocked(p.x,p.z)||
    blocked(p.x+p.dx*v.front-p.dz*v.width,p.z+p.dz*v.front+p.dx*v.width)||
    blocked(p.x+p.dx*v.front+p.dz*v.width,p.z+p.dz*v.front-p.dx*v.width)){
    Object.assign(v,{offset,entry,s,out,hops,cut,arc,speed:0,braking:true});
    v.wait=held?0:v.wait+dt;
    return v.wait<22;
  }
  v.wait=!held&&!(seconds<v.depart)&&ds<.01?v.wait+dt:0;
  if(v.wait>22)return false;
  const turn=Math.atan2(v.offset-offset,Math.max(.23,ds));
  Object.assign(v,p);v.yaw=Math.atan2(-p.dx,-p.dz)-turn;
  v.travel+=ds;
  return true;
}
export function createFlow(roads,blocked,random=Math.random){
  const lanes=riderRoads(roads,true),cars=new Set(),events=[];
  let serial=0,lastRefill=-Infinity,last=-1,index=makeGrid(32),profile;
  function indexActor(q){
    index.add(q,q.x-30,q.z-30,q.x+30,q.z+30);
  }
  function populate(origin,viewers,initial){
    const {x,z}=origin,sparse=stationApproach(x,z);
    const flow=profile.flow*(events.some(e=>sq(e,origin)<55**2)?.7:1);
    const want=[sparse?2:Math.ceil(flow*12),sparse?0:Math.ceil(flow*8)];
    for(const v of cars)if(sq(v,origin)<92**2)want[+v.motor]--;
    if(want.every(n=>n<=0))return;
    const candidates=[];
    for(const entry of lanes.at(x,z)){
      const {line,route}=entry,{motor,name}=route;
      if(want[+motor]<=0||motor&&name==='文景大道'||!entry.next.length&&line.length<20)continue;
      const {distance,t}=projectOnSegment([x,z],line);
      if(distance>88)continue;
      const gap=motor?24:18;
      for(let s=t*line.length+random()*gap-5*gap;s<line.length&&s<t*line.length+90;s+=gap){
        if(s<0||line.length-s<8)continue;
        const p=point(line,s),d=sq(origin,p);
        if(d>88**2||d<7**2||(!initial&&d<61**2))continue;
        if(!initial&&(x-p.x)*line.dx+(z-p.z)*line.dz<=0)continue;
        if(route.gate&&sq(route.gate,p)<13**2||name!=='文景大道'&&stationApproach(p.x,p.z)||
          events.some(e=>sq(e,p)<22**2))continue;
        if(viewers.some(q=>q!==origin&&sq(q,p)<45**2&&q.established))continue;
        candidates.push({entry,s,...p,d});
      }
    }
    candidates.sort((a,b)=>a.d-b.d);
    for(const p of candidates){
      const {entry,s,x,z}=p,{line,route}=entry,{motor,width}=route;
      if(want[+motor]<=0||cars.size>=480)continue;
      if(index.at(x,z).some(q=>sq(q,p)<(q.entry===entry?14:q.motor||motor?5:2.4)**2)||blocked(x,z))continue;
      const type=sparse?0:vehicleType(motor,random(),width);
      const bus=motor&&type===4,trike=!motor&&type===3;
      const body=motor?trafficBody(type):{front:.93,rear:trike?1.86:.93,width:trike?.58:.4};
      const school=profile.school>.35&&(pedestrianDistrict(x,z)==='school'||Math.hypot(x+1858,z-156)<125);
      const activity=bus?'公交':motor&&type===3?'出租':trike?'配送':school&&type!==5&&random()<.6?'接送':'';
      const max=(bus?7:motor?8:line.town?2.6:type===4?3.4:4.5)+random()*1.2;
      const v={id:++serial,x,z,dx:line.dx,dz:line.dz,yaw:line.yaw,motor,type,...body,
        s,hops:0,max,speed:initial?0:max*.7,travel:0,offset:0,target:0,wait:0,activity,
        stopAt:activity?5+random()*20:undefined};
      if(occupied(v,v,index.at(x,z)))continue;
      plan(v,entry);cars.add(v);indexActor(v);want[+motor]--;
    }
  }
  function tick(now,epoch,weather,viewers,people=[]){
    const dt=last<0?.1:clamp((now-last)/1000,.2);
    if(dt<.095)return false;
    last=now;
    profile=trafficProfile(epoch,weather);
    index=makeGrid(32);
    for(const p of viewers)indexActor(p);
    for(const p of people)indexActor(p);
    for(const v of cars){
      if(!viewers.some(p=>sq(v,p)<104**2))cars.delete(v);
      else indexActor(v);
    }
    while(events.length&&events[0].until<=now)events.shift();
    if(now-lastRefill>=600){
      // A group standing together needs one refill search, while each member
      // retains their own avoidance footprint and network sight radius.
      const sampled=[];
      for(const p of viewers){
        if(sampled.some(a=>sq(a,p)<16**2))continue;
        sampled.push(p);
        populate(p,viewers,!p.established);
      }
      lastRefill=now;
    }
    for(const v of cars)if(!move(v,dt,now/1000,profile,index.at(v.x,v.z),blocked,events))cars.delete(v);
    return true;
  }
  function incident(v,now){
    if(v?.entry)v.pauseUntil=now/1000+3;
    if(!v||events.some(e=>sq(v,e)<14**2))return;
    events.push({x:v.x,z:v.z,until:now+12000});
    if(events.length>16)events.shift();
  }
  return {tick,cars,incident,events,get profile(){return profile;},get lastRefill(){return lastRefill;},
    near(x,z){return index.at(x,z).filter(v=>v.entry&&cars.has(v)&&sq(v,{x,z})<=27**2);}};
}
