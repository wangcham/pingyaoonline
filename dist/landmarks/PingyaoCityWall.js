import * as T from 'three';
import {mapData} from '../map-data.js';
import {locateGates,sample} from '../geography.js';
import {createArchitecture} from './architecture.js';

// Local portal envelopes replace the old 160 m-wide cutting strips. The latter
// removed unrelated sides of the barbicans and left the ring visibly broken.
export function cityWallPortals(){
 const {gates}=locateGates(mapData);
 return [
  ...gates.map(g=>({...g,x:g.center[0],z:g.center[1],half:9,depth:6,scale:1,tower:true})),
  {name:'凤仪门外门',x:-1175,z:82.5,angle:.126,half:7.1,depth:6,scale:.78},
  {name:'小南门',x:-599.3,z:847,angle:.09,half:9,depth:6,scale:1},
  {name:'北门瓮城外门',x:-555.1,z:-681.7,angle:.37,half:7.1,depth:6,scale:.78},
  {name:'上西门瓮城外门',x:-1083.1,z:827.6,angle:1.69,half:7.1,depth:6,scale:.78},
  {name:'下东门瓮城外门',x:349.2,z:-218.2,angle:1.75,half:7.1,depth:6,scale:.78},
  {name:'上东门瓮城外门',x:468.8,z:396.1,angle:1.78,half:7.1,depth:6,scale:.78},
 ];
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
export function createPingyaoCityWall(materials) {
 const wallMaterials={...materials,brick:materials.wallBrick,stone:materials.wallCap,wood:materials.gateWood,red:materials.gateWood,paint:materials.gatePaint,tile:materials.gateTile};
 const a=createArchitecture(wallMaterials),{wall}=locateGates(mapData),portals=cityWallPortals();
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
  let from=0;const intervals=portals.map(p=>cityWallPortalCut(line,p)).filter(Boolean).sort((a,b)=>a[0]-b[0]);
  function section(start,end){
   if(end<=start+1e-6)return;solidSections.push({start:sample(line,start),end:sample(line,end)});
   // Shared miter vertices join every straight, curved and projecting wall run.
   for(const side of [-1,1]){
    const ps=[at(start,side*4,0),at(end,side*4,0),at(end,side*3,10.5),at(start,side*3,10.5)];
    quad('brick',...(side===1?ps:ps.reverse()));

   }
   quad('stone',at(start,-3,10.5),at(end,-3,10.5),at(end,3,10.5),at(start,3,10.5));
   for(const t of [start,end])quad('brick',at(t,-4,0),at(t,4,0),at(t,3,10.5),at(t,-3,10.5));
   const p=sample(line,start),q=sample(line,end),len=line.length*(end-start),angle=-Math.atan2(q[1]-p[1],q[0]-p[0]);
   for(const side of [-1,1]){
    // Parapet faces share the same corner vertices instead of stopping short.
    quad('brick',at(start,side*2.65,10.5),at(end,side*2.65,10.5),at(end,side*2.65,11.3),at(start,side*2.65,11.3));
    quad('brick',at(end,side*3.15,10.5),at(start,side*3.15,10.5),at(start,side*3.15,11.3),at(end,side*3.15,11.3));
    quad('stone',at(start,side*2.65,11.3),at(end,side*2.65,11.3),at(end,side*3.15,11.3),at(start,side*3.15,11.3));
    for(let d=.8;d<len;d+=3.1){const t=start+d/line.length,pos=at(t,side*2.9,11.76);a.box('brick',...pos,1.65,.94,.62,angle);a.box('stone',pos[0],12.28,pos[2],1.77,.12,.72,angle,true);}
   }
  }
  for(const [lo,hi]of intervals){section(from,lo);from=Math.max(from,hi);}section(from,1);
 }
 function arch(p){
  const {x,z,angle,scale=1}=p,r=4.3*scale,w=p.half,top=10.5;
  const s=new T.Shape();s.moveTo(-w,0);s.lineTo(-r,0);s.lineTo(-r,3*scale);s.absarc(0,3*scale,r,Math.PI,0,true);s.lineTo(r,0);s.lineTo(w,0);s.lineTo(w,top);s.lineTo(-w,top);s.closePath();
  const geo=new T.ExtrudeGeometry(s,{depth:p.depth*2,bevelEnabled:false});geo.translate(0,0,-p.depth);a.add(geo,'brick',[x,0,z],[1,1,1],angle);geo.dispose();
  const world=(u,y,v)=>[x+u*Math.cos(angle)+v*Math.sin(angle),y,z-u*Math.sin(angle)+v*Math.cos(angle)];
  // Radial voussoirs frame a deep vaulted opening on both faces.
  for(const face of [-1,1])for(let i=0;i<19;i++){
   const aa=i*Math.PI/19,bb=(i+1)*Math.PI/19,rr=r+.38,v=face*(p.depth+.015);
   quad('stone',world(r*Math.cos(aa),3*scale+r*Math.sin(aa),v),world(rr*Math.cos(aa),3*scale+rr*Math.sin(aa),v),world(rr*Math.cos(bb),3*scale+rr*Math.sin(bb),v),world(r*Math.cos(bb),3*scale+r*Math.sin(bb),v));
  }
  a.box('stone',x,10.6,z,w*2,.2,p.depth*2,angle);
  if(!p.tower)for(const face of [-1,1])for(let u=-w+.6;u<w;u+=2.7){const pt=world(u,11.55,face*(p.depth-.3));a.box('brick',...pt,1.4,1.7,.6,angle);}
 }
 for(const p of portals){
  arch(p);if(!p.tower)continue;
  // Three closely stacked eaves, dark timber galleries and restrained painted
  // brackets, referenced to front / rampart photographs of Pingyao's gates.
  const local=(u,y,v)=>[p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle),y,p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle)];
  for(const [base,w,d,h]of [[10.8,18.2,10.1,3.1],[14.7,15.3,8.1,2.8],[18,12.9,7,2.7]]){
   a.hall({x:p.x,z:p.z,w,d,h,base,hip:true,bays:5,yaw:p.angle,wall:'wood',painted:true});
   for(const side of [-1,1]){
    const left=local(-w/2,0,side*(d/2+.25)),right=local(w/2,0,side*(d/2+.25));a.rail(left[0],left[2],right[0],right[2],base+.1,'wood');
    for(let u=-w/2+.3;u<w/2;u+=1.05)for(let k=0;k<4;k++){const pt=local(u,base+h-.68+k*.18,side*(d/2+.18));a.box(k%2?'wood':'paint',...pt,.3+k*.22,.12,.55+k*.28,p.angle,true);}
   }
  }
 }
 // Low masonry corner sentries differ from the taller main gatehouses.
 for(const [x,z]of [[-1234,-480],[-1018,999],[476,604],[177,-833]]){
  a.box('brick',x,5.25,z,10,10.5,10);a.box('brick',x,12.2,z,7.5,3.4,7.5);a.roof(x,14,z,8.3,8.3,1.8,{hip:true});
  for(const side of [-1,1])for(const u of [-2.1,0,2.1]){a.box('dark',x+u,12.25,z+side*3.76,.4,.85,.025,0,true);a.box('dark',x+side*3.76,12.25,z+u,.025,.85,.4,0,true);}
 }
 const root=a.finish();root.userData.wallSurvey={closed:true,portals,solidSections,gateTiers:3,estimated:true};return root;
}
