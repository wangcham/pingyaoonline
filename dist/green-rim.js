import {greenGateWorld} from './green-estate.js';
import {greenAmenity} from './green-east.js';
import {xiguanImage} from './xiguan-corridor-data.js';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {addKerbsideCars} from './kerbside-cars.js';

const yaw=.17,cs=Math.cos(yaw),sn=Math.sin(yaw),[ox,oz]=greenGateWorld(0,0);
const point=(x,y,z)=>{const [u,v]=greenGateWorld(x,z);return [u,y,v];};
const ring=(x,z,w,d)=>clearanceRect(...greenGateWorld(x,z),w,d,yaw);
export const greenRimStops=[
 ["东缘全景",[107.12,214.91,-165],[111.4,0.41,-198]],
 ["东南小路",[111.17,2.18,-6.5],[115.16,1.4,-47.86]],
 ["首排向东",[88.69,2.17,-16.21],[114.62,1.36,-15.9]],
 ["停车带",[115.78,2.12,-50.54],[102.94,1.21,-42.55]],
 ["第二排路口",[95.36,2.04,-68.24],[117.75,1.22,-68.02]],
 ["南区林带",[121.37,2.1,-102.76],[101.91,1.38,-91.43]],
 ["路口排水与路灯",[112.36,2.01,-111.21],[121.67,1.36,-117.12]],
 ["中段院落",[111.53,42.03,-117.33],[111.21,0.1,-139.34]],
 ["临街夜间",[126.06,2.09,-145.07],[131.12,1.9,-188.76]],
 ["巷口接路",[153.42,2.14,-212.42],[112.17,1.75,-212.43]],
 ["中区活动场",[96.53,2.04,-194.41],[93.51,1.41,-206.32]],
 ["东北运动区",[108.87,60.94,-221.29],[107.52,0.47,-247.23]],
 ["羽毛球场",[99.14,2.12,-237.16],[100.04,1.47,-246.51]],
 ["球网",[101.31,1.94,-242.76],[101.04,1.4,-246.91]],
 ["看球长凳",[93.72,2.13,-238.66],[91.68,1.32,-248.86]],
 ["健身场",[114.38,2.11,-270.44],[113.72,1.34,-283.54]],
 ["院间小径",[85.46,2.18,-319.15],[85.77,1.34,-302.72]],
 ["北段林道",[143.61,2.19,-305.09],[150.43,1.16,-363.91]],
 ["东北活动角夜间",[106.32,2.22,-349.84],[115.15,1.92,-362.46]],
 ["东北俯瞰",[114.21,75.63,-324.74],[115.41,0.27,-347.18]]
].map(([title,eye,target],i)=>({name:'绿色都城东缘 · '+title,id:'green-rim-'+i,eye:point(...eye),target:point(...target),
 keywords:'绿色都城 东侧 小区 林荫道 球场 停车 '+title,address:'小区东侧通路按图幅延展，绿化、球场、停车带为场景估绘'}));

// Use the same two observed points as the original xiguan path, which
// stopped rendering wherever a three-metre sample missed the core mask.
function inGateFrame(u,v){
 const [x,z]=xiguanImage('green',u,v);
 return [(x-ox)*cs-(z-oz)*sn,(x-ox)*sn+(z-oz)*cs];
}
const [ax,az]=inGateFrame(516,493),[bx,bz]=inGateFrame(492,106);
const slope=(bx-ax)/(bz-az);
export const greenRimAxis=z=>ax+(z-az)*slope;

export function greenRimPlan(rows){
 const paving=[],routes=[];
 function ground(points,tone,y,kind='pavers'){
  const q={ring:points.map(p=>greenGateWorld(...p)),tone,y,kind};
  paving.push(q);
  if(kind==='asphalt')routes.push(q.ring);
 }
 const strip=(l,r,n,s,tone,y,kind)=>ground([[l,n],[r,n],[r,s],[l,s]],tone,y,kind);
 const x=greenRimAxis,stone='#a5a89e',tar='#777f80';
 for(const [i,row] of rows.entries()){
  const n=(rows[i+1]?.back??-376.82)+.019,s=row.back-.018,l=row.right+.038;
  ground([[l,n],[x(n)+4.53,n],[x(s)+4.53,s],[l,s]],stone,.222);
  strip(l-.181,x(row.lane)+1,row.lane-2.026,row.lane+2.026,tar,.238,'asphalt');
 }
 ground([[91.07,-13.88],[x(-13.88)+4.53,-13.88],[x(-3.41)+4.53,-3.41],[91.07,-3.41]],stone,.222);
 // Close the circuit behind the last row, then meet the original central lane.
 strip(-30.52,x(-382.35)+4.53,-382.35,-376.856,stone,.222);
 strip(-27.15,-22.95,-380.69,-375.02,tar,.238,'asphalt');
 strip(-27.15,x(-380.12)+2.35,-382.08,-378.16,tar,.241,'asphalt');
 strip(x(-212.42)-1.1,156.002,-214.63,-210.16,tar,.24,'asphalt');
 const line=(l,r)=>[[x(-380.1)+l,-380.1],[x(-380.1)+r,-380.1],[x(-3.41)+r,-3.41],[x(-3.41)+l,-3.41]];
 ground(line(-2.34,2.34),tar,.245,'asphalt');
 ground(line(-4.31,-2.34),'#9a8876',.24);
 return {rows,paving,routes};
}

