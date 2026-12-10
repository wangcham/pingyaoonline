const xuefuNoodles='B0FFKMWYER',xuefuFurniture='B0FFK7XMG7';
export function isXuefuShop(id){return id===xuefuNoodles||id===xuefuFurniture;}

export function paintXuefuShopSign(ctx,x,y,id){
 const noodles=id===xuefuNoodles;
 ctx.save();ctx.translate(x,y);ctx.fillStyle=noodles?'#a32732':'#a2a4a3';ctx.fillRect(0,0,1024,128);
 ctx.textAlign='center';ctx.textBaseline='middle';
 if(noodles){
  // White chef silhouette at the left of the legible white shop lettering.
  ctx.fillStyle='#ede2d1';
  for(const [u,v,r] of [[141,40,13],[153,30,13],[165,39,13],[153,54,11]]){ctx.beginPath();ctx.arc(u,v,r,0,Math.PI*2);ctx.fill();}
  ctx.beginPath();ctx.moveTo(147,65);ctx.lineTo(130,86);ctx.lineTo(172,86);ctx.lineTo(160,66);ctx.fill();
  ctx.font='bold 74px "SimSun","Microsoft YaHei",serif';ctx.fillStyle='#653537';ctx.fillText('文 琴 源 面 馆',577,70,665);
  ctx.fillStyle='#eee4d2';ctx.fillText('文 琴 源 面 馆',573,65,665);
 }else{
  for(let j=1;j<5;j++){ctx.fillStyle='#929694';ctx.fillRect(205*j,0,2,128);}
  ctx.font='bold 103px "KaiTi","SimSun",serif';ctx.fillStyle='#7d3c3c';ctx.fillText('昌 宜 居 红 木',506,74,937);
  ctx.fillStyle='#a43636';ctx.fillText('昌 宜 居 红 木',503,68,937);
 }
 ctx.restore();
}

export function addXuefuShopShell(p,box,tex){
 const w=p.w,d=p.depth,h=4.15;
 for(const edge of [-1,1])tex('stone','#afaaa3',edge*(w/2-.09),h/2,-d/2,.18,h,d);
 tex('plaster','#ada8a0',0,h/2,-d+.09,w,h,.18);
 tex('roof','#98988e',0,h-.065,-d/2,w,.13,d);
 tex('plaster','#45423d',0,1.84,-2.80,w-.22,3.6,.14);
 box('#8c867b',0,.27,-d/2,w,.54,d);
 box('#b4afa4',0,4.17,-d/2,w+.04,.105,d+.05);
 if(p.id===xuefuNoodles)tex('stone','#c5c1b5',w/2+.14,h/2,-d/2,.283,h,d);
}

function xuefuSteps(p,tex,at,quad){
 const w=p.w,noodles=p.id===xuefuNoodles,rampCenter=w*.12,rampWidth=.77;
 // Leave an actual break in each tread for the narrow smooth strip.
 for(let i=0;i<3;i++){
  const h=(3-i)*.15,inner=i*.32+.04,outer=inner+.33;
  const spans=noodles?[[-w/2,rampCenter-rampWidth/2],[rampCenter+rampWidth/2,w/2+.28]]:[[-w/2,w/2]];
  for(const [l,r] of spans)tex('stone','#aaa496',(r+l)/2,h/2,(inner+outer)/2,r-l,h,outer-inner);
 }
 if(noodles){
  const l=rampCenter-rampWidth/2,r=rampCenter+rampWidth/2;
  quad('stone','#aaa599',[at(l,.45,.04),at(l,.028,1.29),at(r,.028,1.29),at(r,.45,.04)]);
 }
 tex('paving','#ac9d90',0,.015,1.26,w,.03,.53);
 // North of Xuefu East Street the POIs fall on this paved forecourt. Meet
 // the existing raised sidewalk at its inner edge, outside the carriageway.
 const right=w/2+(noodles?.28:0);
 quad('paving','#baaa9b',[at(-w/2,.029,1.525),at(-w/2,.115,20.10),at(right,.115,20.10),at(right,.029,1.525)]);
}

function xuefuFreestandingCharacter(w,box){
 const cx=w*.355,y=.51,red='#9a322c',size=.70;
 box('#9c7f5f',cx,y+.41,.20,size+.26,.81,.13);
 for(const [u,v,ww,hh] of [[0,.87,.88,.1],[-.08,.76,.12,.18],[0,.66,.8,.09],[-.34,.37,.12,.62],[.34,.37,.12,.62],[0,.08,.78,.1],[-.16,.38,.09,.55],[.16,.38,.09,.55],[0,.46,.29,.08],[0,.30,.29,.07]]){
  box(red,cx+u*size,y+v*size,.337,ww*size,hh*size,.10);
 }
}

