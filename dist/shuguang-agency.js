import {leiSoupId,chengShopId,huiliId,isSoupRow,paintSoupRow,addSoupRowRoom} from './shuguang-soup.js';
import {noodleShops,isNoodleShop,noodleArt,addNoodleRoom,addShuguangClinicShutter} from './shuguang-noodles.js';
import {teaShops,isTeaShop,teaArt,teaRoom} from './shuguang-tea.js';
import {campusCommerceShops} from './campus-commerce-data.js';
import {clearanceRect} from './road-clearance.js';

const chicken='B0H0GHEQER',copyShop='B0FFKMWY03',agency='B0JGXLAQMH';
const order=[teaShops[0],teaShops[1],chicken,copyShop,agency,teaShops[2],'clinic-shutter',teaShops[3],...noodleShops,null,leiSoupId,null,chengShopId,huiliId];
export const isAgencyRow=id=>id!=null&&id!=='clinic-shutter'&&order.includes(id);

// The adjacent signs in the restaurant, photocopier and travel agency
// photographs establish their order. The original POIs remain untouched.
export function agencyProjection(p){
 if(!isAgencyRow(p.id)||p.agencyRow)return p;
 const anchor=campusCommerceShops.find(q=>q.id===copyShop);
 // A wider photo shows the same row continuing through the salon.
 // Project the shop bays onto one line inside the original 34 m POI tolerance.
 const shift=12.537+(order.indexOf(p.id)-3)*6.78;
 const x=anchor.x+shift*Math.cos(anchor.angle),z=anchor.z-shift*Math.sin(anchor.angle);
 const move=ring=>ring.map(([u,v])=>[u+(x-anchor.x),v+(z-anchor.z)]);
 return {...p,agencyRow:true,x,z,w:anchor.w,ring:move(anchor.ring),apron:move(anchor.apron),levels:1,
  newBuilding:true,hostId:undefined,depth:anchor.depth,base:anchor.base,angle:anchor.angle,
  offsetMetres:Math.hypot(x-p.poiPosition[0],z-p.poiPosition[1]),
  placementEstimated:true,locationStatus:'photographed neighbours, bay widths estimated'};
}

