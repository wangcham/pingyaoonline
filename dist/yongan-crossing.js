import * as T from 'three';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {pointInRing} from './geography.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {createUrbanBatch} from './urban-batch.js';
import {createTreeBatch} from './vegetation.js';
import {westGroundHeight} from './west-terrain.js';
import {roadEvidenceFor} from './road-evidence.js';

// Metres, centred between the two mapped Shuguang carriageways. +u follows
// Shuguang east, +v follows Yong'an south. See yongan-crossing.json.
const yonganOrigin=[-1828.7,1838.65], yonganAngle=.14985;
const yonganCos=Math.cos(yonganAngle),yonganSin=Math.sin(yonganAngle);
export function yonganWorld(u,v){return [yonganOrigin[0]+u*yonganCos+v*yonganSin,yonganOrigin[1]-u*yonganSin+v*yonganCos];}
export function yonganLocal(x,z){const dx=x-yonganOrigin[0],dz=z-yonganOrigin[1];return [dx*yonganCos-dz*yonganSin,dx*yonganSin+dz*yonganCos];}

// The four rounded corners and the taper to each existing road form one slab.
// Each arm ends on the old road cross-section, outside the photographed mouth.
const yonganAsphalt=[
 [-78,-10.25],[-65,-13],[-28,-13],[-23,-14.2],[-19,-16.5],[-15.7,-20.2],[-12.6,-24.2],[-8.5,-26.7],[-3.1,-28.2],
 [-1,-34],[-.5,-57],[-.5,-72],[-3.55,-84],[3.55,-84],[14.6,-72],[15,-55],[15.3,-34],[16.7,-30],[20,-27],[24.8,-24.6],[28.8,-22.2],[32.5,-17],[37.8,-14.1],[48,-12.1],[65,-12.3],[78,-10.25],
 [78,10.35],[65,6.2],[45,6.3],[36.7,7.5],[32,9.1],[27.5,13.8],[23.9,18.8],[21,21],[16.3,23.1],[15.1,28.4],[15,56],[14,65],[4.7,81],[-2.4,81],[-.8,65],[-.8,39],[-.9,28.1],[-2.5,24.1],[-6.1,22.1],[-11.8,19.9],[-15.3,16.5],[-18.2,12],[-23.2,8],[-31,6.7],[-65,6.4],[-78,10.35]
];
// Use precisely the same boundary vertices for the walking and driving mesh.
// Independent kerb outlines left a narrow trench at two crosswalk landings.
const yonganKerbs=[[1,11],[14,25],[26,37],[40,50]].map(([a,b])=>yonganAsphalt.slice(a,b+1));
const yonganWalks=[
 [...yonganKerbs[0],[-6.5,-72],[-7.3,-46.6],[-13.9,-40.1],[-29,-40],[-29,-33],[-65,-33]],
 [...yonganKerbs[1],[78,-43.2],[34.7,-43.2],[34.7,-72]],
 [...yonganKerbs[2],[22.2,65],[23,39],[25.5,34],[34,24.5],[44,19.1],[78,18.8]],
 [...yonganKerbs[3],[-65,26],[-33,26],[-20.4,27.1],[-12.6,32],[-9.2,39.2],[-7,65]]
];
// Mature crowns on the independent image define planting strips. Trunks,
// kerbs and individual pit sizes remain estimates.
const yonganBeds=[
 [-47,-21,31,8],[-26,-27.1,9,6],[-9,-55.3,5.1,18],[22,-60,6.8,13],[45,-27.8,16,6.4],[66,-26.5,16,7.6],
 [-48,15.5,31,6],[-22,18.5,6,4],[20.1,49,4,18],[47,12.8,14,5.3]
];
const yonganWorkAreas=[[-78,78,-32,26],[-16.6,30,-83,81],[16,75.3,-43.1,-24]];
function inYonganPlan(u,v,pad=0){return yonganWorkAreas.some(([l,r,t,b])=>u>=l-pad&&u<=r+pad&&v>=t-pad&&v<=b+pad);}
export function yonganReserved(x,z,pad=0){
 if(Math.abs(x-yonganOrigin[0])>102+pad||Math.abs(z-yonganOrigin[1])>104+pad)return false;
 return inYonganPlan(...yonganLocal(x,z),pad);
}
export function yonganConflictingRow(p){
 if(p.footprintMethod!=='observed-street-row-infill-estimate'||!yonganReserved(p.x,p.z))return false;
 const [u,v]=yonganLocal(p.x,p.z);return u>-17&&u<19&&v>-80&&v<0;
}
export function yonganInRoad(x,z){return yonganReserved(x,z,1)&&pointInRing(...yonganLocal(x,z),yonganAsphalt);}
export function yonganOverlapsPublic(ring){
 const local=ring.map(p=>yonganLocal(...p));
 return [yonganAsphalt,...yonganWalks].some(outline=>clearancePolygonsOverlap(local,outline));
}

