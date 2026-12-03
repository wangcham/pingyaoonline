import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeGeometries, mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {mkdir, writeFile} from 'node:fs/promises';

globalThis.FileReader=class {
  async readAsArrayBuffer(blob) {
    this.result=await blob.arrayBuffer();
    this.onloadend();
  }
};

const root=new T.Group();
root.name='PingyaoTraveller';
const bones=[];
const parts=[];
const material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.9});
const skin='#e5be9c', shirt='#f1efeb', trousers='#34383e', shoes='#f5f3ef', ink='#26201d';

function joint(parent,name,x,y,z) {
  const bone=new T.Bone();
  bone.name=name;
  bone.position.set(x,y,z);
  parent.add(bone);
  bones.push(bone);
  return bone;
}

function addPart(positions,color,bone,nextBone=bone) {
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  // GLTFLoader derives flat normals when the mesh omits the NORMAL attribute.
  const tint=new T.Color(color).toArray().map(value=>Math.round(value*255));
  const colors=[],indices=[],weights=[];
  const origin=bone.getWorldPosition(new T.Vector3());
  const jointY=nextBone.position.y;
  for(let i=0;i<positions.length;i+=3){
    const upper=nextBone===bone?1:T.MathUtils.smoothstep(positions[i+1],jointY-.045,jointY+.045);
    colors.push(...tint);
    indices.push(bones.indexOf(bone),bones.indexOf(nextBone),0,0);
    weights.push(upper,1-upper,0,0);
  }
  geometry.translate(origin.x,origin.y,origin.z);
  geometry.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true));
  geometry.setAttribute('skinIndex',new T.Uint8BufferAttribute(indices,4));
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  parts.push(geometry);
  return geometry;
}

// Each ring is [height, half-width, half-depth, fore/aft offset].
function ringMesh(rings,sides){
  const vertices=rings.map(([y,width,depth,z=0])=>Array.from({length:sides},(_,i)=>{
    const angle=(i+.5)*2*Math.PI/sides;
    return [Math.sin(angle)*width,y,z+Math.cos(angle)*depth];
  }));
  const triangles=[];
  for(let ring=1;ring<vertices.length;ring++){
    const bottom=vertices[ring-1],top=vertices[ring];
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides;
      triangles.push(...bottom[i],...bottom[j],...top[i],...bottom[j],...top[j],...top[i]);
    }
  }
  const bottom=vertices[0],top=vertices.at(-1);
  for(let i=1;i<sides-1;i++)triangles.push(...bottom[0],...bottom[i+1],...bottom[i],...top[0],...top[i],...top[i+1]);
  return triangles;
}

const body=joint(root,'Hips',0,0,0);
const torso=joint(body,'Spine',0,.94,0);
const head=joint(torso,'Head',0,.55,0);
const limbs=[-1,1].map((side,index)=>{
  const suffix=index===0?'L':'R';
  const arm=joint(torso,'Shoulder'+suffix,side*.195,.355,0);
  const elbow=joint(arm,'Elbow'+suffix,0,-.245,0);
  const hip=joint(body,'Hip'+suffix,side*.087,.89,0);
  const knee=joint(hip,'Knee'+suffix,0,-.412,0);
  const foot=joint(knee,'Foot'+suffix,0,-.408,0);
  return {arm,elbow,hip,knee,foot,side};
});
root.updateMatrixWorld(true);

addPart(ringMesh([[-.019,.174,.105],[.084,.161,.102],[.253,.176,.111],[.372,.216,.112],[.418,.151,.093],[.451,.071,.068]],8),shirt,torso);
addPart(ringMesh([[.825,.159,.098],[.906,.181,.105],[.958,.169,.099]],8),trousers,body);
addPart(ringMesh([[.43,.064,.063],[.50,.053,.050],[.54,.056,.051]],8),skin,torso,head);
const headSurface=addPart(ringMesh([[-.055,.049,.056,.018],[-.027,.075,.077,.009],[.039,.099,.089],[.119,.099,.088],[.158,.079,.074],[.176,.048,.052]],10),skin,head);

