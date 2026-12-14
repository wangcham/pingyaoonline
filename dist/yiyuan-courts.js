// Service court behind the vocational school shops. Tie the walks to the
// existing east-side links and three rotated housing footprints. No new POIs.
import {clearanceRect} from './road-clearance.js';

import {addYiyuanBackyard} from './yiyuan-backyard.js';
import {addYiyuanPark} from './yiyuan-park.js';

export function addYiyuanCourts({shell,ground,trees,world,root,brick}){
 const {box,part}=shell,fixtures=[];
 const mark=(kind,u,v,w,d,a=0)=>fixtures.push({kind,u,v,ring:clearanceRect(...world(u,v),w,d,.18+a)});
 const pad=(col,u,v,w,d,h=.166,a=0)=>ground.box(col,u,(h+.032)/2,v,w,h-.032,d,a);
 const band=(col,u,v,w,d,h=.182,a=0)=>ground.box(col,u,h-.007,v,w,.014,d,a);
 const post=(col,x,y,z,d,h)=>part('stem',col,x,y,z,d,h,d);
 const green='#566f45',metal='#535c59',stone='#ada799',rust='#a27450';
 const bed=(x,z,w,d,n,small=false)=>{
  mark('bed',x,z,w,d);
  box(stone,x,.239,z,w,.189,d);
  box('#766448',x,.334,z,w-.22,.062,d-.22);
  const along=w>d,length=Math.max(w,d),across=Math.min(w,d);
  for(let i=0;i<n;i++){
   const off=length*((i+.5)/n-.5),u=along?x+off:x,v=along?z:z+off;
   const seed=fixtures.length*47+i;
   trees.tree({x:u,z:v,height:(small?3.21:5.67)+(seed%6)*.224,crown:(small?2.087:3.143)+(seed%4)*.159,base:.339},seed);
   post('#dad4bc',u,.896,v,small?.163:.249,1.103);
  }
  const count=Math.ceil(length/.76);
  for(let j=0;j<count;j++)for(const k of [-1,1]){
   const off=length*((j+.5)/count-.5),side=k*(across*.5-.458);
   const u=x+(along?off:side),v=z+(along?side:off);
   part('foliage',[green,'#678149','#728451','#486038'][(j+fixtures.length)%4],u,.637,v,.903,.621+.057*(j%4),.897);
   if((j+fixtures.length)%3===0)for(let i=-1;i<=1;i++)
    part('globe',k<0?'#cb7364':'#daba66',u+i*.153,1.002,v+.132*Math.cos(i*3),.124,.152,.127);
  }
 };
 const bench=(x,z,side=1)=>{
  mark('bench',x,z,2.024,.708);
  for(const k of [-1,1]){
   box(metal,x+k*.787,.407,z,.105,.506,.589);
   box(metal,x+k*.787,.909,z-side*.274,.078,.639,.061);
  }
  for(let j=-2;j<=2;j++)box(rust,x,.673,z+j*.115,2.009,.069,.102);
  for(let j=0;j<3;j++)box('#916248',x,.878+j*.136,z-side*.308,2.012,.121,.059);
 };
 const lamp=(x,z)=>{
  mark('light',x,z,.461,.455);
  post('#777b73',x,.414,z,.444,.485);post('#5a605d',x,2.284,z,.151,4.114);
  box(metal,x,4.423,z,.617,.135,.619);
  part('lantern','#f7e2ad',x,4.249,z,.441,.251,.453);
 };
 const bins=(x,z)=>{
  mark('bins',x,z,1.595,.784);
  for(const k of [-1,1]){
   const u=x+k*.389;
   box(k<0?'#336d54':'#506476',u,.708,z,.656,.967,.67);
   box('#334f4b',u,1.231,z,.706,.097,.742);
   box('#2f4643',u,1.299,z-.247,.379,.067,.091);
   for(const t of [-1,1]){
    part('stem','#363839',u+t*.287,.304,z-.228,.261,.091,.261,0,0,Math.PI/2);
    box('#ede3c4',u,.901,z+t*.338,.339,.128,.024);
    for(let i=-1;i<=1;i++)box('#a8beb0',u+i*.107,.589,z+t*.341,.035,.261,.02);
   }
  }
 };
 const grate=(x,z,a=0)=>{
  band('#686964',x,z,.936,.404,.193,a);
  for(let j=-5;j<=5;j++)band('#3c4341',x+j*.078*Math.cos(a),z-j*.078*Math.sin(a),.046,.302,.203,a);
 };
 // A walk behind Kaikai, a delivery area and a tiled service wall.
 pad('#aca9a0',54.019,-10.926,20.547,15.961,.158);
 pad('#948d84',54.736,-5.728,18.604,5.346,.165,-.0145);
 for(let j=0;j<16;j++)band('#777971',46.147+j*1.119,-6.174-j*.016,.026,3.912,.175);
 for(const x of [45.962,55.78,60.977])grate(x,-7.432);
 bins(46.523,-4.276);
 for(const x of [51.446,57.613,61.445]){
  mark('cabinet',x,-3.648,1.434,.733);
  box('#99988b',x,.964,-3.648,1.41,1.589,.607);
  for(const k of [-1,1]){
   box('#777e78',x+k*.341,.984,-3.972,.629,1.454,.063);
   box('#333f40',x+k*.09,1.019,-4.016,.044,.263,.036);
   for(let j=0;j<4;j++)box('#485451',x+k*.343,.493+j*.084,-4.013,.421,.03,.023);
  }
 }
 mark('canopy',60.147,-6.413,4.858,2.389);
 for(const k of [-1,1])for(const j of [-1,1])box(metal,60.147+k*2.264,1.353,-6.413+j*1.033,.076,2.381,.076);
 for(let j=0;j<23;j++)box(j%2?'#598488':'#698f90',57.842+j*.2096,2.566,-6.415,.219,.089,2.384);
 for(let i=0;i<3;i++)for(let j=0;j<2+i%2;j++){
  const x=58.771+i*.802,y=.378+j*.451;
  box(j%2?'#778f62':'#935447',x,y,-6.032,.749,.417,.637);
  for(const k of [-1,1])for(let t=0;t<3;t++)box('#604e39',x,y-.111+t*.104,-6.032+k*.323,.57,.062,.014);
 }
 // The two paths already run diagonally through this courtyard. All street
 // furniture stays off those paths, the alley and the cross-drives.
 pad('#b6afa2',58.478,-50.249,26.861,66.242,.15);
 pad('#aea99d',45.634,-50.352,2.212,66.106,.153,-.042);
 pad('#888983',54.643,-47.514,4.154,73.885,.174);
 for(const x of [52.487,56.798])band('#cdc5ae',x,-47.514,.135,73.885,.185);
 for(const v of [-77.937,-47.985,-16.831]){
  const a=-.03;
  pad('#a29e94',101.106,v+.862,77.234,11.664,.156,a);
  pad('#828583',91.693,v+.591,90.208,4.089,.178,a);
  for(const k of [-1,1])band('#d1c8ab',91.693,v+.591+k*2.109,90.193,.121,.188,a);
  for(let j=0;j<6;j++)grate(69.821+j*12.937,v+2.221+j*.388,a);
 }
 for(const v of [-33.139,-63.064]){
  pad('#b5ab9a',57.81,v-.534,25.508,3.107,.208,-.042);
  for(const k of [-1,1])band('#928777',57.81,v-.534+k*1.442,25.52,.114,.219,-.042);
 }
 // Short strips of trees or benches alternate with the doors at every
 // fourth window on the 18-bay apartment blocks.
 for(const [row,v] of [-77.937,-47.985,-16.831].entries()){
  for(let i=0;i<4;i++){
   const x=85.754+i*14.818,z=v+(x-72)*.03-3.666;
   bed(x,z,7.636,1.476,2,true);
   if((i+row)%2)bench(x-5.113,z);else bins(x-5.139,z);
   lamp(x+4.473,z);
   if(row===2)continue;
   const u=81.551+i*14.806,b=v+(u-72)*.03+3.796;
   if((i+row)%2){
    bed(u,b,6.347,1.534,1);
    bench(u+4.495,b,-1);
   }else{
    // Laundry on crossbars, on the pavement behind the southern rail.
    mark('laundry',u,b,5.086,1.308);
    for(const k of [-1,1]){
     post('#626c68',u+k*2.405,1.284,b,.089,2.258);
     box('#828c88',u+k*2.405,2.378,b,.088,.078,1.307);
     box('#98a29b',u,2.389,b+k*.52,4.968,.048,.058);
    }
    for(let j=0;j<5;j++){
     const a=u-1.752+j*.864,d=b+(j%2?.52:-.52);
     box(['#85939a','#dfc5a2','#cda298','#57758b','#9da798'][j],a,1.946,d,.732,.912,.073);
     for(const k of [-1,1])box('#65584b',a+k*.258,2.385,d,.05,.119,.097);
    }
   }
  }
 }
 // Tree beds and community exercise area at the southern junction.
 for(const v of [-81.989,-73.121,-58.101,-52.687,-43.463,-38.535,-29.332,-21.176,-12.914]){
  bed(49.559,v,4.332,1.774,1);
  if(v!==-81.989)lamp(52.009,v);
 }
 for(const v of [-71.209,-56.258,-41.512,-26.003])bed(60.746,v,5.869,2.607,2);
 for(const v of [-69.152,-54.028,-39.316,-23.937])bench(60.394,v);
 bins(63.593,-54.028);bins(63.593,-23.912);
 pad('#b37e64',49.384,-25.212,6.167,5.91,.17);
 for(const x of [48.079,50.694]){
  mark('fitness',x,-24.882,2.071,1.242);
  for(const k of [-1,1]){
   post('#3f8187',x+k*.894,1.034,-24.882,.139,1.716);
   post('#efb548',x+k*.894,1.923,-24.882,.163,.086);
   box('#3f8187',x+k*.652,1.579,-24.882,.542,.115,.131);
   box('#c59638',x+k*.454,1.076,-24.882,.099,1.009,.109,0,.23*k);
   box('#e1ad37',x+k*.322,.593,-24.882-.104*k,.373,.108,.702);
  }
  box('#378089',x,1.671,-25.298,1.895,.087,.096);
  for(const k of [-1,1])box('#378089',x+k*.896,1.671,-25.098,.098,.087,.488);
 }
 // Small chess table and stone seats in the shade beside the second link.
 const x=60.721,z=-59.642;
 mark('chess',x,z,3.024,3.016);
 post('#827967',x,.589,z,.482,.812);
 box('#c1aa87',x,1.014,z,1.226,.132,1.227);
 for(let j=-4;j<=4;j++){
  box('#72563b',x+j*.099,1.086,z,.008,.01,.892);
  box('#72563b',x,1.086,z+j*.111,.795,.01,.008);
 }
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2;
  post('#887c6a',x+Math.sin(a)*1.161,.464,z+Math.cos(a)*1.161,.611,.591);
  post('#bab29e',x+Math.sin(a)*1.161,.743,z+Math.cos(a)*1.161,.694,.112);
 }
 for(let j=-3;j<=3;j++)for(const k of [-1,1]){
  const dx=j*.099,dz=k*(.444-(j%2?.111:.222));
  post('#d5af7e',x+dx,1.122,z+dz,.091,.063);
  post(k<0?'#b13a2a':'#393a33',x+dx,1.156,z+dz,.048,.008);
 }
 // The southern apron meets the back of the low-rise block. Reserve the
 // central drive and leave a gap between each group of parked cars.
 pad('#a4a199',105.521,-8.273,68.361,7.681,.146,-.03);
 pad('#a7a597',66.676,-4.073,5.818,22.311,.144);
 for(const [u,v] of [[75.182,-9.623],[85.887,-9.414]])bed(u,v,7.181,1.649,2);
 lamp(80.824,-9.661);
 bench(75.057,-11.434,-1);bins(89.266,-11.478);
 for(let i=0;i<16;i++){
  const x=92.485+2.908*i,z=-9.305+.0872*i;
  if(i===0){
   // Leave a passage from the courtyard drive to the park and sidewalk.
   for(let j=-4;j<=4;j++)band('#d9d6b8',x,z+j*.564,2.391,.236,.177,-.03);
   continue;
  }
  band('#e4dec5',x-1.45,z-.044,.084,5.471,.171,-.03);
  band('#e1dec5',x,z+2.636,2.924,.093,.171,-.03);
  if(i===15)band('#e4dec5',x+1.45,z+.044,.084,5.471,.171,-.03);
  for(const k of [-1,1]){
   box('#41413e',x+k*.68,.238,z+2.073,.686,.136,.228);
   box('#dcae43',x+k*.68,.311,z+2.073,.303,.034,.218);
  }
  if(i>11){
   mark('charger',x,z+3.287,.815,.624);
   box('#e6decb',x,.866,z+3.287,.79,1.391,.603);
   box('#357a70',x,1.563,z+3.287,.818,.146,.605);
   box('#273e3e',x,1.204,z+2.979,.457,.305,.048);
   box('#7dc99e',x,1.221,z+2.945,.279,.107,.026);
   for(const k of [-1,1])box('#414444',x+k*.194,.687,z+2.939,.046,.567,.044);
   box('#414444',x,.396,z+2.939,.431,.052,.044);
  }
  if([5,6,9,13].includes(i))continue;
  mark('car',x,z-.334,2.203,4.407);
  const paint=['#d5d4c7','#39434c','#667884','#a24a42','#bcbeb9','#656561','#e2e2da'][i%7];
  const b=(col,u,y,v,w,h,d)=>box(col,x+u,y,z-.334+v,w,h,d);
  b('#424545',0,.501,0,1.714,.297,4.228);
  b(paint,0,.777,0,1.841,.568,4.34);
  b('#475860',0,1.327,.277,1.648,.59,2.599);
  b(paint,0,1.634,.277,1.676,.103,2.621);
  for(const k of [-1,1]){
   for(const v of [-.993,.33,1.548])b(paint,k*.831,1.323,v,.047,.598,.074);
   b(paint,k*.993,1.107,-.827,.194,.143,.208);
   b('#efedd6',k*.614,.814,-2.171,.501,.198,.066);
   b('#a33e31',k*.608,.839,2.157,.498,.198,.067);
   for(const v of [-1.329,1.338]){
    part('stem','#282c2f',x+k*.856,.497,z-.334+v,.697,.198,.695,0,0,Math.PI/2);
    part('stem','#999d97',x+k*.957,.497,z-.334+v,.438,.014,.436,0,0,Math.PI/2);
   }
  }
  b(i>11?'#7eac81':'#425c87',0,.669,-2.195,.513,.172,.046);
  b('#2d3939',0,.887,-2.186,.664,.149,.044);
 }
 const end=fixtures.length;
 addYiyuanPark({root,shell,pad,band,mark,bed,lamp,bins,grate,bench,brick});
 root.userData.park=fixtures.splice(end);
 addYiyuanBackyard({shell,mark,pad,band,post,bed,bench,lamp,bins,grate,brick});
 root.userData.backyard=fixtures.splice(end);
 return fixtures;
}
