import * as T from 'three';

function rotation(pose,joint,x=0,y=0,z=0){
  pose.set(joint.name+'.quaternion',new T.Quaternion().setFromEuler(new T.Euler(x,y,z)).toArray());
}

function relaxedArm(pose,{elbow,wrist,side},bend){
  // Share the turn along the forearm so the palm faces the thigh and the
  // thumb points forward throughout the swing, without a kink at the wrist.
  rotation(pose,elbow,bend,-side*Math.PI/3);
  rotation(pose,wrist,0,-side*Math.PI/6);
}

function compilePoseSequence(name,frames){
  const times=frames.map(([time])=>time);
  const tracks=Array.from(frames[0][1].keys(),key=>{
    const values=frames.flatMap(([,pose])=>pose.get(key));
    const Track=key.endsWith('.quaternion')?T.QuaternionKeyframeTrack:
      key.endsWith('.morphTargetInfluences')?T.NumberKeyframeTrack:T.VectorKeyframeTrack;
    return new Track(key,times,values).optimize();
  });
  return new T.AnimationClip(name,times.at(-1),tracks);
}

// All targets are in the torso's frame. Solve the two arm lengths before
// orienting the hand, so the wrists stay on the round belly as the body shakes.
function reach(pose,limb,shoulder,target,elbowPole,fingerDirection,palmNormal){
  const {arm,elbow,wrist}=limb;
  const down=new T.Vector3(0,-1,0);
  const direction=target.clone().sub(shoulder);
  const upperLength=elbow.position.length(),lowerLength=wrist.position.length();
  const distance=T.MathUtils.clamp(direction.length(),upperLength-lowerLength+.001,upperLength+lowerLength-.001);
  direction.normalize();
  const along=(upperLength**2-lowerLength**2+distance**2)/(2*distance);
  elbowPole.addScaledVector(direction,-elbowPole.dot(direction)).normalize();
  const elbowOffset=direction.clone().multiplyScalar(along)
    .addScaledVector(elbowPole,Math.sqrt(upperLength**2-along**2));
  const upper=new T.Quaternion().setFromUnitVectors(down,elbowOffset.clone().normalize());
  const lower=new T.Quaternion().setFromUnitVectors(down,direction.multiplyScalar(distance).sub(elbowOffset).normalize());
  const y=fingerDirection.normalize().negate();
  const x=new T.Vector3().crossVectors(y,palmNormal).normalize();
  const hand=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)));
  pose.set(arm.name+'.quaternion',upper.toArray());
  pose.set(elbow.name+'.quaternion',upper.clone().invert().multiply(lower).toArray());
  pose.set(wrist.name+'.quaternion',lower.invert().multiply(hand).toArray());
}

function comicPose(rig,{hands='rest',lean=0,chin=0,shrug=0,sway=0,bend=.07,laugh=0}={}){
  const {body,torso,head,limbs,mesh}=rig;
  const pose=new Map();
  const freeze=hands==='freeze';
  pose.set(body.name+'.position',[sway*.12,0,0]);
  rotation(pose,torso,lean,freeze?.35:sway*.35,sway);
  if(freeze){
    // The face turns a little farther toward the open hand than the chest.
    const chest=new T.Quaternion().fromArray(pose.get(torso.name+'.quaternion'));
    const facingPalm=new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP,Math.PI/6);
    pose.set(head.name+'.quaternion',chest.invert().multiply(facingPalm).toArray());
  }else{
    rotation(pose,head,chin,-sway*.5,-sway*.45);
  }
  pose.set(mesh.name+'.morphTargetInfluences',[laugh]);
  for(const limb of limbs){
    const {arm,fingers,fingertips,thumb,hip,knee,foot,side}=limb;
    const stance=freeze?.68:.08;
    const kneeBend=freeze?bend:bend*(1+side*sway);
    rotation(pose,hip,-.54*kneeBend,side*(freeze?.16:.045),side*stance);
    rotation(pose,knee,kneeBend);
    const leg=new T.Quaternion().fromArray(pose.get(hip.name+'.quaternion'))
      .multiply(new T.Quaternion().fromArray(pose.get(knee.name+'.quaternion')));
    const flatFoot=new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP,side*(freeze?.30:.06));
    pose.set(foot.name+'.quaternion',leg.invert().multiply(flatFoot).toArray());
    const shoulder=arm.position.clone();
    shoulder.y+=shrug;
    pose.set(arm.name+'.position',shoulder.toArray());
    const fist=freeze&&side<0;
    rotation(pose,fingers,fist?-1.52:hands==='belly'?-.18:0);
    rotation(pose,fingertips,fist?-1.58:hands==='belly'?-.15:0);
    if(thumb){
      const restDirection=new T.Vector3(side*.062,-.065,.005).normalize();
      const direction=fist?new T.Vector3(-side*.038,-.020,.059):
        freeze?new T.Vector3(side*.078,-.052,.014):restDirection;
      pose.set(thumb.name+'.quaternion',new T.Quaternion().setFromUnitVectors(restDirection,direction.normalize()).toArray());
    }
    if(hands==='rest'){
      rotation(pose,arm,-.06,0,side*.22);
      relaxedArm(pose,limb,-.18);
    }else if(freeze&&side>0){
      // Send the elbow sideways just below the shoulder. The forearm rises
      // gently before the wrist tips the open, camera-facing palm below the mouth.
      reach(pose,limb,shoulder,new T.Vector3(.741,.601,.185),new T.Vector3(.95,-.44,-.41),
        new T.Vector3(.54,.86,.16),new T.Vector3(-.37,.10,.92));
    }else if(fist){
      // The compact fist sits in front of the belly, knuckles facing forward.
      reach(pose,limb,shoulder,new T.Vector3(-.174,.197,.350),new T.Vector3(-1,-.38,-.35),
        new T.Vector3(.76,-.24,.60),new T.Vector3(-.24,.52,-.83));
    }else{
      // Stagger the hands: the fingers almost meet at the middle of the bib.
      reach(pose,limb,shoulder,new T.Vector3(side*.125,.290+side*.028,.347),
        new T.Vector3(side,-.48,-.38),new T.Vector3(-side,.12,.17),new T.Vector3(0,0,-1));
    }
  }
  return pose;
}

