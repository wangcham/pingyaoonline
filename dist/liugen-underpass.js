import * as T from 'three';
import {citySurfaceRoads} from './city-extension.js';
import {roadEvidenceFor} from './road-evidence.js';
import {createStreetSurfaceMaterial} from './street-surfaces.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {pointInRing} from './geography.js';

// u runs east along Liugen Street. v is positive to the south. Both portals
// of the long cover and the separate pedestrian crossing use the average
// chainage of the two mapped directional endpoints.
const liugenOx=-607.15,liugenOz=1073.70,liugenAngle=Math.atan2(-.191,1);
const liugenC=Math.cos(liugenAngle),liugenS=Math.sin(liugenAngle);
export const liugenWorld=(u,v)=>[liugenOx+u*liugenC-v*liugenS,liugenOz+u*liugenS+v*liugenC];
const liugenLocal=([x,z])=>[(x-liugenOx)*liugenC+(z-liugenOz)*liugenS,-(x-liugenOx)*liugenS+(z-liugenOz)*liugenC];
const liugenWestbound=[28605751,749951300,749951373,749951296,749951273];
const liugenEastbound=[749951330,749951372,749951377,749951299,749951269];
const liugenSideWays=[749951352,945644404,945644403],liugenSquareId=792911129;
const liugenIds=new Set([...liugenWestbound,...liugenEastbound,...liugenSideWays,liugenSquareId]);
const liugenWays=new Map();
for(const road of citySurfaceRoads){
 const id=roadEvidenceFor(road).id;
 if(liugenIds.has(id))liugenWays.set(id,road);
}
function liugenProfile(ids){
 const sorted=ids.flatMap(id=>liugenWays.get(id)[3].map(liugenLocal)).sort((a,b)=>a[0]-b[0]);
 return sorted.filter((p,i)=>!i||p[0]-sorted[i-1][0]>.001);
}
const liugenNorth=liugenProfile(liugenWestbound),liugenSouth=liugenProfile(liugenEastbound),liugenSide=liugenProfile(liugenSideWays);
const liugenU=(x,z)=>liugenLocal([x,z])[0];
export const liugenStations={
 west:liugenU(-850,1117),westPortal:0,eastPortal:liugenU(-149.45,988.55),
 sideWest:liugenU(-207.5,971.9),sideLow:liugenU(-106,976),
 shortWest:liugenU(-18.05,962.8),shortEast:liugenU(30.65,953.3),
 east:liugenU(195,920),sideEast:liugenU(241.8,906.6)
};
const L=liugenStations,liugenSurfaceY=.1075,liugenWall=.48,liugenSoffit=-.69;
const liugenSmooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
function liugenAcross(profile,u){
 const i=profile.findIndex(p=>p[0]>=u);
 if(i===0)return profile[0][1];
 if(i<0)return profile.at(-1)[1];
 const [a,b]=[profile[i-1],profile[i]];return a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);
}
function liugenMainFloor(u){
 if(u<0)return liugenSurfaceY-5.85*liugenSmooth((u-L.west)/-L.west);
 if(u>L.shortEast)return liugenSurfaceY-5.85*(1-liugenSmooth((u-L.shortEast)/(L.east-L.shortEast)));
 return liugenSurfaceY-5.85;
}
function liugenSideFloor(u){
 if(u<L.sideLow)return liugenSurfaceY-5.85*liugenSmooth((u-L.sideWest)/(L.sideLow-L.sideWest));
 if(u>L.shortEast)return liugenSurfaceY-5.85*(1-liugenSmooth((u-L.shortEast)/(L.sideEast-L.shortEast)));
 return liugenSurfaceY-5.85;
}
const liugenIsCovered=(u,side=false)=>(!side&&u>=0&&u<=L.eastPortal)||(u>=L.shortWest&&u<=L.shortEast);
function liugenSection(u,side){
 const n=liugenAcross(liugenNorth,u),s=liugenAcross(liugenSouth,u);
 if(!side){
  const taper=Math.min(liugenSmooth((u-L.west)/20),liugenSmooth((L.east-u)/20));
  return [n-4.58+.68*taper,s+4.58-.56*taper,liugenMainFloor(u)];
 }
 // The mapped feeder axis falls almost on top of the outer motor lane near
 // the short cover. The orthophotos resolve a separate narrow parallel strip.
 const v=liugenAcross(liugenSide,u),sideHalf=1.85;
 const center=Math.min(v,n-3.90-2*liugenWall-sideHalf);
 const blend=Math.min(liugenSmooth((u-L.sideWest)/15),liugenSmooth((L.sideEast-u)/28));
 const half=3.57+(sideHalf-3.57)*blend,mid=v+(center-v)*blend;
 return [mid-half,mid+half,liugenSideFloor(u)];
}
const liugenProfiles=[false,true].map(side=>{
 const start=side?L.sideWest:L.west,end=side?L.sideEast:L.east;
 const us=[...new Set([start,end,...Object.values(L),...liugenNorth.map(p=>p[0]),...liugenSouth.map(p=>p[0]),...liugenSide.map(p=>p[0])])]
  .filter(u=>u>=start&&u<=end).sort((a,b)=>a-b);
 const samples=[];
 for(let i=1;i<us.length;i++){
  const start=us[i-1],end=us[i],n=Math.ceil((end-start)/(side?2.5:5));
  for(let j=0;j<n;j++){const u=start+(end-start)*j/n;samples.push({u,sec:liugenSection(u,side)});}
 }
 samples.push({u:end,sec:liugenSection(end,side)});
 return {side,start,end,samples};
});
function liugenAt(x,z,pad=0){
 if(x< -865-pad||x>252+pad||z<889-pad||z>1143+pad)return [];
 const [u,v]=liugenLocal([x,z]),result=[];
 for(const {side,start,end} of liugenProfiles){
  if(u<start-pad||u>end+pad)continue;
  const [left,right,y]=liugenSection(u,side);
  if(v>=left-pad&&v<=right+pad)result.push({side,u,v,left,right,y,covered:liugenIsCovered(u,side)});
 }
 return result;
}
export function liugenUnderpassHeight(x,z,feetY){
 const section=liugenAt(x,z).find(p=>!p.covered||feetY!==undefined&&feetY< -2.2);
 return section?.y;
}
export function liugenBelowGradeRoad(x,z,y){
 return liugenAt(x,z).some(p=>Math.abs(p.y-y)<.48);
}
export function liugenRoadsideReserved(x,z,pad=0){
 return liugenAt(x,z,pad+liugenWall).some(p=>!p.covered);
}
export function liugenReplacesRoadside(x,z,pad=0){
 if(x< -865-pad||x>252+pad||z<889-pad||z>1143+pad)return false;
 return liugenRoadsideReserved(x,z,pad)||liugenAt(x,z,pad).some(p=>p.covered)||
  pointInRing(x,z,liugenWays.get(liugenSquareId)[3]);
}
export function liugenMasonryBlocks(x,y,z){
 return liugenAt(x,z,liugenWall).some(p=>{
  if(y<p.y-.12)return false;
  if(p.covered&&y>=liugenSoffit&&y<=.045)return true;
  return (p.v<p.left||p.v>p.right)&&y<.27;
 });
}
// Clip the old flat street in its own centreline coordinates. Roads on top
// of the covers remain untouched. Preserve endpoints and paint phase.
export function liugenRoadRuns(id,line){
 if(!liugenIds.has(id))return [line];
 if(id===liugenSquareId)return [];
 const side=liugenSideWays.includes(id),start=side?L.sideWest:L.west,end=side?L.sideEast:L.east;
 const au=liugenLocal(line.start)[0],bu=liugenLocal(line.end)[0],lo=Math.max(0,Math.min((start-au)/(bu-au),(end-au)/(bu-au))),hi=Math.min(1,Math.max((start-au)/(bu-au),(end-au)/(bu-au)));
 if(hi<=lo)return [line];
 const p=t=>line.start.map((v,i)=>v+(line.end[i]-v)*t);
 return [[0,lo],[hi,1]].filter(([a,b])=>b-a>1e-8).map(([a,b])=>({start:p(a),end:p(b),length:line.length*(b-a)}));
}
const liugenCuts=[];
for(const {samples,side} of liugenProfiles)for(let i=1;i<samples.length;i++){
 const a=samples[i-1],b=samples[i];if(liugenIsCovered((a.u+b.u)/2,side))continue;
 const ring=[[a.u,a.sec[0]-liugenWall],[b.u,b.sec[0]-liugenWall],[b.u,b.sec[1]+liugenWall],[a.u,a.sec[1]+liugenWall]].map(p=>liugenWorld(...p));
 liugenCuts.push({ring,minX:Math.min(...ring.map(p=>p[0])),maxX:Math.max(...ring.map(p=>p[0])),minZ:Math.min(...ring.map(p=>p[1])),maxZ:Math.max(...ring.map(p=>p[1]))});
}
// Subtract open cuttings from an existing convex terrain/paving face. This
// keeps the upper ground intact to the actual lip, even on a 16 m terrain grid.
export function liugenGroundPieces(ring){
 const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
 const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
 if(maxX< -868||minX>256||maxZ<885||minZ>1148)return [ring];
 let pieces=[ring];
 for(const cut of liugenCuts){
  if(maxX<cut.minX||minX>cut.maxX||maxZ<cut.minZ||minZ>cut.maxZ)continue;
  const next=[];
  for(const piece of pieces){
   let inner=piece;
   for(const [i,a] of cut.ring.entries()){
    if(!inner.length)break;
    const b=cut.ring[(i+1)%4],normal=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
    const distances=inner.map(normal);
    if(distances.every(d=>d>=-1e-8))continue;
    if(distances.every(d=>d<=1e-8)){next.push(inner);inner=[];break;}
    const inside=[],outside=[];
    for(const [j,p] of inner.entries()){
     const k=(j+1)%inner.length,q=inner[k],d=distances[j],e=distances[k];
     if(d>=0)inside.push(p);if(d<=0)outside.push(p);
     if(d*e<0){const t=d/(d-e),cross=p.map((v,l)=>v+(q[l]-v)*t);inside.push(cross);outside.push(cross);}
    }
    if(outside.length>=3)next.push(outside);inner=inside;
   }
  }
  pieces=next;
 }
 return pieces;
}

