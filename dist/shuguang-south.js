import {eastShops,paintEastShop,addEastRoom} from './shuguang-east.js';
import {addSouthWindows,addSouthLaneRoom,paintSouthLane,southLaneIds} from './shuguang-lane.js';
import {clearanceRect} from './road-clearance.js';
import {campusCommerceShops} from './campus-commerce-data.js';

const chicken='B0FFGWROYK',rice='B0G304GSRS',deli='B0I25UD8C8',foot='B0G21XDBJ0';
export const southShopIds=[chicken,rice,deli,foot,...southLaneIds];
export const isSouthShop=id=>southShopIds.includes(id)||eastShops.includes(id);

// 底图记录各自的高德点。门柱、蓝排风管、窗栏和冰柜在相邻照片中
// 连续出现，渲染时把分散的独立铺房投到同一栋住宅的南面。
const pitch=5.03;
const bayScale=id=>(eastShops.includes(id)?5.8:pitch)/6.45;
export function southProjection(p){
 if(!isSouthShop(p.id)||p.southRow)return p;
 const east=eastShops.includes(p.id),scale=bayScale(p.id);
 const anchor=campusCommerceShops.find(q=>q.id===(east?eastShops[0]:chicken));
 // Three intervening windows appear between the four east shop signs.
 const shift=east?-8.604+eastShops.indexOf(p.id)*11.6:-9.731+southShopIds.indexOf(p.id)*pitch;
 const angle=anchor.angle,s=Math.sin(angle),c=Math.cos(angle);
 const x=anchor.x+shift*c,z=anchor.z-shift*s,w=6.4*scale;
 return {...p,x,z,w,angle,southRow:true,base:anchor.base,levels:0,hostId:anchor.hostId,
  ring:undefined,depth:undefined,newBuilding:false,apron:clearanceRect(x+.7*s,z+.7*c,w,1.4,angle),
  placementEstimated:true,locationStatus:'photo sequence, bay width estimated',
  offsetMetres:Math.hypot(x-p.poiPosition[0],z-p.poiPosition[1])};
}

// The original fixture plans use a 6.45 m module. Fit only their lateral
// coordinates and widths, retaining shelf heights, thresholds and depth.
function fitBay(parts,scale){
 const adapt=fn=>(col,x,y,z,w,h,d)=>fn(col,x*scale,y,z,w*scale,h,d);
 return {...parts,at:(x,y,z)=>parts.at(x*scale,y,z),box:adapt(parts.box),round:adapt(parts.round),ball:adapt(parts.ball),
  tex:(kind,col,x,y,z,w,h,d)=>parts.tex(kind,col,x*scale,y,z,w*scale,h,d),
  sign:(x,y,z,w,h,l,r)=>parts.sign(x*scale,y,z,w*scale,h,l,r)};
}

// Read centres from the same facade points as the shop renderer. Older
// street photos disagree about which neighbour was left of the deli.
export function southRecesses(host){
 const c=Math.cos(host.angle),s=Math.sin(host.angle);
 return campusCommerceShops.filter(p=>isSouthShop(p.id)).map(southProjection).filter(p=>p.hostId===host.id).map(p=>{
  const u=(p.x-host.x)*c-(p.z-host.z)*s,scale=bayScale(p.id);
  return {lo:u-3.009*scale,hi:u+3.009*scale,depth:6.819,aisle:1.798*scale,walk:5.217};
 }).sort((a,b)=>a.lo-b.lo);
}

