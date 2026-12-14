import {southRecesses} from './shuguang-south.js';
import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';
import {clearanceRect} from './road-clearance.js';
import {yonganWorld} from './yongan-crossing.js';

const cornerA=.14985,cornerWest=35.08,cornerSouth=-43.28;
const cornerIds={'B0KRHAT63L':'snack','B0FFFY4V0A':'diner','B0FFL71EAL':'noodles'};
export const yonganCornerRole=id=>cornerIds[id];
export const yonganCornerStop={id:'yongan-corner-shops',name:'曙光西街 · 东北角三家门面',keywords:'赵一鸣零食 天天乐餐馆 老伍一锅一面 曙光街永安路',address:'曙光小区西南端，零食店转角与两家餐馆 · 门线按两幅卫星图和高德实拍估算',eye:[-1816.024,2.62,1805.385],target:[-1798.805,3.25,1786.806]};

// The shop photographed beside the south return opens into the original
// apartment's ground floor. Upper floors keep their original footprint.
export function addYonganHostRecess(p,r,h,box,paint){
 const side=p.w/2,front=p.d/2,lo=-side+1.02,hi=lo+6.34,recess=3.25,head=4.20;
 const wall=(a,b,c,d,bottom,top,color)=>box(color,(a+b)/2,(bottom+top)/2,(c+d)/2,b-a,top-bottom,d-c);
 const openings=southRecesses(p);
 if(p.id==='link-south-46')openings.unshift({lo,hi,depth:recess,aisle:hi-lo,walk:recess});
 const deep=Math.max(...openings.map(b=>b.depth));
 const sn=Math.sin(p.angle),cs=Math.cos(p.angle);
 const solid=(a,b,depth)=>{
  if(b-a<=0||depth<=0)return;
  wall(a,b,front-deep,front-deep+depth,0,h,paint);
  wall(a,b,front-deep,front-deep+depth,-.28,.12,'#88867a');
 };
 wall(-side,side,-front,front-deep,0,h,paint);
 wall(-side,side,-front,front-deep,-.28,.12,'#88867a');
 let last=-side;
 r.holes=[];r.holeHeights=[];
 for(const bay of openings){
  solid(last,bay.lo,deep);
  solid(bay.lo,bay.hi,deep-bay.depth);
  wall(bay.lo,bay.hi,front-bay.depth,front,head,h,paint);
  const u=(bay.lo+bay.hi)/2,v=front-bay.walk/2;
  const x=p.x+u*cs+v*sn,z=p.z-u*sn+v*cs;
  r.holes.push(clearanceRect(x,z,bay.aisle,bay.walk+.02,p.angle));
  r.holeHeights.push(head);
  last=bay.hi;
 }
 solid(last,side,deep);
}
export function yonganHostWindowHidden(p,face,floor,i,bays){
 if(p.id==='link-south-50')return face===0&&floor===0;
 if(p.id!=='link-south-46')return false;
 if(face===3)return true;
 const offset=(i+.5)*p.w/bays;
 return face===0&&floor===0&&offset<59.34;
}

function yonganSignArt(ctx,id){
 const w=896,h=192,fill=(color)=>{ctx.fillStyle=color;ctx.fillRect(0,0,w,h);};
 ctx.textAlign='center';ctx.textBaseline='middle';
 const letters=(str,x,y,max,size,ink,font='"Microsoft YaHei",sans-serif')=>{ctx.font=`bold ${size}px ${font}`;ctx.fillStyle=ink;ctx.fillText(str,x,y,max);};
 function mascot(x,y,r){
  const ellipse=(col,dx,dy,rx,ry)=>{ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x+dx*r,y+dy*r,rx*r,ry*r,0,0,Math.PI*2);ctx.fill();};
  ellipse('#993344',-.50,.20,.72,.25);ellipse('#91adb9',-.18,.12,.60,.42);ellipse('#48576e',.18,-.23,.51,.46);
  ellipse('#e8cbb7',.21,.08,.51,.34);ellipse('#24415b',.18,-.025,.49,.13);
  ellipse('#b6c8cb',.36,-.055,.17,.065);ellipse('#e7d2be',.65,.14,.27,.11);
 }
 if(id==='snackName'||id==='snackSouth'){
  fill('#ba2938');if(id==='snackSouth')mascot(128,97,82);
  letters('赵一鸣零食',id==='snackSouth'?525:446,99,id==='snackSouth'?680:820,154,'#f9f4e9');
 }else if(id==='logo'){fill('#ba2938');ctx.save();ctx.translate(448,98);ctx.scale(4.1,1);mascot(0,0,63);ctx.restore();}
 else if(id==='poster'){
  fill('#a3313d');ctx.fillStyle='#b9444d';ctx.fillRect(20,18,857,154);
  ctx.save();ctx.translate(202,96);ctx.scale(3.6,1);mascot(0,0,41);ctx.restore();
  ctx.save();ctx.translate(606,0);ctx.scale(2.75,1);
  letters('超值超省',0,76,165,37,'#f7e4c4');letters('超好吃',0,121,158,48,'#faeed8');ctx.restore();
 }else if(id==='bargain'){fill('#b13941');letters('省钱',446,66,480,101,'#eed580');letters('就逛赵一鸣',446,143,699,57,'#f7e8d4');}
 else if(id==='doorName'){fill('#9f3b40');letters('平遥！我们很便宜！',448,99,780,86,'#eedbc4');}
 else if(id==='diner'){
  fill('#605654');ctx.fillStyle='#897770';ctx.fillRect(15,16,866,162);
  letters('天天乐餐馆',448,96,795,140,'#eead5b');
 }else if(id==='noodles'){fill('#65353e');letters('一鍋一面',448,95,778,143,'#e9bc55','"KaiTi","STKaiti",serif');}
}

