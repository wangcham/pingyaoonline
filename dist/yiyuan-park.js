// The block at (-564,2556) and two trees already belong to open-land.
// Keep their original positions. Everything past the last shop is an
// estimated public space, not a surveyed park or a new business.
import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';

export const yiyuanTables=[[112.434,8.889],[118.229,8.889]];

// An original paper-cut style skyline on the otherwise blank gable.
// No text or business name is assigned to this inferred building.
function addGableArt(root){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=512;
 const g=canvas.getContext('2d'),ink='#933b2b',paper='#ead6ae';
 const rect=(x,y,w,h,col=ink)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
 const polygon=(points,col=ink)=>{
  g.fillStyle=col;g.beginPath();
  for(const [i,[x,y]] of points.entries())if(i)g.lineTo(x,y);else g.moveTo(x,y);
  g.closePath();g.fill();
 };
 const disc=(x,y,r,col=ink)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
 rect(0,0,768,512,paper);
 for(const [d,w] of [[9,6],[22,2],[33,4]]){
  rect(d,d,768-2*d,w);rect(d,512-d-w,768-2*d,w);
  rect(d,d,w,512-2*d);rect(768-d-w,d,w,512-2*d);
 }
 disc(547,146,72,'#d5934a');
 for(const x of [67,197,531,660]){
  const y=x%3?233:169;
  for(let j=0;j<4;j++)rect(x+j*7,y+7*j,87-j*15,4,'#c18a50');
 }
 // Three-tier tiled pavilion over an arched gate.
 for(let i=0;i<3;i++){
  const y=154+71*i,w=93+29*i;
  rect(384-w+27,y,w*2-54,84);
  for(let j=0;j<7;j++)rect(384+(j-3)*(w-28)/3.56-4,y+27,8,37,paper);
  polygon([[384-w-39,y-23],[384-w,y-12],[384-w*.52,y-33],[384-w*.46,y-45],
   [384+w*.46,y-45],[384+w*.52,y-33],[384+w,y-12],[384+w+39,y-23],[384+w+6,y+11],
   [384+w-5,y+18],[384-w+5,y+18],[384-w-6,y+11]]);
  rect(384-w,y+4,w*2,4,paper);
  if(!i)for(const k of [-1,1])polygon([[384+k*45,y-43],[384+k*70,y-64],[384+k*58,y-33]]);
 }
 rect(53,362,662,85);
 for(let j=0;j<23;j++)rect(53+j*29,349,18,18);
 for(const k of [-1,1]){
  const x=384+k*233;
  rect(x-46,306,92,58);polygon([[x-69,313],[x,266],[x+69,313]]);
  rect(x-27,324,16,24,paper);rect(x+11,324,16,24,paper);
  rect(384+k*164-2,249,4,45);disc(384+k*164,279,10);
  rect(384+k*164-1,293,3,21);
 }
 disc(384,413,49,paper);rect(335,412,98,37,paper);
 for(let j=0;j<8;j++)rect(65+j*85,458,49,5);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const panel=new T.Mesh(new T.PlaneGeometry(6.911,4.607),new T.MeshStandardMaterial({map:tex,roughness:.94}));
 panel.name='艺苑街 · 剪纸城楼墙绘';panel.position.set(88.479,4.321,4.102);panel.rotation.y=Math.PI/2-.18;
 panel.receiveShadow=true;root.add(panel);
}

