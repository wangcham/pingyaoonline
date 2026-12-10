import {yingxunInner,yingxunWorld} from './yingxun-layout.js';
import {clearanceRect} from './road-clearance.js';

// The two anonymous street-house templates overlapped the masonry on the
// inside face of the gate. Work in the measured inner passage frame, +u east.
const toWorld=(u,v)=>yingxunWorld(yingxunInner,u,v);
export const yingxunInnerLaneParcel=[[-12.8,1],[14,1],[15,-9.6],[9,-10.4],[-.2,-11.1],[-10.8,-9.8]].map(([u,v])=>toWorld(u,v));
// Both 18-level orthophotos show roofless archaeological paving and an
// uninterrupted entry walk here. This is the conservative interior of the
// visible open block, ending before the surviving roofs to the north and east.
export const yingxunOpenCourtParcel=[[-29,-51.1],[7.1,-51.1],[7.1,-22],[-29,-22]].map(([u,v])=>toWorld(u,v));

const ruinBeds=[
 {u:-9.76,v:-8.02,w:3.08,d:1.75},
 {u:-6.38,v:-9.88,w:5.65,d:.36},
 {u:-3.78,v:-8.41,w:.97,d:2.50}
];
const hedgeBeds=[
 {u:6.36,v:-8.51,w:2.96,d:2.16},
 {u:10.59,v:-8.23,w:3.12,d:2.11}
];
const bench={u:3.82,v:-8.5,w:.48,d:1.53};
const sideBuilding={u:-6.46,v:-7.86,w:2.90,d:3.55};
// Axial and transverse foundation traces are common to both images. Short
// gaps and ends follow the visible plan. Stop before the existing street.
const displayCourses=[
 [-30.80,-42.36,.49,14.82,.43],[-30.82,-30.38,.49,5.55,.45],
 [-26.69,-43.05,7.66,.43,.38],[-20.05,-43.02,4.76,.42,.36],
 [-25.50,-39.91,10.02,.49,.45],[-20.24,-38.37,.43,2.54,.53],
 [-22.45,-47.08,.50,7.45,.41],[-17.64,-47.93,.45,5.55,.34],
 [-27.34,-34.78,6.35,.52,.40],[-19.30,-34.75,8.06,.48,.42],
 [-23.83,-33.09,.51,2.82,.47],[-25.97,-30.44,5.91,.47,.37],
 [-17.34,-30.45,4.18,.53,.38],[-19.82,-28.44,.48,3.45,.43],
 [-23.80,-24.31,7.01,.46,.35],[-27.54,-25.91,.44,3.00,.42],
 [-4.34,-43.08,2.75,.40,.37],[-3.44,-34.77,4.48,.39,.42],
 [-.29,-38.13,.43,21.84,.66],[-2.58,-30.32,4.10,.40,.41],
 [-3.59,-24.04,3.81,.47,.39]
];
const courtHedges=[
 {u:9.66,v:-47.95,w:3.90,d:2.70},{u:9.68,v:-41.64,w:3.94,d:3.84},
 {u:9.70,v:-34.15,w:3.99,d:4.32},{u:9.71,v:-26.65,w:3.98,d:3.62}
];
const courtTrees=[[-28.1,-49.0,6.15],[-26.0,-31.8,6.75],[-4.95,-34.21,5.55],[11.47,-36.43,6.45],[12.37,-48.02,5.80],[12.02,-27.04,5.90]];
const courtBenches=[{u:6.27,v:-46.9,w:.51,d:1.63},{u:6.26,v:-38.7,w:.51,d:1.63},{u:6.25,v:-30.55,w:.51,d:1.63}];
export function yingxunLaneFootprints(){
 return [...ruinBeds,...hedgeBeds,bench,sideBuilding].map(({u,v,w,d})=>clearanceRect(...toWorld(u,v),w,d,yingxunInner.angle));
}
export function yingxunCourtFixtureFootprints(){
 const rect=(u,v,w,d)=>clearanceRect(...toWorld(u,v),w,d,yingxunInner.angle);
 return [...displayCourses.map(([u,v,w,d])=>rect(u,v,w,d)),...[...courtHedges,...courtBenches].map(({u,v,w,d})=>rect(u,v,w,d)),...courtTrees.map(([u,v])=>rect(u,v,.34,.34))];
}

