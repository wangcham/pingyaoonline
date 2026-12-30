import {cruise} from './taxi.mjs';
import {stopById,cargo} from '../dist/street-games.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {cityExperienceBounds} from '../dist/city-extension.js';
import {vehicleById} from '../dist/fleet.js';

const [west,north,east,south]=cityExperienceBounds;
export function validPose(data){
  if(!Array.isArray(data)||data.length!==4||!data.every(Number.isFinite))return false;
  const [x,y,z,angle]=data;
  return x>=west&&x<=east&&z>=north&&z<=south&&y>=-30&&y<=200&&Math.abs(angle)<=Math.PI+.001;
}
export function walkable(from,to,blocked){
  const [x,y,z]=to,[a,b,c]=from;
  // Test the same building footprints used by the street, including holes.
  // Leave headroom for stairs, bridges and the moat.
  const height=y-westGroundHeight(x,z);
  if(height>12||height< -6)return false;
  // On stairs the client advances horizontally as it steps up. Do not
  // accept vertical-only motion beyond rounding and a single step.
  if(Math.abs(y-b)>.5+1.6*Math.hypot(a-x,c-z)&&Math.abs(y-westGroundHeight(x,z))>.5)return false;
  const steps=Math.max(1,Math.ceil(Math.hypot(a-x,c-z)/.35));
  for(let i=1;i<=steps;i++){
    const f=i/steps,u=a+f*(x-a),v=c+f*(z-c);
    if(blocked(u,v,b+f*(y-b)-westGroundHeight(u,v)+1))return false;
  }
  return (x===a&&z===c)||!blocked.crosses?.(from,to);
}
export function snapshot(p,clock,wall=Date.now()){
  const state={look:[p.outfit,p.face,p.bottom,p.kind,p.gender],pose:(p.boarded??p.pose).slice()};
  if(p.campus)state.campus=p.campus;
  if(p.home)state.home=p.home.id;
  const t=p.trip;
  // Street traffic is a temporary ride, never an addition to the garage.
  if(t?.streetPaint!==undefined)state.pose[1]=westGroundHeight(t.x,t.z);
  else if(t&&['driving','roaming'].includes(t.status)){
    state.ride={vehicle:t.vehicle,airborne:!!t.airborne};
    if(!t.fly&&t.health<100){
      state.ride.health=t.health;
      // Only the physical dent persists. Audio, sparks and cooldown belong
      // to the previous room's clock, and must never replay on reconnection.
      if(t.impact)state.ride.dent=[t.impact.side,t.impact.end];
    }
    if(t.job)Object.assign(state.ride,{order:t.order,until:wall+t.deadline-clock});
  }else if(t?.airborne)state.pose=null;
  return state;
}
export function restore(p,state,now,blocked,wall=Date.now()){
  if(!validPose(state?.pose))return false;
  const {ride,pose}=state;
  if(!ride){
    if(!walkable(pose,pose,blocked))return false;
    p.pose=pose;
    return true;
  }
  if(ride.vehicle!==p.vehicle||!vehicleById.has(p.vehicle))return false;
  const t=cruise(p,pose,now,blocked,ride.airborne);
  if(!t)return false;
  if(!t.fly&&Number.isInteger(ride.health)&&ride.health>=0&&ride.health<=100)t.health=ride.health;
  if(t.health<100&&Array.isArray(ride.dent)&&ride.dent.length===2){
    const [side,end]=ride.dent;
    if([-1,0,1].includes(side)&&[-1,1].includes(end))t.impact={side,end};
  }
  if(ride.order){
    const {order,until}=ride,job=stopById.get(order.to);
    if(!job||typeof order.id!=='string'||!cargo.includes(order.cargo)||!Number.isFinite(until)||
       until<=wall||until-wall>job.seconds*1000+1000)return false;
    Object.assign(t,{order,job,deadline:now+until-wall,status:'driving'});
  }
  p.trip=t;p.pose=pose;
  return true;
}

// Prevent an old socket's final save from overwriting its replacement.
export function accountQueue(){
  const pending=new Map();
  function enqueue(id,work){
    const result=(pending.get(id)??Promise.resolve()).then(work);
    const done=result.catch(()=>{}).finally(()=>{if(pending.get(id)===done)pending.delete(id);});
    pending.set(id,done);
    return result;
  }
  return {enqueue,drain:()=>Promise.all([...pending.values()])};
}
