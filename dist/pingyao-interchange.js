import * as T from 'three';
import {mapData} from './map-data.js';
import {makeGrid,projectOnSegment,segments} from './geography.js';
import {createStreetSurfaceMaterial} from './street-surfaces.js';
import {westGroundHeight} from './west-terrain.js';

// WGS84 OSM ways projected once onto the existing metre grid (source JSON in data/).
const tollPaths={
 123740441:[[-318.9,4190.3],[-266.3,4157.7],[-222.2,4137.3],[-168.7,4128.1],[-84.2,4124.1],[-40.1,4110.8],[-15.8,4091.7],[12.3,4069.7],[25,4043.9],[34,4021.9],[35,3975.2],[25.5,3933.9]],
 123740443:[[-91,3674.3],[-66.1,3764.8],[-59.9,3813.2],[-70.4,3878.3],[-80.3,3907.8],[-110.3,3959.1],[-132.2,3995.4]],
 229950803:[[232.4,3676.4],[130.2,3747.9],[95.6,3762.4],[62,3769.2],[32.3,3769.1],[-3,3760.5],[-32.5,3739.1],[-51.9,3713.3],[-65.1,3688.9],[-80.9,3661.2]],
 229950806:[[-139.1,3552.4],[-91,3674.3]],
 229950807:[[-80.9,3661.2],[-119.6,3546.7]],
 229950810:[[-91,3674.3],[-3.9,3862.3]],
 229950812:[[-33.4,4095.1],[-78.2,4108.6],[-103.5,4098.6],[-120.3,4075.3],[-124.6,4041.1],[-114.5,4015.3],[-101.1,3989.6]],
 1469964253:[[20.8,3934.7],[30.5,3990.9],[26.7,4029.1],[6.6,4065.6],[-33.4,4095.1]],
 1469964254:[[-3.9,3862.3],[20.8,3934.7]],
 1469964255:[[0.4,3861.5],[-41.6,3753.6],[-80.9,3661.2]],
 1469964256:[[25.5,3933.9],[0.4,3861.5]]
};
const tollFlat=[[123740443],[229950803],[229950806],[229950807],[229950812],[123740441,6]];
const tollHeight=6.60,tollBase=.1075;
const tollSmooth=t=>t*t*(3-2*t);
const tollAverage=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const tollLength=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
function tollCurve(points){
 const path=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)));
 return t=>{const q=path.getPointAt(t);return [q.x,q.z];};
}
function tollFlatPoints(id,count){
 const original=tollPaths[id].slice(0,count),length=segments(original).reduce((n,s)=>n+s.length,0);
 if(original.length===2)return original;
 const f=tollCurve(original),steps=Math.ceil(length/5);
 return Array.from({length:steps+1},(_,i)=>f(i/steps));
}
const tollDrivePaths=new Map(tollFlat.map(([id,count])=>[id,tollFlatPoints(id,count)]));
const tollSurfaceRuns=[...tollDrivePaths.values()].flatMap(path=>{
 return segments(path).map(({start:a,end:b})=>({a,b,width:5.3,surface:'road-asphalt',infill:true,markings:[],gaps:[],chainage:0}));
});
export function pingyaoInterchangeRoadRuns(){return tollSurfaceRuns;}
// The bridge is one physical deck serving two opposite OSM ways. Each side
// meets its own surveyed fork. Smooth curves retain the shared fork endpoints.
const tollNorthA=tollCurve(tollPaths[229950810]),tollNorthB=tollCurve(tollPaths[1469964255].toReversed());
const tollBridgeA=tollCurve(tollPaths[1469964254]),tollBridgeB=tollCurve(tollPaths[1469964256].toReversed());
const tollSouthA=tollCurve(tollPaths[1469964253]),tollSouthB=tollCurve(tollPaths[123740441].slice(5).toReversed());
const tollSections=[];
for(const [fa,fb,count,height,kind,wayA,wayB] of [
 [tollNorthA,tollNorthB,54,t=>tollHeight*tollSmooth(Math.max(0,(t-8/54)/(1-8/54))),'approach',229950810,1469964255],
 [tollBridgeA,tollBridgeB,20,()=>tollHeight,'bridge',1469964254,1469964256],
 [tollSouthA,tollSouthB,52,t=>tollHeight*(1-tollSmooth(t)),'approach',1469964253,123740441]
]){
 const laneA=[],laneB=[];
 for(let i=0;i<=count;i++){
  const t=i/count,a=fa(t),b=fb(t);
  laneA.push(a);laneB.push(b);if(i===0&&tollSections.length)continue;
  tollSections.push({a,b,center:tollAverage(a,b),lift:height(t),kind});
  if(i&&kind==='approach'&&height(t)===0&&height((i-1)/count)===0){
   for(const lane of [laneA,laneB])tollSurfaceRuns.push({a:lane.at(-2),b:lane.at(-1),width:5.3,surface:'road-asphalt',infill:true,markings:[],gaps:[],chainage:0});
  }
 }
 tollDrivePaths.set(wayA,laneA);
 const existing=tollDrivePaths.get(wayB)??[];
 tollDrivePaths.set(wayB,existing.slice(0,-1).concat(laneB.reverse()));
}
export const pingyaoInterchangeNavigation=[...tollDrivePaths].map(([id,points])=>['motorway_link',5.3,'平遥收费站匝道',points,id]);
const tollFaces=[],tollSurfaceGrid=makeGrid(14);
for(const [i,row] of tollSections.entries()){
 const last=tollSections[Math.max(0,i-1)].center,next=tollSections[Math.min(tollSections.length-1,i+1)].center;
 const len=tollLength(last,next),nx=(next[1]-last[1])/len,nz=(last[0]-next[0])/len;
 const w=(row.b[0]-row.a[0])*nx+(row.b[1]-row.a[1])*nz;
 const offsetLane=(key,d)=>{
  const p=row[key],prev=tollSections[Math.max(0,i-1)][key],next=tollSections[Math.min(tollSections.length-1,i+1)][key];
  // At the ground-to-grade seam use the exact perpendicular of the last flat
  // road segment, so both meshes share the same two edge vertices.
  const q=row.lift===0&&tollSections[i+1]?.lift>0?p:next,len=tollLength(prev,q);
  return [p[0]+(q[1]-prev[1])*d/len,p[1]-(q[0]-prev[0])*d/len];
 };
 const split=tollSmooth(T.MathUtils.clamp((w-5.6)/1.6,0,1)),at=(p)=>[p[0],westGroundHeight(...p)+tollBase+row.lift,p[1]];
 const inner=(key,offsetM)=>offsetLane(key,offsetM).map((v,k)=>row.center[k]+(v-row.center[k])*split);
 row.points=[offsetLane('a',-2.65),inner('a',2.65),inner('b',-2.65),offsetLane('b',2.65)].map(at);
 row.n=[nx,nz];if(!i)continue;
 const prev=tollSections[i-1];
 if(prev.lift===0&&row.lift===0)continue;
 for(const j of [0,2]){
  const a=prev.points[j],b=row.points[j],c=row.points[j+1],d=prev.points[j+1];
  for(const face of [[a,b,c],[a,c,d]]){
   const xs=face.map(p=>p[0]),zs=face.map(p=>p[2]);
   tollFaces.push(face);tollSurfaceGrid.add(face,Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs));
  }
 }
}
function tollDeckHeight(x,z){
 if(x< -110||x>49||z<3655||z>4120)return undefined;
 for(const [a,b,c] of tollSurfaceGrid.at(x,z)){
  const bx=b[0]-a[0],bz=b[2]-a[2],cx=c[0]-a[0],cz=c[2]-a[2],px=x-a[0],pz=z-a[2],den=bx*cz-bz*cx;
  if(Math.abs(den)<1e-8)continue;
  const u=(px*cz-pz*cx)/den,v=(bx*pz-bz*px)/den;
  if(u>=-.000001&&v>=-.000001&&u+v<=1.000001)return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
 }
}
export function pingyaoInterchangeHeight(x,z,feetY){
 const top=tollDeckHeight(x,z);
 if(top===undefined)return undefined;
 const lower=westGroundHeight(x,z);
 // A person or car arriving along G5 must remain below the elevated deck.
 if(feetY!==undefined)return Math.abs(top-feetY)<=Math.abs(lower-feetY)+.7?top:undefined;
 return top-lower<.7?top:undefined;
}
export function pingyaoInterchangeReserved(x,z,pad=0){
 if(x< -325-pad||x>239+pad||z<3540-pad||z>4196+pad)return false;
 if(tollDeckHeight(x,z)!==undefined)return true;
 for(const {a,b} of tollSurfaceRuns){
  if(projectOnSegment([x,z],{start:a,end:b,length:tollLength(a,b)}).distance<=2.65+pad)return true;
 }
 if(pad>0)for(const row of tollSections)for(const p of [row.a,row.b])if(tollLength([x,z],p)<3.8+pad)return true;
 return false;
}