// The source centre line of Yong'an misses the centre of the widened approach
// by several metres. Use the visible lanes for vehicle placement here, and
// keep each mapped road beyond the four measured approaches.
export function yonganNavigation(roads){
 const plans=new Map([[306205977,[1,-84,81]],[551930217,[0,-78,78]],[734385944,[0,-78,78]]]);
 const out=roads.flatMap(road=>{
  const plan=plans.get(roadEvidenceFor(road).id);if(!plan)return [road];
  const [axis,lower,upper]=plan,kept=[];
  for(let i=1;i<road[3].length;i++){
   const a=road[3][i-1],b=road[3][i],start=yonganLocal(...a)[axis],end=yonganLocal(...b)[axis];
   if(Math.min(start,end)>=upper||Math.max(start,end)<=lower){kept.push([a,b]);continue;}
   if(Math.abs(end-start)<1e-6)continue;
   const t1=(lower-start)/(end-start),t2=(upper-start)/(end-start);
   function at(t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
   if(Math.min(t1,t2)>0)kept.push([a,at(Math.min(t1,t2))]);
   if(Math.max(t1,t2)<1)kept.push([at(Math.max(t1,t2)),b]);
  }
  return kept.map(points=>[road[0],road[1],road[2],points]);
 });
 for(const [name,points] of [
  ['永安路',[[-1.8,-84],[3.4,-71],[3.4,62],[-.8,81]]],
  ['永安路',[[1.7,-84],[10.8,-71],[10.8,62],[3.1,81]]],
  ['曙光街',[[-78,-6.7],[-64,-8.2],[64,-8.2],[78,-6.7]]],
  ['曙光街',[[-78,6.7],[-64,1.3],[64,1.3],[78,6.7]]]
 ]){
  const lane=['tertiary',6.8,name,points.map(p=>yonganWorld(...p))];lane.spawnOnCenter=true;out.push(lane);
 }
 return out;
}

// Preserve both ends of any old sidewalk that crosses the edge of our survey.
// The remaining pieces retain their transverse width and their original kerb.
export function yonganSidewalkPlan(p){
 if(!yonganReserved(p.x,p.z,p.w/2+2))return [p];
 const [u,v]=yonganLocal(p.x,p.z),du=Math.cos(p.angle-yonganAngle),dv=-Math.sin(p.angle-yonganAngle);
 let keep=[[-p.w/2,p.w/2]];
 for(const [left,right,top,bottom] of yonganWorkAreas){
  let lo=-Infinity,hi=Infinity;
  for(const [pos,dir,min,max] of [[u,du,left,right],[v,dv,top,bottom]]){
   if(Math.abs(dir)<1e-8){if(pos<min||pos>max){lo=1;hi=0;break;}}
   else{const a=(min-pos)/dir,b=(max-pos)/dir;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));}
  }
  if(lo>=hi)continue;
  keep=keep.flatMap(([a,b])=>[[a,Math.min(b,lo)],[Math.max(a,hi),b]].filter(([start,end])=>end-start>.08));
 }
 if(keep.length===1&&keep[0][0]===-p.w/2&&keep[0][1]===p.w/2)return [p];
 return keep.map(([a,b])=>{const t=(a+b)/2,w=b-a,x=p.x+t*Math.cos(p.angle),z=p.z-t*Math.sin(p.angle);return {...p,x,z,w,ring:clearanceRect(x,z,w,p.d,p.angle)};});
}