export function agencyArt(ctx,x,y,id){
 if(isSoupRow(id))return paintSoupRow(ctx,x,y,id);
 if(isNoodleShop(id))return noodleArt(ctx,x,y,id);
 if(isTeaShop(id))return teaArt(ctx,x,y,id);
 const meal=id===chicken,copy=id===copyShop;
 const fill=(col,u,v,w,h)=>{ctx.fillStyle=col;ctx.fillRect(x+u,y+v,w,h);};
 const title=(s,u,v,w,size,col)=>{
  ctx.fillStyle=col;ctx.font='bold '+size+'px "Microsoft YaHei",sans-serif';
  ctx.fillText(s,x+u,y+v,w);
 };
 ctx.save();ctx.textBaseline='middle';ctx.textAlign='center';
 fill(meal?'#254e67':copy?'#f6e7c7':'#494653',0,0,1024,128);
 if(meal){
  fill('#dfbf31',0,0,734,10);fill('#dfbd30',0,110,734,18);
  // Original little red casserole with steam on the blue fascia.
  fill('#952b21',38,46,98,38);fill('#bd4233',24,41,126,12);
  fill('#fad29c',51,34,72,6);fill('#edd3af',66,85,44,6);
  for(let i=0;i<3;i++)fill('#f8e9cf',62+i*22,15+i%2*6,7,13);
  title('谁点的大盘鸡',441,59,531,78,'#161c2a');
  title('谁点的大盘鸡',436,54,531,78,'#ffe243');
  fill('#953728',742,0,282,128);
  title('谁点的大盘鸡',883,97,264,37,'#ffdda4');
  for(const [r,col] of [[33,'#edd1a2'],[25,'#cc7c3f']]){
   ctx.fillStyle=col;ctx.beginPath();ctx.arc(x+884,y+41,r,0,Math.PI*2);ctx.fill();
  }
  for(let i=-1;i<=1;i++)fill('#f9d892',880+i*13,36+Math.abs(i)*7,8,7);
 }else{
  const name=copy?'清 秀 大 图 复 印':'祥宏假日旅行社';
  title(name,372,61,657,75,copy?'#aa9e81':'#241d27');
  title(name,368,55,657,75,copy?'#495366':'#dd829e');
  fill(copy?'#a8c8cb':'#e0d6bf',0,101,734,27);
  title(copy?'CAD彩图　快印蓝图　高速复印　彩印装订　展板喷绘':'全国组团　咨询服务　代订酒店　又见平遥票务',367,115,707,19,'#485766');
  if(copy){
   fill('#524d44',741,0,283,128);
   for(const [i,text] of ['写真喷绘','出图装订','高速复印','展板制作'].entries()){
    const u=778+69*i;
    for(let j=0;j<2;j++)title(text.slice(j*2,j*2+2),u,39+51*j,61,32,'#edd698');
   }
  }else{
   fill('#80adbf',743,0,281,128);
   fill('#577462',743,64,281,64);
   for(let i=0;i<8;i++)fill('#cdc8af',747+i*35,49,22,19);
   fill('#d0c2a4',743,64,281,18);fill('#755843',838,38,91,34);
   for(let i=0;i<5;i++)fill('#edc297',844+i*17,37,7,17);
   for(let i=0;i<3;i++)fill('#433f36',815+i*14,32-i*4,136-28*i,5);
   fill('#c49e72',857,13,51,12);
   for(let i=0;i<4;i++)fill('#524c42',844+i*9,12-i*3,78-18*i,3);
   fill('#443935',865,66,36,16);
   ctx.fillStyle='#443935';ctx.beginPath();ctx.ellipse(x+883,y+66,18,10,0,0,Math.PI*2);ctx.fill();
   fill('#f2e8c9',743,92,281,36);
   title('平遥古城',883,110,239,29,'#544d42');
  }
 }
 ctx.restore();
}

