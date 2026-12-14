// Three shops on the gable of the same surveyed six-storey block. The
// storefronts stop at the existing wall. No full interior photos are known.
const buyang='B0FFJ1A74T',pastry='B0FFIP2A1C',timber='B0FFJ037SH';
export const isPastryRow=id=>[buyang,pastry,timber].includes(id);

export function pastryArt(ctx,x,y,id){
 const cake=id===pastry,bronze=id===buyang;
 const fill=(col,u,w)=>{ctx.fillStyle=col;ctx.fillRect(x+u,y,w,128);};
 const title=(text,u,v,width,size,col,font='"Microsoft YaHei",sans-serif')=>{
  ctx.fillStyle=col;ctx.font='bold '+size+'px '+font;ctx.fillText(text,x+u,y+v,width);
 };
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 fill(cake?'#9d4546':bronze?'#455860':'#2d5891',0,1024);
 if(cake){
  for(let u=2;u<704;u+=11){fill('#6e3436',u,3);fill('#bb6663',u+4,2);}
  for(const [i,glyph] of [...'晨晨酥饼'].entries()){
   title(glyph,147+i*139,70,99,87,'#5f3031');
   title(glyph,143+i*139,64,99,87,'#fffaf2');
  }
  // The circled 2 is painted on the ochre wall above the bakery.
  fill('#daa856',767,257);
  ctx.strokeStyle='#5e5645';ctx.lineWidth=4;
  ctx.beginPath();ctx.ellipse(x+895,y+64,107,56,0,0,Math.PI*2);ctx.stroke();
  title('2',894,68,150,86,'#5e5645','Arial');
 }else if(bronze){
  for(const [du,col] of [[6,'#283739'],[0,'#fbfaf2']]){
   title('SMIED',155+du,59+du,251,68,col,'Arial');
   title('步阳安全门',487+du,58+du,360,71,col);
  }
  fill('#ece9d9',291,4);ctx.fillStyle='#edc783';ctx.fillRect(x+14,y+96,680,5);
  title('BY  2457.HK',589,114,161,22,'#f1ebe0','Arial');
  fill('#271f22',760,264);title('别墅门 · 楼宇',892,66,240,62,'#ff6c6b');
 }else{
  for(let i=0;i<128;i+=8){ctx.fillStyle='#224979';ctx.fillRect(x,y+i,710,2);}
  title('顺 利 原 木 门',351,48,610,72,'#f7fcff');
  title('专业木质　整装定制',355,106,476,29,'#fff2d4');
  fill('#e63819',758,17);fill('#fc7933',765,5);
  fill('#987259',777,247);title('安全门 智能锁',900,64,228,71,'#f8eee3');
 }
 // Narrow vertical strips on the same texture page as the shop name.
 fill('#a62419',711,46);
 const lines=cake?['迎新春万事胜意','逢佳节心想事成']:['迎春接福家兴旺','开门纳喜事吉祥'];
 lines.forEach((line,i)=>[...line].forEach((glyph,j)=>{
  title(glyph,723+i*22,10+j*18,17,16,'#ffe3a0','KaiTi,serif');
 }));
 ctx.restore();
}

