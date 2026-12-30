import {vehicleById} from '../dist/fleet.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {validPose,walkable} from './progress.mjs';
import {cruise} from './taxi.mjs';

// Measure from the closest face of the oriented car, not its centre.
function gap([px,,pz],{x,z},yaw,body){
  const dx=px-x,dz=pz-z,c=Math.cos(yaw),s=Math.sin(yaw);
  const side=dx*c-dz*s,forward=-dx*s-dz*c;
  return Math.hypot(Math.max(0,Math.abs(side)-body.width),Math.max(0,forward-body.front,-body.rear-forward));
}

// The room selects the car and repeats the selection when F arrives.
// A stale prompt must never put the player in a different vehicle.
export function boardingTarget(p,members,traffic,blocked){
  if(p.trip||p.driver||p.round||p.changing||p.settling)return;
  const [px,py,pz]=p.pose;
  let best=1.65,target;
  function consider(kind,id,car,yaw,body){
    const {x,z}=car;
    if(Math.abs(x-px)>5||Math.abs(z-pz)>5)return;
    const distance=gap(p.pose,car,yaw,body);
    if(distance>=best)return;
    const y=westGroundHeight(x,z);
    if(Math.abs(py-y)>1.5||!walkable(p.pose,[x,y,z,yaw],blocked))return;
    best=distance;
    target={key:kind+':'+id,kind,id,car,yaw};
  }
  if(p.parked)consider('park',p.parked.id,p.parked,p.parked.yaw,p.parked);
  for(const q of members.values()){
    const t=q.trip,body=vehicleById.get(t?.vehicle);
    if(body?.category!=='汽车'||t.status!=='roaming'||t.health===0||Math.abs(t.speed)>.5||
       q.round||q.changing||q.settling||q.riders?.size>=body.seats)continue;
    consider('seat',q.id,t,t.angle,body);
  }
  for(const v of traffic){
    if(v.motor&&v.type!==4&&v.speed<=2.5)consider('street',v.id,v,v.yaw,v);
  }
  return target;
}

export function boardCar(target,now){
  const {car,yaw,kind}=target;
  const street=kind==='street',vehicle=street?(car.type===5?'sport':'compact'):car.vehicle;
  const trip=cruise({vehicle},[car.x,0,car.z,yaw],now);
  if(street)trip.streetPaint=[1,4,3,5,0,6][car.type];
  else Object.assign(trip,{health:car.health,impact:car.impact,streetPaint:car.streetPaint});
  return trip;
}

// One parked car per driver, only while the driver remains nearby.
// Try both doors and the rear, leaving narrow alleys escapable.
export function parkCar(p,id,blocked,occupied){
  const t=p.trip,body=vehicleById.get(t.vehicle);
  if(body?.category!=='汽车'||t.health===0||p.round)return;
  const {x,z,angle:yaw,vehicle,health,impact,streetPaint}=t,s=Math.sin(yaw),c=Math.cos(yaw);
  const side=body.width+.75;
  for(const [lateral,row] of [[-side,0],[side,0],[-side,1],[side,1],[0,body.rear+.75]]){
    const u=x+lateral*c+row*s,v=z-lateral*s+row*c;
    const pose=[u,westGroundHeight(u,v),v,yaw];
    if(!validPose(pose)||!walkable([x,westGroundHeight(x,z),z,yaw],pose,blocked)||occupied(pose))continue;
    p.pose=pose;
    p.parked={id,x,z,yaw,vehicle,health,impact,streetPaint,paint:streetPaint??p.paint,
      motor:true,dx:-s,dz:-c,speed:0,width:body.width,front:body.front,rear:body.rear,height:body.height};
    return;
  }
}
