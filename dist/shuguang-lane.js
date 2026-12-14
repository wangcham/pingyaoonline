// The ice chest, blue extractor and grille in the three photographs
// establish the order of these shops. Do not infer current occupancy.
const noodle='B0MAZ7E7VR',salon='B0K6KSXANE',breakfast='B0GR1X11ZN',grocer='B0JD0AZL4E';
export const southLaneIds=[noodle,salon,breakfast,grocer];

export function paintSouthLane(ctx,x,y,id){
 const fill=(color,u,v,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x+u,y+v,w,h);};
 const label=(s,u,v,width,size,col,font='"Microsoft YaHei",sans-serif')=>{
  ctx.fillStyle=col;ctx.font='bold '+size+'px '+font;ctx.fillText(s,x+u,y+v,width);
 };
 const raised=(s,u,v,w,h,col,font)=>{label(s,u+5,v+6,w,h,'#5f5048',font);label(s,u,v,w,h,col,font);};
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 if(id===noodle){
  fill('#cb2d2d',0,0,1024,128);
  label('牛肉丸子面',371,48,539,84,'#fff7e5');
  label('晋南',53,35,61,28,'#fcd34a');
  for(const [i,name] of ['面食','过桥米线','鲜肉馄饨','杂粮煎饼'].entries()){
   fill('#ffe4c4',64+i*156,90,142,29);
   fill('#b72b2d',66+i*156,92,138,25);
   label(name,135+i*156,104,123,21,'#fff4e6');
  }
  fill('#f7bc61',734,0,290,128);
  for(let i=0;i<3;i++){
   ctx.fillStyle='#f9ebcc';ctx.beginPath();ctx.ellipse(x+784+i*96,y+68,44,38,0,0,Math.PI*2);ctx.fill();
   for(let j=0;j<26;j++)fill(['#c86925','#a4441e','#699346','#f8cb68'][j%4],778+i*96+Math.sin(j*1.67)*29,64+Math.cos(j*4)*23,12,9);
  }
 }else if(id===salon){
  fill('#e3d8bf',0,0,1024,128);
  raised('喜 理',367,47,346,83,'#45434a');
  label('只 剪 头　 不 废 话',364,104,369,27,'#302c31');
  fill('#2a709c',733,0,291,128);label('喜理',879,38,189,40,'#efe7d1');
  for(let i=0;i<5;i++)fill(i%2?'#ffc265':'#cee8e7',772,70+i*9,210-i%2*37,5);
 }else{
  fill(id===breakfast?'#a6a7a3':'#e4e1d6',0,0,1024,128);
  raised(id===breakfast?'宝 星 早 点':'润 日 便 利',id===breakfast?365:293,62,id===breakfast?556:511,83,'#f8cb4e','KaiTi,serif');
  if(id===grocer){
   fill('#a43137',571,19,121,89);label('北极',631,49,97,39,'#fff3e5','KaiTi,serif');
   label('清心凉品',631,88,99,16,'#fff3e5');
  }
  if(id===breakfast){
   // Three condensed atlas strips for the shop windows west of 瑞氏.
   for(const [j,title] of ['尔雅文具','服 装','小笼包'].entries()){
    const u=733+j*96;
    fill(['#585759','#d1ccc0','#dfb538'][j],u,0,96,128);
    label(title,u+48,62,83,65,['#edc59a','#3d5598','#ab3028'][j]);
   }
   ctx.restore();return;
  }
  fill('#4288ac',734,0,290,128);fill('#378876',734,97,290,31);
  for(let j=0;j<3;j++){
   fill('#ebdca8',827+j*66,71,7,41);
   fill(j===0?'#643c2a':'#f8ecbe',807+j*66,12,48,70);
   fill(j===0?'#9d6449':'#e7c07d',810+j*66,17,37,12);
  }
  label('冰',767,48,48,42,'#faf5dc');
 }
 ctx.restore();
}