export function addPastryFront(p,{box,tex,round,ball,at,solid,sign}){
 const cake=p.id===pastry,bronze=p.id===buyang;
 const spin=(col,x,y,z,w,h,d,a=0,rx=0,rz=0)=>solid.box(col,...at(x,y,z),w,h,d,p.angle+a,rx,rz);
 const dark='#353332',silver='#b9b7ac',copper='#bf855b',paint=cake?'#93463c':'#51332e';
 const door=cake?-1.34:bronze?-.373:0;
 // Fill the short limestone returns between modules on the host wall.
 const left=bronze?0:cake?.623:.169,right=bronze?.623:cake?.169:0;
 const span=p.w+left+right,centre=(right-left)/2;
 tex('stone',paint,centre,2.377,.112,span,4.717,.211);
 for(let i=0;i<5;i++)tex('stone',i%2?paint:cake?'#994c43':'#5b3934',centre,.712+.69*i,.231,span,.684,.054);
 for(const [y,h,z] of [[.153,.303,1.392],[.363,.128,1.032]]){
  tex('stone',cake?'#767370':'#665c55',0,y,z/2,p.w,h,z);
  box('#bbb7a8',0,y+h/2-.02,z,p.w,.025,.015);
 }
 const seal=(u,y,width)=>{
  box('#b33424',u,y,.446,width,.198,.031);
  for(let j=-1.5;j<=1.5;j++)box('#e9b768',u+j*width*.216,y,.468,width*.129,.092,.018);
 };
 const scroll=(u,right=false)=>{
  box('#9f3021',u,1.561,.33,.228,2.208,.05);
  const start=right?735:713;
  sign(u,1.561,.361,.223,2.153,start,start+20);
 };
 const glazed=(x,w)=>{
  box(dark,x,1.829,.29,w,2.819,.096);
  tex('glass','#526266',x,2.98,.362,w-.108,.415,.043);
  for(const k of [-1,1]){
   box(k===1?'#374448':'#475e62',x+k*w*.25,1.579,.36,w*.5-.07,2.259,.048);
   for(const y of [2.38,2.511])tex('glass','#647774',x+k*w*.25,y,.39,w*.41,.035,.013);
   for(const j of [0,1])box(dark,x+k*(w*.5-.032)*j,1.574,.402,.045,2.284,.063);
   for(const y of [.469,2.715])box('#403e3d',x+k*w*.25,y,.409,w*.5,.061,.098);
   box(silver,x+k*.109,1.518,.488,.039,.611,.041);
   for(const y of [1.255,1.785])box(silver,x+k*.109,y,.448,.039,.034,.096);
   box('#e5dfca',x+k*.146,1.945,.413,.111,.128,.018);
  }
  seal(x,2.827,.569);
 };
 if(bronze){
  // Four black glazed leaves with bronze key-pattern rails.
  for(const k of [-1,1]){
   box('#aa724d',door+k*1.753,1.735,.351,.172,2.743,.199);
   scroll(door+k*1.975,k>0);
  }
  for(let i=0;i<4;i++){
   const x=door+(i-1.5)*.831;
   box(copper,x,1.655,.358,.815,2.468,.182);
   tex('glass','#2a3233',x,1.678,.472,.615,2.063,.059);
   for(const y of [.804,1.516,1.847,2.522])for(const k of [-1,1]){
    const a=x+k*.154;
    for(const side of [-1,1]){
     box(copper,a+side*.127,y,.518,.026,.242,.021);
     box(copper,a,y+side*.119,.518,.279,.026,.021);
    }
    box(copper,a,y,.517,.13,.026,.024);
    box(copper,a+k*.066,y+.054,.517,.024,.111,.021);
   }
  }
  for(const [h,w] of [[2.968,3.66],[3.106,3.75],[3.237,3.899]])box('#996040',door,h,.372,w,.121,.272);
  for(const k of [-1,1])box('#d4a16d',door+k*.082,1.55,.567,.042,.358,.057);
  seal(door,3.038,.757);
  for(let j=0;j<2;j++){
   const x=1.958+j*.633;
   box('#37363a',x,.462,.811,.62,.073,.391);
   for(const k of [-1,1]){
    box('#c4512c',x+k*.273,.912,.763,.067,.839,.078);
    box(silver,x+k*.246,1.624,.789,.053,.842,.067);
   }
   for(const y of [.546,1.206,2.017])box(y>2?silver:'#c34f2b',x,y,.769,.546,.065,.081);
  }
  box(dark,door,3.479,.352,2.38,.347,.172);
  sign(door,3.482,.45,2.287,.321,762,1020);
 }else if(cake){
  for(const k of [-1,1]){
   const x=k*1.34;
   glazed(x,2.209);
   // Warm trays behind the lower glass and a small paper bag display.
   box('#8e7451',x,.804,.405,2.083,.706,.036);
   for(const y of [.672,1.024]){
    box('#d2b887',x,y-.113,.447,1.977,.034,.084);
    for(let i=-3;i<=3;i++)ball(i%2?'#cc9957':'#e6b569',x+i*.261,y,.449,.221,.179,.08);
   }
   box('#5d4842',x,3.446,.844,.079,.353,.093);
   tex('lamp','#fff1ca',x,3.238,.847,.154,.154,.151);
  }
  scroll(-2.645);scroll(.01,true);
  round('#d5cdb7',2.865,1.946,.385,.103,3.433,.115);
  for(const y of [.591,2.521,3.426])round('#a39f94',2.865,y,.382,.136,.065,.139);
  // Exterior horn on a wall bracket, left of the upper glazing.
  box('#423d3b',-2.541,2.956,.549,.155,.104,.629);
  for(let i=0;i<5;i++)ball(i===4?'#222424':'#514941',-2.51,3.044,.611+i*.084,.154+i*.065,.154+i*.065,.112);
  box('#e9be46',-2.813,.61,.791,.375,.369,.343);
  for(let j=0;j<4;j++)spin('#6d5541',-2.819+j*.055,1.113,.821,.024,.743,.031,0,0,0,(j-1.5)*.096);
  sign(-.455,10.667,.071,2.261,2.263,771,1020);
 }else{
  glazed(0,3.73);
  for(const k of [-1,1]){
   scroll(k*2.063,k>0);
   const x=k*1.731;
   round('#5f4636',x,3.33,.866,.046,.515,.048);
   ball('#c63122',x,3.017,.869,.622,.442,.624);
   for(const y of [2.804,3.224])round('#d6a04b',x,y,.869,.231,.052,.232);
   round('#bd4722',x,2.661,.869,.034,.257,.034);
   for(let j=-4;j<=4;j++){
    const f=Math.sqrt(1-(j*.196)**2);
    sign(x+j*.058,3.017,.884+.309*f,.056,.402*f,759,774);
   }
   tex('lamp','#fbb552',x,2.798,.867,.17,.074,.166);
  }
  box('#8c6d58',0,4.132,.702,6.373,.922,1.306);
  sign(0,4.132,1.369,5.786,.818,779,1020);
 }
 const top=!cake&&!bronze?5.298:4.233;
 const tone=cake?'#8b3c34':bronze?'#4f6064':'#264978';
 box(tone,0,top,.631,p.w,1.163,1.168);
 sign(0,top,1.228,p.w-.055,1.116,3,706);
 box(cake?'#d9cdb7':'#393e3e',0,3.633,.687,p.w,.088,1.365);
 if(bronze){
  tex('glass','#477474',0,3.576,.663,p.w,.051,1.272);
  for(let i=-2;i<=2;i++)box('#363b3c',i*1.442,3.511,.757,.046,.105,1.195);
 }
 return {id:p.id,role:p.role,hostId:p.hostId,apron:p.apron,facadePhotoReviewed:true,
  goods:bronze?2:cake?28:0,front:bronze?'bronze-four-leaves':cake?'paired-pastry-windows':'lantern-glazing',
  doorCenter:at(door,0,0),doorWidth:bronze?1.641:cake?2.12:1.782,signHeight:top,
  signStyle:'photo-gable',interiorPhoto:false,walkIn:false};
}
