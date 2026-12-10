import * as T from 'three';
import {mapData} from '../map-data.js';
import {locateGates,sample,segments,subtractConvexFootprint} from '../geography.js';
import {createArchitecture} from './architecture.js';
import {gateApproaches,gatePortals} from '../gate-approaches.js';
import {clearanceRect,clearancePolygonsOverlap} from '../road-clearance.js';
import {gongjiWallRun} from '../gongji-layout.js';
import {addGongjiStonework} from './GongjiStonework.js';
import {addGongjiTower} from './GongjiTower.js';
import {newEastWallPoint,newEastPassageIntersects,newEastSolidIntervals,addNewEastPassageBase} from './NewEastPassage.js';
import {addFengyiGate} from './FengyiGate.js';
import {yingxunWallRun} from '../yingxun-layout.js';
import {addYingxunStonework} from './YingxunStonework.js';
import {addYingxunTower} from './YingxunTower.js';

// The four projecting runs in the surveyed OSM wall, in ring order within
// each corner. The paired approaches, tower centres and decks use the same
// vertices. Heights and orientation are estimates from the 2018 aerial set:
// https://mt.sohu.com/20180126/n529327193.shtml (photos by 梁生仁).
const wallCornerReturn=3.8;
const wallCornerSites=[
 ['nw','西北','霞叠楼',13,17,.64,[-1260,-508]],
 ['ne','东北','栖月楼',334,337,-.39,[207,-861]],
 ['sw','西南','瑞霭楼',120,124,2.62,[-1049,1025]],
 ['se','东南','凝秀楼',250,254,-2.46,[500,616]],
].map(([id,direction,name,first,last,yaw,ground])=>{
 const points=mapData.wall.slice(first,last+1);
 const [x,z]=points.reduce(([x,z],[u,v])=>[x+u/points.length,z+v/points.length],[0,0]);
 const at=mapData.wall[first],back=mapData.wall[first-1],length=Math.hypot(at[0]-back[0],at[1]-back[1]);
 return {id,name,direction,first,last,x,z,yaw,ground,approach:at.map((n,i)=>n+(back[i]-n)*12/length)};
});
export const cityCornerTowerStops=wallCornerSites.flatMap(({id,name,direction,x,z,ground,approach})=>{
 const title=direction+'角楼 · '+name,keywords='平遥古城墙 四角楼 城角楼 '+direction+'角 '+name+' '+name.slice(0,-1);
 const address=direction+'城角 · 二层砖木角楼，四面圆窗。楼体比例按航拍估算。';
 return [
  {id:'corner-'+id,name:title,keywords,address,eye:[approach[0],17.8,approach[1]],target:[x,15.85,z]},
  {id:'corner-'+id+'-ground',name:title+' · 城外仰望',keywords:keywords+' 城外 地面',address,eye:[ground[0],1.85,ground[1]],target:[x,12.5,z]},
 ];
});