export const yonganZebras=[
 {id:'west',u:-14.0,v:-4.2,w:3.8,d:37.7,sideways:false},
 {id:'east',u:29.6,v:-5.4,w:3.8,d:33,sideways:false},
 {id:'north',u:7.1,v:-28.3,w:23.8,d:3.9,sideways:true},
 {id:'south',u:7.1,v:22.9,w:26.2,d:3.8,sideways:true}
];
export function addYonganCrossing(scene){
 const root=new T.Group();root.name='永安路 × 曙光街 · 四向过街口';scene.add(root);
 const surface=createSurveySurfaces(root),batch=createUrbanBatch(root),paint='#e2e0cd';
 const streetTrees=createTreeBatch(root,{ground:westGroundHeight,leafDensity:21,park:true});
 const polygon=(outline,col,y,kind)=>surface.polygon(outline.map(([u,v])=>yonganWorld(u,v)),col,y,kind);
 const rect=(u,v,w,d)=>[[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]];
 function box(color,u,y,v,w,h,d,angle=0,kind='box'){
  const [x,z]=yonganWorld(u,v);batch.part(kind,color,x,westGroundHeight(x,z)+y,z,w,h,d,yonganAngle+angle);
 }
 polygon(yonganAsphalt,'#777877',.205,'asphalt');
 for(const ring of yonganWalks)polygon(ring,'#b4aaa0',.236,'paving');
 for(const kerb of yonganKerbs)for(let i=1;i<kerb.length;i++){
  const [a,b]=kerb[i-1],[c,d]=kerb[i],du=c-a,dv=d-b,length=Math.hypot(du,dv),n=Math.ceil(length/1.8);
  for(let j=0;j<n;j++){
   const t=(j+.5)/n,u=a+du*t,v=b+dv*t;
   if(yonganZebras.some(cr=>Math.abs(u-cr.u)<cr.w/2+1.4&&Math.abs(v-cr.v)<cr.d/2+2.4))continue;
   box('#a59e92',u,.265,v,length/n-.025,.112,.18,-Math.atan2(dv,du));
  }
 }
 for(const [u,v,w,d] of yonganBeds){
  polygon(rect(u,v,w,d),'#657352',.265,'green');
  for(const k of [-1,1]){box('#aba69c',u,.275,v+k*d/2,w,.13,.14);box('#aba69c',u+k*w/2,.275,v,.14,.13,d);}
 }
 for(const [i,cr] of yonganZebras.entries()){
  const len=cr.sideways?cr.w:cr.d,n=Math.floor(len/.94);
  for(let j=0;j<n;j++){
   const t=((j+.5)/n-.5)*len;
   polygon(rect(cr.u+(cr.sideways?t:0),cr.v+(cr.sideways?0:t),cr.sideways?.43:cr.w,cr.sideways?cr.d:.43),paint,.216,'paint');
  }
  // Each stop line only spans traffic approaching its crosswalk.
  const stops=[[-17.6,1.7,.24,8.7],[33.6,-8.2,.24,8.2],[3.1,-32.1,6.4,.24],[10.6,26.5,6.2,.24]];
  polygon(rect(...stops[i]),paint,.216,'paint');
 }
 for(const [u,v,w,d] of [[-48,-3.5,35,.12],[52,-3.6,30,.12],[7.1,-52,.13,34],[7,47,.13,32]])polygon(rect(u,v,w,d),'#cbb774',.216,'paint');
 for(const u of [-60,-49,-38,44,55,65])for(const v of [-7.8,1.1])polygon(rect(u,v,4.3,.13),paint,.216,'paint');
 for(const v of [-62,-51,-40,35,46,57])for(const u of [3.5,10.8])polygon(rect(u,v,.13,4),paint,.216,'paint');
 // The two ground photos show square pits in the block paving and white lower trunks.
 for(const [i,[u,v]] of [[-58,-21],[-50,-21],[-41,-21],[-34,-21],[-25.8,-27],[-8.8,-50],[-9.2,-58],[21.9,-56],[22.1,-64],[38.3,-27],[45.1,-27],[51,-28],[60,-26.5],[66,-26.5],[72,-26.4],[-59,15.3],[-51,15.3],[-42.6,15.7],[-35,15.5],[-21.7,18.5],[20,44],[20,51],[20,56.5],[42,12.9],[49.8,12.9]].entries()){
  box('#998e79',u,.249,v,1.74,.035,1.74);box('#5b5546',u,.274,v,1.38,.027,1.38);
  for(const k of [-1,1])for(const a of [-.52,-.28,0,.28,.52]){box('#9c978a',u+k*.54,.295,v+a,.35,.028,.07);box('#9c978a',u+a,.295,v+k*.54,.07,.028,.35);}
  const [x,z]=yonganWorld(u,v);streetTrees.tree({x,z,height:6.3+(i%4)*.45,crown:5.4+(i%3)*.47,base:.282},i);
  box('#d2cec0',u,.77,v,.43,.97,.43,0,'stem');
 }
 // The two mast shadows are visible on both aerials. Device faces are unresolved.
 for(const [u,v,len] of [[-10.8,23,8.6],[24.8,-26.8,-9.3]]){
  box('#797b72',u,3.35,v,.19,6.24,.19,0,'stem');box('#85897f',u+len/2,6.36,v,Math.abs(len),.15,.13);
 }
 surface.finish();batch.finish();streetTrees.finish();root.userData.crossings=yonganZebras;return root;
}