const sportZ=-246.64;
export const greenBadminton=[99.7,109.37].map(x=>({x,z:sportZ,halfWidth:3.05,halfLength:6.7,floor:.264,netHeight:1.524}));
function badminton({box,part},court){
 const {x,z,halfWidth:w,halfLength:d,floor,netHeight}=court;
 const stripe='#efece0',steel='#31565c';
 box('#497a70',x,floor-.014,z,9.65,.028,18.92);
 box('#327673',x,floor+.004,z,2*w,.008,2*d);
 const line=(u,v,a,b)=>box(stripe,x+u,floor+.017,z+v,a,.014,b);
 for(const k of [-1,1]){
  for(const a of [w-.02,2.57])line(k*a,0,.04,d*2);
  for(const b of [d-.02,5.92,2])line(0,k*b,2*w,.04);
  line(0,k*4.34,.04,4.72);
  part('stem',steel,x+k*w,floor+.775,z,.075,1.55,.075);
  box(steel,x+k*w,floor+.062,z,.285,.123,.324);
  part('globe','#d7d6b8',x+k*w,floor+1.565,z,.094,.094,.096);
 }
 // The tape sags from 1.55 m at the posts to 1.524 m above the centre.
 for(let i=-32;i<=32;i++){
  const u=w*i/32,h=netHeight+.026*(u/w)**2;
  box('#384342',x+u,floor+h-.391,z,.012,.736,.011);
 }
 for(let i=0;i<8;i++){
  const t=(i-3.5)/4,u=w*t,h=netHeight+.026*t*t;
  box(stripe,x+u,floor+h-.027,z,w/4+.006,.056,.034);
  for(let j=1;j<=9;j++)box('#394746',x+u,floor+h-.053-j*.078,z,w/4+.006,.011,.012);
 }
}

