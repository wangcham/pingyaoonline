import * as T from 'three';
import {segments,sample,projectOnSegment} from './geography.js';
import {createStreetSurfaceMaterial} from './street-surfaces.js';

// OSM toll-booth node midpoint. Positive v faces the expressway; u runs
// along the canopy. All dimensions and the imagery comparison are in
// data/street-review-20261209/pingyao-toll-plaza.json.
const plazaOrigin=[-129.38,3549.54],plazaYaw=19*Math.PI/180;
const plazaC=Math.cos(plazaYaw),plazaS=Math.sin(plazaYaw),plazaY=.1075;
export function tollPlazaWorld(u,v){
 return [plazaOrigin[0]+plazaC*u+plazaS*v,plazaOrigin[1]-plazaS*u+plazaC*v];
}
function plazaLocal([x,z]){
 x-=plazaOrigin[0];z-=plazaOrigin[1];
 return [plazaC*x-plazaS*z,plazaS*x+plazaC*z];
}
const plazaNorth=-170,plazaSouth=110;
// The last pieces of the two city roads and the two motorway links. The
// cross-sections at each end must match the original road mesh exactly.
const plazaRoads=[
 {width:10,points:[[-268.8,3135.7],[-184.8,3421.8],[-169.5,3465.5],[-139.1,3552.4]]},
 {width:10,points:[[-250.3,3133.5],[-167.9,3412.2],[-119.6,3546.7]]},
 {width:5.3,points:[[-139.1,3552.4],[-91,3674.3]]},
 {width:5.3,points:[[-119.6,3546.7],[-80.9,3661.2]]}
];
const plazaRoadSegments=plazaRoads.flatMap(r=>segments(r.points).map(line=>({...line,width:r.width})));
function plazaCrossSection(road,v){
 for(const line of segments(road.points)){
  const [,a]=plazaLocal(line.start),[,b]=plazaLocal(line.end),t=(v-a)/(b-a);
  if(t<0||t>1)continue;
  const p=sample(line,t),nx=(line.end[1]-line.start[1])/line.length,nz=(line.start[0]-line.end[0])/line.length;
  return [-1,1].map(sign=>plazaLocal([p[0]+sign*nx*road.width/2,p[1]+sign*nz*road.width/2])).sort((a,b)=>a[0]-b[0]);
 }
 throw new Error('Missing toll plaza approach');
}
const plazaEnd=(v,roads)=>roads.flatMap(road=>plazaCrossSection(road,v)).sort((a,b)=>a[0]-b[0]);
// Four values per row are the west edge, the two directional inner edges,
// and the east edge. In the concrete apron the inner edges coincide.
const plazaRows=[plazaEnd(plazaNorth,plazaRoads.slice(0,2)),
 ...[
  [-147,-18.9,-3.1,3.4,18.8],[-131,-19.6,-.6,.6,20.4],[-95,-21.2,0,0,22.5],
  [-82,-21.7,0,0,25.6],[-50,-22.7,0,0,29.1],[-15,-24.0,0,0,33.1],
  [5,-23.8,0,0,34.3],[30,-22.7,0,0,34.0],[63,-20.3,0,0,32.7],
  [79,-17.8,0,0,30.8],[93,-13.9,-.2,.3,24.2]
 ].map(([v,...edges])=>edges.map(u=>[u,v])),plazaEnd(plazaSouth,plazaRoads.slice(2))];

// Remove only the corresponding original road pieces under the new apron.
// Preserve paint phase and both original roads outside our two handoffs.
export function tollPlazaRoadRuns(runs){
 return runs.flatMap(run=>{
  const {a,b}=run;
  if(Math.min(a[0],b[0])>-70||Math.max(a[0],b[0])< -210||Math.min(a[1],b[1])>3680||Math.max(a[1],b[1])<3370)return [run];
  if(!plazaRoadSegments.some(l=>Math.abs(l.width-run.width)<.02&&projectOnSegment(a,l).distance<.12&&projectOnSegment(b,l).distance<.12))return [run];
  const [,v0]=plazaLocal(a),[,v1]=plazaLocal(b);
  const start=Math.max(0,Math.min((plazaNorth-v0)/(v1-v0),(plazaSouth-v0)/(v1-v0)));
  const end=Math.min(1,Math.max((plazaNorth-v0)/(v1-v0),(plazaSouth-v0)/(v1-v0)));
  if(end<=start)return [run];
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),line={start:a,end:b};
  return [[0,start],[end,1]].filter(([lo,hi])=>hi-lo>1e-6).map(([lo,hi])=>({...run,
   a:sample(line,lo),b:sample(line,hi),chainage:run.chainage+lo*length}));
 });
}
export function tollPlazaReserved(x,z,pad=0){
 if(x< -230-pad||x> -55+pad||z<3368-pad||z>3666+pad)return false;
 const [u,v]=plazaLocal([x,z]);
 for(let i=1;i<plazaRows.length;i++){
  const a=plazaRows[i-1],b=plazaRows[i],v0=a[1][1],v1=b[1][1];
  if(v<v0-pad||v>v1+pad)continue;
  const t=Math.min(1,Math.max(0,(v-v0)/(v1-v0)));
  const edge=k=>a[k][0]+(b[k][0]-a[k][0])*t;
  if(u>=edge(0)-pad&&u<=edge(3)+pad)return true;
 }
 return false;
}

