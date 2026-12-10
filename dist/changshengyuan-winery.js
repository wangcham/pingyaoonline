import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';
import {clearanceRect} from './road-clearance.js';

// East-facing storefront on the west side of 南大街. Keep the tower's own
// masonry, stair and road transforms independent. Local +x points to the tower.
export const changshengFront={x:-226.582,z:36.840,angle:.205+Math.PI/2,width:12.62,depth:10.12};
export const changshengStop={id:'changshengyuan-41',name:'长升源黄酒庄',keywords:'长升源 長昇源 酒庄 黄酒 市楼 南大街41号',address:'南大街41号，市楼西南侧 · 参考2025年6月6日现场照片',eye:[-217.40,2.12,36.85],target:[-226.58,2.95,36.84]};
const csFrontC=Math.cos(changshengFront.angle),csFrontS=Math.sin(changshengFront.angle);
export function changshengWorld(u,v){return [changshengFront.x+u*csFrontC+v*csFrontS,changshengFront.z-u*csFrontS+v*csFrontC];}
export function changshengReplaces(p){return p.street==='古城巷道'&&Math.hypot(p.x+232.322,p.z-38.824)<.08;}
export const changshengRing=clearanceRect(...changshengWorld(0,-changshengFront.depth/2),changshengFront.width,changshengFront.depth,changshengFront.angle);

