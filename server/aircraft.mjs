import {Object3D} from 'three';
import {createHelicopterFlight} from '../dist/helicopter-flight.js';
import {westGroundHeight,westRoadSurfaceHeight} from '../dist/west-terrain.js';
import {cityExperienceBounds} from '../dist/city-extension.js';

const [west,north,east,south]=cityExperienceBounds;
const pavement=Object.assign((x,z)=>x>-2160&&x< -1180&&z>40&&z<215
  ?westRoadSurfaceHeight(x,z):westGroundHeight(x,z)+.08,{blocked:()=>false});

// Use the original skid, rotor and tail probes with the online building heights.
// Each pilot owns one flight controller. The client only sends control axes.
export function prepareFlight(t,blocked,spec,airY){
  const root=new Object3D(),keys=new Set();
  const flight=createHelicopterFlight({
    ground:westGroundHeight,pavement,
    blocked:(x,y,z,base=westGroundHeight(x,z))=>blocked(x,z,y-base),
    min:{x:west,z:north},max:{x:east,z:south,y:33}
  });
  root.position.set(t.x,airY??0,t.z);
  if(airY!==undefined){
    if(!flight.resume(root,t.angle))return null;
  }else{
    if(!flight.canLand(t.x,t.z,t.angle))return null;
    flight.place(root,t.angle);
  }
  const limits={limit:spec.speed,reverseLimit:spec.reverseLimit};
  function sync(){
    const {x,y,z}=root.position;
    Object.assign(t,{x,y,z,angle:Math.atan2(Math.sin(flight.heading),Math.cos(flight.heading)),
      speed:flight.speed,airborne:flight.airborne,altitude:Math.max(0,y-pavement(x,z)-.015),
      pitch:root.rotation.x,roll:root.rotation.z});
  }
  sync();
  t.holdFlight=()=>{flight.hold(root);sync();};
  t.fly=dt=>{
    keys.clear();
    if(t.pedal)keys.add(t.pedal>0?'KeyW':'KeyS');
    if(t.steer)keys.add(t.steer>0?'KeyD':'KeyA');
    if(t.lift)keys.add(t.lift>0?'Space':'KeyQ');
    flight.step(root,dt,keys,limits);
    sync();
  };
  return t;
}
