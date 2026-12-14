import {addLiuxiCorner,addLiuxiLane} from './liuxi-corner.js';
import {addClinicBay,addDryingRackBay} from './liuxi-clinic.js';
import {addParkedScooters} from './street-scooters.js';
import {clearanceRect} from './road-clearance.js';
import {schoolClearance,schoolSites,schoolWorld} from './school-sites-data.js';
import {gutaoShops} from './gutao-shops-data.js';

const liuxiSite=schoolSites.find(s=>s.id==='gutao');
const liuxiFront=liuxiSite.buildings.find(b=>b.id==='gutao-retail-east');
const liuxiIds=['B0H1JHPQU3','B0FFL2D7O8','B0H3AUCZZG'];
export const liuxiStops=liuxiIds.map((id,i)=>{
 const q=gutaoShops.find(shop=>shop.id===id),v=liuxiFront.v+liuxiFront.d/2;
 const point=(u,h,offset)=>{const [x,z]=schoolWorld(liuxiSite,u,v+offset);return [x,h,z];};
 return {id:'liuxi-'+id,name:'柳西商铺 · '+q.name,keywords:'柳根西路 古陶一中 '+(i===2?'金牌亚洲瓷砖 金牌亚洲陶瓷 欧福莱 喜鼎 店内':'橱窗 门面'),
  address:'高德照片参考 · 分铺和店内尺度为估计',
  eye:point(q.u+(i===0?3:i===2?2:0),2.1,i===0?10:i===1?7:14),
  target:point(q.u+(i===0?3:i===2?1:0),i===2?3.9:2.3,0)};
});
for(const [id,offset,subject] of [['B0FFL2D7O8',-.72,'甜品店吊灯与吧台'],['B0H3AUCZZG',3.2,'陶瓷展厅接待台']]){
 const shop=gutaoShops.find(s=>s.id===id),v=liuxiFront.v+liuxiFront.d/2;
 const [x,z]=schoolWorld(liuxiSite,shop.u+offset,v+1.8),[tx,tz]=schoolWorld(liuxiSite,shop.u+(offset<0?1.2:offset),v-3);
 liuxiStops.push({name:'柳西商铺 · '+subject,keywords:shop.name+' 店内 室内 近景',address:'入口可见范围 · 橱窗陈设含估计',eye:[x,1.84,z],target:[tx,1.68,tz]});
}

const adjacentIds=['B0LKZADXGY','B0MAJC35C7','B0K3MZSSAW'];
for(const [i,id] of adjacentIds.entries()){
 const q=gutaoShops.find(s=>s.id===id),v=liuxiFront.v+liuxiFront.d/2;
 const view=(u,h,d)=>{const [x,z]=schoolWorld(liuxiSite,u,v+d);return [x,h,z];};
 liuxiStops.push({id:'liuxi-'+id,name:'柳西商铺 · '+q.name,keywords:['榴莲专卖','贵金属交易中心','柳西商铺209号'][i],
  address:'高德实拍参考 · 铺宽与陈设为估计',eye:view(q.u+(i===1?1:0),2.04,i===0?11:9),target:view(q.u,i===0?4:3,0)});
 if(i===2)liuxiStops.push({name:'柳西商铺 · 鲸鱼财税前厅',keywords:'办公室 店内',address:q.address,eye:view(q.u-.27,1.83,.07),target:view(q.u+.12,1.51,-3.4)});
}

const clinic=gutaoShops.find(s=>s.id==='B0MAU1UW7H'),taxOffice=gutaoShops.find(s=>s.id==='B0K3MZSSAW');
const westEdge=taxOffice.u+taxOffice.w/2,eastEdge=clinic.u-clinic.w/2;
for(const [name,eye,target] of [
 ['道虎壁王氏妇科',[.4,2.1,12.6],[0,4.87,0]],
 ['彩绘檐廊与宫灯',[-3,1.7,5.85],[.11,3.3,.69]],
 ['木药柜与戥秤',[1.62,1.72,-.86],[.84,1.46,-3.15]],
 ['沿街晾晒架',[-5.01,1.66,6.52],[-6.1,1.76,1.1]]
]){
 const point=([u,h,d])=>{const [x,z]=schoolWorld(liuxiSite,clinic.u+u,liuxiFront.v+liuxiFront.d/2+d);return [x,h,z];};
 liuxiStops.push({name:'柳西商铺 · '+name,keywords:'古陶一中 柳西商铺205 王氏妇科 药铺 晾衣架',eye:point(eye),target:point(target),
  address:'高德照片参考 · 室内楼层、布置与门面尺度含推测'});
}

