// The two photographed shops occupy different faces of link-south-13.
// Keep each map projection. The potato shop has a name but no dated picture.
const dairy='B0MDUR150X',optician='B0FFJT3A0P',potatoes='B0MAKLNZOO';
export const isShuguangWestShop=id=>[dairy,optician,potatoes].includes(id);

export function paintShuguangWest(ctx,x,y,id){
 const milk=id===dairy,eyes=id===optician;
 ctx.fillStyle=eyes?'#978d83':milk?'#f3e9c8':'#526d52';
 ctx.fillRect(x,y,1024,128);
 ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font='bold 80px "Microsoft YaHei",sans-serif';
 const title=eyes?'靓 视 界 眼 镜':milk?'小 二 放 羊 羊 奶 专 营':'小 杜 土 豆';
 // Cast letter shadows, small second sign and the gold paper window seal
 // share an existing atlas slot. Keep neighbouring shops' UVs untouched.
 ctx.fillStyle=eyes?'#453b38':milk?'#968e69':'#304331';
 ctx.fillText(title,x+397,y+71,715);
 ctx.fillStyle=eyes?'#fffbf3':milk?'#15835c':'#fff0c6';
 ctx.fillText(title,x+393,y+65,715);
 if(eyes){
  ctx.fillStyle='#a32730';ctx.fillRect(x+798,y,226,128);
  ctx.fillStyle='#fceae0';ctx.fillText('靓 视 界 眼 镜',x+910,y+66,201);
 }
 if(milk){
  ctx.fillStyle='#3b4b46';ctx.fillRect(x+820,y,204,128);
  ctx.fillStyle='#e7cf9a';ctx.font='bold 68px KaiTi,serif';
  ctx.fillText('福',x+921,y+69,86);
  ctx.strokeStyle='#dcc087';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(x+922,y+7);ctx.lineTo(x+995,y+64);
  ctx.lineTo(x+922,y+121);ctx.lineTo(x+848,y+64);ctx.closePath();ctx.stroke();
 }
}

function potatoFront({box,tex,sign,at,ball,round}){
 box('#77766a',0,1.807,.079,6.4,3.613,.15);
 box('#494f46',0,1.48,.172,6.147,2.873,.08);
 tex('paving','#a29986',0,.053,.693,6.37,.104,1.375);
 for(const k of [-1,1]){
  box('#72847d',k*2.917,1.512,.25,.263,2.943,.213);
  box('#758482',k*.893,1.539,.281,.069,2.904,.16);
  tex('glass','#435853',k*.453,1.509,.238,.837,2.663,.043);
  box('#c8cbb7',k*.083,1.354,.296,.043,.435,.042);
  for(let j=0;j<5;j++)box('#9ba8a1',k*1.869,2.342+j*.125,.254,1.845,.107,.067);
  // Sack seams, gathered cloth ties, timber crates and loose potatoes.
  for(let j=0;j<3;j++){
   const x=k*(1.264+j*.585),h=.724+j*.046;
   ball(j===1?'#b39569':'#b98c61',x,h/2+.131,.651,.633,h,.661);
   round('#c5aa82',x,h+.127,.651,.213,.098,.191);
   round('#854946',x,h+.146,.651,.219,.027,.197);
  }
  for(let j=0;j<2;j++){
   const x=k*(1.54+j*.843);
   box('#72523c',x,.159,1.129,.817,.091,.418);
   for(let i=0;i<3;i++)box('#aa7d4d',x,.205+i*.089,1.328,.803,.073,.042);
   for(const side of [-1,1])box('#8d673e',x+side*.377,.287,1.128,.056,.281,.441);
   for(let i=0;i<5;i++)for(let l=0;l<3;l++){
    ball((i+l)%2?'#cfac67':'#bc904f',x+(i-2)*.133,.406+.092*(l===1),1.134+.109*(l-1),.149,.127,.142);
   }
  }
 }
 box('#35503e',0,3.298,.42,6.343,.871,.753);
 sign(0,3.301,.805,6.288,.811,3,785);
 box('#566362',0,2.841,.665,6.398,.084,1.303);
 for(const s of [-1,1])tex('lamp','#f5ecc6',s*1.82,2.78,.898,1.206,.054,.113);
 return {goods:66,doorWidth:1.71,doorCenter:at(0,0,0),signStyle:'produce-green',front:'potato-crates'};
}

