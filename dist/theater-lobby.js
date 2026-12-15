import * as T from 'three';
import {clearanceRect} from './road-clearance.js';

const a=.132,c=Math.cos(a),s=Math.sin(a);
export const theaterGround=(u,v)=>[-1253+c*u+s*v,443.4-s*u+c*v];
export const theaterHallStops=[
 ["票厅与剧场",[4.5,49,143],[2,0,99]],
 ["广场望售票厅",[3.24,2.18,84.98],[3.25,2.34,104.49]],
 ["票厅西口",[-10.16,2.19,95.88],[-4.18,2.26,104.98]],
 ["正门细节",[3.21,2.16,100.54],[3.2,1.92,106.49]],
 ["门内看广场",[3.21,2.08,108.87],[3.18,2.07,87.16]],
 ["梁架与灯带",[3.23,2,106.81],[3.2,3.56,123.37]],
 ["售票厅全景",[3.21,2.09,107.12],[3.2,1.67,125.4]],
 ["取票窗口",[3.23,2.16,117.28],[3.2,1.76,122.89]],
 ["售票厅夜灯",[3.2,2.22,94.76],[3.21,2.18,106.24]],
 ["等候区",[-4.28,2.1,110.41],[-12.9,1.76,115.31]],
 ["灯笼墙",[-12.3,2.06,110.29],[-20.42,2.28,115.78]],
 ["灰砖题字",[-16.36,2.22,113.38],[-20.18,2.12,114.31]],
 ["票厅东侧",[9.21,2.2,109.45],[19.71,2.09,116.83]],
 ["红色展墙",[19.15,2.17,109.92],[26.39,2.04,115.17]],
 ["自助机",[16.22,2.12,119.82],[22.37,1.67,121.25]],
 ["窗口近看",[-4.76,2.16,120.21],[-4.79,1.76,122.64]],
 ["西侧回望",[-16.14,2.1,119.39],[2.83,2.01,107.03]],
 ["票厅东望",[-14.84,2.23,108.6],[15.79,2.07,110.82]],
 ["室内夜景",[10.06,2.31,118.26],[-9.11,2.3,109.4]],
 ["南广场回望",[15.48,2.26,93.01],[0.48,2.88,72.18]]
].map(([title,eye,target],i)=>{
 const world=([x,y,z])=>{const [u,v]=theaterGround(x,z);return [u,y,v];};
 return {name:'又见平遥 · '+title,id:'theater-hall-'+i,eye:world(eye),target:world(target),
  keywords:'沙瓦剧场 票务中心 售票厅 又见平遥 顺城路 '+title,
  address:'剧场南侧 · 参考票务中心和剧场照片，室内分区、窗口及通道为估绘'};
});

export const theaterTicket={x:3.2,z:123.4,width:47.7,depth:38.1};
const hall=theaterTicket,door=hall.x,front=hall.z-hall.depth/2;
export function isTheaterAnnex([name,,ring]){
 if(name!=='又见平遥')return false;
 const [x,z]=theaterGround(door,hall.z);
 return ring.length===4&&ring.every(p=>Math.hypot(x-p[0],z-p[1])<34);
}

// The OSM rectangle still describes the entire annex for vehicles. The
// pedestrian layer uses the solid back half and the actual openings below.
const walls=[
 [door,132.36,hall.width,20.18],
 [-20.435,113.45,.43,18.2],[26.835,113.45,.43,18.2]
];
const openings=[-4.8,3.2,11.2];
const glazing=[[-20.65,-6.36],[-3.24,1.64],[4.76,9.64],[12.76,27.05]];
for(const [l,r] of glazing)walls.push([(l+r)/2,104.55,r-l,.41]);
export const theaterHallBarriers=walls.map(([x,z,w,d])=>[clearanceRect(...theaterGround(x,z),w,d,a),4.6]);