const islandAxes=Array.from({length:9},(_,i)=>-16.2+i*5.4);
const boothAxes=[0,5.4,10.8,16.2];
const gapAxes=[-20,...islandAxes.slice(0,-1).map(u=>u+2.7),30.6];
export const tollPlazaDrivingLanes=gapAxes.map(u=>Object.assign(
 ['service',3.8,'平遥收费站通道',[tollPlazaWorld(u,-43),tollPlazaWorld(u,42)]],{spawnOnCenter:true}));

function plazaPavement(root){
 const surfaces=new Map();
 for(let i=1;i<plazaRows.length;i++){
  const a=plazaRows[i-1],b=plazaRows[i],key=a[1][1]>=-95&&b[1][1]<=63?'road-concrete':'road-asphalt';
  if(!surfaces.has(key))surfaces.set(key,[]);
  for(const j of [0,2])for(const p of [a[j],b[j],b[j+1],a[j],b[j+1],a[j+1]])surfaces.get(key).push(p[0],plazaY,p[1]);
 }
 for(const [key,data] of surfaces){
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(data,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(data.filter((_,i)=>i%3!==1),2));geom.computeVertexNormals();
  const mesh=new T.Mesh(geom,createStreetSurfaceMaterial(key));mesh.name=key==='road-concrete'?'平遥收费广场 · 混凝土路面':'平遥收费广场 · 沥青渐变段';
  mesh.userData.roadSurface=true;mesh.receiveShadow=true;root.add(mesh);
 }
}

function plazaGraphicalMaterial(kind){
 const canvas=document.createElement('canvas'),letter=kind!=='stripe';
 canvas.width=letter?256:128;canvas.height=letter?256:64;
 const ctx=canvas.getContext('2d');
 if(letter){
  ctx.font='bold 216px "SimSun","Songti SC",serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#b37a24';ctx.fillText(kind,130,132);ctx.fillStyle='#e5b54b';ctx.fillText(kind,127,128);
 }else{
  ctx.fillStyle='#e4b428';ctx.fillRect(0,0,128,64);ctx.fillStyle='#a63227';
  for(let i=-72;i<160;i+=32){ctx.beginPath();ctx.moveTo(i,64);ctx.lineTo(i+16,64);ctx.lineTo(i+64,0);ctx.lineTo(i+48,0);ctx.closePath();ctx.fill();}
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 return new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,transparent:letter,alphaTest:letter?.3:0,roughness:.8});
}