export function addAgencyFront(p,parts){
 const {box,tex,ball,round,sign,at,solid}=parts;
 const meal=p.id===chicken,copy=p.id===copyShop,w=p.w,d=p.depth;
 const opening=meal?1.513:copy?1.673:1.836;
 const rect=(u,v,width,depth)=>{
  const [x,,z]=at(u,0,v);
  return clearanceRect(x,z,width,depth,p.angle);
 };
 const [x,,z]=at(0,0,-d/2);
 // The raised shutter and both folded doors leave the centre clear.
 // Limit passage to the aisle between the counters and the two front bays.
 const record={id:'campus-retail-'+p.id,name:p.name+' · 西门铺房',x,z,w,d,angle:p.angle,
  ring:p.ring,base:p.base,height:4.448,floors:1,levels:1,buildingType:'commercial',estimated:true,
  footprintEstimated:true,heightSource:'photo-context-approximation',confidence:.51,
  holes:[rect(0,-.113,opening,1.317),rect(0,-2.896,1.809,5.846),rect(0,-.694,5.892,.742)],
  holeHeights:[2.51,3.088,3.088]};
 const wall=meal?'#518596':copy?'#d7cbb0':'#e7dfd0';
 const metal='#444747';
 const size=6.779;
 tex('paving',meal?'#a09281':'#b5ac9e',0,.09,-d/2,size,.156,d);
 tex('stone','#9b9891',0,.039,.692,w,.065,1.364);
 tex('stone','#b7b3a8',0,.069,.382,w,.082,.763);
 tex('roof','#adaba1',0,4.249,-d/2,size,.154,d);
 box('#ede9db',0,3.289,-d/2,size,.181,d);
 box(wall,0,1.767,-d+.085,size,3.216,.17);
 box('#9c9990',0,3.124,.033,size,.281,.261);
 for(const k of [-1,1]){
  box(wall,k*3.118,1.693,-d/2,.164,3.161,d);
  box('#9b9c92',k*3.278,2.218,-d/2,.196,4.427,d);
  box('#98958c',0,3.778,k>0?-.126:-d+.143,size,1.129,.286);
  box('#817a70',k*2.859,1.627,.095,1.046,3.018,.121);
  for(let j=0;j<5;j++)tex('stone',j%2?'#aba7a2':'#aba9a1',k*2.859,.436+j*.592,.126,1.051,.583,.248);
  box('#e8e3d0',k*2.391,1.669,.213,.072,2.981,.099);
  if(meal){
   box('#f8eace',k*3.015,1.581,-d/2,.026,.234,d-.22);
   box('#b23b32',k*2.989,1.581,-d/2,.039,.166,d-.22);
  }
  for(const v of [-1.358,-3.742,-6.081])tex('lamp','#fff2d4',k*1.241,3.15,v,.427,.061,.259);
 }
 // Enclose the shared back service wall. Each bay has a service door,
 // fan louvres and a drain leading down the right-hand pier.
 tex('stone','#a99f88',0,1.701,-d-.018,size,3.272,.093);
 box('#576363',-1.612,1.232,-d-.083,1.127,2.19,.063);
 box('#d8d1b8',-1.175,1.204,-d-.14,.137,.047,.092);
 box('#474f50',1.124,2.017,-d-.094,1.116,.757,.067);
 for(let i=-3;i<=3;i++)box('#828d87',1.124,2.02+i*.09,-d-.138,1.016,.043,.074);
 round('#727671',2.767,2.175,-d-.185,.103,4.222,.103);
 for(const y of [.48,1.957,3.889])box('#565c58',2.767,y,-d-.109,.163,.099,.197);
 box('#64666a',0,3.867,.497,size,1.181,1.738);
 sign(0,3.875,1.379,6.584,1.051,2,731);
 box('#f3eed9',0,3.264,.537,size,.087,1.645);
 // Shutters, adjustable canvas, scalloped hem and tracks.
 const bottom=meal?2.61:2.946;
 for(let i=0;i<(meal?10:5);i++)box(i%2?'#99948a':'#b3aca1',0,bottom+i*.064,.264,4.785,.061,.306);
 if(!meal&&p.id!==teaShops[0]&&p.id!==teaShops[1]&&p.id!==noodleShops[3]&&p.id!==noodleShops[0]&&p.id!==chengShopId){
  const canvas=p.id===noodleShops[1]?'#8daace':p.id===noodleShops[2]?'#be7881':null;
  box(canvas??'#dbd4c1',0,2.859,.759,4.873,.091,1.143);
  for(let i=-15;i<=15;i++)ball(canvas??'#dcd6bf',i*.156,2.778,1.298,.225,.197,.049);
  box(canvas??'#cec6b9',0,2.806,1.295,4.891,.119,.054);
 }
 for(const k of [-1,1]){
  const edge=k*opening/2,span=2.354-opening/2,u=k*(2.354+opening/2)/2;
  box(metal,edge,1.426,.132,.065,2.579,.093);
  box(metal,k*2.312,1.451,.147,.08,2.632,.146);
  for(const y of [.213,2.531])box(metal,u,y,.131,span,.052,.115);
  for(const y of [.241,2.475])tex('glass','#8b9694',u,y,.125,span-.094,.045,.052);
  if(copy){
   box('#646565',u,.609,.127,span-.06,.734,.074);
   sign(u,.606,.177,span-.217,.54,k<0?746:952,k<0?808:1017);
  }
  // Fold the glass door leaves against the sides of the passage.
  for(const y of [.228,2.51])box(metal,edge,y,.594,.052,.061,.932);
  box(metal,edge,1.369,1.051,.052,2.321,.052);
  box('#b8b6ac',edge+k*.059,1.327,.889,.039,.585,.045);
  if(copy){
   box('#626364',edge,.595,.589,.056,.674,.834);
   for(let i=-2;i<=2;i++)box('#d4be83',edge-k*.032,.585+i*.08,.598,.014,.023,.425);
  }
 }
 box(metal,0,2.548,.126,4.773,.067,.081);
 if(!meal)tex('glass','#6d7e7b',0,2.689,.132,4.602,.201,.049);
 const fan=(u,y,v,b)=>{
  box('#d6d3c6',u,y,v,b,.74*b,.412);
  const x=u-b*.084;
  ball('#5a615e',x,y,v+.217,b*.598,b*.596,.045);
  for(let j=-5;j<=5;j++){
   const r=b*.566*Math.sqrt(1-j*j/33);
   box('#a9aba2',x,y+j*b*.049,v+.249,r,.018,.019);
  }
  for(let j=-3;j<=3;j++)box('#909590',u+.352*b,y+j*.056,v+.221,.144,.018,.017);
 };
 if(copy){
  fan(2.786,2.549,.522,.883);fan(2.687,.628,.665,1.029);
  round('#829b9d',1.979,.374,.612,.296,.452,.292);
  ball('#bad6d8',1.973,.648,.613,.32,.34,.346);
 }
 if(p.id===agency){
  sign(1.681,1.475,.176,1.047,1.936,746,1020);
  solid.box('#ad4337',...at(2.548,1.008,.619),.038,1.601,.043,p.angle,0,-.135);
  box('#726660',2.441,.22,.623,.446,.121,.178);
  for(let i=-4;i<=4;i++)box('#8c8881',2.44+i*.049,.154,.623,.043,.087,.173);
  round('#70412c',-1.677,.443,-.551,.497,.536,.463);
  for(let j=0;j<12;j++)ball(j%2?'#65834c':'#465c33',-1.677+.199*Math.cos(j),.859+.201*Math.sin(j*2),-.558+.15*Math.sin(j),.284,.336,.249);
 }
 const extra=p.id===teaShops[3]?addShuguangClinicShutter(p,parts):null;
 const goods=isSoupRow(p.id)?addSoupRowRoom(p,parts,fan):isNoodleShop(p.id)?addNoodleRoom(p,parts,fan):isTeaShop(p.id)?teaRoom(p,parts):meal?addChickenRoom(parts):addOffice(parts,copy);
 return {record,extra,detail:{id:p.id,role:p.role,goods,doorCenter:at(0,0,0),doorWidth:opening-.069,
  apron:p.apron,front:'open-shop',signStyle:'shuguang-single-storey',facadePhotoReviewed:p.id!==teaShops[3]&&p.id!==leiSoupId,
  interiorPhoto:meal||p.id===leiSoupId||p.id===noodleShops[3],entryPhoto:p.id===huiliId||p.id===agency||p.id===noodleShops[2],estimatedInterior:true,walkIn:true}};
}

