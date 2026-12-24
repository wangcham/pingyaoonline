import {greenGateWorld} from './green-estate.js';
import {clearanceRect} from './road-clearance.js';
import {addParkedScooters} from './street-scooters.js';

const yaw=.17,c=Math.cos(yaw),s=Math.sin(yaw);
const view=([u,y,v])=>{const [x,z]=greenGateWorld(u,v);return [x,y,z];};
export const greenSouthStops=[
 ["首排楼俯瞰",[-90.41,76.57,57.93],[-89.38,3.1,-8.61]],
 ["东头楼门",[-18.7,2.12,-4.98],[-18.8,2.38,-11.24]],
 ["楼前西望",[-25.46,2.24,-5.41],[-79.43,2.74,-8.37]],
 ["阳台和雨水管",[-38.41,5.66,5.04],[-41.88,8.12,-11.22]],
 ["晾衣架",[-49.41,8.67,-4.46],[-42.86,8.45,-10.06]],
 ["门铃和踏步",[-46.05,1.78,-7.11],[-46.55,1.62,-10.87]],
 ["楼下车棚",[-56.59,2.21,-4.83],[-60.32,1.51,-0.47]],
 ["车棚和绿化",[-65.08,2.18,4.58],[-57.33,1.63,-0.51]],
 ["小院夜景",[-65.95,2.08,-5.48],[-66.21,3.33,-11.01]],
 ["单元入口",[-91.08,2.14,-5.69],[-90.96,2.73,-10.86]],
 ["花店两旁",[-124.44,2.18,-5.08],[-124.33,2.85,-10.98]],
 ["西段院路",[-119.86,2.16,-4.61],[-157.41,1.67,-5.51]],
 ["楼下绿地",[-111.32,2.23,-4.61],[-116.53,1.13,-0.38]],
 ["分类桶与路灯",[-133.05,2.09,4.28],[-136.64,1.37,-0.37]],
 ["西侧车棚",[-149.73,2.14,-5.72],[-155.14,1.56,-0.96]],
 ["尽端山墙",[-170.91,2.36,2.88],[-158.74,2.73,-11.34]],
 ["联排楼顶",[-141.11,31.06,1.52],[-110.88,14.42,-18.91]],
 ["西段楼排",[-120.46,28.14,14.76],[-120.65,3.16,-9.46]],
 ["亮灯后的楼前",[-91.32,2.04,4.46],[-108.79,5.19,-9.87]],
 ["东向全段",[-160.25,2.36,-5.8],[-76.83,1.94,-5.87]]
].map(([title,eye,target],i)=>({name:'绿色都城首排 · '+title,id:'green-south-'+i,eye:view(eye),target:view(target),
 keywords:'绿色都城 南门 首排住宅 亲亲花艺 楼前院路 '+title,address:'南侧住宅 · 按高德屋面估绘，分户、立面颜色、楼下用途和配套为推测'}));

