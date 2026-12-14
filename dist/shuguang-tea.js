// Two different styles of the barbecue frontage were photographed. The pale
// panel, red menu pills and iced tea-shop awning are visible together.
const tea='B0FFI8CU8O',barbecue='B0KB1UBJDC',hair='B0MG4OYV0Q',trade='B0G0SO3PH1';
export const teaShops=[tea,barbecue,hair,trade];
export const isTeaShop=id=>teaShops.includes(id);

export function teaArt(ctx,x,y,id){
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 const fill=(col,u,v,w,h)=>{ctx.fillStyle=col;ctx.fillRect(x+u,y+v,w,h);};
 const title=(str,u,v,width,size,col,family='"Microsoft YaHei",sans-serif')=>{
  ctx.font='bold '+size+'px '+family;ctx.fillStyle=col;ctx.fillText(str,x+u,y+v,width);
 };
 const circle=(col,u,v,r)=>{
  ctx.fillStyle=col;ctx.beginPath();ctx.arc(x+u,y+v,r,0,Math.PI*2);ctx.fill();
 };
 fill(id===hair?'#b4a99f':id===trade?'#5c3d32':'#f4e8ce',0,0,1024,128);
 if(id===tea){
  title('清 香 茶 行',391,55,541,76,'#bfb290');
  title('清 香 茶 行',387,51,541,76,'#37614d');
  fill('#935040',0,100,736,28);
  title('茶具　茶叶　茶文化',359,115,598,21,'#f3ddac');
  for(let j=0;j<4;j++){
   const a=j*Math.PI/2;
   circle('#458366',88+24*Math.sin(a),52+21*Math.cos(a),18);
  }
  circle('#e6d08b',88,52,10);fill('#bb3021',740,0,284,128);
  title('茶',882,66,245,119,'#ffdc62','KaiTi,serif');
 }else if(id===barbecue){
  fill('#f6ece8',0,0,1024,128);
  for(const a of [67,664]){
   circle(a===67?'#372c2c':'#a63727',a,64,60);
   for(let i=0;i<39;i++){
    const r=Math.sqrt(i)*7,t=i*2.396;
    circle(['#f2b856','#9d271a','#cb5533'][i%3],a+Math.cos(t)*r,65+Math.sin(t)*r,6);
   }
  }
  title('友口福东北烧烤',366,49,469,63,'#342b33','KaiTi,serif');
  for(const [j,text] of ['小龙虾','小海鲜','特色烤串','精致炒菜'].entries()){
   const u=199+j*110;
   fill('#c33639',u-46,87,92,29);title(text,u,101,86,20,'#fff6ef');
  }
  fill('#aa261b',742,0,280,128);
  for(const [j,text] of ['迎春接福','生意兴隆'].entries()){
   [...text].forEach((ch,i)=>title(ch,811+j*141,16+i*31,80,28,'#f6c85e','KaiTi,serif'));
  }
 }else if(id===hair){
  title('金流造型',453,55,452,85,'#796355');
  title('金流造型',449,50,452,85,'#fff0db');
  title('专业美发 · 烫染设计',452,108,402,23,'#f9e4c9');
  circle('#63554f',122,59,53);circle('#e9d7c8',124,69,39);
  for(let i=-4;i<=4;i++)circle('#665951',121+i*11,25+i*i,12);
  for(const k of [-1,1])fill('#5e504b',115+k*17,68,13,3);
  fill('#5e504b',115,84,18,2);
  fill('#ae3227',740,0,284,128);title('首次体验价',884,65,254,61,'#fee7cf');
 }else{
  title('君子吴一烟酒商行',366,62,673,67,'#f5d39f');
  fill('#c79f6d',18,106,688,4);
  fill('#d6c4ab',740,0,284,128);fill('#2c867b',740,104,284,24);
  circle('#fff8ea',768,53,19);
  title('于明虎中医诊所',900,54,216,67,'#167475');
 }
 ctx.restore();
}