// A continuous short haircut with a slightly swept fringe and a tapered nape.
const hairSteps=24;
const hairRings=[
  [.099,.091,0,1],
  [.112,.103,.026,.85],
  [.112,.104,.119,.33],
  [.094,.091,.171,.08],
  [.065,.068,.194,0],
  [.027,.034,.199,0],
].map(([width,depth,height,hairline],ring)=>Array.from({length:hairSteps},(_,i)=>{
  const angle=i/hairSteps*2*Math.PI;
  const side=Math.sin(angle);
  const front=Math.max(0,Math.cos(angle));
  const back=Math.max(0,-Math.cos(angle));
  const edge=.031+front*(.089-.039*side)-.146*back**.65;
  const wave=.0024*Math.sin(3*angle+ring*.32);
  const radius=1-.37*back*hairline**3;
  return [width*side*radius,height+hairline*edge+wave,-.006+depth*Math.cos(angle)*radius];
}));
const hairTriangles=[[],[]];
for(let ring=1;ring<hairRings.length;ring++){
  const bottom=hairRings[ring-1],top=hairRings[ring];
  for(let i=0;i<hairSteps;i++){
    const next=(i+1)%hairSteps;
    const strand=(ring===3||ring===4)&&i>=20?1:0;
    hairTriangles[strand].push(...bottom[i],...bottom[next],...top[i],...bottom[next],...top[next],...top[i]);
  }
}
const crown=hairRings.at(-1);
for(let i=1;i<hairSteps-1;i++)hairTriangles[0].push(...crown[0],...crown[i],...crown[i+1]);
addPart(hairTriangles[0],'#292421',head);
addPart(hairTriangles[1],'#302923',head);

for(const {arm,elbow,hip,knee,foot,side} of limbs){
  addPart(ringMesh([[-.156,.061,.060],[-.070,.075,.073],[.018,.064,.067],[.040,.042,.051]],8),shirt,arm);
  addPart(ringMesh([[-.449,.030,.027],[-.375,.037,.034],[-.278,.047,.043],[-.245,.043,.041],[-.143,.051,.049]],8),skin,arm,elbow);
  addPart(ringMesh([[-.282,.018,.015,.014],[-.253,.029,.020,.012],[-.193,.031,.023],[-.171,.028,.025]],6),skin,elbow);
  const thumb=ringMesh([[-.246,.010,.011,.022],[-.220,.012,.012,.023],[-.194,.010,.010,.009]],5);
  for(let i=0;i<thumb.length;i+=3)thumb[i]-=side*.025;
  addPart(thumb,skin,elbow);
  addPart(ringMesh([[-.795,.053,.058],[-.704,.056,.057],[-.535,.063,.061],[-.412,.064,.065],[-.358,.071,.072],[-.147,.081,.085],[.032,.090,.097]],8),trousers,hip,knee);
  addPart(ringMesh([[-.070,.068,.114,.037],[-.052,.070,.119,.038],[-.016,.067,.111,.038],[.029,.052,.068,.011]],8),shoes,foot);
  addPart(ringMesh([[.043,.022,.021],[.080,.024,.021],[.098,.015,.016]],6).map((value,i)=>i%3===0?value+side*.091:value),skin,head);
}

// Project the eyes and smile onto the head so they follow its facets and head animation.
const raycaster=new T.Raycaster();
const headMesh=new T.Mesh(headSurface);
const headOrigin=head.getWorldPosition(new T.Vector3());
function facePoint(x,y){
  raycaster.ray.origin.set(x+headOrigin.x,y+headOrigin.y,1);
  raycaster.ray.direction.set(0,0,-1);
  const [{point}]=raycaster.intersectObject(headMesh,false);
  return [x,y,point.z-headOrigin.z+.0025];
}
for(const x of [-.039,.039]){
  const eye=[];
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,b=(i+1)*Math.PI/5;
    eye.push(...facePoint(x,.076),...facePoint(x+.009*Math.cos(a),.076+.013*Math.sin(a)),
      ...facePoint(x+.009*Math.cos(b),.076+.013*Math.sin(b)));
  }
  addPart(eye,ink,head);
}
const smile=[];
function smilePoint(i,edge){
  const t=i/10*2-1;
  return facePoint(t*.047,.005+.028*t*t+edge*.0048*Math.sqrt(1-t*t));
}
for(let i=0;i<10;i++){
  const a=smilePoint(i,-1),b=smilePoint(i+1,-1),c=smilePoint(i,1),d=smilePoint(i+1,1);
  if(i!==0)smile.push(...a,...b,...c);
  if(i!==9)smile.push(...b,...d,...c);
}
addPart(smile,ink,head);

