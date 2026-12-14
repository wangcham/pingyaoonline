import {clearanceRect} from './road-clearance.js';
import {schoolClearance,schoolWorld} from './school-sites-data.js';

// A photographed side wall and entrance face the alley between these blocks.
// The pavement widths, tree spacing and drain locations are estimates.
export function addLiuxiLane(site,survey,surfaces,report){
 const west=survey.buildings.find(p=>p.id==='gutao-retail-111');
 const east=survey.buildings.find(p=>p.id==='gutao-retail-east');
 if(!west||!east)return;
 const l=west.u+west.w/2,r=east.u-east.w/2,m=(l+r)/2,w=r-l,trees=[];
 const box=(color,u,y,v,a,b,c)=>site.box(color,u,site.ground(u,v)+y,v,a,b,c);
 const clear=ring=>schoolClearance.clear(ring.map(p=>schoolWorld(survey,...p)));
 for(let v=54;v<=84;v+=2){
  if(!clear(clearanceRect(m,v,w,2)))continue;
  surfaces.polygon(clearanceRect(m,v,w-3.2,2),'#646869',.277,'asphalt');
  for(const side of [-1,1]){
   surfaces.polygon(clearanceRect(m+side*(w/2-.8),v,1.6,2),'#9e9588',.292,'paving');
   box('#95928c',m+side*(w/2-1.58),.29,v,.122,.121,1.977);
  }
 }
 // The lane opens onto a turning apron rather than stopping at a grass edge.
 for(let u=m-10;u<=m+10;u+=2)for(let v=46;v<54;v+=2){
  const cell=clearanceRect(u,v,2,2);
  if(clear(cell))surfaces.polygon(cell,v===46?'#989688':'#747a78',.272,v===46?'paving':'asphalt');
 }
 for(const side of [-1,1]){
  const u=m+side*6.77;
  if(!clear(clearanceRect(u,46.03,6.42,1.8)))continue;
  box('#777772',u,.48,46.03,6.31,.42,1.56);
  box('#b5b5a3',u,.727,46.03,6.396,.084,1.599);
  box('#5d4b33',u,.79,46.03,6.08,.056,1.26);
  for(let j=-2;j<=2;j++)site.trees.shrub(u+1.206*j,46.03,1.271,.856,.81);
  site.trees.tree({x:u,z:46.03,base:.814,height:5.2,crown:3.87});
  const light=m+side*3.668;
  box('#515954',light,2.49,53,.102,4.58,.099);
  box('#888776',light,.54,53,.24,.59,.255);
  box('#4b4f4d',light-side*.349,4.718,53,.797,.085,.27);
  box('#f5ebd1',light-side*.589,4.633,53,.525,.091,.258);
 }
 for(const v of [58.8,65.9,71.8]){
  const u=r-1.06;
  if(!clear(clearanceRect(u,v,1.15,1.2)))continue;
  box('#69594a',u,.306,v,.94,.05,1.09);
  for(const s of [-1,1]){
   box('#8a8981',u+.506*s,.337,v,.087,.12,1.23);
   box('#85877f',u,.337,v+.58*s,1,.12,.083);
  }
  site.trees.tree({x:u,z:v,base:.34,height:5.72+Math.sin(v),crown:3.64});
  trees.push([u,v]);
 }
 for(const v of [55,64,73,80]){
  box('#434a49',m-2.11,.286,v,.393,.017,.82);
  for(let i=-4;i<=4;i++)box('#838680',m-2.11,.298,v+.081*i,.38,.013,.033);
 }
 report.alley={left:l,right:r,center:m,trees,estimated:true};
}

function cornerParts(site,host,q){
 const x=q.u,y=host.base,v=host.v+host.d/2;
 const part=(kind,col,u,h,d,...args)=>site.part(kind,col,x+u,y+h,v+d,...args);
 const box=(...args)=>part('box',...args);
 const globe=(...args)=>part('globe',...args);
 const sign=(txt,u,h,d,w,b,col,ink,angle=0)=>site.sign(txt,x+u,y+h,v+d,w,b,angle,col,ink);
 const step=()=>{
  box('#797974',0,.115,.641,q.w-.08,.169,1.27);
  box('#989991',0,.213,.471,q.w-.08,.134,.932);
  box('#bab7a9',0,.272,.93,q.w-.08,.032,.048);
 };
 return {box,part,globe,sign,step,v};
}