{
 const point=(u,h,v)=>{const [x,z]=schoolWorld(liuxiSite,u,v);return [x,h,z];};
 liuxiStops.push({name:'柳西商铺 · 东侧街角绿地',keywords:'分类垃圾桶 休息椅 花池',address:'空地补景 · 布置为推测',
  eye:point(285.1,2,81.4),target:point(295,1.71,71.9)});
}

for(const [name,eye,target] of [
 ['九福饭庄',[132.5,1.93,84.1],[134,3.48,73]],
 ['九福饭庄 · 靠窗饭桌',[134.08,2.371,71.16],[135.35,1.415,70.73]],
 ['大卫美术教育',[149.55,1.79,81],[150,3,73]],
 ['爱麻仕 · 一幼路口',[164.87,2.08,82.66],[172.07,4.39,72.17]],
 ['柳西街巷',[165.88,1.84,78.65],[166.59,1.63,60]]
]){
 const point=([u,h,v])=>{const [x,z]=schoolWorld(liuxiSite,u,v);return [x,h,z];};
 liuxiStops.push({name:'柳西商铺 · '+name,keywords:'柳根西街 古陶一中 一幼路口 柳西门面111号',address:'街巷宽度、陈设位置含估计',eye:point(eye),target:point(target)});
}

// Fill the narrow, unoccupied strip east of the retail block. The street edge
// is surveyed, the planting and furniture arrangement is illustrative.
function eastGarden(site,surfaces,report){
 const trees=[],bins=[],benches=[];
 const box=(c,u,h,v,a,b,d)=>site.box(c,u,site.ground(u,v)+h,v,a,b,d);
 const clear=(u,v,w,d)=>schoolClearance.clear(clearanceRect(u,v,w,d).map(p=>schoolWorld(liuxiSite,...p)));
 for(let u=278;u<=324;u+=2)for(let v=54;v<=86;v+=2){
  if(!clear(u,v,2,2))continue;
  const path=u<287||u>321||Math.abs(u-305)<3||v<57||v>73||Math.abs(v-65)<2;
  surfaces.polygon(clearanceRect(u,v,2,2),path?v<75?'#949693':'#a6a7a2':'#708152',.239,path?'paving':'grass');
 }
 for(const u of [295,313])for(const v of [60,70]){
  if(!clear(u,v,16,6))continue;
  for(const s of [-1,1]){
   box('#848784',u,.327,v+s*2.887,15.96,.199,.194);
   box('#858883',u+s*7.9,.327,v,.19,.199,5.74);
  }
  for(let i=-3;i<=3;i++)box('#505952',u+2*i,.431,v+2.887,.014,.008,.195);
  for(const k of [-1,0,1]){
   const x=u+k*5.22,z=v+.59*Math.cos(u*k+v);
   site.trees.tree({x,z,height:5.5+Math.sin(x)*1.39,crown:4.1,base:.26});
   trees.push([x,z]);
  }
  for(let i=0;i<12;i++){
   const x=u-7.1+1.28*i;
   site.trees.shrub(x,v+1.92,1.23,.7+.175*Math.sin(x*5),.258);
   for(let j=0;j<3;j++)site.part('globe',['#c08b48','#ba5c50','#eadbbb'][(i+j)%3],x+.32*(j-1),site.ground(x,v)+.946+.15*Math.cos(i+j),v+2.11,.155,.143,.167);
  }
 }
 for(const u of [291,299,308,317]){
  if(!clear(u,73.77,2.5,1.32))continue;
  benches.push([u,73.77]);
  for(const s of [-1,1]){
   box('#384440',u+s*.898,.484,73.739,.088,.479,.5);
   box('#384440',u+s*.898,.88,73.51,.088,.65,.069);
  }
  for(let k=0;k<4;k++)box('#986746',u,.721,73.53+k*.134,2.18,.063,.117);
  for(let k=0;k<3;k++)box('#8c5f45',u,.9+.124*k,73.58,2.18,.102,.062);
 }
 for(const u of [288,320]){
  const v=73.88;
  if(!clear(u,v,1.66,1.02))continue;
  bins.push([u,v]);
  box('#454d48',u,.341,v,1.4,.17,.69);
  box('#404946',u,1.432,v,1.45,.114,.8);
  for(const k of [-1,0,1])box('#41443e',u+.66*k,.91,v,.064,1.07,.61);
  for(const s of [-1,1]){
   const color=s<0?'#2e6480':'#595955',x=u+s*.337;
   box(color,x,.91,v,.593,.965,.576);
   box('#1d2425',x,1.223,v+.294,.46,.172,.024);
   site.sign(s<0?'可回收物':'其他垃圾',x,site.ground(x,v)+.965,v+.301,.515,.205,0,color,'#f6efe1');
   box('#b3b7a4',x,.593,v+.302,.189,.02,.014);
  }
 }
 report.eastGarden={trees,bins,benches,estimated:true};
}

