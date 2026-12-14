// The restaurant reference shows the counter and tables only. The other
// two photos show the facade, not a complete inventory of either shop.
export const leiSoupId='B0J095WLHO';
export const chengShopId='B0G0P9HEW1';
export const huiliId='B0HKVS81CG';
export const isSoupRow=id=>[leiSoupId,chengShopId,huiliId].includes(id);

export function paintSoupRow(ctx,x,y,id){
 const fill=(col,a,b,w,h)=>{ctx.fillStyle=col;ctx.fillRect(x+a,y+b,w,h);};
 const title=(str,a,b,w,h,col,font='"Microsoft YaHei",sans-serif')=>{
  ctx.fillStyle=col;ctx.font='bold '+h+'px '+font;ctx.fillText(str,x+a,y+b,w);
 };
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 if(id===leiSoupId){
  // The outer board, counter panel and menu share the atlas page.
  fill('#f4e7cf',0,0,1024,128);fill('#8c3027',0,112,734,13);
  title('雷记羊杂烧烤',366,59,643,91,'#8d3024','KaiTi,serif');
  fill('#f8efe6',740,0,145,128);
  title('羊杂汤',783,37,75,28,'#963c31','KaiTi,serif');
  for(let j=0;j<4;j++)fill('#ae6a51',751,65+j*7,45-j%2*6,3);
  ctx.fillStyle='#8f6850';ctx.beginPath();ctx.ellipse(x+837,y+79,39,28,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#d69559';ctx.beginPath();ctx.ellipse(x+837,y+75,35,21,0,0,Math.PI*2);ctx.fill();
  for(let i=0;i<28;i++){
   const a=2.4*i,r=Math.sqrt(i);
   fill(['#743f27','#769048','#f1e4b4'][i%3],836+Math.cos(a)*r*5,73+Math.sin(a)*r*3,5,4);
  }
  fill('#fff9df',887,0,137,128);
  title('雷记羊汤',913,21,43,22,'#3d332e');
  for(let i=0;i<2;i++){
   fill('#a53328',939+41*i,7,36,24);
   title(i?'凉菜':'主食',957+41*i,19,29,17,'#fff9ea');
  }
  const list=[['羊杂汤','羊汤','羊肉汤','羊杂锅'],['饼子','手擀面','面食','花卷'],['豆腐','花生米','凉菜','小菜']];
  list.forEach((col,i)=>col.forEach((str,j)=>title(str,910+i*43,46+21*j,35,15,'#372d27')));
 }else if(id===chengShopId){
  fill('#d5b191',0,0,1024,128);
  fill('#866e51',26,24,132,85);fill('#e7ceb0',20,16,132,85);
  title('现代终端',85,39,119,31,'#49403b');title('零售终端',85,78,119,31,'#49403b');
  title('成 成 烟 酒 茶',453,72,528,76,'#6f5845');
  title('成 成 烟 酒 茶',448,65,528,76,'#316e5a');
  fill('#ac2822',739,0,285,128);
  ['顺心如意年年好','如意财源日日来'].forEach((s,i)=>{
   [...s].forEach((ch,j)=>title(ch,810+142*i,10+j*18,94,16,'#ffe09a','KaiTi,serif'));
  });
 }else{
  fill('#8c5149',0,0,1024,128);
  title('惠利',128,53,143,63,'#fff4df','KaiTi,serif');
  title('皮 具 洗 护',444,54,457,77,'#481f20');
  title('皮 具 洗 护',440,50,457,77,'#ffb16b');
  title('干洗　水洗　烘衣　洗鞋　皮具养护　一站式洗护',366,106,647,25,'#f5e1c9');
  fill('#b8432e',744,0,280,128);
  [...'八方财源'].forEach((ch,i)=>title(ch,884,17+i*31,171,28,'#423429','KaiTi,serif'));
 }
 ctx.restore();
}

function bottles({box,round},x,y,z,count,spacing,seed){
 for(let i=0;i<count;i++){
  const u=x+(i-(count-1)/2)*spacing;
  const col=['#375441','#593426','#986731','#823933','#414234'][(i*3+seed)%5];
  round(col,u,y+.128,z,.113,.249,.112);
  round(col,u,y+.274,z,.052,.064,.053);
  round(i%3?'#e9cc7f':'#b33824',u,y+.314,z,.058,.029,.059);
  round(['#dfc988','#d8d4b9','#a73525'][(i+seed)%3],u,y+.124,z,.119,.099,.117);
 }
}

function setSoupTable(p,parts,x,v,pot){
 const {box,ball,round,solid,at}=parts;
 const h=pot?1.249:1.127;
 if(pot){
  box('#242525',x,1.048,v,.745,.096,.725);
  round('#ceccc1',x,1.172,v,.644,.177,.637);
  for(const k of [-1,1]){
   box('#bcbeb4',x+k*.394,h-.052,v,.031,.031,.227);
   for(const a of [-1,1])box('#bcbeb4',x+k*.347,h-.052,v+a*.099,.123,.033,.031);
  }
 }else round('#fff2db',x,1.065,v,.584,.124,.584);
 round(pot?'#e0b487':'#ac492d',x,h,v,pot?.608:.544,.02,pot?.608:.544);
 // Diced radish, meat, tofu and a small mound of scallion rings.
 for(let i=0;i<55;i++){
  const r=Math.sqrt(i/55)*(pot?.261:.231),t=i*2.39996;
  const u=x+Math.sin(t)*r,z=v+Math.cos(t)*r;
  const col=['#ede1c5','#894f36','#cd6734','#bc896c','#e3cbae','#935131'][i%6];
  if(i%3===0)ball(col,u,h+.024,z,.091,.046,.058);
  else solid.box(col,...at(u,h+.024,z),.054,.041,.049,p.angle+t,0,i*.17);
 }
 for(let i=0;i<37;i++){
  const r=.113*Math.sqrt(i/37),a=i*2.4;
  solid.box(['#72943e','#bdcd6e','#e1ecc4'][i%3],...at(x+r*Math.cos(a),h+.089-r*.268,v+r*Math.sin(a)),.021,.017,.024,p.angle+a);
 }
 for(let k=0;k<2;k++)box('#e3c081',x+.466+k*.029,1.007,v,.012,.017,.428);
}

function leiRoom(p,parts){
 const {box,round,ball,sign,tex}=parts;
 const metal='#a5a69e',dark='#43342a',wood='#855636';
 // Photo wall: vertical drinks rack, side opening, refrigerator and range.
 box('#ebe6db',0,1.714,-7.206,5.892,3.034,.104);
 box('#554d45',-1.615,1.416,-7.128,.883,2.512,.052);
 box('#e2e2d7',-.517,1.303,-6.821,1.132,2.236,.622);
 box('#514a43',-.517,1.652,-6.497,1.135,.041,.029);
 box('#b9b3a7',-.948,1.331,-6.457,.046,.435,.064);
 box('#8f9189',1.391,.784,-6.801,2.462,1.206,.85);
 box('#545652',1.391,1.437,-6.821,2.548,.144,.921);
 box('#777b76',1.391,2.286,-6.719,2.593,.281,1.03);
 for(const u of [.846,1.968]){
  round(metal,u,1.641,-6.693,.562,.254,.569);
  round('#575654',u,1.774,-6.693,.549,.038,.545);
 }
 // White service counter and two rows of stacked bowls.
 // Short sections keep the rotated collision boxes close to the counter.
 for(let i=-2;i<=2;i++){
  box('#d8d5c5',.477+i*.621,.711,-6.053,.621,1.052,.773);
  box(metal,.477+i*.645,1.274,-6.053,.645,.083,.871);
 }
 sign(.477,.735,-5.647,3.058,.966,742,883);
 for(let j=0;j<7;j++){
  const x=-.743+j*.38;
  for(let i=0;i<1+j%4;i++){
   round(j===5?'#443634':'#eee4cc',x,1.355+i*.056,-5.903,.277,.091,.275);
   round(j===5?'#3e2e26':'#cebea5',x,1.405+i*.056,-5.903,.22,.013,.223);
  }
 }
 box('#ac3024',1.73,1.364,-5.912,.482,.092,.396);
 box('#755740',.664,2.776,-6.274,4.201,.785,.108);
 sign(.664,2.774,-6.21,4.155,.751,889,1021);
 box(dark,-2.335,1.322,-5.872,1.348,2.254,.526);
 for(let j=0;j<5;j++){
  const y=.361+j*.424;
  box(wood,-2.335,y,-5.591,1.334,.052,.445);
  bottles(parts,-2.335,y+.025,-5.493,8,.155,j);
 }
 for(let i=0;i<3;i++){
  box(i===1?'#af6b38':'#b09a71',-2.784+i*.451,2.611,-5.847,.434,.349,.503);
  box('#8c3825',-2.781+i*.45,2.913,-5.865,.431,.246,.475);
 }
 for(const k of [-1,1])for(let j=0;j<2;j++){
  const x=k*2.018,z=-1.983-j*2.073;
  box('#6d4531',x,.949,z,1.619,.098,1.109);
  for(const a of [-1,1]){
   for(const b of [-1,1])box('#897967',x+a*.662,.53,z+b*.425,.062,.739,.063);
   box(wood,x,.622,z+a*.738,1.373,.084,.319);
   for(const b of [-1,1])box(dark,x+b*.587,.402,z+a*.738,.067,.391,.248);
  }
  if(!j)setSoupTable(p,parts,x,z,k<0);
  else for(const m of [-1,1])round('#eadac2',x+m*.472,1.047,z,.241,.091,.241);
 }
 box('#859398',-1.218,.427,-3.017,.314,.488,.293);
 box('#303337',-1.218,.688,-3.017,.339,.056,.319);
 for(const k of [-1,1]){
  box('#7b6c56',k*2.967,2.061,-2.97,.056,1.034,1.431);
  box('#e4dfc7',k*2.926,2.061,-2.97,.031,.967,1.371);
  for(let j=0;j<5;j++)box('#577284',k*2.895,2.356-j*.132,-2.971,.026,.046,.97);
  tex('lamp','#ffe9b3',k*1.963,3.11,-4.117,.118,.05,.961);
 }
 return 40;
}

function chengRoom(parts){
 const {box,sign,round,tex}=parts;
 for(const k of [-1,1]){
  sign(k*1.936,1.451,.227,.246,1.848,k<0?742:884,k<0?879:1021);
  box('#817355',k*1.678,.666,-1.552,1.194,.984,.583);
  tex('glass','#7e9791',k*1.678,1.254,-1.552,1.196,.247,.587);
  box('#c8c1ab',k*1.678,1.401,-1.553,1.228,.051,.601);
  for(let j=0;j<4;j++){
   const y=.529+j*.453;
   box('#704a34',k*2.761,y,-4.216,.54,.057,4.67);
   for(let i=0;i<11;i++){
    const v=-2.156-i*.415;
    box(['#a2372d','#966334','#dbb973','#664138'][(i+j)%4],k*2.644,y+.201,v,.293,.344,.296);
    box('#e8d9b0',k*2.482,y+.194,v,.037,.143,.14);
   }
  }
 }
 box('#453329',0,1.54,-7.157,5.742,2.75,.147);
 for(let j=0;j<5;j++){
  box('#a57a56',0,.416+j*.469,-6.829,5.663,.069,.521);
  bottles(parts,0,.449+j*.469,-6.733,18,.277,j);
 }
 for(let i=0;i<2;i++){
  box('#a67a54',-2.633,.383+i*.423,.773,.725,.419,.452);
  box('#deb997',-2.639,.383+i*.423,1.009,.122,.402,.022);
 }
 box('#413734',2.756,.937,.486,.338,1.491,.233);
 for(let i=0;i<2;i++){
  box('#79929c',2.752,1.363-i*.424,.612,.218,.23,.027);
  round('#2d3134',2.752,1.193-i*.423,.612,.079,.054,.081);
 }
 return 90;
}

function leatherRoom(parts,fan){
 const {box,ball,round,tex,sign}=parts;
 fan(2.731,2.283,.546,1.023);
 sign(2.634,1.266,.299,.235,1.391,747,1020);
 // Small sole edges, contrasting uppers, shoeboxes and a rail of coats.
 for(let j=0;j<5;j++){
  const y=.363+j*.41;
  box('#cabc98',-2.644,y,-3.653,.74,.062,5.233);
  for(let i=0;i<7;i++){
   const z=-1.481-i*.737;
   const color=['#f4ecd6','#966445','#363e42','#67645a'][(j+i)%4];
   for(const k of [-1,1]){
    box('#463a32',-2.601,y+.073,z+k*.116,.455,.058,.183);
    ball(color,-2.647,y+.158,z+k*.116,.393,.198,.178);
    box(color,-2.767,y+.246,z+k*.116,.164,.129,.177);
   }
  }
 }
 box('#475350',2.17,2.396,-4.154,.074,.074,4.977);
 for(const v of [-1.698,-6.624])round('#525855',2.17,1.302,v,.086,2.231,.084);
 for(let j=0;j<14;j++){
  const v=-1.965-j*.334,col=['#b2aca4','#52525b','#645044','#857964','#e3d4bd'][(j+2)%5];
  box('#c3b08b',2.17,2.269,v,.04,.211,.041);
  box('#9d7449',2.17,2.163,v,.741,.041,.061);
  box(col,2.17,1.505,v,.607,1.264,.241);
  for(const k of [-1,1])box(col,2.17+k*.33,1.727,v,.137,.772,.196);
  box('#d6c398',2.174,1.518,v+.128,.015,1.183,.012);
  box('#443d39',2.175,2.088,v+.119,.142,.12,.029);
 }
 for(let j=-1;j<=1;j++){
  const x=j*1.07;
  box('#e5e3d8',x,.88,-6.667,.977,1.405,.968);
  ball('#42545a',x,.796,-6.151,.716,.723,.136);
  ball('#6f8b93',x,.796,-6.091,.534,.532,.083);
  box('#808c84',x+.201,1.393,-6.176,.346,.119,.044);
 }
 tex('lamp','#fcf4c9',0,3.117,-3.429,2.172,.061,.252);
 return 35;
}

export function addSoupRowRoom(p,parts,fan){
 if(p.id===leiSoupId)return leiRoom(p,parts);
 if(p.id===chengShopId)return chengRoom(parts);
 return leatherRoom(parts,fan);
}