// The east eave face has a deep blind opening; the north gable facing the
// town is plain brick. This distinction is visible in both dated views.
function addYingxunSideBuilding(shell,box){
 const {u,v,w,d}=sideBuilding,r=.83,spring=1.24,east=u+w/2,west=u-w/2,north=v-d/2,south=v+d/2,cap=5.24;
 const world=(u,y,v)=>{const [x,z]=toWorld(u,v);return [x,y,z];};
 function quad(kind,colour,points){
  // Use continuous masonry courses over the full gable and over the
  // rectangular spandrel above the vault. The strips have different heights.
  const fixedAxis=kind==='brick'?[0,2].find(axis=>points.every(p=>Math.abs(p[axis]-points[0][axis])<.001)):undefined;
  const uv=fixedAxis===undefined?null:points.map(p=>[p[2-fixedAxis]/.96,p[1]/.96]);
  shell.quad(kind,colour,points.map(p=>world(...p)),uv);
 }
 const eastFace=(x,z0,y0,z1,y1,colour)=>quad('brick',colour,[[x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0]]);
 eastFace(east,north,.16,v-r,cap,'#ab9781');eastFace(east,v+r,.16,south,cap,'#ab9781');
 eastFace(east-.79,v-r,.16,v+r,spring+r+.15,'#48453e');
 box('stone','#736e60',east-.38,.19,v,.76,.085,2*r);
 const trim=.20,n=27;
 for(let i=0;i<n;i++){
  const ta=Math.PI*i/n,tb=Math.PI*(i+1)/n;
  const arc=(t,r0,x)=>[x,spring+r0*Math.sin(t),v+r0*Math.cos(t)];
  const a=arc(ta,r,east),b=arc(tb,r,east);
  quad('brick','#ab9781',[a,b,[east,cap,b[2]],[east,cap,a[2]]]);
  quad('brick',i%5?'#88755f':'#9d8c74',[arc(ta,r,east+.012),arc(tb,r,east+.012),arc(tb,r+trim,east+.012),arc(ta,r+trim,east+.012)]);
  quad('brick','#6e6658',[a,arc(ta,r,east-.79),arc(tb,r,east-.79),b]);
 }
 for(const sign of [-1,1]){
  const z=v+sign*r;
  quad('brick','#736a5d',[[east,.16,z],[east-.8,.16,z],[east-.8,spring,z],[east,spring,z]]);
  box('brick','#95816c',east+.006,(spring+.16)/2,v+sign*(r+trim/2),.027,spring-.16,trim);
 }
 box('brick','#9f9080',west+.07,(cap+.16)/2,v,.14,cap-.16,d);
 for(const z of [north,south])box('brick','#aa9d89',u,(cap+.16)/2,z,w,cap-.16,.16);
 for(const [y,w0,h,color] of [[3.83,.15,.16,'#99856e'],[4.06,.24,.15,'#aa9375'],[4.25,.20,.075,'#847661'],[4.43,.25,.13,'#b09b80'],[4.65,.32,.12,'#9b8c78'],[4.82,.40,.12,'#ab9a83'],[5.06,.48,.11,'#91816c']]){
  box('brick',color,east+.04,y,v,w0,h,d+.075);
 }
 for(const offset of [-1.41,1.41]){
  box('brick','#9f8b73',east+.10,4.07,v+offset,.19,.79,.27);
  box('brick','#857766',east+.105,3.65,v+offset,.17,.10,.16);
 }
 // A dark inset plaque is legible as an object. Its two calligraphic
 // characters cannot be transcribed reliably from the available originals.
 box('brick','#b09c81',east+.035,2.81,v,.092,.63,.99);
 box('stone','#635a4b',east+.087,2.81,v,.032,.51,.87);
 for(let j=0;j<15;j++)box('brick','#716754',east+.135,4.946,north+.12+j*(d-.24)/14,.24,.132,.082);
 const edge=w/2+.32,yAt=t=>5.22+2.19*(1-t)**1.50+.15*t**8;
 for(const sign of [-1,1])for(let i=0;i<10;i++){
  const a=i/10,b=(i+1)/10,ua=u+sign*a*edge,ub=u+sign*b*edge,ya=yAt(a),yb=yAt(b);
  const q=(z,offset=0)=>[[ua,ya+offset,z],[ub,yb+offset,z]];
  const [p0,p1]=q(north-.15),[p2,p3]=q(south+.06);
  quad('roof','#817e74',[p0,p1,p3,p2]);
  for(const z of [north-.15,south+.06])quad('brick','#948875',[[ua,cap-.08,z],[ub,cap-.08,z],...q(z).reverse()]);
  for(let j=0;j<15;j++){
   const z=north-.12+j*(d+.11)/14;
   quad('roof','#9a9484',[[ua,ya+.026,z-.035],[ub,yb+.026,z-.035],[ub,yb+.083,z+.005],[ua,ya+.083,z+.005]]);
   quad('roof','#7b786f',[[ua,ya+.083,z+.005],[ub,yb+.083,z+.005],[ub,yb+.026,z+.045],[ua,ya+.026,z+.045]]);
  }
  const [ga,gb]=q(north-.18,.13),[gc,gd]=q(north-.115,.13);
  quad('roof','#827a69',[ga,gb,gd,gc]);
  quad('brick','#9b8d75',[ga,gb,[ub,yb-.105,north-.18],[ua,ya-.105,north-.18]]);
 }
 box('roof','#8e806b',u,7.47,v,.21,.24,d+.33);
 box('brick','#a5967e',u,7.48,north-.14,.245,.35,.24);
 const [x,z]=toWorld(u,v);
 return {name:'迎薰门内券西侧小砖券',x,z,w,d,height:7.655,angle:yingxunInner.angle,
  ring:clearanceRect(x,z,w,d,yingxunInner.angle),holes:[clearanceRect(...toWorld(east-.31,v),.74,1.37,yingxunInner.angle)],holeHeights:[1.71]};
}