function tollGeometry(root,name,vertices,mat,upward=false){
 // Along a rail line, the left-to-right ordering depends on its survey
 // direction. Keep the visible top faces and their shadow bias facing up.
 if(upward)for(let i=0;i<vertices.length;i+=9){
  const normalY=(vertices[i+5]-vertices[i+2])*(vertices[i+6]-vertices[i])
    -(vertices[i+3]-vertices[i])*(vertices[i+8]-vertices[i+2]);
  if(normalY<0)for(let k=0;k<3;k++){
   const a=i+3+k,b=i+6+k;[vertices[a],vertices[b]]=[vertices[b],vertices[a]];
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 const uv=[];for(let i=0;i<vertices.length;i+=3)uv.push(vertices[i],vertices[i+2]);
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);return mesh;
}
function tollQuad(buffer,a,b,c,d){buffer.push(...a,...b,...c,...a,...c,...d);}
const tollDown=(p,d)=>[p[0],p[1]-d,p[2]];
export function addPingyaoInterchange(scene){
 const root=new T.Group();root.name='平遥收费站 · 互通匝道与跨京昆高速桥';scene.add(root);
 const surface=createStreetSurfaceMaterial('road-asphalt');surface.side=T.DoubleSide;
 // The opaque girder below supplies the bridge's shadow. The thin
 // wearing course receives it from railings and the railway overhead.
 tollGeometry(root,'收费站双向匝道 · 桥面与渐坡',tollFaces.flat(2),surface).castShadow=false;
 const slopes=[],concrete=[],rails=[],posts=[],line=(p,n,d,h)=>[p[0]+n[0]*d,p[1]+h,p[2]+n[1]*d];
 for(let i=1;i<tollSections.length;i++){
  const a=tollSections[i-1],b=tollSections[i],span=b.kind==='bridge';
  if(a.lift===0&&b.lift===0)continue;
  for(const j of [0,3]){
   const side=j===0?-1:1,p=a.points[j],q=b.points[j];
   if(span){
    tollQuad(concrete,p,q,tollDown(q,.92),tollDown(p,.92));
    const lip=-side*.17;
    tollQuad(concrete,line(p,a.n,lip,0),line(q,b.n,lip,0),line(q,b.n,lip,.19),line(p,a.n,lip,.19));
    tollQuad(concrete,line(p,a.n,lip,.19),line(q,b.n,lip,.19),line(q,b.n,0,.19),line(p,a.n,0,.19));
    for(const h of [.46,.73])tollQuad(rails,line(p,a.n,.09*side,h),line(q,b.n,.09*side,h),line(q,b.n,.09*side,h+.10),line(p,a.n,.09*side,h+.10));
    if(i%2===0){
     const dx=b.center[0]-a.center[0],dz=b.center[1]-a.center[1],d=Math.hypot(dx,dz),f=k=>[p[0]+dx/d*k,p[1],p[2]+dz/d*k];
     tollQuad(posts,f(-.055),f(.055),tollDown(f(.055),-.85),tollDown(f(-.055),-.85));
    }
   }else{
    const toe=(r,p)=>{const x=p[0]+r.n[0]*side*r.lift*1.13,z=p[2]+r.n[1]*side*r.lift*1.13;return [x,westGroundHeight(x,z)-.05,z];};
    tollQuad(slopes,p,q,toe(b,q),toe(a,p));
   }
  }
  if(span)tollQuad(concrete,tollDown(a.points[0],.92),tollDown(b.points[0],.92),tollDown(b.points[3],.92),tollDown(a.points[3],.92));
  else if(tollLength([a.points[1][0],a.points[1][2]],[a.points[2][0],a.points[2][2]])>.002||
          tollLength([b.points[1][0],b.points[1][2]],[b.points[2][0],b.points[2][2]])>.002)tollQuad(slopes,a.points[1],b.points[1],b.points[2],a.points[2]);
  if((a.kind==='bridge')!==span){
   const p=a.points[0],q=a.points[3];tollQuad(concrete,p,q,[q[0],-.12,q[2]],[p[0],-.12,p[2]]);
   for(const j of [0,3]){
    const curb=a.points[j],side=j===0?-1:1,foot=line(curb,a.n,side*a.lift*1.13,0);
    slopes.push(...curb,curb[0],-.12,curb[2],foot[0],-.12,foot[2]);
   }
  }
 }
 const matte=tint=>new T.MeshStandardMaterial({color:tint,side:T.DoubleSide,roughness:.93});
 const bank=matte('#84906f');bank.shadowSide=T.BackSide;
 tollGeometry(root,'互通引道 · 土坡与夹带',slopes,bank,true);
 tollGeometry(root,'收费站匝道桥 · 梁腹与两端桥台',concrete,matte('#aaa89c'));
 tollGeometry(root,'收费站匝道桥 · 外侧护栏',rails.concat(posts),matte('#a6a9a3'));
 root.userData.crossingWays=[1469964254,1469964256];return root;
}

// Two mapped tracks (OSM 297332760 and 1029917152) pass above the north
// ramps. Retain the original track paths and the normal renderer beyond the
// local transition. No surveyed longitudinal railway profile is available.
const tollRailPaths=mapData.rail.filter(p=>p.some(([x,z])=>Math.abs(x-20)<4&&Math.abs(z-3700)<9));
const tollRailParts=tollRailPaths.map(p=>p.filter(([x])=>x>=-478&&x<=522).sort((a,b)=>a[0]-b[0]));
export function pingyaoOwnsRail(points,l){
 return tollRailPaths.includes(points)&&[l.start,l.end].every(([x])=>x>=-478&&x<=522);
}
function tollTrackPoint(path,t){
 const x=path[0][0]*(1-t)+path.at(-1)[0]*t;
 const i=path.findIndex(p=>p[0]>=x-.0000001);
 if(i<=0)return i<0?path.at(-1):path[0];
 const a=path[i-1],b=path[i];return [x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])];
}
function tollRailLift(x,lo,hi){
 const t=T.MathUtils.clamp(Math.min((x-lo)/(-125-lo),(hi-x)/(hi-45)),0,1),ease=.06;
 return 8.95*(t<ease?t*t/(2*ease):t>1-ease?1-ease-(1-t)**2/(2*ease):t-ease/2)/(1-ease);
}
export function addPingyaoRailCrossing(scene,roads){
 const root=new T.Group();root.name='大西高速线 · 收费站匝道上方高架';scene.add(root);
 const steel=[],beam=[],ballast=[],piers=[];
 const roadLines=roads.flatMap(r=>segments(r[3]).filter(l=>Math.max(l.start[0],l.end[0])>-490&&Math.min(l.start[0],l.end[0])<536&&
  Math.max(l.start[1],l.end[1])>3365&&Math.min(l.start[1],l.end[1])<4000).map(l=>({l,w:r[1]})));
 const count=210,rows=[];
 for(let i=0;i<=count;i++){
  const tracks=tollRailParts.map(p=>tollTrackPoint(p,i/count)).sort((a,b)=>a[1]-b[1]),center=tollAverage(...tracks);
  rows.push({tracks,center});
 }
 const lo=rows[0].center[0],hi=rows.at(-1).center[0];
 let spacing=0;
 for(const [i,row] of rows.entries()){
  const p=rows[Math.max(0,i-1)].center,q=rows[Math.min(rows.length-1,i+1)].center,d=tollLength(p,q);
  const tx=(q[0]-p[0])/d,tz=(q[1]-p[1])/d,nx=-tz,nz=tx;
  const [x,z]=row.center,y=westGroundHeight(x,z)+.092+tollRailLift(x,lo,hi),drop=Math.min(1.26,Math.max(.09,y+.09));
  const at=(pt,off,h=0)=>[pt[0]+off*nx,y+h,pt[1]+off*nz],north=row.tracks[0],south=row.tracks[1];
  row.outer=[at(north,-2.05),at(south,2.05)];row.low=row.outer.map(p=>tollDown(p,drop));
  row.rails=row.tracks.flatMap(pt=>[-.7175,.7175].map(v=>[at(pt,v-.048,.055),at(pt,v+.048,.055)]));
  if(!i)continue;
  const old=rows[i-1];spacing+=tollLength(old.center,row.center);
  tollQuad(ballast,old.outer[0],row.outer[0],row.outer[1],old.outer[1]);
  for(const k of [0,1])tollQuad(beam,old.outer[k],row.outer[k],row.low[k],old.low[k]);
  tollQuad(beam,old.low[0],row.low[0],row.low[1],old.low[1]);
  for(let k=0;k<4;k++)tollQuad(steel,old.rails[k][0],row.rails[k][0],row.rails[k][1],old.rails[k][1]);
  if(spacing<34||y<2||pingyaoInterchangeReserved(x,z,5)||roadLines.some(({l,w})=>projectOnSegment([x,z],l).distance<w/2+4))continue;
  spacing=0;
  const corner=(u,v,h)=>[x+u*tx+v*nx,h,z+u*tz+v*nz];
  for(const [hx,hz,bot,top] of [[1.1,1.75,westGroundHeight(x,z)-.08,y-drop-.55],[1.35,3.55,y-drop-.55,y-drop]]){
   const ring=[[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]];
   for(let j=0;j<4;j++){
    const a=ring[j],b=ring[(j+1)%4];
    tollQuad(piers,corner(...a,bot),corner(...b,bot),corner(...b,top),corner(...a,top));
   }
  }
 }
 const material=color=>new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.86});
 tollGeometry(root,'大西高架 · 梁侧梁底',beam,material('#b8b5a7'));
 tollGeometry(root,'大西高架 · 双线道床',ballast,material('#8c8a7d'),true).castShadow=false;
 tollGeometry(root,'大西高架 · 标准轨距四股钢轨',steel,material('#797b76'),true).castShadow=false;
 tollGeometry(root,'大西高架 · 避开下穿车道的支承',piers,material('#aaa89b'));
 return root;
}