export function addYonganCornerShop(parent,p){
 const role=cornerIds[p.id],root=new T.Group(),[ox,oz]=yonganWorld(0,0);root.name='永安路转角 · '+p.shortName;
 root.position.set(ox,0,oz);root.rotation.y=cornerA;parent.add(root);
 const records=[],panels=[],batch=createUrbanBatch(root),stairBatch=createUrbanBatch(root);
 const point=(face,t,out)=>face==='W'?[cornerWest-out,t]:[t,cornerSouth+out];
 const at=(face,t,y,out)=>{const [u,v]=point(face,t,out);return [u,y,v];};
 const angle=face=>face==='W'?-Math.PI/2:0;
 const block=(face,color,t,y,out,w,h,d)=>batch.box(color,...at(face,t,y,out),w,h,d,angle(face));
 const step=(face,color,t,top,out,w,d)=>stairBatch.box(color,...at(face,t,top/2,out),w,top,d,angle(face));
 const art=(id,f,t,y,out,w,h)=>panels.push({id,f,t,y,out,w,h});
 function hit(f,n,t,out,w,d,height){
  const [u,v]=point(f,t,out),[x,z]=yonganWorld(u,v);
  records.push({id:p.id+'-'+n,name:p.shortName+' · '+n,x,z,w,d,angle:cornerA+angle(f),ring:clearanceRect(x,z,w,d,cornerA+angle(f)),height,estimated:true});
 }
 const white='#e0e0d7',frame='#aaada5',glass='#58696a';
 function jamb(f,t,w,h=2.95){
  block(f,white,t,h/2+.14,0,w,h,.20);hit(f,'墙垛'+t,t,0,w,.20,h+.14);
 }
 function shutter(f,t,width,closed){
  const low=closed?.25:2.42,high=2.97;
  block(f,'#797f7b',t,(low+high)/2,.015,width,high-low,.16);
  for(let y=low+.05;y<high;y+=.105)block(f,'#acafa6',t,y,.115,width-.03,.031,.023);
  for(const side of [-1,1])block(f,'#898d83',t+side*(width/2+.024),1.65,.060,.068,2.72,.12);
  if(closed)hit(f,'卷帘'+t,t,.04,width,.14,2.98);
 }
 function windowBay(f,t,w){
  block(f,glass,t,1.48,.005,w,2.48,.081);
  for(const dx of [-w/2,0,w/2])block(f,frame,t+dx,1.50,.09,.048,2.53,.065);
  for(const y of [.26,1.88,2.74])block(f,frame,t,y,.095,w,.052,.065);
  hit(f,'橱窗'+t,t,.012,w,.09,2.88);
 }
 function door(f,t,w,hinge){
  for(const side of [-1,1]){block(f,frame,t+side*w/2,1.53,.026,.064,2.63,.11);hit(f,'门框'+t+side,t+side*w/2,.026,.068,.11,2.88);}
  block(f,frame,t,2.86,.026,w+.06,.082,.13);
  block(f,'#697b79',t,2.68,-.003,w-.08,.28,.049);
  const leaf=t+hinge*(w/2-.07);
  block(f,'#60706e',leaf,1.42,-.47,.045,2.20,.87);
  for(const z of [-.89,-.05])block(f,frame,leaf,1.42,z,.066,2.2,.047);
  for(const y of [.33,2.51])block(f,frame,leaf,y,-.46,.064,.065,.89);
  hit(f,'敞开门扇'+t,leaf,-.47,.061,.89,2.52);
 }
 function condenser(f,t,y,out,w,h,dual=false){
  block(f,'#cbc9b9',t,y,out,w,h,.37);
  const diam=Math.min(w*.75,dual?h*.43:h*.76);
  for(const cy of dual?[y-h*.245,y+h*.245]:[y]){
   block(f,'#77817b',t,cy,out+.191,diam,diam,.025);
   for(let i=-4;i<=4;i++)block(f,'#b4b6aa',t,cy+i*diam/11,out+.216,diam*Math.sqrt(1-(i/5)**2),.021,.026);
  }
 }
 function signBox(f,t,y,out,w,h,id,color){
  block(f,color,t,y,out-.12,w,h,.24);art(id,f,t,y,out+.008,w-.04,h-.04);
 }
 function floor(f,t,w,depth,top){
  step(f,'#a5a496',t,top,-depth/2+.25,w,depth+.5);
 }
 function outerLights(f,t,y,out,w){
  const count=Math.max(2,Math.ceil(w/3.5));for(let i=0;i<count;i++){
   const x=t+((i+.5)/count-.5)*w;block(f,'#535756',x,y,out,.045,.17,.09);block(f,'#494c4b',x,y+.095,out,.24,.14,.11);
   block(f,'#bdc5b1',x,y+.094,out+.064,.18,.086,.022);
  }
 }
 let doorSpec;
 if(role==='snack'){
  const lo=-60.48,hi=cornerSouth,mid=(hi+lo)/2,w=hi-lo,depth=5.39;
  floor('W',mid,w,depth,.257);block('W','#a5a4a0',mid,4.12,-depth/2+.10,w+.08,.22,depth+.32);
  block('W',white,mid,3.07,-.06,w,.34,.34);block('W','#b12d39',mid,3.66,.13,w+.11,1.02,.46);
  const bounds=[lo,-57.08,-53.67,-50.17,-46.69,hi];
  for(const [i,b] of bounds.entries())jamb('W',b,i===0||i===5?.25:.34);
  for(let i=0;i<5;i++){
   const a=bounds[i],b=bounds[i+1],c=(a+b)/2,ww=b-a-.35;
   if(i===2||i===4){shutter('W',c,ww,true);continue;}
   if(i===3){door('W',c,2.20,1);for(const d of [-1,1])windowBay('W',c+d*(ww/2-.18),.34);
    art('doorName','W',c,2.86,.145,2.62,.29);doorSpec=['W',c,2.03];}
   else windowBay('W',c,ww);
  }
  for(const t of [-56.73,-47.49])art('snackName','W',t,3.66,.373,4.32,.80);
  art('logo','W',-52.14,3.66,.373,.91,.86);outerLights('W',mid,4.19,.18,w);
  art('bargain','W',-58.77,2.15,.124,2.26,.81);
  const a=cornerWest,b=41.53,side=(a+b)/2,sw=b-a;
  block('S',white,side,1.87,-.065,sw,3.24,.28);hit('S','侧墙',side,-.065,sw,.28,3.49);
  block('S','#b9b8aa',side,3.16,.12,sw,.14,.49);
  signBox('S',side,3.69,.358,sw+.08,1.06,'snackSouth','#ae2c38');
  art('poster','S',side+.16,1.64,.091,2.26,1.91);outerLights('S',side,4.23,.20,sw);
  condenser('S',a+.83,.81,.35,.76,1.13,true);hit('S','室外机',a+.83,.35,.78,.40,1.38);
  // The mascot and price boards are part of the fixed shopfront, while the
  // boxes, parked tricycle and customers vary between the three photographs.
  for(const u of [lo+.75,-51.35,-45.3]){block('W','#a8a092',u,1.34,-3.39,1.72,1.84,.36);hit('W','陈列架'+u,u,-3.25,1.72,.61,2.26);
   for(const y of [.60,1.00,1.42,1.85]){block('W','#d7c8a5',u,y,-3.08,1.71,.07,.42);
    for(let j=0;j<6;j++)block('W',['#a9a968','#a6784f','#c1a271','#b96d53'][j%4],u+(j-2.5)*.245,y+.15,-3.02,.14,.23,.14);}}
  block('W',white,mid,1.68,-depth+.08,w,2.85,.21);hit('W','后墙',mid,-depth+.08,w,.21,3.15);
  for(const n of [lo,hi])block('S','#caccc2',cornerWest+2.56,1.69,n-cornerSouth-.11,5.14,2.95,.21);
  hit('S','北端隔墙',cornerWest+2.56,lo-cornerSouth-.11,5.14,.21,3.2);
 }else if(role==='diner'){
  const a=41.58,b=48.02,w=b-a,c=(a+b)/2,dc=a+2.03;
  floor('S',c,w,4.35,.356);step('S','#b2aea4',c,.301,.51,w,.56);
  for(const [t,ww] of [[a+.15,.30],[a+3.65,.76],[b-.16,.32]])jamb('S',t,ww);
  door('S',dc,1.87,-1);doorSpec=['S',dc,1.73];windowBay('S',b-1.21,1.65);
  block('S','#dfdcd0',c,2.96,-.075,w,.61,.3);
  signBox('S',c,3.59,.285,w,1.03,'diner','#77635a');
  for(const t of [a+.52,a+3.74])condenser('S',t,2.35,.26,.68,.53);
  for(const t of [dc-1.12,dc+1.15])block('S','#a74f46',t,1.58,.161,.12,1.67,.033);
  for(const t of [a+.08,b-.08]){block('S','#bbb8a6',t,1.64,-2.1,.16,2.78,4.25);hit('S','侧墙'+t,t,-2.1,.16,4.25,3.06);}
  block('S','#a29b8a',c,1.7,-4.27,w,2.83,.21);hit('S','内墙',c,-4.27,w,.21,3.12);
  block('S','#9a998d',c,4.04,-2.0,w,.20,4.40);
  block('S','#88715a',b-1.32,.93,-2.65,1.42,1.10,.61);hit('S','边柜',b-1.32,-2.65,1.42,.61,1.53);
 }else{
  const a=-67.82,b=-63.63,c=(a+b)/2,w=b-a;
  // Separate wood-and-purple door in the next bay is visible to the right in
  // both noodle photographs. It is left anonymous.
  const nb=(-63.57-60.53)/2,nw=3.04;
  floor('W',(a-60.49)/2,-60.49-a,4.86,.249);
  block('W','#a7a89e',(a-60.49)/2,3.47,-2.32,-60.49-a,.18,5.01);
  block('W','#b8814d',(a-60.49)/2,3.56,-.02,-60.49-a,.14,.31);
  for(const n of [a+.08,b-.075,-60.58])jamb('W',n,.18,3.10);
  jamb('W',b-.34,.43,2.93);
  shutter('W',c,3.23,false);door('W',c,1.58,-1);doorSpec=['W',c,1.44];
  for(const d of [-1,1])windowBay('W',c+d*1.19,.63);
  signBox('W',c,3.60,.223,w-.18,1.04,'noodles','#61343c');
  block('W','#a64232',c+1.33,1.50,.111,.21,.88,.028);
  shutter('W',nb,nw-.28,false);
  for(const d of [-1,1]){block('W','#5f4162',nb+d*.39,1.41,.012,.72,2.35,.069);hit('W','邻铺门'+d,nb+d*.39,.012,.74,.069,2.69);}
  for(const n of [a,-60.52]){block('S','#b8b8a8',cornerWest+2.45,1.68,n-cornerSouth,4.89,2.86,.14);hit('S','端墙'+n,cornerWest+2.45,n-cornerSouth,4.89,.14,3.11);}
  block('W','#b1aca0',(a-60.49)/2,1.65,-4.78,-60.49-a,2.81,.19);hit('W','后墙',(a-60.49)/2,-4.78,-60.49-a,.19,3.05);
 }
 batch.finish();const stairs=stairBatch.finish();for(const mesh of stairs.children)mesh.userData.walkableStairs=true;
 const ids=[...new Set(panels.map(q=>q.id))],canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256*ids.length;
 const ctx=canvas.getContext('2d');ids.forEach((id,i)=>{ctx.save();ctx.translate(64,i*256+32);yonganSignArt(ctx,id);ctx.restore();});
 const atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
 const pos=[],uv=[];
 panels.forEach(q=>{
  const [u,y,v]=at(q.f,q.t,q.y,q.out),axis=angle(q.f),i=ids.indexOf(q.id),l=65/1024,r=959/1024,b=1-(i*256+223)/canvas.height,t=1-(i*256+33)/canvas.height;
  for(const [x,dy,tx,ty] of [[-1,-1,l,b],[1,-1,r,b],[1,1,r,t],[-1,-1,l,b],[1,1,r,t],[-1,1,l,t]]){pos.push(u+x*q.w/2*Math.cos(axis),y+dy*q.h/2,v-x*q.w/2*Math.sin(axis));uv.push(tx,ty);}
 });
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({map:atlas,emissive:'#fff1d9',emissiveMap:atlas,emissiveIntensity:0,roughness:.82});
 const signs=new T.Mesh(geom,mat);signs.name='永安转角店面图案 · '+p.shortName;signs.userData.panels=panels;root.add(signs);
 root.userData.heightRecords=records;const [face,t,width]=doorSpec,[u,v]=point(face,t,0),[x,z]=yonganWorld(u,v);
 return {root,material:mat,detail:{id:p.id,role:p.role,apron:p.apron,goods:role==='snack'?18:0,doorCenter:[x,.26,z],doorWidth:width,facadePhotoReviewed:true,signStyle:'photographed-corner-row',front:role}};
}