function meatballs(p,{box,tex,ball,round,at,solid,sign}){
 sign(.233,2.211,-6.646,3.367,1.377,738,1020);
 const red='#ba482e',metal='#413e37';
 // Tilted wall fans to the left and right and warm light inside the door.
 for(const k of [-1,1]){
  const x=2.471*k;
  box('#a6987f',k*2.887,1.092,-3.395,.05,1.623,6.329);
  box(metal,k*2.631,2.328,-3.217,.53,.064,.098);
  solid.part('stem',metal,...at(x,2.444,-3.134),.661,.078,.663,p.angle,Math.PI/2);
  for(let i=0;i<12;i++)solid.box('#bab5aa',...at(x,2.444,-3.085),.597,.012,.027,p.angle,0,i*Math.PI/12);
  tex('lamp','#ffc763',k*2.07,1.524,.231,.056,2.297,.047);
  for(let j=0;j<2;j++){
   const u=k*1.997,z=-2.183-j*2.343;
   box('#a4653a',u,1.067,z,1.518,.095,1.125);
   for(const a of [-1,1])for(const b of [-1,1]){
    box('#644332',u+a*.586,.717,z+b*.41,.085,.699,.075);
    const t=u+a*.392,v=z+b*.839;
    box(red,t,.728,v,.456,.067,.392);
    for(const l of [-1,1])for(const m of [-1,1])box(red,t+l*.169,.531,v+m*.132,.061,.368,.059);
   }
   round('#eae1cd',u,1.203,z,.624,.176,.547);
   round('#a33d24',u,1.291,z,.564,.035,.487);
   for(let i=0;i<18;i++){
    const t=i*2.4,r=.215*Math.sqrt(i/18),c=i%3;
    ball(c===0?'#916047':c===1?'#e9bc6f':'#70833c',u+r*Math.cos(t),1.327,z+r*.89*Math.sin(t),.112,c?.037:.101,c?.043:.096);
   }
   for(const i of [-1,1])box('#cfaa74',u+.454+i*.022,1.134,z,.017,.015,.473);
  }
 }
 round('#313333',1.282,.554,-3.212,.384,.416,.371);
 round('#534c47',1.282,.771,-3.212,.438,.045,.409);
 return 4;
}

function barber(p,{box,tex,ball,round,at,solid,sign},ac){
 ac(-2.511,2.396,.439);
 // Photo shows a tall carton, flower stand and a blue folding placard.
 box('#ae845e',2.491,.872,.593,1.039,1.133,.692);
 box('#dab887',2.489,.875,.947,.191,1.128,.027);
 box('#6e5746',2.49,1.138,.968,.444,.041,.025);
 box('#2f638e',1.779,1.106,.988,.859,1.466,.081);
 sign(1.779,1.151,1.041,.831,1.321,736,1021);
 for(const k of [-1,1]){
  solid.box('#6a5141',...at(-2.411+k*.264,.798,.703),.066,.972,.055,p.angle,0,k*.361);
  box('#c54739',-2.411+k*.239,.875,.904,.131,.781,.063);
 }
 for(let i=0;i<32;i++){
  const t=i*2.4,r=Math.sqrt(i/32);
  ball(i%4?'#7c4931':'#ba372e',-2.413+.551*r*Math.cos(t),1.384+.382*Math.sin(t)*r,.741+.177*Math.cos(i),.218,.291,.211);
 }
 for(const k of [-1,1])for(let i=0;i<2;i++){
  const z=-2.068-i*2.562,u=1.614*k;
  // Mirrors are tinted panels with a narrow illuminated rim.
  box('#674b3c',2.833*k,1.93,z,.126,1.867,1.821);
  tex('glass','#93a5aa',2.742*k,1.968,z,.069,1.597,1.561);
  for(const m of [-1,1])tex('lamp','#ffebc8',k*2.699,1.975,z+m*.799,.063,1.67,.048);
  box('#694733',2.551*k,1.031,z,.687,.116,1.935);
  for(let j=0;j<6;j++){
   const v=z-.703+j*.162;
   round(['#b8a88c','#909f9c','#804e38'][j%3],k*2.512,1.217,v,.112,.259,.109);
   round('#3a3834',k*2.512,1.387,v,.058,.096,.06);
  }
  round('#74756e',u,.391,z,.814,.099,.669);
  round('#9e9d98',u,.643,z,.224,.479,.19);
  box('#423a38',u,.889,z,.784,.176,.769);
  box('#362e30',u-.411*k,1.263,z,.182,.918,.798);
  box('#42383c',u-.404*k,1.824,z,.201,.236,.442);
  for(const m of [-1,1])box('#6d5442',u,1.109,z+m*.382,.754,.361,.099);
 }
 box('#494341',0,1.323,-6.64,1.486,2.07,.065);
 ball('#494341',0,2.376,-6.625,1.465,.713,.071);
 for(const k of [-1,1])for(let j=0;j<4;j++)tex('lamp','#fff3d9',k*1.015,3.089,-.871-j*1.427,.181,.077,.171);
 return 4;
}

