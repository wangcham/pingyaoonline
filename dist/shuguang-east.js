// The western supermarket, blue-yellow restaurant, salon and hotpot shop
// appear in the same ochre housing row. A shop sign does not fix a doorway.
const peng='B0FFK0ZIZX',yang='B0LAJZIISC',qian='B0FFFY55DZ',bei='B0JUV6ZN4X';
export const eastShops=[peng,yang,qian,bei];

export function paintEastShop(ctx,x,y,id){
 const fill=(col,u,v,w,h)=>{ctx.fillStyle=col;ctx.fillRect(x+u,y+v,w,h);};
 const text=(s,u,v,w,h,col,font='"Microsoft YaHei",sans-serif')=>{
  ctx.fillStyle=col;ctx.font='bold '+h+'px '+font;ctx.fillText(s,x+u,y+v,w);
 };
 const raised=(s,u,v,w,h,col,font)=>{text(s,u+4,v+5,w,h,'#443632',font);text(s,u,v,w,h,col,font);};
 const kai='KaiTi,serif';
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 if(id===peng){
  fill('#d1cbbe',0,0,1024,128);
  fill('#b99b60',64,39,67,58);fill('#ece09f',58,33,67,58);
  raised('鹏 宇 超 市',406,62,484,71,'#ab333c');
  fill('#b8b7b0',735,0,289,128);raised('良 剪',877,62,226,71,'#efc053');
 }else if(id===yang){
  fill('#edbb74',0,0,1024,128);
  for(let j=0;j<128;j++)fill('#377ac0',725-j*5.71,j,738,1.2);
  fill('#b63827',22,23,71,42);
  text('杨记',58,43,66,28,'#fff2cc',kai);
  raised('黄焖鸡米饭',263,61,335,76,'#fff6e0',kai);
  raised('渔 粉',550,62,211,75,'#263652');
  for(const [i,s] of ['黄焖鸡米饭','粗粮渔粉'].entries()){
   const u=806+i*143;
   fill('#38759c',u-67,0,134,128);
   ctx.fillStyle='#bf773b';ctx.beginPath();ctx.ellipse(x+u,y+16,52,14,0,0,Math.PI*2);ctx.fill();
   [...s].forEach((ch,j)=>text(ch,u,41+j*18,92,17,'#ffde9d',kai));
  }
 }else if(id===qian){
  fill('#27252d',0,0,1024,128);
  ctx.fillStyle='#fff8dc';ctx.beginPath();ctx.arc(x+92,y+64,44,0,Math.PI*2);ctx.fill();
  text('牵 手 造 型',422,64,478,70,'#ffe09a',kai);
  fill('#38769d',735,0,152,128);
  text('♡',812,37,74,47,'#ffd9c5');text('牵 手',813,89,115,35,'#dc805d',kai);
  fill('#b54037',893,0,131,128);text('曹大夫眼镜',958,65,117,63,'#ffefe0');
 }else{
  fill('#55534e',0,0,1024,128);
  raised('北营',154,63,237,86,'#e65856');raised('麻辣烫',485,47,357,73,'#fcd165');
  text('炒菜　盖饭　罐罐面',481,103,353,26,'#fed677');
  fill('#a62c21',733,0,291,128);
  for(const [i,s] of ['财源滚滚','喜气盈门'].entries())
   [...s].forEach((ch,j)=>text(ch,804+i*144,17+j*31,99,27,'#ffce70',kai));
 }
 ctx.restore();
}

// Secondary shutters and windows in the unobstructed gaps in the street view.
// They share the atlas of the preceding bay and have no invented POI.
function sideWindow({box,sign,tex,round},kind){
 const u=6.45;
 box('#6d6760',u,3.611,.491,6.444,1.104,1.054);
 if(kind==='blind')box('#99948d',u,3.609,1.039,6.363,.98,.051);
 else sign(u,3.616,1.034,6.381,1.03,kind==='optics'?893:737,1020);
 tex('stone','#acaba1',u,.222,.638,6.402,.171,1.282);
 box('#746b65',u,1.637,.117,6.45,2.919,.235);
 const closed=kind!=='optics';
 if(closed){
  for(let i=0;i<24;i++)box(i%2?'#96968f':'#b3aea0',u,.398+i*.113,.283,4.699,.108,.107);
  box('#635e59',u,.364,.372,4.746,.073,.091);
  for(const k of [-1,1])box('#555651',u+k*2.42,1.612,.293,.106,2.699,.111);
  if(kind==='barber')for(let i=0;i<6;i++)box('#7e837f',u-.709+i*.31,.84,.684,.087,1.074,.091);
 }else{
  tex('glass','#839297',u,1.646,.288,4.729,2.58,.116);
  for(const k of [-1,1]){
   box('#5d443b',u+k*1.473,.915,.574,1.523,1.136,.652);
   for(let j=0;j<4;j++){
    box('#f4e6c9',u+k*1.473,1.169+j*.272,.661,1.456,.044,.533);
    for(let i=-2;i<=2;i++)round('#3d4445',u+k*1.473+i*.258,1.223+j*.272,.776,.189,.077,.127);
   }
   box('#494843',u+k*.702,1.569,.398,.058,2.465,.074);
   box('#b9a37c',u+k*.125,1.581,.444,.049,.516,.065);
  }
  box('#e0e0d3',u,2.807,.44,4.868,.152,.251);
 }
}

