import * as T from 'three';
import {stationSite,stationLocal} from './gucheng-station-data.js';

const forecourtFloor=.14,forecourtDeck=3.94;
// Each array is traced independently from the rectified z18 orthophoto.
// The news photograph fixes the entry and turn direction on the southwest.
const forecourtRamps=[
 {id:'southwest',outer:-69,inner:-56.9,edges:[-42.47,-41.13,-39.53,-37.93,-36.20,-34.73,-33.27,-31.80,-30.07,-28.60]},
 {id:'northeast',outer:65.1,inner:53.4,edges:[-42.07,-40.60,-39.13,-37.27,-36.07,-34.33,-32.87,-31.27,-29.93,-28.07]},
];
const forecourtBarriers=[];

export function guchengStationForecourtBlocks(x,y,z){
 if(Math.abs(x-stationSite.center[0])>95||Math.abs(z-stationSite.center[1])>86)return false;
 const [u,v]=stationLocal(x,z);
 return forecourtBarriers.some(({a,b,w,h,solid})=>{
  const du=b[0]-a[0],dv=b[2]-a[2],t=Math.max(0,Math.min(1,((u-a[0])*du+(v-a[2])*dv)/(du*du+dv*dv)));
  if((u-a[0]-t*du)**2+(v-a[2]-t*dv)**2>w*w)return false;
  const base=a[1]+t*(b[1]-a[1]);
  return y<(base+h+.22)&&y>(solid?-.15:base-.28);
 });
}

function forecourtBuffer(){
 const pos=[],colors=[],uv=[],tint=new T.Color();
 return {
  quad(points,color,tex=[[0,0],[0,1],[1,1],[1,0]]){
   tint.set(color);
   for(const i of [0,1,2,0,2,3]){pos.push(...points[i]);colors.push(tint.r,tint.g,tint.b);uv.push(...tex[i]);}
  },
  finish(root,name,options={}){
   if(!pos.length)return;
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingBox();
   const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.85,...options}));
   m.name=name;m.castShadow=true;m.receiveShadow=true;root.add(m);return m;
  }
 };
}

function forecourtShrubs(group,lo,hi,toe,lawnY,random){
 const geometry=new T.IcosahedronGeometry(1,1),pos=geometry.attributes.position,normal=geometry.attributes.normal,shades=[];
 // Asymmetric leaf masses with a rough outline. The same vertices bend
 // consistently on adjacent faces, so there are no cracks in the foliage.
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),r=1+.09*Math.sin(5*x+3*y-8*z)+.055*Math.cos(11*x-7*y+5*z);
  pos.setXYZ(i,x*r,y*r,z*r);
  normal.setXYZ(i,x,y,z);const shade=.82+.14*y+.05*Math.sin(x*9+z*16);shades.push(shade,shade,shade);
 }
 geometry.setAttribute('color',new T.Float32BufferAttribute(shades,3));geometry.computeBoundingSphere();
 const shapes=[],gold=['#9d9f49','#a5a84f','#b1ad50','#8f9843','#b6ac4c'],green=['#536937','#687a40','#738145','#596e3b'];
 function tuft(u,v,w,d,h,palette){
  if(u-w/2<lo||u+w/2>hi)return;
  const y=lawnY(v)+h*.40;
  shapes.push({u,v,y,w,d,h,angle:random()*Math.PI*2,color:palette[Math.floor(random()*palette.length)]});
 }
 let clusters=0;
 for(let u=lo+1.6;u<hi-1.4;u+=2.0+random()*1.22){
  const v=toe+1.35+random()*.92,w=1.5+random()*1.25,h=.70+random()*.66;
  // The warm clipped bushes form an irregular ribbon behind a lower green
  // edge. Keep gaps between their crowns and below the hillside lettering.
  tuft(u,toe+.65,2.55,1.12,.72,green);
  tuft(u,v,w*1.1,1.55,h*.81,green);
  const palette=clusters%6===2?green:gold;
  for(let j=0;j<6;j++){
   const a=j*2.39996+random()*.7,r=(.14+random()*.22)*w;
   tuft(u+Math.cos(a)*r,v+Math.sin(a)*r*.70,w*(.48+random()*.27),.70+random()*.72,h*(.75+random()*.36),palette);
  }
  clusters++;
 }
 const material=new T.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.97});
 const mesh=new T.InstancedMesh(geometry,material,shapes.length),t=new T.Object3D(),color=new T.Color();
 for(const [i,q] of shapes.entries()){
  t.position.set(q.u,q.y,q.v);t.rotation.set(.10*Math.sin(q.angle),q.angle,.13*Math.cos(q.angle));t.scale.set(q.w/2,q.h/2,q.d/2);t.updateMatrix();
  mesh.setMatrixAt(i,t.matrix);mesh.setColorAt(i,color.set(q.color));
 }
 mesh.name='中央草坡下沿黄绿相间灌木';mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
 return {clusters,lobes:shapes.length};
}

