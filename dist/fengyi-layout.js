// OSM 792886896 connects the city end of the lower west gate to its court.
// The positive depth axis points into town. Positive width points north,
// on the right when looking at the gate from the end of West Street.
export const fengyiCityMouth=[-1148.0,62.6],fengyiCourtMouth=[-1166.4,64.6];
const fx=fengyiCityMouth[0]-fengyiCourtMouth[0],fz=fengyiCityMouth[1]-fengyiCourtMouth[1];
export const fengyiInner={
 name:'凤仪门',x:(fengyiCityMouth[0]+fengyiCourtMouth[0])/2,z:(fengyiCityMouth[1]+fengyiCourtMouth[1])/2,
 angle:Math.atan2(fx,fz),depth:Math.hypot(fx,fz)/2,half:15.95,opening:2.32,spring:3.32,deckY:10.70,tower:true,
};
export const fengyiRecess={u:5.13,base:1.65,spring:3.28,radius:.79,depth:.47};
export function fengyiGatePoint(u,y,v){
 const p=fengyiInner,c=Math.cos(p.angle),s=Math.sin(p.angle);
 return [p.x+u*c+v*s,y,p.z-u*s+v*c];
}
const xz=(u,v)=>{const [x,,z]=fengyiGatePoint(u,0,v);return [x,z];};
// North Madao Street runs across the mouth. Limit the visible stone apron
// to the wall side of its roadbed. The outer two coordinates follow the
// nearest street edge, not the location of the 2025 camera.
export const fengyiStreetApron=[xz(-13.3,fengyiInner.depth),xz(13.3,fengyiInner.depth),xz(13.3,12.10),xz(-13.3,13.15)];
export const fengyiEntryReserve=[xz(-15.95,-fengyiInner.depth),xz(15.95,-fengyiInner.depth),xz(15.95,13.5),xz(-15.95,14.55)];
export function insideFengyiApron(x,z){
 const p=fengyiInner,c=Math.cos(p.angle),s=Math.sin(p.angle),dx=x-p.x,dz=z-p.z;
 const u=dx*c-dz*s,v=dx*s+dz*c;
 return Math.abs(u)<=13.3&&v>=p.depth&&v<=12.625-u*1.05/26.6;
}
// Return the part of the apron on one side of the adjoining approach
// strip. Both use the same miter vertices, so no opaque faces overlap.
export function fengyiApronWing(a,b,inside){
 const cross=([x,z])=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);
 const sign=Math.sign(cross(inside)),ring=[];
 for(let i=0;i<fengyiStreetApron.length;i++){
  const from=fengyiStreetApron[i],to=fengyiStreetApron[(i+1)%fengyiStreetApron.length],f=cross(from)*sign,t=cross(to)*sign;
  if(f<=0)ring.push(from);
  if((f<0)!==(t<0))ring.push(from.map((v,j)=>v+(to[j]-v)*f/(f-t)));
 }
 return ring;
}
export function fengyiMasonryBlocks(x,y,z){
 if(x< -1170||x> -1143||z<44||z>83||y>=fengyiInner.deckY)return false;
 const p=fengyiInner,c=Math.cos(p.angle),s=Math.sin(p.angle),dx=x-p.x,dz=z-p.z;
 const u=dx*c-dz*s,v=dx*s+dz*c;
 if(Math.abs(u)>p.half||Math.abs(v)>p.depth)return false;
 return Math.abs(u)>=p.opening||y>=p.spring+Math.sqrt(p.opening*p.opening-u*u);
}
