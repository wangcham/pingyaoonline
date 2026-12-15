// Liu Xi shop 205. Both elevations, the drawer pulls and the weighing pan come
// from the three archived photos. Depth, drawer count and sightline are inferred.
function facade(site,host,x){
 const y=host.base,v=host.v+host.d/2;
 const part=(shape,col,u,h,d,...args)=>site.part(shape,col,x+u,y+h,v+d,...args);
 const box=(...args)=>part('box',...args);
 const sign=(text,u,h,d,w,height,bg='#221f22',fg='#efc775')=>site.sign(text,x+u,y+h,v+d,w,height,0,bg,fg);
 const steps=w=>{
  for(let i=0;i<3;i++){
   const depth=1.85-i*.34;
   box('#787973',0,.096+i*.086,depth/2,w,.117,depth);
   box('#b6b2a5',0,.15+i*.086,depth,w,.022,.05);
  }
 };
 return {x,y,v,part,box,sign,steps};
}

// A painted beam sits behind the individual brackets. Paint the ornament
// once per beam so hundreds of small motifs do not require separate meshes.
function paintedBeam(face,h){
 const panel=face.sign('',0,h,.876,6.59,.58,'#253e6d');
 const ctx=panel.material.map.image.getContext('2d');
 for(let i=0;i<6;i++){
  const x=i*170+2;
  for(const [inset,color] of [[0,'#7e2c24'],[5,'#dda44b'],[9,'#205952'],[16,'#164888'],[22,'#47856b']]){
   ctx.fillStyle=color;ctx.fillRect(x+inset,inset,170-2*inset,192-2*inset);
  }
  ctx.strokeStyle='#f3c05e';ctx.lineWidth=5;
  for(let k=0;k<2;k++){
   const y=55+k*80;
   ctx.beginPath();
   for(let n=0;n<=96;n++){
    const t=Math.PI*n/48;
    const a=x+85+39*Math.cos(t)+15*Math.cos(5*t);
    const b=y+20*Math.sin(t)+9*Math.sin(5*t);
    if(n)ctx.lineTo(a,b);else ctx.moveTo(a,b);
   }
   ctx.closePath();ctx.stroke();
   ctx.fillStyle='#eecc72';ctx.fillRect(x+79,y-7,12,14);
  }
  ctx.fillStyle='#e7b45b';ctx.fillRect(x+8,92,154,6);
 }
}

function eaves(face,h){
 const {part,box}=face;
 box('#23324d',0,h,.55,6.59,.6,.63);
 paintedBeam(face,h);
 // Lacquered brackets and stepped blue, red and gilded blocks.
 for(let k=-3;k<=3;k++){
  const u=k*1.067;
  box('#a63021',u,h,.912,.143,.66,.122);
  box('#f1b658',u,h,.98,.033,.52,.025);
  for(let j=0;j<3;j++){
   box(['#22567e','#277268','#b64c2e'][j],u,h+.17+j*.069,.92,.18+.13*j,.064,.23+.087*j);
   box('#dda84c',u,h+.19+j*.069,1.034+.044*j,.159+.122*j,.016,.012);
  }
  part('globe','#b3452d',u,h-.335,.924,.17,.19,.15);
  part('stem','#daa444',u,h-.43,.924,.085,.062,.085);
 }
 // Downward slope along the projection, raised tips across the street front.
 box('#622e28',0,h+.364,.89,6.64,.095,1.14,0,.193);
 for(let k=-20;k<=20;k++){
  const u=.164*k,lift=.24*Math.pow(Math.abs(k)/20,13),z=1.424;
  box('#71504b',u,h+.36+lift,.91,.167,.092,1.15,0,.2-lift*.36);
  box('#8c8780',u,h+.43+lift,.91,.167,.069,1.17,0,.2-lift*.36);
  part('stem',k%3?'#6d6c6a':'#797670',u,h+.485+lift,.91,.093,1.17,.108,0,Math.PI/2+.2-lift*.36);
  part('globe','#585757',u,h+.377+lift*1.19,z+.069,.11,.108,.062);
  box('#d4ac66',u,h+.257+lift*1.19,z+.02,.065,.055,.044);
 }
 for(const side of [-1,1]){
  const u=side*1.57;
  part('stem','#522c21',u,h-.323,1.19,.021,.205,.021);
  part('lantern','#c02b23',u,h-.561,1.19,.342,.428,.342);
  for(const off of [-.192,.192])part('stem','#c28b45',u,h-.561+off,1.19,.184,.056,.184);
  part('stem','#a32e20',u,h-.86,1.19,.029,.214,.029);
  for(let j=0;j<3;j++)box('#686566',side*(3.2+j*.07),h+.762+j*.066,.92,.089,.115,.66,0,.06);
 }
}

