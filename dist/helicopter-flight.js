import * as T from 'three';

// Local metres, with the skid soles at Y=0 and the tail toward +Z.
export function createHelicopterFlight({pavement,ground,blocked,min,max}){
  const {damp,clamp}=T.MathUtils;
  const skids=[[-1,-1.65],[1,-1.65],[-1,1.58],[1,1.58]];
  const probes=[[0,.55,0],[0,.9,-2.06],[-.84,1.2,-.8],[.84,1.2,-.8],
    [0,1.15,1.8],[0,1.55,3.1],[0,1.72,4.4],[0,1.7,5.3]];
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    for(const r of [1.75,3.48])probes.push([r*Math.sin(a),2.70,r*Math.cos(a)]);
  }
  const ceiling=Number.isFinite(max.y)?max.y-3:Infinity;
  const lastLanding=new T.Vector3();
  let landingHeading=0,heading=0,speed=0,vertical=0,yawRate=0,airborne=false;

  function fits(x,y,z,angle){
    const c=Math.cos(angle),s=Math.sin(angle);
    for(const [u,h,v] of probes){
      const px=x+c*u+s*v,pz=z-s*u+c*v,py=y+h;
      if(px<min.x||px>max.x||pz<min.z||pz>max.z)return false;
      const base=ground(px,pz);
      if(blocked(px,py,pz,base)||py<base+.08)return false;
      if(py<base+9&&pavement.occluded?.(px,py,pz))return false;
    }
    return true;
  }
  function skidHeight(x,z,angle){
    const c=Math.cos(angle),s=Math.sin(angle);
    let lo=Infinity,hi=-Infinity;
    for(const [u,v] of skids){
      const px=x+c*u+s*v,pz=z-s*u+c*v;
      const floor=pavement(px,pz);
      if(ground(px,pz)<-1||blocked(px,floor+.45,pz)||pavement.blocked(px,pz,floor))return null;
      lo=Math.min(lo,floor);hi=Math.max(hi,floor);
    }
    return hi-lo>.24?null:hi+.015;
  }
  function canLand(x,z,angle){
    const y=skidHeight(x,z,angle);
    return y!==null&&fits(x,y,z,angle);
  }
  function place(root,angle){
    heading=angle;
    root.position.y=skidHeight(root.position.x,root.position.z,angle)??pavement(root.position.x,root.position.z);
    root.rotation.set(0,heading,0,'YXZ');
    lastLanding.copy(root.position);landingHeading=heading;
    airborne=false;speed=vertical=yawRate=0;
  }
  function returnToLanding(root){
    root.position.copy(lastLanding);
    root.rotation.set(0,landingHeading,0,'YXZ');
    heading=landingHeading;airborne=false;speed=vertical=yawRate=0;
  }
  function step(root,dt,keys,spec){
    const p=root.position;
    const lift=Number(keys.has('Space'))-Number(keys.has('KeyQ'));
    if(!airborne&&lift<=0)return;
    const forward=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
    const yaw=Number(keys.has('KeyA'))-Number(keys.has('KeyD'));
    vertical=damp(vertical,lift*(lift>0?6:4),5,dt);
    speed=damp(speed,forward*(forward>0?spec.limit:spec.reverseLimit),forward?1.25:4,dt);
    yawRate=damp(yawRate,yaw*1.05,6,dt);
    const distance=Math.max(Math.abs(vertical),Math.abs(speed),5.3*Math.abs(yawRate))*dt;
    const steps=Math.max(1,Math.ceil(distance/.25)),sub=dt/steps;
    for(let i=0;i<steps;i++){
      const y=Math.min(p.y+vertical*sub,ceiling);
      if(vertical<0&&y<=ground(p.x,p.z)+1){
        const pad=skidHeight(p.x,p.z,heading);
        if(pad!==null&&y<=pad&&fits(p.x,pad,p.z,heading)){
          place(root,heading);
          return;
        }
        if(pad===null&&y<pavement(p.x,p.z)+.7)vertical=0;
      }
      if(vertical!==0){
        if(fits(p.x,y,p.z,heading)){p.y=y;airborne=true;}
        else vertical=0;
      }
      if(!airborne){speed=yawRate=0;break;}
      const angle=heading+yawRate*sub;
      const x=p.x-Math.sin(angle)*speed*sub,z=p.z-Math.cos(angle)*speed*sub;
      if(fits(x,p.y,z,angle)&&p.y>=ground(x,z)-.01){
        p.x=x;p.z=z;heading=angle;
      }else speed=yawRate=0;
    }
    // Ease the attitude back to level near touchdown so both skids meet the ground.
    const tilt=clamp((p.y-ground(p.x,p.z)-.6)/1.5,0,1);
    root.rotation.set(-.13*speed/spec.limit*tilt,heading,.085*speed/spec.limit*yawRate*tilt,'YXZ');
  }
  function hold(root){
    speed=vertical=yawRate=0;
    root.rotation.set(0,heading,0,'YXZ');
  }
  function resume(root,angle){
    const {x,y,z}=root.position;
    if(!Number.isFinite(y)||y>ceiling||y<ground(x,z)-.01||!fits(x,y,z,angle))return false;
    heading=angle;airborne=true;hold(root);
    return true;
  }
  return {canLand,place,step,returnToLanding,resume,hold,
    get speed(){return speed;},get heading(){return heading;},get airborne(){return airborne;}};
}
