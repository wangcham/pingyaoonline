import {xinhuaResidence} from './xinhua-residence.js';
import {mapData} from './map-data.js';

const {origin:[ox,oz],angle}=xinhuaResidence,c=Math.cos(angle),s=Math.sin(angle);
const view=([u,y,v])=>[ox+u*c+v*s,y,oz-u*s+v*c];
export const marketYardStops=[
 ["中排支巷",[231.974,1.88,422.125],[234.721,1.788,529.372]],
 ["南口回望",[235.012,2.216,551.772],[232.628,1.697,449.841]],
 ["西区货场",[172,128,600],[171.181,0,565.28]],
 ["车棚南望",[134.81,2.218,521.904],[135.14,1.798,577.349]],
 ["装车区",[157.635,2.115,550.632],[175.123,1.711,544.047]],
 ["夜间装货",[216.936,2.398,549.141],[187.883,1.818,552.957]],
 ["临渠步道",[140.781,2.269,603.174],[205.781,1.657,581.01]],
 ["市场南侧",[190.541,2.246,604.407],[180.112,1.57,567.511]],
 ["东侧水渠",[376.82,2.561,542.181],[341.023,1.296,540.962]],
 ["渠边俯瞰",[302.266,120.379,608.776],[283.132,0,549.127]],
 ["永安路田边",[91.193,1.895,540.178],[91.327,1.827,583.11]],
 ["桥北街景",[102.948,2.126,614.571],[101.858,1.976,547.151]],
 ["东向沿渠",[222.763,2.153,591.423],[288.423,1.938,571.272]],
 ["西排街口",[137.844,2.788,607.873],[134.366,1.97,561.593]],
 ["巷道俯视",[234.34,99.3,495.422],[234.734,0,485.67]],
 ["东区转角",[321.293,1.987,532.314],[352.401,1.676,525.014]]
].map(([label,eye,target])=>({name:'市场南院 · '+label,eye:view(eye),target:view(target),
 keywords:'柳根西街 永安路 农贸市场 水渠 '+label,address:'市场南侧 · 渠线和道路按底图，设施和车辆为推测'}));

// Small delivery vehicles. The local Z axis runs from the driver's cab
// to the tailgate. Keep each vehicle and its mirrors inside one marked bay.
function carrier(site,mark,x,z,k){
 const side=k%2?1:-1;
 const col=['#437792','#d5d2c1','#557d71','#8c453c','#a4abad'][k%5];
 const box=(color,u,y,v,w,h,d)=>site.box(color,x+side*u,y,z+side*v,w,h,d);
 mark('lorry',x,z,2.52,6.68);
 box('#3b4444',0,.809,0,1.78,.263,6.18);
 box(col,0,1.286,-2.131,1.983,1.147,2.064);
 box('#47585d',0,2.248,-2.131,1.911,.864,1.986);
 box(col,0,2.761,-2.131,2.047,.172,2.088);
 box('#a3a9a6',0,.901,-3.186,2.047,.276,.194);
 box('#303d42',0,1.246,-3.176,1.12,.381,.061);
 for(let j=0;j<3;j++)box('#788785',0,1.129+.122*j,-3.219,1.059,.047,.046);
 for(const sign of [-1,1]){
  box('#ecdeb9',sign*.79,1.299,-3.188,.354,.266,.082);
  box(col,sign*.927,2.237,-3.104,.078,.877,.066);
  box(col,sign*.926,2.237,-1.162,.08,.879,.122);
  box('#39494d',sign*1.033,2.27,-2.806,.297,.044,.042);
  box('#364242',sign*1.168,2.132,-2.787,.141,.36,.109);
  box('#474a42',sign*1.003,1.712,-1.533,.044,.058,.256);
  for(const v of [-2.078,2.148]){
   site.part('stem','#303333',x+sign*.918,.597,z+side*v,.926,.31,.926,0,0,Math.PI/2);
   site.part('stem','#9e9f94',x+sign*1.08,.597,z+side*v,.512,.056,.512,0,0,Math.PI/2);
   box('#b6b7ae',sign*.982,1.067,v,.285,.091,1.191);
  }
  box('#aa382d',sign*.798,.962,3.151,.327,.172,.067);
 }
 if(k%3===0){
  box('#cbcbbf',0,2.146,1.098,2.143,2.157,4.222);
  for(const sign of [-1,1]){
   box('#8d9595',sign*.859,2.14,3.232,.067,2.102,.078);
   box('#566264',sign*.166,2.114,3.226,.049,1.78,.067);
   box('#939fa1',sign*.336,1.79,3.29,.433,.07,.068);
   box('#d8d6c8',sign*1.056,3.18,1.097,.104,.121,4.312);
   for(let i=0;i<8;i++)box('#b34d43',sign*1.081,1.174,-.727+i*.507,.287,.109,.247);
  }
 }else{
  box('#706451',0,1.125,1.083,2.136,.122,4.22);
  for(const sign of [-1,1]){
   box(col,sign*1.043,1.497,1.083,.088,.681,4.228);
   for(let j=0;j<=4;j++)box('#8b928a',sign*1.096,1.482,-.955+j*1.011,.05,.763,.071);
  }
  box(col,0,1.49,3.206,2.145,.686,.09);
  for(let i=-1;i<=1;i++)for(let j=0;j<4;j++){
   const h=1+(i+2*j+k+7)%3;
   for(let l=0;l<h;l++){
    const paint=['#ac8157','#537e6f','#985041'][(i+j+k+4)%3];
    box(paint,i*.637,1.371+.382*l,-.391+j*.966,.609,.361,.935);
    box('#c7b789',i*.637,1.466+.382*l,.078+j*.966,.199,.095,.02);
   }
  }
 }
}

