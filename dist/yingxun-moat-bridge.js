import * as T from 'three';
import {createPavingMaterial} from './paving.js';

// Local metres. u points east along the canal, v south along the surveyed
// OSM bridge axis. The outer edges and canal centre come from both orthos.
const yingxunFrameLength=Math.hypot(1.667,7.848);
const yingxunFrameSin=1.667/yingxunFrameLength,yingxunFrameCos=7.848/yingxunFrameLength;
function yingxunFramePoint(u,v){
 return [-45.9285+u*yingxunFrameCos+v*yingxunFrameSin,676.931-u*yingxunFrameSin+v*yingxunFrameCos];
}
const [yingxunBridgeX,yingxunBridgeZ]=yingxunFramePoint(1.45,-4.35);
export const yingxunMoatBridge={
 x:yingxunBridgeX,z:yingxunBridgeZ,dx:-yingxunFrameSin,dz:-yingxunFrameCos,
 width:6.4,length:9.6,road:'南关大路',culvert:false,smallSouth:false,yingxun:true,estimated:true,
};
export function yingxunMoatPoint(u,v){
 return [yingxunBridgeX+u*yingxunFrameCos+v*yingxunFrameSin,yingxunBridgeZ-u*yingxunFrameSin+v*yingxunFrameCos];
}
export const yingxunMoatTrace=[[-42,-7.15],[-22,-5.65],[-5,-5.1],[8,-5.05],[25,-5.65],[39,-6.8]].map(p=>yingxunFramePoint(...p));
export function yingxunMoatBankWeight(x,z){
 if(x< -104||x>9||z<651||z>701)return 0;
 const across=(x+45.9285)*yingxunFrameCos-(z-676.931)*yingxunFrameSin;
 const along=(x+45.9285)*yingxunFrameSin+(z-676.931)*yingxunFrameCos;
 if(along< -17||along>8)return 0;
 return Math.max(0,Math.min(1,(50-Math.abs(across))/12));
}
export function yingxunMoatOpenApron(x,z){
 if(x< -85||x> -11||z<648||z>700)return false;
 const across=(x-yingxunBridgeX)*yingxunFrameCos-(z-yingxunBridgeZ)*yingxunFrameSin;
 const along=(x-yingxunBridgeX)*yingxunFrameSin+(z-yingxunBridgeZ)*yingxunFrameCos;
 return Math.abs(across)<29&&along<1&&along> -15||Math.abs(across)<4.8&&along>=1&&along<18;
}
// A shallow, continuous crown. The 2.2 m landings join the gate paving.
export function yingxunMoatDeckLift(station){
 const t=Math.max(0,1-(station/4.8)**2);
 return .18+.18*t;
}
// The mapped way bends west beyond the landing. Meet the trimmed 5 m wide
// first road strip at its actual z=682.7667 cross-section.
const yingxunSouthApron=[yingxunMoatPoint(-3.2,7),[-47.6,682.7666666667],[-42.6,682.7666666667],yingxunMoatPoint(3.2,7)];
const yingxunApronLevels=[.18,.1075,.1075,.18];
export function yingxunMoatApronLift(x,z){
 if(x< -49||x> -39||z<677||z>683)return undefined;
 for(const [a,b,c] of [[0,1,2],[0,2,3]]){
  const [p,q,r]=[a,b,c].map(i=>yingxunSouthApron[i]),dx=x-p[0],dz=z-p[1];
  const ax=q[0]-p[0],az=q[1]-p[1],bx=r[0]-p[0],bz=r[1]-p[1],det=ax*bz-az*bx;
  const u=(dx*bz-dz*bx)/det,v=(ax*dz-az*dx)/det;
  if(u>=-1e-7&&v>=-1e-7&&u+v<1.0000001)return yingxunApronLevels[a]*(1-u-v)+yingxunApronLevels[b]*u+yingxunApronLevels[c]*v;
 }
}