function medicineCounter(face){
 const {part,box}=face;
 const brass='#cc994c';
 box('#553220',0,1.48,-4.06,5.72,2.36,.65);
 for(let row=0;row<9;row++)for(let col=0;col<18;col++){
  const u=(col-8.5)*.307,h=.476+row*.252;
  box(['#a55d35','#94522e','#a45b30','#9d552e'][(col+3*row)%4],u,h,-3.71,.298,.24,.062);
  part('globe',brass,u,h+.015,-3.659,.07,.065,.028);
  box(brass,u,h-.021,-3.64,.019,.063,.018);
  box('#efd6a6',u+.1,h+.078,-3.676,.052,.026,.012);
 }
 box('#88522f',0,2.69,-4,5.86,.124,.79);
 box('#7e492c',.29,.73,-2.78,4.49,.85,.704);
 box('#c98c57',.29,1.18,-2.78,4.58,.09,.79);
 box('#a2a49f',1.24,1.231,-2.75,1.59,.012,.64);
 for(let i=0;i<6;i++)box('#a46540',-1.55+.702*i,.745,-2.419,.644,.647,.023);
 // Beam scale at rest with its brass pan, three suspension wires and weight.
 part('stem','#433630',.91,1.462,-2.675,.035,.47,.035);
 box('#be904c',.91,1.26,-2.675,.27,.043,.22);
 box(brass,1.18,1.663,-2.675,1.156,.027,.029,0,0,-.03,.014);
 part('stem',brass,.674,1.344,-2.675,.324,.052,.324);
 part('globe','#956039',.674,1.373,-2.675,.265,.073,.265);
 for(let j=0;j<3;j++)part('box','#a98347',.674+.071*Math.sin(j*2.094),1.506,-2.675+.071*Math.cos(j*2.094),.009,.337,.009,j*2.094,-.438);
 part('stem','#a4834a',1.573,1.554,-2.675,.008,.19,.008);
 part('stem','#57483c',1.573,1.412,-2.675,.095,.137,.095);
 part('stem','#379496',1.98,1.297,-2.721,.331,.117,.323);
 for(let j=0;j<7;j++)part('globe',j%2?'#b09066':'#e0be85',1.98+.09*Math.sin(j),1.377,-2.721+.08*Math.cos(j),.08,.06,.105);
 for(let j=0;j<3;j++)box('#f0e8d3',-.59,1.24+.027*j,-2.69,.544,.025,.421,j*.13);
}

export function addClinicBay(site,host,q,report){
 const face=facade(site,host,q.u),{box,part,sign,steps}=face;
 const doors=[q.u-1.78,q.u+1.78];
 report.named.push({...q,door:doors[1],doors,building:'gutao-retail-east',front:face.v,signHeight:6.27,
  recess:4.6,photoChecked:'2026-12-14',eaveCount:3});
 steps(q.w);
 box('#d2c7b6',0,1.6,-4.51,6.04,2.88,.13);
 box('#a39b8a',0,.274,-1.91,6.05,.09,5);
 box('#dbcdbc',0,2.963,-2.05,6.05,.065,5.03);
 for(const side of [-1,1]){
  box('#cfb999',side*2.96,1.6,-2.2,.1,2.8,4.48);
  box('#59291e',side*2.94,1.68,.23,.25,2.85,.52);
  box('#343735',side*1.78,2.69,.29,2.28,.119,.13);
  for(const k of [-1,1]){
   box('#262729',side*1.78+k*.72,1.49,.299,.051,2.36,.09);
   box('#ada598',side*1.78+k*.148,1.45,.391,.027,1.26,.053);
  }
  for(const k of [-1,1])for(const h of [.884,2.021])box('#aaa396',side*1.78+k*.148,h,.339,.055,.05,.143);
  box('#953320',side*2.61,1.66,.328,.158,1.37,.033);
  for(let k=0;k<8;k++)box('#e2ae52',side*2.61,1.071+.164*k,.35,.075,.071,.018,.43*k);
  part('stem','#b32220',side*3.052,4.88,.584,.279,9.267,.267);
  part('stem','#837e76',side*3.052,.449,.584,.36,.33,.355);
 }
 // Staggered grey brick courses on the centre pier and the two outer jambs.
 for(const u of [-3.174,0,3.174]){
  box('#545353',u,4.84,.292,.413,9.29,.29);
  for(let i=0;i<71;i++){
   const h=.36+i*.128;
   box('#a8a49d',u,h,.443,.412,.011,.014);
   box('#a8a49d',u+(i%2?.093:-.093),h+.062,.443,.009,.128,.014);
  }
 }
 medicineCounter(face);
 for(const h of [5.018,8.068]){
  box('#444341',0,h,.243,6.596,2.98,.346);
  for(const s of [-1,1]){
   const u=s*1.383;
   site.glass('#64737b',q.u+u,face.y+h,face.v+.453,2.444,1.56,.058);
   box('#282d2a',u,h+.488,.493,2.444,.047,.045);
   for(const k of [-1,0,1])box('#333734',u+k*.609,h,.49,.046,1.55,.053);
   for(let i=0;i<11;i++)box('#888581',s*2.81,h-.713+i*.144,.451,.393,.015,.011);
  }
 }
 for(const h of [3.22,6.27,9.32])eaves(face,h);
 for(const s of [-1,1])sign(s>0?'王 氏 妇 科':'妇 科 神 手',s*1.577,3.271,1.21,1.88,.373);
 const label=sign('道 虎 壁 王 氏 妇 科',0,6.27,1.27,2.929,.643);
 label.name='古陶商铺门头-'+q.id;label.userData.poi=q.id;
 return true;
}

