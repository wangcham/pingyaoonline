import {prepareFlight} from './aircraft.mjs';
import {vehicleById} from '../dist/fleet.js';
import {grip,power,speedFactor,collisionLoss} from '../dist/vehicle-condition.js';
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
  const t={vehicle:player.vehicle??'ebike',x,z,angle,speed:0,pedal:0,steer:0,lift:0,inputAt:-Infinity,lastTick:now,status:'roaming',health:100};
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
  if(!trip||trip.health===0||!['driving','roaming'].includes(trip.status))return true;
  // A control frame may still be in flight when the shop changes vehicle.
  if(values.length===3&&!trip.fly)return true;
  [trip.pedal,trip.steer,trip.lift=0]=values;
  trip.inputAt=now;
  return true;
}
const distance=t=>Math.hypot(t.job.x-t.x,t.job.z-t.z);
function stop(t,status){
  t.speed=t.steer=t.pedal=t.lift=0;t.status=status;t.braking=false;
  if(t.fly)t.pitch=t.roll=0;
}
// A pursuit can start while the vehicle is moving. A paused simulation
// alone would resume the old momentum when the head start ends.
export function holdPosition(t,now){
  stop(t,t.status);
  t.holdFlight?.();
  t.lastTick=now;t.inputAt=-Infinity;
}
export function strike(t,now,{speed=t.speed,normal=1,object='wall',side=0,end=t.speed<0?1:-1}={}){
  const spec=vehicleById.get(t.vehicle);
  if(t.fly||t.health===0)return false;
  t.speed=0;t.braking=true;
  // Small vehicles have lower top speeds and lighter frames.
  if(Math.abs(speed)<2.1)return false;
  const loss=Math.min(t.health,collisionLoss(speed*(spec.category==='汽车'?1.28:1.75),normal,object));
  if(!loss||Number.isFinite(t.impact?.at)&&now-t.impact.at<650)return false;
  t.health-=loss;
  t.impact={at:now,loss,side,end,object};
  if(!t.health){
    // A failed delivery cannot time out later or pay a reward for this stop.
    stop(t,'roaming');delete t.job;delete t.order;delete t.deadline;
  }
  return true;
}
// Only the server integrates throttle, reverse and steering in city coordinates.
export function advance(t,now,blocked=()=>false,weather,contact){
  if(!['driving','roaming'].includes(t.status))return false;
  const spec=vehicleById.get(t.vehicle);
  const dt=Math.min(.1,Math.max(0,(now-t.lastTick)/1000));
  t.lastTick=now;
  if(t.health===0)return false;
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
  const traction=grip(weather);
  t.braking=t.pedal*t.speed<0||stale&&t.speed!==0;
  let moving=dt,endSpeed;
  if(!t.pedal||t.braking){
    // Integrate only up to rest, even on a long tick. Probes still need the
    // signed speed of the moving bumper on the last fraction of a tick.
    const decel=(t.braking?10:3)*traction,magnitude=Math.abs(t.speed);
    moving=Math.min(dt,magnitude/decel);
    endSpeed=magnitude<=dt*decel?0:t.speed-Math.sign(t.speed)*dt*decel;
    t.speed=(t.speed+endSpeed)*.5;
  }else{
    const acceleration=(t.pedal>0?spec.accel:3)*power(t.health);
    const limit=spec.speed*speedFactor(t.health);
    t.speed=Math.max(-Math.min(5,limit),Math.min(limit,t.speed+dt*t.pedal*acceleration*traction));
  }
  if(!t.speed)return false;
  const yaw=-t.steer*Math.sign(t.speed)*Math.min(1.18,Math.abs(t.speed)*.19)*moving*Math.sqrt(traction);
  const car=spec.category==='汽车';
  const steps=Math.ceil(Math.abs(t.speed)*moving/.45);
  for(let i=0;i<steps;i++){
    const angle=t.angle+yaw/steps,dx=-Math.sin(angle),dz=-Math.cos(angle);
    const x=t.x+dx*t.speed*moving/steps,z=t.z+dz*t.speed*moving/steps;
    const front=t.speed>0?spec.front:-spec.rear;
    if(x<west||x>east||z<north||z>south){t.speed=0;return false;}
    if(car&&blocked.car){
      const wall=blocked.car(x,z,dx,dz,spec);
      // A legacy save may already have a corner inside a wall. In that
      // case retain bumper checks until it has manoeuvred clear.
      if(wall&&!blocked.car(t.x,t.z,-Math.sin(t.angle),-Math.cos(t.angle),spec)){
        strike(t,now,wall);return false;
      }
    }
    const probe=offset=>blocked(x+dx*front-dz*offset,z+dz*front+dx*offset);
    const side=probe(0)?0:probe(-spec.width)?-1:probe(spec.width)?1:null;
    if(side!==null){
      // Estimate the wall normal from the local footprint gradient, only on impact.
      const px=x+dx*front-dz*side*spec.width,pz=z+dz*front+dx*side*spec.width;
      const nx=Number(blocked(px+.42,pz))-Number(blocked(px-.42,pz));
      const nz=Number(blocked(px,pz+.42))-Number(blocked(px,pz-.42));
      const normal=nx||nz?Math.abs(nx*dx+nz*dz)/Math.hypot(nx,nz):side?.55:1;
      strike(t,now,{normal,side});return false;
    }
    const hit=contact?.(t,x,z,angle,spec);
    if(hit){strike(t,now,hit);return false;}
    t.x=x;t.z=z;t.angle=Math.atan2(Math.sin(angle),Math.cos(angle));
    if(t.job&&distance(t)<=radius){stop(t,'delivered');return true;}
  }
  if(endSpeed!==undefined)t.speed=endSpeed;
  return false;
}
export function tripState(t){
  if(!t)return null;
  const state={pose:[t.x,t.y??2.2,t.z,t.angle],speed:t.speed,steer:t.steer,status:t.status,vehicle:t.vehicle};
  if(t.streetPaint!==undefined)state.streetPaint=t.streetPaint;
  if(!t.fly)Object.assign(state,{health:t.health,braking:!!t.braking,impact:t.impact});
  if(t.fly)Object.assign(state,{airborne:t.airborne,altitude:t.altitude,pitch:t.pitch,roll:t.roll});
  if(!t.job)return state;
  return {...state,order:t.order,left:Math.ceil(distance(t)),
    seconds:Math.max(0,Math.ceil((t.deadline-t.lastTick)/1000))};
}
