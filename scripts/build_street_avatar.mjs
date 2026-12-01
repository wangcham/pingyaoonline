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


function makeClip(name,duration,movement){
  const times=Array.from({length:13},(_,index)=>duration*index/12);
  const tracks=new Map();
  function record(bone,property,value){
    const key=bone.name+'.'+property;
    if(!tracks.has(key))tracks.set(key,[]);
    tracks.get(key).push(...value.toArray());
  }
  function rotate(bone,x,y=0,z=0){
    record(bone,'quaternion',new T.Quaternion().setFromEuler(new T.Euler(x,y,z)));
  }
  for(const time of times){
    const phase=2*Math.PI*time/duration;
    const {stride,lift,swing,lean,bounce}=movement;
    record(body,'position',new T.Vector3(0,bounce*(1-Math.cos(2*phase))-.004*Math.sin(phase),0));
    rotate(torso,lean,swing*.12*Math.sin(phase),swing*.035*Math.cos(phase));
    rotate(head,-lean*.34,.04*Math.sin(phase),-.025*Math.cos(phase));
    for(const {arm,elbow,hip,knee,foot,side} of limbs){
      const cycle=phase+(side===1?Math.PI:0);
      const wave=Math.sin(cycle);
      const thigh=-wave*stride;
      const flex=Math.max(0,Math.sin(cycle-1.05))*lift;
      rotate(hip,thigh);
      rotate(knee,flex);
      rotate(foot,-.8*(thigh+flex));
      rotate(arm,wave*swing,0,side*(.14+Math.max(0,wave)*swing*.07));
      rotate(elbow,-.13-swing*(.35+.32*wave));
    }
  }
  return new T.AnimationClip(name,duration,Array.from(tracks,([key,values])=>{
    const Track=key.endsWith('.position')?T.VectorKeyframeTrack:T.QuaternionKeyframeTrack;
    return new Track(key,times,values).optimize();
  }));
}
const clips=[
  makeClip('idle',3.4,{stride:0,lift:0,swing:0,lean:0,bounce:0}),
  makeClip('walk',.86,{stride:.39,lift:.64,swing:.35,lean:.05,bounce:.013}),
  makeClip('run',.62,{stride:.78,lift:1.28,swing:.78,lean:.20,bounce:.033}),
];
const binary=await new GLTFExporter().parseAsync(root,{binary:true,animations:clips});
const target=new URL('../dist/avatar/',import.meta.url);
await mkdir(target,{recursive:true});
await writeFile(new URL('figure.glb',target),Buffer.from(binary));