export function teaRoom(p,{box,tex,ball,round,sign,solid,at}){
 const isTea=p.id===tea,isFood=p.id===barbecue,salon=p.id===hair;
 const tilt=(col,u,y,v,w,h,d,a=0,rx=0,rz=0)=>solid.box(col,...at(u,y,v),w,h,d,p.angle+a,rx,rz);
 const wood='#805235',dark='#4a3931',silver='#858d8a';
 if(isTea){
  for(let j=0;j<6;j++)box(j%2?'#235072':'#1a446b',0,2.932+j*.056,.431,4.812,.054,.113);
  for(let j=-15;j<=15;j++){
   const col=j%2?'#eadfa3':'#497047';
   tilt(col,j*.156,2.899,.747,.156,.091,1.194,0,.214);
   box(col,j*.156,2.679,1.325,.156,.201,.059);
  }
  for(const k of [-1,1]){
   sign(k*1.688,1.623,.21,.943,1.185,744,1018);
   box('#806648',k*1.596,.642,.021,1.28,.922,.288);
   for(let i=-2;i<=2;i++){
    const x=k*1.596+i*.228;
    round(i%2?'#956a34':'#637344',x,1.244,.003,.191,.266,.188);
    round('#cbad65',x,1.393,.003,.204,.045,.202);
   }
  }
 }else if(isFood){
  // A single suspended bulb above a partly lowered corrugated shutter.
  for(let j=0;j<11;j++)box(j%2?'#8e8883':'#afa699',0,2.531+.061*j,.293,4.67,.057,.148);
  box('#3b3837',0,3.026,.892,.023,.432,.022);
  tex('lamp','#f9dfad',0,2.716,.89,.147,.187,.144);
  for(const k of [-1,1]){
   sign(k*2.611,1.593,.272,.255,1.882,k<0?746:888,k<0?876:1016);
   box('#414449',k*1.859,1.38,.184,.045,2.27,.082);
  }
  round('#b6b8b3',2.524,.413,.608,.459,.488,.457);
  round('#e0d7c9',2.524,.661,.608,.477,.044,.477);
  round('#636260',2.524,.691,.608,.414,.016,.414);
  // Folded aluminium ladder tucked against the outside jamb.
  for(const k of [-1,1])tilt(silver,3.009+k*.161,1.208,.671,.044,2.192,.061,0,-.225);
  for(let j=0;j<6;j++)box(silver,3.011,.431+j*.32,.852-j*.074,.342,.047,.058);
 }else if(salon){
  box('#ab2925',0,3.025,1.281,4.589,.359,.103);
  sign(0,3.025,1.343,4.477,.337,744,1019);
  for(const k of [-1,1]){
   const x=k*2.497;
   box('#4d4341',x,2.034,.399,.283,1.121,.221);
   for(let j=0;j<9;j++){
    tilt(['#6549a9','#f2e3de','#b83949'][j%3],x,1.628+j*.101,.534,.249,.091,.061,0,0,0,.32);
    if(j%3===1)tex('lamp','#eeceb9',x,1.614+j*.101,.571,.104,.044,.018);
   }
   // Khaki folding seats at the two edges of the opening.
   const seat=k*1.927;
   tilt('#676344',seat,.946,.567,.676,.676,.069,0,-.123);
   box('#625e48',seat,.612,.751,.689,.071,.514);
   for(const m of [-1,1])for(const a of [-1,1])tilt('#353635',seat+m*.264,.419,.701,.032,.616,.032,0,a*.706);
  }
 }
 let goods=0;
 if(salon){
  for(const k of [-1,1])for(let j=0;j<3;j++){
   const v=-1.928-j*1.938;
   box(dark,k*2.943,1.763,v,.152,1.57,1.271);
   tex('glass','#789494',k*2.847,1.761,v,.071,1.414,1.125);
   box(wood,k*2.69,1.016,v,.584,.126,1.45);
   for(let n=0;n<3;n++){
    round(n===0?'#498277':'#ac7a49',k*2.624,1.224,v+.349+n*.12,.089,.276,.091);
    round('#302e29',k*2.624,1.386,v+.349+n*.12,.059,.056,.061);
   }
   round(silver,k*1.771,.228,v,.601,.081,.601);
   round('#494541',k*1.771,.468,v,.152,.464,.152);
   box('#363839',k*1.767,.747,v,.703,.194,.632);
   box('#414341',k*1.444,1.091,v,.154,.734,.642);
   for(const m of [-1,1])box('#4f4c47',k*1.771,.97,v+m*.321,.592,.083,.049);
   goods++;
  }
  for(const k of [-1,1])box('#727476',k*.669,1.606,-7.18,.268,2.21,.204);
  box('#5a686a',0,2.635,-7.177,1.573,.166,.21);
  for(let j=-4;j<=4;j++)box('#817f75',j*.131,1.456,-7.177,.127,2.159,.034);
 }else if(isFood){
  box('#535958',0,1.794,-7.201,4.532,1.288,.103);
  box('#879790',0,1.804,-7.124,4.357,1.114,.047);
  box('#764932',0,1.203,-6.978,4.584,.076,.552);
  for(let i=-3;i<=3;i++){
   const x=i*.541;
   box('#707675',x,1.811,-7.064,.043,1.138,.067);
   for(let j=0;j<4;j++)round('#e6e0d2',x,1.271+j*.043,-6.898,.26,.049,.264);
  }
  for(const k of [-1,1])for(let j=0;j<3;j++){
   const z=-1.831-j*2.039,x=k*2.057;
   box('#8b6349',x,.939,z,1.493,.069,.917);
   for(const m of [-1,1]){
    box('#434644',x+m*.594,.552,z,.079,.79,.695);
    round('#ddd6c6',x+m*.461,.998,z,.298,.038,.294);
    box('#a47c4d',x,.588,z+m*.691,1.362,.112,.383);
    for(const side of [-1,1])box(dark,x+side*.485,.357,z+m*.691,.084,.386,.273);
   }
   box('#d4c1a7',x,1.046,z-.239,.226,.147,.121);
   box('#866b52',k*2.963,1.994,z,.091,.883,1.339);
   box('#ab5340',k*2.906,1.994,z,.063,.747,1.199);
   for(let i=-2;i<=2;i++)box('#f3daac',k*2.862,1.977+i*.112,z,.048,.026,.78+.18*Math.sin(j+i));
   goods++;
  }
 }else{
  // Closed tins, cartons and an unstaffed counter. All stock is scenery.
  for(const k of [-1,1]){
   box(wood,k*1.961,.652,-2.496,.814,.948,2.186);
   tex('glass','#869e97',k*1.961,1.231,-2.496,.786,.246,2.143);
   box(wood,k*1.961,1.372,-2.496,.883,.052,2.251);
  }
  for(let j=0;j<4;j++){
   const y=.466+j*.524;
   box(dark,0,y,-6.839,5.487,.069,.693);
   for(let i=-8;i<=8;i++){
    const x=i*.294,col=['#8f3730','#58673e','#ad7844','#ceae77'][(i+8+j)%4];
    if(isTea){
     round(col,x,y+.237,-6.725,.246,.394,.241);
     round('#d7b679',x,y+.459,-6.725,.259,.061,.249);
    }else box(col,x,y+.232,-6.727,.271,.386,.257);
    box('#f3e2b3',x,y+.247,-6.584,.112,.162,.032);goods++;
   }
  }
  if(isTea){
   box(wood,-1.909,.883,-5.226,1.598,.134,.911);
   for(const k of [-1,1])box(dark,-1.911+k*.626,.504,-5.226,.104,.66,.736);
   ball('#ad6539',-1.871,1.088,-5.241,.349,.308,.356);
   round('#88482a',-1.871,1.241,-5.241,.214,.042,.213);
   for(let j=0;j<4;j++)round('#efebd9',-2.33+.287*j,1.017,-4.942,.142,.139,.144);
  }
 }
 return goods;
}