// Follow the surveyed water centreline. The canal and the diagonal road
// diverge gradually. Leave the original pavement on the south bank clear.
function canal(site,tools,lanes){
 const {surface,mark,pad}=tools,{box}=site;
 const [width,[start,end]]=mapData.water.find(([,p])=>p[0][0]===-1856.1&&p[0][1]===1520.7);
 const [x,z]=site.local(start),[xx,zz]=site.local(end);
 const slope=(z-zz)/(xx-x),turn=Math.atan(slope),cs=Math.cos(turn),sn=Math.sin(turn);
 const water=u=>z-(u-x)*slope;
 const at=(u,off)=>[u+off*sn,water(u)+off*cs];
 const bank=width/2+.333;
 const crossing=[134.8,224.725];
 const span=(l,r,off,y,w,h,color)=>{
  const [mx,mz]=at((l+r)/2,off);
  box(color,mx,y,mz,(r-l)/cs,h,w,turn);
 };
 for(const side of [-1,1]){
  const offset=side*bank;
  span(120.07,402,side*(width/2+.235),.11,.524,.309,'#77786d');
  span(120.07,402,offset,.274,.611,.11,'#a6a596');
  for(const [l,r] of [[120.07,132.612],[136.988,222.537],[226.913,402]]){
   const count=Math.ceil((r-l)/2.511);
   const [mx,mz]=at((l+r)/2,offset);
   mark('canal-rail',mx,mz,(r-l)/cs+.219,.369,turn);
   for(const y of [.542,.876,1.338])span(l,r,offset,y,.077,.073,'#3f5a59');
   for(let j=0;j<=count;j++){
    const [u,v]=at(l+(r-l)*j/count,offset);
    box('#4a5c5c',u,.839,v,.122,1.068,.126,turn);
    box('#8f8c7c',u,.426,v,.211,.293,.216,turn);
    box('#687677',u,1.417,v,.178,.089,.178,turn);
    if(j===count)continue;
    for(let n=1;n<=5;n++){
     const [px,pz]=at(l+(r-l)*(j+n/6)/count,offset);
     box('#526865',px,.934,pz,.036,.791,.038,turn);
    }
   }
  }
  const walk=side<0?4.15:3.45;
  const ring=[at(120.07,side*2.113),at(402,side*2.113),at(402,side*(2*walk-2.113)),at(120.07,side*(2*walk-2.113))];
  pad(ring,side<0?'#a8a698':'#b2b1a6',.198,'paving');
  lanes.push([at(121,side*walk),at(401,side*walk)]);
 }
 // Narrow water glints stay beneath the deck of the two foot crossings.
 for(let j=0;j<265;j++){
  const u=120.26+j*1.058;
  span(u,u+.37+.24*Math.sin(j),1.174*Math.cos(j*17),.067,.048,.012,j%2?'#709899':'#94b4ad');
 }
 for(const u of crossing){
  const v=water(u);
  box('#938c7e',u,.201,v,4.163,.115,4.616,turn);
  for(let j=-5;j<=5;j++){
   const off=j*.407;
   span(u-1.975,u+1.975,off,.269,.39,.026,'#b0aa9b');
  }
  for(const k of [-1,1]){
   const t=u+k*1.984;
   const [px,pz]=at(t,0);
   mark('footbridge',px,pz,.158,4.286,turn);
   for(const y of [.67,.978,1.355])box('#405657',px,y,pz,.077,.062,4.177,turn);
   for(let j=-4;j<=4;j++){
    const [a,b]=at(t,j*.514);
    box('#4c6463',a,.824,b,.072,1.169,.076,turn);
   }
  }
  lanes.push([at(u,-4.85),at(u,4.04)]);
 }
 return water;
}

