import {clearanceRect} from './road-clearance.js';

const quan='B0FFICI54B',ramen='B0I25UGZSK',pot='B0LG4L8VJA',zeng='B0J6DHENFX';
export const noodleShops=[quan,ramen,pot,zeng];
export const isNoodleShop=id=>noodleShops.includes(id);

export function noodleArt(ctx,x,y,id){
 const draw=(col,u,v,w,h)=>{ctx.fillStyle=col;ctx.fillRect(x+u,y+v,w,h);};
 const title=(str,u,v,width,size,col,font='"Microsoft YaHei",sans-serif')=>{
  ctx.font='bold '+size+'px '+font;ctx.fillStyle=col;ctx.fillText(str,x+u,y+v,width);
 };
 const main=id===quan,bowl=id===zeng,shop=id===pot;
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 draw(main?'#913a36':bowl?'#1a75c4':shop?'#983242':'#f0e9dc',0,0,1024,128);
 if(main||id===ramen){
  for(let j=2;j<128;j+=11)draw(main?'#6b342a':'#c8c0b3',0,j,735,2);
 }
 if(shop){
  draw('#812637',12,10,711,108);
  ctx.strokeStyle='#dec297';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x+116,y+66,43,0,Math.PI*2);ctx.stroke();
  title('鲜',116,65,65,45,'#f2d395');title('李鲜生',394,55,423,77,'#f3dbb8','KaiTi,serif');
  title('堂食    零售    团购    外卖',389,106,366,18,'#efd7ba');
  [...'全场景火锅'].forEach((ch,i)=>title(ch,657,22+21*i,37,19,'#f4d6a3'));
 }else{
  const text=main?'权 明 碗 秃':bowl?'增 增 碗 秃':'拉 面 馆';
  const y=main?50:64;
  title(text,372,y+5,618,79,'#443636');
  title(text,368,y,618,79,main?'#ffcd3d':bowl?'#f7fbfc':'#ba3326');
  if(main)title('莜面　担担面　方便面麻辣',367,108,528,22,'#f3c549');
 }
 if(bowl){
  draw('#b52922',741,0,112,128);
  title('增增',797,34,101,45,'#ffe766');title('碗秃',797,92,101,45,'#ffe766');
  draw('#f0d6ad',854,0,170,128);draw('#a66545',857,2,163,5);
  title('增增碗秃',936,26,143,29,'#b43225','KaiTi,serif');
  title('平遥传统小吃',936,55,155,17,'#724329');
  for(let j=0;j<7;j++)draw('#986749',867,71+7*j,134-j%3*7,3);
 }else if(main){
  draw('#342630',740,0,284,128);title('权明碗秃',879,66,258,77,'#ff4832');
 }
 ctx.restore();
}

// A separate shutter bay visible between the salon and the next retailer.
// Its sign is derived from the shared photo, without adding a new map POI.
export function addShuguangClinicShutter(p,{box,tex,sign,at}){
 const u=-6.78;
 const [x,,z]=at(u,0,-3.75);
 tex('stone','#a6a196',u,2.148,-3.75,6.777,4.286,7.5);
 tex('roof','#adaba1',u,4.313,-3.75,6.777,.103,7.5);
 tex('paving','#aaa699',u,.077,.67,6.712,.119,1.329);
 box('#666b6b',u,3.866,.497,6.775,1.181,1.738);
 sign(u,3.875,1.38,6.58,1.051,745,1019);
 box('#464949',u,1.65,.063,4.962,3.128,.105);
 for(let j=0;j<32;j++)box(j%2?'#918d86':'#a7a29b',u,.374+j*.086,.176,4.771,.083,.119);
 for(const k of [-1,1]){
  box('#c4c1b5',u+k*2.424,1.651,.283,.113,2.972,.212);
  box('#a32e1c',u+k*1.951,2.196,.259,.168,.761,.031);
  for(let i=0;i<4;i++)box('#f8b265',u+k*1.951,1.943+i*.167,.281,.087,.071,.018);
 }
 box('#ded1bd',u,2.985,.717,5.023,.159,1.217);
 for(let j=-15;j<=15;j++)box('#e2cfb8',u+j*.162,2.887+(j%2)*.012,1.291,.167,.138,.071);
 box('#606868',u,1.767,-7.542,1.315,2.862,.095);
 return {id:'shuguang-clinic-shutter',name:'中医诊所 · 照片推测位置',x,z,w:6.4,d:7.5,base:p.base,height:4.447,
  ring:clearanceRect(x,z,6.64,7.74,p.angle),angle:p.angle,floors:1,levels:1,buildingType:'commercial',
  estimated:true,footprintEstimated:true,heightSource:'photo-context-approximation',confidence:.33};
}