// All artwork is drawn locally. The photos serve as visual references; no
// pixels from the photographs are applied to the building.
function changshengPaint(c,id){
 const w=832,h=192;
 const fill=col=>{c.fillStyle=col;c.fillRect(0,0,w,h);};
 const stroke=(points,shade,width)=>{c.strokeStyle=shade;c.lineWidth=width;c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.stroke();};
 c.textAlign='center';c.textBaseline='middle';
 if(id==='name'){
  fill('#251f20');c.strokeStyle='#554240';c.lineWidth=6;c.strokeRect(8,8,816,176);
  c.fillStyle='#d7b97c';c.font='bold 150px "KaiTi","FangSong",serif';
  for(const [i,ch] of Array.from('源昇長').entries())c.fillText(ch,158+259*i,99,189);
 }else if(id==='paint'){
  fill('#6b3234');c.fillStyle='#274c55';c.fillRect(0,0,w,22);c.fillStyle='#2e6667';c.fillRect(0,137,w,55);
  for(const y of [26,125,143,181])stroke([[0,y],[w,y]],'#bba768',3);
  for(let i=0;i<4;i++){
   const x=104+208*i,cy=86;
   c.fillStyle=i%2?'#597472':'#486c76';c.strokeStyle='#c5b783';c.lineWidth=4;c.beginPath();
   c.moveTo(x-90,cy);c.bezierCurveTo(x-68,cy-10,x-64,cy-37,x-28,cy-27);c.quadraticCurveTo(x,cy-52,x+28,cy-27);
   c.bezierCurveTo(x+64,cy-37,x+68,cy-10,x+90,cy);c.bezierCurveTo(x+68,cy+10,x+64,cy+37,x+28,cy+27);
   c.quadraticCurveTo(x,cy+52,x-28,cy+27);c.bezierCurveTo(x-64,cy+37,x-68,cy+10,x-90,cy);c.fill();c.stroke();
   c.fillStyle='#d2c59f';c.beginPath();c.ellipse(x,cy,53,18,0,0,Math.PI*2);c.fill();
   stroke([[x-34,cy+7],[x-19,cy-4],[x-10,cy+3],[x+4,cy-8],[x+13,cy-1],[x+27,cy-9]],'#838a73',2);
  }
 }else if(id==='scroll'||id==='flower'){
  fill(id==='scroll'?'#482f29':'#312526');c.strokeStyle='#b29a73';c.lineWidth=3;c.strokeRect(4,6,824,180);
  for(let i=0;i<6;i++){
   const x=i*139+4;c.strokeStyle='#c3a67a';c.lineWidth=4;c.beginPath();c.moveTo(x,120);
   c.bezierCurveTo(x+21,128,x+27,93,x+51,91);c.bezierCurveTo(x+76,88,x+79,59,x+65,58);
   c.bezierCurveTo(x+50,54,x+44,76,x+61,77);c.moveTo(x+49,97);c.bezierCurveTo(x+73,108,x+92,136,x+134,99);c.stroke();
   if(id==='flower')for(let k=0;k<5;k++){c.fillStyle=k%2?'#a99572':'#b4a788';c.beginPath();const a=k*2*Math.PI/5;c.ellipse(x+83+12*Math.cos(a),87+10*Math.sin(a),11,5,a,0,Math.PI*2);c.fill();}
  }
 }else if(id==='tablet'){
  fill('#65655e');c.fillStyle='#d1cfc0';c.font='bold 35px "SimSun",serif';c.fillText('县级重点文物保护单位',416,38,718);c.font='57px "KaiTi","FangSong",serif';c.fillText('长升源炉食铺旧址',416,104,728);
  c.strokeStyle='#bdbcae';c.lineWidth=2;c.strokeRect(11,9,810,174);
  for(let i=0;i<18;i++)stroke([[i*47+9,12+(i%4)*9],[i*47+10,40+(i*21)%99],[i*47+9,115+(i*7)%62]],'#96968b',1);
 }else if(id==='lucky'){
  fill('#b34e44');c.fillStyle='#5d3025';c.font='bold 120px "KaiTi",serif';c.fillText('寶進財招',416,102,756);
 }else if(id==='jar'){
  c.fillStyle='#a94b3d';c.beginPath();c.moveTo(416,0);c.lineTo(830,96);c.lineTo(416,191);c.lineTo(1,96);c.closePath();c.fill();
  c.fillStyle='#352926';c.font='bold 76px "KaiTi",serif';c.fillText('黄',416,59,235);c.fillText('酒',416,126,235);
 }else if(id==='lantern'){
  c.fillStyle='#402a26';c.font='bold 55px "KaiTi",serif';Array.from('長昇源').forEach((ch,i)=>c.fillText(ch,416,35+i*55,496));
 }else{
  fill('#353331');c.fillStyle='#c9b87d';c.font='bold 155px "KaiTi","FangSong",serif';
  const text=id==='coupletS'?'恃質量商通四':'倚市樓陳釀黃酒';
  Array.from(text).forEach((ch,i)=>{c.save();c.translate(66+i*116,96);c.rotate(-Math.PI/2);c.fillText(ch,0,0,144);c.restore();});
 }
}

