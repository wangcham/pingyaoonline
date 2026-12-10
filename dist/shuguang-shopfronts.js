const shuguangTobacco='B0LA6UBBAK',shuguangPipe='B0FFGN5990',shuguangSalon='B0L3FH63I0';
export function isShuguangShop(id){return [shuguangTobacco,shuguangPipe,shuguangSalon].includes(id);}

export function paintShuguangSign(ctx,x,y,id){
 const pipe=id===shuguangPipe,salon=id===shuguangSalon;
 ctx.fillStyle=pipe?'#316e65':salon?'#355e90':'#793e47';ctx.fillRect(x,y,1024,128);
 if(id===shuguangTobacco){
  for(let i=4;i<1024;i+=12){ctx.fillStyle='#64313a';ctx.fillRect(x+i,y,2,128);}
 }
 ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#f6f2e7';
 if(pipe){
  // Circular pipe emblem and the generic stock line legible in the front view.
  ctx.save();ctx.translate(x+84,y+53);ctx.scale(1.4,1);ctx.strokeStyle='#eeeae3';ctx.lineWidth=7;
  ctx.beginPath();ctx.arc(0,0,33,0,Math.PI*2);ctx.stroke();ctx.lineWidth=9;
  ctx.beginPath();ctx.moveTo(0,-39);ctx.lineTo(-10,9);ctx.lineTo(7,9);ctx.lineTo(0,40);ctx.stroke();ctx.restore();
  ctx.font='bold 79px "Microsoft YaHei",sans-serif';ctx.fillText('中 财 管 道',x+538,y+52,745);
  ctx.font='bold 20px "Microsoft YaHei",sans-serif';ctx.fillText('水暖　阀门　卫浴　五金　电料　消防　建筑材料',x+489,y+108,900);
 }else if(salon){
  ctx.font='bold 88px "KaiTi","Microsoft YaHei",serif';ctx.fillText('沐 言',x+284,y+70,447);
  ctx.font='bold 73px "Microsoft YaHei",sans-serif';ctx.fillText('造 型',x+762,y+68,395);
 }else{
  ctx.font='bold 80px "KaiTi","Microsoft YaHei",serif';ctx.fillText('一 烟 酒 鼎',x+476,y+56,860);
  ctx.font='bold 22px "Microsoft YaHei",sans-serif';ctx.fillText('棋牌室',x+489,y+112,240);
  ctx.font='bold 21px "Microsoft YaHei",sans-serif';for(const [i,c] of [...'烟酒茶'].entries())ctx.fillText(c,x+955,y+30+i*25,43);
 }
}

function shuguangBarberPole(u,round,quad,at){
 const v=.57,low=1.13,h=.89,r=.099;
 round('#e4e1d5',u,low+h/2,v,.194,h,.194);
 for(const y of [low-.03,low+h+.03])round('#a5a8a1',u,y,v,.232,.075,.232);
 const point=(t,angle)=>at(u+r*Math.cos(angle),low+t*h,v+r*Math.sin(angle));
 for(const [j,tint] of ['#bd4042','#3c6e9d'].entries())for(let i=0;i<36;i++){
  const a=i/36,b=(i+1)/36,phase=t=>t*Math.PI*4+j*Math.PI;
  // Two continuous coloured ribbons on the cylindrical illuminated insert.
  for(let k=0;k<4;k++){
   const p=k*.24,q=(k+1)*.24;
   quad('lamp',tint,[point(a,phase(a)+p),point(b,phase(b)+p),point(b,phase(b)+q),point(a,phase(a)+q)]);
  }
 }
}