// Short curved ribbons around a shallow metal bowl. All positions are local
// to the restaurant, so the same serving can be placed on either table.
function serveBowl(p,parts,x,z,y){
 const {round,ball,at,solid}=parts;
 round('#a7a49a',x,y+.026,z,.488,.046,.488);
 round('#cac8b7',x,y+.065,z,.556,.062,.556);
 round('#935425',x,y+.101,z,.518,.027,.518);
 for(let j=0;j<15;j++){
  const a=j*2.4,r=.126*Math.sqrt(j/15),h=y+.127+.005*(15-j);
  const cx=x+r*Math.cos(a),cz=z+r*Math.sin(a);
  const arc=1.033+(j%4)*.45,radius=.083+(j%3)*.021;
  const step=arc/6;
  for(let i=0;i<6;i++){
   const t=a+step*(i-2.5),xx=cx+radius*Math.cos(t),zz=cz+radius*Math.sin(t);
   solid.box(['#f4cf8a','#d29a55','#efc476'][j%3],...at(xx,h,zz),radius*step+.004,.016,.024,p.angle-t-Math.PI/2);
  }
 }
 for(let j=0;j<25;j++){
  const a=j*2.4,r=.177*Math.sqrt(j/25);
  ball(['#567633','#bd4332','#77442c','#da8e44'][j%4],x+Math.cos(a)*r,y+.199-j*.0015,z+Math.sin(a)*r,.036,.025,.022);
 }
 for(const k of [-1,1])solid.box('#ebcd99',...at(x+.381+k*.016,y+.013,z),.011,.012,.469,p.angle+.096);
}