export function southSign(ctx,x,y,id){
 if(eastShops.includes(id))return paintEastShop(ctx,x,y,id);
 if(southLaneIds.includes(id))return paintSouthLane(ctx,x,y,id);
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 const fill=(col,u,v,w,h)=>{ctx.fillStyle=col;ctx.fillRect(x+u,y+v,w,h);};
 const text=(s,u,v,w,size,col,font='"Microsoft YaHei",sans-serif')=>{
  ctx.fillStyle=col;ctx.font='bold '+size+'px '+font;ctx.fillText(s,x+u,y+v,w);
 };
 const raised=(s,u,v,w,size,col,font)=>{text(s,u+5,v+6,w,size,'#422a26',font);text(s,u,v,w,size,col,font);};
 const kai='KaiTi,serif';
 if(id===chicken){
  fill('#e0a052',0,0,1024,128);
  raised('瑞',80,34,93,59,'#fff7de',kai);raised('氏',80,94,93,59,'#fff7de',kai);
  raised('大 盘 鸡',367,59,450,98,'#fff8e4',kai);
  [...'鸡块面'].forEach((s,i)=>raised(s,665,20+i*40,61,39,'#a4332a'));
  fill('#ae2726',732,0,292,128);
  ['生意兴隆年年旺','财源广进天天发'].forEach((s,i)=>{
   [...s].forEach((ch,j)=>text(ch,805+i*145,10+j*18,105,16,'#f9cc72',kai));
  });
 }else if(id===rice){
  fill('#a8353f',0,0,1024,128);
  [...'香满堂'].forEach((s,j)=>text(s,74+j*13,21+j*41,64,38,'#f2bf52',kai));
  text('过桥米线 香辣虾',420,64,556,86,'#ffe18a');
  for(let j=0;j<7;j++){
   fill('#f9e8cb',747,3+j*18,256,16);
   ctx.fillStyle=['#db9963','#a24234','#978041'][j%3];ctx.beginPath();
   ctx.ellipse(x+873,y+11+j*18,83,7,0,0,Math.PI*2);ctx.fill();
  }
 }else if(id===deli){
  fill('#c8c7bd',0,0,1024,128);
  [...'古楼兰'].forEach((ch,i)=>{
   ctx.fillStyle='#145649';ctx.beginPath();ctx.arc(x+57+i*107,y+64,49,0,Math.PI*2);ctx.fill();
   text(ch,57+i*107,63,76,61,'#ffe579',kai);
  });
  raised('熟肉店',518,59,362,92,'#c32c37');
  fill('#ac4342',732,0,292,128);fill('#eeebcd',735,3,283,122);
  [...'古楼兰'].forEach((ch,j)=>text(ch,755,21+j*28,35,23,'#b94936',kai));
  text('卤 煮 拌',885,18,119,19,'#584035',kai);
  for(let j=0;j<5;j++){
   const u=812+j%3*79+(j<3?0:32),v=50+Math.floor(j/3)*47;
   ctx.fillStyle='#dcb268';ctx.beginPath();ctx.ellipse(x+u,y+v,34,17,0,0,Math.PI*2);ctx.fill();
   for(let i=0;i<18;i++)fill(['#9e4522','#d58039','#74844b','#963416'][i%4],u+Math.sin(i)*23,v+Math.cos(i*5)*9,8,6);
  }
 }else{
  fill('#464c50',0,0,1024,128);
  raised('赵 氏 修 脚',362,64,610,74,'#faf7e8');
  fill('#c2dbc8',732,0,292,128);
  text('赵氏修脚',878,62,252,47,'#295754',kai);
 }
 ctx.restore();
}

function condenser({box,at,solid},p,u,y,z){
 box('#d3cfc1',u,y,z,1.033,.721,.424);
 solid.part('stem','#5b6263',...at(u-.128,y,z+.222),.612,.031,.612,p.angle,Math.PI/2);
 for(let i=-4;i<=4;i++)box('#bdbdb2',u-.128,y+i*.055,z+.253,.553*Math.sqrt(1-i*i/25),.019,.024);
 for(let i=0;i<6;i++)box('#868a82',u+.346,y+.079-i*.053,z+.221,.144,.027,.019);
}

