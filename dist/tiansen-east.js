// Facing the east elevation, u is to the viewer's right and d faces the street.
// The photographs establish visible details, not measured floor plans.
function shopFrame(s,p,eu,base){
 const face=eu+.2;
 const part=(kind,color,u,h,d,w,height,depth,pitch=0,roll=0)=>
  s.part(kind,color,face+d,base+h,p.v-u,w,height,depth,Math.PI/2,pitch,roll);
 const box=(...args)=>part('box',...args);
 const sign=(text,u,h,d,width,height,bg,ink)=>s.sign(text,face+d,base+h,p.v-u,width,height,Math.PI/2,bg,ink);
 const label=(text,color,ink,height=1.24)=>{
  const mesh=sign(text,0,4.59,.521,p.width-.18,height,color,ink);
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

export function addTiansenEastShop(s,p,eu,base){
 const frame=shopFrame(s,p,eu,base);
 if(p.id==='coffee')addCoffeeRoom(frame,p);
 else if(p.id==='gold'||p.id==='leysen')jewellery(frame,p);
 else if(p.id==='baby')babyShop(frame,p);
 else return false;
 return true;
}
