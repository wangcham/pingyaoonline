import * as T from 'three';

// The ends of OSM building_passage 792886912 set the horizontal axis.
// Span and spring are visual estimates. See new-east-passage.json.
const eastMouth=[407.6,216.36],innerMouth=[403.57,217.07];
const dx=eastMouth[0]-innerMouth[0],dz=eastMouth[1]-innerMouth[1],length=Math.hypot(dx,dz);
const crossEast=new T.Vector3(-dz/length,0,dx/length);
const eastAcross=(x,z)=>(x-eastMouth[0])*crossEast.x+(z-eastMouth[1])*crossEast.z;
const eastRadius=3,eastSpring=3.1;

// The long outer OSM line steps east at the bastion. The independently
// mapped inner face continues straight from [380.96,74.75] to the gate.
// The five corresponding stations keep the model between these boundaries.
const eastInnerNorth=[380.96,74.75];
const eastJambInterior=new Map([[277,217.07],[278,213.89],[279,213.74],[280,206.8],[281,206.65]]);
export function newEastWallPoint(index,outer,join,u){
 const station=eastJambInterior.get(index);
 if(station===undefined)return [outer[0]+join[0]*u,outer[1]+join[1]*u];
 const innerX=innerMouth[0]+(station-innerMouth[1])*(eastInnerNorth[0]-innerMouth[0])/(eastInnerNorth[1]-innerMouth[1]);
 const t=(u+4)/8;
 return [innerX+(outer[0]-innerX)*t,station+(outer[1]-station)*t];
}

export function newEastPassageIntersects(footprint){
 const xs=footprint.map(p=>p[0]),zs=footprint.map(p=>p[1]);
 if(Math.max(...xs)<395||Math.min(...xs)>424||Math.max(...zs)<208||Math.min(...zs)>224)return false;
 const u=footprint.map(p=>eastAcross(...p));
 return Math.min(...u)<eastRadius&&Math.max(...u)>-eastRadius;
}

export function newEastSolidIntervals(line){
 const a=eastAcross(...line.start),b=eastAcross(...line.end);
 const cuts=[0,1];
 if(Math.abs(b-a)>1e-8)for(const jamb of [-eastRadius,eastRadius]){
  const t=(jamb-a)/(b-a);if(t>0&&t<1)cuts.push(t);
 }
 cuts.sort((p,q)=>p-q);
 return cuts.slice(1).flatMap((end,i)=>
  Math.abs(a+(b-a)*(cuts[i]+end)/2)>=eastRadius?[[cuts[i],end]]:[]);
}

// Slice the original tapered, mitred wall cells. Each slice has its own
// intersection with the vault, including the projecting bastion immediately
// north of the road. The parapet and walk stay on their original alignment.
export function addNewEastPassageBase(architecture,at,top){
 const vertices=[];
 function face(points,normal){
  for(let i=1;i+1<points.length;i++){
   const [a,b,c]=[points[0],points[i],points[i+1]];
   const cross=b.clone().sub(a).cross(c.clone().sub(a));
   if(cross.lengthSq()<1e-12)continue;
   const triangle=cross.dot(normal)>=0?[a,b,c]:[a,c,b];
   for(const v of triangle)vertices.push(v.x,v.y,v.z);
  }
 }
 const ring=y=>{
  const w=4-y/10.5;
  return [[0,-w],[1,-w],[1,w],[0,w]].map(([t,u])=>new T.Vector3(...at(t,u,y)));
 };
 const bands=[[0,eastRadius],[eastSpring,eastRadius]];
 for(let i=1;i<=24;i++){
  const angle=i*Math.PI/48;
  bands.push([eastSpring+eastRadius*Math.sin(angle),eastRadius*Math.cos(angle)]);
 }
 bands.push([top,0]);
 for(let i=1;i<bands.length;i++){
  const [bottomY,bottomR]=bands[i-1],[topY,topR]=bands[i],lower=ring(bottomY),upper=ring(topY);
  const center=lower.reduce((v,p)=>v.add(p),new T.Vector3()).multiplyScalar(.25);
  for(const side of [-1,1]){
   const trim=p=>side*eastAcross(p.x,p.z)-bottomR-(topR-bottomR)*(p.y-bottomY)/(topY-bottomY);
   const seam=[];
   for(let edge=0;edge<4;edge++){
    const next=(edge+1)%4,quad=[lower[edge],lower[next],upper[next],upper[edge]],kept=[];
    for(let j=0;j<4;j++){
     const p=quad[j],q=quad[(j+1)%4],a=trim(p),b=trim(q);
     if(a>=0)kept.push(p);
     if((a>=0)!==(b>=0)){
      const hit=p.clone().lerp(q,a/(a-b));kept.push(hit);
      if(!seam.some(v=>v.distanceToSquared(hit)<1e-11))seam.push(hit);
     }
    }
    const outward=lower[edge].clone().lerp(lower[next],.5).sub(center);
    face(kept,outward);
   }
   if(seam.length<3||i===bands.length-1)continue;
   const centre=seam.reduce((v,p)=>v.add(p),new T.Vector3()).divideScalar(seam.length);
   const along=p=>(p.x-centre.x)*dx/length+(p.z-centre.z)*dz/length;
   seam.sort((a,b)=>Math.atan2(a.y-centre.y,along(a))-Math.atan2(b.y-centre.y,along(b)));
   const inward=crossEast.clone().multiplyScalar(-side);
   inward.y=(topR-bottomR)/(topY-bottomY);
   face(seam,inward);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
 architecture.add(geometry,'brick');geometry.dispose();
}