// The tax-office side view shows the drying rail and the right half of the
// fascia. The neighbouring business is not a separately verified map record.
export function addDryingRackBay(site,host,west,east,report){
 const x=(west+east)/2,w=east-west-.08;
 const {box,part,sign,steps,v}=facade(site,host,x);
 const door=x-.66;
 report.anonymous.push({u:x,w,building:'gutao-retail-east',door,front:v,photoFrom:'B0K3MZSSAW',rack:x+1.175});
 steps(w);
 box('#a59889',0,1.688,.24,w,3.27,.39);
 box('#2c3435',0,1.48,.479,w-.36,2.37,.14);
 for(const u of [-1.44,-.66,.12,1.21])box('#8b8880',u,1.48,.578,.038,2.31,.047);
 for(const s of [-1,1])box('#c2bfb5',-.66+s*.132,1.41,.62,.042,1.07,.052);
 box('#78332b',-.66,2.754,.46,.655,.142,.08);
 for(const h of [5.31,8.34]){
  box('#846753',0,h,.27,w,3.01,.21);
  for(const s of [-1,1]){
   site.glass('#617273',x+s*1.136,host.base+h,v+.411,2.109,1.83,.06);
   box('#b4b3ad',s*1.136,h,.467,.042,1.83,.05);
   box('#b4b3ad',s*1.136,h+.604,.467,2.112,.037,.05);
  }
 }
 box('#463e39',0,3.448,.719,w,1.078,.68);
 for(let i=0;i<26;i++)box('#968c7f',-2.548+.103*i,3.448,1.08,.034,1.03,.067);
 // White mountain silhouette in front of vertical slats.
 for(const [u,width,height] of [[-1.99,1.12,.44],[-1.44,.88,.41],[-.72,1.22,.52]]){
  part('roof','#d7d1cd',u,2.933,1.161,.075,height,width,Math.PI/2);
 }
 sign('沐 青 春',1.281,3.525,1.11,2.48,.78,'#463e39','#ecd699');
 // Two folding X-frames, a lower rail, and draped cotton towels.
 for(const s of [-1,1]){
  for(const k of [-1,1])part('box','#9c9c99',1.175+s*.78,.93,1.397,.035,1.445,.034,0,k*.482);
  box('#a4a6a4',1.175,1.559,1.397+s*.324,1.766,.039,.043);
 }
 box('#777873',1.175,.926,1.397,1.67,.03,.032);
 for(let i=0;i<3;i++){
  const u=.643+i*.523,h=[.636,.537,.794][i],color=['#dbdad5','#adbfca','#ded8c9'][i];
  box(color,u,1.568-h/2,1.764,.494,h,.065);
  for(const k of [-1,1])box('#a0aaa8',u,1.568-h+.072+k*.017,1.803,.483,.012,.017);
  for(const k of [-1,0,1])box(color,u+k*.171,1.571-h/2,1.81,.042,h,.031);
 }
 return true;
}