// Work in the tower frame, facing into town. The upper storey is hollow.
// The circular openings pass through opposite walls, including the reveals.
function addWallCornerTower(a,site){
 const {x,z,yaw,id}=site,sw=id==='sw',c=Math.cos(yaw),s=Math.sin(yaw);
 const at=(u,y,v)=>[x+c*u+s*v,y,z-s*u+c*v];
 const block=(mat,u,y,v,w,h,d,fine=false)=>a.box(mat,...at(u,y,v),w,h,d,yaw,fine);
 const deck=10.57,waist=14.94,head=17.8,eave=18.55,windowY=16.43;
 const half=sw?2.36:2.14,radius=sw?.48:.615;
 block('stone',0,deck+.105,0,5.38,.21,5.38);
 const baseTop=sw?waist:waist-.58;
 block('brick',0,(baseTop+deck)/2,0,5,baseTop-deck,5);
 if(!sw)block('wood',0,waist-.33,0,4.43,.86,4.43);
 block('stone',0,deck+.32,0,5.1,.12,5.1,true);
 block('stone',0,waist-(sw?.08:.99),0,5.13,.16,5.13);
 block('wood',0,waist+.055,0,half*2,.11,half*2);
 block('stone',0,head-.055,0,half*2+.15,.12,half*2+.15);
 block('wood',0,head+.1,0,half*2-.14,.29,half*2-.14);
 block('wood',0,eave-.13,0,half*2+.88,.17,half*2+.88);
 const wall=new T.Shape();
 wall.moveTo(-half,waist);wall.lineTo(half,waist);wall.lineTo(half,head);wall.lineTo(-half,head);wall.closePath();
 const hole=new T.Path();hole.absarc(0,windowY,radius,0,Math.PI*2,true);wall.holes.push(hole);
 const wallGeo=new T.ExtrudeGeometry(wall,{depth:.36,curveSegments:16,bevelEnabled:false});
 const insideGeo=new T.ShapeGeometry(wall,16);insideGeo.rotateY(Math.PI);
 const rim=new T.RingGeometry(radius,radius+.125,32);
 const vertices=[],rolls=[];
 function quad(p,q,r,t){vertices.push(...p,...q,...r,...p,...r,...t);}
 for(let side=0;side<4;side++){
  const rot=side*Math.PI/2,angle=yaw+rot,co=Math.cos(rot),sn=Math.sin(rot);
  const face=(u,y,v)=>at(u*co+v*sn,y,-u*sn+v*co);
  function beam(p,q,width,mat='wood',fine=true){
   if(!fine||mat!=='tile')return a.beam(face(...p),face(...q),width,mat,fine);
   // The underside of each roll is embedded in the roof. Two sloping
   // facets capture its crown without hidden end caps on every segment.
   const dx=q[0]-p[0],dz=q[2]-p[2],len=Math.hypot(dx,dz);
   if(len<.001)return;
   const panel=([u,y,v],side)=>face(u+side*dz*width/(2*len),y+(side?0:width*.61),v-side*dx*width/(2*len));
   for(const side of [-1,1]){
    const e=panel(p,side),f=panel(q,side),g=panel(q,0),h=panel(p,0);
    rolls.push(...e,...f,...g,...e,...g,...h);
   }
  }
  const box=(mat,u,y,v,w,h,d,fine=true)=>a.box(mat,...face(u,y,v),w,h,d,angle,fine);
  a.add(wallGeo,'brick',face(0,0,half-.36),[1,1,1],angle);
  a.add(insideGeo,'dark',face(0,0,half-.365),[1,1,1],angle,true);
  a.add(rim,'stone',face(0,windowY,half+.012),[1,1,1],angle);
  const edgeRing=new T.RingGeometry(radius+.107,radius+.163,32);
  a.add(edgeRing,'wood',face(0,windowY,half+.022),[1,1,1],angle,true);edgeRing.dispose();
  // Eaves below the window storey are continuous on three towers. The
  // southwest tower instead has a tiled porch with two exposed front posts.
  if(!sw||side===0){
   const end=sw?4.22:2.97,span=sw?1.83:2.97,base=sw?13.84:14.46;
   const skirt=(t,u)=>[u*(span*(1-t)+(sw?span:half)*t),base+(waist+.21-base)*t*t+.1*u**8*(1-t),end+(sw?2.46-end:half-end)*t];
   for(let i=0;i<16;i++)for(let j=0;j<3;j++){
    const p=(k,l)=>face(...skirt(l/3,k/8-1));
    quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1));
   }
   for(let i=-10;i<=10;i++)for(let j=0;j<2;j++)beam(skirt(j/2,i/10),skirt((j+1)/2,i/10),i===10?.14:.072,'tile');
   box('wood',0,base-.08,end-.12,span*2,.16,.22);
   for(let i=-2;i<=2;i++){
    const u=i*span*.43;
    for(let k=0;k<3;k++)box(k%2?'paint':'wood',u,base-.49+k*.155,end-.43,.28+k*.195,.138,.29+k*.13);
   }
   if(sw){
    for(const sign of [-1,1]){
     const [px,,pz]=face(sign*1.52,0,3.82);
     a.column(px,deck,pz,base-deck,.126,'wood');
     box('stone',sign*1.52,deck+.18,3.82,.38,.36,.38);
    }
    box('wood',0,base-.53,3.82,3.44,.21,.2);
   }
  }
  // Four lifted corners meet the short gables. The fall is curved, with
  // roll tiles following each roof slope and a raised ridge on every hip.
  const edge=3.68,inner=1.51;
  const lower=(u,t)=>{
   const v=edge+(inner-edge)*t;
   return [v*u,eave+.85*(.35*t+.65*t*t)+.435*Math.abs(u)**6*(1-t)**2,v];
  };
  for(let j=0;j<5;j++)for(let i=-10;i<10;i++){
   const p=(u,t)=>face(...lower(u/10,t/5));
   quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1));
  }
  for(let i=-14;i<14;i++){
   for(let k=0;k<3;k++)beam(lower(i/14,k/3),lower(i/14,(k+1)/3),i===-14?.195:.084,'tile',i!==-14);
   if(i%2)continue;
   const p=lower(i/14,0),q=lower((i+2)/14,0);
   beam([p[0],p[1]-.08,p[2]],[q[0],q[1]-.08,q[2]],.17,'wood');
  }
  for(let i=-5;i<=5;i++){
   const p=lower(i/5,0);
   beam([i*.41,eave-.24,half-.13],[p[0],p[1]-.105,p[2]-.08],.112,'wood');
  }
  box('wood',0,head+.19,half-.12,half*2+.31,.26,.28,false);
  for(const u of [-1.86,-.93,0,.93,1.86])for(let k=0;k<3;k++)
   box(k===1?'paint':'wood',u,head+.32+k*.139,half-.055+k*.1,.25+k*.19,.13,.31+k*.175);
  // A cross of four pitched arms, without intersecting full roof meshes.
  const gable=inner+.37,pitch=u=>eave+.85+1.23*(1-Math.abs(u))**1.33;
  const timber=[];
  for(let i=-8;i<8;i++){
   const p=(u,outer)=>face(u*inner,pitch(u),outer?gable:Math.abs(u)*inner);
   const u=i/8,v=(i+1)/8;
   quad(p(u,false),p(u,true),p(v,true),p(v,false));
   beam([u*inner,pitch(u),gable],[v*inner,pitch(v),gable],.155,'tile',false);
   const top=t=>face(t*inner,pitch(t)-.045,gable-.1),base=t=>face(t*inner,eave+.57,gable-.1);
   timber.push(...base(u),...base(v),...top(v),...base(u),...top(v),...top(u));
   if(i%2===0)beam([u*inner,eave+.65,gable-.05],[u*inner,pitch(u)-.025,gable-.05],.087,'wood');
   if(i%2===0)beam([u*inner,pitch(u)+.017,Math.abs(u)*inner],[u*inner,pitch(u)+.017,gable],.077,'tile');
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(timber,3));g.computeVertexNormals();a.add(g,'wood');g.dispose();
  const peak=pitch(0);
  beam([0,peak+.07,0],[0,peak+.07,gable+.075],.215,'tile',false);
  beam([0,peak,gable],[0,peak+.39,gable+.15],.15,'tile',false);
  beam([0,peak+.39,gable+.15],[0,peak+.46,gable-.06],.13,'tile');
  beam([-edge,eave+.43,edge],[-edge-.19,eave+.7,edge+.19],.135,'tile',false);
  beam([0,peak-.04,gable+.02],[0,peak-.64,gable+.02],.155,'wood');
 }
 wallGeo.dispose();insideGeo.dispose();rim.dispose();
 for(const [data,fine] of [[vertices,false],[rolls,true]]){
  const roofs=new T.BufferGeometry();roofs.setAttribute('position',new T.Float32BufferAttribute(data,3));roofs.computeVertexNormals();
  a.add(roofs,'tile',[0,0,0],[1,1,1],0,fine);roofs.dispose();
 }
 // Recessed entrance with radial stone voussoirs and braced wooden leaves.
 const arch=new T.Shape();arch.moveTo(-.85,0);arch.lineTo(-.85,1.75);arch.absarc(0,1.75,.85,Math.PI,0,true);arch.lineTo(.85,0);arch.closePath();
 const entry=new T.ExtrudeGeometry(arch,{depth:.065,bevelEnabled:false,curveSegments:12});
 a.add(entry,'wood',at(0,deck+.2,2.505),[1,1,1],yaw);entry.dispose();
 for(let j=0;j<15;j++){
  const p=i=>at(.95*Math.cos(i*Math.PI/15),deck+1.95+.95*Math.sin(i*Math.PI/15),2.56);
  a.beam(p(j),p(j+1),.236,'stone',true);
 }
 for(const side of [-1,1]){
  block('stone',side*.95,deck+1.075,2.56,.18,1.75,.18,true);
  for(let j=0;j<3;j++)block('dark',side*.415,deck+.44+j*.65,2.59,.79,.054,.045,true);
  block('gold',side*.115,deck+1.33,2.635,.07,.12,.08,true);
 }
 block('stone',0,deck+.085,2.83,2.22,.17,.61);
 return {...site,windowY,radius,deck,roofTop:eave+2.54,waistRoof:sw?'porch':'skirt'};
}

