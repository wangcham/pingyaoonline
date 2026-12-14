import {xinhuaResidence} from './xinhua-residence.js';
import {yonganCourt} from './yongan-hoops.js';
import {woodSeat} from './tiansen-apron.js';
import {clearanceRect} from './road-clearance.js';

const {origin:[ox,oz],angle}=xinhuaResidence,c=Math.cos(angle),s=Math.sin(angle);
const view=([u,y,v])=>[ox+u*c+v*s,y,oz-u*s+v*c];
export const southCourtStops=[
 ["西排鸟瞰",[16,142,203],[16,0,182]],
 ["东排鸟瞰",[212,135,197],[212,0,179]],
 ["永安北路南行",[105.66,2.114,122.4],[105.432,1.74,157.44]],
 ["楼排西口",[-67.726,2.361,152.613],[-44.34,1.64,153.571]],
 ["北排场院",[-60,2.288,122.371],[-30,1.939,127.01]],
 ["巷子夜晚",[95.9,2.036,178.978],[67.524,1.758,178.042]],
 ["楼间小路",[22.21,2.047,200.782],[53.816,1.959,200.831]],
 ["东排后巷",[191.412,2.041,184.902],[165.539,1.963,184.542]],
 ["活动场南看",[216.621,2.01,146.924],[217.22,2.195,163.918]],
 ["廊下棋桌",[212.476,2.143,199.464],[207.937,1.116,193.327]],
 ["最东巷",[304.774,2.115,208.797],[266.098,1.938,208.651]],
 ["东侧小路",[245.936,2.686,232.313],[246.787,1.917,198.221]],
 ["南望支巷",[16.77,2.62,110.591],[14.672,1.845,146.641]]
].map(([label,eye,target])=>({name:'永安北路 · '+label,eye:view(eye),target:view(target),
 keywords:'永安北路 '+label+' 楼间 球场 棋桌',address:'永安北路沿线 · 院落与活动设施按街区尺度推测'}));

// Local +X is the back of the standard bench. Rotate its entire frame,
// including the legs, so each pair of seats faces into its shared space.
function facingSeat(site,x,z,angle){
 const c=Math.cos(angle),s=Math.sin(angle);
 woodSeat({box:(color,u,y,v,w,h,d,a=0,pitch=0,roll=0)=>
  site.box(color,x+u*c+v*s,y,z-u*s+v*c,w,h,d,a+angle,pitch,roll)},0,0);
}