// The shared storefront photo shows a single continuous paved forecourt.
export function addLiuxiPaving(site,b,surfaces,report){
 eastGarden(site,surfaces,report);
 addLiuxiLane(site,liuxiSite,surfaces,report);
 const front=b.v+b.d/2,bikes=[];
 const parking=new Map([
  [liuxiIds[0],[-3.3,3.5]],[liuxiIds[1],[-3,2.8]],[liuxiIds[2],[-6.6,-5.5,-4.1,-1.3,7.4]],
  [adjacentIds[0],[3.1]],[adjacentIds[1],[-1.52,2.21]],[taxOffice.id,[2.2,3.32,5.92,7.04]]
 ]);
 for(let u=128;u<278;u+=2){
  for(let d=0;d<14;d+=2){
   const ring=clearanceRect(u,front+d+1,2,2);
   if(!schoolClearance.clear(ring.map(a=>schoolWorld(liuxiSite,...a))))break;
   surfaces.polygon(ring,d<6?'#aeaea7':'#999c97',.239,'paving');
  }
 }
 for(const [id,spaces] of parking){
  const q=gutaoShops.find(s=>s.id===id);
  for(const offset of spaces){
   const u=q.u+offset,v=front+3.47;
   if(!schoolClearance.clear(clearanceRect(u,v,1.08,2.2).map(a=>schoolWorld(liuxiSite,...a))))continue;
   bikes.push({u,v,side:'柳根西路 · 柳西商铺',angle:Math.PI+.21*Math.sin(u*4)});
   for(const side of [-1,1])site.box('#e4e0cc',u+.49*side,.253,v,.052,.017,2.12);
   site.box('#e4e0cc',u,.253,v+1.04,1,.016,.051);
  }
  for(let k=-3;k<=3;k++)site.box('#515856',q.u+k*.095,.251,front+5.56,.044,.02,.31);
 }
 addParkedScooters(site.root,bikes,()=>.25);
 report.scooters=bikes;
}

