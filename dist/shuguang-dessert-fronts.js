import {clearanceRect} from './road-clearance.js';

const sport='B0JAFUCU2Q',durian='B0JRL57MT5',cake='B0KDSSUWOH',salon='B0FFG4W3BC',print='B0K1GH02Z9';
const board={
 [sport]:['#f5f6f4','#32383c','中国体育彩票'],
 [durian]:['#b89b84','#fff5df','榴莲满满'],
 [cake]:['#a36a52','#fff5e6','HOU HOU'],
 [salon]:['#32855c','#fffbee','植物染发　发 缘 地'],
 [print]:['#edebe5','#46483f','图 文 广 告']
};
export const isDessertRow=id=>Object.hasOwn(board,id);

// The dated POIs are retained as source data. The two neighbouring pairs in
// the photos share an awning. Project the shorter units onto that street line.
export function dessertProjection(p){
 const shift=p.id===cake?-42.065:p.id===durian?-2.147:0;
 if(!shift||p.photoPair)return p;
 const c=Math.cos(p.angle),s=Math.sin(p.angle),x=p.x+shift*c,z=p.z-shift*s;
 const move=ring=>ring.map(([u,v])=>[u+shift*c,v-shift*s]);
 return {...p,photoPair:true,x,z,ring:move(p.ring),apron:move(p.apron),offsetMetres:Math.hypot(x-p.poiPosition[0],z-p.poiPosition[1]),
  placementEstimated:true,locationStatus:'photo pair, shop widths estimated'};
}

export function dessertArt(ctx,x,y,id){
 const [bg,ink,title]=board[id];
 ctx.fillStyle=bg;ctx.fillRect(x,y,1024,128);
 ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font='bold 78px "Microsoft YaHei",sans-serif';
 if(id===cake){
  ctx.font='bold 53px Arial';ctx.fillText(title,x+252,y+38,461);
  ctx.font='bold 32px "Microsoft YaHei",sans-serif';ctx.fillText('甜品　面包　咖啡　炒酸奶',x+682,y+94,620);
 }else if(id===sport){
  ctx.fillText(title,x+608,y+55,705);
  ctx.fillStyle='#c63745';ctx.fillRect(x+80,y+110,882,14);
  for(let j=0;j<5;j++){
   ctx.save();ctx.translate(x+144,y+54);ctx.scale(1.41,1);ctx.rotate(j*Math.PI*.4);
   ctx.fillStyle=['#cf3443','#22875c','#ecb128','#267ba4','#2a3142'][j];ctx.fillRect(9,-6,38,12);ctx.restore();
  }
 }else if(id===durian){
  ctx.fillText(title,x+593,y+61,506);
  ctx.font='bold 16px "Microsoft YaHei",sans-serif';ctx.fillText('千层榴莲饼',x+898,y+111,164);
  ctx.fillStyle='#df963c';ctx.beginPath();
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16,r=i%2?36:46;
   ctx.lineTo(x+214+1.28*r*Math.cos(a),y+63+r*Math.sin(a));
  }
  ctx.closePath();ctx.fill();
  for(const [r,col] of [[15,'#ffedc3'],[7,'#372a24']]){
   ctx.fillStyle=col;ctx.beginPath();ctx.arc(x+228,y+58,r,0,Math.PI*2);ctx.fill();
  }
 }else{
  if(id===salon){ctx.fillStyle='#6eae78';ctx.fillRect(x,y,505,128);ctx.fillStyle=ink;}
  ctx.fillText(title,x+511,y+65,935);
 }
}