export function addNoodleRoom(p,parts,fan){
 const {box,tex,round,ball,at,solid,sign}=parts;
 const wide=p.id===quan,noodles=p.id===ramen,red=p.id===pot,bowl=p.id===zeng;
 const steel='#8c9493',cream='#e5dac2',wood='#785138',dark='#383932';
 if(wide){
  fan(-2.764,1.899,.576,1.081);
  box('#c5c3b9',-2.411,2.511,.551,1.652,.364,.547);
  box('#ded6c4',-1.679,2.351,.467,.263,.559,.42);
  box('#4f2f2a',0,2.648,.376,1.678,.364,.167);
  sign(0,2.649,.466,1.617,.329,743,1021);
  box('#a4412d',0,.137,.485,1.856,.029,.806);
  for(const k of [-1,1]){
   box('#d29a3e',k*1.61,1.662,.213,1.27,.059,.031);
   box('#cc942e',k*1.61,.645,.211,.947,.332,.034);
   for(let i=-2;i<=2;i++)box('#502f26',k*1.61+i*.132,.648,.236,.071,.119,.019);
  }
  round(cream,1.612,.385,.591,.472,.478,.467);
  round('#969589',1.612,.639,.591,.491,.046,.493);
  for(let i=0;i<3;i++){
   box(i%2?'#b43628':'#a76b38',2.223,.27+i*.254,.648,.555,.241,.49);
   box('#efe1b1',2.226,.274+i*.254,.896,.27,.109,.029);
  }
  round('#e1d9c0',-1.837,.421,.554,.304,.549,.301);
  round('#b4a780',-1.837,.709,.554,.126,.061,.129);
 }else if(noodles){
  // Draw back the blue insulated curtain so the player can enter.
  for(const k of [-1,1]){
   for(let i=0;i<9;i++){
    const u=k*(1.015+i*.144);
    box(i%2?'#225693':'#295c9b',u,1.358,.137+.041*(i%2),.149,2.201,.082);
   }
   box('#aa393e',k*.964,1.356,.206,.041,2.204,.073);
   for(let row=0;row<4;row++)for(let j=0;j<2;j++){
    const x=k*(1.712+j*.304),y=.556+row*.483;
    box(['#3184ac','#dca745','#936039','#608b6c'][(row+j)%4],x,y,.279,.301,.473,.029);
    for(const dy of [-.071,.068])box(cream,x,y+dy,.298,.165,.029,.014);
   }
  }
  fan(2.793,2.498,.546,.969);
  // Hinged green refuse bin with rear wheels and raised handle.
  box('#357354',2.64,.637,.783,.582,.897,.57);
  box('#327655',2.64,1.099,.783,.641,.078,.651);
  box('#285f44',2.64,1.148,.538,.438,.063,.065);
  for(const k of [-1,1])ball('#393d39',2.64+k*.267,.159,.579,.119,.189,.187);
  box('#e6eadc',2.64,.808,1.081,.124,.119,.021);
 }else if(red){
  fan(-2.811,2.338,.574,.921);
  for(let i=0;i<6;i++){
   const k=i<3?-1:1,y=.413+(i%3)*.45;
   box('#a47b56',k*1.798,y,-.454,.773,.432,.712);
   box('#c9ac82',k*1.798,y,-.086,.098,.429,.031);
   box('#eadcc4',k*1.961,y+.041,-.072,.175,.135,.031);
  }
  solid.box('#488275',...at(-2.079,1.041,.321),.041,1.788,.041,p.angle,0,.207);
  box('#764649',-1.894,.236,.328,.48,.092,.178);
 }else{
  for(const k of [-1,1]){
   fan(k*2.838,2.233,.604,.921);
   sign(k*1.686,.837,.211,.923,1.148,744,849);
  }
  box('#ab5341',0,.135,.478,1.794,.029,.774);
  box('#676a68',0,4.56,.776,.094,.373,.073);
  tex('lamp','#e5d8bc',0,4.711,.821,.524,.241,.136);
 }
 if(red){
  // Estimate a prep counter and a pair of cold cases behind the cartons.
  for(const k of [-1,1]){
   for(const z of [-2.51,-4.995]){
    box('#dcd7c8',k*2.414,.814,z,1.072,1.271,2.213);
    tex('glass','#85a2a1',k*2.414,1.451,z,1.011,.058,2.159);
    for(let i=0;i<3;i++)box('#6c7672',k*1.858,.613+i*.122,z,.052,.047,1.629);
   }
  }
  box(wood,0,.707,-6.688,4.452,1.097,.795);
  for(let j=-3;j<=3;j++)round(j%2?'#ba5133':'#8c3126',j*.616,1.446,-6.668,.394,.365,.394);
  return 6;
 }
 if(bowl){
  // Wall mosaic, a red drinks fridge, menu and small round stools.
  for(const k of [-1,1]){
   tex('paving','#92a19d',k*2.996,1.674,-3.762,.069,2.972,7.153);
   for(let j=-2;j<=2;j++)box('#7c8a88',k*2.936,1.714+j*.517,-3.766,.022,.018,7.1);
   for(let j=0;j<14;j++)box('#7c8a88',k*2.934,1.735,-.417-j*.51,.021,2.876,.018);
  }
  box('#82583e',0,2.221,-7.159,3.201,1.356,.14);
  sign(0,2.221,-7.075,3.112,1.279,857,1021);
  box('#ae2f23',-2.12,1.417,-6.514,1.063,2.466,.984);
  box('#475450',-2.12,1.284,-6.007,.896,1.951,.031);
  for(let j=0;j<4;j++){
   box(cream,-2.12,.402+j*.448,-5.964,.895,.041,.19);
   for(let i=-2;i<=2;i++)round(['#94332a','#799174','#dad6ac'][j%3],-2.12+i*.165,.593+j*.448,-5.901,.127,.32,.123);
  }
  box('#e7ccc2',-2.12,2.454,-6.009,.613,.068,.033);
 }else{
  box('#82654f',0,.773,-6.79,5.342,1.224,.862);
  box(cream,0,1.405,-6.781,5.415,.065,.921);
  for(let i=-5;i<=5;i++){
   round(cream,i*.444,1.493,-6.691,.252,.114,.249);
   box('#6d5a47',i*.444,2.305,-7.198,.393,1.262,.083);
   for(let j=-2;j<=2;j++)box('#d8be81',i*.444,2.309+j*.208,-7.147,.096,.116,.023);
  }
 }
 for(const k of [-1,1])for(let j=0;j<2;j++){
  const x=k*2.039,z=-1.997-j*2.212;
  tex('stone',bowl?'#8d8771':noodles?'#cbbfa5':'#92623e',x,.954,z,1.651,.084,1.111);
  for(const m of [-1,1]){
   for(const side of [-1,1])box(dark,x+m*.694,.55,z+side*.438,.076,.757,.082);
   for(const dx of [-.427,.427]){
    round(dark,x+dx,.374,z+m*.781,.093,.394,.092);
    round(wood,x+dx,.602,z+m*.781,.417,.076,.416);
   }
  }
  round(wood,x+k*.653,1.123,z-.374,.148,.247,.148);
  for(let i=-3;i<=3;i++)round('#d7bc7f',x+k*.653+i*.016,1.313,z-.372+.03*Math.cos(i),.012,.226,.011);
  if(j===0&&((wide&&k>0)||(bowl&&k<0)))serveBowl(p,parts,x,z,.999);
  else if(noodles){
   round(cream,x,1.062,z,.581,.133,.572);
   round('#994429',x,1.131,z,.54,.024,.541);
   for(let i=0;i<31;i++){
    const xx=x+.213*Math.cos(i*2.42)*Math.sqrt(i/31),zz=z+.213*Math.sin(i*2.42)*Math.sqrt(i/31);
    solid.box(k>0?'#526432':i%3?'#b7743b':'#6d862c',...at(xx,1.173+i%3*.013,zz),.128,.041,.048,p.angle+i);
   }
  }else round('#e8e1cc',x,1.068,z,.179,.14,.179);
 }
 if(bowl){
  for(const k of [-1,1]){
   round('#393832',k*1.208,.399,-3.128,.324,.442,.324);
   round('#1a211f',k*1.208,.621,-3.128,.281,.018,.28);
  }
 }
 return 4;
}