// The map has a courier office here but no exterior photo. Keep the existing
// name and footprint. Add estimated locker banks and service windows.
export function addCourierSides({box,tex,round}){
 for(const k of [-1,1]){
  for(const v of [-1.895,-5.654]){
   box('#d6c8ad',k*3.222,5.193,v,.101,1.851,2.052);
   tex('glass','#6b8488',k*3.291,5.19,v,.065,1.683,1.883);
   box('#cecebd',k*3.343,5.195,v,.045,1.709,.065);
   box('#cecebd',k*3.343,5.519,v,.045,.053,1.921);
   box('#a99c8d',k*3.32,4.25,v,.275,.127,2.101);
  }
  round('#858982',k*3.291,3.438,-6.944,.083,6.677,.081);
  box('#344d64',k*3.394,1.343,-3.482,.38,2.378,4.763);
  box('#365d7a',k*3.473,2.645,-3.482,.703,.136,5.043);
  for(let j=-4;j<=4;j++)for(let i=0;i<5;i++){
   const z=-3.482+j*.515,y=.428+i*.449;
   if(j===0&&i===2){
    box('#233438',k*3.615,y,z,.081,.413,.474);
    tex('lamp','#97c3c5',k*3.658,y,z,.023,.206,.363);continue;
   }
   box(i===4?'#5793b2':'#bec8ca',k*3.616,y,z,.078,.416,.478);
   box('#4c5962',k*3.664,y,z+.177,.026,.063,.044);
  }
 }
}