function laughingCombo(rig){
  const rest=comicPose(rig);
  const suppress=comicPose(rig,{hands:'belly',lean:.09,chin:.09,shrug:.026,bend:.18,laugh:.16});
  const forward=comicPose(rig,{hands:'belly',lean:.49,chin:-.15,shrug:.012,sway:.075,bend:.63,laugh:1});
  const inhale=comicPose(rig,{hands:'belly',lean:.21,chin:-.27,shrug:.066,sway:-.048,bend:.29,laugh:.84});
  const headBack=comicPose(rig,{hands:'belly',lean:-.16,chin:-.31,shrug:.054,sway:-.075,bend:.40,laugh:1});
  const hush=comicPose(rig,{hands:'belly',lean:.11,chin:.04,shrug:.045,bend:.36,laugh:.08});
  const final=comicPose(rig,{hands:'freeze',lean:.025,sway:-.055,bend:1.05});
  return compilePoseSequence('naiWa',[
    [0,rest],[.31,suppress],[.51,suppress],
    [.73,forward],[.87,inhale],[1.03,forward],[1.17,inhale],[1.33,forward],
    [1.58,headBack],[1.74,headBack],[1.92,forward],[2.07,inhale],[2.22,forward],
    [2.41,hush],[2.52,hush],[2.66,final],[3.52,final],
  ]);
}

function gait(rig,name,duration,stride,kneeLift){
  const {torso,head,limbs}=rig;
  const frames=[];
  for(let i=0;i<=16;i++){
    const wave=2*Math.PI*i/16;
    const rocking=Math.sin(wave);
    const pose=new Map();
    rotation(pose,torso,stride*.10,.09*stride*rocking,.06*stride*rocking);
    rotation(pose,head,-.04*stride,.026*Math.sin(wave),-.03*stride*rocking);
    for(const limb of limbs){
      const {arm,hip,knee,foot,side}=limb;
      const phase=wave+(side===1?Math.PI:0);
      const step=Math.sin(phase)*stride;
      const kneeBend=.07+Math.max(0,Math.cos(phase+.30))*kneeLift;
      rotation(pose,hip,-step-.035,side*.045,side*.08);
      rotation(pose,knee,kneeBend);
      rotation(pose,foot,.035+step-kneeBend,0,-side*.08);
      rotation(pose,arm,step*.65-.06,.035*rocking,side*(.22+stride*.15));
      relaxedArm(pose,limb,-.18-stride*(.20+.10*Math.sin(phase)));
    }
    frames.push([duration*i/16,pose]);
  }
  return compilePoseSequence(name,frames);
}

function jumping(rig){
  const frames=[[0,.12],[.16,.60],[.32,.95],[.49,.50],[.63,.12]];
  return compilePoseSequence('jump',frames.map(([time,bend])=>{
    const pose=new Map();
    rotation(pose,rig.torso,.05*bend);
    for(const {arm,elbow,hip,knee,foot,side} of rig.limbs){
      rotation(pose,arm,-.35*bend,0,side*(.22+.45*bend));
      rotation(pose,elbow,-.18-.35*bend);
      rotation(pose,hip,-.58*bend,side*.06,side*.10);
      rotation(pose,knee,bend);
      rotation(pose,foot,-.42*bend,0,-side*.10);
    }
    return [time,pose];
  }));
}

export function makeNaiWaAnimations(rig){
  return [
    gait(rig,'idle',3.2,0,0),gait(rig,'walk',.92,.46,.60),gait(rig,'run',.64,.72,.95),
    jumping(rig),laughingCombo(rig),
  ];
}