// Local portal envelopes replace the old 160 m-wide cutting strips. The latter
// removed unrelated sides of the barbicans and left the ring visibly broken.
export function cityWallPortals(){
 return gatePortals;
}
export function cityWallPortalCut(line,p){
 const yaw=p.passageAngle??p.angle,c=Math.cos(yaw),s=Math.sin(yaw),local=q=>[(q[0]-p.x)*c-(q[1]-p.z)*s,(q[0]-p.x)*s+(q[1]-p.z)*c];
 const a=local(line.start),b=local(line.end);let lo=0,hi=1;
 for(const [i,extent]of [[0,p.half-.18],[1,p.depth-.15]]){
  const d=b[i]-a[i];if(Math.abs(d)<1e-9){if(Math.abs(a[i])>extent)return null;continue;}
  const u=(-extent-a[i])/d,v=(extent-a[i])/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>=hi)return null;
 }
 return [lo,hi];
}

export function createPingyaoCityWall(materials) {
 // These three timbers share the same rough, front-sided finish. Preserve each
 // original diffuse colour on the vertices of one material batch per LOD.
 const basePigments={paint:materials.gatePaint.color,dark:materials.dark.color};
 const wallMaterials={...materials,brick:materials.wallBrick,stone:materials.wallCap,wood:materials.gatePolychrome,red:materials.gatePolychrome,paint:materials.gatePolychrome,dark:materials.gatePolychrome,tile:materials.gateTile};
 const a=createArchitecture(wallMaterials,{compactCaps:true,basePigments}),{wall}=locateGates(mapData),portals=cityWallPortals();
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
  if(index>=gongjiWallRun.first&&index<gongjiWallRun.last||index>=yingxunWallRun.first&&index<yingxunWallRun.last)continue;
  const j=(index+1)%ring.length;
  const nearNewEast=index>=276&&index<=281;
  const at=(t,u,y)=>{
   if(nearNewEast){
    const p=newEastWallPoint(index,ring[index],joins[index],u),q=newEastWallPoint(j,ring[j],joins[j],u);
    return [p[0]+(q[0]-p[0])*t,y,p[1]+(q[1]-p[1])*t];
   }
   const p=sample(line,t);
   return [p[0]+(joins[index][0]*(1-t)+joins[j][0]*t)*u,y,p[1]+(joins[index][1]*(1-t)+joins[j][1]*t)*u];
  };
  const footprint=[at(0,-4,0),at(1,-4,0),at(1,4,0),at(0,4,0)].map(([x,,z])=>[x,z]);
  const eastPassage=newEastPassageIntersects(footprint);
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
   quad('paving',at(start,-3,10.5),at(end,-3,10.5),at(end,3,10.5),at(start,3,10.5));
   if(overPassage&&!eastPassage)quad('brick',at(start,-baseWidth,base),at(end,-baseWidth,base),at(end,baseWidth,base),at(start,baseWidth,base));
   for(const t of [start,end])quad('brick',at(t,-baseWidth,base),at(t,baseWidth,base),at(t,3,10.5),at(t,-3,10.5));
   const p=sample(line,start),q=sample(line,end),len=line.length*(end-start),angle=-Math.atan2(q[1]-p[1],q[0]-p[0]);
   for(const side of [-1,1]){
    // Each bastion has a single outer parapet. The inner parapet turns
    // across the back of the deck, leaving both wall walks connected.
    if(side===-1&&wallCornerSites.some(t=>index>=t.first&&index<t.last))continue;
    const head=side===-1&&wallCornerSites.some(t=>index===t.last)?wallCornerReturn/line.length:start;
    const tail=side===-1&&wallCornerSites.some(t=>index===t.first-1)?1-wallCornerReturn/line.length:end;
    // Parapet faces share the same corner vertices instead of stopping short.
    const cornerFace=side===1&&wallCornerSites.some(t=>index>=t.first-1&&index<=t.last);
    const left=cornerFace?tail:head,right=cornerFace?head:tail;
    if(cornerFace){
     // The coping projects beyond the tapered wall. Close its underside
     // with a continuous stepped drip course, visible from the moat bank.
     const profile=[[2.95,10.28],[3.2,10.38],[3.2,10.5],[3.13,10.55]];
     for(let k=1;k<profile.length;k++){
      const p=profile[k-1],q=profile[k];
      quad('stone',at(head,...p),at(tail,...p),at(tail,...q),at(head,...q));
     }
    }
    quad('brick',at(left,side*2.65,10.5),at(right,side*2.65,10.5),at(right,side*2.65,11.3),at(left,side*2.65,11.3));
    quad('brick',at(right,side*3.15,10.5),at(left,side*3.15,10.5),at(left,side*3.15,11.3),at(right,side*3.15,11.3));
    if(nearNewEast)quad('stone',at(head,side*3,10.5),at(tail,side*3,10.5),at(tail,side*3.15,10.5),at(head,side*3.15,10.5));
    quad('stone',at(head,side*2.65,11.3),at(tail,side*2.65,11.3),at(tail,side*3.15,11.3),at(head,side*3.15,11.3));
    for(let d=.8;d<(tail-head)*line.length;d+=3.1){const t=head+d/line.length,pos=at(t,side*2.9,11.76);a.box('brick',...pos,1.65,.94,.62,angle);a.box('stone',pos[0],12.28,pos[2],1.77,.12,.72,angle,true);}
   }
  }
  section(0,1,eastPassage||cutters.length>0);
  if(eastPassage){
   addNewEastPassageBase(a,at,7.45);
   for(const [start,end] of newEastSolidIntervals(line))solidSections.push({start:sample(line,start),end:sample(line,end)});
  }
  if(cutters.length){
   const bases=cutters.reduce((pieces,cut)=>pieces.flatMap(p=>clearancePolygonsOverlap(p,cut)?subtractConvexFootprint(p,cut):[p]),[footprint]);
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
 addGongjiStonework(a);
 addYingxunStonework(a);
 for(const p of portals){
  if(p.name==='拱极门'){addGongjiTower(a,p);continue;}
  if(p.name==='凤仪门'){addFengyiGate(a);continue;}
  if(p.name==='迎薰门'){addYingxunTower(a,p);continue;}
  if(p.name==='北门瓮城外门'||p.name==='迎薰门瓮城外门')continue;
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
 // Fill the space between the surveyed projecting walls and the return
 // facing the town, retaining the OSM outer faces and their mitred joins.
 const corners=wallCornerSites.map(site=>{
  const {first,last}=site;
  function joinAt(i,j,offset){
   const t=wallCornerReturn/Math.hypot(ring[i][0]-ring[j][0],ring[i][1]-ring[j][1]);
   return ring[i].map((p,k)=>(p+joins[i][k]*offset)*(1-t)+(ring[j][k]+joins[j][k]*offset)*t);
  }
  const backA=joinAt(first,first-1,-2.92),backB=joinAt(last,last+1,-2.92);
  const outline=[joinAt(first,first-1,0),...ring.slice(first,last+1),joinAt(last,last+1,0),backB,backA];
  const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)));
  const base=new T.ExtrudeGeometry(shape,{depth:10.535,bevelEnabled:false});base.rotateX(-Math.PI/2);
  a.add(base,'brick');base.dispose();
  const front=ring.slice(first,last+1).map((p,k)=>p.map((v,i)=>v+2.78*joins[first+k][i]));
  a.groundPolygon([joinAt(first,first-1,2.78),...front,joinAt(last,last+1,2.78),backB,backA],'paving',10.57);
  const dx=backB[0]-backA[0],dz=backB[1]-backA[1],len=Math.hypot(dx,dz),angle=-Math.atan2(dz,dx);
  const mid=[(backB[0]+backA[0])/2,(backB[1]+backA[1])/2];
  a.box('brick',mid[0],10.8,mid[1],len,.56,.4,angle);
  a.box('stone',mid[0],11.1,mid[1],len+.12,.105,.51,angle,true);
  const n=Math.ceil(len/1.68);
  for(let i=0;i<=n;i++)a.box('wood',backA[0]+dx*i/n,11.32,backA[1]+dz*i/n,.135,.56,.135,angle,true);
  a.box('wood',mid[0],11.57,mid[1],len+.12,.12,.13,angle,true);
  return addWallCornerTower(a,site);
 });
 const root=a.finish();root.userData.wallSurvey={closed:true,portals,solidSections,gateTiers:3,corners,estimated:true};return root;
}
