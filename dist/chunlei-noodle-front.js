export const chunleiNoodleId='B0FFK2KA3L';
const chunleiLeft='context-B0FFK2KA3L--1-1',chunleiRight='context-B0FFK2KA3L-1-1';
export function isChunleiFlank(id){return id===chunleiLeft||id===chunleiRight;}

export function paintChunleiNoodle(ctx,x,y){
 ctx.save();ctx.translate(x,y);ctx.textAlign='center';ctx.textBaseline='middle';
 for(const [offset,lower] of [[0,false],[376,true]]){
  ctx.fillStyle=lower?'#8e1834':'#9a2d46';ctx.fillRect(offset,0,376,128);
  for(let i=2;i<376;i+=5){ctx.fillStyle='#571b2d';ctx.fillRect(offset+i,0,1.2,128);ctx.fillStyle='#c85865';ctx.fillRect(offset+i+2,0,1,128);}
  ctx.fillStyle='#3f2431';ctx.font='900 80px "Microsoft YaHei",sans-serif';ctx.fillText('四十里铺羊肉面',offset+190,lower?60:67,349);
  ctx.fillStyle='#f3ede3';ctx.fillText('四十里铺羊肉面',offset+188,lower?54:61,349);
  if(lower){ctx.font='bold 16px "Microsoft YaHei",sans-serif';ctx.fillText('始于2014',offset+326,111,78);}
 }
 // The upper panes carry a printed blue-sky-and-grass landscape. Paint it
 // into the sign atlas so the scene remains usable offline.
 for(let j=0;j<88;j++){const t=j/87;ctx.fillStyle=`rgb(${59+Math.round(t*99)},${116+Math.round(t*89)},${170+Math.round(t*61)})`;ctx.fillRect(752,j,272,1);}
 for(const [cx,cy,r] of [[19,28,13],[36,28,15],[47,23,8],[82,47,7],[122,25,13],[140,21,10],[152,27,15],[178,55,9],[193,53,10],[237,42,14],[253,36,9],[266,43,10]]){
  ctx.fillStyle='#e9edf0';ctx.beginPath();ctx.ellipse(752+cx,cy,r*1.3,r*.48,0,0,Math.PI*2);ctx.fill();
 }
 ctx.fillStyle='#759f48';ctx.fillRect(752,87,272,41);
 for(let i=0;i<500;i++){ctx.fillStyle=['#547e38','#66923a','#90aa54','#9bb05e'][i%4];ctx.fillRect(752+i*83%270,88+(i*67+Math.floor(i/270)*13)%39,1.6,1.3);}
 ctx.restore();
}

export function addChunleiNoodleShell(p,box,tex){
 const d=p.depth,w=p.w,h=6.85;
 tex('plaster','#bdb3a0',0,(3.1+h)/2,-d/2,w,h-3.1,d);
 for(const side of [-1,1])tex('stone','#88837a',side*(w/2-.09),1.55,-d/2,.18,3.1,d);
 tex('plaster','#938c83',0,1.55,-d+.09,w,3.1,.18);
 // From the street, the open glass leaves reveal a short shaded vestibule.
 tex('plaster','#403f3c',0,1.48,-1.36,w-.2,2.96,.12);
 tex('roof','#9c998a',0,h+.055,-d/2,w,.11,d);
 for(const side of [-1,1])box('#b8b3a4',side*(w/2-.055),h+.15,-d/2,.11,.22,d);
 for(const side of [-1,1])tex('stone','#b5aa96',side*(w/2+.15),3.425,-d/2,.302,6.85,d);
 box('#bab4a4',0,h+.15,-d+.07,w,.22,.14);
 for(const u of [-w*.24,w*.24]){box('#c2bbae',u,5.03,-d-.04,w*.32,1.65,.10);tex('glass','#657779',u,5.03,-d-.11,w*.28,1.45,.04);}
}

