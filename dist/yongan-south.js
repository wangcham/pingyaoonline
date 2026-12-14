import {xinhuaResidence} from './xinhua-residence.js';
import {clearanceRect} from './road-clearance.js';

const {origin:[ox,oz],angle}=xinhuaResidence,c=Math.cos(angle),s=Math.sin(angle);
const view=([u,y,v])=>[ox+u*c+v*s,y,oz-u*s+v*c];
export const yonganSouthStops=[
 ["南口北望",[105.573,29.748,388.711],[113,1.59,155.122]],
 ["十字街口",[105.872,2.181,382.885],[106.096,1.77,344.75]],
 ["西侧商铺",[103.751,1.95,326.774],[96.515,1.67,320.963]],
 ["东侧院巷",[113.657,2.231,281.567],[144.773,1.78,282.112]],
 ["住宅楼前",[138.946,2.126,334.01],[172.762,2.006,337.132]],
 ["永安路灯",[105.733,1.928,280.357],[104.973,2.335,318.947]],
 ["东院俯瞰",[180.188,129.152,338.868],[180,0,317]],
 ["西院俯瞰",[30.367,131.295,334.656],[36.137,0,317.26]],
 ["街角西望",[80.665,2.42,386.839],[35.147,1.56,386.023]],
 ["街角东望",[112.491,2.337,386.291],[158.724,1.699,383.653]],
 ["街巷车棚",[192.327,2.321,305.727],[213.447,1.94,305.916]],
 ["西院小街",[79.363,2.132,295.287],[79.574,1.91,337.137]],
 ["柳根街远望",[102.043,59.04,468],[100.156,0,373.99]],
 ["东支巷南行",[246.932,2.052,266.62],[247.392,1.77,335.65]],
 ["西侧运动场",[-23,127,351],[-23,0,319]],
 ["场边跑道",[37.06,1.982,318.656],[-19.3,1.53,321.44]]
].map(([label,eye,target])=>({name:'永安南口 · '+label,eye:view(eye),target:view(target),
 keywords:'柳根西街 永安北路 '+label,address:'永安北路南口 · 道路和楼排按底图，场地和街具为推测'}));

// The mapped middle-school-yard is open paving. Keep the field open;
// the short track, nets and table positions are neighbourhood-scale estimates.
function athletics(site,{surface,mark}){
 const {box}=site,a=-.068,cs=Math.cos(a),sn=Math.sin(a);
 const at=(u,v)=>[-20+u*cs+v*sn,322-u*sn+v*cs];
 const block=(col,u,y,v,w,h,d)=>{
  const [x,z]=at(u,v);box(col,x,y,z,w,h,d,a);
 };
 const loop=r=>Array.from({length:66},(_,i)=>{
  const t=Math.PI*((i%33)/32-.5),side=i<33?1:-1;
  return at(side*(38+r*Math.cos(t)),side*r*Math.sin(t));
 });
 mark('track',-20,322,116,40,a);
 surface.polygon(loop(20),'#ad5241',.198,'paving');
 surface.polygon(loop(15.6),'#537d63',.209,'paving');
 for(let k=0;k<=4;k++){
  const p=loop(15.6+k*1.084);
  for(let i=0;i<p.length;i++)surface.strip(p[i],p[(i+1)%p.length],.071,'#f4ead5',.223,'paving');
 }
 for(const k of [-1,1])block('#f8efdd',k*34,.227,k*17.777,.124,.021,4.354);
 // Doubles and singles sidelines, service boxes, net tape and weighted feet.
 for(const u of [-31,-9,13])for(const z of [-6.642,6.642]){
  block('#447074',u,.223,z,15.6,.018,8.22);
  for(const k of [-1,1]){
   for(const d of [2.59,3.05])block('#f6eee0',u,.245,z+k*d,13.4,.017,.056);
   for(const x of [1.98,5.94,6.7])block('#f6eee0',u+k*x,.245,z,.055,.017,6.1);
   block('#f6eee0',u+k*4.34,.245,z,4.72,.017,.06);
   block('#464b4a',u,.327,z+k*3.101,.48,.169,.414);
   block('#e5a446',u,1.02,z+k*3.101,.074,1.56,.074);
  }
  for(let i=0;i<9;i++)block('#484941',u,1.023+i*.091,z,.019,.018,6.18);
  for(let j=-16;j<=16;j++)block('#484941',u,1.382,z+j*.184,.021,.747,.017);
  block('#f1ebdc',u,1.762,z,.054,.059,6.254);
 }
 for(const u of [30,39])for(const z of [-7,0,7]){
  block('#236581',u,.934,z,2.74,.068,1.525);
  for(const k of [-1,1]){
   block('#38595f',u+k*.9,.563,z,.174,.711,1.012);
   block('#e1e6d8',u,.975,z+k*.744,2.74,.013,.023);
   block('#e1e6d8',u+k*1.35,.975,z,.024,.013,1.52);
  }
  block('#e1e6d8',u,.975,z,2.74,.012,.016);
  block('#364042',u,1.045,z,.027,.153,1.79);
  block('#ece7d6',u,1.125,z,.038,.016,1.79);
 }
}