function boardHall(parts,q){
 const {box,sign}=parts;
 function board(u,d,a){
  const label=sign(q.name,u,6.73,d,1.218,4.58,q.tone,'#fff2e2',a);
  const canvas=label.material.map.image;
  canvas.width=320;canvas.height=1200;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=q.tone;ctx.fillRect(0,0,320,1200);
  ctx.fillStyle='#418753';ctx.fillRect(21,662,172,518);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff6e4';
  const vertical=(text,x,top,size)=>{
   ctx.font='bold '+size+'px "Microsoft YaHei",sans-serif';
   [...text].forEach((c,i)=>ctx.fillText(c,x,top+i*(size+8)));
  };
  vertical('爱麻仕',110,146,182);
  vertical('请上三楼',110,738,115);
  vertical('小时智能自助棋牌',258,483,73);
  ctx.fillText('24',258,403);
  label.material.map.needsUpdate=true;return label;
 }
 // Pairs of the same red signs face the main street and side street.
 box('#977363',-5.41,4.621,-8.983,.267,9.226,18.13);
 for(let i=0;i<12;i++){
  for(let j=0;j<7;j++){
   box(i%5===0||j===3?'#846658':'#976e55',-5.564,.817+1.294*j,-.739-i*1.49,.074,1.268,1.473);
  }
 }
 box('#504a46',-5.51,.503,-8.91,.664,.572,17.823);
 box('#584537',-5.617,1.655,-9.56,.093,1.632,1.614);
 for(let i=0;i<2;i++)for(let j=0;j<2;j++)
  sign([['有','电'],['危','险']][i][j],-5.68,2.055-i*.718,-9.914+j*.696,.57,.462,'#584537','#e3ce9e',-Math.PI/2);
 box('#977664',0,6.213,.306,9.959,5.996,.345);
 for(const h of [5.12,7.996]){
  box('#262828',1,h,.554,7.118,1.925,.263);
  box('#3d4143',1,h+.987,.851,7.21,.086,.98);
  for(let n=-2;n<=2;n++){
   box('#61727a',1+n*1.408,h-.314,.733,1.368,1.08,.048);
   box('#9e9992',1+n*1.408-.69,h,.715,.041,1.904,.089);
  }
 }
 box('#323134',0,1.712,.318,9.972,3.313,.637);
 box('#ceb692',0,3.541,.603,9.966,1.022,.732);
 // Only the service wording in the window can be read reliably.
 for(const s of [-1,1]){
  box('#413838',0,3.541+s*.452,.985,9.968,.058,.062);
  for(let i=-3;i<=3;i++)box('#69543d',s*3.947+i*.166,3.541,1.02,.048,.611,.049,0,0,s*.284);
 }
 for(let j=0;j<8;j++)box('#5b4638',.306*Math.sin(j*Math.PI/4),3.541+.306*Math.cos(j*Math.PI/4),1.011,.252,.046,.051,0,0,-j*Math.PI/4);
 for(const s of [-1,1])box('#5b4638',0,3.541,1.065,.334,.048,.047,0,0,s*.785);
 for(let n=0;n<5;n++){
  const u=-3.68+n*1.823;
  box('#333c3b',u,1.673,.668,1.7,2.528,.068);
  box('#b39969',u-.87,1.615,.728,.074,2.691,.052);
  if(n===2)continue;
  for(let j=-2;j<=2;j++)for(const roll of [-.55,.55])
   box('#bba571',u+j*.236,1.781,.721,.022,1.271,.017,0,0,roll);
 }
 for(const s of [-1,1])box('#d2c4ac',s*.127,1.424,.754,.039,1.72,.058);
 sign('商务洽谈',-3.672,2.232,.786,1.338,.362,'#333b3b','#e9e6d9');
 sign('棋牌娱乐',-3.672,1.892,.786,1.338,.362,'#333b3b','#e9e6d9');
 box(q.tone,-4.857,6.735,.534,1.371,4.613,.289);
 box(q.tone,-5.59,6.735,-.017,.131,4.613,1.406);
 board(-5.665,.064,-Math.PI/2);
 return board(-4.949,.699,0);
}