function kitchen(p,parts){
 const {box,ball,round,sign,tex,solid,at}=parts;
 const rui=p.id===chicken;
 if(rui){
  for(const k of [-1,1])sign(k*2.372,1.522,.245,.349,2.039,k<0?733:878,k<0?876:1021);
  condenser(parts,p,-2.291,.671,.584);
  for(let i=0;i<28;i++)tex('lamp','#ffe5aa',i*.223-3.012,3.114,1.031,.048,.066,.065);
  box('#c8b6a0',2.5,1.051,.588,1.123,.077,.586);
  round('#4e4f43',2.5,.67,.59,.092,.786,.092);
  for(let j=0;j<2;j++){
   const z=.757+j*.357;
   box('#886448',-2.637,1.159,z,1.033,.035,.042);
   for(let k=0;k<5;k++)box(k%2?'#945136':'#975c51',-3.043+k*.206,.916,z,.146,.505,.056);
   for(const k of [-1,1])box('#675545',-2.637+k*.513,.733,z,.042,.885,.043);
  }
 }else{
  // Box extractor with a round metal outlet, the photo strip and mop bucket.
  box('#91897d',-2.612,2.518,.489,1.137,.748,.68);
  solid.part('stem','#b6b3a7',...at(-2.468,2.548,1.018),.635,.451,.639,p.angle,Math.PI/2);
  solid.part('stem','#5e615e',...at(-2.468,2.548,1.249),.529,.039,.53,p.angle,Math.PI/2);
  sign(-2.431,1.462,.271,.475,1.477,736,1017);
  for(let i=0;i<3;i++)box(i===1?'#d7bd8b':'#ad8052',-1.756,.519+i*.367,.618,.708,.356,.451);
  round('#d1c9ad',-2.66,.553,.63,.443,.414,.442);
  solid.box('#846245',...at(-2.757,1.042,.621),.039,1.25,.041,p.angle,0,.205);
  for(let i=0;i<2;i++)solid.part('stem','#cfc5ae',...at(2.439,.862+i*.125,.337+i*.071),1.063,.052,1.063,p.angle,Math.PI/2);
 }
 // Dining rooms are estimated behind the documented street thresholds.
 for(const k of [-1,1])for(let j=0;j<2;j++){
  const u=k*1.974,v=-1.779-j*2.22;
  box(rui?'#99643e':'#d3b894',u,1.069,v,1.551,.092,1.084);
  for(const a of [-1,1]){
   for(const b of [-1,1])box('#524c41',u+a*.631,.688,v+b*.421,.057,.709,.056);
   box(rui?'#8b5130':'#af5941',u,.731,v+a*.758,1.298,.068,.364);
   for(const b of [-1,1])box('#594a3b',u+b*.503,.53,v+a*.758,.052,.359,.219);
   for(const b of [-1,1])box('#d2a771',u+a*.441+b*.018,1.125,v,.015,.017,.412);
  }
  const dish=rui?.666:.488;
  round(rui?'#ebe3d1':'#474646',u,1.193,v,dish,.151,dish);
  round(rui?'#a04927':'#ca7237',u,1.266,v,dish*.906,.022,dish*.906);
  for(let i=0;i<29;i++){
   const t=i*2.4,a=Math.sqrt(i/29)*dish*.373;
   ball((rui?['#b75824','#cd8f4a','#607532','#a52e21']:['#edcc97','#dcb67b','#63813d','#b8421e'])[i%4],
    u+Math.sin(t)*a,1.293+Math.cos(i)*.017,v+Math.cos(t)*a,rui?.105:.109,rui?.081:.028,rui?.082:.038);
  }
 }
 box('#999b8f',-.438,.942,-5.946,3.694,1.196,.674);
 box('#c9c7b6',-.438,1.566,-5.92,3.836,.084,.726);
 box('#747872',-.431,2.623,-6.283,3.914,.383,.74);
 for(let i=0;i<9;i++)round('#e6deca',-1.849+i*.352,1.651,-5.894,.277,.108,.279);
 box('#d0cabb',2.225,1.483,-6.031,1.217,2.274,1.046);
 box('#737775',2.225,1.858,-5.493,1.223,.047,.037);
 return 4;
}

