import {liugenRowFrame,createLiugenRowKit} from './liugen-west.js';
import {addKerbsideCars} from './kerbside-cars.js';

const frame=liugenRowFrame(.64);
export const liugenEdgePoint=frame.world;
export const liugenEdgeStops=[
 ["北缘街坊全景",[71,154,-142],[71,0,-167]],
 ["斜楼朝阳面",[-10.83,2.19,-149.83],[31,2.07,-154]],
 ["西端单元门",[7.34,2.23,-150.39],[7.31,2.16,-160.6]],
 ["两楼转角",[33.42,2.21,-152.45],[33.58,2.13,-160.66]],
 ["窄巷回望",[66.25,2.18,-156.67],[46.01,2.54,-157.19]],
 ["东墙外小巷",[69.68,2.22,-148.87],[69.73,2.12,-182.3]],
 ["楼前小院",[3.44,31.28,-131.56],[5.52,0,-133.24]],
 ["院口东望",[-12.77,2.19,-130.18],[8,1.88,-132.47]],
 ["巷口夜灯",[21.52,2.15,-150.65],[-15.9,2.03,-150.2]],
 ["斜楼北侧",[34.67,42,-193.14],[35,0,-190.33]],
 ["后巷东望",[-10.44,2.19,-189.62],[66.97,2.26,-189.66]],
 ["车棚与树池",[45.4,2.12,-189.69],[42.4,1.63,-184.68]],
 ["北缘长路",[69.84,2.24,-200.57],[-52,2.18,-200.56]],
 ["北绿带",[24.64,2.16,-200.71],[41.23,2,-205.89]],
 ["东侧三角地",[124,71,-170.98],[121,0,-172]],
 ["东院入口",[70.39,2.2,-181.76],[111.65,1.9,-181.71]],
 ["东院步道",[107.28,2.25,-181.88],[125,2.07,-165.43]],
 ["东端回望",[153.49,2.23,-166.73],[100.74,2.12,-185.46]],
 ["北侧灯下",[13.46,2.2,-189.78],[66.65,2.14,-188.83]],
 ["院落与主街",[140,82,-94.7],[63,0.7,-165.45]]
].map(([title,eye,target],i)=>{
 const world=([x,y,z])=>{const [a,b]=frame.world(x,z);return [a,y,b];};
 return {name:'柳根花园 · '+title,eye:world(eye),target:world(target),id:'liugen-edge-'+i,
  keywords:'柳根花园 北缘 斜楼 绿带 东院 步道 '+title,address:'柳根花园北缘 · 屋顶与边界据图幅，绿带、楼院和设施按空间估绘'};
});
export function isLiugenEdgeRow(b){
 return b.frame==='overview'&&b.type==='residential'&&b.angle===frame.yaw;
}
export function insideLiugenEdge(ring){
 return ring.some(p=>{
  const [x,z]=frame.local(p);
  return x>-10&&x<180&&z>-216&&(x<25?z<-107:z<-157);
 });
}