function breakfastRoom(p,{box,round,ball,at,solid}){
 // A blue motor housing and galvanized rising duct shared with the salon edge.
 box('#436687',-2.67,2.542,.592,1.013,.757,.69);
 box('#737d7e',-2.681,2.558,.981,.927,.619,.179);
 for(let j=0;j<7;j++){
  const a=(j+.5)*Math.PI/14;
  solid.box('#9a9992',...at(-2.659,2.927-.366*Math.cos(a),1.06+.37*Math.sin(a)),.741,.347,.113,p.angle,a-Math.PI/2);
 }
 box('#95978e',-2.658,3.631,1.43,.763,1.448,.346);
 for(const k of [-1,1])box('#666966',-2.659+k*.313,4.476,1.44,.041,.293,.047);
 box('#545a5a',-2.652,4.64,1.443,1.041,.088,.673);
 for(let i=-2;i<=2;i++)box('#a9a79a',-1.883,1.027,-3.283+i*.91,1.605,1.261,.91);
 box('#c8c5ad',-1.879,1.699,-3.283,1.748,.103,4.658);
 for(let j=0;j<3;j++){
  const z=-1.912-j*1.251;
  for(let i=0;i<j+1;i++){
   round('#b58045',-1.888,1.853+i*.212,z,.921,.224,.812);
   round('#d5af75',-1.888,1.934+i*.212,z,.944,.045,.836);
  }
  for(let i=0;i<7;i++)ball('#f6dfb2',-1.891+.286*Math.cos(i),2.006+j*.212,z+.241*Math.sin(i),.206,.148,.187);
  box('#946138',2,1.061,z,1.539,.083,.899);
  for(const k of [-1,1])box('#674633',2+k*.514,.684,z,.064,.699,.591);
 }
 box('#766655',0,1.512,-6.607,2.766,2.359,.045);
 for(let j=0;j<4;j++)box('#b39466',0,.933+j*.317,-6.343,2.748,.052,.519);
 for(let j=0;j<4;j++)for(let k=-3;k<=3;k++)round('#efe5cd',k*.332,1.021+j*.317,-6.332,.286,.116,.246);
 return 3;
}

function grocery({box,round,tex,ball,sign},ac){
 ac(2.632,2.445,.415);
 for(const k of [-1,1]){
  round('#6d5443',k*1.977,2.894,.881,.041,.474,.04);
  ball('#ba3126',k*1.977,2.625,.885,.498,.434,.433);
  round('#d3a544',k*1.977,2.407,.883,.151,.086,.135);
  for(let j=0;j<5;j++){
   const y=.512+j*.426;
   box('#b8b9ac',k*2.551,y,-3.864,.652,.045,4.461);
   for(let i=0;i<15;i++){
    const z=-1.794-i*.293;
    box(['#bd5238','#c39844','#b1be99','#6e876a','#a66944'][(i+j)%5],k*2.535,y+.204,z,.476,.364,.263);
    box('#e9d59c',k*2.281,y+.198,z,.041,.13,.188);
   }
  }
 }
 box('#2e7384',-2.162,.844,.701,1.744,1.014,.911);
 sign(-2.163,.824,1.171,1.678,.895,738,1021);
 for(let j=0;j<2;j++){
  box('#968975',-2.161,1.382+j*.148,.675,1.637,.066,.774);
  for(let i=0;i<9;i++)for(let m=0;m<4;m++)
   ball('#e5cc9e',-2.855+i*.174,1.492+j*.148,.449+m*.154,.125,.161,.123);
 }
 for(let j=0;j<3;j++)for(let i=0;i<2;i++){
  const u=1.618+i*.891,y=.556+j*.399;
  box(['#b43e38','#427050','#d8ccac'][(j+i)%3],u,y,.653,.852,.388,.817);
  box('#f6e1bd',u,y,1.071,.579,.148,.024);
 }
 for(let i=0;i<4;i++){
  const u=-1.931+i*1.29;
  box('#343e40',u,1.576,-6.147,1.222,2.439,.821);
  tex('glass','#739497',u,1.594,-5.699,1.117,2.242,.052);
  for(let j=0;j<5;j++){
   box('#b3bfbb',u,.493+j*.428,-5.591,1.112,.039,.149);
   for(let m=-2;m<=2;m++)round(['#d4dace','#89633f','#648776'][(j+m+3)%3],u+m*.193,.673+j*.428,-5.598,.129,.319,.127);
  }
 }
 return 150;
}