const geometry=mergeVertices(mergeGeometries(parts));
const mesh=new T.SkinnedMesh(geometry,material);
mesh.name='StreetAvatar';
root.add(mesh);
mesh.bind(new T.Skeleton(bones),new T.Matrix4());


// During stance, the sole travels backwards by exactly the distance the
// character advances. At the ends of stance the shoe rolls about its heel/toe.
const walkSpeed=1.45,runSpeed=4.5;
root.userData.locomotion={walkSpeed,runSpeed};
const walk={speed:walkSpeed,period:.96,support:.60,contactZ:.35,heel:-.24,toe:.63,lift:.10};
const run={speed:runSpeed,period:.66,support:.31,contactZ:.36,heel:-.18,toe:.88,lift:.32};
const heelZ=.037-.114*Math.cos(Math.PI/8),toeZ=.037+.114*Math.cos(Math.PI/8);
const soleHeight=.07;
const xAxis=new T.Vector3(1,0,0);

function sampleCurve(keys,t){
  for(let i=1;i<keys.length;i++){
    if(t<=keys[i][0]){
      const [a,lo]=keys[i-1],[b,hi]=keys[i];
      return T.MathUtils.lerp(lo,hi,T.MathUtils.smoothstep(t,a,b));
    }
  }
  return keys.at(-1)[1];
}
const walkHipHeights=[[0,.826],[.065,.806],[.14,.847],[.25,.882],[.37,.848],[.46,.830],[.5,.826]];
function poseLeg(gait,phase,pelvisX,hipY,limb,record){
  const {hip,knee,foot}=limb;
  const airborne=phase>gait.support,travel=gait.speed*gait.period;
  const swing=airborne?(phase-gait.support)/(1-gait.support):0;
  // Smoothstep gives the swing leg the same rearward velocity at touchdown
  // and toe-off as the planted foot; position and velocity join across the seam.
  let z=gait.contactZ-travel*phase+travel*T.MathUtils.smoothstep(swing,0,1);
  const pitch=airborne
    ?sampleCurve([[0,gait.toe],[.25,gait.toe+.14],[.76,-.08],[1,gait.heel]],swing)
    :sampleCurve([[0,gait.heel],[gait.support*.18,0],[gait.support*.63,0],[gait.support,gait.toe]],phase);
  const pivotZ=pitch<0?heelZ:toeZ;
  z+=pivotZ*(1-Math.cos(pitch))+soleHeight*Math.sin(pitch);
  let y=soleHeight*Math.cos(pitch)+pivotZ*Math.sin(pitch);
  const upper=-knee.position.y,lower=-foot.position.y;
  if(airborne){
    const arc=Math.sin(Math.PI*swing)**2;
    y+=gait.lift*arc*(1.4-.72*swing);
    // On the return arc pull the shoe up within reach of a slightly bent knee.
    const reach=upper+lower-.003-.045*arc;
    y=Math.max(y,hipY-Math.sqrt(reach*reach-z*z-pelvisX*pelvisX));
  }
  const down=hipY-y,vertical=Math.hypot(down,pelvisX);
  const bend=Math.acos(T.MathUtils.clamp((vertical*vertical+z*z-upper*upper-lower*lower)/(2*upper*lower),-1,1));
  const thigh=Math.atan2(-z,vertical)-Math.atan2(lower*Math.sin(bend),upper+lower*Math.cos(bend));
  const hipRotation=new T.Quaternion().setFromEuler(new T.Euler(thigh,0,Math.atan2(-pelvisX,down),'ZXY'));
  const kneeRotation=new T.Quaternion().setFromAxisAngle(xAxis,bend);
  const shoeRotation=new T.Quaternion().setFromAxisAngle(xAxis,pitch);
  record(hip,'quaternion',hipRotation);
  record(knee,'quaternion',kneeRotation);
  record(foot,'quaternion',hipRotation.clone().multiply(kneeRotation).invert().multiply(shoeRotation));
}