export function addLiugenUnderpass(scene){
 const root=new T.Group();root.name='柳根街 · 康宁路下穿与南关大路盖板';scene.add(root);
 const faces=new Map();
 function vertex(u,v,y){const [x,z]=liugenWorld(u,v);return [x,y,z];}
 function quad(kind,a,b,c,d,up=false){
  if(!faces.has(kind))faces.set(kind,[]);
  const vertices=faces.get(kind);
  if(up&&((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]))<0)vertices.push(a,c,b,a,d,c);
  else vertices.push(a,b,c,a,c,d);
 }
 function strip(kind,a,b,from,to,yA,yB,up=true){
  quad(kind,vertex(a.u,from[0],yA),vertex(b.u,from[1],yB),vertex(b.u,to[1],yB),vertex(a.u,to[0],yA),up);
 }
 const names={road:'机动车连续路面',side:'支道连续路面',wall:'明挖挡墙与侧壁',lip:'外缘矮墙压顶',soffit:'两段平直洞顶',
  lid:'长段上方地面',shortLid:'南关大路步行盖板',lane:'车道分界',center:'对向交通分界'};
 for(const {samples,side} of liugenProfiles){
  for(let i=1;i<samples.length;i++){
   const a=samples[i-1],b=samples[i],u=(a.u+b.u)/2,covered=liugenIsCovered(u,side);
   const [al,ar,ay]=a.sec,[bl,br,by]=b.sec;
   strip(side?'side':'road',a,b,[al,bl],[ar,br],ay,by);
   for(const [edgeA,edgeB,dir] of [[al,bl,-1],[ar,br,1]]){
    const wallLevel=(y)=>covered?liugenSoffit:Math.max(y,Math.min(.33,y+(.33-liugenSurfaceY)*.2+(liugenSurfaceY-y)*1.04));
    const ta=wallLevel(ay),tb=wallLevel(by);
    quad('wall',vertex(a.u,edgeA,ay-.06),vertex(b.u,edgeB,by-.06),vertex(b.u,edgeB,tb),vertex(a.u,edgeA,ta));
    if(!covered){
     strip('lip',a,b,[edgeA,edgeB],[edgeA+dir*liugenWall,edgeB+dir*liugenWall],ta,tb);
     quad('wall',vertex(a.u,edgeA+dir*liugenWall,-.20),vertex(b.u,edgeB+dir*liugenWall,-.20),vertex(b.u,edgeB+dir*liugenWall,tb),vertex(a.u,edgeA+dir*liugenWall,ta));
    }
   }
   if(covered){
    const short=u>=L.shortWest,near=[al-liugenWall,bl-liugenWall],far=[ar+liugenWall,br+liugenWall];
    strip('soffit',a,b,near,far,liugenSoffit,liugenSoffit,false);
    strip(short?'shortLid':'lid',a,b,near,far,-.037,-.037);
   }
   if(side)continue;
   const midA=(al+ar)/2,midB=(bl+br)/2;
   strip('center',a,b,[midA-.057,midB-.057],[midA+.057,midB+.057],ay+.014,by+.014);
   // OSM marks two lanes each way. Align the dashes continuously through
   // the individual ways; the paint period and buried portion are estimated.
   const period=9,paint=3;
   for(let start=Math.floor(a.u/period)*period;start<b.u;start+=period){
    const p=Math.max(a.u,start),q=Math.min(b.u,start+paint);if(q-p<.002)continue;
    const t=(p-a.u)/(b.u-a.u),t1=(q-a.u)/(b.u-a.u);
    for(const [va,vb] of [[(al+midA)/2,(bl+midB)/2],[(ar+midA)/2,(br+midB)/2]]){
     const v0=va+(vb-va)*t,v1=va+(vb-va)*t1;
     strip('lane',{u:p},{u:q},[v0-.055,v1-.055],[v0+.055,v1+.055],ay+(by-ay)*t+.015,ay+(by-ay)*t1+.015);
    }
   }
  }
  for(const u of side?[L.shortWest,L.shortEast]:[0,L.eastPortal,L.shortWest,L.shortEast]){
   const [lo,hi]=liugenSection(u,side);
   quad('wall',vertex(u,lo-liugenWall,liugenSoffit),vertex(u,hi+liugenWall,liugenSoffit),vertex(u,hi+liugenWall,-.038),vertex(u,lo-liugenWall,-.038));
  }
 }
 const colors={side:'#8c8880',wall:'#92938c',lip:'#aeaca0',soffit:'#898b84',lid:'#99988a',shortLid:'#b3ad95',lane:'#c7c4ac',center:'#c7ad69'};
 for(const [kind,points] of faces){
  const geometry=new T.BufferGeometry(),coords=points.flat();
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(p=>[p[0],p[2]]),2));geometry.computeVertexNormals();
  const material=kind==='road'?createStreetSurfaceMaterial('road-asphalt'):new T.MeshStandardMaterial({color:colors[kind],side:T.DoubleSide,roughness:.94});
  const mesh=new T.Mesh(geometry,material);mesh.name='柳根街 · '+names[kind];
  mesh.receiveShadow=true;mesh.castShadow=['wall','lip','soffit'].includes(kind);root.add(mesh);
 }
 const paving=createSurveySurfaces(root);
 const square=liugenWays.get(liugenSquareId)[3].slice(0,-1);
 paving.polygon(square,'#b5b0a0',.196,'paving');
 const polygon=(u0,u1,v0,v1)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(p=>liugenWorld(...p));
 const circle=(u,v,r)=>Array.from({length:48},(_,i)=>liugenWorld(u+r*Math.cos(i*Math.PI/24),v+r*Math.sin(i*Math.PI/24)));
 const [discU,discV]=liugenLocal([-430.9,1034.7]);
 // The same green disk, concentric light rings and red northern sector are
 // visible in the two image series. No symbolic use or lettering is assumed.
 const inlay=(r0,r1,color)=>paving.polygon(circle(discU,discV,r1),color,.203,'paving',[circle(discU,discV,r0)]);
 inlay(12.5,13,'#b1ae91');inlay(10.4,12.5,'#849c88');inlay(10,10.4,'#bdbe94');
 const paint=(r,i)=>{const a=i*Math.PI/24;return liugenWorld(discU+r*Math.cos(a),discV+r*Math.sin(a));};
 for(let i=0;i<48;i++)paving.polygon([paint(4.4,i),paint(10,i),paint(10,i+1),paint(4.4,i+1)],
  i>=29&&i<42?'#bd866e':'#91a080',.203,'paving');
 inlay(3.8,4.4,'#c8bf8c');paving.polygon(circle(discU,discV,3.8),'#8a9679',.203,'paving');
 const mid=(L.shortEast+L.shortWest)/2;
 const centerV=(liugenAcross(liugenNorth,mid)+liugenAcross(liugenSouth,mid))/2;
 paving.polygon(polygon(L.shortWest,L.shortEast,centerV-16,centerV+15),'#b5af9c',.15,'paving');
 paving.polygon(polygon(mid-6.2,mid+6.2,centerV-16,centerV+15),'#c5bfa7',.17,'paving');
 for(const u of [mid-16,mid+16]){
  for(const v of [centerV-11,centerV-1.1,centerV+8]){
   paving.polygon(polygon(u-4.45,u+4.45,v-2.05,v+2.05),'#a29c8b',.171,'paving');
   paving.polygon(polygon(u-3.98,u+3.98,v-1.62,v+1.62),'#879070',.182,'grass');
  }
 }
 // Dimensions of the rectangular beds differ by image date. Restrict the
 // upper square greenery to the paired groups visible on both orthoimages.
 for(const delta of [-109.5,-87.5,-65.5,65.5,87.5,109.5]){
  const u=discU+delta,v=discV;
  paving.polygon(polygon(u-7.6,u+7.6,v-3.4,v+3.4),'#859477',.212,'grass');
  for(const row of [-1,1])for(const du of [-5.4,0,5.4]){
   paving.polygon(polygon(u+du-1.6,u+du+1.6,v+row*6-1.55,v+row*6+1.55),'#88967a',.212,'grass');
  }
 }
 const surface=paving.finish();for(const mesh of surface.meshes)mesh.name='柳根街 · 广场'+mesh.name;
 root.userData.longCoverLength=L.eastPortal;root.userData.shortCoverLength=L.shortEast-L.shortWest;
 return root;
}