export function addShuguangWestFront(p,parts){
 if(p.id===potatoes)return potatoFront(parts);
 const {box,tex,sign,at,quad,solid}=parts,milk=p.id===dairy;
 const turn=(color,x,y,z,w,h,d,a)=>solid.box(color,...at(x,y,z),w,h,d,p.angle+a);
 const width=p.w,metal='#393634',edge='#a8ada6';
 // Polished reddish piers, granite steps, a translucent flat canopy
 // and a separate moulding surrounding the recessed panel sign.
 tex('stone','#553630',0,2.224,.087,width,4.446,.164);
 for(const k of [-1,1]){
  for(let j=0;j<5;j++)tex('stone',j%2?'#70433c':'#694039',k*2.393,.507+j*.812,.205,1.528,.797,.093);
  box('#493833',k*1.657,1.583,.239,.116,2.545,.132);
 }
 tex('stone','#77716b',0,.118,.695,width,.233,1.387);
 tex('stone','#918f81',0,.296,.492,width,.151,.979);
 for(const [v,h] of [[1.38,.22],[.983,.354]])box('#b2afa3',0,h,v,width,.023,.02);
 box('#302d2a',0,1.612,.213,3.249,2.454,.062);
 for(const k of [-1,1]){
  tex('glass',k===1?'#475851':'#6c7872',k*1.268,1.592,.278,.648,2.367,.055);
  box(metal,k*.931,1.594,.354,.076,2.437,.132);
  // Splayed glass leaves opening onto the top tread.
  const bend=k*.26,dx=k*1.048,v=.752;
  for(const y of [.439,2.738])turn(metal,dx,y,v,.055,.055,.814,bend);
  const x0=k*.946,x1=k*1.15;
  const pane=[at(x0,.46,.363),at(x1,.46,1.14),at(x1,2.715,1.14),at(x0,2.715,.363)];
  quad('glass','#51625f',pane);
  box(metal,x1,1.579,1.143,.052,2.338,.053);
  box(milk?'#b19063':'#9f3537',x1-k*.066,1.502,1.083,.032,.448,.043);
  for(const y of [1.325,1.691])box(metal,x1-k*.034,y,1.086,.094,.022,.034);
 }
 if(milk){
  for(let j=-6;j<=6;j++)box(j%2?'#5d6362':'#696c69',j*.135,1.574,.268+.018*Math.cos(j),.133,2.381,.036);
  box('#aa4344',0,2.927,.308,.592,.202,.056);
  for(let j=-2;j<=2;j++)box('#f0b76b',j*.09,2.927,.344,.046,.071,.01);
  sign(1.256,1.636,.319,.523,.461,823,1021);
  box('#ccb081',1.256,1.267,.32,.018,.289,.023);
  box('#c19a5c',1.256,1.093,.319,.057,.152,.024);
  for(let j=-2;j<=2;j++)box('#a8896e',-1.289,1.569+j*.17,.321,.381,.039,.021);
 }else{
  // Only the shallow part of the optical counter visible from outside.
  tex('glass','#254337',0,1.659,.264,1.728,2.149,.031);
  box('#be9d74',.536,.755,.384,.686,.761,.195);
  tex('glass','#99b0a7',.536,1.226,.382,.679,.228,.211);
  for(const y of [1.113,1.352])box('#d1c8a9',.536,y,.381,.696,.034,.225);
  for(let j=-2;j<=2;j++){
   for(const k of [-1,1])box('#454745',.536+j*.131+k*.029,1.389,.39,.05,.038,.036);
   box('#937550',.536+j*.131,1.389,.401,.021,.012,.018);
  }
  tex('lamp','#f5e8d0',-.418,1.899,.305,.644,.091,.026);
  for(let i=0;i<4;i++)tex('lamp','#9dbb91',-.668+i*.158,1.694,.305,.103,.117,.027);
  for(const u of [-.568,0,.568])tex('lamp','#fce7c4',u,2.586,.384,.124,.058,.07);
  box('#9f2930',0,3.053,.356,3.723,.54,.138);
  sign(0,3.054,.434,3.698,.518,801,1021);
  box('#dbd8cb',2.116,.816,.617,.968,.878,.518);
  for(let j=-6;j<=6;j++)box('#737972',2.081,.819+j*.049,.881,.664,.024,.013);
  for(let j=-4;j<=4;j++)box('#a7ae9f',2.081+j*.064,.819,.895,.024,.646,.019);
  box('#c3beb1',2.49,2.343,.354,.052,2.335,.067);
 }
 box('#556263',0,3.55,.768,width,.083,1.184);
 for(let j=-2;j<=2;j++)box('#333d3c',j*1.339,3.471,.764,.074,.104,1.212);
 tex('glass','#496866',0,3.493,.771,width-.043,.047,1.103);
 box(edge,0,4.074,1.105,width,1.052,.503);
 box('#807e76',0,4.085,1.357,width-.305,.836,.044);
 sign(0,4.084,1.386,width-.362,.791,3,785);
 return {doorWidth:1.743,doorCenter:at(0,0,0),goods:milk?0:5,signStyle:milk?'green-on-cream':'silver-and-red',
  front:milk?'curtain-and-gold-seal':'optical-counter',facadePhotoReviewed:true,hostId:p.hostId};
}
