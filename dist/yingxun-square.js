import * as T from 'three';
import {sample,segments,pointInRing,subtractConvexFootprint} from './geography.js';
import {moatSegments,moatGroundOffset,moatBridgeLandingLift} from './moat-data.js';
import {yingxunMoatPoint} from './yingxun-moat-bridge.js';
import {yingxunCourt,yingxunEastCourt,yingxunEastCourtLevel,yingxunInner,yingxunOuter,yingxunLocal,yingxunWorld} from './yingxun-layout.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {createUrbanBatch} from './urban-batch.js';
import {westGroundHeight} from './west-terrain.js';

// © OpenStreetMap contributors. Way 240628385 is an area, not a perimeter
// footpath. Keep its wall-side corners and fit its waterside edge to the
// independently registered north bank of the moat.
const squareSurvey=[[-116.86,657.65],[-81.60,641.49],[-75.65,658.03],[-63.05,653.15],
 [-35.34,642.22],[-34.82,626.88],[18.29,631.15],[32.49,634.33],[60.66,643.84],
 [55.03,651.24],[54.08,663.50],[41.72,668.25],[11.27,660.64],[-.62,660.64],
 [-44.38,674.43],[-62.93,677.77],[-107.35,680.48]];
const nearbyCanal=moatSegments.filter(l=>l.reach==='south'&&Math.min(l.start[0],l.end[0])<67&&Math.max(l.start[0],l.end[0])> -120);
function cropAtBank(p){
 const [x,z]=p;
 for(const l of nearbyCanal){
  if(x<Math.min(l.start[0],l.end[0])||x>Math.max(l.start[0],l.end[0]))continue;
  const dx=l.end[0]-l.start[0];if(Math.abs(dx)<.01)continue;
  const centre=l.start[1]+(x-l.start[0])*(l.end[1]-l.start[1])/dx;
  return [x,Math.min(z,centre-(l.width/2+1.44)*l.length/Math.abs(dx))];
 }
 return p;
}
export const yingxunSquareBoundary=squareSurvey.slice(0,9);
for(const edge of segments(squareSurvey.slice(8))){
 const n=Math.ceil(edge.length/1.65);
 for(let i=1;i<=n;i++)yingxunSquareBoundary.push(cropAtBank(sample(edge,i/n)));
}
export function inYingxunSquare(x,z){
 return x>=-117&&x<=61&&z>=626&&z<=681&&pointInRing(x,z,yingxunSquareBoundary);
}
const hedgeRuns=[[-14.10,-5.55],[6.85,22.55]];
const wallAtGate=[[-75.65,658.03],[-35.34,642.22]].map(q=>yingxunLocal(yingxunOuter,...q));
function wallStation(u){
 const [x,v]=wallAtGate[u<0?0:1];return u*(v-yingxunOuter.depth)/x;
}
// Locations relative to the outer arch, in metres. The two objects on the
// east side appear together in the June 2025 ground photograph.
export const yingxunVisitorSigns=[
 {id:'heritage',u:7.65,v:4.10,turn:0,width:2.25,depth:.70,height:2.08},
 {id:'guide',u:11.86,v:9.83,turn:-Math.atan2(3.5,1.5),width:4.10,depth:.48,height:3.54}
].map(s=>{
 const [x,z]=yingxunWorld(yingxunOuter,s.u,yingxunOuter.depth+s.v);
 return {...s,x,z,angle:yingxunOuter.angle+s.turn};
});
export function yingxunPlantBedBlocks(x,y,z){
 if(x>-57&&x< -47&&z>653&&z<666&&y>=0){
  for(const s of yingxunVisitorSigns){
   const dx=x-s.x,dz=z-s.z,c=Math.cos(s.angle),sn=Math.sin(s.angle);
   if(Math.abs(dx*c-dz*sn)<s.width/2+.08&&Math.abs(dx*sn+dz*c)<s.depth/2+.08&&y<s.height+.18)return true;
  }
 }
 if(x< -83||x> -32||z<640||z>664||y>1.0)return false;
 const [u,v]=yingxunLocal(yingxunOuter,x,z);
 return hedgeRuns.some(([a,b])=>u>a-.13&&u<b+.13&&Math.abs(v-yingxunOuter.depth-wallStation(u)-1.88)<.81);
}