// The local axes are those of 西5号. The link-middle rows are a little
// oblique to the street. Each centreline follows the gap between two roofs.
export function fillSouthCourts(site,surface,tools){
 const {box,part}=site,{garden,pole,bin,cycleRack,bays,mark,pad}=tools;
 const lanes=[],skew=.016245;
 const rect=(x,z,w,d,col,y,kind)=>pad(clearanceRect(x,z,w,d),col,y,kind);
 const ground=(l,r,n,b)=>rect((l+r)/2,(n+b)/2,r-l,b-n,'#aeada2',.168,'paving');
 // Below carriageways and walks, continue the paved base beneath the
 // separately surveyed lane edges so narrow gaps do not show turf.
 for(const [a,b,width] of [
  [[-74,111.12],[106.77,114.08],14.328],[[106.77,114.08],[326.78,118.45],12.326],
  [[106.77,109],[105.38,255],11.4],[[16.14,112.16],[12.66,250],12.946],
  [[-74,111.12],[-77.21,225.57],10.37],[[20.4,112],[22.16,254.75],8.66],
  [[248.5,117.89],[246.13,254],13.964],[[245.18,115],[241.05,254],9.627],
  [[132.93,130.44],[306.34,137.682],14.708],[[-72,209.99],[84.28,210.965],7.37]
 ])surface.strip(a,b,width,'#91928a',.093,'asphalt');
 ground(-70.92,10.97,116.894,207.633);
 ground(-70.92,10.12,212.717,246.599);
 ground(23.982,101.72,118.215,208.145);
 ground(24.1,101.72,212.824,247.464);
 ground(112.149,131.346,118.59,253.367);
 ground(131.34,241.75,120.719,127.88);
 ground(131.34,238.436,137.362,254.518);
 ground(251.577,305.844,121.674,132.902);
 ground(251.577,305.844,140.296,254.517);
 // Tree and fixture pockets leave a clear passage along both shop rows.
 const axis=v=>106.77-(v-114.08)*.00941;
 for(const k of [-1,1]){
  const x=(v,t)=>axis(v)+k*t;
  const n=118.811,b=253.772;
  pad([[x(n,3.545),n],[x(n,11.18),n],[x(b,11.18),b],[x(b,3.545),b]],'#bbb9af',.216,'paving');
  surface.strip([x(n,4.012),n],[x(b,4.012),b],.172,'#877862',.225,'paving');
  for(let v=n+.642;v<b-.634;v+=1.285)box('#a8a298',x(v,3.675),.167,v,.17,.182,1.268,-.00941);
  for(const v of [124.31,148.201,170.224,194.232,219.828,241.151]){
   pole(x(v,5.12),v,4.278);
   bin(x(v,5.427),v+1.242);
   const u=x(v+3.211,3.837);
   box('#5a625c',u,.226,v+3.211,.267,.048,.753);
   for(let t=-4;t<=4;t++)box('#3a4141',u,.257,v+3.211+t*.074,.212,.021,.034);
  }
  for(const v of [133.862,159.145,182.954,207.884,232.367]){
   garden(x(v,5.818),v,4.373,1.294,1,Math.PI/2);
  }
 }
 // Households share low planting strips, outdoor clothes racks and small
 // irrigated vegetable plots. Vary their positions independently by row.
 function rack(u,v,variant){
  mark('rack',u,v,3.347,1.084);
  for(const i of [-1,1]){
   box('#586361',u+i*1.523,.276,v,.294,.146,1.064);
   box('#788689',u+i*1.523,1.269,v,.073,2.041,.073);
  }
  box('#879390',u,2.267,v,3.339,.069,.066);
  const linen=['#e1d8c7','#617b87','#bb8a79','#b5b9b3','#d6ab74'];
  for(let i=-1;i<=1;i++){
   const h=i===0?.847:1.16,px=u+i*.874;
   box(linen[(variant+i+6)%5],px,2.261-h/2,v,.784,h,.092);
   for(const k of [-1,1]){
    box('#eeebd6',px,2.366-h,v+k*.048,.767,.042,.015);
    box('#92765a',px+k*.263,2.284,v,.056,.128,.119);
   }
  }
 }
 function plot(u,v,phase){
  mark('plot',u,v,4.949,1.508);
  box('#928979',u,.315,v,4.942,.266,1.498);
  box('#68533c',u,.452,v,4.675,.052,1.245);
  for(let j=-1;j<=1;j+=2)for(let i=-4;i<=4;i++){
   const x=u+i*.493,z=v+j*.302;
   part('foliage',j===1?'#70944b':'#60814e',x,.615,z,.507,.387+.082*Math.cos(i+phase),.512);
   if((i+phase)%3===0)part('globe','#b64531',x,.759,z+.122,.154,.157,.146);
  }
 }
 const rows=[
  [-27.32,66,[153.37,178.605,202.172,225.08]],
  [60.64,67,[153.876,178.157,201.096,226.326]],
  [154.25,60,[161.396,184.975,209.008,233.065]],
  [276.7,43,[160.393,184.15,208.734,233.371]]
 ];
 for(const [block,[u,w,zs]] of rows.entries())for(const [index,v] of zs.entries()){
  const z=x=>v+(x-u)*skew;
  const line=[u-w/2,u+w/2].map(x=>[x,z(x)]);
  lanes.push(line);
  surface.strip(...line,3.687,'#929490',.196,'asphalt');
  for(const side of [-1,1])surface.strip(...line.map(([x,t])=>[x,t+side*1.918]),.101,'#696457',.201,'paving');
  const n=block===3?3:5;
  for(let j=0;j<n;j++){
   const seed=block*7+index*3+j,side=seed%2?1:-1;
   const x=u+(j-(n-1)/2)*w/n,a=z(x)+side*2.997,b=z(x)-side*2.984;
   if(seed%4===1)plot(x,a,seed);
   else garden(x,a,5.783,1.52,seed%4===2?2:1,-skew);
   if(j===0)bin(x-3.835,a);
   if(j===n-1)pole(x+3.845,a,3.521);
   if(seed%5===0)cycleRack(x,b,3,side===1?Math.PI:0);
   else if(seed%3===1)rack(x,b,seed);
   else if(seed%3===2){
    const a=side*Math.PI/2-skew;
    mark('bench',x,b,.747,2.156,a);
    facingSeat(site,x,b,a);
   }
   else plot(x,b,seed);
  }
 }
 // Forecourts along the transverse street. Break long planting runs at
 // the entrances, and keep the mapped east-west secondary lane open.
 for(const [x,z,w,d,n] of [[-56.63,119.876,18.383,2.641,4],[-26.66,120.677,22.522,2.44,4],[-2.182,120.536,15.65,2.253,3],
  [38.254,121.064,21.823,2.504,4],[63.309,121.684,16.576,2.847,3],[86.73,122.206,19.981,2.666,4],
  [151.365,123.413,26.954,2.879,4],[187.833,124.23,28.461,2.638,5],[224.388,124.862,29.556,3.121,5],
  [272.924,125.149,32.543,2.788,6],[297.846,125.648,10.637,2.884,2]])garden(x,z,w,d,n,-skew);
 for(const [x,z,n] of [[-56.041,130.363,7],[-28.878,130.513,7],[37.742,131.126,7],[68.007,131.731,8],
  [149.844,139.964,8],[176.516,140.446,7],[269.711,130.327,7],[292.185,130.291,6]])bays(x,z,n);
 for(const [x,z] of [[-6.357,131.96],[89.782,131.976],[228.226,128.576],[205.415,128.812]])cycleRack(x,z,7);
 for(const [x,z] of [[-41.582,119.553],[-13.613,120.296],[51.775,121.674],[75.634,122.337],[169.231,124.823],[205.302,125.483],[291.192,125.222]]){
  pole(x,z,4.361);bin(x,z+1.451);
 }
 addCommon(site,surface,tools,rect);
 return lanes;
}