export function addGreenSouth(site,b,shopfronts){
 const [ox,oz]=greenGateWorld(0,0),at=greenGateWorld;
 const mid=(b.x-ox)*c-(b.z-oz)*s,front=(b.x-ox)*s+(b.z-oz)*c+b.d/2,left=mid-b.w/2;
 const xyz=(u,y,v)=>{const [x,z]=at(u,v);return [x,site.ground(x,z)+y,z];};
 const box=(tone,u,y,v,w,h,d,a=0,pitch=0)=>site.box(tone,...xyz(u,y,v),w,h,d,a+yaw,pitch);
 const glass=(tone,u,y,v,w,h,d)=>site.glass(tone,...xyz(u,y,v),w,h,d,yaw);
 const part=(shape,tone,u,y,v,w,h,d)=>site.part(shape,tone,...xyz(u,y,v),w,h,d,yaw);
 const sign=(text,u,y,v,w,h,tone,ink)=>{
  const face=site.sign(text,...xyz(u,y,v),w,h,yaw,tone,ink);
  face.name='首排住宅 · '+text;
 };
 const doors=[],shops=[],pads=[],fixtures=[],bikes=[];
 const ring=(u,v,w,d)=>clearanceRect(...at(u,v),w,d,yaw);
 const pad=(u,v,w,d,tone,y,kind='pavers')=>{
  const r=ring(u,v,w,d),mesh=site.surface(r,tone,y,kind);
  mesh.userData.walkableStairs=true;mesh.name='绿色都城 · 首排门前铺装';pads.push(r);
 };
 const trim='#d3d0bf',rail='#536161',green='#465f54',sill='#a9a69b',frame='#b5bdb6';
 // Keep the same six projected store bays and the independent flower shop.
 // The pre-existing road survey fits 28 equal bays across this elevation.
 const bay=b.w/Math.floor(b.w/5.4);
 const occupied=shopfronts.map(p=>({u:(p.x-ox)*c-(p.z-oz)*s,name:p.name}));
 const entry=(x,i)=>{
  const f=front;
  doors.push(x);
  box('#988d7e',x,1.712,f+.083,3.374,3.043,.194);
  for(const k of [-1,1]){
   box('#c6bca9',x+k*1.372,1.697,f+.229,.412,3.004,.307);
   for(let j=0;j<6;j++)box('#958c76',x+k*1.372,.611+j*.416,f+.392,.404,.023,.016);
   box('#3d5050',x+k*.448,1.514,f+.274,.869,2.149,.087);
   glass('#506b71',x+k*.448,1.826,f+.337,.711,1.215,.064);
   for(let j=-1;j<=1;j++)box(rail,x+k*.448+j*.162,1.819,f+.384,.026,1.258,.027);
   box('#8c948b',x+k*.123,1.496,f+.426,.043,.422,.054);
   box('#596561',x+k*.448,.873,f+.349,.681,.402,.029);
  }
  box('#37443c',x,2.762,f+.259,1.822,.303,.147);
  box('#958f80',x,3.215,f+.83,3.827,.207,1.761);
  box(green,x,3.279,f+1.733,3.981,.157,.126);
  site.fixtureGlass('#fae1af',...xyz(x,3.074,f+1.218),.68,.055,.181,yaw);
  for(let k=0;k<3;k++)box(k%2?'#93928a':'#aeaba1',x,.282+k*.068,f+1.078-k*.185,2.975,.132,1.51-k*.366);
  box('#424e48',x,1.678,f+.42,.119,.103,.041);
  box('#343a3b',x+1.375,1.603,f+.424,.194,.388,.047);
  glass('#b5cac1',x+1.375,1.682,f+.451,.133,.108,.018);
  for(let j=0;j<3;j++)box(sill,x+1.375,1.474+j*.046,f+.452,.126,.017,.017);
  box('#337080',x-1.373,2.164,f+.431,.308,.216,.038);
  for(let j=0;j<2+i%2;j++)box('#c5d3cd',x-1.45+j*.067,2.165,f+.458,.029,.091,.017);
  const side=i%2?1:-1;
  for(let j=0;j<3;j++){
   const u=x+side*(1.846+j*.311);
   box('#62716e',u,1.58,f+.193,.294,.827,.271);
   for(let n=0;n<3;n++){
    box('#88958c',u,1.309+n*.269,f+.341,.26,.251,.028);
    box('#3f514c',u,1.372+n*.269,f+.364,.174,.03,.02);
   }
  }
 };
 function shutter(x,w){
  box('#756d62',x,1.568,front+.069,w,2.688,.147);
  for(let j=0;j<19;j++)box(j%2?'#9d9d91':'#a7a89e',x,.359+j*.13,front+.143,w-.144,.117,.058);
  box(rail,x,.484,front+.185,.473,.055,.08);
  box('#85887e',x,2.928,front+.25,w+.145,.29,.497);
 }
 function window(x,y,w,h,balcony=false){
  const v=front+(balcony?.989:.164);
  box(trim,x,y,v-.106,w+.172,h+.163,.256);
  glass('#627a80',x,y,v+.06,w,h,.098);
  for(const dx of (balcony?[-.25,0,.25]:[0]))box(frame,x+dx*w,y,v+.139,.052,h,.066);
  box(frame,x,y+h*.229,v+.136,w,.048,.069);
  box(sill,x,y-h*.5-.103,v+.059,w+.247,.117,.368);
 }
 for(let i=0;i<28;i++){
  const x=left+(i+.5)*bay,p=occupied.find(q=>Math.abs(x-q.u)<.4);
  if(p){shops.push(p.u);continue;}
  if([1,4,6,8,10,13,17,19,21,23,26].includes(i)){entry(x,i);continue;}
  if(i===0){for(const d of [-1,1])shutter(x+d*1.224,2.31);continue;}
  if([5,9,14,18,25].includes(i)){shutter(x,4.33);continue;}
  window(x,1.931,3.367,1.554);
  for(let j=-6;j<=6;j++)box(rail,x+j*.253,1.962,front+.489,.023,1.762,.031);
  for(const h of [1.129,2.797])box(rail,x,h,front+.403,3.49,.041,.232);
 }
 const span=b.w/12;
 for(let i=0;i<12;i++){
  const x=left+span*(i+.5);
  const col=['#b0ae99','#acb0a0','#b6ac9b'][Math.floor(i/2)%3];
  box(col,x,11.339,front+.008,span-.044,15.537,.06);
  for(let j=1;j<6;j++){
   const y=b.base+j*b.h/6;
   box(trim,x,y+.346,front+.108,span,.158,.169);
   for(const side of [-1,1])window(x+side*3.947,y+1.872,2.57,1.551);
   box('#949786',x,y+.712,front+.514,3.72,.825,1.017);
   box('#b8b5a1',x,y+.377,front+.529,3.941,.19,1.263);
   for(const k of [-1,1])box(trim,x+k*1.794,y+1.866,front+.566,.168,1.944,.983);
   window(x,y+1.942,3.363,1.576,true);
   if((i+j)%3!==1){
    const u=x+((j+i)%2?2.573:-2.573);
    box('#ccc9b8',u,y+.888,front+.352,.813,.514,.526);
    for(let k=-2;k<=2;k++)box('#89928b',u,y+.873+k*.072,front+.629,.689,.031,.033);
   }
   if((i*7+j)%5===0||i===9&&j===2){
    const h=y+2.191;
    box(rail,x,h,front+1.573,2.744,.038,.037);
    for(const k of [-1,1])box(rail,x+k*1.315,h,front+1.302,.033,.035,.552);
    for(let k=0;k<3;k++){
     const dx=x-.812+k*.77;
     box(['#647c8a','#aa6a61','#d7d2b8'][(k+i)%3],dx,h-.421,front+1.586,.619,.873,.056);
     for(const t of [-1,1])box('#987b57',dx+t*.209,h,front+1.63,.047,.114,.051);
    }
   }
  }
  const u=x+span/2-.222;
  // Bring the drain down a ground-level pier, away from the door glazing.
  const pier=left+Math.round((u-left)/bay)*bay;
  part('stem','#999e90',u,11.658,front+.28,.134,15.306,.134);
  for(let k=1;k<6;k++)box('#747870',u,1.738+k*3.09,front+.22,.164,.068,.269);
  box('#999e90',(u+pier)/2,4.009,front+.28,Math.abs(u-pier)+.119,.121,.121);
  part('stem','#999e90',pier,2.221,front+.28,.134,3.618,.134);
  box('#747870',pier,1.738,front+.22,.164,.068,.269);
  box('#797d70',pier,.439,front+.422,.159,.137,.404);
  const roof=b.base+b.h;
  for(const k of [-1,1]){
   const px=x+k*3.316,v=front-5.46;
   box('#536971',px,roof+.978,v,2.251,.128,1.576,0,.528);
   for(let j=-6;j<=6;j++)box('#374a5d',px+j*.156,roof+1.041,v+.046,.103,.067,1.466,0,.528);
   for(const side of [-1,1])box('#808880',px+side*.885,roof+.847,v-.595,.077,1.245,.075);
   site.part('stem','#b7bcb3',...xyz(px,roof+1.434,v-.642),.425,2.415,.425,yaw,0,Math.PI/2);
   const vent=front-16.56;
   box('#b9b5a6',px,roof+.782,vent,.427,1.199,.438);
   box('#4a5350',px,roof+1.428,vent,.385,.19,.39);
   box('#8a9086',px,roof+1.577,vent,.631,.121,.633);
  }
 }
 // Treat the mapped florist separately from the illustrative ring-road shops.
 const florist=occupied.find(p=>p.name==='亲亲花艺');
 if(florist){
  const x=florist.u;
  box('#344d41',x,1.65,front+.116,5.278,2.998,.25);
  for(const k of [-1,1]){
   glass('#698582',x+k*1.715,1.652,front+.251,1.554,2.263,.056);
   glass('#597776',x+k*.402,1.56,front+.282,.75,2.403,.053);
   box('#d9c996',x+k*.117,1.534,front+.356,.038,.499,.052);
   box('#956e51',x+k*1.756,.505,front+.685,1.514,.493,.671);
   for(let j=-1;j<=1;j++){
    const u=x+k*1.747+j*.474;
    part('stem','#b49b7d',u,.963,front+.722,.37,.455,.37);
    for(let n=0;n<5;n++){
     const dx=u+Math.cos(n*2.4)*.158,dz=front+.729+Math.sin(n*2.4)*.138;
     part('foliage','#53734b',dx,1.231,dz,.263,.398,.228);
     part('globe',['#cd736e','#ead4be','#deac57','#a3697c'][(j+n+1)%4],dx,1.404+.081*Math.sin(n),dz,.195,.223,.188);
    }
   }
  }
  box('#2c5544',x,3.238,front+.197,5.426,.882,.431);
  sign('亲 亲 花 艺',x,3.24,front+.421,4.624,.793,'#2c5544','#f4dfb4');
  for(let j=0;j<19;j++)box(j%2?'#38604e':'#d7cfab',x+(j-9)*.282,2.755,front+.758,.283,.122,1.08,0,.174);
  box('#934c46',x,.261,front+.781,1.624,.059,.731);
 }
 // Build a continuous inner walk and a separate lane behind the strip of
 // street shops. Keep cuts opposite the six alleys into Shangxiguan Street.
 pad(-101.215,-1.954,138.04,18.324,'#a8a79d',.217);
 pad(-99.86,-5.508,140.701,4.15,'#808584',.239,'asphalt');
 pad(-101.414,4.336,137.656,3.519,'#a39081',.231);
 pad(-100.17,18.975,148.637,3.771,'#ad9887',.193);
 for(let i=0;i<6;i++){
  const u=-149.087+i*24;
  pad(u,12.098,5.788,10.293,'#928e81',.203);
  for(const k of [-1,1])box('#d7d3bc',u+k*2.631,.219,12.12,.069,.021,9.707);
 }
 for(let i=0;i<19;i++){
  const u=-166.809+i*7.22;
  for(const v of [-7.492,-3.528])box('#c5c5ae',u,.254,v,6.829,.014,.062);
  if(i%3===0){
   box('#49514f',u,.255,-3.873,.758,.033,.318);
   for(let k=-5;k<=5;k++)box('#7a8380',u+k*.063,.28,-3.873,.034,.028,.311);
  }
 }
 const beds=[-163.52,-129.922,-114.22,-106.08,-82.749,-70.988,-48.22,-37.67];
 for(const [i,u] of beds.entries()){
  const v=-.376;
  fixtures.push(ring(u,v,7.63,3.231));
  box('#737849',u,.323,v,7.482,.198,3.073);
  for(const k of [-1,1]){
   box('#bdb8a7',u+k*3.733,.365,v,.117,.278,3.214);
   for(let j=-4;j<=4;j++)box(j%2?'#a39d8e':'#b2ada0',u+j*.82,.367,v+k*1.562,.81,.275,.124);
   for(let j=-5;j<=5;j++){
    const x=u+j*.621,z=v+k*1.121;
    part('foliage',j%2?'#667b44':'#54683f',x,.643,z,.888,.679,.826);
    if((i+j)%3===1)for(const dx of [-.133,.124])part('globe',i%2?'#d19e62':'#c68475',x+dx,.964,z,.149,.146,.165);
   }
  }
  const [x,z]=at(u,v);
  site.trees.tree({x,z,base:.39,height:5.17+i%3*.75,crown:3.874},i+379);
  part('stem','#dedcd0',u,.78,v,.506,.887,.506);
  if(i%2===0){
   fixtures.push(ring(u,1.851,1.992,.571));
   for(const k of [-1,1])box(rail,u+k*.747,.456,1.86,.098,.483,.527);
   for(let j=-2;j<=2;j++)box('#946f4f',u,.711,1.86+j*.117,1.991,.074,.104);
  }
 }
 for(const u of [-154.70,-60.163]){
  const v=-.36;
  fixtures.push(ring(u,v,8.864,3.228));
  for(const k of [-1,1]){
   for(const x of [u-4.244,u,u+4.244]){
    box(rail,x,1.58,v+k*1.368,.087,2.7,.086);
    box('#8b918b',x,.371,v+k*1.368,.246,.311,.224);
   }
   box(rail,u,2.849,v+k*1.386,8.715,.149,.091);
   for(let j=-7;j<=7;j++)box(j%2?'#6d8886':'#758e8c',u+j*.581,3.023,v+k*.791,.57,.084,1.605,0,k*.13);
   box('#d3d7ca',u,2.929,v+k*1.603,8.841,.147,.077);
   site.fixtureGlass('#d3dbbc',...xyz(u+k*2.07,2.746,v),1.134,.068,.118,yaw);
   for(let j=0;j<3;j++){
    const x=u+k*(.872+j*1.136),[bx,bz]=at(x,v+.113*Math.cos(x));
    bikes.push({u:bx,v:bz,angle:yaw+Math.PI+.111*Math.sin(x),detail:true,side:'绿色都城',cover:j===1?k>0?'#794642':'#475369':null});
    box('#dcd4bf',x,.236,v+.148,.064,.027,2.326);
   }
  }
  box(rail,u,3.168,v,8.878,.089,.117);
 }
 const parked=addParkedScooters(site.root,bikes,(x,z)=>site.ground(x,z)+.232);
 for(const mesh of parked.meshes){mesh.name='绿色都城 · '+mesh.name;mesh.computeBoundingSphere();}
 for(const u of [-136.325,-94.096,-42.957]){
  fixtures.push(ring(u,-.495,2.376,.992));
  part('stem',rail,u-.889,2.443,-.53,.113,4.426,.113);
  box(rail,u-.612,4.637,-.53,.714,.097,.106);
  site.lampGlass('#ffebbf',...xyz(u-.338,4.558,-.53),.486,.119,.292,yaw);
  for(const k of [-1,1]){
   const x=u+.297+k*.345,tone=k<0?'#316680':'#525f59';
   box(tone,x,.816,-.498,.603,1.035,.594);
   box('#222f33',x,1.205,-.192,.444,.132,.033);
   sign(k<0?'可回收物':'其他垃圾',x,.857,-.185,.557,.172,tone,'#fff3dc');
   box(rail,x,.367,-.498,.622,.187,.607);
  }
  box('#747e71',u+.297,1.426,-.498,1.49,.106,.736);
 }
 return {doors,shops,pads,fixtures,bikes,front};
}
