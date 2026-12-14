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

// The shared storefront photo shows a single continuous paved forecourt.
export function addLiuxiPaving(site,b,surfaces,report){
 const front=b.v+b.d/2,bikes=[];
 for(let u=184;u<276;u+=2){
  for(let d=0;d<14;d+=2){
   const ring=clearanceRect(u,front+d+1,2,2);
   if(!schoolClearance.clear(ring.map(a=>schoolWorld(liuxiSite,...a))))break;
   surfaces.polygon(ring,d<6?'#aeaea7':'#999c97',.239,'paving');
  }
 }
 for(const id of liuxiIds){
  const q=gutaoShops.find(s=>s.id===id);
  const spaces=id===liuxiIds[0]?[-3.3,3.5]:id===liuxiIds[1]?[-3,2.8]:[-6.6,-5.5,-4.1,-1.3,7.4];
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

// Exposed reception and display areas only. Shop depths are not floor plans.
export function addLiuxiFront(site,host,q,report){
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