export function addTheaterHall(root,batch,skin,namedBoard){
 const {box,part}=batch;
 const bronze='#654335',brass='#bf9659',frame='#423931',cream='#e1d1b2',red='#b43728';
 const light=(...p)=>skin.box('lamp','#ffe1ad',...p);
 // Split the previous solid skin into the recessed entrance and a visitor hall.
 for(const [x,z,w,d] of walls.slice(0,3))skin.box('stone','#a67c56',x,2.3,z,w,4.6,d);
 skin.box('paving','#b3a994',door,.124,113.39,47.15,.163,18.19);
 box('#dccead',door,4.46,113.24,47.2,.26,18.64);
 box('#a77b52',door,3.921,104.527,hall.width,1.358,.37);
 for(const [l,r] of glazing){
  for(const side of [-1,1]){
   const x=side<0?l+.087:r-.087;
   box(frame,x,1.698,104.53,.174,3.26,.29);
   box(brass,x,1.71,104.352,.062,3.21,.06);
  }
  const n=Math.round((r-l)/1.23);
  for(let j=0;j<n;j++){
   const w=(r-l-.33)/n,u=l+.165+(j+.5)*w;
   const solid=u<-9.36||u>15.76;
   if(solid){
    skin.box('stone','#a97d54',u,1.737,104.53,w+.001,3.19,.374);
    for(let k=0;k<10;k++)box('#896447',u,.373+k*.293,104.326,w,.023,.044);
   }else{
    box('#50666a',u,1.752,104.54,w,3.13,.094);
    box(frame,u+w/2,1.712,104.53,.091,3.046,.18);
    for(const h of [.354,1.344,2.875])box(h>1.3&&h<2?brass:frame,u,h,104.53,w,.112,.155);
    for(const k of [-1,1])box('#e2d3a6',u+.074*k,1.381,104.421,.041,.613,.109);
   }
  }
 }
 for(const x of openings){
  box(frame,x,3.16,104.537,3.238,.297,.43);
  light(x,2.999,104.418,2.417,.049,.196);
  for(const k of [-1,1]){
   box(bronze,x+k*1.564,1.647,104.539,.116,2.956,.469);
   box(brass,x+k*1.486,1.647,104.442,.046,2.94,.19);
  }
  box('#625850',x,.173,103.64,3.052,.032,1.173);
  for(let i=-6;i<=6;i++)box('#a59985',x+i*.218,.195,103.64,.047,.017,1.047);
 }
 box(bronze,door,3.353,103.79,25.48,.208,1.865);
 box(brass,door,3.362,102.851,25.59,.067,.085);
 namedBoard(root,'又见平遥 · 售票中心',door,3.969,104.248,9.49,.923,Math.PI,'#603b2c','#f8d493');
 for(let j=-16;j<=16;j++)box(bronze,door+j*1.409,4.175,113.52,.242,.331,17.729);
 for(const z of [107.41,112.14,117.29,121.38]){
  box(frame,door,3.961,z,46.938,.188,.341);
  light(door,3.856,z,46.346,.096,.249);
 }
 for(const x of [-11.7,-5.824,12.224,18.1])for(const z of [108.74,116.12]){
  skin.box('brick','#655c4f',x,2.159,z,.668,4,.673);
  box('#524c44',x,.45,z,.778,.501,.775);
  box(bronze,x,3.921,z,.946,.267,.946);
 }
 // Grey brick, pendant lanterns and a red gallery wall, drawn independently
 // of the source photographs. No reproduction of the performance.
 skin.box('brick','#938575',-20.13,2.19,113.54,.158,4.026,17.87);
 box('#a72720',26.437,2.168,113.552,.381,3.911,17.68);
 function banner(x,z,yaw,wide,high,draw){
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=512;
  const ctx=canvas.getContext('2d');draw(ctx);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
  const sign=new T.Mesh(new T.PlaneGeometry(wide,high),material);
  sign.position.set(x,2.107,z);sign.rotation.y=yaw;root.add(sign);
 }
 banner(-20.033,113.58,Math.PI/2,13.357,2.952,p=>{
  p.textAlign='center';p.font='bold 77px KaiTi,serif';p.fillStyle='#b7271c';
  p.strokeStyle='#f3c684';p.lineWidth=6;
  ['你是谁','你从哪里来'].forEach((line,j)=>[...line].forEach((ch,i)=>{
   const x=1840-j*147,y=99+i*84;p.strokeText(ch,x,y);p.fillText(ch,x,y);
  }));
  p.font='bold 74px KaiTi,serif';
  [...'赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨'].forEach((ch,i)=>{
   const x=1481-(i%8)*181,y=68+Math.floor(i/8)*218;
   p.fillStyle='#ae3326';p.fillRect(x-62,y,124,143);p.fillStyle='#f7d99b';p.fillText(ch,x,y+99);
  });
 });
 banner(26.23,113.56,-Math.PI/2,14.69,3.458,p=>{
  p.fillStyle='#a73224';p.fillRect(0,0,2048,512);
  p.fillStyle='#ffcf7b';p.font='bold 132px KaiTi,serif';p.fillText('我的家乡',190,228);
  p.font='48px KaiTi,serif';p.fillText('又 见 平 遥',205,323);
  for(let j=0;j<4;j++){
   p.fillStyle=['#892819','#e7af53','#8e251b','#be5625'][j];
   p.beginPath();p.moveTo(620,512);
   for(let i=0;i<10;i++)p.lineTo(620+i*164,360-i*21+Math.sin(i*2.83+j*.25)*63+j*64);
   p.lineTo(2048,512);p.fill();
  }
 });
 for(let i=0;i<10;i++){
  const z=106.125+i*1.59,x=-19.16;
  box(bronze,x,3.916,z,.049,.71,.049);
  part('lantern',red,x,3.206,z,.763,.713,.755);
  for(const k of [-1,1])part('stem',brass,x,3.206+.314*k,z,.347,.125,.347);
  part('stem',red,x,2.648,z,.089,.443,.089);
 }
 // Queue dividers sit only between the counter approaches. Keep the
 // entrance axis and the cross aisle in front of the windows clear.
 for(const x of [-5.55,-1.147,7.547,11.95]){
  for(let j=0;j<4;j++){
   const z=111.49+j*1.925;
   part('stem','#675844',x,.263,z,.414,.095,.414);
   part('stem','#b09b79',x,.758,z,.079,.991,.079);
   part('stem','#624e3e',x,1.183,z,.122,.156,.122);
   part('globe',brass,x,1.31,z,.134,.134,.134);
   if(j<3)box('#a02121',x,1.148,z+.9625,.036,.097,1.925);
  }
 }
 for(const x of [-6.29,-.32,6.72,12.69]){
  box('#836443',x,.214,113.47,.079,.014,17.26);
  box('#b59972',x+.148,.214,113.47,.126,.014,17.26);
 }
 for(const x of [-7.08,13.48])for(const z of [108.34,121.193]){
  part('stem','#754933',x,.55,z,.706,.681,.706);
  part('stem','#a06444',x,.843,z,.762,.154,.762);
  part('stem','#503828',x,.924,z,.635,.035,.635);
  for(let j=0;j<6;j++){
   const a=j*1.047;
   part('stem','#465938',x+.092*Math.cos(a),1.22,z+.092*Math.sin(a),.039,.56,.039);
   part('foliage',j%2?'#5a7941':'#3c6936',x+.207*Math.cos(a),1.598,z+.207*Math.sin(a),.34,.939,.38,a,.493);
  }
 }
 // Four numbered ticket counters under a continuous timber fascia.
 box('#ddd1bb',door,2.067,122.172,46.87,3.786,.194);
 for(let i=0;i<4;i++){
  const x=door+(i-1.5)*4.357;
  box(bronze,x,1.756,121.964,4.313,3.135,.254);
  box('#485b5d',x,2.096,121.794,3.943,1.569,.117);
  for(const k of [-1,1]){
   box(brass,x+k*1.169,2.076,121.701,.074,1.592,.08);
   box(cream,x+k*1.544,2.143,121.714,.523,.772,.079);
   for(let j=0;j<6;j++)box('#81776d',x+k*1.544,2.356-j*.078,121.657,.391,.018,.023);
  }
  box('#2d2722',x,1.544,121.638,.912,.372,.13);
  box('#a5997c',x,1.284,121.552,4.312,.122,.877);
  for(let j=-8;j<=8;j++)box('#976444',x+.236*j,.758,121.54,.153,.898,.127);
  box('#383832',x-.772,1.429,121.384,.278,.177,.208);
  box('#78a7a2',x-.772,1.457,121.276,.219,.094,.019);
  box('#9b9a88',x,1.36,121.463,.724,.031,.424);
  box('#d4c29d',x+.053,1.381,121.446,.294,.013,.152,.134);
  for(const k of [-1,1]){
   part('stem','#3c403a',x+k*.776,1.856,121.532,.046,.634,.046);
   box('#222f33',x+k*.776,2.136,121.479,.161,.144,.194);
  }
  namedBoard(root,'售票 0'+(4-i),x,3.268,121.718,2.228,.529,Math.PI,'#593529','#f9d085');
 }
 for(let j=0;j<3;j++){
  const x=18.33+j*2.3;
  box('#8b938e',x,1.184,121.258,1.136,1.93,.77);
  box(frame,x,1.631,120.864,1.026,.888,.112);
  light(x,1.636,120.796,.789,.636,.045);
  for(let i=-1;i<2;i++)box('#4b807e',x,1.634+i*.152,120.766,.586,.068,.027);
  box('#343934',x,.821,120.858,.67,.162,.108);
  box('#59554f',x,2.25,121.25,1.268,.237,.814);
 }
 namedBoard(root,'自助取票',20.64,2.98,121.983,3.434,.579,Math.PI,'#6b4032','#ffedc1');
 for(const z of [111.448,116.124])for(const x of [-14.836,-8.697,15.148,21.239]){
  for(let k=-2;k<=2;k++){
   box('#855337',x,.713,z+.132*k,3.698,.076,.115);
   if(k>=0)box('#936447',x,.918+k*.147,z+.347,3.697,.119,.066);
  }
  for(const k of [-1,1]){
   box(frame,x+1.434*k,.476,z,.127,.593,.609);
   box(frame,x+1.434*k,.969,z+.344,.11,.804,.081);
  }
 }
 return {openings,windows:4,machines:3};
}