function supermarket({box,tex,round,sign}){
 for(const k of [-1,1]){
  for(let j=0;j<5;j++){
   const y=.481+j*.425;
   box('#827566',k*2.457,y,-3.671,.883,.049,4.965);
   for(let i=0;i<16;i++){
    const v=-1.413-i*.302;
    box(['#9e4734','#598566','#bd8b51','#d6c495','#7b503d'][(j+i)%5],k*2.433,y+.187,v,.596,.329,.241);
    box('#efe0ac',k*2.126,y+.241,v,.033,.086,.177);
   }
  }
  box('#826549',k*1.689,.866,-1.049,1.298,1.033,.572);
  tex('glass','#91a6a1',k*1.689,1.476,-1.052,1.272,.186,.562);
 }
 for(let j=0;j<2;j++)for(let i=0;i<8;i++){
  const u=-2.915+i*.221,v=.542+j*.324;
  round('#8cb0bc',u,.623,v,.219,.536,.219);
  round('#e5f2e7',u,.715,v,.226,.154,.225);
  round('#456c91',u,.928,v,.134,.073,.131);
 }
 for(let i=0;i<3;i++)for(let j=0;j<2+(i%2);j++){
  const u=1.474+i*.608,y=.557+j*.425;
  box(i===2?'#ad5539':'#b79865',u,y,.701,.594,.418,.628);
  box('#e6c595',u,y,1.028,.126,.404,.026);
 }
 for(let j=0;j<4;j++){
  const u=-1.93+j*1.291;
  box('#414848',u,1.531,-6.287,1.213,2.409,.667);
  tex('glass','#689190',u,1.53,-5.934,1.104,2.263,.046);
  for(let i=0;i<6;i++){
   box('#cccec4',u,.538+i*.338,-5.824,1.111,.035,.174);
   for(let m=-2;m<=2;m++)round(i%2?'#cec897':'#6d8b84',u+m*.195,.711+i*.338,-5.831,.151,.282,.137);
  }
 }
 return 160;
}

