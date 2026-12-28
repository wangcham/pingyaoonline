import {createFlow,vehicleOverlap} from './traffic-flow.mjs';
import {vehicleById} from '../dist/fleet.js';
import {strike,tripState} from './taxi.mjs';
import {injure} from './health.mjs';
import {westGroundHeight} from '../dist/west-terrain.js';
import {walkable} from './progress.mjs';

function hurtOccupants(driver,now,hit){
  const exposure=vehicleById.get(driver.trip.vehicle).category==='汽车'?3.8:5.5;
  injure(driver,now,hit,exposure);
  for(const rider of driver.riders??[])injure(rider,now,hit,exposure);
}

function actor(p){
  const [x,,z,yaw]=p.pose,spec=vehicleById.get(p.trip?.vehicle);
  return {x,z,dx:-Math.sin(yaw),dz:-Math.cos(yaw),width:spec?.width??.34,
    rear:spec?.rear??.35,front:spec?.front??.35,speed:p.trip?.speed??0,
    motor:spec?.category==='汽车',pedestrian:!spec};
}
const near=(a,b,r)=>(a.x-b.x)**2+(a.z-b.z)**2<r*r;
const impactSide=(lateral,width)=>Math.abs(lateral)<width*.2?0:Math.sign(lateral);
function contact(t,x,z,angle,spec,q){
  const dx=-Math.sin(angle),dz=-Math.cos(angle),u=q.x-x,v=q.z-z;
  const along=dx*u+dz*v;
  if(along*t.speed<=0||!vehicleOverlap(spec,{x,z,dx,dz},q))return;
  const dot=dx*q.dx+dz*q.dz,cross=dx*q.dz-dz*q.dx;
  const side=dx*v-dz*u+cross*(q.front-q.rear)*.5;
  const width=Math.abs(dot)*q.width+Math.abs(cross)*(q.front+q.rear)*.5;
  if(Math.hypot(q.x-t.x,q.z-t.z)<Math.hypot(u,v))return;
  const speed=Math.max(0,(t.speed-dot*q.speed)*Math.sign(t.speed));
  if(!speed)return;
  return {speed,side:impactSide(side,spec.width),end:t.speed<0?1:-1,normal:1-.5*Math.abs(side)/(spec.width+width),
    object:q.motor?'vehicle':'bike'};
}
export function roadRoom({roads,members,world,blocked,pedestrians,racing=()=>false}){
  const flow=createFlow(roads,blocked),previous=new WeakMap(),observed=new WeakMap();
  const walkers=new WeakMap();
  function walkingMotion(p,a,now){
    // Camera heading can differ from walking direction. Derive the crossing
    // velocity from accepted room poses, excluding jumps and stale samples.
    const last=walkers.get(p);
    if(last){
      const x=a.x-last.x,z=a.z-last.z,d=Math.hypot(x,z),dt=(now-last.at)/1000;
      if(d<.01&&dt<.16){
        a.dx=last.dx;a.dz=last.dz;a.speed=last.speed;
        return;
      }
      if(d>=.01&&dt>0&&dt<=.4&&d<=dt*12){
        a.dx=x/d;a.dz=z/d;a.speed=Math.min(7,d/dt);
      }
    }
    a.at=now;walkers.set(p,a);
  }
  let next=0,sendAt=0;
  function tick(now){
    if(now<next||!members.size)return;
    next=now+100;
    const viewers=[],people=new Map(),online=[],owners=[];
    for(const p of members.values()){
      if(p.world)online.push(p);
      if(p.driver||p.trip)walkers.delete(p);
      if(p.driver||p.trip?.airborne)continue;
      const a=actor(p),old=previous.get(p);
      if(a.pedestrian)walkingMotion(p,a,now);
      a.established=!!old&&near(a,old,45);
      owners.push(p);
      viewers.push(a);
      for(const q of pedestrians.near(a.x,a.z)){
        if(people.has(q.id))continue;
        people.set(q.id,{x:q.x,z:q.z,dx:Math.sin(q.yaw),dz:Math.cos(q.yaw),
          speed:q.speed??0,width:.34,rear:.35,pedestrian:true});
      }
    }
    if(!online.length)return;
    flow.tick(now,world.at(now)??Date.now(),world.weather,viewers,people.values());
    // Joining between refills must not count as having seen the initial population.
    if(flow.lastRefill===now)viewers.forEach((a,i)=>previous.set(owners[i],a));
    if(now<sendAt)return;
    sendAt=now+190;
    const packed=new Map();
    for(const v of flow.cars){
      const flags=Number(v.braking)+2*Number(v.stopLine!==undefined)+4*Number(v.pauseUntil>now/1000);
      packed.set(v,[v.id,v.type+(v.motor?8:0),Math.round(v.x*100),Math.round(v.z*100),
        Math.round(v.yaw*1000),Math.round(v.travel*10),flags,v.stopLine!==undefined?v.activity:'']);
    }
    const drivers=Array.from(members.values()).filter(p=>p.trip&&p.trip.health!==undefined&&!p.trip.fly);
    for(const p of online){
      const eye={x:p.pose[0],z:p.pose[2]},rows=[],states=[];
      for(const [v,row] of packed)if(near(v,eye,71))rows.push(row);
      // Send changed damage and brake state once over the ordered socket.
      // Joining, changing vehicle and re-entering range get a fresh snapshot.
      const known=observed.get(p),visible=new Map();
      for(const q of drivers)if(q!==p&&near(eye,q.trip,110)){
        const {health,braking,impact}=q.trip,old=known?.get(q.id);
        if(old?.trip!==q.trip||old.health!==health||old.braking!==braking){
          states.push([q.id,health,+!!braking,impact]);
          visible.set(q.id,{trip:q.trip,health,braking});
        }else visible.set(q.id,old);
      }
      observed.set(p,visible);
      const events=flow.events.filter(e=>near(e,eye,75));
      p.reply({roadTraffic:{at:now,rows,states,events,lights:flow.profile.lights}});
    }
  }
  function probe(p,now){
    if(p.round||p.trip.fly)return;
    const others=[];
    for(const q of members.values()){
      if(q===p||q.driver||q.trip?.fly||q.round||q.changing||q.settling||racing(q))continue;
      if(!q.trip){
        const [x,y,z]=q.pose;
        if(!q.hp||now<q.protectedUntil||!near(p.trip,{x,z},10)||Math.abs(y-westGroundHeight(x,z))>1.5)continue;
      }else if(!['driving','roaming'].includes(q.trip.status)||!near(p.trip,q.trip,10))continue;
      others.push({...actor(q),owner:q});
    }
    const nearby=flow.near(p.trip.x,p.trip.z);
    if(!others.length&&!nearby.length)return;
    const candidates=others.concat(nearby);
    return (t,x,z,angle,spec)=>{
      for(const q of candidates){
        if(!near(q,t,7))continue;
        const hit=contact(t,x,z,angle,spec,q);
        if(!hit)continue;
        if(q.owner&&q.pedestrian){
          // Walkers do not pin a car in place or count as a second vehicle.
          if(hit.speed>3&&walkable([x,westGroundHeight(x,z),z],q.owner.pose,blocked)){
            injure(q.owner,now,hit,spec.category==='汽车'?7:4.5);
          }
          continue;
        }
        if(q.owner){
          const other=q.owner.trip;
          // The opposing driver's right can be our right in a head-on crash.
          const u=x-q.x,v=z-q.z;
          const end=u*q.dx+v*q.dz>0?-1:1;
          const side=impactSide(q.dx*v-q.dz*u,q.width);
          strike(other,now,{...hit,end,side,object:spec.category==='汽车'?'vehicle':'bike'});
          hurtOccupants(p,now,hit);
          hurtOccupants(q.owner,now,hit);
          q.owner.dirty=true;q.owner.reply({trip:tripState(other)});
        }else q.speed=0;
        if(hit.speed>2.6)flow.incident(q,now);
        return hit;
      }
    };
  }
  return {tick,probe,near:flow.near,incident:flow.incident};
}