function deliRoom(p,{box,ball,sign,tex,solid,at,round}){
 // Poster and freezer arrangement follow the view from the open door.
 sign(-.441,2.131,-6.656,3.568,1.827,734,1021);
 box('#e6dfd0',1.949,1.54,-6.666,1.184,2.43,.064);
 box('#d5c6b0',1.945,1.885,-6.615,1.179,.032,.05);
 box('#646058',-.271,.821,-6.042,3.309,.952,1.123);
 tex('glass','#91a6a0',-.271,1.325,-6.042,3.263,.082,1.068);
 for(let i=0;i<2;i++){
  const v=-1.911-i*2.461;
  box('#a09988',-2.268,.801,v,1.329,.903,2.333);
  tex('glass','#82958d',-2.268,1.301,v,1.281,.086,2.244);
  for(const k of [-1,1])box('#d7d3c3',-2.271+k*.622,1.352,v,.064,.055,2.297);
  box('#9e4331',-1.595,1.089,v,.033,.065,2.302);
 }
 for(let j=0;j<3;j++){
  box('#69584a',-2.687,1.572+j*.402,-4.499,.463,.047,3.052);
  for(let i=0;i<10;i++){
   const y=1.759+j*.402,z=-3.19-i*.296;
   box(['#ad433c','#bb8432','#f1d896','#6d7c47'][(i+j)%4],-2.661,y,z,.321,.316,.243);
   box('#f8dbab',-2.492,y+.032,z,.021,.129,.194);
   box('#85512b',-2.479,y+.061,z,.009,.029,.116);
  }
 }
 for(let i=-2;i<=2;i++)box('#b4ab99',2.121,.785,-3.167+i*.941,1.412,.863,.941);
 box('#864025',2.121,1.243,-3.167,1.413,.085,4.674);
 for(let j=0;j<6;j++){
  const v=-1.268-j*.737;
  box('#c6a282',2.131,1.308,v,1.269,.054,.687);
  for(let i=0;i<14;i++){
   const x=1.663+(i%5)*.236,z=v+Math.floor(i/5)*.192-.197;
   ball(['#b56233','#8e3c22','#d08a45','#8e4a26'][j%4],x,1.391,z,.277,.151,.207);
   if(j%2)ball('#d9ad78',x-.091,1.43,z,.101,.078,.101);
  }
 }
 for(const v of [-.838,-3.149,-5.472]){
  for(let i=0;i<7;i++){
   const a=i*.216;
   solid.box('#5a5349',...at(2.118-.707*Math.cos(a),1.269+.707*Math.sin(a),v),.046,.174,.052,p.angle,0,-a);
  }
 }
 for(let i=0;i<6;i++){
  const z=-1.276-i*.737;
  box('#e1c5a0',1.394,1.196,z,.048,.111,.331);
  box('#983922',1.366,1.196,z,.014,.043,.165);
 }
 box('#655445',1.936,1.986,-3.15,1.028,.061,4.683);
 tex('lamp','#ffb16a',1.952,1.93,-3.15,.063,.049,4.625);
 for(let i=0;i<11;i++)ball(i%3?'#ebcb94':'#a66a34',1.943,2.106,-1.192-i*.381,.511,.186,.314);
 // Dustpan, long handles, wall lamp and little woven bin.
 box('#9c463b',2.291,.382,.638,.542,.069,.382);
 solid.box('#897963',...at(2.354,1.044,.572),.044,1.359,.041,p.angle,0,-.117);
 round('#9a7c5e',2.829,.551,.607,.368,.428,.379);
 for(let i=0;i<5;i++)round('#bf9f74',2.829,.419+i*.07,.607,.384,.027,.384);
 box('#685644',2.618,1.944,.398,.273,.882,.252);
 tex('lamp','#ffe4ab',2.627,1.944,.536,.194,.714,.05);
 return 36;
}

function footRoom({box,round,tex,sign}){
 sign(0,2.12,-6.661,1.547,.629,735,1020);
 for(const k of [-1,1]){
  const u=k*1.926;
  for(let j=0;j<2;j++){
   const v=-1.392-j*2.223;
   box('#806d5f',u,.637,v,1.336,.579,1.029);
   box('#ae9a88',u,.963,v,1.324,.186,1.052);
   box('#8a7265',u,1.33,v-.494,1.331,.932,.236);
   for(const a of [-1,1])box('#745747',u+a*.61,1.073,v,.142,.416,1.042);
   round('#a5774e',u,.547,v+.815,.614,.384,.608);
   round('#5f5d51',u,.746,v+.815,.543,.025,.539);
   box('#e6dfce',u,1.474,v-.363,.818,.551,.071);
  }
  for(let j=0;j<5;j++){
   box('#dcd3c1',u,.514+j*.386,-6.301,1.404,.057,.689);
   for(let i=0;i<4;i++)box(j%2?'#b6c5ab':'#ead8b9',u-.478+i*.317,.701+j*.386,-6.351,.265,.304,.405);
  }
 }
 tex('lamp','#edffea',0,3.089,-2.913,2.482,.074,.26);
 return 8;
}

