import * as T from 'three';
import {tiansenFlowerSteps} from './tiansen-life-data.js';

// Facing the east elevation, u is to the viewer's right and d faces the street.
// The photographs establish visible details, not measured floor plans.
function shopFrame(s,p,eu,base){
 const face=eu+.2;
 const part=(kind,color,u,h,d,w,height,depth,pitch=0,roll=0)=>
  s.part(kind,color,face+d,base+h,p.v-u,w,height,depth,Math.PI/2,pitch,roll);
 const box=(...args)=>part('box',...args);
 const sign=(text,u,h,d,width,height,bg,ink)=>s.sign(text,face+d,base+h,p.v-u,width,height,Math.PI/2,bg,ink);
 const label=(text,color,ink,height=1.24,u=0,h=4.59,d=.521,width=p.width-.18)=>{
  const mesh=sign(text,u,h,d,width,height,color,ink);
  mesh.name='田森店招-'+p.id;mesh.userData.poi=p.poi;return mesh;
 };
 return {part,box,sign,label};
}

function addCoffeeRoom({box,part,sign,label},p){
 const timber='#b88752',frame='#485451',w=p.width;
 box(frame,0,4.548,.273,w,1.716,.463);
 const name=label('星巴克咖啡   STARBUCKS COFFEE',frame,'#fffaf1',1.501);
 const ctx=name.material.map.image.getContext('2d');
 ctx.fillStyle=frame;ctx.fillRect(0,0,1024,192);
 for(let i=0;i<512;i++){ctx.fillStyle=i%2?'#4c5754':'#465451';ctx.fillRect(2*i,1,2,190);}
 // A simple coffee bean roundel in the photographed hanging-sign position.
 ctx.save();ctx.translate(89,95);ctx.scale(.52,1);
 ctx.fillStyle='#155444';ctx.beginPath();ctx.arc(0,0,90,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='#f5f3e1';ctx.lineWidth=4;ctx.stroke();
 ctx.fillStyle='#ede8cf';ctx.beginPath();ctx.ellipse(0,0,37,61,.52,0,Math.PI*2);ctx.fill();
 ctx.lineWidth=7;ctx.strokeStyle='#195344';ctx.beginPath();ctx.moveTo(-28,51);ctx.bezierCurveTo(39,-13,-39,13,28,-51);ctx.stroke();ctx.restore();
 ctx.font='bold 76px "Microsoft YaHei", sans-serif';ctx.fillStyle='#fffaf1';
 ctx.fillText('星 巴 克 咖 啡   STARBUCKS COFFEE',568,99,795);
 box('#332824',0,5.44,1.042,w,.148,2.221);
 for(let i=0;i<61;i++)box('#977051',-7.79+.26*i,5.333,1.056,.067,.136,2.253);
 for(const s of [-1,1]){
  box(frame,s*(w/2-.29),1.92,-.11,.594,3.791,1.102);
  box(frame,s*1.206,1.912,.213,.09,3.515,.21);
  box('#c28a43',s*.173,1.653,.446,.091,1.655,.076);
  for(const h of [.867,2.441])box('#b68c58',s*.173,h,.33,.071,.062,.222);
  for(let i=0;i<4;i++){
   box(frame,s*(1.241+i*1.56),1.927,.189,.073,3.665,.197);
   box(frame,s*(2.021+i*1.56),2.764,.178,1.598,.08,.177);
  }
 }
 const back=-p.interiorDepth-.51;
 box('#775a48',0,1.975,back,15.38,3.768,.1);
 box('#c4ae8e',0,3.778,-3.682,15.39,.113,8.36);
 box('#997454',0,.187,-3.69,15.39,.067,8.37);
 for(let i=0;i<39;i++)box('#765139',-7.56+i*.395,.224,-3.675,.013,.009,8.331);
 for(let i=0;i<9;i++)box('#754e35',0,.226,-7.22+i*.886,15.25,.006,.011);
 for(const side of [-1,1])box('#47322a',side*7.605,1.931,-3.881,.107,3.62,7.663);
 // Long communal table, matched stools, pendants and cream task lights.
 box('#cf9e62',-1.63,1.138,-3.438,1.121,.112,5.367);
 for(const d of [-1.23,-5.608])box('#362d28',-1.63,.667,d,.613,.911,.119);
 for(let i=0;i<6;i++){
  const d=-1.233-i*.88;
  for(const s of [-1,1]){
   const u=-1.63+s*.884;
   box('#c48f57',u,.776,d,.386,.087,.484);
   box('#cb9a63',u+s*.176,.863,d,.071,.187,.45,0,s*.31);
   for(const k of [-1,1])box('#694834',u+k*.146,.486,d,.041,.566,.308,0,k*.09);
  }
  box('#3c3430',-1.63,3.296,d,.021,.945,.022);
  part('stem',i%2?'#d3b681':'#493934',-1.63,2.694,d,.313,.339,.313);
  part('stem','#ffedbf',-1.63,2.509,d,.266,.039,.266);
 }
 // Matcha drink with a dark sleeve and paper straw.
 part('stem','#7e9b57',-1.267,1.312,-2.615,.168,.232,.168);
 part('stem','#382a25',-1.267,1.295,-2.615,.179,.111,.179);
 part('globe','#eee6ce',-1.267,1.436,-2.615,.157,.13,.159);
 box('#ba9873',-1.262,1.518,-2.615,.014,.213,.014,0,.087);
 // Dark slatted wall and framed coffee studies opposite the long table.
 box('#58473c',3.616,1.921,-4.104,.113,3.681,6.972);
 for(let i=0;i<40;i++)box('#806355',3.541,1.894,-.713-i*.171,.036,3.548,.036);
 box(timber,3.201,1.095,-4.17,.742,.077,6.832);
 for(let i=0;i<5;i++){
  const d=-1.442-i*1.298;
  box('#8e583b',2.422,.713,d,.626,.182,.711);
  box('#885339',2.094,.975,d,.096,.646,.706,0,.117);
  for(const s of [-1,1])box('#4f352a',2.448+s*.205,.43,d,.084,.429,.536);
 }
 for(const d of [-2.063,-5.865]){
  box('#c69f66',3.479,2.307,d,.122,1.814,1.542);
  box('#563b2c',3.398,2.307,d,.061,1.736,1.473);
  for(let i=0;i<5;i++){
   const z=d+.412*Math.sin(i*1.257),h=2.302+.514*Math.cos(i*1.257);
   part('globe','#efddbe',3.353,h,z,.065,.407,.407);
   part('globe',i%2?'#2e2120':'#866240',3.311,h,z,.049,.321,.321);
  }
 }
 for(const h of [1.894,2.681])box(timber,3.324,h,-4.003,.396,.074,1.597);
 for(let i=0;i<5;i++)box('#ead2a9',3.311,2.076,-4.571+i*.283,.171,.308,.179);
 for(const u of [-1.65,2.247])box('#fae4b8',u,3.697,-4.1,.083,.039,6.63);
 box('#996c45',-3.122,.695,back+.801,6.751,.937,.731);
 box('#ddbd97',-3.122,1.188,back+.801,6.834,.075,.852);
 for(let k=0;k<24;k++)box('#be8e5c',-.028-.268*k,.721,back+1.183,.05,.826,.046);
 sign('COFFEE',-2.67,2.534,back+.071,3.088,.74,'#574136','#e8e1c3');
 box('#494441',-.744,1.542,back+.802,1.364,.587,.524);
 box('#b0aaa1',-.744,1.822,back+.802,1.417,.067,.577);
 box('#595959',-.744,1.296,back+1.108,1.396,.069,.272);
 for(let i=0;i<3;i++){
  const u=-.3-i*.452;
  box('#bcb5a7',u,1.626,back+1.111,.057,.163,.064);
  part('stem','#f6e7d2',u,1.412,back+1.17,.142,.157,.142);
  part('stem','#decdbb',u,1.958,back+.854,.154,.205,.154);
 }
 for(const d of [-1.494,-3.982,-5.992]){
  part('stem','#ebe0d0',3.088,1.237,d,.142,.201,.142);
  part('stem','#744f33',3.088,1.342,d,.121,.012,.121);
  box('#b7844a',3.088,1.244,d,.028,.064,.155);
 }
 // The side partition frames the service area at the far end.
 for(const u of [.396,1.79,3.519])box('#392d26',u,1.976,back+.423,.114,3.614,.143);
 for(const h of [2.86,3.557])box('#342d29',1.951,h,back+.423,3.231,.082,.134);
 for(let j=0;j<3;j++){
  box(timber,1.984,1.083+.512*j,back+.189,2.662,.065,.308);
  for(let k=0;k<7;k++)box(['#ceb38a','#c5b6a2','#ac835f'][k%3],.898+.354*k,1.258+.512*j,back+.184,.257,.292,.178);
 }
}

function jewellery({box,part,label},p){
 const gold=p.id==='gold',w=p.width,edge=gold?'#946f42':'#673f34',bg=gold?'#bf9a62':'#ab8c63';
 box(edge,0,4.538,.211,w,1.72,.481);
 label(gold?'中国黄金   CHINA GOLD':'Leysen   莱绅通灵',bg,'#fff4de',1.606);
 box('#352925',0,5.523,1.157,w,.105,2.558);
 for(let i=0;i<31;i++)box('#8a5b38',-4.095+.272*i,5.418,1.188,.101,.176,2.511);
 box('#343736',0,1.958,.074,w,3.65,.166);
 for(const s of [-1,1]){
  box('#654132',s*(w/2-.186),2.784,.191,.378,5.314,.408);
  box('#c6b299',s*1.089,1.967,.231,.067,3.412,.111);
  box('#e2d3b2',s*.171,1.634,.312,.049,1.32,.088);
  box('#886c4d',s*2.495,.699,.228,2.574,.956,.146);
  box('#eed197',s*2.495,1.204,.302,2.643,.079,.219);
  for(let i=0;i<5;i++){
   const u=s*(1.538+i*.465);
   part('stem','#e3cda8',u,1.368,.303,.311,.268,.139);
   part('stem','#e6ae4b',u,1.389,.308,.324,.039,.158);
  }
  for(let i=0;i<3;i++){
   const u=s*(1.79+i*.69);
   box('#b9a588',u,1.694,.189,.571,.027,.049);
   for(const k of [-1,1])box('#b39a69',u+.103*k,1.965,.172,.021,.464,.014,0,0,-k*.421);
   part('globe','#ffe2a7',u,1.753,.187,.077,.108,.042);
  }
  if(!gold)box('#a62e22',s*3.953,1.826,.436,.213,2.576,.042);
 }
 for(const d of [.877,1.993])for(let j=0;j<6;j++){
  const u=(j-2.5)*1.327;
  part('lantern','#be2f1b',u,5.082,d,.443,.462,.443);
  part('stem','#c9933e',u,4.814,d,.144,.123,.145);
  part('stem','#ecb24c',u,4.661,d,.052,.218,.052);
 }
}

function babyShop({box,part,label,sign},p){
 box('#413733',0,1.988,.153,p.width,3.714,.181);
 box(p.color,0,4.509,.263,p.width,1.326,.508);
 label('爱 亲     母 婴 专 卖 店',p.color,'#ffe8b8');
 for(const side of [-1,1]){
  box('#bcac9a',side*.12,1.414,.345,.044,.671,.109);
  box('#765743',side*4.287,1.928,.207,.24,3.765,.419);
  for(let k=0;k<3;k++){
   const h=.626+k*.704;
   box('#d1b693',side*2.605,h,.301,2.938,.085,.178);
   for(let j=0;j<8;j++)box(['#da9f74','#eedfc6','#8ba2ab','#d1bd7a'][(k+j)%4],side*(1.367+.35*j),h+.287,.291,.294,.462,.098);
  }
 }
 sign('0–6岁 母婴用品',-2.12,3.449,.344,4.154,.528,'#a32e26','#ffcd6d');
 for(const s of [-1,1]){
  box('#171a1b',s*1.091,2.011,.26,.059,3.604,.092);
  box('#212321',s*3.291,1.901,.386,.045,3.537,.093);
  for(let k=0;k<3;k++)for(let i=0;i<8;i++)box('#fff2dc',s*(1.367+.35*i),.891+k*.704,.345,.183,.068,.013);
 }
 // Small red coin ride by the display. Keep a 2.8 m door approach clear.
 box('#8d2c24',-2.556,.449,.99,1.326,.291,.694);
 part('globe','#cb3926',-2.581,.745,.982,1.26,.793,.681);
 box('#603732',-2.596,1.066,.984,.477,.129,.519);
 for(const s of [-1,1]){
  part('globe','#343331',-2.556+s*.427,.447,1.287,.386,.386,.134);
  part('globe','#708fa0',-2.556+s*.427,.447,1.366,.233,.234,.063);
  part('globe','#ecb34c',-2.128,1.013,.994+s*.14,.163,.176,.157);
 }
}

// The split fascia, recessed windows, wicker-coloured ceiling and hanging
// lanterns follow the first-floor photo. Only the front seats can be seen.
function restaurantFront({box,part,sign,label},p){
 const w=p.width,back=-p.interiorDepth-.48,door=p.doorOffset,black='#292b2c';
 box('#d8c8b0',0,1.941,back,w-.65,3.753,.1);
 box('#a89982',0,.207,-2.049,w-.582,.095,5.226);
 box('#cec2b2',0,3.762,-2.083,w-.643,.1,5.206);
 for(const s of [-1,1]){
  box('#ab967d',s*(w/2-.378),1.92,-2.049,.103,3.756,5.227);
  box('#5a5b55',door+s*1.041,1.616,.284,.082,2.807,.12);
  box('#c6c6b4',door+s*.137,1.483,.412,.041,1.362,.052);
  for(const h of [.848,2.117])box('#aaa99c',door+s*.137,h,.329,.043,.045,.133);
 }
 // Left end pylon. Rounded strokes are drawn on this narrow vertical plane.
 const red='#be2422',panel=-w/2+.893;
 box(red,panel,2.791,.434,1.79,5.456,.648);
 const badge=sign('M',panel,4.153,.772,1.668,1.514,red,'#f6c242');
 const canvas=badge.material.map.image;canvas.width=canvas.height=384;
 const ctx=canvas.getContext('2d');ctx.fillStyle=red;ctx.fillRect(0,0,384,384);
 ctx.strokeStyle='#f6c53a';ctx.lineWidth=32;ctx.beginPath();ctx.moveTo(42,321);
 ctx.bezierCurveTo(46,12,175,-45,192,288);
 ctx.bezierCurveTo(209,-45,339,12,342,321);ctx.stroke();badge.material.map.needsUpdate=true;
 box(black,.9,3.544,.294,w-1.803,1.004,.381);
 box('#ebebe2',.907,3.022,.512,w-1.806,.179,.314);
 box('#a81d1d',door,3.02,.685,3.14,.205,.087);
 label('麦 当 劳',black,'#fcf9f2',.982,door,3.579,.506,4.737);
 sign("McDonald’s",7.82,3.621,.511,3.039,.828,black,'#f6f6ed');
 for(const u of [-7.566,-6.026,-5.042,-2.006,-.965,1.517,3.084,4.765,6.358,7.88,9.247]){
  box('#535350',u,1.611,.283,.081,2.86,.128);
  box(black,u,4.394,.246,.065,.736,.121);
 }
 box('#303f41',.91,4.397,.107,w-1.817,.789,.098);
 for(const u of [.28,5.543]){
  box('#c6aa80',u,2.419,.479,1.033,4.762,.625);
  for(const h of [.883,3.839])box('#95544a',u,h,.802,1.033,.131,.025);
  for(let j=0;j<23;j++)box('#ae906a',u,.28+j*.186,.799,1.029,.012,.023);
  box('#39302c',u,1.546,.811,.618,1.024,.036);
  box('#daa74c',u,1.544,.831,.554,.956,.018);
  for(let j=0;j<3;j++)box('#a24b26',u,1.286+j*.211,.847,.395,.092,.018);
 }
 box('#3c2e27',.65,5.46,1.07,w-1.355,.139,2.785);
 box('#c6af91',.65,5.927,2.448,w-1.322,.884,.155);
 for(let j=0;j<66;j++)box('#966446',-7.744+.261*j,5.315,1.073,.121,.168,2.728);
 for(let j=0;j<8;j++){
  const u=-7.081+j*2.241;
  part('lantern','#bb4237',u,4.88,2.19,.679,.546,.682);
  part('stem','#bda357',u,4.57,2.19,.145,.092,.145);
  part('stem','#d69836',u,4.439,2.19,.043,.206,.044);
 }
 // Front window tables leave a wide centre aisle to the double door.
 for(const u of [-6.318,-1.23,2.639,6.869]){
  for(const d of [-1.097,-3.233]){
   box('#494743',u,.622,d,.117,.762,.115);
   box('#be925e',u,1.04,d,1.391,.084,.892);
   for(const s of [-1,1]){
    const x=u+s*.891;
    box('#cdac73',x,.673,d,.462,.085,.49);
    box('#bc8f53',x+s*.213,.874,d,.055,.51,.476,0,s*.11);
    for(const k of [-1,1])box('#544f46',x+k*.182,.449,d,.039,.388,.316);
   }
  }
 }
 box('#a17145',1.49,1.35,back+.092,9.013,2.313,.05);
 for(let n=0;n<39;n++)box('#cc9c60',-2.77+.22*n,1.357,back+.143,.063,2.277,.045);
 // A red fries carton and drink on a tray, based on the menu photograph.
 for(const u of [-1.23,6.869]){
  box('#372c24',u,1.097,-1.097,.611,.029,.43);
  box('#eee5d2',u,1.118,-1.097,.54,.013,.384);
  box('#bb3020',u-.162,1.202,-1.094,.173,.166,.111);
  for(let i=0;i<7;i++)box('#f4c158',u-.228+.022*i,1.291+.018*Math.cos(i*7),-1.094,.018,.137,.029,0,.133*i-.4);
  part('stem','#773b21',u+.167,1.222,-1.161,.146,.206,.143);
  part('stem','#f0e9dc',u+.167,1.333,-1.161,.147,.024,.146);
  box('#f7f3e6',u+.174,1.392,-1.161,.012,.145,.012,0,.081);
 }
 for(let i=-8;i<=8;i++)box('#8d8173',i,.257,-2.021,.012,.007,5.064);
 for(let i=0;i<5;i++)box('#8d8173',0,.257,.16-i,18.293,.007,.012);
 for(const u of [-5.745,1.89,6.805]){
  box(black,u,3.201,-1.116,.023,.972,.023);
  part('stem','#47392c',u,2.649,-1.116,.467,.248,.462);
  part('stem','#ffedbd',u,2.504,-1.116,.369,.038,.372);
 }
}

// Batch cut flowers, leaves and paper wraps into a single small mesh.
function cutFlowers(root,origin,base,v){
 const positions=[],colors=[],shade=new T.Color();
 const tri=(col,a,b,c)=>{
  shade.set(col);
  for(const [x,y,z] of [a,b,c]){
   positions.push(origin+z,base+y,v-x);colors.push(shade.r,shade.g,shade.b);
  }
 };
 function bouquet(x,y,z,seed,scale=1){
  const color=['#f49c9b','#feecbd','#e7a1ca','#dcc9ec','#f2bd49','#fcdee0'][seed%6];
  const at=(a,r,h)=>[x+scale*r*Math.cos(a),y+h*scale,z+scale*r*Math.sin(a)];
  for(let k=0;k<8;k++){
   const a=k*.785+seed;
   const lip=at(a,.172,.087+.039*Math.cos(k*4.33));
   const other=at(a+.797,.172,.104);
   tri(k%3?'#bb9578':'#ead9c3',at(a,.084,-.186),lip,other);
   tri(k%2?'#548446':'#799858',at(a,.051,-.04),at(a-.381,.172,.082),at(a,.27,.24+.091*Math.cos(k)));
  }
  for(let n=0;n<6;n++){
   const a=n*2.4+seed*.361;
   const [u,h,d]=at(a,n===0?.013:.134,n===0?.254:.167+.047*Math.sin(n*5.46+seed));
   const center=[u,h,d];
   tri('#486837',at(a,.071,-.011),at(a+.26,.071,.002),center);
   for(let k=0;k<6;k++){
    const petal=(t,r,b)=>[u+Math.sin(t)*r*scale,h+(Math.cos(t)*r*.761+b)*scale,d+(.711*Math.cos(t)*r-b)*scale];
    const t=a+k*1.0472;
    tri(n%3===2?'#fff3d5':color,center,petal(t-.716,.077,.026),petal(t+.716,.077,.026));
    tri(k%2?'#d68c47':'#fac963',center,petal(t-.659,.027,.034),petal(t+.659,.027,.034));
   }
  }
 }
 function finish(){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide}));
  mesh.name='花时间 · 切花与包装纸';root.add(mesh);
 }
 return {bouquet,finish};
}