function addChickenRoom({box,tex,round,ball,sign}){
 const wood='#8a4c2e',dark='#55342b',oak='#a6683f',silver='#babab0';
 // Service counter, rows of bottles, kitchen racks and the orange rice pot.
 box(dark,-2.366,.746,-3.449,1.219,1.166,4.434);
 box(wood,-2.241,1.359,-3.449,1.431,.104,4.519);
 for(let j=0;j<3;j++){
  const y=.311+j*.333;
  box(wood,-1.627,y,-3.45,.288,.054,4.356);
  for(let i=0;i<16;i++){
   const v=-1.571-i*.241,col=['#513828','#4b592c','#cc7240','#d8c17b'][(i+j)%4];
   round(col,-1.594,y+.128,v,.125,.196,.129);
   round(col,-1.594,y+.258,v,.061,.085,.062);
   round('#e9c981',-1.594,y+.152,v,.132,.066,.132);
   round(i%2?'#b03721':'#e5c49a',-1.594,y+.297,v,.071,.025,.071);
  }
 }
 for(let j=0;j<5;j++){
  const v=-1.58-j*.192;
  box(j%2?'#398571':'#9a4736',-1.702,1.544,v,.053,.256,.176);
  box('#e9dfbd',-1.668,1.573,v,.021,.137,.116);
 }
 for(const x of [-2.946,-1.407]){
  for(const z of [-6.294,-7.12])box(silver,x,1.546,z,.049,2.746,.055);
 }
 for(const y of [.682,1.328,1.977,2.561]){
  box(silver,-2.182,y,-6.711,1.616,.059,.885);
  for(let j=0;j<3;j++)box(j%2?'#a98568':'#c3a88c',-2.682+j*.496,y+.193,-6.766,.463,.313,.452);
 }
 round('#cc6435',-2.145,1.579,-4.713,.529,.327,.529);
 round('#343c3b',-2.145,1.766,-4.713,.549,.066,.549);
 box('#292e31',-2.145,1.831,-4.713,.179,.066,.085);
 for(const x of [-.579,1.532]){
  box('#543f34',x,2.251,-7.254,1.472,1.243,.077);
  if(x>0)sign(x,2.249,-7.208,1.373,1.145,746,1020);
  else{
   box('#ddb167',x,2.249,-7.208,1.381,1.163,.029);
   box('#a53424',x,2.249,-7.182,1.273,1.075,.031);
   for(let j=-3;j<=3;j++)box('#f3d9a5',x,2.206+j*.117,-7.153,.685+.27*Math.cos(j*3),.028,.022);
  }
 }
 for(const k of [-1,1])box(k<0?'#ae3026':'#9c2b1f',.433+k*.039,2.357,-7.128,.066,.562,.079);
 box('#fff5df',0,1.582,-7.315,5.952,.236,.043);
 box('#ad3130',0,1.582,-7.285,5.95,.154,.033);
 // Three wood-grain tables. Keep their stools out of the central aisle.
 for(const v of [-1.984,-4.027,-6.071]){
  const x=2.037;
  box(wood,x,.938,v,1.653,.108,1.122);
  for(let j=0;j<12;j++)box(j%2?'#a7643a':'#9b5e3b',x,.994,v+(j-5.5)*.091,1.637,.009,.09);
  for(const k of [-1,1]){
   for(const side of [-1,1])box(dark,x+k*.694,.536,v+side*.464,.079,.74,.079);
   for(const xx of [1.591,2.438]){
    round(wood,xx,.609,v+k*.749,.396,.091,.396);
    round(dark,xx,.378,v+k*.749,.094,.413,.094);
    round('#f2f0e1',xx,1.055,v+k*.41,.137,.109,.137);
    round('#7a543f',xx,1.112,v+k*.41,.114,.009,.114);
   }
  }
  box('#dacba6',2.741,1.079,v+.265,.162,.159,.332);
  round('#bd9174',2.731,1.119,v-.137,.163,.248,.164);
  for(let i=-3;i<=3;i++)round('#e3bf89',2.726+i*.017,1.323,v-.134+.027*Math.sin(i*2),.012,.251,.012);
 }
 // A broad metal platter with sauce, uneven pieces of chicken, potato
 // wedges and thin pepper strips, served with paper cups and chopsticks.
 for(const [width,y,col] of [[.733,1.016,'#a27033'],[.821,1.045,'#d6a959'],[.862,1.074,'#c4bdae'],[.795,1.084,'#9b4b21']])
  round(col,2,y,-1.985,width,.033,width);
 for(let j=0;j<59;j++){
  const a=j*2.39996,r=.35*Math.sqrt(j/59);
  const x=2+r*Math.cos(a),z=-1.985+r*Math.sin(a),y=1.115+.099*(1-r/.35);
  const col=['#dba14a','#935133','#b5723e','#dd9d43','#47703a','#a53821','#bc7944'][j%7];
  if(j%7===4||j%7===5){
   for(let k=-1;k<=1;k++)ball(col,x+.037*k*Math.cos(a),y+.015*(1-k*k),z+.033*k*Math.sin(a),.064,.035,.046);
  }else if(j%3===0)box(col,x,y,z,.065+Math.abs(Math.cos(j))*.045,.064,.074);
  else{
   ball(col,x,y,z,.133,.066,.097);
   ball(j%2?'#8c4624':col,x+.035,y+.022,z+.021,.057,.041,.065);
  }
 }
 for(const k of [-1,1])box('#e7c795',1.416+k*.018,1.007,-1.958,.012,.013,.442);
 round('#ece1ca',1.408,1.049,-2.317,.187,.098,.189);
 round('#bdb29f',1.408,1.097,-2.317,.155,.006,.156);
 return 3;
}