// Fictional neighbourhood recreation area in the gap between the roof
// traces. The court is longitudinal, with its north basket facing south.
function addCommon(site,surface,{mark,garden,pole,bin,bays,cycleRack},rect){
 const {box,part}=site,{x,z}=yonganCourt;
 mark('court',x,z,19.2,32.4);
 rect(x,z,19.18,32.38,'#66857d',.22,'asphalt');
 rect(x,z,15,28,'#a5634c',.235,'asphalt');
 const paint='#f2ebda',y=.266;
 function arc(cx,cz,r,lo,hi,count,width=.057,height=y){
  for(let i=0;i<count;i++){
   const step=(hi-lo)/count,a=lo+step*(i+.5);
   box(height>3?'#d95229':paint,cx+Math.sin(a)*r,height,cz+Math.cos(a)*r,2*Math.tan(step/2)*r+.004,width*.49,width,a);
  }
 }
 for(const k of [-1,1]){
  const goal=z+k*yonganCourt.goal;
  rect(x,z+k*11.1,4.9,5.8,'#57766e',yonganCourt.floor,'asphalt');
  box(paint,x+7.5*k,y,z,.06,.015,28.055);
  box(paint,x,y,z+14*k,15,.015,.06);
  box(paint,x,y,z+k*yonganCourt.line,4.945,.015,.06);
  for(const side of [-1,1]){
   box(paint,x+side*2.45,y,z+11.1*k,.06,.015,5.8);
   box(paint,x+side*6.6,y,z+k*12.505,.06,.015,2.997);
  }
  arc(x,z+k*yonganCourt.line,1.8,0,Math.PI*2,36);
  const a=Math.acos(6.6/6.75),centre=k===1?Math.PI:0;
  arc(x,goal,6.75,centre-Math.PI/2+a,centre+Math.PI/2-a,46);
  // Cantilever support, painted board with contrasting edges and a net.
  const post=z+k*15.235,board=z+k*yonganCourt.board;
  box('#355554',x,.585,post,1.113,.674,1.711);
  box('#315454',x,2.017,post,.298,3.213,.313);
  box('#315454',x,3.537,(post+board)/2,.276,.198,2.44);
  box('#45736a',x,3.071,post-.772*k,.171,.197,1.994,0,.546*k);
  box('#cfd9d0',x,3.754,board,1.8,1.05,.073);
  box('#45655f',x,3.76,board-.043*k,1.67,.929,.022);
  box('#d7e5dd',x,3.76,board-.061*k,1.585,.853,.022);
  for(const i of [-1,1]){
   box('#b45336',x+.293*i,3.541,board-.077*k,.041,.465,.018);
   box('#b45336',x,3.541+i*.214,board-.077*k,.615,.041,.018);
  }
  box('#b8532a',x,3.289,board-.138*k,.158,.043,.234);
  arc(x,goal,yonganCourt.rim,0,2*Math.PI,20,.026,yonganCourt.height);
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6;
   box('#e9e6d6',x+.186*Math.sin(a),3.077,goal+.186*Math.cos(a),.012,.417,.012,a,.196);
  }
  for(let j=0;j<5;j++)for(let i=0;i<12;i++){
   const a=i*Math.PI/6,r=.156+.014*j;
   box('#e9e6d6',x+r*Math.sin(a),2.891+j*.08,goal+r*Math.cos(a),.119,.009,.01,a);
  }
  garden(x+k*14.637,z,33.237,3.364,6,Math.PI/2);
  for(const v of [154.682,162.566,170.113]){
   mark('bench',x+11.415*k,v,.747,2.156);
   facingSeat(site,x+11.415*k,v,k<0?Math.PI:0);
  }
  for(const v of [148.836,176.065])pole(x+k*11.391,v,5.79);
  bin(x+k*11.437,157.662);
 }
 box(paint,x,y,z,15,.015,.062);
 arc(x,z,1.8,0,2*Math.PI,36);
 for(const [u,v,w,d,n,a] of [
  [195.23,156.381,25.462,2.378,5,Math.PI/2],[195.408,188.882,27.119,2.759,5,Math.PI/2],
  [236.144,167.173,38.944,2.825,6,Math.PI/2],[235.525,202.306,21.216,2.822,4,Math.PI/2],
  [215.36,141.525,23.819,2.864,4,0],[215.164,182.345,23.304,2.523,4,0],
  [225.886,195.661,17.677,3.31,3,Math.PI/2],[218.434,195.08,14.427,2.816,4,Math.PI/2],
  [210.672,209.661,25.021,3.422,5,0],[193.916,230.715,32.829,2.72,5,Math.PI/2],
  [233.878,234.574,26.831,3.347,5,Math.PI/2],[213.317,232.727,27.991,3.046,5,0],
  [213.337,250.569,28.353,3.694,6,0]
 ])garden(u,v,w,d,n,a);
 // Timber pergola with paired stone tables and inset benches. Leave a
 // river and both palaces in each chess grid.
 const u=207.937,v=193.327;
 mark('pergola',u,v,10.616,7.374);
 rect(u,v,10.612,7.37,'#b9aca1',.237,'paving');
 for(const a of [-1,1]){
  for(const b of [-1,0,1]){
   const px=u+a*4.823,pz=v+b*3.25;
   box('#84796e',px,.525,pz,.493,.569,.496);
   box('#75513c',px,1.922,pz,.298,2.591,.298);
   box('#ae8862',px,3.021,pz,.47,.186,.473);
  }
  box('#704b32',u+4.819*a,3.219,v,.348,.247,7.33);
  for(const k of [-1,1])facingSeat(site,u+3.674*a,v+1.491*k,a<0?Math.PI:0);
 }
 for(let i=-6;i<=6;i++){
  box('#946943',u,3.447,v+i*.561,10.593,.216,.165);
  for(const k of [-1,1])if(i%2)part('foliage','#567745',u+k*4.483,3.62,v+i*.561,1.216,.691,1.579);
 }
 for(const offset of [-1.481,1.481]){
  const cx=u+offset;
  part('stem','#888981',cx,.624,v,.423,.74,.423);
  box('#d4c3a4',cx,.978,v,1.246,.13,1.271);
  for(const k of [-1,1]){
   part('stem','#9e9c8f',cx,.474,v+k*1.166,.391,.486,.391);
   part('stem','#c0b8aa',cx,.705,v+k*1.166,.512,.123,.512);
  }
  for(let i=0;i<=9;i++)box('#624939',cx,1.049,v+(i-4.5)*.113,.918,.008,.009);
  for(let i=-4;i<=4;i++)for(const k of [-1,1]){
   box('#624939',cx+i*.113,1.049,v+k*.2825,.009,.008,.46);
   if(Math.abs(i)===4)box('#624939',cx+i*.113,1.049,v,.009,.008,.119);
  }
  for(const k of [-1,1])for(const j of [-1,1])box('#624939',cx,1.049,v+k*.3955,.317,.008,.009,Math.PI/4*j);
  for(const [i,j] of [[-2,-4.5],[0,-4.5],[1,-2.5],[2,-.5],[0,4.5],[-3,1.5],[1,2.5]]){
   part('stem',j<0?'#423a2f':'#963e2e',cx+i*.113,1.073,v+j*.113,.096,.042,.096);
  }
 }
 for(const [px,pz] of [[201.11,190.931],[214.108,195.34],[196.881,218.136],[230.776,241.379]])bin(px,pz);
 for(const [px,pz] of [[200.81,196.752],[214.456,190.221],[230.726,207.942],[197.184,237.364]])pole(px,pz,4.111);
 cycleRack(206.911,203.949,9);cycleRack(225.846,215.918,9);
 bays(208.441,218.168,7);bays(214.21,244.305,11);
 surface.strip([199.386,225.661],[230.123,225.661],4.217,'#8c908b',.205,'asphalt');
}