function makeClip(name,duration,gait){
  const samples=gait?80:24;
  const times=Array.from({length:samples+1},(_,i)=>duration*i/samples);
  const tracks=new Map();
  function record(bone,property,value){
    const key=bone.name+'.'+property;
    if(!tracks.has(key))tracks.set(key,[]);
    tracks.get(key).push(...value.toArray());
  }
  function rotate(bone,x,y=0,z=0){
    record(bone,'quaternion',new T.Quaternion().setFromEuler(new T.Euler(x,y,z)));
  }
  for(let frame=0;frame<=samples;frame++){
    const t=(frame%samples)/samples,angle=t*2*Math.PI;
    const running=gait===run;
    const hipY=gait===walk ? sampleCurve(walkHipHeights,t%.5)
      : running ? .808-.044*Math.cos(2*angle-4*Math.PI*.145) : limbs[0].hip.position.y;
    const shift=gait ? (running ? -.013 : -.020)*Math.sin(angle) : 0;
    const lean=gait ? (running ? .16 : .042) : .006*Math.sin(angle);
    const twist=gait ? -(running ? .16 : .10)*Math.cos(angle) : 0;
    record(body,'position',new T.Vector3(shift,hipY-limbs[0].hip.position.y,0));
    rotate(torso,lean,twist,-shift*.9);
    rotate(head,-lean*.75,-twist*.68,shift*.6);
    for(const limb of limbs){
      const phase=(t+(limb.side===1 ? .5 : 0))%1;
      const wave=Math.cos(2*Math.PI*phase);
      if(gait)poseLeg(gait,phase,shift,hipY,limb,record);
      else for(const joint of [limb.hip,limb.knee,limb.foot])rotate(joint,0);
      const armSwing=gait ? (running ? .70 : .32)*wave : 0;
      rotate(limb.arm,armSwing,0,limb.side*(gait ? .105 : .115));
      rotate(limb.elbow,gait ? (running ? -1.02+.18*wave : -.29+.14*wave) : -.15);
    }
  }
  return new T.AnimationClip(name,duration,Array.from(tracks,([key,values])=>{
    const Track=key.endsWith('.position')?T.VectorKeyframeTrack:T.QuaternionKeyframeTrack;
    return new Track(key,times,values).optimize();
  }));
}
const clips=[makeClip('idle',3.4,null),makeClip('walk',walk.period,walk),makeClip('run',run.period,run)];
const jumpTimes=[0,.14,.32,.49,.63];
const jumpTracks=[];
function jumpRotation(bone,angles){
  const values=angles.flatMap(angle=>new T.Quaternion().setFromAxisAngle(xAxis,angle).toArray());
  jumpTracks.push(new T.QuaternionKeyframeTrack(bone.name+'.quaternion',jumpTimes,values));
}
for(const {arm,elbow,hip,knee,foot} of limbs){
  jumpRotation(hip,[-.13,-.32,-.43,-.18,-.07]);
  jumpRotation(knee,[.24,.57,.78,.38,.14]);
  jumpRotation(foot,[-.1,-.08,-.20,-.15,-.07]);
  jumpRotation(arm,[.12,-.36,-.47,-.22,.06]);
  jumpRotation(elbow,[-.22,-.39,-.46,-.31,-.19]);
}
clips.push(new T.AnimationClip('jump',.63,jumpTracks));
const binary=await new GLTFExporter().parseAsync(root,{binary:true,animations:clips});
const target=new URL('../dist/avatar/',import.meta.url);
await mkdir(target,{recursive:true});
await writeFile(new URL('figure.glb',target),Buffer.from(binary));