// These three frontages share a sightline in the jewellery shop's photos.
// The tax office's own photos also show its stairs and long two-sided desk.
function addAdjacentShop(site,host,q,report){
 const fruit=q.id===adjacentIds[0],gold=q.id===adjacentIds[1];
 const x=q.u,w=q.w-.06,v=host.v+host.d/2,y=host.base,door=fruit?1.58:0;
 const box=(col,u,h,d,a,b,c,angle=0)=>site.box(col,x+u,y+h,v+d,a,b,c,angle);
 const globe=(col,u,h,d,a,b,c)=>site.part('globe',col,x+u,y+h,v+d,a,b,c);
 const sign=(text,u,h,d,a,b,bg,ink)=>site.sign(text,x+u,y+h,v+d,a,b,0,bg,ink);
 const edge=fruit?'#7a961b':gold?'#947140':q.tone,stone=fruit?q.tone:gold?'#d1bb89':'#bfb4a5';
 const bg=fruit||gold?q.tone:'#f0f0ec',ink=fruit||gold?'#fffdf0':q.tone;
 report.named.push({...q,building:'gutao-retail-east',front:v,door:x+door,display:x-w*.24,photoChecked:'2026-12-14',recess:gold?0:4.6});
 for(let i=0;i<3;i++){
  box('#666661',0,.085+.08*i,1.48-.36*i,w,.14,.38);
  box('#959491',0,.15+.08*i,1.66-.36*i,w,.016,.045);
 }
 box(edge,0,3.66,.59,w,1.49,.77);
 const label=sign(q.name,0,3.66,.99,w-.16,1.33,bg,ink);
 const ctx=label.material.map.image.getContext('2d');
 ctx.fillStyle=bg;ctx.fillRect(0,0,1024,192);
 ctx.fillStyle=ink;
 const lettering=(str,center,h,step,size)=>{
  ctx.font='bold '+size+'px "Microsoft YaHei",sans-serif';
  Array.from(str).forEach((char,j)=>ctx.fillText(char,center+(j-(str.length-1)/2)*step,h));
 };
 lettering(q.name,gold?512:585,fruit||gold?99:68,fruit?164:179,fruit?113:116);
 if(fruit){
  ctx.beginPath();ctx.moveTo(59,39);ctx.lineTo(103,61);ctx.lineTo(151,61);ctx.lineTo(190,39);
  ctx.lineTo(186,109);ctx.bezierCurveTo(180,163,72,163,63,109);ctx.closePath();ctx.fill();
  ctx.fillStyle='#5e7029';ctx.fillRect(92,88,10,14);ctx.fillRect(145,88,10,14);
  ctx.beginPath();ctx.moveTo(114,111);ctx.lineTo(134,111);ctx.lineTo(124,122);ctx.fill();
 }else if(!gold){
  lettering('一站式企业财税服务平台',583,157,67,46);
  ctx.lineWidth=9;ctx.strokeStyle=ink;
  for(let i=0;i<3;i++){
   ctx.beginPath();ctx.moveTo(42,78+i*24);ctx.bezierCurveTo(91,30+i*24,129,119+i*24,193,65+i*24);ctx.stroke();
  }
 }
 label.name='古陶商铺门头-'+q.id;label.userData.poi=q.id;
 box(stone,0,2.78,.37,w,.39,.59);
 for(const s of [-1,1]){
  box(stone,s*(w/2-.235),1.48,.27,.47,2.96,.59);
  box('#33383a',door+s*.91,1.47,.38,.072,2.39,.11);
  box('#c3c6bd',door+s*.095,1.51,.51,.037,.84,.056);
  box('#c3c6bd',door+s*.087,1.45,.43,.022,2.3,.04);
  box('#a2a398',s*(w/2-.26),2.89,.77,.13,.16,.16);
  box('#f8f4df',s*(w/2-.26),2.79,.77,.13,.04,.15);
 }
 box('#33383a',door,2.61,.38,1.85,.1,.12);
 for(const h of [5.27,8.55]){
  box(fruit?'#83933c':'#694f41',0,h,.27,w,1.91,.23);
  for(const s of [-1,1]){
   site.glass('#566264',x+s*w*.214,y+h,v+.42,w*.40,1.54,.08);
   box('#898a83',s*w*.214,h,.48,.035,1.54,.055);
   box('#898a83',s*w*.214,h+.51,.48,w*.4,.044,.055);
   for(let n=0;n<9;n++)box('#6e706b',s*w*.362,h-.63+.119*n,.5,.38,.067,.08);
  }
 }
 if(gold){
  sign('贵金属 交易中心',0,6.95,.57,w,1.25,'#e4d5ad','#33332b');
  for(const h of [4.71,8.24]){
   box('#cfcebe',-1.81,h,.63,.95,.61,.52);
   globe('#333b3b',-1.9,h,.914,.54,.54,.05);
   for(let n=0;n<7;n++)box('#8e958f',-1.9,h+.067*(n-3),.949,.42,.021,.03);
  }
  box('#222b29',0,1.45,.2,w-.75,2.39,.17);
  for(let i=0;i<5;i++)box('#dfd3b9',0,2.66+i*.051,.69,w-.85,.039,.07);
  for(const s of [-1,1])for(let n=0;n<3;n++){
   const u=s*(1.12+n*.51),d=1.04+.14*(n%2);
   for(const k of [-1,1]){
    site.part('box','#352f26',x+u+k*.133,y+.79,v+d,.035,1.23,.04,0,0,k*.23);
    globe('#a22130',u+k*.146,1.12,d+.21,.24,.29,.16);
    box('#8f2531',u+k*.102,.87,d+.19,.095,.51,.021);
   }
   globe('#871e2b',u,1.35,d,.53,.58,.52);
   for(let j=0;j<9;j++)globe(j%2?'#b9581b':'#db8323',u+.207*Math.sin(j*2.4),1.61+.09*Math.cos(j),d+.19*Math.cos(j*2.4),.129,.21,.125);
  }
  for(let n=0;n<44;n++)box(n%3?'#a84639':'#d6924e',3.14*Math.sin(n*7.9),.071,4.6+2.14*Math.cos(n*1.03),.065,.012,.037,n);
  return true;
 }
 box('#d4d2c9',0,1.66,-4.5,w-.65,2.8,.13);
 box('#eeeeea',0,2.96,-2,w-.49,.085,5);
 box(fruit?'#b7b3a6':'#898987',0,.26,-1.93,w-.5,.09,5.05);
 for(const s of [-1,1])box('#dbd8cd',s*(w/2-.42),1.64,-2.22,.12,2.78,4.58);
 if(fruit){
  sign('榴 莲 专 卖',0,6.95,.58,w,1.44,q.tone,ink);
  for(const s of [-1,1])box(edge,s*(w/2-.218),7.01,.45,.43,5.24,.3);
  box(edge,0,9.61,.41,w,.42,.43);
  box(q.tone,0,1.54,.42,.56,2.74,.28);
  box(edge,0,2.79,.72,w-.59,.19,.2);
  box('#876340',-1.69,.98,-1.67,1.43,.12,1.05);
  for(const s of [-1,1]){
   const u=-1.69+s*.99;
   box('#846347',u,.75,-1.64,.49,.095,.57);
   box('#947351',u+.22*s,1.11,-1.64,.069,.77,.55);
   for(const k of [-1,1]){
    box('#75563b',u+k*.2,.52,-1.64,.06,.41,.49);
    box('#735638',-1.69+s*.62,.61,-1.67+k*.45,.085,.68,.08);
   }
  }
  for(let n=0;n<4;n++)globe('#938540',-2.1+n*.27,1.18,-1.63+.165*Math.sin(n*3.3),.29,.32,.23);
 }else{
  sign('公司注册   记账代理   财务咨询',0,7.24,.58,w,.66,q.tone,'#f6f5eb');
  sign('工商变更   税务筹划   社保办理',0,6.62,.58,w,.60,q.tone,'#f6f5eb');
  sign('鲸鱼财税',.54,2.07,-4.4,2.21,.72,'#dbdad2','#324674');
  for(let i=0;i<8;i++)box('#313535',-1.34,.37+i*.144,-2.21-i*.28,1.22,.16,.29);
  box('#454344',-1.34,2.06,-4.4,1.22,1.42,.055);
  box('#e1d6bf',.25,1.06,-2.19,1.36,.09,2.95);
  for(const s of [-1,1]){
   for(const d of [-1.16,-2.11,-3.1]){
    const u=.25+s*.99;
    box('#313535',u,.69,d,.54,.098,.59);
    box('#292e2c',u+s*.25,1.01,d,.083,.68,.54);
    box('#454749',.25+s*.22,1.46,d,.085,.43,.61);
    box('#676762',.25+s*.22,1.18,d,.071,.24,.098);
    for(const k of [-1,1])box('#aaa99e',u+k*.2,.48,d,.034,.4,.5);
   }
   box('#deddd5',.25+s*.58,.7,-2.19,.077,.7,2.84);
   box('#645747',s*1.51,.51,-.29,.41,.44,.41);
   for(let n=0;n<5;n++)globe('#48613a',s*1.51+.1*Math.cos(n),.77+n*.239,-.29,.52,.48,.51);
  }
  for(let n=0;n<17;n++)box('#707472',0,.308,-.25-.25*n,w-.94,.005,.015);
  for(const d of [-.94,-2.56]){
   box('#66614d',.25,1.19,d,.17,.18,.15);
   for(let k=0;k<6;k++)globe(k%2?'#5f7533':'#3e582f',.25+.07*Math.cos(k),1.32+k*.025,d+.083*Math.sin(k),.12,.18,.13);
  }
  for(const s of [-1,1]){
   box('#e4dcca',s*1.47,2.83,-2.12,.95,.17,4.28);
   box('#686967',s*.93,2.93,-2.12,.042,.04,4.28);
   for(const d of [-1.14,-2.82]){
    box('#363f40',.25+s*.445,1.128,d,.184,.035,.49);
    box('#e6e2d8',.25+s*.46,1.134,d-.42,.3,.043,.27,.1*s);
   }
  }
  box('#fffae6',.25,2.89,-2.19,.47,.04,2.1);
 }
 return true;
}