export function addChangshengWinery(parent){
 const root=new T.Group();root.name='南大街41号 · 长升源黄酒庄';root.position.set(changshengFront.x,0,changshengFront.z);root.rotation.y=changshengFront.angle;parent.add(root);
 const records=[];root.userData.heightRecords=records;
 const lathe=points=>new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),20);
 const shade=lathe([[.16,-.50],[.32,-.46],[.43,-.36],[.48,-.25],[.5,-.10],[.503,.13],[.475,.29],[.435,.39],[.33,.47],[.18,.50]]);
 const base=lathe([[.42,0],[.49,.08],[.46,.18],[.41,.29],[.47,.44],[.50,.60],[.47,.77],[.37,.96],[.37,1]]);
 const jar=lathe([[.25,0],[.34,.07],[.43,.19],[.49,.42],[.49,.64],[.42,.85],[.3,.93],[.28,1]]);
 const column=new T.CylinderGeometry(.5,.5,1,16),batch=createUrbanBatch(root,{shapes:{csShade:shade,csBase:base,csJar:jar,csColumn:column}}),box=batch.box,part=batch.part;
 const steps=createUrbanBatch(root);
 const csWidth=changshengFront.width,d=changshengFront.depth,half=csWidth/2,deck=.56,eave=5.23,ridge=6.16,front=.67;
 function hit(id,u,v,w,dep,h){const [x,z]=changshengWorld(u,v);records.push({id:'changsheng-'+id,name:'长升源 · '+id,x,z,w,d:dep,height:h,angle:changshengFront.angle,ring:clearanceRect(x,z,w,dep,changshengFront.angle),estimated:true});}
 const panels=[],wood='#302a29',trim='#5b4b42';
 const panel=(id,u,y,v,w,h,rotate=false)=>panels.push({id,u,y,v,w,h,rotate});
 // Shallow stair is continuous along the shop; stone blocks have independent
 // risers and staggered joints, including the five patterned threshold stones.
 // The public paving edge is slightly oblique to the shop. This low apron
 // continues beneath its edge so neither the camera nor the avatar drops to soil.
 steps.box('#9a998a',0,.084,2.31,csWidth,.168,2.00);
 for(let i=0;i<9;i++)steps.box(i%2?'#a2a091':'#a5a293',-half+csWidth*(i+.5)/9,.161,2.31,csWidth/9-.009,.024,2.00);
 for(const [i,[v,dep,top,div]] of [[1.42,.36,.292,7],[1.095,.33,.407,8],[.63,.60,.52,6],[.015,.64,deck,7]].entries()){
  const step=csWidth/div;
  steps.box('#928f82',0,(top-.012)/2,v,csWidth,top-.012,dep);
  for(let j=0;j<div;j++)steps.box(['#aca99b','#b6b1a0','#a49f90'][(i+j)%3],-half+step*(j+.5),top/2,v,step-.011,top,dep);
 }
 steps.box('#8f8879',0,.277,-d/2,csWidth,.554,d);
 const posts=[-half+.125,-3.78,-1.36,1.36,3.78,half-.125],bayCenters=[];
 for(let i=0;i<posts.length-1;i++)bayCenters.push((posts[i]+posts[i+1])/2);
 for(const [i,u] of bayCenters.entries()){
  const bw=posts[i+1]-posts[i]-.22;steps.box('#959286',u,.554,.24,bw,.064,.78);
  for(let j=0;j<Math.floor(bw/.14);j++)steps.box('#85867b',u-bw/2+.10+j*.14,.589,.24,.014,.009,.70);
 }
 const liningVertices=[];
 for(const side of [-1,1]){
  box('#75766c',side*(half-.115),(eave+deck)/2,-d/2,.23,eave-deck,d);
  const x=side*(half-.232),end=-d*.62,start=-d*.02,lo=.735,hi=3.385;
  liningVertices.push(x,lo,start,x,lo,end,x,hi,end,x,lo,start,x,hi,end,x,hi,start);
  hit('山墙'+side,side*(half-.115),-d/2,.23,d,eave);
 }
 // The off-white lining is paint on the existing gables. The solid wall
 // records carry its collision; an axis-aligned box would project into the bays.
 const lining=new T.BufferGeometry();lining.setAttribute('position',new T.Float32BufferAttribute(liningVertices,3));lining.computeVertexNormals();
 const insideWalls=new T.Mesh(lining,new T.MeshStandardMaterial({color:'#a7a394',roughness:.96,side:T.DoubleSide}));
 insideWalls.name='黄酒庄内侧墙面';insideWalls.userData.hasDetailedCollider=true;root.add(insideWalls);
 box('#625f55',0,2.72,-d+.145,csWidth,4.35,.29);hit('后墙',0,-d+.145,csWidth,.29,5.03);
 // The lower surface and apron north of the shop connect to the tower stonework.
 const dark='#292624',stone='#b8b4a1';
 for(const [i,u] of posts.entries()){
  part('csBase',stone,u,deck,.01,.47,.32,.47);
  part('csColumn',dark,u,deck+.30+(4.73-deck-.30)/2,.004,.265,4.73-deck-.30,.265);
  box(trim,u,3.52,.015,.31,.10,.29);hit('门柱'+i,u,.004,.295,.295,4.73);
  part('csColumn','#5c5c6a',u,4.74,.09,.36,.36,.36);
 }
 box(wood,0,3.09,.018,csWidth+.02,.16,.29);
 for(const [i,u] of bayCenters.entries()){
  const span=posts[i+1]-posts[i]-.30;
  box('#403232',u,3.43,-.007,span,.59,.22);box(trim,u,3.12,.13,span,.064,.08);box('#3e3430',u,3.73,.10,span,.078,.16);
  panel('scroll',u,3.59,.122,span-.06,.20);
  for(let j=0;j<3;j++){
   const sw=span/3-.10,x=u+(j-1)*span/3;
   box('#473b36',x,3.32,.122,sw+.06,.24,.041);
   panel(i===2&&j===1?'lucky':'flower',x,3.32,.149,sw,.178);
  }
  if(i===2){
   box('#242226',u,4.12,.025,span+.06,.84,.22);box('#574b42',u,4.52,.08,span+.11,.069,.18);
   panel('name',u,4.11,.147,span-.055,.75);
  }else{
   box(wood,u,4.10,-.007,span,.68,.16);
   for(let j=0;j<3;j++){
    const sw=span/3-.09,x=u+(j-1)*span/3;
    box('#797e75',x,4.09,.095,sw,.37,.022);
    for(const dy of [-.20,.20])box('#584437',x,4.09+dy,.125,sw+.055,.043,.047);
    for(const dx of [-sw/2,sw/2])box('#4a3831',x+dx,4.09,.126,.055,.42,.049);
    for(const dx of [-sw*.24,sw*.24])box('#3c322f',x+dx,4.09,.135,.046,.32,.041);
    for(const dy of [-.095,.095])box('#4a3c32',x,4.09+dy,.148,sw*.53,.038,.049);
    box('#584638',x,4.09,.157,sw*.15,.13,.04);
   }
  }
  box('#643c36',u,4.59,.013,span,.268,.30);panel('paint',u,4.59,.172,span-.045,.248);
 }
 // Dark-blue, turquoise and ochre brackets sit in front of the painted ties.
 box('#5f3936',0,4.82,.025,csWidth+.12,.20,.37);box('#374950',0,4.97,.10,csWidth+.22,.15,.43);
 for(const u of [...posts,...bayCenters]){
  for(const side of [-1,1]){
   box('#405267',u+side*.09,4.68,.20,.23,.22,.35);
   box('#516479',u+side*.18,4.83,.23,.31,.11,.44);
   box('#574b63',u+side*.27,4.91,.29,.37,.089,.42);
   box('#9a8254',u+side*.24,4.855,.45,.17,.043,.062);
  }
  part('csColumn','#536281',u,4.82,.433,.14,.125,.14);
 }
 const tiles=[],tileColors=[],shadeColor=new T.Color();
 const tri=(a,b,c,tint)=>{shadeColor.set(tint);tiles.push(...a,...b,...c);for(let j=0;j<3;j++)tileColors.push(shadeColor.r,shadeColor.g,shadeColor.b);};
 const roofX=half+.30,back=-d-.25,peak=-d*.42;
 function slope(z0,z1,y0,y1,orientation){
  const sections=4,xMin=-roofX,w=2*roofX,hAt=t=>y0+(y1-y0)*t-.14*Math.sin(Math.PI*t);
  for(let k=0;k<sections;k++){
   const t0=k/sections,t1=(k+1)/sections,z=z0+(z1-z0)*t0,next=z0+(z1-z0)*t1,y=hAt(t0),ny=hAt(t1);
   const a=[xMin,y,z],b=[xMin+w,y,z],c=[xMin+w,ny,next],d=[xMin,ny,next];
   tri(a,orientation?b:d,orientation?c:b,'#898a80');tri(orientation?a:b,orientation?c:d,orientation?d:c,'#898a80');
  }
  const rows=Math.round(w/.142),pitch=w/rows;
  for(let i=0;i<=rows;i++){
   const u=xMin+i*pitch,tint=['#a4a496','#96998c','#a4a396','#95968b'][i%4];
   for(let j=0;j<sections;j++)for(let k=0;k<4;k++){
    const p=(t,a)=>[u+Math.cos(a)*.052,hAt(t)+.013+.052*Math.sin(a),z0+(z1-z0)*t];
    const a=p(j/sections,k*Math.PI/4),b=p(j/sections,(k+1)*Math.PI/4),c=p((j+1)/sections,(k+1)*Math.PI/4),d=p((j+1)/sections,k*Math.PI/4);
    tri(a,b,c,tint);tri(a,c,d,tint);
   }
   if(orientation)part('globe','#949489',u,eave+.022,front+.011,.113,.115,.088);
  }
 }
 slope(front,peak,eave,ridge,true);slope(back,peak,eave,ridge,false);
 const roof=new T.BufferGeometry();roof.setAttribute('position',new T.Float32BufferAttribute(tiles,3));roof.setAttribute('color',new T.Float32BufferAttribute(tileColors,3));roof.computeVertexNormals();
 const roofMesh=new T.Mesh(roof,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide}));roofMesh.name='黄酒庄灰筒瓦与垄沟';roofMesh.castShadow=true;roofMesh.receiveShadow=true;root.add(roofMesh);
 box('#7d8077',0,ridge+.068,peak,2*roofX+.04,.22,.24);
 for(let u=-roofX+.13;u<roofX;u+=.29)box('#b0afa0',u,ridge+.074,peak,.041,.23,.26);
 for(let u=-roofX+.07;u<roofX;u+=.23){box('#575d4c',u,eave-.064,.40,.10,.112,.55);box('#677456',u,eave-.06,.681,.078,.081,.043);}
 // The gable ends follow the two actual slopes; there is no street-side gable.
 for(const x of [-half+.04,half-.04]){
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute([[x,eave,front-.16],[x,ridge,peak],[x,eave,back+.15]].flat(),3));geom.computeVertexNormals();
  const m=new T.Mesh(geom,new T.MeshStandardMaterial({color:'#87877b',roughness:.96,side:T.DoubleSide}));m.castShadow=true;root.add(m);
 }
 // Four ribbed lanterns hang from the four interior bays' shared posts.
 for(const [i,u] of posts.slice(1,-1).entries()){
  box('#574a39',u,4.65,.50,.035,.37,.035);part('csShade','#b73433',u,4.17,.55,.47,.67,.47);
  for(const y of [3.83,4.52])part('csColumn','#a57749',u,y,.55,.22,.043,.22);
  for(let k=0;k<11;k++){
   const a=k*Math.PI*2/11;part('csColumn','#b54139',u+Math.sin(a)*.217,4.16,.55+Math.cos(a)*.217,.014,.42,.014);
  }
  for(const du of [-.066,-.033,0,.033,.066])box('#a02d27',u+du,3.64+(i%2)*.018,.56,.024,.35,.03);
  panel('lantern',u,4.20,.794,.10,.43);
 }
 for(const [u,id] of [[posts[2],'coupletS'],[posts[3],'coupletN']]){
  box('#353635',u,1.93,.187,.226,2.11,.08);panel(id,u,1.93,.234,.201,1.98,true);
 }
 // Tiled marker erected in front of the second bay, with the inscription kept
 // distinct from the storefront's trading name. The lower weathered text is omitted.
 const tabletU=-1.86;box('#858579',tabletU,.665,.60,1.33,.22,.56);
 box('#a2a18f',tabletU,1.06,.58,1.18,.70,.41);box('#828578',tabletU,1.05,.794,.91,.56,.068);
 panel('tablet',tabletU,1.05,.833,.82,.49);hit('文保碑',tabletU,.60,1.33,.56,1.45);
 for(const [x,y,w] of [[tabletU,1.44,1.25],[tabletU,.747,1.22]])box('#b1ae9d',x,y,.58,w,.065,.48);
 for(let n=0;n<4;n++)for(const du of [-.51,.51])box('#b6b19e',tabletU+du,.806+n*.15,.791,.155,.014,.015);
 // Four open bays around a central passage. Recessed display furniture follows
 // the near photograph; temporary cartons, customers and promotional banners are omitted.
 for(const [i,[u,v]] of [[-5.47,-.68],[-3.39,-.76],[-1.00,-.73],[.99,-.83],[4.35,-.86]].entries()){
  part('csJar','#352d27',u,deck,v,.66,.82,.66);part('csColumn','#a64136',u,deck+.83,v,.55,.077,.52);
  box('#923c30',u,deck+.73,v+.207,.46,.28,.27);panel('jar',u,deck+.53,v+.319,.35,.37);
  hit('酒坛'+i,u,v,.57,.56,1.42);
 }
 box('#4b3930',0,1.22,-3.64,2.32,1.3,.64);box('#695449',0,1.91,-3.64,2.42,.095,.73);hit('内柜',0,-3.64,2.32,.64,1.97);
 for(const u of [-.83,-.65,-.40,.06,.33,.68]){part('csJar','#997f59',u,1.96,-3.65,.105,.18,.105);box('#7f684c',u,2.17,-3.65,.038,.081,.038);}
 for(const side of [-1,1]){
  box('#6c5440',side*3.72,1.29,-3.88,2.36,1.43,.50);box('#9f9277',side*3.72,2.59,-4.21,2.36,1.27,.11);
  for(const y of [2.01,2.55,3.13])box('#5c4738',side*3.72,y,-4.06,2.41,.075,.35);
 }
 for(let u=-2.05;u<2.15;u+=.39)box('#443a30',u,2.14,-6.02,.047,2.73,.08);
 box('#39362f',0,3.51,-6.02,4.59,.11,.11);
 const ids=[...new Set(panels.map(p=>p.id))],canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256*ids.length;
 const ctx=canvas.getContext('2d');ids.forEach((id,i)=>{ctx.save();ctx.translate(96,256*i+32);changshengPaint(ctx,id);ctx.restore();});
 const atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
 const pts=[],uv=[];
 for(const p of panels){
  const i=ids.indexOf(p.id),l=97/1024,r=927/1024,b=1-(256*i+223)/canvas.height,t=1-(256*i+33)/canvas.height;
  const xy=[[-1,-1],[1,-1],[1,1],[-1,1]],tile=p.rotate?[[r,b],[r,t],[l,t],[l,b]]:[[l,b],[r,b],[r,t],[l,t]];
  for(const j of [0,1,2,0,2,3]){pts.push(p.u+xy[j][0]*p.w/2,p.y+xy[j][1]*p.h/2,p.v);uv.push(...tile[j]);}
 }
 const ag=new T.BufferGeometry();ag.setAttribute('position',new T.Float32BufferAttribute(pts,3));ag.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ag.computeVertexNormals();
 const am=new T.MeshStandardMaterial({map:atlas,alphaTest:.35,roughness:.79,emissive:'#fde4b5',emissiveMap:atlas,emissiveIntensity:0});
 const painted=new T.Mesh(ag,am);painted.name='长升源金字、彩绘和彩牌';painted.userData.panels=panels;root.add(painted);
 const pieces=batch.finish();let lamp;
 const landing=steps.finish();landing.name='黄酒庄石阶与门槛';for(const mesh of landing.children)mesh.userData.walkableStairs=true;
 for(const m of pieces.children)if(m.geometry===shade){lamp=m.material;lamp.emissive.set('#bd5133');lamp.emissiveIntensity=0;}
 root.userData.lanternCount=4;root.userData.bays=5;
 return {root,setNight(n){am.emissiveIntensity=n?.26:0;if(lamp)lamp.emissiveIntensity=n?.56:0;}};
}
