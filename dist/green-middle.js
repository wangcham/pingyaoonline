import {greenGateWorld} from './green-estate.js';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';

const yaw=.17,axis=-25.05;
const point=(x,y,z)=>{const [u,v]=greenGateWorld(x,z);return [u,y,v];};
const ring=(x,z,w,d)=>clearanceRect(...greenGateWorld(x,z),w,d,yaw);
export const greenMiddleStops=[
 ["中区鸟瞰",[-61.23,204.11,-223.13],[-59,0.6,-241.31]],
 ["驿站往北",[-10.66,2.17,-72.84],[-11.21,1.61,-111.3]],
 ["南段转弯",[-10.68,2.13,-108.17],[-37.12,1.62,-112.81]],
 ["中南三排",[-65.77,68.14,-139.45],[-66.12,0.7,-166.71]],
 ["第一排",[-32.6,2.12,-111.6],[-68.21,1.52,-113.11]],
 ["西端连接处",[-81.12,2.19,-111.59],[-80.43,1.87,-132.7]],
 ["第二排入口",[-56.74,2.15,-156.31],[-56.74,1.91,-162.43]],
 ["楼后树池",[-72.96,2.04,-141.71],[-63.52,1.13,-143.32]],
 ["第三排夜路",[-33.26,2.25,-195.12],[-74.17,2.16,-195.13]],
 ["纵路向北",[-25.05,2.21,-123.8],[-24.81,1.83,-214.1]],
 ["横路向西",[-9.21,2.07,-153.27],[-60.18,1.17,-153.8]],
 ["绿带与灯",[-21.74,2.16,-161.37],[-17.18,1.14,-166.31]],
 ["中段庭院",[-64.06,49.05,-219.11],[-66.34,0.28,-227.95]],
 ["第四排院路",[-33.19,2.09,-226.57],[-83.19,1.73,-226.63]],
 ["第五排楼前",[-58.73,2.22,-263.47],[-48.21,1.8,-268.48]],
 ["分叉路口",[-25.06,2.03,-258.2],[-51.29,1.72,-263.8]],
 ["第六排向东",[-99.04,2.25,-301.23],[-62.61,1.61,-301.61]],
 ["中区北端",[-72.56,2.17,-340.61],[-51.47,1.28,-344.12]],
 ["林间夜色",[-25.04,2.21,-370.21],[-24.79,1.57,-339.54]],
 ["北侧全景",[-48.22,83.71,-293.46],[-54.89,1.12,-318.76]]
].map(([title,eye,target],i)=>({name:'绿色都城中区 · '+title,id:'green-middle-'+i,eye:point(...eye),target:point(...target),
 keywords:'绿色都城 小区 中区 林荫路 '+title,address:'中间七排由南向北数，非实际楼号。楼排按图幅修剪，内部道路、院落、绿化为估绘'}));

// Break the longitudinal strip at every change in gable position. The
// first section runs between the parcel station and the third western row.
export function greenLinkPlan(west,middle,east){
 const strips=[],lanes=[],westLinks=[],alleys=[];
 const side=(row,key)=>({edge:row[key],end:row.back});
 const left=[side(west[1],'right'),...middle.map(r=>side(r,'right'))];
 const right=east.slice(1).map(r=>side(r,'left'));
 const cuts=[-70.31,...new Set([...left,...right].map(q=>q.end).filter(z=>z< -70.31)),-376.68].sort((a,b)=>b-a);
 const limit=(list,z)=>list.filter(q=>q.end>z).at(-1).edge;
 function slab(list,l,r,n,s){
  if(s<=n||r<=l)return;
  list.push({l,r,n,s,ring:ring((l+r)/2,(n+s)/2,r-l,s-n)});
 }
 for(let i=1;i<cuts.length;i++){
  const s=cuts[i-1],n=cuts[i],z=(n+s)/2;
  slab(strips,limit(left,z)+.04,limit(right,z)-.04,n+.017,s-.017);
 }
 slab(lanes,-12.61,-8.71,-113.59,-70.3);
 slab(lanes,axis-2.1,axis+2.1,-375.08,-109.56);
 for(const row of middle)slab(lanes,row.right-.215,axis-2.1,row.lane-1.98,row.lane+1.98);
 for(const row of east.slice(2))slab(lanes,axis+2.1,row.left+.215,row.lane-1.98,row.lane+1.98);
 // Join the first five central courts to their neighbours on the west.
 for(const [i,row] of middle.slice(0,5).entries()){
  const neighbour=west[i+2];
  slab(westLinks,neighbour.right-.215,row.left+.215,Math.max(row.front,neighbour.front)+.04,Math.min(row.back,neighbour.back)-.04);
 }
 // Walkways in the clear space between offset gables. Stop at the
 // paving of the two adjoining courts, keeping clear of both façades.
 for(let i=0;i<4;i++){
  const row=middle[i],neighbour=west[i+2];
  slab(alleys,neighbour.right+.061,row.left-.061,
   Math.min(middle[i+1].back,west[i+3].back)-.097,Math.max(row.front,neighbour.front)+.103);
 }
 return {strips,lanes,westLinks,alleys};
}