export function addSouthShop(p,unscaled){
 const scale=bayScale(p.id),parts=fitBay(unscaled,scale);
 if(p.id===southLaneIds[2]){
  // This atlas strip belongs to the breakfast shop, but the windows
  // align to the westernmost restaurant.
  const delta=-6*pitch;
  const move=fn=>(col,x,...rest)=>fn(col,x+delta,...rest);
  addSouthWindows({box:move(unscaled.box),round:move(unscaled.round),
   fan:(x,y,z)=>unscaled.solid.part('stem','#6c7373',...unscaled.at(x+delta,y,z),.54,.035,.524,p.angle,Math.PI/2),
   tex:(kind,col,x,...rest)=>unscaled.tex(kind,col,x+delta,...rest),
   sign:(x,...rest)=>unscaled.sign(x+delta,...rest)});
 }
 const {box,tex,sign,at,ball}=parts;
 const rui=p.id===chicken,meat=p.id===deli;
 const edge=rui?'#e3a429':p.id===rice?'#9d3c37':'#646364';
 tex('paving',meat?'#cfc1aa':'#b9b1a6',0,.231,-3.374,6.009,.172,6.848);
 tex('stone','#acaba1',0,.23,.678,6.4,.165,1.359);
 if(eastShops.includes(p.id))tex('stone','#989388',0,.164,1.468,6.4,.123,.397);
 box('#f0e7d5',0,3.223,-3.36,6.013,.158,6.74);
 box('#ede5d6',0,1.732,-6.732,6.003,2.836,.111);
 for(const k of [-1,1]){
  box('#e4dbcb',k*2.954,1.725,-3.376,.102,2.863,6.756);
  box(edge,k*2.608,1.728,.085,1.179,3.012,.234);
  for(const u of [1.02,2.036])box('#3e3d38',k*u,1.592,.169,.065,2.576,.134);
  for(const y of [.355,2.686])box('#383c3c',k*1.537,y,.177,1.067,.056,.123);
  for(const y of [.391,2.642])tex('glass','#7a8f91',k*1.54,y,.143,.974,.052,.074);
  // Folded door leaves and handles, no glass across the entrance.
  for(const z of [-.774,.095])box('#514f48',k*.964,1.512,z,.058,2.281,.056);
  for(const y of [.384,2.631])box('#524d48',k*.964,y,-.334,.058,.052,.908);
  box('#b2ac96',k*.908,1.576,-.677,.049,.654,.05);
  for(const v of [-1.747,-4.597])tex('lamp','#ffe9c4',k*1.369,3.12,v,.521,.044,.333);
 }
 for(let i=0;i<5;i++)box(i%2?'#8d887a':'#aaa393',0,2.764+i*.072,.162,4.156,.069,.214);
 box('#666461',0,3.611,.488,6.439,1.104,1.053);
 sign(0,3.614,1.024,6.368,1.036,2,729);
 if(meat){
  condenser(parts,p,-2.535,2.378,.423);
  box('#bca590',0,2.843,.643,4.091,.085,.989);
  for(let i=-12;i<=12;i++)ball('#bca590',i*.159,2.773,1.117,.221,.197,.047);
 }
 const ac=(...xyz)=>condenser(parts,p,...xyz);
 const goods=eastShops.includes(p.id)?addEastRoom(p,parts,ac):
  southLaneIds.includes(p.id)?addSouthLaneRoom(p,parts,ac):
  meat?deliRoom(p,parts):p.id===foot?footRoom(parts):kitchen(p,parts);
 return {id:p.id,role:p.role,doorCenter:at(0,0,0),doorWidth:1.756*scale,apron:p.apron,goods,walkIn:true,
  front:'recessed-shop',signStyle:'shuguang-south',facadePhotoReviewed:true,interiorPhoto:meat||p.id===eastShops[2],estimatedInterior:true};
}