export function addXuefuShopFront(p,box,tex,round,sign,at,quad){
 const noodles=p.id===xuefuNoodles,w=p.w,red=noodles?'#9b3030':'#a52e2b',door=-w*(noodles?.005:.025);
 const doorway=w*(noodles?.379:.35),outerL=door-doorway/2,outerR=door+doorway/2;
 const sill=noodles?.96:.91,glassHeight=2.01,glassY=sill+glassHeight/2;
 tex('stone','#c2bdb0',0,3.75,.16,w,.82,.25);
 if(noodles)tex('stone','#b8b4a9',w/2+.14,3.75,.16,.282,.82,.25);
 sign(0,3.74,.309,w-(noodles?.36:.06),.70);
 for(const [l,r] of [[-w/2+.10,outerL],[outerR,w/2-.10]]){
  const span=r-l,mid=(l+r)/2;
  tex('glass',noodles?'#505955':'#595e57',mid,glassY,.08,span-.12,glassHeight,.045);
  box(noodles?'#c5bdb1':red,mid,sill/2,.08,span,sill,.15);
  for(const x of [l,r])box(noodles?'#813b34':red,x,1.91,.18,.09,2.99,.11);
  box(noodles?'#8a8577':'#a84134',mid,sill,.163,span,.051,.12);
  if(!noodles){box('#ba994d',mid,2.79,.14,span-.12,.16,.06);box('#657052',mid,.99,.17,.34,.17,.14);}
 }
 for(const u of [outerL,outerR])box(red,u,1.93,.22,.19,3.03,.21);
 tex('glass','#465351',door,3.07,.093,doorway-.16,.42,.045);
 for(const y of [2.80,3.32])box(red,door,y,.207,doorway,.14,.17);
 if(noodles){
  const curtain=doorway*.54;
  box('#597278',door,3.34,.29,doorway+.15,.075,.26);
  for(const side of [-1,1]){
   const u=door+side*(doorway*.39);
   tex('glass','#616561',u,1.63,.074,doorway*.20-.05,2.22,.045);
   box('#d0afa0',side<0?outerL+.079:outerR-.079,1.54,.34,.14,1.99,.025);
   box('#8a4e48',side<0?outerL+.079:outerR-.079,1.59,.361,.029,1.63,.015);
   round('#b4c5ab',u,.73,-.02,.234,.39,.234);round('#416054',u,.96,-.02,.173,.13,.173);
  }
  for(const side of [-1,1])box('#9d9480',door+side*curtain/2,1.61,.11,.058,2.26,.09);
  tex('glass','#544b3e',door,1.59,-.22,curtain,2.22,.026);
  for(let j=0;j<17;j++)box(['#786f5b','#928775','#665f52'][j%3],door-curtain/2+(j+.5)*curtain/17,1.59,-.16,curtain/17*.76,2.20-(j%3)*.012,.048);
  box('#b4afa0',-w*.407,.78,.31,.58,.46,.37);
  box('#747d76',-w*.405,.78,.507,.31,.30,.032);
  for(let j=0;j<6;j++)box('#acafa0',-w*.405,.67+j*.043,.53,.30,.016,.02);
  xuefuFreestandingCharacter(w,box);
  round('#94877b',w*.44,3.09,.31,.18,.26,.18);
 }else{
  for(const side of [-1,1]){
   const u=door+side*doorway*.24;
   tex('glass','#656461',u,1.62,-.022,doorway*.47,2.24,.038);
   for(const du of [-1,1])box('#766c5e',u+du*doorway*.236,1.61,.028,.039,2.24,.042);
   box('#c5bb9f',door+side*.083,1.52,.082,.028,.49,.082);
  }
  for(const u of [-w*.26,w*.25]){
   tex('wood','#784831',u,1.06,-.49,1.05,1.00,.38);
   for(const y of [.61,1.15,1.54])box('#9e6846',u,y,-.27,1.05,.04,.055);
  }
 }
 xuefuSteps(p,tex,at,quad);
 return {front:noodles?'strip-curtain-and-red-character':'red-pillars-furniture-windows',signStyle:noodles?'white-on-red':'red-on-metal',doorCenter:at(door,0,0),doorWidth:noodles?doorway*.54-.058:doorway-.16,goods:noodles?0:2,apron:p.apron,rises:3};
}

// Only the photographed five bays and two floors of the existing six-storey
// block are clad here. The regional roof, height and other flats keep their survey geometry.
export function xuefuApartmentBay(id,face,floor,index){
 return id==='regional-northeast-34'&&face===0&&floor>=1&&floor<=2&&index>=2&&index<=6;
}
export function addXuefuApartmentFront(p,storey,box){
 if(p.id!=='regional-northeast-34')return;
 const bay=p.w/Math.round(p.w/3.8),front=p.d/2;
 for(let i=2;i<=6;i++)for(let floor=1;floor<=2;floor++){
  const u=(i+.5)*bay-p.w/2,y=(floor+.5)*storey,projected=i===4||i===5,v=front+(projected?.42:.18);
  box('#727d7c',u,y,v,bay+.006,storey,projected?.82:.34);
  const surface=v+(projected?.41:.17);
  box('#d8d8c8',u,y-storey*.40,surface+.02,bay+.01,.18,.11);
  const ww=bay*(projected?.94:.70),hh=storey*.58;
  box('#b6bcad',u,y+.13,surface+.03,ww,hh,.105);
  box('#758c89',u,y+.13,surface+.105,ww-.106,hh-.108,.044);
  for(const f of [-.20,.20])box('#b9c0b5',u+f*ww,y+.13,surface+.15,.05,hh,.039);
  box('#c3c7b9',u,y+.13+hh*.18,surface+.15,ww,.045,.039);
  if(i===3){
   box('#c8c3ae',u+bay*.34,y-.63,surface+.24,.67,.44,.39);
   for(let j=0;j<5;j++)box('#858a7e',u+bay*.34,y-.77+j*.065,surface+.45,.43,.023,.026);
  }
 }
}
