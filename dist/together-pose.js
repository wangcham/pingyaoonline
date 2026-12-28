import * as T from 'three';

const down=new T.Vector3(0,-1,0),dir=new T.Vector3(),q=new T.Quaternion(),euler=new T.Euler();
const reach=new T.Vector3(),bend=new T.Vector3(),upper=new T.Vector3();
export const contactGap=kind=>kind==='hug'?.21:kind==='five'?.33:.38;
const rigs=new WeakMap();
function skeleton(root){
  const hips=root.getObjectByName('Hips');
  if(!hips)return;
  if(rigs.has(hips))return rigs.get(hips);
  const spine=root.getObjectByName('Spine');
  const sides=['L','R'].map(s=>['Shoulder','Elbow','Hip','Knee','Foot'].map(n=>root.getObjectByName(n+s)));
  const joints=[spine,...sides.flat()];
  if(joints.some(j=>!j))return;
  const quats=joints.map(j=>j.quaternion.clone()),origin=new T.Vector3(),pos=new T.Vector3();
  let yaw;
  const wrist=root.getObjectByName('WristR');
  const rig={hips,spine,sides,palm:wrist?wrist.position.length()+.05:.24,save(){
    yaw=root.rotation.y;pos.copy(root.position);origin.copy(hips.position);
    joints.forEach((j,i)=>quats[i].copy(j.quaternion));
  },restore(){
    root.rotation.y=yaw;root.position.copy(pos);hips.position.copy(origin);
    joints.forEach((j,i)=>j.quaternion.copy(quats[i]));
  }};
  rigs.set(hips,rig);return rig;
}

// This overlay never changes a player's transmitted pose. Restore before
// interpolation, locomotion and the next animation mixer tick.
export function poseTogether(root,kind,age,left,yaw,point){
  const rig=skeleton(root);
  if(!rig)return;
  rig.save();
  const {hips,spine,sides}=rig;
  const w=T.MathUtils.smoothstep(Math.min(age,left),0,.48);
  const delta=yaw-root.rotation.y;
  root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*w;
  if(point){root.position.x+=(point.x-root.position.x)*w;root.position.z+=(point.z-root.position.z)*w;}
  function tilt(j,x,y=0,z=0){j.quaternion.slerp(q.setFromEuler(euler.set(x,y,z)),w);}
  function arm(side,x,y,z,a,b,c){
    const [shoulder,elbow]=sides[side];
    q.setFromUnitVectors(down,dir.set(x,y,z).normalize());
    shoulder.quaternion.slerp(q,w);
    dir.set(a,b,c).normalize().applyQuaternion(q.invert());
    elbow.quaternion.slerp(q.setFromUnitVectors(down,dir),w);
  }
  function touch(height,back=0){
    // Aim both palms at the same world point. The two rigs have different
    // shoulder widths and forearm lengths. Solve the elbow in torso space.
    const [shoulder,elbow]=sides[1],gap=contactGap(kind)-back;
    const base=point??root.position;
    reach.set(base.x+Math.sin(yaw)*gap,(base.y??root.position.y)+height,base.z+Math.cos(yaw)*gap);
    shoulder.parent.worldToLocal(reach).sub(shoulder.position);
    const a=elbow.position.length(),b=rig.palm;
    const d=T.MathUtils.clamp(reach.length(),Math.abs(a-b)+.001,a+b-.001);
    reach.normalize();
    const along=(a*a-b*b+d*d)/(2*d);
    bend.set(.6,-1,-.25);
    bend.addScaledVector(reach,-bend.dot(reach)).normalize();
    upper.copy(reach).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
    reach.multiplyScalar(d).sub(upper);
    arm(1,upper.x,upper.y,upper.z,reach.x,reach.y,reach.z);
  }
  const beat=Math.sin(age*10);
  if(kind==='shake'){
    tilt(spine,.07,-.09);touch(1.15+.045*beat);
  }else if(kind==='five'){
    const back=T.MathUtils.smoothstep(Math.abs(age-1.15),.04,.38);
    tilt(spine,.09*(1-back));touch(1.465+.06*back,.18*back);
  }else if(kind==='hug'){
    arm(0,-.1,.03,.24,.17,-.03,.14);arm(1,.1,-.08,.23,-.17,-.03,.14);
    tilt(spine,.08,0,.13);
  }else if(kind==='sit'){
    // Sit on the ground. Feet extend forwards, without inventing a bench.
    const [, , ,knee,foot]=sides[0];
    hips.position.y-=Math.max(0,knee.position.length()+foot.position.length()-.16)*w;
    for(const [,,,k,f] of sides){tilt(k,.55);tilt(f,.4);}
    for(const [,,h] of sides)tilt(h,-1.67);
    tilt(spine,.12);
    arm(0,-.06,-.2,.14,.06,-.16,.18);arm(1,.06,-.2,.14,-.06,-.16,.18);
  }else{
    arm(1,.23,.04,.11,kind==='photo'?.09:.145*beat,.26,.08);
    tilt(spine,0,-.08,.055);
  }
  return rig.restore;
}

// Stable common heading normal to the line between the first two players.
export function groupFrame(a,b){
  const dx=b.x-a.x,dz=b.z-a.z;
  return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,yaw:Math.atan2(-dz,dx)};
}