function restaurant(p,parts,ac){
 const {box,round,ball,tex,sign,at,solid}=parts;
 const stew=p.id===yang;
 for(const k of [-1,1]){
  sign(k*(stew?1.762:1.831),1.507,.315,stew?.481:.341,2.106,k<0?739:882,k<0?876:1019);
  if(!stew)tex('lamp','#fff0d8',k*2.134,1.525,.305,.064,2.404,.069);
 }
 if(stew){
  ac(-2.575,2.391,.486);ac(2.187,.691,.589);
  round('#d9a344',2.864,.583,.711,.396,.473,.415);
  round('#864f2e',2.864,.825,.711,.356,.037,.376);
  for(let j=0;j<4;j++)box(j%2?'#997350':'#ab7b52',-2.79+j*.183,1.111,.468,.171,1.532,.116);
  box('#af8654',-2.129,.617,.866,.706,.543,.428);
  box('#66605b',-2.582,1.712,.335,.098,.806,.107);
 }else{
  tex('lamp','#ffecd7',0,2.659,.302,4.34,.082,.063);
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){
   box('#bbb9a7',-2.622,.621+j*.622+i*.106,.227,.648,.014,.047);
   box('#bbb9a7',-2.887+i*.177,.788+j*.622,.227,.015,.348,.049);
  }
  for(let j=0;j<4;j++){
   box('#949b91',-2.524,.802+j*.356,-3.508,.655,.042,4.388);
   for(let i=0;i<11;i++){
    const v=-1.677-i*.372;
    box('#cfc9af',-2.525,.866+j*.356,v,.619,.112,.321);
    for(let m=0;m<3;m++)ball(['#6d8846','#dabf7a','#965843','#e4d6b4'][(i+j)%4],-2.722+m*.183,.96+j*.356,v,.242,.181,.218);
   }
  }
 }
 for(const k of stew?[-1,1]:[1])for(let j=0;j<2;j++){
  const u=k*2.038,v=-1.941-j*2.152;
  box('#945c3b',u,1.061,v,1.558,.086,1.022);
  for(const a of [-1,1]){
   box('#5f3930',u,.711,v+a*.74,1.347,.075,.382);
   for(const b of [-1,1]){
    box('#766656',u+a*.641,.682,v+b*.388,.078,.693,.074);
    box('#503734',u+b*.548,.495,v+a*.74,.078,.36,.259);
   }
   if(stew)box('#3a3130',u+a*.361,1.239,v,.181,.091,.144);
   box('#d29f62',u+.623+a*.019,1.121,v,.014,.021,.487);
  }
  round('#46332b',u,1.203,v,.611,.196,.619);
  round(stew?'#a5672e':'#a23f24',u,1.317,v,.568,.045,.561);
  for(let m=0;m<29;m++){
   const t=m*2.4,r=.229*Math.sqrt(m/29);
   const color=(stew?['#af602f','#dfad58','#c98a41','#587b35']:['#bb7960','#70944b','#e0b77f','#f1d1a4'])[m%4];
   const x=u+r*Math.cos(t),z=v+r*Math.sin(t);
   if(m%2)ball(color,x,1.369,z,.122,.083,.111);
   else solid.box(color,...at(x,1.364,z),.083,.063,.093,p.angle+t);
  }
  if(stew){
   round('#ddd0ac',u-.501,1.188,v-.074,.289,.159,.289);
   ball('#fff0d1',u-.501,1.273,v-.074,.266,.103,.269);
  }
 }
 box('#acaba3',0,.882,-6.028,4.039,1.103,.675);
 box('#d4cfc2',0,1.473,-6.029,4.179,.087,.749);
 for(let i=-5;i<=5;i++)round('#ebe0c8',i*.337,1.582,-5.91,.28,.125,.282);
 box('#7d7c74',0,2.695,-6.254,4.348,.47,.801);
 return stew?4:44;
}

function salon(p,{box,round,tex,ball,sign,at,solid},ac){
 for(const k of [-1,1]){
  ac(k*2.499,2.33,.437);
  for(let i=0;i<2;i++){
   const z=-1.864-i*2.438,u=k*1.8;
   box('#ebe0c9',k*2.864,1.925,z,.081,2.103,1.699);
   tex('glass','#8b9ea3',k*2.803,1.96,z,.054,1.864,1.489);
   for(const d of [-1,1])tex('lamp','#fffada',k*2.742,1.958,z+d*.757,.043,1.872,.052);
   box('#786451',k*2.631,1.118,z,.533,.076,1.667);
   for(let j=0;j<5;j++){
    const v=z-.557+j*.181;
    round(j%2?'#956d48':'#485654',k*2.592,1.285,v,.119,.262,.115);
    round('#dddace',k*2.593,1.438,v,.061,.078,.059);
   }
   round('#928f86',u,.406,z,.83,.161,.764);
   round('#706f6a',u,.658,z,.167,.381,.166);
   box('#242329',u,.904,z,.896,.162,.788);
   box('#302e33',u-k*.431,1.266,z,.204,.762,.779);
   ball('#212025',u-k*.446,1.655,z,.211,.248,.824);
   for(const d of [-1,1])box('#343136',u,1.12,z+d*.377,.698,.223,.098);
  }
 }
 // The blue interior wall and black backrest are visible in the close-up.
 box('#276998',0,2.097,-6.636,5.681,2.12,.053);
 sign(.541,2.046,-6.591,2.611,1.894,737,884);
 for(const k of [-1,1])solid.box('#e4e2c8',...at(-1.567,2.092+k*.508,-6.599),.118,1.407,.036,p.angle,0,k*.71);
 for(let i=0;i<10;i++)tex('lamp',i%2?'#bfc8ff':'#544bb7',2.047,.609+i*.154,.681,.347,.157,.328);
 for(const y of [.483,2.124])round('#a6adb0',2.047,y,.68,.388,.087,.391);
 return 4;
}

export function addEastRoom(p,parts,ac){
 if(p.id!==bei)sideWindow(parts,p.id===qian?'optics':p.id===peng?'barber':'blind');
 if(p.id===peng)return supermarket(parts);
 if(p.id===qian)return salon(p,parts,ac);
 return restaurant(p,parts,ac);
}