// The flower shop is a low projecting brick volume beside the outdoor stair.
// All three photos show its second glazed face, upper railing and green fascia.
function flowerShop(s,frame,p,eu,base,reserve){
 const {box,part,label}=frame;
 const w=p.width,edge=w/2,d=p.projection,black='#343b3b',brick='#a25d47',leaf='#47663d';
 const origin=eu+.2,flowers=cutFlowers(s.root,origin,base,p.v);
 box('#a99f88',0,.194,d/2,w,.108,d+.18);
 box('#634b3b',0,3.819,d/2,w,.139,d+.213);
 box('#914f3a',0,1.927,.159,w,3.683,.22);
 for(const side of [-1,1]){
  box(brick,side*(edge-.195),1.938,d-.14,.39,3.753,.358);
  box(black,side*.986,1.605,d,.084,2.786,.109);
  box(black,side*1.987,1.605,d,.078,2.786,.108);
  box('#c3bdb2',side*.105,1.523,d+.106,.03,1.097,.047);
  for(const h of [.994,2.056])box('#a49782',side*.105,h,d+.061,.049,.057,.105);
  box(black,side*edge,4.741,d/2,.069,.072,d+.123);
  for(let j=0;j<=20;j++)box(black,side*edge,4.275,j*d/20,.028,.931,.031);
 }
 box(brick,edge-.111,1.922,d/2,.219,3.724,d);
 box(brick,-edge+.094,1.926,.741,.189,3.731,1.295);
 box(brick,-edge+.093,3.242,d/2,.197,1.231,d);
 for(const z of [1.416,2.683,d-.258])box(black,-edge+.021,1.461,z,.102,2.521,.088);
 for(let k=0;k<24;k++){
  const h=.233+.147*k,depth=h>2.654?d:1.32;
  box('#c58c73',-edge-.008,h,depth/2,.021,.012,depth);
  for(const side of [-1,1])box('#c58c73',side*(edge-.19),h,d+.047,.37,.014,.022);
 }
 for(const [z,h,size] of [[.665,1.283,.443],[.569,2.546,.271],[1.197,3.383,.435],[2.581,3.116,.603],[3.69,3.415,.518]]){
  box(leaf,-edge-.047,h,z,.081,size,size);
 }
 box(black,0,4.733,d+.024,w+.042,.069,.081);
 for(let k=0;k<=31;k++)box(black,-edge+k*.2,4.263,d+.031,.029,.934,.035);
 box('#365334',0,3.314,d,w,.931,.219);
 const name=label('花 · 时 间',leaf,'#fff9e8',.894,0,3.313,d+.119,w-.109);
 const ctx=name.material.map.image.getContext('2d');
 ctx.fillStyle=leaf;ctx.fillRect(0,0,1024,192);
 for(let k=0;k<1900;k++){
  ctx.fillStyle=k%2?'#4c6d40':'#425d36';
  ctx.fillRect((173*k)%1024,(k*89+Math.floor(k/7))%192,5,4);
 }
 ctx.font='bold 142px "KaiTi","Microsoft YaHei",sans-serif';ctx.fillStyle='#fff9e8';
 ctx.fillText('花 · 时 间',471,99,837);
 // Raised foliage, woody tendrils and flowers at the two ends of the sign.
 for(const side of [-1,1]){
  for(let j=0;j<8;j++){
   const u=side*(edge-.202+.109*Math.sin(j*1.63));
   box('#664834',u,.837+.332*j,d+.158,.057,.431,.066,0,.47*Math.cos(j*1.63));
   part('globe',j%3===0?'#f6e6cf':'#647e47',u+side*.09,1.036+.332*j,d+.188,.263,.174,.164,0,j);
  }
  for(let k=0;k<5;k++){
   const u=side*(2.978-.232*k);
   part('globe',k%2?'#e5bcb4':'#638552',u,3.803+.091*Math.sin(k*2),d+.164,.307,.254,.254);
  }
 }
 for(let k=0;k<12;k++)part('globe',k%2?'#68813e':'#4b6535',-edge+.078,4.153+.158*Math.sin(k),.176+.331*k,.376,.48,.514);
 // Buckets sit on shelves visible from both the street and the side landing.
 for(const h of [.506,1.172,1.838]){
  box('#bc8e59',-.463,h,.816,4.449,.071,.73);
  for(let n=0;n<7;n++){
   const u=-2.254+.607*n;
   part('stem',n%2?'#b89974':'#d5c5ac',u,h+.201,.832,.355,.354,.355);
   flowers.bouquet(u,h+.346,.832,n+Math.floor(h*3),.876+.076*Math.sin(n));
  }
 }
 box('#97714b',1.937,.672,2.67,1.26,.827,1.251);
 box('#c39d68',1.937,1.123,2.67,1.348,.077,1.387);
 for(let n=0;n<3;n++){
  const u=1.526+.393*n;
  part('stem','#c6c3ab',u,1.343,2.61,.331,.347,.33);
  flowers.bouquet(u,1.487,2.61,n+1,.89);
 }
 for(const side of [-1,1]){
  const u=side*(edge-.291),z=d+.456;
  if(!reserve(origin+z,p.v-u,.612,.611,'flowers'))continue;
  part('stem','#b3aa9b',u,.538,z,.546,.579,.54);
  flowers.bouquet(u,.823,z,side+2,1.464);
 }
 if(reserve(origin+5.974,p.v+2.287,1.962,1.528,'flower-table')){
  const u=-2.287,z=5.974;
  box('#607372',u,1.011,z,1.083,.068,.736);
  for(const side of [-1,1]){
   box('#323638',u+side*.326,.658,z,.058,.688,.052);
   const a=z+side*.676;
   box('#50544e',u,.702,a,.501,.065,.476);
   box('#545954',u,.947,a+.211*side,.491,.512,.045,side*.112);
   for(const k of [-1,1])box('#383a34',u+k*.188,.481,a,.038,.421,.308);
  }
  box('#373736',u,.381,z,.582,.085,.357);
  box('#67584a',u,1.527,z,.051,2.411,.049);
  part('stem','#9a8473',u,2.199,z,.203,1.304,.203);
  for(let k=0;k<5;k++)box('#aa907e',u+.086*Math.sin(k*1.257),2.197,z+.094*Math.cos(k*1.257),.079,1.272,.087);
 }
 flowers.finish();
 for(const z of [2.57,2.796]){
  box('#bd9162',-edge-.087,1.45,z,.058,1.356,.039);
  for(const h of [.871,2.029])box('#9e754c',-edge-.042,h,z,.118,.044,.044);
 }
 const stair=tiansenFlowerSteps,axis=p.v-stair.v,step=stair.depth/stair.count;
 for(let i=0;i<stair.count;i++){
  const h=.117+(i+1)*stair.rise/stair.count,z=stair.depth-(i+.5)*step;
  box('#99958f',axis,h/2,z,stair.width,h,step+.008);
  box('#c4c1b7',axis,h,z+.075,stair.width,.031,.068);
 }
 for(const side of [-1,1]){
  const u=axis+side*(stair.width/2-.061);
  const start=.044;
  for(let z=start;z<stair.depth;z+=.71)box('#454747',u,.624+stair.rise*(1-z/stair.depth),z,.055,.968,.056);
  box('#4a5050',u,1.125+stair.rise*(1-start/stair.depth)/2,(start+stair.depth)/2,.064,.069,(1-start/stair.depth)*Math.hypot(stair.depth,stair.rise),Math.atan2(stair.rise,stair.depth));
 }
 box('#333b38',axis,5.329,.131,stair.width,2.431,.158);
 box('#ae6b4f',axis,6.735,.275,stair.width+.431,.503,.517);
 box('#c12826',axis,6.675,.569,1.408,.764,.167);
 s.sign('M',origin+.665,base+6.682,stair.v,1.185,.758,Math.PI/2,'#c12826','#f5ca47');
 for(const h of [1.094,2.06,3.014,3.77])box('#857971',-edge-.858,.085,h,1.613,.039,.032);
 for(const side of [-1,1])box('#927e60',axis+side*.847,5.301,.236,.073,2.296,.059);
 // Only the coloured cladding adjoining the flower shop is evidenced here.
 for(let k=0;k<7;k++)for(let j=0;j<4;j++)
  box(['#a4a154','#847e55','#694853','#b1a964'][(k*3+j)%4],edge+.431+.655*k,1.741+3.372*j,1.611,.647,3.364,3.262);
 for(let j=-3;j<=3;j++)box('#4a4b47',-.16+.077*j,.113,d+2.469,.044,.019,.429);
}

export function addTiansenEastShop(s,p,eu,base,reserve){
 const frame=shopFrame(s,p,eu,base);
 if(p.id==='coffee')addCoffeeRoom(frame,p);
 else if(p.id==='gold'||p.id==='leysen')jewellery(frame,p);
 else if(p.id==='baby')babyShop(frame,p);
 else if(p.id==='food')restaurantFront(frame,p);
 else if(p.id==='flowers')flowerShop(s,frame,p,eu,base,reserve);
 else throw new Error('Missing Tiansen storefront: '+p.id);
}