export function fillYonganSouth(site,tools){
 const {box,part}=site,{surface,garden,seat,pole,bin,cycleRack,bays,mark,pad}=tools;
 const lanes=[],turn=Math.PI/2,axis=v=>104.10+(397.75-v)*.009414;
 const main=u=>397.75-(u-104.1)*(u<104.1?.01959:.01903);
 const ground=(l,r,n,b,color='#aaa99e',y=.165,kind='paving')=>
  pad(clearanceRect((l+r)/2,(n+b)/2,r-l,b-n),color,y,kind);
 for(const [a,b,w] of [
  [[axis(253.77),253.77],[104.1,397.75],10.821],
  [[-10,main(-10)],[235,main(235)],11.543],
  [[241,253],[236.9,393],11.36],[[246.33,253],[249.56,394.98],10.7]
 ])surface.strip(a,b,w,'#918f85',.093,'asphalt');
 ground(-91,-10.4,264,360.61);
 ground(-10.4,95.6,255.26,386.22);
 ground(113.1,234.15,254.52,386.26);
 for(const k of [-1,1]){
  const x=(v,t)=>axis(v)+k*t,n=253.772,end=392.872;
  pad([[x(n,3.545),n],[x(n,11.18),n],[x(end,11.18),end],[x(end,3.545),end]],'#b9b8ae',.216,'paving');
  surface.strip([x(n,4.012),n],[x(end,4.012),end],.172,'#877862',.225,'paving');
  for(let v=n+.642;v<end-.634;v+=1.285)box('#a8a298',x(v,3.675),.167,v,.17,.182,1.268,-.00941);
  for(const v of [263,291,315,344,366,385]){
   pole(x(v,5.857),v,4.623);
   bin(x(v,5.944),v+1.361);
   const u=x(v+2.88,3.854);
   box('#515c59',u,.226,v+2.88,.274,.047,.778);
   for(let j=-4;j<=4;j++)box('#303938',u,.255,v+2.88+j*.079,.211,.018,.038);
  }
  for(const v of [273.516,297.361,322.117,349.409,374.672]){
   garden(x(v,5.926),v,4.173,1.164,1,turn);
  }
  lanes.push([[x(254,4.61),254],[x(392,4.61),392]]);
 }
 // The north side of 柳根西街 has a two-way walk and gaps between
 // low yellow/black parking rails. Leave the junction and driveways open.
 for(const [l,r] of [[-10.4,100.52],[107.79,234.15]]){
  const band=(n,b,col,y)=>pad([[l,main(l)-n],[r,main(r)-n],[r,main(r)-b],[l,main(l)-b]],col,y,'paving');
  band(4.585,14.796,'#bcb9ad',.211);
  band(5.554,5.892,'#c6ab71',.229);
  band(8.714,8.883,'#837f71',.228);
  for(let u=l+.652;u<r-.646;u+=1.31)box('#aaa497',u,.17,main(u)-4.727,1.297,.207,.194,.019);
  lanes.push([[l,main(l)-7.222],[r,main(r)-7.222]]);
 }
 for(const x of [3,21,55,69,87,121,137,166,189,217]){
  const z=main(x)-9.818;
  mark('rail',x,z,8.34,.253,.019);
  for(let j=-4;j<=4;j++){
   const u=x+j,v=main(u)-9.818;
   box(j%2?'#dfab34':'#3d413f',u,.973,v,1.004,.094,.098,.019);
   box('#484841',u,.491,v,1.004,.065,.062,.019);
   box('#41423b',u,.6,v,.063,.768,.066,.019);
   if(!(j%2))box('#e4ad30',u,.817,v,.071,.256,.077,.019);
  }
  garden(x,z-2.108,7.918,2.436,2,.019);
  pole(x+4.944,z-1.31,5.089);
  bin(x-4.913,z-1.205);
 }
 for(const x of [98.634,109.811]){
  mark('street-sign',x,389.98,2.653,.239);
  part('stem','#677070',x,1.783,389.98,.117,3.256,.117);
  box('#e3ebd9',x,3.35,389.98,2.632,.669,.099);
  for(const k of [-1,1])site.sign('永安北路',x,3.353,389.98+k*.056,2.555,.596,k>0?0:Math.PI,'#26648d','#fffcf0');
 }

 // Follow the four narrow, oblique gaps in the existing east-side roofs.
 for(const [i,z] of [257.65,281.59,304.95,331.127].entries()){
  const row=u=>z+(u-155)*.016245;
  const line=[[110.68,row(110.68)],[232.03,row(232.03)]];
  surface.strip(...line,4.152,'#8c8f87',.189,'asphalt');
  lanes.push(line);
  for(const [j,u] of [130,149,168,184].entries()){
   const v=row(u),side=(j+i)%2?1:-1;
   garden(u,v+side*3.516,j===3?9:12.3,1.665,2,-.01624);
   if((j+i)%3===0)cycleRack(u,v-side*3.532,6);
   else seat(u,v-side*3.602);
   if(j===3)bin(u+4,v-side*3.566);
   pole(u-6.83,v+side*3.52,3.756);
  }
 }
 for(const z of [269.23,292.812,317.082,347.01]){
  garden(116.372,z,10.931,2.566,2,turn);
  cycleRack(113.27,z,6,turn);
  seat(114.327,z+4.821);
 }
 const through=(x,n,b)=>{
  lanes.push([[x,n],[x,b]]);
  surface.strip([x,n],[x,b],4.665,'#858882',.187,'asphalt');
 };
 through(200.262,255,361);through(231.175,255,361);
 // Two cycle sheds with individual parking lines, a rear rail and lights.
 for(const z of [300.385,310.874]){
  const x=215.714;
  cycleRack(x,z,15);
  for(const i of [-1,1]){
   const p=x+i*8.481;
   mark('cycle-shed',p,z,.332,3.35);
   for(const k of [-1,1]){
    box('#6a736f',p,1.422,z+k*1.313,.103,2.483,.103);
    box('#a29f90',p,.311,z+k*1.313,.253,.301,.252);
   }
   box('#495558',p,2.654,z,.095,.12,3.363);
   box('#354949',x,2.672,z+i*1.605,17.228,.11,.119);
   part('lantern','#ffe9bd',x+i*4,2.584,z,2.51,.087,.23);
  }
  box('#537376',x,2.764,z,17.256,.112,3.441);
  for(let j=-23;j<=23;j++)box('#769295',x+j*.37,2.832,z,.031,.044,3.404);
  for(const h of [.592,1.136])box('#495856',x,h,z-1.313,17.018,.058,.054);
  box('#e1e0cc',x,2.505,z+1.662,3.121,.381,.116);
  site.sign('非机动车停放处',x,2.505,z+1.73,3.07,.358,0,'#366261','#fff4df');
 }
 for(const z of [265.4,275.4,289.64,321.7,350.96]){
  bays(215.8,z,7);
  for(const x of [204.18,227.665]){
   garden(x,z,6.817,1.944,2,turn);
   pole(x,z-4.18,4.329);
   if(z!==321.7&&z!==265.4&&z!==275.4)seat(x,z+4.748);
  }
 }
 for(const z of [270.3,294.789,338.788,357.05]){
  for(const x of [209.852,222.806])garden(x,z,8.663,2.384,2);
  bin(215.343,z);seat(217.076,z);
 }
 for(const z of [269.36,292.944,317.81])garden(194.351,z,10.617,3.622,3,turn);
 for(const u of [131.55,148.83,165.975]){
  garden(u,362.322,13.912,2.481,3);
  bays(u,378.612,5);cycleRack(u,367.229,7);
  pole(u+6.75,367.211,4.296);
 }
 for(const u of [187.416,206.234,225.324])cycleRack(u,381.109,8);
 through(79.46,255.34,382.512);
 for(const z of [273.21,297.85,321.78,346.55,370.717]){
  garden(84.152,z,13.323,2.532,3,turn);
  pole(84.203,z+7.51,4.101);bin(84.26,z-7.71);
  cycleRack(74.519,z,8,turn);
  seat(74.481,z+6.653);
 }
 garden(64.058,259.415,14.872,2.911,3);
 for(const z of [266.728,282.232,364.662,378.829])bays(63.065,z,4);
 for(const x of [43.669,51.948])garden(x,371.484,19.124,2.923,4,turn);
 for(const x of [-74,-51,-28,-5,18,40]){
  const z=291.942+.044*x;
  garden(x,z,15.421,2.999,3,-.044);
  bin(x+8.683,z);pole(x-8.623,z,4.168);
  cycleRack(x,z-4.571,8);
  garden(x===40?37:x,351.181+x*.062,15.866,2.554,3,-.062);
 }
 for(const z of [304,315,326,337,348]){
  garden(43.031,z,7.74,2.143,2,turn);
  seat(41.184,z);
  garden(-85.177,z,7.533,3.719,2,turn);
 }
 athletics(site,tools);
 return lanes;
}
