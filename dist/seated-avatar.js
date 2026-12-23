import * as T from 'three';
import {cloneStreetAvatar} from './street-character.js';

// Use the same GLB, skin, clothing and proportions as the walker. A second
// skeleton lets the walking mixer resume unchanged when the rider dismounts.
export function createSeatedAvatar(asset,id,walkingSkin){
  const root=cloneStreetAvatar(asset.scene),bone=name=>root.getObjectByName(name);
  const skin=root.getObjectByProperty('isSkinnedMesh',true);
  if(walkingSkin){
    skin.geometry=walkingSkin.geometry;
    skin.material=walkingSkin.material;
    const skirt=walkingSkin.getObjectByName('百褶裙');
    if(skirt?.visible){
      const copy=new T.SkinnedMesh(skirt.geometry,skin.material);
      copy.name=skirt.name;copy.bind(skin.skeleton,skin.bindMatrix);skin.add(copy);
    }
  }
  root.name='骑行角色 · '+id;
  root.userData.avatarId=id;
  root.rotation.y=Math.PI;
  root.traverse(o=>{if(o.isMesh){o.userData.vehiclePart=true;o.receiveShadow=true;}});
  const spine=bone('Spine'),head=bone('Head');
  // The helmet faces -Z on the bike, while the avatar faces +Z in bone space.
  const helmetMount=id==='traveller'?new T.Group():null;
  if(helmetMount){
    helmetMount.position.set(0,.12,-.006);
    helmetMount.rotation.y=Math.PI;
    helmetMount.scale.set(1.18,.9,1.1);
    head.add(helmetMount);
  }
  const limbs=['L','R'].map((suffix,i)=>{
    const joint=name=>bone(name+suffix);
    return {side:i?1:-1,hip:joint('Hip'),knee:joint('Knee'),foot:joint('Foot'),
      shoulder:joint('Shoulder'),elbow:joint('Elbow'),wrist:joint('Wrist')};
  });
  const small=id==='naiwa';
  root.position.set(0,(small?.924:.95)-limbs[0].hip.position.y,small?.106:.155);
  // Shorter legs use raised pedal blocks on the existing crank.
  if(small){
    const block=new T.BoxGeometry(.125,1,.10);
    const rubber=new T.MeshStandardMaterial({color:0x364243,roughness:.88});
    for(const limb of limbs){
      limb.rest=new T.Mesh(block,rubber);
      limb.rest.userData.vehiclePart=true;
      root.add(limb.rest);
    }
  }
  const down=new T.Vector3(0,-1,0),axis=new T.Vector3(),bend=new T.Vector3();
  const first=new T.Vector3(),second=new T.Vector3(),inv=new T.Quaternion();
  const grip=new T.Vector3(),ankle=new T.Vector3();
  const elbowDir=new T.Vector3(0,-1,-.35),kneeDir=new T.Vector3(0,.08,1);
  // Solve in the parent bone frame. Clamp the reach rather than scaling
  // bones when the outer hand or the low pedal is beyond full extension.
  function reach(upper,lower,length,target,pole){
    axis.subVectors(target,upper.position);
    const a=lower.position.length(),b=length;
    const d=T.MathUtils.clamp(axis.length(),Math.abs(a-b)+.0001,a+b-.0001);
    axis.normalize();
    const along=(d*d+a*a-b*b)/(2*d);
    bend.copy(pole).addScaledVector(axis,-pole.dot(axis)).normalize();
    first.copy(axis).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
    second.copy(axis).multiplyScalar(d).sub(first);
    upper.quaternion.setFromUnitVectors(down,first.normalize());
    second.applyQuaternion(inv.copy(upper.quaternion).invert());
    lower.quaternion.setFromUnitVectors(down,second.normalize());
  }
  function update(fork,crank){
    spine.rotation.x=small?.20:crank?.42:.34;
    head.rotation.x=-spine.rotation.x*.84;
    for(const {side,hip,knee,foot,shoulder,elbow,wrist,rest} of limbs){
      // The bike faces -Z. Rotating the +Z avatar reverses both X and Z.
      grip.set(-side*.276,crank?.72:.85,.204).applyQuaternion(fork.quaternion).add(fork.position);
      grip.sub(root.position);grip.x*=-1;grip.z*=-1;
      grip.sub(spine.position).applyQuaternion(inv.copy(spine.quaternion).invert());
      reach(shoulder,elbow,wrist?wrist.position.length()+.065:.264,grip,elbowDir);
      const y=crank?.355-side*.15*Math.cos(crank.rotation.x):.249;
      const z=crank?-side*.15*Math.sin(crank.rotation.x):-.106;
      const lift=small?(crank?.163:.11):0;
      if(rest){
        rest.position.set(side*.146,y+lift/2-root.position.y,root.position.z-z);
        rest.scale.y=lift;
      }
      ankle.set(side*(small?.166:.13),y+lift+(small?.055:.068)-root.position.y,root.position.z-z-.045);
      reach(hip,knee,foot.position.length(),ankle,kneeDir);
      foot.quaternion.copy(hip.quaternion).multiply(knee.quaternion).invert();
    }
  }
  function dispose(){
    skin.skeleton.dispose();
    const rest=limbs[0].rest;
    if(rest){rest.geometry.dispose();rest.material.dispose();}
    if(!walkingSkin)skin.material.dispose();
  }
  return {root,update,helmetMount,dispose};
}
