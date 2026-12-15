import {greenGateWorld} from './green-estate.js';
import {clearanceRect} from './road-clearance.js';

const view=([u,y,v])=>{const [x,z]=greenGateWorld(u,v);return [x,y,z];};
export const greenEastStops=[
 ["东院整体",[49.4,198.6,-180.65],[44.82,0.63,-190.12]],
 ["南端院子",[36.28,36.1,-14.44],[42.36,0.66,-26.81]],
 ["楼前树阵",[22.96,2.06,-20.19],[37.36,1.27,-31.16]],
 ["单元门前",[47.51,2.11,-32.89],[47.69,1.82,-39.24]],
 ["门前起居区",[36.53,2.17,-26.15],[27.39,1.14,-21.45]],
 ["车库驿站",[-5.09,2.18,-67.05],[-5.13,1.92,-60.31]],
 ["包裹架",[-4.26,1.92,-63.06],[-3.47,1.31,-60.87]],
 ["车库门和小推车",[-6.28,1.91,-63.48],[-6.94,1.18,-61.02]],
 ["驿站夜间",[-3.62,2.12,-66.07],[-5.13,2.23,-60.75]],
 ["第二道横街",[4.11,2.03,-68.14],[69.86,1.77,-68.37]],
 ["第三道院路",[82.04,2.26,-111.34],[11.6,1.59,-111.31]],
 ["中段车棚",[66.91,2.08,-111.31],[59.57,1.26,-104.76]],
 ["四排向东",[16.34,2.09,-146.18],[82.71,1.43,-146.38]],
 ["中部双排行道树",[22.21,26.34,-172.42],[24.76,0.37,-186.61]],
 ["中段楼后步道",[27.51,2.06,-174.8],[44.68,1.56,-176.42]],
 ["北段休憩区",[11.08,2.21,-231.56],[25.88,1.13,-224.78]],
 ["北院门前",[36.26,2.11,-270.4],[35.71,2.15,-278.44]],
 ["东侧北段",[43.68,2.03,-311.72],[-11.19,1.6,-311.4]],
 ["最北楼排夜景",[31.49,2.28,-349.77],[47.21,3.19,-357.74]],
 ["北端全景",[36.12,64.59,-309.16],[39.35,0.52,-331.26]]
].map(([title,eye,target],i)=>({name:'绿色都城东院 · '+title,id:'green-east-'+i,eye:view(eye),target:view(target),
 keywords:'绿色都城 东院 小区 住宅 车库 菜鸟驿站 '+title,address:'东侧住宅由南向北数，非实测楼号。驿站地址来自高德，外观、车库开间和楼间设施为估绘'}));

// Inferred access from the gate footway to the first surveyed cross street.
// Keep the elbow in front of the gable, clear of the parcel trolley.
export function addGreenPassage(site){
 const slabs=[];
 function pave(left,right,north,south,tone,y){
  const r=clearanceRect(...greenGateWorld((left+right)/2,(north+south)/2),right-left,south-north,.17);
  const mesh=site.surface(r,tone,y,'绿色都城 · 驿站通道');
  mesh.userData.walkableStairs=true;
  slabs.push(r);
 }
 pave(-13.45,-8.18,-45.39,-32.25,'#a7aba4',.224);
 pave(-8.18,-4.6,-39.34,-32.25,'#a7aba4',.224);
 pave(-13.33,-8.18,-60.42,-45.39,'#a7aba4',.224);
 pave(-13.33,-7.48,-64.59,-60.42,'#a7aba4',.224);
 pave(-18.92,-7.48,-70.31,-64.59,'#a7aba4',.224);
 pave(-12.61,-8.71,-66.39,-32.71,'#858d8a',.239);
 pave(-8.71,-4.67,-36.21,-32.71,'#858d8a',.239);
 for(const x of [-12.5,-8.88])for(const [n,s] of [[-66.32,-62.73],[-59.75,-41.81],[-37.65,-36.22]]){
  pave(x,x+.113,n,s,'#c2c1ae',.247);
 }
 return slabs;
}