export function addPingyaoTollPlaza(scene){
 const root=new T.Group();root.name='京昆高速 · 平遥收费广场';root.position.set(plazaOrigin[0],0,plazaOrigin[1]);root.rotation.y=plazaYaw;scene.add(root);
 plazaPavement(root);
 const colors={kerb:'#aaa89c',nose:'#c5b68b',base:'#605e57',booth:'#adb0a8',glass:'#4b646b',frame:'#7b8583',
  post:'#777955',truss:'#a39870',fascia:'#9e302c',roof:'#58789d',roofSeam:'#708ca7',support:'#615e4b'};
 const groups=new Map(),dummy=new T.Object3D(),up=new T.Vector3(0,1,0);
 function put(role,x,y,z,w,h,d,quaternion){
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
  if(quaternion)dummy.quaternion.copy(quaternion);else dummy.quaternion.identity();
  dummy.updateMatrix();if(!groups.has(role))groups.set(role,[]);groups.get(role).push(dummy.matrix.clone());
 }
 function beam(role,a,b,w){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),dir=q.clone().sub(p),length=dir.length(),centre=p.lerp(q,.5);
  put(role,centre.x,centre.y,centre.z,w,length,w,new T.Quaternion().setFromUnitVectors(up,dir.divideScalar(length)));
 }
 // Two shorter southern island tails can be distinguished in both overhead
 // views. The nine islands indicate separators; staffed lanes are unconfirmed.
 const stripe=plazaGraphicalMaterial('stripe');
 for(const [i,u] of islandAxes.entries()){
  const north=-23.5,south=i<2?11.5:18.7;
  const outline=[[-.37,north],[.37,north],[.86,north+2.2],[.86,south-2.4],[.40,south],[-.40,south],[-.86,south-2.4],[-.86,north+2.2]];
  const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)));
  const geo=new T.ExtrudeGeometry(shape,{depth:.27,bevelEnabled:false});geo.rotateX(-Math.PI/2);
  const island=new T.Mesh(geo,new T.MeshStandardMaterial({color:colors.kerb,roughness:.94}));island.name='收费岛 · '+(i+1);island.position.set(u,plazaY,0);island.receiveShadow=true;root.add(island);
  // Low frontal protectors, with the striping seen from the motorway side
  // in the 2005 photo. No current lane-state or tariff displays are known.
  if(i>=3){
   put('nose',u,.71,south-2.65,1.42,.68,2.05);
   const mark=new T.Mesh(new T.PlaneGeometry(1.4,.65),stripe);mark.name='历史照片式样 · 岛头防撞斜纹';mark.position.set(u,.71,south-1.612);root.add(mark);
  }
 }
 for(const u of boothAxes){
  put('base',u,.49,-2.4,1.52,.22,3.18);put('booth',u,1.21,-2.4,1.45,1.22,3.08);
  put('glass',u,2.36,-2.4,1.40,1.07,2.99);put('booth',u,2.99,-2.4,1.52,.18,3.15);
  for(const du of [-.72,.72])for(const dv of [-1.49,0,1.49])put('frame',u+du,2.37,-2.4+dv,.065,1.1,.075);
  put('frame',u,1.84,-.87,1.52,.09,.07);
 }
 const left=-24,right=34,back=-13,front=5,mid=-4;
 for(const u of [-22.6,0,21.6,32.4])for(const v of [back+1.1,front-1.1]){
  put('post',u,3.12,v,.42,5.98,.42);put('base',u,.38,v,.72,.54,.72);
 }
 for(const v of [back+.4,mid,front-.4]){
  const top=v===mid?7.97:7.57;
  put('truss',5,5.92,v,58,.15,.15);put('truss',5,top,v,58,.17,.17);
  for(let i=0;i<22;i++){const a=left+i*58/22,b=left+(i+1)*58/22;beam('truss',[a,i%2?top:5.92,v],[b,i%2?5.92:top,v],.13);}
 }
 for(let i=0;i<=11;i++){const u=left+i*58/11;
  beam('truss',[u,7.56,back],[u,7.98,mid],.11);beam('truss',[u,7.98,mid],[u,7.56,front],.11);
  put('support',u,6.0,mid,.075,.09,front-back);
  if(i>0&&i<11){
   beam('roofSeam',[u,7.74,back+.12],[u,8.19,mid],.064);
   beam('roofSeam',[u,8.19,mid],[u,7.74,front-.12],.064);
  }
 }
 for(const v of [back,front])put('fascia',5,7.29,v,58,.71,.20);
 for(const u of [left,right])put('fascia',u,7.29,mid,.21,.71,front-back);
 for(const sign of [-1,1]){
  const v=mid+sign*4.5,tilt=sign*Math.atan2(.45,9);
  put('roof',5,7.86,v,58,.18,Math.hypot(9,.45),new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),tilt));
 }
 put('roofSeam',5,8.11,mid,58,.09,.22);
 for(const [char,u] of [['平',-6],['遥',14]]){
  for(const du of [-1.03,1.03])put('support',u+du,8.53,front-.15,.055,2.45,.055);
  for(const dy of [7.72,8.66,9.66])put('support',u,dy,front-.15,2.1,.048,.055);
  const text=new T.Mesh(new T.PlaneGeometry(2.28,2.24),plazaGraphicalMaterial(char));text.name='历史照片站名 · '+char;text.position.set(u,8.68,front-.105);root.add(text);
 }
 const unit=new T.BoxGeometry(1,1,1);
 for(const [role,matrices] of groups){
  const mesh=new T.InstancedMesh(unit,new T.MeshStandardMaterial({color:colors[role],roughness:role==='glass'?.36:.83}),matrices.length);
  matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.name='收费棚 · '+role;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
 }
 return root;
}