export function addGuchengStationForecourt(parent,barriers=forecourtBarriers){
 const group=new T.Group();group.name='平遥古城站双梯、坡道与中央草坡';
 group.position.set(stationSite.center[0],0,stationSite.center[1]);group.rotation.y=stationSite.angle;parent.add(group);
 barriers.length=0;
 const walk=forecourtBuffer(),stone=forecourtBuffer(),silver=forecourtBuffer(),glass=forecourtBuffer(),notices=forecourtBuffer(),rampNotices=forecourtBuffer(),grass=forecourtBuffer(),streetFence=forecourtBuffer();
 const report={ramps:[],stairs:[],routes:{},green:{u:[-33.5,30],v:[-48.2,-36.8]}};
 function top(buf,u0,u1,v0,v1,y,color){
  const h=typeof y==='function'?y:()=>y;
  const points=[[u0,h(u0,v0),v0],[u0,h(u0,v1),v1],[u1,h(u1,v1),v1],[u1,h(u1,v0),v0]];
  buf.quad(points,color,points.map(([u,,v])=>[u/3.2,v/2.0]));
 }
 function beam(buf,a,b,w,h,color){
  const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
  const sx=len?-dz/len*w/2:w/2,sz=len?dx/len*w/2:0;
  const p=(q,s,y)=>[q[0]+sx*s,q[1]+y*h/2,q[2]+sz*s];
  buf.quad([p(a,1,1),p(b,1,1),p(b,-1,1),p(a,-1,1)],color);
  buf.quad([p(a,-1,-1),p(b,-1,-1),p(b,-1,1),p(a,-1,1)],color);
  buf.quad([p(a,1,1),p(b,1,1),p(b,1,-1),p(a,1,-1)],color);
  buf.quad([p(a,1,-1),p(a,-1,-1),p(a,-1,1),p(a,1,1)],color);
  buf.quad([p(b,-1,-1),p(b,1,-1),p(b,1,1),p(b,-1,1)],color);
 }
 function post(u,v,base,high,width=.047){
  beam(silver,[u-width/2,base+high/2,v],[u+width/2,base+high/2,v],width,high,'#aeb5b3');
 }
 // A capped block wall follows the stairs in profile. Gravity joints keep
 // their stone courses horizontal even where the coping rakes upward.
 function cheek(u,front,rear,h0,h1,w){
  barriers.push({a:[u,h0,front],b:[u,h1,rear],w:w/2+.03,h:.12,solid:true});
  const height=v=>h0+(h1-h0)*(v-front)/(rear-front);
  for(const side of [-1,1]){
   const x=u+side*w/2;
   for(let row=0;row*.52<h1;row++){
    const low=.10+row*.52;
    for(let col=-1;front+col*1.36<rear;col++){
     const left=front+(col+(row%2)*.5)*1.36;
     let a=Math.max(left,front),b=Math.min(left+1.36,rear);
     if(b<=a||height(b)<=low)continue;
     if(height(a)<low)a=front+(low-h0)*(rear-front)/(h1-h0);
     const ha=Math.min(low+.515,height(a)),hb=Math.min(low+.515,height(b));
     const corners=[[x,low,a],[x,ha,a],[x,hb,b],[x,low,b]];
     stone.quad(corners,['#868780','#91928a','#888a83','#8d8e86'][(row+Math.abs(col)*3)%4]);
    }
   }
  }
  beam(stone,[u,h0+.04,front],[u,h1+.04,rear],w+.09,.085,'#cac9bd');
 }
 function rail(a,b,{panels=false,rods=false}={}){
  const [ax,ay,az]=a,[bx,by,bz]=b,dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
  if(len<.08)return;
  barriers.push({a,b,w:.085,h:1.02,solid:false});
  const p=(t,h)=>[ax+dx*t,ay+(by-ay)*t+h,az+dz*t];
  for(const h of [.20,1.02])beam(silver,p(0,h),p(1,h),.055,.05,'#c2c8c5');
  const count=Math.max(1,Math.round(len/(panels?1.18:1.8)));
  for(let i=0;i<=count;i++){const [x,y,z]=p(i/count,0);post(x,z,y,1.02,i===0||i===count?.058:.045);}
  if(rods){
   beam(silver,p(0,.76),p(1,.76),.028,.028,'#b4bbb6');
   const n=Math.ceil(len/.19);for(let i=1;i<n;i++){const [x,y,z]=p(i/n,.2);post(x,z,y,.8,.023);}
   for(let i=0;i<count;i++){
    const lo=(i+.22)/count,hi=(i+.78)/count,q=[p(lo,.33),p(lo,.85),p(hi,.85),p(hi,.33)];
    for(const c of q){c[0]+=dz/len*.036;c[2]-=dx/len*.036;}
    notices.quad(q,['#9d3131','#ac4134','#ac653e'][i%3]);
   }
  }
  if(!panels)return;
  for(let i=0;i<count;i++){
   const t0=(i+.045)/count,t1=(i+.955)/count;
   glass.quad([p(t0,.26),p(t0,.94),p(t1,.94),p(t1,.26)],'#c1cec6');
   const n0=(i+.16)/count,n1=(i+.84)/count,corners=[p(n0,.39),p(n0,.81),p(n1,.81),p(n1,.39)];
   for(const c of corners)c[2]-=.019;
   rampNotices.quad(corners,['#ffffff','#e7dcd8','#f3ebdf'][i%3]);
  }
 }
 // The full center plateau projects beyond both stair heads in both images.
 top(walk,-58.45,58.45,-27.2,-20.12,forecourtDeck,'#b8b7ab');
 top(walk,-33.5,30,-36.8,-27.19,forecourtDeck,'#c1c1b7');
 top(walk,-76.5,76.5,-53.02,-27.2,forecourtFloor,'#bcbdb6');
 for(const [id,lo,hi,toe,crest] of [['southwest',-56.9,-33.5,-46.9,-27.2],['northeast',30,53.4,-46.65,-27.2]]){
  const mid=(lo+hi)/2,count=35,rise=(forecourtDeck-forecourtFloor)/count,rest=.91,tread=(crest-toe-rest*4)/count;
  const route=[[mid-3,toe-3]],rests=[];
  let v=toe,previous=forecourtFloor;
  for(let i=0;i<count;i++){
   const y=forecourtFloor+(i+1)*rise,d=tread+((i+1)%7===0&&i<count-1?rest:0);
   top(walk,lo,hi,v,v+d,y,i%3===0?'#a2a39d':'#9c9e98');
   stone.quad([[lo,previous,v],[lo,y,v],[hi,y,v],[hi,previous,v]],'#80837d');
   top(stone,lo,hi,v,v+.061,y+.007,'#c7c8bf');
   report.stairs.push({id,i,u:mid-3,v:v+d*.5,y});
   if(d>tread+.1)rests.push([v+tread,v+d,y]);
   v+=d;previous=y;
  }
  // A sloping strip between the stair halves is punctuated by four level
  // landings, as in the October 2023 photograph.
  let start=toe,startY=forecourtFloor+.04;
  for(const [a,b,h] of [...rests,[crest,crest,forecourtDeck]]){
   beam(stone,[mid,startY+.05,start],[mid,h+.09,a],.70,.10,'#c5c4b9');
   if(b>a)top(stone,mid-.35,mid+.35,a,b,h+.14,'#c5c4b9');
   start=b;startY=h+.04;
  }
  route.push([mid-3,crest+1],[mid-3,-23.5]);report.routes[id+'Stair']=route;
 }
 for(const {id,inner,outer,edges} of forecourtRamps){
  const toward=Math.sign(inner-outer),inside=inner-toward*1.48,outside=outer+toward*1.48,mid=(inside+outside)/2;
  const level=(forecourtDeck-forecourtFloor)/(8.5*Math.abs(inside-outside));
  let y0=forecourtFloor;
  const entry=mid-toward*.78,firstV=(edges[0]+edges[1])/2,route=[[entry,edges[0]-4],[entry,firstV]];
  top(walk,entry-.70,entry+.70,-46.85,firstV,forecourtFloor,'#b2b2a8');
  top(walk,Math.min(mid,entry-.1*toward),Math.max(mid,entry-.1*toward),edges[0],edges[1],forecourtFloor,'#b2b2a8');
  // Stone cheek by stairs and the outside parapet both rake up to deck.
  cheek(outer,edges[0]-1.05,-27.05,.20,4.86,.29);
  cheek(inner,edges[0]-2.45,-27.05,.14,4.10,.26);
  rail([inner,.19,edges[0]-2.3],[inner,4.14,-27.12]);
  for(let i=0;i<edges.length-1;i++){
   const front=edges[i],rear=edges[i+1],v=(front+rear)/2;
   const a=i===0?mid:i%2?inside:outside,b=i%2?outside:inside;
   const y1=y0+Math.abs(b-a)*level,slope=u=>y0+(y1-y0)*(u-a)/(b-a);
   const low=Math.min(a,b),high=Math.max(a,b);
   top(walk,low,high,front,rear,slope,'#a7a9a1');
   const q=[[a,forecourtFloor-.02,front],[a,y0,front],[b,y1,front],[b,forecourtFloor-.02,front]];
   stone.quad(q,'#8c8c83');
   rail([a,y0,front+.035],[b,y1,front+.035],{panels:id==='southwest'});
   const turn=b+(b===inside?toward:-toward)*.68,limit=b+(b===inside?toward:-toward)*1.36;
   const end=edges[i+2]??-26.55;
   top(walk,Math.min(b,limit),Math.max(b,limit),front,end,y1,'#b3b4a9');
   stone.quad([[b,forecourtFloor-.02,front],[b,y1,front],[limit,y1,front],[limit,forecourtFloor-.02,front]],'#92948c');
   stone.quad([[limit,forecourtFloor-.02,front],[limit,y1,front],[limit,y1,end],[limit,forecourtFloor-.02,end]],'#92948c');
   route.push([turn,v]);
   const nextV=i<8?(rear+edges[i+2])/2:-26.8;
   route.push([turn,nextV]);
   report.ramps.push({id,i,a,b,front,rear,v,y0,y1,turn});
   y0=y1;
  }
  const last=route.at(-1)[0],topLo=Math.min(inner,outer),topHi=Math.max(inner,outer);
  top(walk,topLo,topHi,-27.12,-24.65,forecourtDeck,'#b9baaf');
  route.push([last,-25.55],[inner+toward*2,-25.55],[inner+toward*2,-23.5]);
  report.routes[id+'Ramp']=route;
 }
 const [gl,gr]=report.green.u,[gf,gb]=report.green.v;
 const lawnY=v=>.26+(v-gf)/(gb-gf)*(forecourtDeck-.26);
 for(const u of [gl,gr]){
  cheek(u,gf,gb,.24,forecourtDeck+.08,.41);
  cheek(u,gb,-27.22,forecourtDeck+.08,forecourtDeck+.08,.41);
  rail([u,forecourtDeck+.08,gb],[u,forecourtDeck+.08,-27.22],{rods:true});
 }
 // Deterministic turf texture follows the entire slope without lawn-colored
 // paving between the characters. These are visual grain dimensions only.
 const turfCanvas=document.createElement('canvas');turfCanvas.width=128;turfCanvas.height=128;
 const tc=turfCanvas.getContext('2d');tc.fillStyle='#536d3c';tc.fillRect(0,0,128,128);
 let seed=71927;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<1600;i++){const x=random()*128,y=random()*128;tc.fillStyle=['#465c36','#83904d','#718648','#597741'][i%4];tc.fillRect(x,y,1+random()*2,1.7+random()*3.2);}
 const turf=new T.CanvasTexture(turfCanvas);turf.colorSpace=T.SRGBColorSpace;turf.wrapS=turf.wrapT=T.RepeatWrapping;turf.anisotropy=4;
 grass.quad([[gl,lawnY(gf),gf],[gl,lawnY(gb),gb],[gr,lawnY(gb),gb],[gr,lawnY(gf),gf]],'#ffffff',[[0,0],[0,3.8],[22,3.8],[22,0]]);
 rail([gl,forecourtDeck,gb],[gr,forecourtDeck,gb],{rods:true});
 for(let u=gl+.7;u<gr;u+=1.28){
  const h=.32+random()*.22;beam(grass,[u-.66,h*.5+.19,gf+.28],[u+.66,h*.5+.19,gf+.28],.68,h,'#afb276');
 }
 report.green.planting=forecourtShrubs(group,gl+.25,gr-.25,gf,lawnY,random);
 // Along the station-side kerb the front photograph shows dark pickets
 // alternating with red insert panels. Both mapped approaches stay open.
 const fenceEnds=[-32.2,36.6],fenceV=u=>-72.65+(u-fenceEnds[0])*.009,count=20;
 for(let i=0;i<count;i++){
  const a=fenceEnds[0]+i*(fenceEnds[1]-fenceEnds[0])/count,b=fenceEnds[0]+(i+1)*(fenceEnds[1]-fenceEnds[0])/count;
  const p=(t,h)=>{const u=a+(b-a)*t;return [u,h,fenceV(u)];};
  for(const h of [.34,1.06])beam(streetFence,p(0,h),p(1,h),.052,.046,'#403f39');
  for(const t of [0,...(i===count-1?[1]:[])]){
   const [u,,v]=p(t,0);beam(streetFence,[u-.038,.61,v],[u+.038,.61,v],.076,1.03,'#3e403b');
  }
  for(let j=1;j<12;j++){const [u,,v]=p(j/12,0);beam(streetFence,[u-.012,.69,v],[u+.012,.69,v],.022,.69,'#43443e');}
  if(i%3!==1){
   const ua=a+(b-a)*.17,ub=b-(b-a)*.17;
   for(const h of [.41,.96])beam(streetFence,[ua,h,fenceV(ua)-.043],[ub,h,fenceV(ub)-.043],.05,.047,'#503d37');
   streetFence.quad([[ua,.41,fenceV(ua)-.04],[ua,.97,fenceV(ua)-.04],[ub,.97,fenceV(ub)-.04],[ub,.41,fenceV(ub)-.04]],i%3?'#a74238':'#ae3732');
  }
 }
 barriers.push({a:[fenceEnds[0],.16,fenceV(fenceEnds[0])],b:[fenceEnds[1],.16,fenceV(fenceEnds[1])],w:.095,h:1.02,solid:false});
 report.kerbFence={west:[fenceEnds[0],fenceV(fenceEnds[0])],east:[fenceEnds[1],fenceV(fenceEnds[1])]};
 report.approaches={
  southwestCrossing:[[-35.85,-85],[-35.87,-81.58],[-35.91,-69.4],[-41.09,-51.38],report.routes.southwestStair[0]],
  northeastCrossing:[[39.74,-85],[40,-80.92],[41.21,-66.24],[41.22,-49.4],report.routes.northeastStair[0]]
 };
 const logo=document.createElement('canvas');logo.width=2048;logo.height=320;const c=logo.getContext('2d');
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#b32d2f';c.strokeStyle='#6b2522';
 c.lineWidth=3;c.font='bold 170px "Microsoft YaHei",sans-serif';
 [...'平遥古城欢迎您'].forEach((ch,i)=>{const x=130+i*298;c.strokeText(ch,x,100);c.fillText(ch,x,100);});
 c.font='bold 79px Arial,sans-serif';c.strokeText('WELCOME TO PINGYAO COUNTY',1024,259);c.fillText('WELCOME TO PINGYAO COUNTY',1024,259);
 const lettering=new T.CanvasTexture(logo);lettering.colorSpace=T.SRGBColorSpace;lettering.anisotropy=8;
 const signBuffer=forecourtBuffer(),sv0=-45.45,sv1=-40.20;
 signBuffer.quad([[22.6,lawnY(sv0)+.12,sv0],[22.6,lawnY(sv1)+.48,sv1],[-25.9,lawnY(sv1)+.48,sv1],[-25.9,lawnY(sv0)+.12,sv0]],'#ffffff');
 signBuffer.finish(group,'中央绿坡红字',{map:lettering,side:T.DoubleSide,alphaTest:.28});
 const paving=document.createElement('canvas');paving.width=256;paving.height=160;const pc=paving.getContext('2d');
 pc.fillStyle='#d2d1ca';pc.fillRect(0,0,256,160);
 for(let j=0;j<4;j++)for(let i=-1;i<5;i++){
  pc.fillStyle=['#e7e7e2','#e3e2de','#eae9e4','#dedfdb','#e5e5e0'][(i+1+j*3)%5];
  pc.fillRect(i*64+32*(j%2)+.5,j*40+.5,63.1,39.2);
 }
 for(let i=0;i<3700;i++){const x=random()*256,y=random()*160;pc.fillStyle=i%3?'rgba(65,67,64,.05)':'rgba(255,255,248,.2)';pc.fillRect(x,y,.6+random()*1.4,.7);}
 const pavingMap=new T.CanvasTexture(paving);pavingMap.colorSpace=T.SRGBColorSpace;pavingMap.wrapS=pavingMap.wrapT=T.RepeatWrapping;pavingMap.anisotropy=6;
 const surface=walk.finish(group,'车站连续可步行踏面',{map:pavingMap});surface.userData.walkableStairs=true;
 stone.finish(group,'站前石阶、压顶与花岗石挡墙',{side:T.DoubleSide});
 silver.finish(group,'站前不锈钢栏杆',{side:T.DoubleSide,metalness:.55,roughness:.36});
 glass.finish(group,'西南坡道栏板玻璃',{side:T.DoubleSide,transparent:true,opacity:.20,depthWrite:false});
 notices.finish(group,'凸台栏杆色板',{side:T.DoubleSide});
 const board=document.createElement('canvas');board.width=192;board.height=80;const bc=board.getContext('2d');
 bc.fillStyle='#a53932';bc.fillRect(0,0,192,80);
 bc.fillStyle='#aa3b34';bc.fillRect(0,0,192,23);bc.strokeStyle='#dcad83';bc.lineWidth=2;bc.strokeRect(14,23,24,13);
 // Text in the source image is too soft to transcribe. Only the visibly
 // lighter blocks of print are represented on these small temporary boards.
 for(const [x,y,w] of [[14,41,18],[55,18,30],[90,18,31],[125,18,27],[62,29,42],[109,29,30],[76,51,32],[114,51,34]]){
  bc.fillStyle=y===51?'#ddcbb4':'#d1a97d';bc.fillRect(x,y,w,y===51?3:2);
 }
 const boardMap=new T.CanvasTexture(board);boardMap.colorSpace=T.SRGBColorSpace;boardMap.anisotropy=4;
 rampNotices.finish(group,'西南坡道栏板红色画面',{map:boardMap,side:T.DoubleSide});
 grass.finish(group,'连续绿坡与前沿矮绿篱',{map:turf,side:T.DoubleSide}).userData.seasonTurf=true;
 streetFence.finish(group,'站前步道临车道黑框红板隔栏',{side:T.DoubleSide});
 return report;
}