export function addYiyuanPark({root,shell,pad,band,mark,bed,lamp,bins,grate,bench,brick}){
 addGableArt(root);
 const {box,part}=shell;
 // The street bends slightly relative to the housing. Match the diagonal
 // line of the existing sidewalk, leaving the tree pits and bike bays.
 const pavement='#a59f94',rim='#c2b6a0',wood='#845034',rail='#4c5e5c';
 pad(pavement,102.717,20.697,79.966,12.886,.132,.0145);
 brick(102.715,20.119,79.957,6.324,.167,.0145);
 pad('#8d9089',66.443,14.917,4.247,24.104,.176);
 pad('#afafa4',91.72,5.371,4.664,25.223,.159);
 pad('#a8a498',139.742,5.041,5.976,26.194,.153);
 for(const x of [69.823,83.117,97.784,111.389,125.677,138.641]){
  const z=26.368-(x-70)*.0145;
  grate(x,z,.0145);
 }
 for(const [u,w] of [[72.169,5.176],[85.448,5.772],[96.786,6.821],[113.464,6.152],[125.81,6.119],[136.077,4.63]]){
  const v=25.132-(u-72)*.0145;
  bed(u,v,w,1.796,1);
  bench(u,v-1.573,-1);
  if(u===85.448)bins(81.683,23.204);
  if(u===113.464||u===136.077)bins(u-w*.5-1.21,v);
  if(u===72.169||u===96.786||u===125.81)lamp(u+w*.5+.617,v);
 }
 // Shelter over the existing cycle bay. Its uprights stand beyond
 // the painted parking box. Keep the aisle between the bays unobstructed.
 const bayX=104.911,bayZ=22.184;
 for(const k of [-1,1]){
  for(const j of [-1,1]){
   const x=bayX+k*2.779,z=bayZ+j*1.102;
   mark('rack-post',x,z,.144,.151);
   box(rail,x,1.435,z,.113,2.593,.117);
   box('#9c9889',x,.271,z,.192,.269,.192);
  }
  box(rail,bayX,2.683,bayZ+k*1.097,5.831,.119,.112);
 }
 for(let j=-12;j<=12;j++){
  const x=bayX+j*.239;
  box(j%2?'#477d86':'#63929a',x,2.824,bayZ,.247,.084,2.809,0,.038);
 }
 box('#394949',bayX,2.756,bayZ+1.361,6.007,.123,.102);
 for(let j=-2;j<=2;j++)box('#b7b4a5',bayX+j*1.03,2.693,bayZ,.088,.079,2.629);
 // Frame the two existing garden beds without changing their footprints.
 pad('#a6a59a',79.219,11.956,21.223,10.193,.145,-.18);
 const C=Math.cos(.18),S=Math.sin(.18);
 function front(u,v){return [79.551+C*u-S*v,5.529+S*u+C*v];}
 function detail(color,u,y,v,w,h,d){
  const [x,z]=front(u,v);box(color,x,y,z,w,h,d,-.18);
 }
 for(const side of [-1,1]){
  const m=6.3*side;
  for(const k of [-1,1]){
   detail(rim,m,.316,6+k*1.541,4.756,.328,.131);
   detail(rim,m+k*2.307,.316,6,.132,.328,3.011);
   for(let i=-3;i<=3;i++){
    const [x,z]=front(m+i*.56,6+k*1.034);
    part('foliage',i%2?'#597940':'#6d824b',x,.609,z,.753,.693,.761);
   }
  }
  detail('#b0a998',side*.932,1.338,1.717,.128,2.536,.245);
  detail('#6b8287',side*.443,1.739,1.711,.733,1.122,.056);
  detail('#c9cbbb',side*.093,1.162,1.804,.044,.476,.072);
  detail('#716b61',side*8.332,6.192,1.801,.089,12.248,.11);
  for(let j=0;j<4;j++)detail('#564a40',side*8.332,.451+j*3.095,1.72,.166,.049,.331);
  for(const offset of [1.7,4.2,6.7]){
   const u=offset*side;
   for(const k of [-1,1]){
    detail('#c3c1b3',u,.988+.789*(k+1),1.907,1.706,.084,.427);
    detail('#bebeb4',u+k*.814,1.782,1.902,.049,1.616,.428);
   }
   for(let j=-4;j<=4;j++)detail('#cdcbc0',u+j*.179,1.778,2.103,.024,1.584,.021);
   detail('#b7b5a9',u,1.449,2.121,1.679,.046,.027);
   if(offset!==1.7)for(let floor=1;floor<4;floor++){
    if((floor+(side>0?1:0)+(offset>6?1:0))%3===0)continue;
    const y=.623+floor*3.1;
    detail('#cdcbbd',u,y,1.853,1.067,.626,.453);
    detail('#555e5c',u-.158,y,2.091,.486,.489,.032);
    for(let i=-3;i<=3;i++)detail('#b1b0a5',u-.158,y+i*.066,2.112,.493,.021,.014);
    for(const k of [-1,1])detail(rail,u+k*.376,y-.351,1.806,.065,.077,.542);
   }
  }
 }
 detail('#88755c',0,2.578,3.071,3.653,.119,.116);
 detail('#daceb7',0,.206,2.026,2.167,.126,1.041);
 detail('#8b8577',0,.162,2.735,2.679,.08,.454);
 detail('#5a6261',-2.947,1.152,1.795,.832,.912,.402);
 for(let i=-1;i<=1;i++)for(let j=0;j<4;j++){
  detail('#95a097',-2.946+i*.257,.833+j*.21,2.011,.243,.195,.042);
  detail('#454b49',-2.946+i*.257,.896+j*.21,2.039,.17,.018,.015);
 }
 // North-to-south footpath and a shaded pergola of dark posts and
 // exposed rafter ends. A diffuse understory around the older tree.
 pad('#72865c',114.918,6.156,45.54,20.681,.118);
 pad('#b4ab9b',114.747,-1.587,47.065,3.22,.174);
 pad('#a8a295',115.247,16.029,46.768,2.947,.162);
 pad('#ac9e83',101.472,3.091,11.916,5.13,.158);
 for(let i=-11;i<=11;i++)band('#97896e',101.449+i*.481,3.102,.018,5.057,.169);
 for(let j=0;j<4;j++){
  const x=96.518+j*3.283;
  for(const k of [-1,1]){
   const z=3.064+k*1.864;
   mark('vine-post',x,z,.495,.494);
   box('#9d9686',x,.366,z,.49,.424,.49);
   box(wood,x,1.801,z,.24,2.614,.233);
   box('#674231',x,2.923,z,.432,.147,.414);
   box('#764531',x,3.149,z,.926,.227,.303);
  }
  if(j!==3)bench(x+1.645,1.526);
 }
 for(const k of [-1,1])box(wood,101.449,3.255,3.064+k*1.864,11.479,.236,.194);
 for(let i=0;i<21;i++){
  const x=95.858+i*.56;
  box('#926345',x,3.455,3.06,.138,.166,4.886);
  for(let j=0;j<3;j++){
   const v=1.226+((i*7+j*5)%13)*.288;
   part('foliage',j%2?'#66793a':'#475e32',x,3.529,v,1.116,.604,1.184);
   if((i+j)%5===0)for(let a=0;a<4;a++)
    part('globe','#67536a',x+.121*Math.sin(a*3),3.223-a*.071,v+.094*Math.cos(a),.198-a*.02,.174,.151);
  }
 }
 for(const [u,v] of [[103.161,9.831],[126.771,14.119]]){
  mark('raised-bed',u,v,4.313,2.878);
  box('#736549',u,.229,v,4.123,.251,2.652);
  for(const k of [-1,1]){
   box('#8c6f5c',u,.401,v+k*1.31,4.241,.509,.157);
   box(rim,u,.676,v+k*1.31,4.26,.085,.276);
   box('#8c6f5c',u+k*2.032,.401,v,.184,.509,2.603);
   box(rim,u+k*2.032,.676,v,.232,.085,2.42);
   for(let i=-3;i<=3;i++)part('foliage',i%2?'#849549':'#577542',u+i*.515,.612,v+k*.767,.788,.655,.821);
  }
 }
 bed(96.521,10.063,4.546,5.529,2);
 bench(96.511,13.629,-1);
 lamp(99.359,10.281);
 bins(106.673,11.751);
 // Twin outdoor tables, with a clear service position on each side.
 pad('#975e4c',115.331,7.678,15.145,14.491,.176);
 pad('#49887c',115.331,8.183,12.247,11.92,.187);
 for(const k of [-1,1]){
  band('#e2dcb0',115.331,8.183+k*5.741,11.901,.061,.198);
  band('#e2dcb0',115.331+k*5.92,8.183,.061,11.503,.198);
 }
 band('#d4d5ae',115.331,8.183,.063,11.495,.198);
 const resting=createUrbanBatch(root);
 for(const [u,v] of yiyuanTables){
  mark('ping-pong',u,v,1.923,2.779);
  for(const k of [-1,1]){
   for(const j of [-1,1]){
    box('#46545b',u+k*.566,.544,v+j*1.032,.104,.717,.107);
    box('#374045',u+k*.566,.231,v+j*1.032,.172,.091,.171);
   }
   box('#386687',u+k*.566,.492,v,.077,.116,2.044);
   box('#325979',u,.762,v+k*1.033,1.217,.13,.102);
  }
  box('#27577b',u,.901,v,1.525,.094,2.74);
  box('#2d709a',u,.947,v,1.522,.006,2.737);
  for(const k of [-1,1]){
   box('#eff0d5',u+k*.747,.952,v,.02,.006,2.737);
   box('#eff0d5',u,.952,v+k*1.354,1.506,.005,.02);
   box('#383f4b',u+k*.886,.996,v,.043,.229,.059);
   box('#303e47',u+k*.817,.882,v,.203,.052,.057);
  }
  box('#d6e6de',u,.952,v,.006,.005,2.693);
  for(let i=-25;i<=25;i++)box('#2a3f50',u+i*.034,1.027,v,.006,.154,.006);
  for(let j=0;j<6;j++)box('#314353',u,.963+j*.025,v,1.756,.005,.005);
  box('#fcf5da',u,1.101,v,1.787,.013,.015);
  const gear=u===yiyuanTables[0][0]?resting:shell;
  for(const k of [-1,1]){
   const x=u+k*.389,z=v+k*1.027;
   gear.part('globe',k<0?'#ab3125':'#2f2e32',x,.966,z,.162,.021,.18);
   gear.box('#b08256',x,.966,z+k*.117,.032,.027,.122);
  }
  gear.part('globe','#f5e6b5',u+.362,.971,v-.482,.041,.041,.041);
 }
 resting.finish().name='艺苑东街 · 西台球拍';
 for(const x of [110.469,120.172])lamp(x,1.369);
 // The planted eastern edge catches roof runoff. Cobble bed crossed on
 // spaced stone slabs, with a second route on either side.
 pad('#75835c',130.237,7.511,14.286,14.496,.14);
 bed(126.562,3.916,5.126,3.512,2);
 bed(134.266,3.608,4.387,3.68,1);
 bed(134.03,12.854,4.719,2.19,2);
 bench(134.029,10.911,-1);
 lamp(131.93,14.292);
 pad('#857966',130.139,8.253,13.817,3.647,.153);
 for(let i=0;i<16;i++){
  const x=123.839+i*.84;
  pad(i%3?'#b6b0a0':'#aca598',x,8.224+Math.sin(i*.473)*.357,.77,1.43,.207);
  for(const k of [-1,1])for(let j=0;j<4;j++){
   const z=8.224+Math.sin(i*.473)*.357+k*(1.007+.279*(j%2));
   part('globe',['#918a77','#aea68f','#797b6e'][(i+j)%3],x-.302+j*.197,.171,z,.266,.153,.289);
  }
 }
}