export function addGreenLinks(site,plan,paving){
 const {strips,lanes,westLinks,alleys}=plan,features=[],slabs=[];
 const box=(t,x,y,z,w,h,d)=>site.box(t,...point(x,y,z),w,h,d,yaw);
 const part=(k,t,x,y,z,w,h,d)=>site.part(k,t,...point(x,y,z),w,h,d,yaw);
 function pave(r,t,y,kind='pavers'){
  const mesh=site.surface(r,t,y,kind);
  mesh.userData.walkableStairs=true;mesh.name='绿色都城 · 中区连接路';slabs.push(r);
 }
 for(const {ring:r} of [...strips,...westLinks])pave(r,'#a1a59d',.225);
 for(const [i,q] of lanes.entries())pave(q.ring,'#787f80',i===0?.241:.244,'asphalt');
 for(const {ring:r,l,n,s} of alleys){
  pave(r,'#929892',.234);
  // Recessed grates along one edge with a low strip of blue-grey tile.
  const count=Math.ceil((s-n)/2.4),pitch=(s-n)/count;
  for(let j=0;j<count;j++){
   const z=n+(j+.5)*pitch;
   box('#65706f',l+.22,.246,z,.345,.016,pitch-.041);
   if(j%3===1){
    box('#354445',l+.212,.259,z,.269,.016,.668);
    for(let k=-3;k<=3;k++)box('#828b82',l+.212,.269,z+k*.091,.251,.015,.042);
   }
  }
  for(const z of [n+4.23,s-4.23]){
   box('#455455',l+.12,3.037,z,.381,.297,.319);
   site.glass('#f4e2bd',...point(l+.191,2.883,z),.211,.076,.254,yaw);
  }
 }
 const steel='#47595b',wood='#91654b';
 // Street furniture stays away from the lateral approaches, including
 // the old strip of asphalt at the southern junction of the middle rows.
 function reserve(x,z,w,d,kind){
  const r=ring(x,z,w,d),margin=ring(x,z,w+1.2,d+1.2);
  if(!strips.some(b=>b.l<x-w/2-.5&&b.r>x+w/2+.5&&b.n<z-d/2&&b.s>z+d/2)||
   lanes.some(q=>clearancePolygonsOverlap(q.ring,margin))||
   paving.some(q=>clearancePolygonsOverlap(q,r))||
   features.some(q=>clearancePolygonsOverlap(q.ring,margin)))return false;
  features.push({x,z,ring:r,kind});return true;
 }
 function island(x,z,i,dir){
  if(!reserve(x,z,3.63,6.61,'island'))return;
  box('#657c45',x,.356,z,2.786,.236,6.26);
  for(const k of [-1,1]){
   box('#bab9aa',x,.425,z+k*3.137,2.911,.321,.132);
   for(let j=-2;j<=2;j++){
    const v=z+j*1.244;
    box('#a5aa9e',x+k*1.399,.423,v,.125,.336,1.233);
    part('foliage',j%2?'#627f45':'#4b6b3a',x+k*.924,.738,v,.886,.596,1.421);
    if((j+i+k)%2===0)for(let t=-1;t<=1;t++)
     part('globe',t===0?'#f3b450':i%3?'#e48f6b':'#ceb0cb',x+k*(.888+t*.158),1.031,v+t*.262,.22,.21,.209);
   }
  }
  const [u,v]=greenGateWorld(x,z-.59);
  site.trees.tree({x:u,z:v,base:.46,height:6.36+.65*(i%4),crown:4.96+(i%3)*.35},i*7159);
  part('stem','#deddd3',x,.925,z-.59,.567,1.047,.567);
  if(i%2===0){
   // Slatted seats face the avenue; the opposite end carries a lamp.
   const u=x-dir*1.601;
   for(const k of [-1,1]){
    box(steel,u,.495,z+k*1.122,.346,.48,.096);
    box(steel,u+dir*.253,.923,z+k*1.122,.074,.848,.08);
   }
   for(let j=-1;j<=1;j++){
    box(wood,u+j*.157,.754,z,.143,.071,2.647);
    box(wood,u+dir*.224,1.117+j*.144,z,.069,.121,2.624);
   }
  }
  if(i%3!==1){
   const v=z+2.29;
   part('stem',steel,x,2.612,v,.119,4.48,.119);
   part('stem','#364644',x,.812,v,.215,.712,.215);
   box(steel,x-dir*.427,4.797,v,.952,.089,.109);
   box(steel,x-dir*.941,4.792,v,.684,.178,.441);
   site.glass('#edd7ae',...point(x-dir*.941,4.692,v),.589,.073,.389,yaw);
  }
 }
 for(const dir of [-1,1])for(let i=0;i<27;i++){
  const z=-119.1-i*9.513+(dir<0?1.07:0);
  island(axis+dir*5.698,z,i,dir);
  if((z< -287&&dir===-1)||(dir===1&&z> -169))island(axis+dir*12.31,z,i+57,dir);
 }
 for(const z of [-78,-88.6,-97.8])island(-15.68,z,Math.round(-z),-1);
 // Transverse pairs of short drainage grates and curb paint. Leave gaps
 // for the paths on both sides of the main street.
 for(let k=0;k<63;k++)for(const dir of [-1,1]){
  const x=axis+dir*1.928,z=-114.29-k*4.161;
  if(lanes.slice(2).some(q=>z>q.n-2.03&&z<q.s+2.03))continue;
  box('#d2cfb8',x,.259,z,.087,.016,3.92);
  if(k%4===1){
   const u=x-dir*.287;
   box('#475550',u,.26,z,.34,.024,.83);
   for(let j=-4;j<=4;j++)box('#878e87',u,.277,z+j*.086,.325,.016,.026);
  }
 }
 return {features,slabs,...plan};
}
