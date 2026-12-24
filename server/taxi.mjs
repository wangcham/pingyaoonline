import {prepareFlight} from './aircraft.mjs';
import {vehicleById} from '../dist/fleet.js';
import {randomInt,randomUUID} from 'node:crypto';
import {cargo,pickup,stops,longStops,stopById,radius} from '../dist/street-games.js';
import {cityExperienceBounds} from '../dist/city-extension.js';

const [west,north,east,south]=cityExperienceBounds;
export function offer(player,nearby=false){
  // Draw without replacement so a driver sees the whole city before repeats.
  const key=nearby?'nearBag':'bag';
  if(!player[key]?.length)player[key]=(nearby?stops:longStops).map(s=>s.id);
  const bag=player[key];
  let index=randomInt(bag.length);
  if(bag[index]===player.previous)index=(index+1)%bag.length;
  const [to]=bag.splice(index,1);
  player.previous=to;
  return player.offer={id:randomUUID(),to,cargo:cargo[randomInt(cargo.length)]};
}
export function cruise(player,pose,now,blocked=()=>false,airborne=false){
  const [x,,z,angle]=pose;
  const t={vehicle:player.vehicle??'ebike',x,z,angle,speed:0,pedal:0,steer:0,lift:0,inputAt:-Infinity,lastTick:now,status:'roaming'};
  return t.vehicle==='helicopter'?prepareFlight(t,blocked,vehicleById.get(t.vehicle),airborne?pose[1]:undefined):t;
}
export function dispatch(player,key,now,blocked){
  if(!player.offer||key!==player.offer.id)return null;
  const order=player.offer;
  const job=stopById.get(order.to);
  const direction=job.direction??(job.x<pickup.x?-1:1);
  const t=cruise(player,[pickup.x,0,pickup.z,Math.atan2(-direction,.109*direction)],now,blocked);
  if(!t)return null;
  player.offer=null;
  return Object.assign(t,{order,job,deadline:now+job.seconds*1000,status:'driving'});
}
export function driveInput(trip,values,now){
  if(!Array.isArray(values)||![2,3].includes(values.length)||!values.every(v=>[-1,0,1].includes(v)))return false;
  if(!trip||!['driving','roaming'].includes(trip.status))return true;
  // A control frame may still be in flight when the shop changes vehicle.
  if(values.length===3&&!trip.fly)return true;
  [trip.pedal,trip.steer,trip.lift=0]=values;
  trip.inputAt=now;
  return true;
}
const distance=t=>Math.hypot(t.job.x-t.x,t.job.z-t.z);
function stop(t,status){
  t.speed=t.steer=t.pedal=t.lift=0;t.status=status;
  if(t.fly)t.pitch=t.roll=0;
}
// A pursuit can start while the vehicle is moving. A paused simulation
// alone would resume the old momentum when the head start ends.
export function holdPosition(t,now){
  stop(t,t.status);
  t.holdFlight?.();
  t.lastTick=now;t.inputAt=-Infinity;
}
// Only the server integrates throttle, reverse and steering in city coordinates.
export function advance(t,now,blocked=()=>false){
  if(!['driving','roaming'].includes(t.status))return false;
  const spec=vehicleById.get(t.vehicle);
  const dt=Math.min(.1,Math.max(0,(now-t.lastTick)/1000));
  t.lastTick=now;
  if(t.job&&now>t.deadline){stop(t,'expired');return false;}
  const stale=now-t.inputAt>650;
  if(stale){t.pedal=t.steer=t.lift=0;}
  if(t.fly){
    const x=t.x,z=t.z;
    t.fly(dt);
    if(!t.job)return false;
    // Passing over the delivery circle counts, including grazing its edge between ticks.
    const dx=t.x-x,dz=t.z-z;
    const f=Math.max(0,Math.min(1,((t.job.x-x)*dx+(t.job.z-z)*dz)/(dx*dx+dz*dz||1)));
    if(Math.hypot(x+f*dx-t.job.x,z+f*dz-t.job.z)<=radius){stop(t,'delivered');return true;}
    return false;
  }
  if(!t.pedal)t.speed=Math.sign(t.speed)*Math.max(0,Math.abs(t.speed)-dt*(stale?10:3));
  else{
    const acceleration=t.pedal*t.speed<0?10:t.pedal>0?spec.accel:3;
    t.speed=Math.max(-5,Math.min(spec.speed,t.speed+dt*t.pedal*acceleration));
  }
  if(!t.speed)return false;
  const yaw=-t.steer*Math.sign(t.speed)*Math.min(1.18,Math.abs(t.speed)*.19)*dt;
  const steps=Math.ceil(Math.abs(t.speed)*dt/.45);
  for(let i=0;i<steps;i++){
    const angle=t.angle+yaw/steps,dx=-Math.sin(angle),dz=-Math.cos(angle);
    const x=t.x+dx*t.speed*dt/steps,z=t.z+dz*t.speed*dt/steps;
    const front=t.speed>0?spec.front:-spec.rear;
    if(x<west||x>east||z<north||z>south||
      [-spec.width,0,spec.width].some(offset=>blocked(x+dx*front-dz*offset,z+dz*front+dx*offset))){
      t.speed=0;break;
    }
    t.x=x;t.z=z;t.angle=Math.atan2(Math.sin(angle),Math.cos(angle));
    if(t.job&&distance(t)<=radius){stop(t,'delivered');return true;}
  }
  return false;
}
export function tripState(t){
  if(!t)return null;
  const state={pose:[t.x,t.y??2.2,t.z,t.angle],speed:t.speed,steer:t.steer,status:t.status,vehicle:t.vehicle};
  if(t.fly)Object.assign(state,{airborne:t.airborne,altitude:t.altitude,pitch:t.pitch,roll:t.roll});
  if(!t.job)return state;
  return {...state,order:t.order,left:Math.ceil(distance(t)),
    seconds:Math.max(0,Math.ceil((t.deadline-t.lastTick)/1000))};
}