function addOffice({box,tex,ball,round,sign},copy){
 const cream='#e3ddca',edge='#9c7853',steel='#6c7474',blue='#4e7d85';
 // The agency photo shows a long low right-hand desk and brochure stands.
 for(let i=0;i<2;i++){
  const z=-2.174-2.457*i;
  box(cream,2.241,.714,z,1.095,1.092,2.344);
  box('#b58264',2.205,1.287,z,1.218,.067,2.419);
  box(edge,1.675,1.169,z,.069,.077,2.33);
  box(steel,2.307,1.549,z-.438,.187,.459,.111);
  box('#373d41',2.307,1.716,z-.438,.124,.562,.721);
  box('#90abb9',2.239,1.717,z-.438,.027,.49,.656);
  for(let j=0;j<4;j++)box(j%2?cream:'#f9ebcb',1.943,1.334+.023*j,z+.285,.475,.023,.621);
  if(copy){
   box('#d7d4ca',-2.134,.811,z,1.229,1.273,1.474);
   box(steel,-2.134,1.428,z,1.276,.153,1.482);
   box('#e4e1d6',-2.098,1.571,z,1.193,.18,1.315);
   box('#4a5051',-1.514,1.195,z,.067,.178,.967);
   box('#f6f4e6',-1.39,1.139,z,.403,.026,.643);
   for(let j=0;j<3;j++)box(steel,-1.515,.489+.181*j,z,.047,.052,.784);
  }else{
   box('#b4a483',-2.682,.96,z,.541,1.571,1.283);
   for(let j=0;j<4;j++){
    box(cream,-2.437,.536+.343*j,z,.316,.046,1.273);
    for(let k=-2;k<=2;k++)box([blue,'#d9bb83','#a3543c'][(k+j+3)%3],-2.461,.696+.343*j,z+k*.241,.092,.279,.211);
   }
   box('#d9c78e',-1.67,.681,z,.751,.146,.645);
   box('#7f6955',-1.982,1.035,z,.092,.624,.627);
   for(const k of [-1,1])box(steel,-1.676,.394,z+k*.268,.528,.453,.077);
  }
 }
 for(let i=-2;i<=2;i++){
  const x=i*1.066;
  if(copy){
   for(let k=-1;k<=1;k++)round(k?'#e3dcca':'#f3f0e3',x+k*.202,.896,-6.853,.175,1.421,.176);
   box(edge,x,.625,-6.681,.779,.192,.068);
   box('#62594f',x,2.282,-7.212,.963,.669,.081);
   box(['#ca8669','#a3bcbf','#9aafa0','#cdc6a3','#bda18e'][i+2],x,2.281,-7.16,.864,.579,.051);
   for(let k=-2;k<=2;k++)box('#eee6d1',x,2.282+k*.082,-7.121,.498+.133*Math.sin(k+i),.027,.017);
  }else if(i===0){
   box('#654f41',x,1.985,-7.17,1.674,1.568,.123);
   sign(x,1.985,-7.091,1.606,1.501,747,1021);
  }else if(Math.abs(i)===2){
   box(cream,x,.758,-6.969,1.617,1.159,.589);
   for(const k of [-1,1]){
    box('#c6c2b6',x+k*.395,.744,-6.653,.772,1.057,.052);
    box(steel,x+k*.073,.789,-6.598,.033,.194,.044);
   }
   for(const y of [1.366,1.858,2.336]){
    box(edge,x,y,-7.041,1.625,.052,.462);
    for(let j=-5;j<=5;j++){
     const col=[blue,'#86775c','#e2c797','#734138'][(j+6+Math.round(y*7))%4];
     box(col,x+j*.132,y+.206,-7.01,.123,.356,.294);
     box('#e2d7c2',x+j*.132,y+.281,-6.854,.076,.067,.029);
    }
   }
  }
 }
 return copy?2:20;
}
