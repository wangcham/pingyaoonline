import * as T from 'three';
import {mapData} from '../map-data.js';
import {locateGates,sample,segments} from '../geography.js';
import {createArchitecture} from './architecture.js';
import {gateApproaches,gatePortals} from '../gate-approaches.js';
import {clearanceRect,clearancePolygonsOverlap} from '../road-clearance.js';

// Local portal envelopes replace the old 160 m-wide cutting strips. The latter
// removed unrelated sides of the barbicans and left the ring visibly broken.
export function cityWallPortals(){
 return gatePortals;
}
export function cityWallPortalCut(line,p){
 const c=Math.cos(p.angle),s=Math.sin(p.angle),local=q=>[(q[0]-p.x)*c-(q[1]-p.z)*s,(q[0]-p.x)*s+(q[1]-p.z)*c];
 const a=local(line.start),b=local(line.end);let lo=0,hi=1;
 for(const [i,extent]of [[0,p.half-.18],[1,p.depth-.15]]){
  const d=b[i]-a[i];if(Math.abs(d)<1e-9){if(Math.abs(a[i])>extent)return null;continue;}
  const u=(-extent-a[i])/d,v=(extent-a[i])/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>=hi)return null;
 }
 return [lo,hi];
}

// Clip just the masonry footprint in the passage, including a narrow margin
// at bends. Cutting whole runs through their full depth leaves open side bays.
function subtractWallFootprint(subject,cutter){
 const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 const sign=Math.sign(cross(cutter[0],cutter[1],cutter[2])),pieces=[];
 for(const [i,a] of cutter.entries()){
  const b=cutter[(i+1)%cutter.length],inside=[],outside=[];
  for(const [j,p] of subject.entries()){
   const q=subject[(j+1)%subject.length],pd=sign*cross(a,b,p),qd=sign*cross(a,b,q);
   (pd>=-1e-6?inside:outside).push(p);
   if((pd>=-1e-6)!==(qd>=-1e-6)){
    const f=pd/(pd-qd),hit=[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];
    inside.push(hit);outside.push(hit);
   }
  }
  if(outside.length>=3)pieces.push(outside);
  if(inside.length<3)break;
  subject=inside;
 }
 return pieces;
}
export function createPingyaoCityWall(materials) {
 const wallMaterials={...materials,brick:materials.wallBrick,stone:materials.wallCap,wood:materials.gateWood,red:materials.gateWood,paint:materials.gatePaint,tile:materials.gateTile};
 const a=createArchitecture(wallMaterials),{wall}=locateGates(mapData),portals=cityWallPortals();
 const openings=[
  ...portals.map(p=>clearanceRect(p.x,p.z,p.half*2,p.depth*2,p.angle)),
  ...gateApproaches.flatMap(({points,width})=>segments(points).map(line=>{
   const [x,z]=sample(line,.5),angle=-Math.atan2(line.end[1]-line.start[1],line.end[0]-line.start[0]);
   return clearanceRect(x,z,line.length+.8,width+.48,angle);
  })),
 ];
 const ring=mapData.wall.slice(0,-1),joins=ring.map((p,i)=>{
  const prev=ring[(i+ring.length-1)%ring.length],next=ring[(i+1)%ring.length];
  const la=Math.hypot(p[0]-prev[0],p[1]-prev[1]),lb=Math.hypot(next[0]-p[0],next[1]-p[1]);
  const na=[-(p[1]-prev[1])/la,(p[0]-prev[0])/la],nb=[-(next[1]-p[1])/lb,(next[0]-p[0])/lb],sum=[na[0]+nb[0],na[1]+nb[1]],den=sum[0]*nb[0]+sum[1]*nb[1];
  return den>.15?sum.map(v=>v/den):nb;
 });
 const solidSections=[];
 function quad(mat,p,q,r,s){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...p,...q,...r,...p,...r,...s],3));g.computeVertexNormals();a.add(g,mat);g.dispose();}
 for(const [index,line]of wall.entries()){
  const j=(index+1)%ring.length;
  const at=(t,u,y)=>{const p=sample(line,t);return [p[0]+(joins[index][0]*(1-t)+joins[j][0]*t)*u,y,p[1]+(joins[index][1]*(1-t)+joins[j][1]*t)*u];};
  const footprint=[at(0,-4,0),at(1,-4,0),at(1,4,0),at(0,4,0)].map(([x,,z])=>[x,z]);
  const cutters=openings.filter(p=>clearancePolygonsOverlap(footprint,p));
  function section(start,end,overPassage){
   if(end<=start+1e-6)return;
   if(!overPassage)solidSections.push({start:sample(line,start),end:sample(line,end)});
   const base=overPassage?7.45:0,baseWidth=4-base/10.5;
   // Shared miter vertices join every straight, curved and projecting wall run.
   for(const side of [-1,1]){
    const ps=[at(start,side*baseWidth,base),at(end,side*baseWidth,base),at(end,side*3,10.5),at(start,side*3,10.5)];
    quad('brick',...(side===1?ps:ps.reverse()));

   }
   quad('stone',at(start,-3,10.5),at(end,-3,10.5),at(end,3,10.5),at(start,3,10.5));
   if(overPassage)quad('brick',at(start,-baseWidth,base),at(end,-baseWidth,base),at(end,baseWidth,base),at(start,baseWidth,base));
   for(const t of [start,end])quad('brick',at(t,-baseWidth,base),at(t,baseWidth,base),at(t,3,10.5),at(t,-3,10.5));
   const p=sample(line,start),q=sample(line,end),len=line.length*(end-start),angle=-Math.atan2(q[1]-p[1],q[0]-p[0]);
   for(const side of [-1,1]){
    // Parapet faces share the same corner vertices instead of stopping short.
    quad('brick',at(start,side*2.65,10.5),at(end,side*2.65,10.5),at(end,side*2.65,11.3),at(start,side*2.65,11.3));
    quad('brick',at(end,side*3.15,10.5),at(start,side*3.15,10.5),at(start,side*3.15,11.3),at(end,side*3.15,11.3));
    quad('stone',at(start,side*2.65,11.3),at(end,side*2.65,11.3),at(end,side*3.15,11.3),at(start,side*3.15,11.3));
    for(let d=.8;d<len;d+=3.1){const t=start+d/line.length,pos=at(t,side*2.9,11.76);a.box('brick',...pos,1.65,.94,.62,angle);a.box('stone',pos[0],12.28,pos[2],1.77,.12,.72,angle,true);}
   }
  }
  section(0,1,cutters.length>0);
  if(cutters.length){
   const bases=cutters.reduce((pieces,cut)=>pieces.flatMap(p=>clearancePolygonsOverlap(p,cut)?subtractWallFootprint(p,cut):[p]),[footprint]);
   for(const base of bases){
    const area=Math.abs(base.reduce((sum,p,i)=>{const q=base[(i+1)%base.length];return sum+p[0]*q[1]-p[1]*q[0];},0));
    if(area<.025)continue;
    const shape=new T.Shape(base.map(([x,z])=>new T.Vector2(x,-z)));
    const geo=new T.ExtrudeGeometry(shape,{depth:7.45,bevelEnabled:false});geo.rotateX(-Math.PI/2);
    a.add(geo,'brick',[0,-.015,0]);geo.dispose();
   }
  }
 }
 function arch(p){
  const {x,z,angle,opening:r,spring,half:w}=p,top=10.5;
  const s=new T.Shape();s.moveTo(-w,-.35);s.lineTo(-r,-.35);s.lineTo(-r,spring);s.absarc(0,spring,r,Math.PI,0,true);s.lineTo(r,-.35);s.lineTo(w,-.35);s.lineTo(w,top);s.lineTo(-w,top);s.closePath();
  const geo=new T.ExtrudeGeometry(s,{depth:p.depth*2,bevelEnabled:false});geo.translate(0,0,-p.depth);a.add(geo,'brick',[x,0,z],[1,1,1],angle);geo.dispose();
  const world=(u,y,v)=>[x+u*Math.cos(angle)+v*Math.sin(angle),y,z-u*Math.sin(angle)+v*Math.cos(angle)];
  // Radial voussoirs frame a deep vaulted opening on both faces.
  for(const face of [-1,1])for(let i=0;i<19;i++){
   const aa=i*Math.PI/19,bb=(i+1)*Math.PI/19,rr=r+.38,v=face*(p.depth+.015);
   quad('stone',world(r*Math.cos(aa),spring+r*Math.sin(aa),v),world(rr*Math.cos(aa),spring+rr*Math.sin(aa),v),world(rr*Math.cos(bb),spring+rr*Math.sin(bb),v),world(r*Math.cos(bb),spring+r*Math.sin(bb),v));
  }
  a.box('stone',x,10.6,z,w*2,.2,p.depth*2,angle);
  if(!p.tower)for(const face of [-1,1])for(let u=-w+.6;u<w;u+=2.7){const pt=world(u,11.55,face*(p.depth-.3));a.box('brick',...pt,1.4,1.7,.6,angle);}
 }
 for(const p of portals){
  arch(p);if(!p.tower)continue;
  // Three closely stacked eaves, dark timber galleries and restrained painted
  // brackets, referenced to front / rampart photographs of Pingyao's gates.
  const local=(u,y,v)=>[p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle),y,p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle)];
  for(const [base,w,d,h]of [[10.8,21,11.2,3.4],[15.0,17.45,9.1,3.0],[18.85,14.4,7.6,2.9]]){
   a.hall({x:p.x,z:p.z,w,d,h,base,hip:true,bays:5,yaw:p.angle,wall:'wood',painted:true});
   for(const side of [-1,1]){
    const left=local(-w/2,0,side*(d/2+.25)),right=local(w/2,0,side*(d/2+.25));a.rail(left[0],left[2],right[0],right[2],base+.1,'wood');
    for(let u=-w/2+.3;u<w/2;u+=1.05)for(let k=0;k<4;k++){const pt=local(u,base+h-.68+k*.18,side*(d/2+.18));a.box(k%2?'wood':'paint',...pt,.3+k*.22,.12,.55+k*.28,p.angle,true);}
   }
  }
 }
 // The lower west gate lies in an existing break in the mapped wall. Bridge
 // each jamb back to its masonry return without filling the open passage.
 for(const [start,end] of [[[-1157.7,47.8],[-1150.3,51.8]],[[-1152.1,79.6],[-1150.3,73.5]]]){
  const dx=end[0]-start[0],dz=end[1]-start[1],angle=-Math.atan2(dz,dx),length=Math.hypot(dx,dz)+.65;
  a.box('brick',(start[0]+end[0])/2,5.1,(start[1]+end[1])/2,length,10.8,6,angle);
  a.box('stone',(start[0]+end[0])/2,10.6,(start[1]+end[1])/2,length,.22,6.15,angle);
 }
 // Low masonry corner sentries differ from the taller main gatehouses.
 for(const [x,z]of [[-1234,-480],[-1018,999],[476,604],[177,-833]]){
  a.box('brick',x,5.25,z,10,10.5,10);a.box('brick',x,12.2,z,7.5,3.4,7.5);a.roof(x,14,z,8.3,8.3,1.8,{hip:true});
  for(const side of [-1,1])for(const u of [-2.1,0,2.1]){a.box('dark',x+u,12.25,z+side*3.76,.4,.85,.025,0,true);a.box('dark',x+side*3.76,12.25,z+u,.025,.85,.4,0,true);}
 }
 const root=a.finish();root.userData.wallSurvey={closed:true,portals,solidSections,gateTiers:3,estimated:true};return root;
}
