import {clearanceRect} from './road-clearance.js';

export const kaikaiPoi='B0K3JLEDLH';

export function kaikaiSign(ctx,x,y){
 const fill=(col,u,v,w,h)=>{ctx.fillStyle=col;ctx.fillRect(x+u,y+v,w,h);};
 const print=(s,u,v,w,h,col)=>{ctx.font='bold '+h+'px "Microsoft YaHei",sans-serif';ctx.fillStyle=col;ctx.fillText(s,x+u,y+v,w);};
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 fill('#23202c',0,0,1024,128);fill('#ffac3f',9,6,649,116);fill('#231e2a',14,11,639,106);
 print('凯凯碗托',333,67,543,89,'#fff7f0');
 // Menu text is illustrative. The night view does not resolve prices.
 fill('#fff3d7',670,0,219,128);print('凯凯碗托',779,17,139,21,'#963d29');
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  const u=709+i*70,v=48+j*30;
  ctx.fillStyle=['#d29144','#a7572b','#b18155'][(i+j)%3];ctx.beginPath();ctx.ellipse(x+u,y+v,27,13,0,0,Math.PI*2);ctx.fill();
  for(let k=0;k<13;k++)fill(['#e6c999','#638448','#b63627'][k%3],u+Math.sin(k)*19,v+Math.cos(k*2)*7,5,4);
 }
 fill('#763b27',895,0,129,128);fill('#ddba79',901,5,117,118);
 print('凯凯',959,18,84,22,'#812e27');print('碗托',959,44,84,22,'#812e27');
 for(let j=0;j<6;j++)fill('#a1764b',920,63+j*9,75-j%2*10,4);
 ctx.restore();
}