function jiuFuTable(parts){
 const {box,part,globe}=parts;
 const bowl=(col,u,h,d,w,b)=>part('stem',col,u,h,d,w,b,w);
 // The two dishes are based on different public dining photos.
 box('#7a4e36',1.209,.695,-2.265,.613,.813,.548);
 box('#b69571',1.209,1.121,-2.265,1.734,.105,1.345);
 box('#d1b28c',1.209,1.18,-2.265,1.716,.02,1.32);
 for(const s of [-1,1]){
  box('#613f30',1.21,.722,-2.265+s*.904,.607,.078,.525);
  box('#733f31',1.21,1.042,-2.265+s*1.12,.615,.688,.062);
  for(const k of [-1,1])box('#553a2d',1.21+k*.238,.507,-2.265+s*.904,.047,.417,.398);
 }
 bowl('#623724',1.257,1.272,-2.034,.417,.151);
 bowl('#90502b',1.257,1.356,-2.034,.464,.04);
 bowl('#321e13',1.257,1.378,-2.034,.418,.009);
 for(const s of [-1,1])globe('#613423',1.257+s*.219,1.304,-2.034,.13,.055,.092);
 for(let n=0;n<38;n++){
  const a=n*2.395,r=.16*Math.sqrt(n/38);
  part('globe',['#478040','#665432','#7a993c','#3e2e24'][n%4],1.257+r*Math.sin(a),1.401+.023*Math.cos(a)+.068*(1-r/.16),-2.034+r*Math.cos(a),.057,.045,.094,a);
 }
 bowl('#486c73',1.349,1.216,-2.562,.535,.057);
 bowl('#79a7af',1.349,1.247,-2.562,.551,.016);
 bowl('#86451b',1.349,1.259,-2.562,.476,.014);
 for(let n=0;n<39;n++){
  const a=n*2.395,r=.193*Math.sqrt(n/39);
  part('globe',n%3?'#a36234':'#6e9a39',1.349+r*Math.sin(a),1.274,-2.562+r*Math.cos(a),.037,.027,.088,a);
 }
 box('#90433b',1.87,1.296,-2.258,.208,.215,.321);
 box('#d2ad82',1.87,1.404,-2.258,.22,.031,.333);
 box('#f8f5e3',1.87,1.452,-2.258,.023,.121,.172,0,.118,.071);
 for(const d of [-2.552,-1.988]){
  bowl('#e6dccc',.996,1.212,d,.262,.041);
  bowl('#b6ab93',.996,1.234,d,.225,.023);
  bowl('#f8eed7',.996,1.251,d,.204,.027);
  bowl('#ece5d6',1.858,1.258,d,.155,.131);
  bowl('#795031',1.858,1.328,d,.127,.009);
  for(const k of [-1,1])box('#673724',.717+.019*k,1.205,d,.013,.014,.348,.06);
 }
}

function restaurant(parts,q){
 const {box,part,globe,sign}=parts;
 box('#ded4bd',0,1.609,-4.504,9.728,2.923,.132);
 box('#c1ae94',0,.24,-1.92,9.71,.096,5.02);
 box('#ede2ce',0,2.965,-1.89,9.738,.07,5.144);
 for(const s of [-1,1]){
  box('#c0a88a',s*4.786,1.563,-2.247,.126,2.966,4.546);
  box('#343538',-1.791+s*1.443,1.534,.373,.116,2.529,.196);
  box('#c38037',-1.791+s*.168,1.496,.499,.069,1.335,.053);
  for(const h of [.88,2.102])box('#8b6339',-1.791+s*.168,h,.401,.072,.051,.212);
  box('#443736',s*4.841,1.649,.419,.492,2.84,.429);
 }
 box('#252528',-1.791,2.765,.406,3.192,.124,.171);
 for(const u of [-1.852,1.815])box('#b4aea5',u,1.553,.309,.027,2.373,.029);
 for(const u of [-.08,4.11])for(let i=0;i<7;i++)box('#ede7d6',u+i*.063,1.492,.291,.072,2.353,.109,i*.53);
 box('#c6ac92',.559,1.603,.437,.485,2.84,.429);
 box('#f1e7cb',.559,1.657,.676,.155,.631,.055);
 box('#a54543',3.555,1.568,.27,.838,2.599,.13);
 for(let n=0;n<3;n++)for(let j=0;j<4;j++)box('#d78172',3.315+.236*n,.633+.593*j,.341,.029,.409,.024);
 box('#562f29',0,2.878,.409,10.28,.39,.533);
 box('#bcb5a4',0,3.68,.646,10.44,1.564,.729);
 for(const u of [-3.964,-1.361,1.242,3.845]){
  part('stem','#71604c',u,2.869,1.031,.033,.284,.033);
  part('lantern','#c3342c',u,2.534,1.031,.676,.446,.667);
  for(const h of [2.332,2.732])part('stem','#ba8145',u,h,1.031,.257,.055,.257);
  part('stem','#ab3d26',u,2.138,1.031,.036,.394,.036);
 }
 for(const u of [-3.651,-.491]){
  part('stem','#814c31',u,.512,.982,.524,.507,.513);
  part('stem','#544334',u,.994,.982,.05,.681,.049);
  for(let k=0;k<8;k++)part('foliage',k%2?'#659042':'#538137',u+.226*Math.sin(k),1.345+.212*Math.cos(k*2),.982+.218*Math.cos(k),.49,.504,.42);
 }
 jiuFuTable(parts);
 box('#735340',3.552,.773,-2.102,1.589,.966,1.018);
 box('#a6815b',3.552,1.278,-2.102,1.667,.068,1.061);
 box('#2f3132',3.533,1.54,-2.089,.589,.398,.104);
 box('#303435',3.533,1.333,-2.089,.105,.127,.106);
 for(const d of [-1.047,-3.091]){
  box('#755039',-3.837,.716,d,.456,.834,.412);
  box('#b8966f',-3.837,1.118,d,1.447,.089,1.305);
 }
 for(const u of [-3.79,.95])box('#f7eddb',u,2.907,-2.315,.428,.036,2.344);
 box(q.tone,0,3.679,1.017,10.312,1.412,.021);
 sign('食尚九福   福泽万家',3.145,3.681,1.033,3.523,.574,q.tone,'#f7f2df');
 const seal=sign('福',-4.267,3.673,1.037,1.268,1.268,q.tone,'#fff6ed');
 const canvas=seal.material.map.image;canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');ctx.fillStyle=q.tone;ctx.fillRect(0,0,256,256);
 ctx.fillStyle='#fff6ed';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 151px "Microsoft YaHei"';ctx.fillText('福',128,137);
 ctx.strokeStyle='#fff6ed';ctx.lineWidth=9;ctx.beginPath();ctx.arc(128,128,109,0,Math.PI*2);ctx.stroke();
 return sign('九 福 饭 庄',-1.138,3.676,1.037,4.956,1.409,q.tone,'#fff6ed');
}

