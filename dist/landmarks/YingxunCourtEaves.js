import * as T from 'three';
import {yingxunCourt,yingxunEastCourt,yingxunEastCourtLevel} from '../yingxun-layout.js';

// Relative to the four surveyed/registered corners, NW, NE, SE, SW. The
// aerials show the two halves of the passage and the separate eastern yard.
const yingxunMainCorners=[yingxunCourt[0],yingxunCourt[4],yingxunCourt[3],yingxunCourt[1]];
function eavesMix(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t);}
function eavesXY(r,u,v){return eavesMix(eavesMix(r[0],r[1],u),eavesMix(r[3],r[2],u),v);}
function yingxunCourtWing(r,corners,high,low,floor,bays,front=true){
 const [a,b,c,d]=corners.map(([u,v])=>eavesXY(r,u,v));
 const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
 const point=(t,s)=>eavesMix(eavesMix(a,b,t),eavesMix(c,d,t),s);
 const level=(t,s)=>low+(high-low)*(1-s)**1.55+.11*Math.pow(Math.abs(2*t-1),8)*s*s;
 const posts=front?Array.from({length:bays+1},(_,i)=>point(.045+.91*i/bays,.88)):[];
 return {point,level,length,posts,floor};
}
const yingxunCourtRoofs=[
 yingxunCourtWing(yingxunMainCorners,[[.004,.018],[.004,.972],[.261,.018],[.261,.972]],9.82,6.83,.172,2),
 yingxunCourtWing(yingxunMainCorners,[[.996,.030],[.996,.948],[.785,.030],[.785,.948]],9.51,6.70,.172,2),
 yingxunCourtWing(yingxunEastCourt,[[.018,.012],[.982,.012],[.012,.254],[.987,.254]],9.92,8.04,yingxunEastCourtLevel,3),
 yingxunCourtWing(yingxunEastCourt,[[.012,.987],[.988,.987],[.008,.756],[.992,.756]],9.83,7.98,yingxunEastCourtLevel,3),
 // The short transverse roof shows its opposite slope in the reverse view.
 yingxunCourtWing(yingxunEastCourt,[[.018,.505],[.253,.505],[.012,.345],[.274,.345]],8.75,7.68,yingxunEastCourtLevel,1,false),
 yingxunCourtWing(yingxunEastCourt,[[.018,.505],[.253,.505],[.012,.667],[.274,.667]],8.75,7.68,yingxunEastCourtLevel,1,false),
];
const yingxunShortPillars=[.39,.62].map(v=>eavesXY(yingxunEastCourt,.224,v));
const yingxunScreenRuns=yingxunCourtRoofs.slice(2,4).map(r=>[r.point(.065,.137),r.point(.922,.137)]);
export function yingxunCourtPostBlocks(x,y,z){
 if(x< -78||x> -42||z<627||z>651)return false;
 for(const r of yingxunCourtRoofs){
  if(y<r.floor||y>r.level(.5,.88))continue;
  if(r.posts.some(p=>Math.hypot(x-p[0],z-p[1])<.145))return true;
 }
 if(y>yingxunEastCourtLevel+.15&&y<yingxunEastCourtLevel+2.4)for(const [a,b] of yingxunScreenRuns){
  const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
  if(Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<.11)return true;
 }
 return y>yingxunEastCourtLevel&&y<7.8&&yingxunShortPillars.some(p=>Math.hypot(x-p[0],z-p[1])<.135);
}
export function addYingxunCourtEaves(a){
 const tile=[],pigments=[];
 function q(p,b,c,d,tint='#82847f',up=1){
  const dy=(b[2]-p[2])*(c[0]-p[0])-(b[0]-p[0])*(c[2]-p[2]);
  const color=new T.Color(tint);
  const order=dy*up<0?[p,c,b,p,d,c]:[p,b,c,p,c,d];
  for(const v of order){tile.push(...v);pigments.push(color.r,color.g,color.b);}
  if(up===0)for(const v of [order[0],order[2],order[1],order[3],order[5],order[4]]){
   tile.push(...v);pigments.push(color.r,color.g,color.b);
  }
 }
 function beam(r,t0,s0,t1,s1,height,width){
  const ends=[[t0,s0],[t1,s1]].map(([t,s])=>{const [x,z]=r.point(t,s);return [x,r.level(t,s)+height,z];});
  a.beam(ends[0],ends[1],width,'wood',false);
 }
 for(const r of yingxunCourtRoofs){
  const xyz=(t,s,dy=0)=>{const [x,z]=r.point(t,s);return [x,r.level(t,s)+dy,z];};
  const spans=Math.max(4,Math.ceil(r.length/1.25)),depths=4;
  for(let i=0;i<spans;i++)for(let j=0;j<depths;j++){
   const l=i/spans,h=(i+1)/spans,s=j/depths,t=(j+1)/depths;
   q(xyz(l,s),xyz(l,t),xyz(h,t),xyz(h,s));
   q(xyz(l,s,-.12),xyz(l,t,-.12),xyz(h,t,-.12),xyz(h,s,-.12),'#514c44',-1);
  }
  for(let i=0;i<spans;i++){
   const l=i/spans,h=(i+1)/spans;
   q(xyz(l,1),xyz(h,1),xyz(h,1,-.12),xyz(l,1,-.12),'#686a64',0);
  }
  // Two exposed facets per clay roll, embedded bases, no concealed tubes.
  const rows=Math.round(r.length/.22),width=.046/r.length;
  for(let i=0;i<rows;i++){
   const mid=(i+.5)/rows;
   for(let j=0;j<depths;j++){
    const u=j/depths,v=(j+1)/depths;
    const shade=['#969993','#92958f','#9c9d96'][i%3];
    q(xyz(mid-width,u,.014),xyz(mid-width,v,.014),xyz(mid,v,.072),xyz(mid,u,.072),shade);
    q(xyz(mid,u,.072),xyz(mid,v,.072),xyz(mid+width,v,.014),xyz(mid+width,u,.014),shade);
   }
  }
  beam(r,.012,.88,.988,.88,-.20,.20);
  for(const t of [.04,.50,.96])for(let j=0;j<depths;j++){
   beam(r,t,.03+.955*j/depths,t,.03+.955*(j+1)/depths,-.13,.13);
  }
  const postY=r.level(.5,.88)-.13;
  for(const [x,z] of r.posts){
   a.box('stone',x,r.floor+.12,z,.31,.24,.31);
   a.column(x,r.floor+.23,z,postY-r.floor-.23,.11,'wood',false);
  }
 }
 // The two reverse views resolve a shaded timber frontage under each long
 // roof. Only broad framed surfaces are legible. No inferred signs or objects.
 for(const r of yingxunCourtRoofs.slice(2,4)){
  const surface=(t,y,s)=>{const [x,z]=r.point(t,s);return [x,y,z];};
  for(let bay=0;bay<3;bay++){
   const left=.065+bay*.29,right=left+.277;
   const low=yingxunEastCourtLevel+.18,high=low+2.16;
   q(surface(left,low,.13),surface(right,low,.13),surface(right,high,.13),surface(left,high,.13),'#514e43',0);
   for(const [u,v] of [[left+.012,(left+right)/2-.004],[(left+right)/2+.004,right-.012]]){
    q(surface(u,low+.11,.137),surface(v,low+.11,.137),surface(v,high-.095,.137),surface(u,high-.095,.137),'#636b5e',0);
   }
  }
 }
 for(const [x,z] of yingxunShortPillars)a.column(x,yingxunEastCourtLevel,z,2.49,.10,'wood',false);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(tile,3));
 g.setAttribute('color',new T.Float32BufferAttribute(pigments,3));g.computeVertexNormals();
 a.add(g,'wood');g.dispose();
}

export function addYingxunRecessRim(a,{index,from,to,normal}){
 const dx=to[0]-from[0],dz=to[1]-from[1],len=Math.hypot(dx,dz),yaw=-Math.atan2(dz,dx);
 const at=(t,h,w,ht,d,mat)=>a.box(mat,from[0]+dx*t-normal[0]*.15,h,from[1]+dz*t-normal[2]*.15,w,ht,d,yaw);
 at(.5,10.54,len,.10,.38,'stone');
 // Both long walls and the shorter dividing wall show a band of open brick.
 // The eastern terrace edge is only capped in the model.
 if(index===1)return;
 at(.5,10.65,len,.16,.28,'gongjiBrick');
 const cells=Math.ceil(len/.36);
 for(let i=0;i<cells;i++)at((i+.5)/cells,10.83,.16,.21,.25,'gongjiBrick');
 at(.5,11.0,len,.13,.35,'stone');
}