export function addKaikaiFront(p,{box,tex,round,ball,at,solid,sign}){
 const [x,,z]=at(0,0,-p.depth/2);
 const rect=(u,v,w,d)=>{const [a,,b]=at(u,0,v);return clearanceRect(a,b,w,d,p.angle);};
 const record={id:'campus-retail-'+p.id,name:p.name+' · 临巷铺房',x,z,w:p.w,d:p.depth,angle:p.angle,
  ring:p.ring,base:p.base,height:9.94,floors:p.levels,levels:p.levels,buildingType:'commercial',
  holes:[rect(0,-3.149,1.786,7.128)],holeHeights:[2.764],estimated:true,footprintEstimated:true,
  heightSource:'photo-context-approximation',confidence:.51};
 const frame='#383938',metal='#8c8d81';
 // The upper storeys and the back wall are inferred from the existing shell.
 tex('plaster','#aea293',0,6.743,-4.501,7.198,6.294,8.998);
 tex('roof','#797c75',0,9.917,-4.501,7.326,.156,9.127);
 for(const k of [-1,1]){
  tex('plaster','#aea293',k*3.488,1.887,-4.51,.212,3.584,8.997);
  box('#e0dace',k*3.353,1.809,-4.529,.086,3.456,8.847);
  box('#a78b72',k*3.29,.689,-4.437,.064,.956,8.734);
  box('#b3ac9c',k*3.543,10.114,-4.499,.145,.334,9.1);
  box('#b3ac9c',0,10.114,-4.499+k*4.458,7.192,.335,.157);
  for(const y of [5.226,8.315]){
   for(const u of [-2.224,0,2.224]){
    const v=-4.506+k*4.535;
    box('#d1c6b4',u,y,v,1.926,1.871,.159);
    tex('glass','#778c91',u,y,v+k*.096,1.768,1.711,.068);
    box('#d0c8b9',u-.371,y,v+k*.142,.056,1.772,.051);
    box('#d2ccbf',u,y+.389,v+k*.144,1.838,.051,.047);
    box('#a59c8e',u,y-.973,v+k*.15,2.037,.118,.344);
   }
   for(const v of [-2.205,-5.097,-7.499]){
    box('#cec3b4',k*3.608,y,v,.093,1.747,1.795);
    tex('glass','#748991',k*3.674,y,v,.051,1.626,1.672);
    box('#c9c7ba',k*3.72,y,v-.114,.067,1.644,.051);
    box('#c9c7ba',k*3.721,y+.326,v,.067,.043,1.688);
   }
  }
 }
 box('#dfdbcd',0,1.872,-8.893,7.134,3.512,.225);
 box('#5d6969',2.159,1.369,-9.043,1.231,2.371,.085);
 box('#828781',2.711,1.364,-9.104,.062,.571,.059);
 tex('paving','#d1cabb',0,.135,-4.46,7.178,.164,9.018);
 tex('stone','#a49986',0,.119,.677,7.178,.138,1.373);
 box('#e9e6da',0,3.331,-4.482,7.15,.123,8.963);
 for(const k of [-1,1]){
  for(const v of [-1.567,-4.213,-7.145])tex('lamp','#fcf6e8',k*1.32,3.235,v,.69,.048,.398);
  box(frame,k*3.061,1.607,.061,1.073,2.996,.277);
  for(const u of [.976,1.718,2.517])box('#26292c',u*k,1.531,.236,.07,2.631,.131);
  for(const y of [.293,2.481,2.704])box('#303035',k*1.75,y,.185,1.587,.077,.123);
  box('#282b2c',k*1.776,1.497,.234,1.589,.062,.073);
  // Half-height frosted panels and two leaves folded into the entrance.
  tex('glass','#8b9894',k*1.754,.868,.217,1.431,1.074,.043);
  for(const v of [-.749,.251])box('#373b3b',k*.932,1.436,v,.057,2.353,.063);
  for(const y of [.288,2.571])box(frame,k*.932,y,-.248,.049,.063,1.064);
  box('#a5997b',k*.878,1.462,-.621,.041,.59,.044);
 }
 box(frame,0,3.291,.387,7.219,1.228,1.029);
 sign(0,3.313,.914,6.99,1.121,1,666);
 box('#383633',-2.818,1.146,.716,1.163,1.835,.201);
 sign(-2.818,1.154,.832,1.095,1.783,896,1021);
 for(const k of [-1,1])box('#3c3936',-2.818+k*.488,.319,.646,.089,.132,.541);
 box('#5f6259',3.169,.889,.723,.571,1.194,.524);
 box('#424841',3.169,1.415,.726,.633,.181,.563);
 // White back wall with a picture menu, steel counter and stack of bowls.
 sign(-.327,2.224,-8.754,4.26,1.453,671,886);
 for(let j=0;j<6;j++){
  const u=-2.371+j*.753;
  box('#a8a79d',u,.823,-7.683,.753,1.03,.936);
  box('#c9c4b6',u,1.391,-7.666,.753,.114,.997);
  for(let i=0;i<2+j%3;i++)round('#f0e3cd',u,1.508+i*.064,-7.458,.327,.132,.327);
 }
 box('#c7c5b9',2.573,1.424,-7.831,1.211,2.237,1.264);
 box('#737770',2.567,1.717,-7.191,1.204,.043,.029);
 for(const k of [-1,1])for(let j=0;j<3;j++){
  const u=k*2.172,v=-2.052-j*1.988;
  box('#795537',u,1.041,v,1.721,.081,.989);
  for(const a of [-1,1])for(const b of [-1,1]){
   box(metal,u+.693*a,.683,v+.349*b,.064,.733,.066);
   const t=u+.462*a,q=v+.717*b;
   box('#a5563d',t,.686,q,.464,.089,.358);
   for(const side of [-1,1])box('#975239',t+side*.173,.474,q,.073,.371,.286);
  }
  if(j!==0){round('#ddcfb5',u,1.137,v,.284,.112,.285);continue;}
  round('#e3dccb',u,1.128,v,.649,.097,.633);
  round('#a34928',u,1.18,v,.598,.032,.587);
  // Cut strips of 碗托 folded over the chilli dressing, scallions and chopsticks.
  for(let m=0;m<19;m++){
   const t=m*2.39996,r=.216*Math.sqrt(m/19);
   for(let i=-2;i<=2;i++){
    const a=t+i*.354,b=r+.012*i*i;
    solid.box(m%2?'#d4ac72':'#edcea0',...at(u+Math.sin(a)*b,1.219+m*.002,v+Math.cos(a)*b),.041+r*.229,.026,.056,p.angle+a);
   }
   ball(m%3?'#6a8633':'#ad331f',u+.136*Math.cos(m),1.277,v+.167*Math.sin(2*m),.04,.033,.056);
  }
  for(const m of [-1,1])box('#d7bb89',u+.46+m*.022,1.099,v,.019,.026,.49);
 }
 return {record,detail:{id:p.id,role:p.role,goods:6,walkIn:true,front:'open-shop',doorCenter:at(0,0,0),
  doorWidth:1.742,apron:p.apron,facadePhotoReviewed:true,entryPhoto:true,estimatedInterior:true,signStyle:'orange-outline'}};
}