function studio(parts,q){
 const {box,sign}=parts;
 box('#c1a990',0,1.601,.247,7.122,3.152,.337);
 box('#373f41',-.421,1.501,.473,5.369,2.38,.078);
 for(const u of [-2.96,-1.316,.62,2.178])box('#212727',u,1.509,.551,.074,2.454,.093);
 for(const s of [-1,1])box('#d5d5cc',-.34+s*.104,1.524,.612,.032,1.886,.043);
 box('#dacfbc',0,3.564,.56,7.167,1.633,.809);
 box(q.tone,0,3.559,.972,6.98,1.542,.013);
 sign("David's Fine Arts Education",.689,3.994,.983,5.58,.581,q.tone,'#ffe3be');
 // Hand-drawn colour fan in place of a copied brand asset.
 for(let k=-3;k<=3;k++){
  const a=k*.344;
  box(['#ebc04b','#ed9654','#693c2c','#ebb461'][Math.abs(k)],-2.755+.303*Math.sin(a),3.348+.303*Math.cos(a),.993,.152,.604,.061,0,0,-a);
 }
 parts.globe('#643726',-2.755,3.316,1.047,.481,.487,.072);
 parts.globe('#edb569',-2.755,3.316,1.087,.241,.245,.034);
 box('#b73b2b',2.744,2.449,.436,1.086,.193,.057);
 sign('新 春 纳 福',2.744,2.449,.471,1.038,.189,'#b73b2b','#efc583');
 box('#a6372e',-3.181,1.589,.441,.168,2.088,.056);
 for(let k=0;k<9;k++)box('#d99754',-3.181,.689+k*.218,.475,.079,.086,.026,.36*k);
 box('#a78857',3.149,2.083,.489,.124,.789,.152);
 box('#e3d9bd',3.149,2.083,.58,.08,.624,.068);
 return sign('大 卫 美 术 教 育',.689,3.244,.983,5.58,.947,q.tone,'#ffe3be');
}

export function addLiuxiCorner(site,host,q,report){
 if(!['B0FFIZ8I8B','B0IGCS9ULP','B0MBKZPP9N'].includes(q.id))return false;
 const parts=cornerParts(site,host,q),{box,step,v}=parts;
 const food=q.id==='B0FFIZ8I8B',art=q.id==='B0IGCS9ULP';
 step();
 if(food||art){
  box('#b28369',0,6.678,.331,q.w-.041,5.746,.29);
  for(const h of [5.321,8.138]){
   for(const s of [-1,1]){
    const u=s*q.w*.201;
    site.glass('#61757b',q.u+u,host.base+h,v+.51,q.w*.38,1.879,.057);
    for(const k of [-1,0,1])box('#b3b1a8',u+q.w*.138*k,h,.551,.047,1.887,.049);
    box('#b3b1a8',u,h+.454,.551,q.w*.38,.037,.049);
   }
  }
  box('#ddd7c5',q.w*.363,7.061,.71,1.003,.689,.426);
  parts.globe('#5a5e5b',q.w*.355,7.061,.931,.553,.553,.052);
  for(let i=0;i<8;i++)box('#a29e91',q.w*.355,6.846+i*.062,.969,.46,.014,.023);
 }
 const label=food?restaurant(parts,q):art?studio(parts,q):boardHall(parts,q);
 label.name='古陶商铺门头-'+q.id;label.userData.poi=q.id;
 report.named.push({...q,building:food||art?'gutao-retail-111':'gutao-retail-east',front:v,door:q.u-(food?1.791:art?.34:0),
  signHeight:label.position.y-host.base,photoChecked:'2026-12-14',recess:food?4.6:0});
 return true;
}