export function addLiugenEdge(site,survey,ground,distant,buildings){
 const {box,part,slab,rows,roads,walks,fixtures,cars,record,road,bed,seat,lamp,bin,shelter,parked,facade,gable,toSite}=createLiugenRowKit(site,ground,distant,frame);
 const fill=(points,t,y,kind='ground')=>ground.polygon(points.map(p=>toSite(...p)),t,y,kind);
 // Trace the outside edge of the quarter and stop short of the public road.
 const boundary=survey.boundary.map(frame.local),[nw,north,ne]=boundary;
 const top=x=>nw[1]+(north[1]-nw[1])*(x-nw[0])/(north[0]-nw[0]);
 const edge=x=>north[1]+(ne[1]-north[1])*(x-north[0])/(ne[0]-north[0]);
 fill([[-11.94,top(-11.94)],north,ne,[185,-122],[153,-134],[91,-166],[71,-146],[-10,-156]],'#789452',.281);
 fill([[-12.46,-202.67],[71.36,-202.67],[71.36,-147.35],[39,-158.56],[27,-140.37],
  [16.11,-137.79],[-.17,-103.96],[-16.9,-114.87],[-12.43,-161.34]],'#97998c',.297,'courtyard');
 // Two separate approaches fit the narrow gap by the corner of C04-09-3.
 // A through road here would cross the gable and the intercom at the fourth bay.
 road(-12.88,-150.58,30.23,-150.58,3.813,.345);
 road(30.21,-150.58,33.55,-154.66,2.213,.346);
 road(46.47,-156.81,69.72,-156.81,2.15,.344);
 road(69.07,-200.51,69.07,-149.18,2.777,.348);
 road(-12.76,-200.52,69.72,-200.52,3.969,.344);
 road(-12.64,-189.68,69.72,-189.68,4.401,.345);
 road(-13.71,-130.27,12.15,-130.27,3.74,.343);
 road(4.91,-150.58,4.91,-130.27,3,.347);
 road(12.15,-130.27,15.73,-137.64,3.716,.346);
 road(-1.07,-130.27,-1.07,-104.68,3.592,.349);
 const t=buildings[0],[u,v]=frame.local([t.x,t.z]);
 // Five entrances keep the central steps to the west of the pinch point.
 const n=5,front=v+t.d/2,back=v-t.d/2;
 const row={id:t.id.slice(survey.id.length+1),u,v,front,back,doors:[]};
 rows.push(row);facade(t,u,v,n,1);gable(t,u,v,true,1);
 slab(u,back-1.225,t.w+.46,2.488,'#a9a999',.316);
 slab(u,front+1.16,t.w+.45,2.31,'#aba596',.317);
 for(let j=0;j<n;j++){
  const x=u+t.w*((j+.5)/n-.5),lane=j<2?-150.58:j===2?-154.66:-156.81;
  const width=j===2?1.968:2.509,len=lane-front-1.816;
  const p=[x,front+2.08,x,lane];
  row.doors.push(p);walks.push(p);
  slab(x,lane-len/2,width,len,'#bfb8a4',.329);
  for(const side of [-1,1])slab(x+side*(width/2-.084),lane-len/2,.083,len,'#868577',.332);
 }
 for(const [i,x] of [1.37,13.86,26.87].entries()){
  bed(x,-155.49,i===2?7.207:i?8.928:6.791,3.655,27+i);
  if(i===0)bin(x,-152.997);else seat(x-1.99,-152.993);
  lamp(x+2.3,-153.01);
 }
 bed(54.728,-153.87,6.184,2.26,26,false);
 lamp(50.62,-154.22);bin(60.72,-153.95);
 // Rear drive. Drains and parallel parking are recessed between tree boxes.
 for(const [j,x] of [-5.31,4.58,14.96,25.44,35.921,46.39,56.87,64.24].entries()){
  if(j===2||j===5)shelter(x,-184.44,j);
  else if(j%3===0)parked(x,-184.44,j);
  else bed(x,-184.32,j===7?4.972:8.274,4.48,78+j);
  if(j===0||j===4||j===6)parked(x,-195.09,j+7);
  else bed(x,-195.29,j===7?4.797:7.929,4.636,93+j);
  if(j%2)lamp(x,-198.107);
  else seat(x,-198.084);
 }
 for(let j=0;j<11;j++){
  const x=-7.288+j*7.102,z=-188.11;
  box('#535955',x,.36,z,.817,.028,.417);
  for(let k=-3;k<=3;k++)box('#9d9f94',x+k*.096,.381,z,.038,.024,.306);
 }
 // Small shaded court at the bend. A pierced screen leaves the two lanes open.
 for(const [i,[x,z,w,d]] of [
  [-5.84,-141.24,7.235,9.711],[-6.06,-119.11,4.724,10.76],[3.819,-124.185,3.218,3.633],
  [10.62,-144.39,6.331,5.38],[21.74,-144.42,10.34,5.17],
  [25.12,-138.39,5.14,2.674],[9.382,-135.7,3.6,3.825]
 ].entries())bed(x,z,w,d,i+83);
 for(const [x,z] of [[-6.05,-135.09],[10.25,-140.83],[6.17,-127.17]])seat(x,z);
 bin(1.73,-134.42);lamp(-3.91,-134.3);lamp(3.53,-127.28);lamp(1.83,-146.81);
 const grey='#737975',cap='#535f61',stone='#b3ae9f';
 function screen(x,z){
  record('screen',x,z,8.913,.745);
  // Short courses avoid a diagonal bounding box across the public walk.
  for(let j=-4;j<=4;j++){
   box(grey,x+j*.962,.628,z,.964,.641,.47);
   box(stone,x+j*.968,.909,z,.97,.113,.517);
  }
  for(let j=-2;j<=2;j++){
   const u=x+j*2.088;
   box(grey,u,1.396,z,.441,2.178,.456);
   box(cap,u,2.487,z,.594,.114,.565);
   part('roof',cap,u,2.556,z,.622,.265,.64);
  }
  for(let i=0;i<4;i++){
   const u=x+(i-1.5)*2.088;
   for(let k=-2;k<=2;k++){
    box(grey,u+.273*k,1.587,z,.075,1.307,.141);
    box(grey,u,1.568+.235*k,z,1.711,.073,.155);
   }
   box(cap,u,2.214,z,1.845,.159,.509);
   part('roof',cap,u,2.282,z,1.741,.245,.574);
  }
 }
 screen(-5.66,-147.47);screen(21.74,-147.646);
 // Tree belt follows the two surveyed site edges, with a branching walk
 // inside it. Breaks in the low edging are aligned with access paths.
 for(let i=0;i<12;i++){
  const x=-5.37+i*10.82;
  bed(x,(top(x)-202.85)/2,9.05,Math.min(7.235,-204.49-top(x)),170+i);
 }
 road(69.72,-200.52,116.17,-200.52,3.891,.346);
 road(116.17,-200.52,159.37,-168.21,3.761,.347);
 road(69.72,-181.71,107.14,-181.71,3.33,.349);
 road(107.14,-181.71,157.13,-151.482,3.328,.35);
 road(107.14,-181.71,116.17,-200.52,3.26,.352);
 road(159.37,-168.21,157.13,-151.482,3.283,.353);
 road(157.13,-151.482,163.53,-122.86,3.61,.354);
 for(let i=0;i<5;i++){
  const x=124+i*10.588,z=edge(x)+6.163;
  bed(x,z,7.686,5.754,i+99);
 }
 for(const [i,[x,z,w,d]] of [
  [77.43,-191.27,8.144,10.84],[88.96,-191.27,9.042,10.84],[100.61,-191.27,8.685,10.84],
  [76.826,-177.184,7.88,3.688],[87.63,-177.96,7.328,3.017],
  [120.03,-188.43,4.994,4.673],[131.33,-182.18,5.024,4.774],[142.539,-174.04,5.238,4.386],
  [152.39,-164.63,5.811,5.819],
  [164.99,-145.89,5.42,8.86],[172.41,-146.07,8.354,8.637],[173.36,-158.27,7.708,9.614]
 ].entries())bed(x,z,w,d,220+i);
 for(const [i,x] of [77.51,88.67,100.29].entries()){
  seat(x,-184.834);lamp(x+2.47,-184.75);
  if(i!==1)bin(x-2.481,-184.724);
 }
 // Pairs of freestanding stretching bars, with contrasting end caps.
 function rails(x,z,i){
  const blue='#3b7183',gold='#e5b452';
  record('rails',x,z,4.63,3.89);
  slab(x,z,4.63,3.89,i%2?'#b08669':'#b99e71',.331);
  for(const k of [-1,1]){
   const v=z+k*.469;
   for(const s of [-1,1]){
    const u=x+s*1.416;
    part('stem',blue,u,1.003,v,.138,1.372,.138);
    part('stem',cap,u,.469,v,.262,.251,.262);
    part('globe',gold,u,1.709,v,.16,.139,.16);
   }
   box(gold,x,1.61,v,2.885,.083,.083);
  }
 }
 for(const [i,[x,z]] of [[115.64,-182.77],[125.58,-176.94],[135.88,-170.67],[145.12,-165.11]].entries()){
  rails(x,z,i);
  lamp(x+2.996,z+.243);
 }
 const meshes=addKerbsideCars(site.root,cars,.355);
 for(const m of meshes)m.userData.liugenEdgeCar=true;
 return {rows,roads,walks,fixtures,cars};
}