export function marketYard(site,tools){
 const {surface,garden,seat,pole,bin,cycleRack,bays,mark,pad}=tools,{box,part}=site;
 const lanes=[],water=canal(site,tools,lanes);
 const base=(l,r,n)=>pad([[l,n],[r,n],[r,water(r)-4.72],[l,water(l)-4.72]],'#a4a499',.162,'paving');
 base(119.1,232.042,528);
 base(237.531,313.104,551);
 base(322.299,401.427,521);
 base(232.042,237.531,555.31);
 pad([[313.104,536.651],[322.299,536.651],[322.299,water(322.299)-5.134],[313.104,water(313.104)-5.134]],'#a4a499',.164,'paving');
 pad([[110.422,529],[119.149,529],[119.149,605.612],[110.422,605.612]],'#a9a89d',.168,'paving');
 const path=(a,b,w)=>{
  surface.strip(a,b,w,'#858681',.185,'asphalt');lanes.push([a,b]);
 };
 for(const x of [134.8,224.725])path([x,527.981],[x,water(x)-5.85],x<140?8.34:6.2);
 path([139.01,549.028],[221.431,549.028],7.463);
 path([139.01,567.808],[221.431,567.808],7.463);
 path([238.232,556.169],[289.182,556.169],5.025);
 path([324.101,526.446],[371.647,526.446],5.138);
 // Keep a reversing aisle beside both rows of produce lorries.
 for(const [z,first,n] of [[540.88,150.78,14],[557.115,153.834,13]]){
  for(let j=0;j<=n;j++)box('#e1d9c6',first+(j-.5)*4.831,.195,z,.094,.023,7.911);
  for(let j=0;j<n;j++){
   const u=first+4.831*j;
   if(j%5!==2&&j%4!==1)carrier(site,mark,u,z,j+(z>550?3:0));
   for(const k of [-1,1])box('#4d5048',u+k*.828,.25,z+(z>550?3.45:-3.45),.541,.167,.199);
  }
  for(const x of [144.614,217.215])garden(x,z,8.441,2.863,2,Math.PI/2);
 }
 for(const u of [154.527,175.931,197.777]){
  garden(u,531.747,15.267,2.88,3);
  pole(u-8.381,531.685,5.605);bin(u+8.775,531.747);
 }
 for(const [u,z,n] of [[154.452,578.114,7],[178.054,577.819,6],[197.373,574.393,4]])bays(u,z,n);
 for(const u of [146.198,164.068,181.818,199.312,213.882,243.117,261.893,332.983,347.812]){
  const z=water(u)-9.677;
  garden(u,z,11.746,2.713,2,.304);
  pole(u-6.221,z+1.941,4.324);
  if(u<208||u>240)bin(u+6.128,z-1.938);
 }
 for(const x of [154,168])cycleRack(x,583.841,7);
 for(const v of [537.342,555.147,575.821,594.782]){
  garden(124.258,v,11.226,2.125,3,Math.PI/2);
  pole(124.245,v-6.257,4.216);bin(124.26,v+6.563);
  seat(126.03,v);
  cycleRack(129.15,v,7,Math.PI/2);
 }
 const axis=v=>104.28-(v-409.34)*.018615,n=528,b=610.584;
 surface.strip([axis(n),n],[axis(b),b],9.725,'#827f72',.092,'asphalt');
 for(const k of [-1,1]){
  const x=(v,d)=>axis(v)+k*d;
  pad([[x(n,3.597),n],[x(n,10.574),n],[x(b,10.574),b],[x(b,3.597),b]],'#bfbab0',.219,'paving');
  surface.strip([x(n,3.974),n],[x(b,3.974),b],.203,'#938574',.231,'paving');
  lanes.push([[x(n,4.627),n],[x(b,4.627),b]]);
  for(let v=n+.638;v<b-.636;v+=1.279)box('#a19c8a',x(v,3.702),.183,v,.175,.153,1.26,-.01861);
  for(let v=541.753;v<603;v+=23.968){
   const u=x(v,5.95);
   garden(u,v,4.821,1.203,1,Math.PI/2);
   pole(u,v+6.211,4.623);bin(u,v+7.514);
  }
 }
 // A narrow irrigation strip and a low hedge at the field edge. Do not
 // replace the mapped fields with building lots.
 for(let j=0;j<5;j++){
  const v=535.909+j*15.223,u=axis(v)-10.475;
  garden(u,v,11.865,1.782,3,-.018615+Math.PI/2);
  box('#8e8877',u-1.534,.116,v,.702,.167,14.735,-.018615);
  box('#617874',u-1.534,.201,v,.486,.023,14.737,-.018615);
  for(let i=0;i<6;i++){
   const px=u-2.348,pt=v-5.765+i*2.251;
   part('foliage','#76854e',px,.326,pt,.699,.672,1.152);
  }
 }
 return lanes;
}