export function addYingxunInnerLane(shell,planting){
 const angle=yingxunInner.angle;
 function box(kind,color,u,y,v,w,h,d){
  const [x,z]=toWorld(u,v);shell.box(kind,color,x,y,z,w,h,d,angle);
 }
 // The 2011 oblique and 2016 frontal views show exposed bands of low gray
 // brick west of the descending lane. Keep only a short indicated return
 // and two transverse courses, clear of the present mapped cross street.
 for(const bed of ruinBeds)box('paving','#a6a397',bed.u,.245,bed.v,bed.w,.12,bed.d);
 function masonry(u,v,w,d,top,base=.295){
  box('brick','#97938a',u,(top+base)/2,v,w,top-base,d);
  const long=w>d,length=long?w:d,n=Math.ceil(length/.39);
  for(let i=0;i<n;i++){
   const offset=(-.5+(i+.5)/n)*length,shade=['#a8a293','#a29e90','#afa998','#a6a192'][(i+Math.round(top*10))%4];
   box('stone',shade,u+(long?offset:0),top+.032,v+(long?0:offset),long?length/n-.013:w,.065,long?d:length/n-.013);
  }
 }
 masonry(-3.56,-8.41,.37,2.45,.78);
 masonry(-9.76,-7.47,3.02,.35,.66);
 masonry(-9.54,-8.61,2.60,.33,.51);
 masonry(-10.74,-8.00,.32,.8,.50);
 masonry(-6.38,-9.88,5.62,.32,.57);
 // The same frontal photograph separates two clipped beds from the stone
 // bench along the east walkway. Sizes and foliage are photograph estimates.
 function clippedHedge({u,v,w,d}){
  box('stone','#bab6a7',u,.253,v,w,.13,d);
  box('ground','#777950',u,.327,v,w-.17,.05,d-.17);
  box('ground','#70834e',u,.546,v,w-.28,.435,d-.27);
  const nx=Math.ceil(w/.36),nz=Math.ceil(d/.36);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const x0=u-w/2+.27+i*(w-.54)/(nx-1),z0=v-d/2+.28+j*(d-.56)/(nz-1);
   const [x,z]=toWorld(x0,z0);
   planting.part('foliage',['#829361','#778b54','#8b9c64','#778e5a'][(i*3+j)%4],
    x,.763+.017*Math.sin(i*3+j*2.4),z,.47,.127+.023*(j%2),.45,angle+i*.74+j*.26);
  }
 }
 function stoneBench({u,v,w,d}){
  for(const dv of [-.46,.46])box('stone','#aaa89d',u,.398,v+dv,.31,.36,.28);
  box('stone','#c8c7b8',u,.624,v,w,.12,d);
 }
 function paving(corners,y,colour,scale){
  // Upward winding also lets the production character stand on these flags.
  const up=corners.toReversed(),points=up.map(([u,v])=>{const [x,z]=toWorld(u,v);return [x,y,z];});
  shell.quad('paving',colour,points,up.map(([u,v])=>[u/scale,v/scale]));
 }
 // Low continuous datum unites the open block under its mapped crossings.
 // The existing public road polygons sit higher. The light axial flags are
 // visible from the northern lane all the way to the two short retaining walls.
 paving([[-32.1,-51.35],[14.3,-51.35],[14.3,-17.15],[-31.8,-17.15]],.105,'#b5b0a1',3.1);
 paving([[-31.8,-17.15],[14.3,-17.15],[11.0,-6.75],[-12.15,-7.1]],.105,'#b7b3a6',3.1);
 const axis=[[-51.28,1.11,5.48],[-26.0,.85,5.22],[-17.0,-1.98,2.39],[-14.12,-2.09,2.28]];
 for(let k=1;k<axis.length;k++){
  const [v0,l0,r0]=axis[k-1],[v1,l1,r1]=axis[k];
  paving([[l0,v0],[r0,v0],[r1,v1],[l1,v1]],.134,'#cbc6b6',3.15);
  for(const side of [0,1]){
   const a=side?r0:l0,b=side?r1:l1;
   paving([[a-.068,v0],[a+.068,v0],[b+.068,v1],[b-.068,v1]],.143,'#a39f92',1.4);
  }
 }
 for(const [u,v,w,d,top] of displayCourses)masonry(u,v,w,d,top,.105);
 for(const bed of [...hedgeBeds,...courtHedges])clippedHedge(bed);
 for(const seat of [bench,...courtBenches])stoneBench(seat);
 for(const [i,[u,v,height]] of courtTrees.entries()){
  const [x,z]=toWorld(u,v),canopyY=height*.70,spread=height*.85;
  planting.part('stem','#776b54',x,1.60,z,.26,3.0,.29,angle);
  for(let b=0;b<3;b++){
   const yaw=i*.61+b*2.08,arm=.53+b*.06;
   planting.part('stem','#796b55',x+Math.sin(yaw)*arm,3.17,z+Math.cos(yaw)*arm,.14,1.79,.15,yaw,.65-b*.07);
  }
  for(let k=0;k<29;k++){
   const a=i*1.15+k*2.39996,t=k/28,r=spread*(.34*Math.sqrt(Math.max(0,1-(2*t-1)**2)))*(.82+.16*Math.cos(k*5.3));
   const shade=['#586e48','#6d8252','#5b764c','#71865b','#546d45'][(i+k)%5],span=k%4===0?.35:.26;
   planting.part('foliage',shade,x+Math.sin(a)*r,canopyY+height*(t-.5)*.38,z+Math.cos(a)*r,
    spread*(span+.047*Math.sin(k*6)),height*(.21+.048*Math.cos(k)),spread*(span+.06*Math.cos(k)),a);
  }
 }
 return {westBrickBeds:ruinBeds,eastHedgeBeds:hedgeBeds,eastStoneBench:bench,displayCourses:displayCourses.length,
  courtHedgeBeds:courtHedges.length,courtBenches:courtBenches.length,courtTrees:courtTrees.length,sideBuilding:addYingxunSideBuilding(shell,box)};
}