export function addYingxunMoatBridge(parent,ground,stoneTexture){
 const group=new T.Group();group.name='迎薰门 · 南关大路单孔桥';parent.add(group);
 const half=yingxunMoatBridge.width/2,span=yingxunMoatBridge.length/2;
 const deck=yingxunMoatDeckLift,parts=new Map();
 function world(u,v,y){
  const [x,z]=yingxunMoatPoint(u,v);return [x,ground(x,z)+y,z];
 }
 function face(kind,points,tint,uv){
  const batch=kind==='石栏'?'桥台与拱腹':kind;
  let data=parts.get(batch);if(!data){data={positions:[],colors:[],uv:[]};parts.set(batch,data);}
  const color=new T.Color(tint);
  for(const i of [0,1,2,0,2,3]){
   data.positions.push(...points[i]);data.colors.push(color.r,color.g,color.b);
   data.uv.push(...(uv?.[i]??[.13,.16]));
  }
 }
 function railPiece(side,a,b,baseA,baseB,topA,topB,thick,color){
  const centre=side*(half-.16),lo=centre-thick/2,hi=centre+thick/2;
  const q=(u,v,y)=>world(u,v,deck(v)+y);
  for(const u of [lo,hi])face('石栏',[q(u,a,baseA),q(u,b,baseB),q(u,b,topB),q(u,a,topA)],color);
  face('石栏',[q(lo,a,topA),q(lo,b,topB),q(hi,b,topB),q(hi,a,topA)],color);
  for(const [v,low,top] of [[a,baseA,topA],[b,baseB,topB]])
   face('石栏',[q(lo,v,low),q(hi,v,low),q(hi,v,top),q(lo,v,top)],color);
 }
 // Smooth crown and paving into both landing seams, without a second slab.
 const stations=[-span-2.2,...Array.from({length:25},(_,i)=>-span+2*span*i/24),span+2.2];
 for(let i=1;i<stations.length;i++){
  const a=stations[i-1],b=stations[i];
  face('石板桥面',[world(-half,a,deck(a)),world(-half,b,deck(b)),world(half,b,deck(b)),world(half,a,deck(a))],'#d9cfc1');
 }
 face('石板桥面',yingxunSouthApron.map(([x,z],i)=>[x,ground(x,z)+yingxunApronLevels[i],z]),'#d9cfc1');
 // A single visible opening, semi-elliptical in the absence of a dimensioned
 // elevation. The concealed soffit is plain and carries no inferred carving.
 const archV=-.75,radius=1.72,spring=-2.08,rise=1.79,bed=-3.45;
 const profile=[[-span,bed],[archV-radius,bed]];
 for(let i=0;i<=24;i++){
  const t=-Math.PI/2+i*Math.PI/24;
  profile.push([archV+radius*Math.sin(t),spring+rise*Math.cos(t)]);
 }
 profile.push([archV+radius,bed],[span,bed]);
 for(let i=1;i<profile.length;i++){
  const [a,lo]=profile[i-1],[b,hi]=profile[i];
  for(const side of [-half,half]){
   if(b-a>.001)face('桥台与拱腹',[world(side,a,lo),world(side,b,hi),world(side,b,deck(b)-.012),world(side,a,deck(a)-.012)],'#999d96',
    [[a/2,lo/2],[b/2,hi/2],[b/2,deck(b)/2],[a/2,deck(a)/2]]);
  }
  face('桥台与拱腹',[world(-half,a,lo),world(-half,b,hi),world(half,b,hi),world(half,a,lo)],'#73746b',
   [[-half/2,a/2],[-half/2,b/2],[half/2,b/2],[half/2,a/2]]);
 }
 // In both 2021 views the solid panels follow the crown, finish in low
 // sloping returns and have short projecting posts. Panel relief is unresolved.
 const end=span-.65,bays=7;
 for(const side of [-1,1]){
  railPiece(side,-span,-end,0,0,.13,.65,.30,'#ccbea5');
  railPiece(side,end,span,0,0,.65,.13,.30,'#ccbea5');
  for(let i=0;i<=bays;i++){
   const a=-end+2*end*i/bays;
   railPiece(side,a-.092,a+.092,0,0,.87,.87,.31,'#d9cbb3');
   if(i===bays)continue;
   const b=-end+2*end*(i+1)/bays;
   railPiece(side,a+.092,b-.092,0,0,.67,.67,.21,'#d0c1a7');
   railPiece(side,a+.092,b-.092,.61,.61,.69,.69,.25,'#dfd1b9');
  }
 }
 for(const [kind,data] of parts){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(data.colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));g.computeVertexNormals();
  const material=kind==='石板桥面'?createPavingMaterial('street'):new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.95});
  if(kind==='桥台与拱腹'){material.map=stoneTexture;material.bumpMap=stoneTexture;material.bumpScale=.018;}
  material.vertexColors=true;
  const mesh=new T.Mesh(g,material);mesh.name='迎薰门桥 · '+(kind==='石板桥面'?kind:'石栏、桥台与拱腹');mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
 }
 group.userData={...yingxunMoatBridge,clearArch:radius*2,estimated:true};return group;
}