// The Amap entry is associated with a garage on the north elevation of
// the southmost block. Work in the shop's original frame, without changing
// the surveyed anchor or projecting another door over the courtyard path.
export function addGreenParcel(site,shop){
 const c=Math.cos(shop.angle),s=Math.sin(shop.angle);
 const point=(u,y,v)=>[shop.x+c*u+s*v,shop.base+y,shop.z-s*u+c*v];
 const box=(tone,u,y,v,w,h,d,tilt=0)=>site.box(tone,...point(u,y,v),w,h,d,shop.angle,tilt);
 const glass=(tone,u,y,v,w,h,d)=>site.glass(tone,...point(u,y,v),w,h,d,shop.angle);
 const sign=(text,u,y,v,w,h,color,ink)=>{
  const mesh=site.sign(text,...point(u,y,v),w,h,shop.angle,color,ink);
  mesh.name='绿色都城驿站 · '+text;
 };
 const blue='#2768b5',steel='#546261',paper='#e1d8bd';
 const width=shop.w;
 // Split the oblique wall into short sections so a corner of its world
 // bounding box does not close the footway beside the trolley.
 for(let i=-2;i<=2;i++){
  box('#a7aba3',i*width/5,1.573,.165,width/5,3.14,.326);
  box('#435256',i*(width-.251)/5,1.45,.337,(width-.251)/5,2.613,.063);
 }
 for(const k of [-1,1]){
  box('#939688',k*(width/2-.093),1.56,.375,.196,3.107,.18);
  box('#c4ccc3',k*.848,1.43,.417,.082,2.497,.122);
  glass('#5b797f',k*.405,1.514,.396,.748,2.227,.066);
  box(steel,k*.405,.427,.443,.748,.103,.049);
  box('#d3d7c9',k*.089,1.233,.493,.043,.565,.065);
  box('#b7b4a8',k*1.663,1.379,.397,1.45,2.354,.066);
 }
 for(let i=0;i<8;i++)box('#908e80',1.674,1.318+i*.157,.442,1.424,.019,.026);
 box('#7c7269',0,.097,.666,1.742,.078,.524);
 box('#405c5f',0,.146,.706,1.527,.033,.396);
 box(blue,0,2.996,.396,width+.053,.82,.258);
 sign('菜 鸟 驿 站',-.435,3.001,.536,3.296,.756,blue,'#fffcf1');
 sign('绿色都城店',1.715,3.016,.538,1.529,.318,blue,'#e7f3fa');
 box('#4775a4',0,2.585,.611,width+.103,.069,.651,.114);
 glass('#f6eec5',0,2.508,.746,1.836,.053,.101);
 sign('取件',-.395,1.927,.459,.528,.213,blue,'#ffffff');
 sign('寄件',.395,1.927,.459,.528,.213,blue,'#ffffff');
 sign('4 号楼  13 号',1.672,2.201,.468,1.101,.271,'#475457',paper);
 // Cartons carry blank tape and abstract shipping labels.
 let parcels=0;
 const carton=(u,y,v,w,h,d)=>{
  const color=['#b68c61','#c29f71','#987858','#cda977'][parcels%4];
  box(color,u,y+h/2,v,w,h,d);
  box('#d6bc8a',u,y+h/2,v+d/2+.005,.047,h,.011);
  box('#dabd8b',u,y+h+.006,v,.047,.011,d+.021);
  box('#ede6cf',u-w*.214,y+h*.558,v+d/2+.009,w*.264,h*.4,.013);
  parcels++;
 };
 for(const u of [-2.355,-.993])box(steel,u,1.133,.681,.048,2.048,.302);
 for(let j=0;j<4;j++){
  const h=.17+j*.483;
  box('#61716e',-1.678,h,.678,1.446,.061,.366);
  for(let k=0;k<3;k++)carton(-2.112+.438*k,h+.037,.679,.398,.197+((k+j)%3)*.078,.304);
 }
 box(steel,-1.671,2.047,.68,1.454,.056,.383);
 sign('待取件',-1.672,2.242,.461,1.191,.217,blue,'#fcffff');
 for(const k of [-1,1]){
  for(const v of [.491,.822])site.part('stem','#303839',...point(1.737+k*.385,.149,v),.182,.058,.182,shop.angle,0,Math.PI/2);
  box('#708686',2.223,.759,.656+k*.176,.04,1.063,.041);
 }
 box('#89a0a0',2.222,1.281,.656,.051,.055,.409);
 box('#427285',1.744,.271,.659,1.046,.097,.466);
 carton(1.529,.329,.668,.527,.364,.366);
 carton(1.976,.329,.668,.316,.397,.364);
 carton(1.684,.741,.678,.728,.322,.393);
 const [x,,z]=point(0,0,.493);
 return {ring:clearanceRect(x,z,width,.921,shop.angle),parcels,estimated:true,shopId:shop.buildingId};
}