function addVisitorSigns(root,batch,floor){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
 const g=canvas.getContext('2d'),pos=[],uv=[],indices=[];
 const dark='#322c28',frame='#362d2d',metal='#a49b79',stone='#8e908d';
 function ink(col){g.fillStyle=col;g.strokeStyle=col;}
 function rect(x,y,w,h,col){ink(col);g.fillRect(x,y,w,h);}
 function label(text,x,y,size,col){ink(col);g.font='bold '+size+'px "Microsoft YaHei",sans-serif';g.fillText(text,x,y);}
 function stroke(points,col,width){
  ink(col);g.lineWidth=width;g.beginPath();g.moveTo(...points[0]);
  for(const p of points.slice(1))g.lineTo(...p);g.stroke();
 }
 const plaque=[4,4,312,232],map=[322,4,376,504],welcome=[704,4,77,504],notes=[788,4,232,504];
 rect(...plaque,'#242629');label('世界文化遗产  平遥古城',23,42,22,'#d6bd75');
 for(const [i,x] of [75,184].entries()){
  rect(x,74,55,76,'#929188');rect(x+2,76,51,72,'#29282a');
  if(i===0){g.beginPath();g.arc(x+28,107,15,0,2*Math.PI);ink('#ceb775');g.lineWidth=3;g.stroke();
   stroke([[x+28,96],[x+36,107],[x+28,119],[x+20,107],[x+28,96]],'#ceb775',2);}
  else{for(let n=0;n<3;n++)rect(x+9,94+n*12,36-n*4,2,'#91876b');}
 }
 rect(...map,metal);label('平遥古城景区旅游全景图',329,46,31,'#342e25');rect(322,63,376,6,dark);
 rect(330,76,274,421,'#b1aa8e');rect(610,76,77,421,'#b0a58b');
 // Only the visible map outline, its pale street grid and large blocks.
 const outline=[[359,190],[529,133],[579,385],[394,449],[359,190]];
 stroke(outline,'#6f795d',7);
 for(let i=1;i<7;i++){
  const t=i/7;
  stroke([[359+170*t,190-57*t],[394+185*t,449-64*t]],'#c8bea1',2);
  stroke([[359+35*t,190+259*t],[529+50*t,133+252*t]],'#c8bea1',2);
 }
 stroke([[363,172],[524,118],[535,128]],'#68795f',4);
 for(let n=0;n<9;n++)rect(621,100+34*n,48-(n%3)*7,3,'#91876e');
 rect(...welcome,'#a19b7c');stroke([[743,34],[757,55],[743,76],[729,55],[743,34]],'#39342a',3);
 for(const [i,c] of [...'平遥古城欢迎您'].entries())label(c,720,139+i*52,40,'#39342a');
 rect(...notes,'#a49d82');
 for(const top of [40,209]){
  rect(836,top,115,6,'#655c47');
  for(let i=0;i<9;i++)rect(801,top+18+i*11,181-((i*7)%4)*15,2,'#726951');
 }
 for(let i=0;i<5;i++)for(let j=0;j<3;j++)rect(803+j*65,385+i*15,53,2,'#786e54');
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
 for(const sign of yingxunVisitorSigns){
  const c=Math.cos(sign.angle),s=Math.sin(sign.angle);
  const at=(x,y,z)=>[sign.x+x*c+z*s,floor+y,sign.z-x*s+z*c];
  const box=(x,y,z,w,h,d,col)=>batch.box(col,...at(x,y,z),w,h,d,sign.angle);
  function front(x,y,z,w,h,patch){
   const [tx,ty,tw,th]=patch,start=pos.length/3;
   for(const [a,b] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){pos.push(...at(x+w*a,y+h*b,z));uv.push((tx+.5+(tw-1)*(a+.5))/1024,1-(ty+.5+(th-1)*(.5-b))/512);}
   indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  if(sign.id==='heritage'){
   box(0,.15,0,2.25,.30,.70,stone);box(0,.46,0,1.98,.32,.53,'#858b89');
   box(0,.665,0,2.24,.10,.68,'#a7aaa5');box(0,1.395,0,1.89,1.36,.26,'#27292b');
   for(const x of [-.91,.91])box(x,.475,.263,.095,.24,.035,'#9ba19d');
   front(0,1.395,.132,1.84,1.30,plaque);
  }else{
   for(const [x,top,w] of [[-1.85,3.16,.28],[.60,3.54,.33],[1.85,3.51,.32]]){
    box(x,.11,0,w+.12,.22,.48,'#858784');
    box(x,(top+.18)/2,0,w,top-.18,.32,frame);
    box(x,top-.15,0,w+.04,.29,.36,'#312b2c');
   }
   box(-.63,1.68,0,2.22,2.21,.15,frame);front(-.63,1.68,.077,2.13,2.10,map);
   front(.60,1.82,.167,.278,3.18,welcome);
   box(1.245,1.52,0,.92,1.88,.14,frame);front(1.245,1.52,.072,.84,1.79,notes);
   box(1.245,2.95,0,.98,.10,.19,frame);
   for(let k=0;k<4;k++)batch.part('box',frame,...at(.89+k*.22,2.72,0),.056,.51,.10,sign.angle,0,.28);
  }
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
 const faces=new T.Mesh(geometry,new T.MeshStandardMaterial({map:texture,roughness:.86}));
 // Both objects already have separate stone, frame and board colliders.
 // The shared printing atlas must leave the walking gap between them open.
 faces.userData.hasDetailedCollider=true;
 faces.name='迎薰门 · 遗产碑和导览板正面';root.add(faces);
}

function squarePavingMap(){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
 g.fillStyle='#a59b8e';g.fillRect(0,0,512,512);
 let state=184317;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 for(let row=0;row<9;row++){
  const width=row%3===0?128:102.4,offset=row%2?width*.5:0;
  for(let col=-1;col<6;col++){
   const tint=Math.round(192+random()*18);
   g.fillStyle='rgb('+(tint+8)+','+(tint+1)+','+(tint-9)+')';
   const x=col*width+offset,y=row*512/9;g.fillRect(x+.8,y+.8,width-1.65,512/9-1.7);
   g.fillStyle='rgba(247,239,224,.23)';g.fillRect(x+1,y+1,width-2,.85);
  }
 }
 for(let i=0;i<11000;i++){
  g.fillStyle=i%3?'rgba(86,79,66,.055)':'rgba(251,247,235,.12)';
  g.fillRect(random()*512,random()*512,1+random()*2.65,1+random()*1.5);
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map;
}
const squareBridgeOpening=[[-3.2,-7],[3.2,-7],[3.2,7],[-3.2,7]].map(p=>yingxunMoatPoint(...p));
function squareGroundPieces(face){
 if(face.every(p=>p[0]<-51)||face.every(p=>p[0]>-40)||face.every(p=>p[1]<664))return [face];
 return subtractConvexFootprint(face,squareBridgeOpening);
}

function borePavement(p,north,south){
 // Each mouth is a pair of angled surveyed faces meeting on the centreline.
 // Cut the floor on those same edges so neither side drops to the old terrain.
 function lip(points,allowance){
  const line=points.map(q=>yingxunLocal(p,...q)).sort((a,b)=>a[0]-b[0]);
  return [-p.opening-.035,line[1][0],p.opening+.035].map(u=>{
   const [a,b]=u<=line[1][0]?line:line.slice(1);
   const v=a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);
   return yingxunWorld(p,u,v+allowance);
  });
 }
 return [...lip(north,p===yingxunInner?-.30:-.012),...lip(south,.012).reverse()];
}

export function addYingxunGateSquare(scene){
 const root=new T.Group();root.name='迎薰门 · 瓮城地坪和南关门前广场';scene.add(root);
 const floor=moatBridgeLandingLift-.008;
 const paving=createSurveySurfaces(root,{ground:(x,z)=>westGroundHeight(x,z)+Math.min(0,moatGroundOffset(x,z)),
  maxEdge:4,clipFace:squareGroundPieces,tileScale:()=>4.8,textureFactory:squarePavingMap});
 paving.polygon(yingxunSquareBoundary,'#eaded2',floor,'paving');
 paving.polygon(yingxunCourt,'#c7c4b8',floor,'paving');
 const townFace=[[-81.83,625.46],[-71.49,622.69],[-59.83,620.33]];
 paving.polygon(borePavement(yingxunInner,townFace,[yingxunCourt[0],yingxunCourt[5],yingxunCourt[4]]),'#c7c4b8',floor,'paving');
 paving.polygon(borePavement(yingxunOuter,yingxunCourt.slice(1,4),squareSurvey.slice(2,5)),'#c7c4b8',floor,'paving');
 paving.polygon(yingxunEastCourt,'#b9b8ae',yingxunEastCourtLevel,'paving');
 const batch=createUrbanBatch(root,{ground:westGroundHeight});
 addVisitorSigns(root,batch,floor);
 const at=(u,v)=>yingxunWorld(yingxunOuter,u,v+yingxunOuter.depth+wallStation(u));
 for(const [a,b] of hedgeRuns){
  const ends=[at(a,1.88),at(b,1.88)],dx=ends[1][0]-ends[0][0],dz=ends[1][1]-ends[0][1],yaw=-Math.atan2(dz,dx);
  const cx=(ends[0][0]+ends[1][0])/2,cz=(ends[0][1]+ends[1][1])/2,w=Math.hypot(dx,dz);
  batch.box('#aaa99b',cx,.30,cz,w+.12,.28,1.45,yaw);
  batch.box('#c5bcaa',cx,.455,cz,w+.16,.06,1.48,yaw);
  batch.box('#677347',cx,.63,cz,w-.12,.48,1.28,yaw);
  for(let i=0;i<Math.floor(w*3.8);i++){
   const u=a+.17+(i+.5)/(w*3.8)*(b-a-.34);
   const [x,z]=at(u,1.53+(i%3)*.31);
   batch.part('foliage',['#657b47','#819251','#758950','#829552'][i%4],x,.82+Math.sin(i*3.3)*.04,z,
    .77,.26+.09*(i%3),.55,yaw+i*.62);
  }
 }
 // In the town-side photos a low stone coping retains each side of the
 // short lane. It stops before the mapped intersection with Nanmadao Street.
 for(const side of [-1,1]){
  const x=side*2.81,start=side<0?-11.85:-13.01,end=-6.65;
  const count=Math.ceil((end-start)/.75),span=(end-start)/count;
  for(let i=0;i<count;i++){
   const [wx,wz]=yingxunWorld(yingxunInner,x,start+(i+.5)*span);
   batch.box('#898679',wx,.46,wz,.40,.64,span,yingxunInner.angle);
   batch.box('#aaa699',wx,.80,wz,.48,.10,span-.012,yingxunInner.angle);
  }
 }
 const {meshes}=paving.finish(),c=Math.cos(yingxunInner.angle),s=Math.sin(yingxunInner.angle);
 for(const mesh of meshes){
  mesh.name='迎薰门 · 实际步行广场石板';
  const g=mesh.geometry,pos=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i);
   uv.setXY(i,(x*c-z*s)/4.8,(x*s+z*c)/4.8);
  }
 }
 batch.finish();return root;
}