export function addChunleiNoodleFront(p,box,tex,round,ball,sign,at){
 const w=p.w,crimson='#a82b45',frame='#303536';
 const board=(y,h,upper)=>{box('#70253b',0,y,.21,w,h,.35);sign(0,y,.392,w-.10,h-.09,upper?1:377,upper?375:751);};
 board(3.63,1.1,false);board(6.68,.89,true);
 for(const side of [-1,1]){
  box(crimson,side*(w/2-.23),1.55,.085,.46,3.1,.25);
  box('#b53a53',side*(w/2-.11),5.18,.09,.22,2.14,.28);
  box('#861f36',side*(w/2-.26),5.18,.07,.09,2.14,.24);
 }
 const wx=.16,ww=w*.70,wy=5.23,wh=1.95;
 box('#552b3c',wx,wy,.16,ww+.22,wh+.22,.15);
 sign(wx,wy,.265,ww,wh,753,1023);
 for(const u of [-.49,-.29,.30,.49])box(frame,wx+u*ww,wy,.292,.045,wh,.051);
 for(const side of [-1,1]){
  const u=wx+side*ww*.398;box('#232c31',u,4.65,.301,ww*.18,.045,.055);
  box('#444645',u,4.46,.36,ww*.17,.08,.15);
 }
 // Three weathered outdoor air-conditioning units share the left reveal.
 for(let j=0;j<3;j++){
  const y=4.54+j*.64,u=-w*.407;
  box('#81736b',u,y-.285,.34,.64,.06,.57);
  box('#d0c7ac',u,y,.50,.65,.49,.43);box('#5f655c',u-.049,y,.724,.43,.35,.023);
  for(let k=0;k<7;k++)box('#b5b1a2',u-.049,y-.14+k*.048,.747,.40,.018,.018);
  for(let k=0;k<3;k++)box('#a39f90',u+.224,y-.11+k*.091,.735,.071,.018,.018);
 }
 const entrance=w*.351,sidelight=(w-.91-entrance)/2;
 for(const side of [-1,1]){
  const u=side*(entrance/2+sidelight/2);
  tex('glass','#444b4d',u,1.52,.005,sidelight-.06,2.92,.046);
  for(const x of [u-sidelight/2,u+sidelight/2])box('#6a6960',x,1.51,.082,.041,2.96,.075);
  box('#4a4944',u,.35,.057,sidelight,.07,.046);
  // Open folding leaves run into the vestibule, clear of its centre.
  tex('glass','#75807d',side*(entrance/2-.04),1.39,-.34,.035,2.48,.65);
  for(const v of [-.65,-.025])box('#a09e91',side*(entrance/2-.04),1.39,v,.057,2.52,.044);
  for(const y of [.15,2.64])box('#b0a995',side*(entrance/2-.04),y,-.34,.059,.041,.66);
  const lx=side*w*.276;
  round('#473832',lx,2.91,.46,.035,.22,.035);ball('#a82b2c',lx,2.69,.46,.42,.33,.42);
  for(const y of [2.54,2.84])round('#b1914c',lx,y,.46,.18,.045,.18);
  for(let k=-2;k<=2;k++)box('#be9347',lx+k*.021,2.41,.46,.011,.21,.021);
 }
 const curtainW=entrance-.12;
 for(let i=0;i<3;i++){
  const u=(i-1)*curtainW/3;
  tex('metal','#45464a',u,1.48,-1.255,curtainW/3-.012,2.72,.03);
  box('#97978e',u-curtainW/6,1.48,-1.224,.023,2.72,.018);
 }
 tex('paving','#aaa499',0,.047,-.03,w,.094,2.58);
 box('#aea89a',0,.093,.09,entrance+.08,.05,.29);
 // Movable objects visible at the outer columns in the public street image.
 round('#837f70',-w*.421,.55,.69,.56,.88,.56);round('#b7af99',-w*.421,1.005,.69,.59,.052,.59);
 tex('metal','#828780',w*.411,.49,.68,.76,.79,.42);
 for(const u of [-.35,.35])box('#745c4a',w*.411+u,.51,.907,.046,.84,.035);
 box('#8e7662',w*.411,.93,.68,.80,.06,.47);
 box('#4974a7',w*.277,.16,.86,.33,.31,.30);
 return {front:'two-storey-red-noodle-shop',signStyle:'two-ribbed-red-boards',doorWidth:entrance-.14,doorCenter:at(0,0,0),apron:p.apron,goods:0,outdoorAC:3,lanterns:2};
}

export function addChunleiFlank(p,box,tex){
 const w=p.w,right=p.id===chunleiRight;
 box('#cebea4',0,3.60,.15,w,.99,.29);
 box(right?'#557868':'#c3b9a5',0,3.61,.321,w-.17,.74,.04);
 if(right){
  tex('metal','#9faaa8',0,1.51,.17,w-.30,2.96,.11);
  for(let j=0;j<23;j++)box('#798783',0,.13+.126*j,.239,w-.32,.024,.024);
 }else{
  tex('glass','#555a56',0,1.51,.17,w-.30,2.96,.11);
  for(let i=-2;i<=2;i++)box('#afa998',i*w*.193,1.51,.25,.049,2.99,.07);
 }
 for(const side of [-1,1])box('#c1b8a3',side*(w/2-.065),1.52,.16,.13,3.04,.22);
 tex('paving','#aca69a',0,.035,.65,w,.07,1.3);
}