export function addShuguangShopFront(p,box,tex,round,sign,at,quad){
 const w=p.w,pipe=p.id===shuguangPipe,salon=p.id===shuguangSalon;
 const opening=w*.734,lower=.29,upper=2.99,rail=2.57,brass='#b29a69';
 // The three bays share grey stone piers and a tiled lintel. Set the decorated
 // shell slightly proud of the host so it also covers generic facade details.
 box('#747a79',0,2.04,.16,w,4.08,.32);
 for(const side of [-1,1]){
  const pw=(w-opening)/2,u=side*(w-pw)/2;
  for(let row=0;row<8;row++)box(row%2?'#969c9e':'#919799',u,.254+row*.51,.244,pw-.013,.497,.16);
 }
 for(let col=0;col<5;col++)box(col%2?'#aaa595':'#b1ab9c',(col-2)*opening/5,3.23,.248,opening/5-.014,.46,.145);
 // Two grey stone risers and a landing, from the independent Zhongcai frontal photograph.
 for(const [top,depth,tint] of [[.135,1.26,'#818686'],[lower,.88,'#737a7b']]){
  tex('stone',tint,0,top/2,depth/2,w,top,depth);
  box('#969a98',0,top-.015,depth-.012,w,.028,.025);
 }
 box('#4c443c',0,(upper+lower)/2,.318,opening,upper-lower,.09);
 const pane=opening/4;
 for(let i=0;i<4;i++){
  const u=(i-1.5)*pane;
  if(p.id===shuguangTobacco&&(i===1||i===2)){
   // Both centre leaves in its own photograph are swung clear of the opening.
   const hinge=(i===1?-1:1)*pane;
   box(brass,hinge,1.45,.61,.060,rail-lower,.55);
  }else tex('glass',['#5e7277','#475d63','#526563','#627c82'][i],u,(rail+lower)/2,.383,pane-.06,rail-lower-.06,.05);
  if(i===0||i===3||p.id!==shuguangTobacco)box(brass,u-pane/2,1.45,.423,.054,rail-lower,.067);
 }
 box(brass,opening/2,1.45,.423,.054,rail-lower,.067);
 tex('glass','#728183',0,(upper+rail)/2,.385,opening-.08,upper-rail-.05,.05);
 for(const y of [lower+.03,rail,upper])box(brass,0,y,.426,opening,.063,.073);
 if(p.id!==shuguangTobacco)for(const u of [-.095,.095])box('#b5a27d',u,1.37,.485,.035,.53,.060);
 let goods=0;
 if(pipe){
  box('#6b7272',0,3.16,.43,opening+.12,.26,.35);
  for(let j=0;j<6;j++)box('#a2a6a2',0,3.055+j*.042,.617,opening+.09,.016,.039);
  // White coils at the right of the pipe storefront appear in the paired
  // photo. Keep the illustrative stock on the landing, beside the entrance.
  const u=w*.33,v=.77;
  box('#777b78',u,.36,v,.96,.13,.59);
  for(const side of [-1,1])box('#777b78',u+side*.45,.52,v,.035,.32,.61);
  for(let row=0;row<3;row++){
   const y=.442+row*.068;
   for(let i=0;i<24;i++){
    const point=(j,r)=>at(u+r*Math.cos(j*Math.PI/12),y+.022,v+r*.65*Math.sin(j*Math.PI/12));
    quad('plaster','#deded1',[point(i,.385),point(i+1,.385),point(i+1,.29),point(i,.29)]);
    const a=point(i,.385),b=point(i+1,.385);
    quad('plaster','#bdbfb1',[a,b,[b[0],b[1]-.042,b[2]],[a[0],a[1]-.042,a[2]]]);
   }
   goods++;
  }
 }else if(!salon){
  // The shop's own front view shows blue water containers in the right bay.
  for(const offset of [-.18,.18]){
   const u=w*.284+offset;
   round('#63818a',u,.57,.492,.31,.49,.30);round('#809ba0',u,.823,.492,.21,.055,.21);
   round('#516d72',u,.891,.492,.101,.090,.101);goods++;
  }
 }
 const signY=4.005,signH=1.15,width=w-.085,tint=salon?'#466d97':pipe?'#3f6b61':'#68404a';
 box('#5f5551',0,3.449,.592,width,.13,1.16);
 box(tint,0,signY,.653,width,signH,1.08);
 sign(0,signY,1.199,width-(salon?.20:.055),signH-(salon?.17:.046));
 if(salon){
  for(const y of [signY-signH/2+.044,signY+signH/2-.044])box('#436f9e',0,y,1.211,width,.089,.105);
  for(const side of [-1,1])box('#436f9e',side*(width/2-.045),signY,1.211,.09,signH,.105);
  shuguangBarberPole(opening/2+.22,round,quad,at);
  goods++;
 }
 return {goods,doorWidth:2*pane-.13,doorCenter:at(0,lower,0),apron:p.apron,front:'granite-piers-brass-glazing',signStyle:salon?'blue-projecting-frame':pipe?'green-pipe-fascia':'maroon-ribbed-fascia'};
}