// Additional common areas where the distance between two apartment rows
// is large enough for two verges and a central walking strip.
export function greenAmenity(site,tools,kind,x,z){
 const {box,part,glass}=tools;
 const post='#345c58',wood='#a0744f',cream='#dcc38b';
 const bench=(u,v)=>{
  for(const k of [-1,1]){
   box(post,u+k*.79,.481,v,.083,.507,.474);
   box(post,u+k*.79,.924,v-.25,.071,.824,.067);
  }
  for(let j=-2;j<=2;j++)box(wood,u,.756,v+j*.109,2.095,.072,.096);
  for(let j=0;j<3;j++)box('#926340',u,.945+j*.146,v-.201,2.128,.126,.066);
 };
 if(kind==='pergola'){
  for(const k of [-1,1]){
   for(const t of [-1,1]){
    box(post,x+2.773*k,1.553,z+t*1.376,.146,2.666,.144);
    box('#968e7c',x+2.773*k,.457,z+t*1.376,.31,.439,.325);
   }
   box('#836444',x,2.88,z+k*1.378,6.138,.192,.172);
   bench(x+k*1.337,z-.312);
   box(wood,x+k*2.779,2.823,z,.136,.142,3.276);
   for(let j=0;j<4;j++)part('foliage',j%2?'#6c8448':'#597039',x+k*2.743,3.164,z-1.23+j*.759,1.07,.443,1.22);
  }
  for(let j=-9;j<=9;j++)box('#a3815c',x+j*.321,3.047,z,.136,.167,3.392);
  glass('#e3d9bc',x,2.728,z-1.26,.671,.069,.073);
 }else{
  // Paired outdoor steppers, two-level stretching bars and rubber pads.
  for(let j=-2;j<=2;j++)for(const k of [-1,1])box(j%2?'#66877d':'#7b9c92',x+j*1.151,.251,z+k*.683,1.136,.052,1.352);
  for(const k of [-1,1]){
   const u=x-1.48+k*.761;
   part('stem',post,u,1.077,z,.124,1.59,.127);
   part('stem',cream,u,.365,z,.307,.172,.307);
   part('globe',cream,u,1.892,z,.135,.117,.137);
   box(cream,u-k*.184,.962,z,.08,1.119,.078,0,k*.247);
   box(post,u-k*.281,.441,z-k*.143,.387,.099,.564);
   for(let j=-2;j<=2;j++)box(cream,u-k*.281,.499,z-k*.143+j*.087,.268,.022,.028);
  }
  box(cream,x-1.48,1.723,z,1.529,.078,.084);
  for(let j=0;j<3;j++){
   const u=x+.491+j*1.055;
   part('stem',post,u,1.05,z,.106,1.562,.105);
   part('stem',cream,u,.378,z,.262,.194,.264);
   if(j<2)box(cream,u+.528,1.296+j*.293,z,1.065,.074,.081);
  }
 }
}
// Utility boxes and drying rails on the existing rear walls. Keep all
// projections shallow enough for the footway beside the buildings.
export function greenRearDetails(site,block){
 const a=block.angle,c=Math.cos(a),s=Math.sin(a),v=-block.d/2;
 const box=(tone,x,y,d,w,h,t)=>site.box(tone,block.x+c*x+s*(v-d),block.base+y,block.z-s*x+c*(v-d),w,h,t,a);
 const bay=block.w/Math.max(1,Math.round(block.w/3.8));
 for(let i=1;i<Math.round(block.w/bay)-1;i++){
  const u=-block.w/2+(i+.5)*bay;
  if(block.id==='xiguan-roof-9'&&u<-block.w/2+8)continue;
  if(i%4===1){
   const x=u+bay*.5;
   box('#898d83',x,9.644,.154,.082,18.991,.085);
   for(let j=0;j<6;j++)box('#626961',x,1.633+3.106*j,.109,.172,.049,.228);
   box('#808784',x,1.385,.154,.716,.836,.274);
   for(let t=0;t<4;t++)box('#535d59',x,1.147+t*.051,.301,.417,.023,.027);
   box('#bca476',x,1.591,.304,.312,.132,.025);
  }
  if(i%3!==0){
   for(let j=-4;j<=4;j++)box('#505c5c',u+j*.293,1.836,.394,.023,1.783,.033);
   for(const k of [-1,1])box('#626963',u,1.836+k*.901,.287,2.796,.046,.248);
  }else{
   box('#84857a',u,.946,.284,2.794,.148,.511);
   for(const k of [-1,1]){
    box('#a4694e',u+k*.781,1.172,.339,.464,.312,.287);
    site.part('foliage','#61834e',block.x+c*(u+k*.781)+s*(v-.341),block.base+1.431,block.z-s*(u+k*.781)+c*(v-.341),.622,.461,.397,a);
   }
   for(const y of [5.36,11.68]){
    for(const k of [-1,1])box('#797e74',u+k*1.133,y,.431,.051,.061,.819);
    box('#9b9e93',u,y,.778,2.396,.044,.056);
    if(i%2===0)box(y>6?'#ba9382':'#8d9fa3',u-.23,y-.426,.781,1.143,.881,.046);
   }
  }
 }
}