export function addGreenRim(site,plan,paving){
 const {rows,routes}=plan,pads=[],fixtures=[],cars=[];
 const box=(tone,x,y,z,w,h,d,a=0,t=0)=>site.box(tone,...point(x,y,z),w,h,d,yaw+a,t);
 const part=(kind,tone,x,y,z,w,h,d)=>site.part(kind,tone,...point(x,y,z),w,h,d,yaw);
 const glass=(tone,x,y,z,w,h,d)=>site.glass(tone,...point(x,y,z),w,h,d,yaw);
 const tools={box,glass,part},steel='#425658',wood='#91664c';
 function pad(r,tone,y,kind='pavers'){
  const mesh=site.surface(r,tone,y,kind);
  mesh.name='绿色都城 · 东侧院路';mesh.userData.walkableStairs=true;pads.push(r);
 }
 for(const q of plan.paving)pad(q.ring,q.tone,q.y,q.kind);
 function reserve(kind,x,z,w,d){
  const r=ring(x,z,w,d);
  if(routes.some(p=>clearancePolygonsOverlap(r,p))||paving.some(p=>clearancePolygonsOverlap(r,p))||
    fixtures.some(q=>clearancePolygonsOverlap(q.ring,r)))return false;
  fixtures.push({x,z,kind,ring:r});
  return true;
 }
 function lamp(x,z){
  if(!reserve('lamp',x,z,1.84,1.114))return;
  part('stem',steel,x,2.966,z,.124,5.45,.123);
  part('stem','#385051',x,.721,z,.264,.961,.265);
  for(const k of [-1,1]){
   box(steel,x+k*.364,5.618,z,.764,.092,.102);
   box(steel,x+k*.745,5.57,z,.371,.131,.783);
   site.lampGlass('#f1dba9',...point(x+k*.745,5.484,z),.335,.069,.727,yaw);
  }
 }
 function bench(x,z,dir){
  if(!reserve('seat',x,z,.956,2.85))return;
  for(const k of [-1,1]){
   box(steel,x,.512,z+k*1.017,.461,.511,.09);
   box(steel,x-dir*.252,.973,z+k*1.017,.088,.866,.079);
  }
  for(let i=-2;i<=2;i++)box(wood,x+i*.132,.741,z,.117,.086,2.544);
  for(let j=0;j<3;j++)box(wood,x-dir*.282,1.042+j*.145,z,.074,.123,2.551);
 }
 function bins(x,z){
  if(!reserve('bins',x,z,1.85,1.03))return;
  for(const k of [-1,1]){
   const u=x+k*.376;
   box(k===1?'#425552':'#276285',u,.823,z,.678,1.081,.668);
   for(const t of [-1,1]){
    box('#252e33',u,1.168,z+t*.337,.547,.161,.019);
    box('#d4d6c4',u,.774,z+t*.341,.245,.119,.025);
   }
   box(steel,x+k*.797,.954,z,.068,1.31,.611);
  }
  box('#727e73',x,1.62,z,1.726,.109,.86);
 }
 function lawn(x,z,w,d){
  if(w<2.77||d<2.71||!reserve('garden',x,z,w+.16,d+.16))return;
  const id=fixtures.length,nx=Math.max(1,Math.round(w/7.5)),nz=Math.max(1,Math.round(d/8));
  box('#66844d',x,.297,z,w,.149,d);
  for(const k of [-1,1]){
   box('#989d90',x,.353,z+k*d/2,w,.266,.116);
   box('#a7a699',x+k*w/2,.353,z,.111,.265,d);
   const n=Math.ceil(d/1.61);
   for(let i=0;i<n;i++){
    const u=x+k*(w/2-.501),v=z+d*((i+.5)/n-.5);
    part('foliage',(id+i)%2?'#587341':'#698749',u,.617,v,1.094,.703,d/n*1.181);
    if(i%2)part('globe',k>0?'#dcb560':'#d48f87',u+.074,.974,v,.172,.194,.183);
   }
  }
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const u=x+w*((i+.5)/nx-.5),v=z+d*((j+.5)/nz-.5);
   const [tx,tz]=greenGateWorld(u,v);
   site.trees.tree({x:tx,z:tz,base:.366,height:5.41+(i+j+id)%5*.624,crown:4.55},497*id+7*j+i);
   part('stem','#deded0',u,.855,v,.562,1.074,.563);
  }
 }
 // Mark out small parking pockets. Vary car type, paint and occupancy.
 function parking(x,z,count,seed){
  const pitch=2.77,d=count*pitch;
  if(!reserve('parking',x,z,5.46,d+.09))return;
  pad(ring(x,z,5.433,d),'#848780',.233,'asphalt');
  for(let j=0;j<=count;j++){
   const v=z+d*(j/count-.5);
   box('#d6d3bb',x,.252,v,5.213,.016,.067);
   if(j===count)continue;
   for(const k of [-1,1])box('#545f5a',x-1.836,.307,v+pitch/2+k*.632,.149,.143,.438);
   if((seed+j)%5===1)continue;
   const i=seed*7+j,a=i%2?0:Math.PI;
   const [u,t]=greenGateWorld(x+Math.sin(i)*.078,v+pitch/2);
   cars.push({u,v:t,angle:yaw+a+Math.cos(i)*.028,label:'绿色都城 · 楼侧停车',
    model:['saloon','hatch','estate','crossover'][i%4],
    paint:['#c4c4b6','#28353c','#e0dfd7','#964941','#617a83','#3f4444','#b6baba'][i%7]});
  }
 }
 for(const q of [[101.41,-44.71,5,3],[103.1,-83.29,6,5],[107.4,-132.51,5,2],[111.28,-169.39,5,7],
  [124.73,-288.66,6,9],[129.12,-330.61,6,4],[134.51,-363.21,4,8]])parking(...q);
 addKerbsideCars(site.root,cars,.239);
 for(const court of greenBadminton){
  if(reserve('court',court.x,court.z,9.65,18.92))badminton(tools,court);
 }
 for(const k of [-1,1]){
  for(let i=-1;i<=1;i++)bench(k<0?92.25:116.83,sportZ+i*5.6,-k);
  lamp(k<0?91.97:117.04,sportZ-9.68);
  bins(k<0?91.88:117.18,sportZ+9.26);
 }
 // A walking strip runs parallel to the courts and joins the northern
 // planting areas. Shared exercise and rest equipment uses the same scale
 // as in the housing courts. Keep the path clear at every junction.
 for(const x of [85.57,119.83])pad(ring(x,-281.91,2.797,182.37),'#a5866f',.237);
 for(const [kind,x,z] of [['pergola',92.99,-206.04],['exercise',104.81,-206.04],
  ['pergola',99.94,-280.44],['exercise',111.69,-282.83],['exercise',111.69,-291.03],
  ['pergola',95.07,-323.64],['exercise',107.96,-323.64],['pergola',112.97,-362.14]]){
  if(!reserve(kind,x,z,6.78,3.873))continue;
  pad(ring(x,z,6.727,3.834),'#9a9388',.234);
  greenAmenity(site,tools,kind,x,z);
 }
 for(const p of [[98.1,-24.73],[102.36,-72.37],[104.63,-116.09],[103.44,-140.89],
  [108.39,-159.03],[94.39,-199.56],[95.33,-277.46],[101.2,-316.33],[114.71,-355.46]])bins(...p);
 for(const p of [[98.9,-28.32,1],[101.47,-62.54,-1],[109.32,-104.56,-1],[99.72,-119.25,1],
  [102.72,-164.22,1],[98,-206.11,1],[105.87,-287.81,1],[90.13,-325.41,1],[107.11,-362.08,1]])bench(...p);
 for(let j=0;j<17;j++){
  const z=-22.81-j*21.16,x=greenRimAxis(z);
  // Leave the three narrow eastbound alley mouths clear.
  const lampZ=({2:-67.13,3:-90.57,4:-104.12})[j]??z;
  lamp(greenRimAxis(lampZ)+3.46,lampZ);
  for(const k of [-1,1]){
   const u=x+k*2.059;
   if(!routes.slice(0,-1).some(r=>clearancePolygonsOverlap(r,ring(u,z,1.04,2.071)))){
    box('#495453',u,.254,z,.335,.026,.934,Math.atan(slope));
    for(let i=-5;i<=5;i++)box('#898e86',u+slope*i*.078,.27,z+i*.078,.313,.017,.023,Math.atan(slope));
   }
  }
 }
 // Discontinuous edge marks leave the branch lanes open.
 for(let i=0;i<90;i++){
  const z=-6.33-i*4.143,x=greenRimAxis(z);
  for(const k of [-1,1]){
   const u=x+2.183*k;
   if(!routes.slice(0,-1).some(r=>clearancePolygonsOverlap(r,ring(u,z,1.13,4.03))))
    box('#d6d4bb',u,.261,z,.078,.013,3.86,Math.atan(slope));
  }
 }
 // Avoid applying a uniform grid to the varying setbacks at the south.
 for(const p of [[96.72,-34.76,5.77,4.47],[104.5,-26.32,4.32,11.24],[96.42,-49.11,3.67,17],
  [104.33,-57.32,7.51,6.96],[109.28,-80.19,4.19,12],[105.67,-97.34,8.41,7.88],
  [99.95,-103.99,7.65,4.83],[111.47,-119.42,9.67,7.14],[96.09,-128.19,6.29,11.1],
  [115.3,-133.76,6.12,12.85],[109.31,-158.21,7.31,4.73],[102.83,-172.09,4.06,10.56],
  [118.57,-168.41,4.85,17.2],[108.52,-183.29,18.74,6.97],[87.39,-184.51,16.01,8.21],
  [78.59,-208.24,7.65,14.24],[99.45,-220.38,19.61,7.49],[111.81,-202.36,4.87,6.41],
  [88.48,-246.51,2.81,19.13],[102.34,-262.58,21.1,6.82],[92.17,-286.55,6.63,10.67],
  [100.55,-289.61,7.13,7.29],[101.72,-301.56,23.66,8.47],[126.13,-299.95,6.78,4.11],
  [91.72,-337.28,6.21,12.19],[105.49,-337.29,15.32,12.39],[136.1,-332.1,5.28,14.6],
  [128.83,-318.13,11.61,5.07],[129.37,-343.35,14.6,4.74],[94.79,-360.22,10.75,10.74],
  [102.76,-371.13,25.2,5.93],[127.07,-362.07,6.47,13.6],[139.57,-362.55,3.581,11.59]])lawn(...p);
 for(let j=0;j<11;j++){
  const z=-200-j*6.04;
  lawn(Math.max(124.67,greenRimAxis(z)-8.88),z,5.22,5.07);
 }
 return {fixtures,cars,pads,routes,courts:greenBadminton};
}