// Exposed reception and display areas only. Shop depths are not floor plans.
export function addLiuxiFront(site,host,q,report){
 if(addLiuxiCorner(site,host,q,report))return true;
 if(q.id===clinic.id)return addClinicBay(site,host,q,report);
 // Only the gap visible between these two identified fronts. No invented map ID.
 if(!q.id&&host.id===liuxiSite.id+'-'+liuxiFront.id&&q.u>westEdge&&q.u<eastEdge)
  return addDryingRackBay(site,host,westEdge,eastEdge,report);
 if(adjacentIds.includes(q.id))return addAdjacentShop(site,host,q,report);
 const i=liuxiIds.indexOf(q.id);if(i<0)return false;
 const x=q.u,w=q.w-.2,y=host.base,v=host.v+host.d/2;
 const box=(color,u,h,d,a,b,c,angle=0)=>site.box(color,x+u,y+h,v+d,a,b,c,angle);
 const sign=(txt,u,h,d,width,height,bg,fg)=>site.sign(txt,x+u,y+h,v+d,width,height,0,bg,fg);
 const label=sign(q.name,0,i===2?3.41:3.62,.86,w-.28,i===2?.77:1.24,q.tone,i===0?'#17649c':i===1?'#987437':'#ede6d6');
 label.name='古陶商铺门头-'+q.id;label.userData.poi=q.id;
 const door=i===2?3.2:0;
 report.named.push({...q,building:'gutao-retail-east',front:v,door:x+door,display:x-w*.24,photoChecked:'2026-12-14',recess:i?4.6:0});
 box(q.tone,0,3.55,.55,w,1.35,.53);
 for(const side of [-1,1])box('#c6baa7',side*(w/2-.18),1.54,.26,.36,3.1,.57);
 // Three low steps and a continuous brass-coloured nosing.
 for(let n=0;n<3;n++){
  box(i===1?'#d0c0ad':'#6a6a60',0,.1+n*.08,1.35-n*.34,w-.1,.11,.38);
  box(i===1?'#996943':'#97988e',0,.145+n*.08,1.53-n*.34,w-.08,.026,.04);
 }
 if(i===0){
  box('#303839',0,1.55,.22,w-.45,2.82,.21);
  for(const side of [-1,1]){
   box('#465655',side*2.6,1.52,.39,2.42,2.5,.08);
   for(let n=0;n<5;n++)box(['#a93936','#dfdfd4','#2666a1','#d9dfd7','#c7c8bc'][n],side*(w/2-.46),.52+n*.493,.51,.78,.49,.19);
   for(const dx of [1.46,3.86])box('#98a19d',side*dx,1.56,.53,.078,2.58,.08);
   box('#c4b9a6',side*1.21,1.48,.66,.054,1.89,.064);
   box('#959f9c',side*1.19,.64,.59,.07,.05,.19);
   box('#959f9c',side*1.19,2.36,.59,.07,.05,.19);
   box('#d09b27',side*2.07,2.82,.55,2.78,.35,.22);
  }
  sign('验光配镜',-2.63,1.95,.58,1.58,.47,'#293c3b','#efeada');
  sign('眼镜  ·  镜片',2.6,1.33,.58,1.87,.38,'#304342','#e6ebe6');
  sign('开门大吉',0,2.79,.71,1.56,.37,'#9b342b','#ffe4a8');
  for(const side of [-1,1])for(let j=0;j<16;j++){
   const t=j*Math.PI/8;
   box('#e4e8de',2.6+side*.43+.41*Math.cos(t),1.95+.31*Math.sin(t),.57,.095,.095,.035);
  }
  return true;
 }
 const wall=i===1?'#d9d2c9':'#e4e1d9';
 box(wall,0,1.6,-4.5,w-.58,2.97,.13);
 box('#e3dfd5',0,2.995,-1.98,w-.24,.075,5.1);
 box('#ded8cb',0,.217,-1.95,w-.57,.083,5.08);
 for(const side of [-1,1])box(wall,side*(w/2-.38),1.59,-2.2,.09,2.9,4.5);
 for(let k=-4;k<=0;k++)box('#b6b0a5',0,.261,k,w-.75,.004,.013);
 for(let n=-Math.floor(w/2)+1;n<w/2-.45;n++)box('#b6b0a5',n,.262,-2,.013,.004,4.5);
 if(i===1){
  // White projecting portal with a warm inset and charcoal metal French doors.
  for(const side of [-1,1]){
   box('#505650',side*2.84,1.67,.19,1.43,2.96,.29);
   box('#faf7ee',side*2.06,1.61,.58,.25,2.83,.7);
   box('#b98a53',side*1.77,1.62,.26,.37,2.67,.86);
   box('#272e2b',side*1.56,1.56,-.16,.09,2.54,.13);
  }
  box('#f6f2eb',0,2.95,.49,4.32,.19,.69);
  box('#413531',0,2.77,-.09,3.18,.17,.15);
  box('#a27d53',2.42,1.24,-2.36,.89,.12,3.09);
  for(let k=0;k<4;k++){
   const d=-1.06-k*.84;
   box('#514d45',2.14,2.68,d,.022,.53,.022);
   site.part('stem',['#b7802e','#48674b','#5b5168','#8a4941'][k],x+2.14,y+2.36,v+d,.39,.21,.39);
   box('#ffda89',2.14,2.25,d,.25,.04,.25);
   box('#765141',1.66,.79,d,.41,.09,.43);
   for(const side of [-1,1])box('#805e41',1.66+side*.154,.51,d,.042,.5,.34);
  }
  box('#e6e2d9',-2.1,.79,-2.29,1.65,1.07,2.65);
  box('#bea279',-2.1,1.36,-2.29,1.77,.09,2.76);
  for(let n=0;n<3;n++){
   const d=-1.26-.78*n;
   site.part('stem','#efdfc6',x-1.99,y+1.44,v+d,.58,.035,.58);
   site.part('stem',['#9e573f','#dfb482','#b86d66'][n],x-1.99,y+1.55,v+d,.47,.19,.47);
   site.part('stem','#f0dbbd',x-1.99,y+1.67,v+d,.48,.055,.48);
   for(let j=0;j<5;j++)site.part('globe','#af3632',x-1.99+.15*Math.sin(j*1.257),y+1.73,v+d+.15*Math.cos(j*1.257),.079,.082,.079);
  }
  for(const d of [-1.04,-3.48])box('#554a41',-1.29,1.66,d,.043,.59,.045);
  box('#675848',-1.29,1.98,-2.26,.053,.051,2.52);
  sign('Sweet Cake',0,1.99,-4.39,2.9,.63,'#e5dfd6','#ad7f42');
  site.part('stem','#ebe8dd',x+1.22,y+.53,v-.63,.56,.57,.56);
  for(let n=0;n<7;n++)site.part('foliage',n%2?'#496036':'#608847',x+1.22+.25*Math.sin(n),y+1.34+n*.095,v-.63+.21*Math.cos(n),.44,.74,.46);
 }else{
  sign('山西壹鼎建筑装饰工程有限公司',0,4.4,.88,w,.99,'#514a45','#eee8df');
  box('#c29a63',0,3.88,.88,w,.108,.18);
  box('#435658',-4.16,1.55,.26,7.68,2.58,.27);
  sign('欧福莱陶瓷',-4.1,1.68,.43,6.95,1.52,'#223852','#e2edf2');
  for(const u of [-.31,1.35,5.24,7.8])box('#775545',u,1.61,.45,.155,2.69,.37);
  box('#775545',3.67,2.91,.49,8.31,.18,.4);
  // Stone-look reception wall and monitor, based on the interior photograph.
  for(let k=0;k<8;k++)box(k%2?'#e1ded6':'#cfccc6',-.89+k,1.59,-4.38,.992,2.66,.055);
  sign('OURLIFE   欧福莱陶瓷',2.22,2.16,-4.31,5.1,.55,'#e1ded6','#282925');
  box('#e4e0da',1.99,.83,-2.59,5.74,1.14,.91);
  box('#928879',1.99,1.43,-2.59,5.83,.083,.98);
  box('#333331',.49,1.78,-2.55,1.07,.53,.12);
  box('#51504e',.49,1.54,-2.55,.1,.29,.12);
  for(let k=0;k<7;k++){
   const shade=['#777670','#cdc6b7','#acaaa3','#656863','#977a5c','#bba890','#626c72'][k];
   box(shade,3.25+.32*k,1.49,-2.4,.29,.07,.44);
   box(shade,7.3,1.32,-3.77+k*.49,.88,2.16,.078,.63);
  }
  for(const u of [.8,4.3])box('#444440',u,2.73,-2.59,.021,.51,.021);
  box('#2e3030',2.55,2.49,-2.59,3.67,.09,.34);
  box('#fbf2ce',2.55,2.43,-2.59,3.55,.048,.29);
 }
 return true;
}