// West of 瑞氏 the oblique photo shows stationery, clothing and a yellow
// dumpling-shop board. Only the legible portions are included in the scene.
// These three windows are context, not extra geocoded POIs or walk-in rooms.
export function addSouthWindows(parts){
 const {box,tex,sign,round,fan}=parts;
 const left=-12.543,w=3.341;
 for(let i=0;i<3;i++){
  const x=left+w*(i+.5);
  box('#716e68',x,3.611,.49,w,1.104,1.054);
  sign(x,3.612,1.025,w-.047,1.038,735+i*96,827+i*96);
  tex('stone','#a59e96',x,.208,.704,w,.197,1.408);
  box('#575c5d',x,1.716,.236,w,2.874,.57);
  tex('glass',i===2?'#535755':'#4e5d62',x,1.481,.549,w-.264,2.372,.046);
  for(const k of [-1,1]){
   box(i===2?'#d3a532':'#a59885',x+k*1.578,1.673,.384,.183,2.967,.889);
   box('#bdb6a3',x+k*.724,1.504,.647,.061,2.402,.102);
   box('#d8d1c2',x+k*.063,1.522,.724,.04,.577,.066);
   box('#303839',x+k*.103,1.517,.66,.037,2.375,.041);
  }
  for(let j=0;j<5;j++)box(j%2?'#a39b8b':'#847e71',x,2.721+j*.076,.639,w-.238,.074,.194);
  for(const y of [.396,2.619])box('#b6aea1',x,y,.647,w-.306,.047,.116);
  for(const k of [-1,1]){
   const u=x+k*1.124;
   if(!i){
    for(let j=0;j<4;j++){
     box('#9f7e57',u,.539+j*.395,.699,.68,.041,.29);
     for(let m=0;m<6;m++)box(['#a54039','#c89b45','#5b8484','#d3ccb8'][(m+j)%4],u-.271+m*.107,.723+j*.395,.707,.092,.321-.013*m,.219);
    }
   }else if(i===1){
    box('#a59d8b',u,2.027,.762,.644,.041,.046);
    for(let j=0;j<3;j++)box(['#b4a193','#67656c','#783839'][j],u-.203+j*.204,1.436,.717,.195,1.034,.168);
   }else{
    for(let j=0;j<5;j++)round('#b48c56',u,.467+j*.176,.826,.536,.166,.516);
    box('#d4aa68',u,1.299,.817,.566,.048,.546);
   }
  }
 }
 box('#e0dec9',-3.088,.685,.997,.946,.696,.398);
 fan(-3.135,.72,1.184);
 for(let j=-4;j<=4;j++)box('#8a8d82',-3.161,.704+j*.057,1.207,.506,.027,.035);
}

export function addSouthLaneRoom(p,parts,ac){
 if(p.id===noodle)return meatballs(p,parts);
 if(p.id===salon)return barber(p,parts,ac);
 if(p.id===breakfast)return breakfastRoom(p,parts);
 return grocery(parts,ac);
}
