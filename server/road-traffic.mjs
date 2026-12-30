import {carBlocksWalk} from '../dist/vehicle-body.js';
import {createFlow,vehicleOverlap} from './traffic-flow.mjs';
import {vehicleById} from '../dist/fleet.js';
import {boardingTarget,boardCar,parkCar} from './boarding.mjs';
import {strike,tripState} from './taxi.mjs';
import {westGroundHeight} from '../dist/west-terrain.js';
import {walkable} from './progress.mjs';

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
  if(!vehicleOverlap(spec,{x,z,dx,dz},q))return;
  const along=dx*u+dz*v;
  // A turning tail can sweep into a neighbour even as the centres move
  // apart. Only allow separation when the previous bodies already overlap.
  const old={x:t.x,z:t.z,dx:-Math.sin(t.angle),dz:-Math.cos(t.angle)};
  if(vehicleOverlap(spec,old,q)&&Math.hypot(q.x-t.x,q.z-t.z)<=Math.hypot(u,v))return;
  const dot=dx*q.dx+dz*q.dz,cross=dx*q.dz-dz*q.dx;
  const side=dx*v-dz*u+cross*(q.front-q.rear)*.5;
  const width=Math.abs(dot)*q.width+Math.abs(cross)*(q.front+q.rear)*.5;
  const speed=Math.max(0,(t.speed-dot*q.speed)*Math.sign(t.speed));
  return {speed,side:impactSide(side,spec.width),end:along<0?1:-1,normal:1-.5*Math.abs(side)/(spec.width+width),
    object:q.motor?'vehicle':'bike'};
}
export function roadRoom({roads,members,world,blocked,pedestrians,racing=()=>false,knockDown=()=>{}}){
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
  let next=0,sendAt=0,parkingId=0;
  function nearbyCars(x,z,except){
    const list=flow.near(x,z);
    for(const p of members.values())if(p!==except&&p.parked&&near(p.parked,{x,z},27))list.push(p.parked);
    return list;
  }
  function targetFor(p){
    if(racing(p))return;
    return boardingTarget(p,members,flow.near(p.pose[0],p.pose[2]),blocked);
  }
  function board(p,key,now){
    const target=targetFor(p);
    if(!target||target.key!==key)return;
    if(target.kind==='seat')return {ask:target.id};
    const trip=boardCar(target,now);
    if(!canPlace(p,trip,target.car))return;
    // Claim synchronously, before any wallet or socket work. A second
    // request, even in the same room tick, cannot claim the same car.
    if(target.kind==='street'&&!flow.cars.delete(target.car))return;
    p.parked=null;
    return {trip};
  }
  function park(p){
    parkCar(p,++parkingId,blocked,pose=>blocksWalk(p,pose)||[...members.values()].some(q=>
      q!==p&&!q.driver&&Math.hypot(q.pose[0]-pose[0],q.pose[2]-pose[2])<.85));
  }
  function tick(now){
    if(now<next||!members.size)return;
    next=now+100;
    const parked=[],viewers=[],people=new Map(),online=[],owners=[];
    for(const p of members.values()){
      if(p.parked){
        const v=p.parked;
        if(p.driver||p.trip||p.round||!near(v,{x:p.pose[0],z:p.pose[2]},75))p.parked=null;
        else {parked.push(v);people.set(v,v);}
      }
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
      const parkedCars=parked.filter(v=>near(v,eye,71)).map(v=>[v.id,v.vehicle,v.x,v.z,v.yaw,v.paint]);
      const board=targetFor(p)?.key;
      p.reply({roadTraffic:{at:now,rows,states,events,lights:flow.profile.lights,board,parked:parkedCars}});
    }
  }
  // Reserve the footprint during the wallet write, before charging for a car.
  function canPlace(p,trip,claimed){
    const body=vehicleById.get(trip?.vehicle);
    if(!body?.width)return true;
    const {x,z,angle}=trip,dx=-Math.sin(angle),dz=-Math.cos(angle);
    const car=body.category==='汽车',pose={x,z,dx,dz};
    if(car&&blocked.car?.(x,z,dx,dz,body))return false;
    for(const q of members.values()){
      if(q===p||q.trip?.status==='racing')continue;
      const other=q.reservedTrip??q.trip;
      if(!other||!near(other,pose,7))continue;
      const spec=vehicleById.get(other.vehicle);
      if(spec?.width&&(car||spec.category==='汽车')&&vehicleOverlap(body,pose,{
        ...spec,x:other.x,z:other.z,dx:-Math.sin(other.angle),dz:-Math.cos(other.angle)
      }))return false;
    }
    return !nearbyCars(x,z,p).some(q=>q!==claimed&&(car||q.motor)&&vehicleOverlap(body,pose,q));
  }
  function blocksWalk(p,to){
    if(p.round||racing(p))return false;
    const [x,,z]=p.pose,origin={x,z};
    // Two centimetres of slack for rounded client poses near a parked car.
    const padding=.26;
    for(const q of members.values()){
      if(!q.trip||q===p||q.round||q.trip.status==='racing')continue;
      const spec=vehicleById.get(q.trip.vehicle);
      if(spec?.category!=='汽车'||!near(q.trip,origin,17))continue;
      const {x:u,z:v,angle}=q.trip;
      if(carBlocksWalk(p.pose,to,u,westGroundHeight(u,v),v,angle,spec,padding))return true;
    }
    return nearbyCars(x,z).some(v=>v.motor&&carBlocksWalk(p.pose,to,v.x,westGroundHeight(v.x,v.z),v.z,v.yaw,v,padding));
  }
  function probe(p,now){
    if(p.round||p.trip.fly)return;
    const others=[];
    for(const q of members.values()){
      if(q===p||q.driver||q.trip?.fly||q.round||q.changing||q.settling||racing(q))continue;
      if(!q.trip){
        const [x,y,z]=q.pose;
        if(now-q.fallAt<4000||!near(p.trip,{x,z},10)||Math.abs(y-westGroundHeight(x,z))>1.5)continue;
      }else if(q.trip.status==='racing'||!near(p.trip,q.trip,10))continue;
      others.push({...actor(q),owner:q});
    }
    const nearby=nearbyCars(p.trip.x,p.trip.z);
    if(!others.length&&!nearby.length)return;
    const candidates=others.concat(nearby);
    return (t,x,z,angle,spec)=>{
      for(const q of candidates){
        if(!near(q,t,7))continue;
        const hit=contact(t,x,z,angle,spec,q);
        if(!hit)continue;
        if(q.owner&&q.pedestrian){
          // At walking speed stop gently. Faster impacts retain the fall
          // animation and cooldown, so the driver can clear the fallen player.
          if(spec.category==='汽车'&&hit.speed*hit.normal<=3)return {...hit,speed:0};
          if(hit.speed*hit.normal>3&&walkable([x,westGroundHeight(x,z),z],q.owner.pose,blocked)){
            knockDown(q.owner,now);
          }
          continue;
        }
        // A separating driver or a completed delivery should not have
        // its speed or trip state overwritten by another car's manoeuvre.
        if(!hit.speed||q.owner&&!['driving','roaming'].includes(q.owner.trip.status))return hit;
        if(q.owner){
          const other=q.owner.trip;
          // The opposing driver's right can be our right in a head-on crash.
          const u=x-q.x,v=z-q.z;
          const end=u*q.dx+v*q.dz>0?-1:1;
          const side=impactSide(q.dx*v-q.dz*u,q.width);
          strike(other,now,{...hit,end,side,object:spec.category==='汽车'?'vehicle':'bike'});
          q.owner.dirty=true;q.owner.reply({trip:tripState(other)});
        }else q.speed=0;
        if(hit.speed>2.6)flow.incident(q,now);
        return hit;
      }
    };
  }
  return {tick,probe,canPlace,blocksWalk,board,park,near:nearbyCars,incident:flow.incident};
}