export function addDessertFront(p,parts){
 const {box,tex,sign,at,solid,ball,round}=parts;
 const {id,w,depth:d}=p,half=w/2,door=id===cake?-1.27:0,gap=id===cake?1.34:1.71;
 const wall='#543d39',steel='#444441';
 const light=(...args)=>tex('lamp',...args);
 const beam=(col,u,y,v,b,h,t,a=0,rx=0,rz=0)=>solid.box(col,...at(u,y,v),b,h,t,p.angle+a,rx,rz);
 const rectangle=(u,v,width,depth)=>{
  const [x,,z]=at(u,0,v);return clearanceRect(x,z,width,depth,p.angle);
 };
 // Use a continuous upper storey over a recessed, walkable ground floor.
 const [cx,,cz]=at(0,0,-d/2);
 const record={id:'campus-retail-'+id,name:p.name+' · 沿街铺房',x:cx,z:cz,w,d,angle:p.angle,
  ring:p.ring,base:p.base,height:7.26,floors:2,levels:2,buildingType:'commercial',estimated:true,
  footprintEstimated:true,heightSource:'photo-context-approximation',confidence:.45,
  holes:[rectangle(door,.025,gap,1.026),rectangle(door,-1.174,gap,1.474),rectangle(0,-3.784,w-.48,6.99)],
  holeHeights:[2.92,2.92,3.45]};
 tex('stone',wall,0,5.403,-d/2,w,3.716,d);
 tex('roof','#737b7e',0,7.28,-d/2,w,.116,d);
 box('#d1ccc0',0,1.892,-d+.092,w,3.51,.184);
 for(const k of [-1,1]){
  box('#ded9c9',k*(half-.098),1.876,-d/2,.196,3.413,d);
  box('#56453e',k*(half-.141),1.945,.061,.273,3.7,.198);
  box('#5c5447',k*(half-.147),3.513,.669,.048,.179,1.219);
  box('#9f9583',k*(half-.195),7.395,-d/2,.134,.271,d);
  {
   const v=k>0?0:-d;
   tex('glass',v===0?'#647879':'#55666a',0,5.717,v+k*.031,w-.63,1.578,.061);
   for(let j=-2;j<=2;j++)box('#383d3e',j*(w-.63)/4,5.708,v+(v===0?.101:-.101),.057,1.623,.051);
   box('#414342',0,5.934,v+(v===0?.091:-.091),w-.65,.076,.048);
  }
 }
 tex('paving',id===sport?'#63645f':'#c4b395',0,.082,-d/2,w,.213,d);
 tex('stone','#736f67',0,.043,.684,w,.169,1.352);
 tex('stone','#8d8b81',0,.164,.446,w,.098,.893);
 box('#ece6d4',0,3.483,-d/2,w-.32,.13,d-.24);
 for(const x of [-1,0,1])for(const z of [-1.311,-3.547,-5.813])light('#fff4ce',x*w*.285,3.389,z,.181,.037,.197);
 box('#847e76',0,4.174,.526,w,1.141,1.017);
 sign(0,4.175,1.048,w-.24,.986);
 tex('glass','#65857c',0,3.561,.656,w,.079,1.309);
 for(let j=-1;j<=1;j++)box('#4b4c48',j*half*.72,3.476,.651,.067,.08,1.311);
 const front=id===cake?'#e8dfc9':wall;
 box(front,0,3.196,.105,w-.149,.575,.254);
 for(const k of [-1,1]){
  const edge=door+k*gap/2,outer=k*(half-.192),span=Math.abs(edge-outer);
  box(steel,edge,1.593,.145,.058,2.841,.101);
  if(span<.11)continue;
  const u=(edge+outer)/2;
  if(id===cake&&k<0)box(front,u,1.625,.051,span,2.977,.194);
  else{
   const margin=id===cake?.26:.213;
   for(const j of [-1,1])box(front,u+j*(span-margin)/2,1.572,.072,margin,2.873,.194);
   box(steel,u,2.85,.109,span,.086,.094);
   box(steel,u,.249,.109,span,.086,.094);
   for(const y of [.316,2.791])tex('glass','#84928e',u,y,.093,span-.193,.067,.036);
  }
  // Doors folded against the jambs, clear across the centre.
  box(steel,edge,1.582,.932,.061,2.701,.06);
  for(const y of [.276,2.89])box(steel,edge,y,.533,.061,.053,.852);
  box('#ac9367',edge+k*.041,1.456,.761,.041,.476,.041);
 }
 const counter=(u,v,b)=>{
  box('#a8815e',u,.654,v,b,.916,.67);
  tex('glass','#8caa9e',u,1.237,v,b,.287,.65);
  box('#dfd3bc',u,1.41,v,b+.057,.061,.743);
 };
 // Narrow shelves, stock and framed panels visible behind the counters.
 if(id!==sport){
  const finish=id===salon?'#493830':'#8c6245';
  for(const y of [1.064,1.612,2.16]){
   box(finish,0,y,-7.049,w-.669,.064,.404);
   for(let i=-6;i<=6;i++){
    const x=i*(w-.951)/13;
    if((i+3*Math.round(y*2))%5===0)continue;
    const col=['#dac5a5','#9c7158','#f2e6c5','#688377'][(i+7+Math.round(y*7))%4];
    if(id===salon||id===cake){
     round(col,x,y+.18,-7.016,.161,.291,.162);
     round('#605442',x,y+.357,-7.016,.081,.071,.083);
    }else box(col,x,y+.176,-7.023,.244,.285,.247);
   }
  }
  for(const k of [-1,1]){
   box(finish,k*(half-.31),1.401,-7.072,.071,2.438,.385);
   box('#865f48',k*(half-.224),2.177,-3.882,.079,1.063,1.482);
   box('#ede1c7',k*(half-.274),2.177,-3.882,.031,.965,1.386);
   for(let i=0;i<4;i++)box('#9e8c75',k*(half-.295),2.466-i*.167,-3.885,.022,.052,.837);
  }
 }
 let goods=0;
 if(id===sport){
  // The interior photo shows flags, a round table, orange chairs, and
  // monitors over a narrow counter. Screens are scenery only.
  box('#f5f2e7',0,1.926,-7.32,w-.482,3.393,.086);
  sign(-.432,2.339,-7.241,3.71,.832);
  box('#e4dacc',-.647,.779,-5.594,4.257,1.161,.843);
  box('#d9d5ca',-.647,1.382,-5.594,4.328,.066,.894);
  for(const u of [-1.318,.345]){
   box('#303433',u,1.671,-5.421,.622,.392,.087);
   box('#373f41',u,1.474,-5.398,.069,.185,.077);
  }
  for(const z of [-2.225,-4.673]){
   box('#303239',2.932,2.233,z,.103,.916,1.539);
   for(let i=-2;i<=2;i++)box('#517486',2.869,2.21+i*.128,z,.025,.059,1.234);
  }
  box('#685444',2.716,1.276,-3.437,.481,.093,4.673);
  for(let i=0;i<4;i++){
   const z=-2.016-i*.913;
   round('#282d30',2.207,.962,z,.491,.084,.486);
   for(const k of [-1,1])box('#393b37',2.207,.609,z+k*.16,.047,.745,.052);
  }
  for(let j=0;j<3;j++){
   const z=-1.51-j*1.689;
   box('#79776f',0,3.27,z,5.963,.024,.023);
   for(let n=0;n<8;n++){
    const col=['#b13d35','#f9e7c2','#397e80','#466596'][(n+j)%4];
    box(col,-2.542+n*.728,3.105,z,.326,.313,.016);
    ball('#dfded4',-2.54+n*.728,3.135,z+.027,.126,.127,.023);
   }
  }
  round('#b4cac6',-.752,1.008,-2.684,1.47,.076,1.463);
  round('#68645b',-.752,.602,-2.684,.161,.81,.161);
  for(const a of [0,1.73,3.55,4.853]){
   const x=-.752+Math.cos(a),z=-2.684+Math.sin(a);
   round('#f3dcca',x,.673,z,.646,.102,.621);
   round('#636054',x,.438,z,.141,.457,.141);
   beam('#d77640',x+.28*Math.cos(a),.926,z+.28*Math.sin(a),.102,.581,.612,-a);
  }
  box('#e2e5dc',-2.654,.817,-4.239,.519,1.216,.477);
  round('#7193ae',-2.654,1.693,-4.239,.426,.499,.426);
 }else if(id===cake){
  box('#f6eedc',-.315,1.616,.116,.638,2.86,.252);
  box('#805641',-.344,1.739,.275,.457,.738,.108);
  box('#f6ecd9',-.344,1.751,.339,.371,.614,.028);
  for(let j=0;j<5;j++)box('#87675b',-.344,1.87-j*.066,.364,.235,.012,.012);
  for(let j=0;j<53;j++){
   const x=-2.091+j*.08,y=3.22+.084*Math.cos(j*1.73);
   ball(j%2?'#446439':'#556942',x,y,.319,.273,.511,.297);
   for(let l=0;l<3;l++)ball(['#c35e32','#ca3927','#e4964b','#eee2c1'][Math.floor(11+7*Math.sin(l+j*1.62))%4],
     x+.046*Math.sin(l*31+j*21),y+(l-1)*.158,.46+.031*Math.sin(j+l),.102,.111,.099);
  }
  for(const k of [-1,1])for(let i=0;i<11;i++){
   const f=(i+.5)/11-.5;
   const x=.953+k*.733;
   beam(i%2?'#dddcd2':'#f6f2e7',x+f*.461,2.074,.012,.115,1.61,.041,0,0,-f*.486);
   beam('#e8e4d8',x+f*.238,.734,.006,.062,1.113,.034,0,0,f*.293);
   if(i===5)ball('#f6f4e9',x,1.276,.072,.234,.179,.11);
  }
  counter(1.031,-1.272,1.816);
  counter(.176,-5.836,3.045);
  box('#413933',.832,1.728,-5.963,.781,.58,.441);
  box('#c8c4be',.832,1.812,-5.724,.702,.195,.084);
  for(const u of [.676,.98])round('#f5e6cb',u,1.525,-5.53,.159,.166,.16);
  for(let j=0;j<4;j++)round('#e9dec6',-.938+.218*j,1.628,-5.8,.178,.356,.181);
  for(const x of [.479,1.028,1.581]){
   round('#fff3dd',x,1.475,-1.26,.475,.055,.475);
   round('#d69874',x,1.565,-1.26,.402,.152,.402);
   for(let j=0;j<10;j++)ball(x<1?'#f0e7cf':'#abc177',x+.144*Math.cos(j*.628),1.686,-1.26+.144*Math.sin(j*.628),.099,.11,.099);
   goods++;
  }
 }else{
  for(const x of [-1.821,1.821])counter(x,-1.153,1.782);
  if(id===durian){
   for(const k of [-1,1]){
    box('#b83225',k*1.275,1.532,.226,.274,2.263,.046);
    for(let j=0;j<10;j++)box('#ebcb89',k*1.275,2.478-j*.204,.258,.114,.067,.029);
   }
   for(let j=0;j<8;j++){
    const x=(j%2?1:-1)*(1.197+.408*Math.floor(j/2));
    for(let n=0;n<6;n++)round(n%2?'#fff0ce':'#d9b45d',x,1.467+n*.036,-1.076,.336,.036,.336);
    goods++;
   }
   box('#dedcd4',2.339,.639,.654,.918,.825,.523);
   for(let j=-5;j<=5;j++)box('#848582',2.327,.653+j*.05,.929,.654,.022,.021);
  }else if(id===salon){
   for(const k of [-1,1])for(let i=0;i<3;i++){
    const v=-2.478-i*1.818;
    tex('glass','#98a9a9',k*2.915,1.69,v,.058,1.437,1.17);
    box('#443935',k*1.784,.797,v,.696,.232,.704);
    box('#514138',k*1.476,1.145,v,.137,.661,.721);
    round('#7f8784',k*1.784,.471,v,.182,.623,.182);
    box('#795546',k*2.667,1.048,v,.533,.09,1.262);goods++;
   }
  }else{
   for(const k of [-1,1]){
    box('#b9beb8',k*1.629,.832,-3.951,1.182,1.332,.961);
    box('#606764',k*1.629,1.383,-3.456,.924,.18,.064);
    for(let j=0;j<4;j++)box('#777d7a',k*1.629,.509+j*.178,-3.455,.817,.037,.033);
    goods++;
   }
  }
 }
 return {record,detail:{id,role:p.role,apron:p.apron,goods,doorCenter:at(door,0,0),doorWidth:gap-.074,
  facadePhotoReviewed:true,signStyle:'photo-row',front:'open-shop',estimatedInterior:true,interiorPhoto:id===sport}};
}
