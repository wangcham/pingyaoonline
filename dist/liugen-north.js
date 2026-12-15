import {createLiugenRowKit,liugenWestPoint} from './liugen-west.js';
import {addKerbsideCars} from './kerbside-cars.js';

const [cx,cz]=liugenWestPoint(0,0),c=Math.cos(.18),s=Math.sin(.18);
const local=([x,z])=>[(x-cx)*c-(z-cz)*s,(x-cx)*s+(z-cz)*c];
export const hopSquares=[0,0,0,-1,1,0,-1,1,0].map((dx,i)=>{
 const row=[0,1,2,3,3,4,5,5,6][i];
 return {u:43.82+dx*.495,v:-99.35-row*.996,row};
});
export const liugenNorthStops=[
 ["北部住宅全景",[38.6,135,-115],[38,0.31,-132]],
 ["北排树影",[4.73,2.23,-164.61],[70,2.18,-164.24]],
 ["北排单元门",[33.56,2.19,-164.36],[33.57,1.99,-173.18]],
 ["北侧晾衣架",[46.7,2.14,-164.25],[48.92,1.61,-157.09]],
 ["窄巷东口",[95.96,2.14,-162.3],[93.7,1.93,-126.48]],
 ["西巷尽头",[-42.93,2.19,-130.37],[17.3,2.13,-130.4]],
 ["西巷窗下",[-7.97,2.12,-130.4],[-7.95,2.12,-141.5]],
 ["转角花坛",[27.57,2.25,-126.1],[21.5,2.2,-137]],
 ["东西横巷夜景",[33.72,2.15,-120.54],[122,2.28,-120.47]],
 ["东排近景",[61.67,2.16,-120.57],[61.67,3.96,-132.85]],
 ["游乐园全景",[42,31.83,-104.22],[42.16,0.7,-105.22]],
 ["滑梯边",[48.93,2.05,-105.54],[36.77,1.79,-110.38]],
 ["跳房子",[43.82,2.19,-97.16],[43.82,0.378,-101.45]],
 ["院边跷跷板",[52.34,2.08,-106.42],[49.79,1.17,-110.53]],
 ["西南单元门",[-1.96,2.14,-92.88],[-1.96,2.01,-104.26]],
 ["西巷连通处",[-27.02,2.21,-77.13],[-27.03,2.28,-97.1]],
 ["东楼前花园",[60.91,2.17,-77.37],[118,2.46,-84.5]],
 ["东楼门厅",[94.96,2.25,-85.1],[94.97,2.15,-92.09]],
 ["灯下归途",[58.66,2.34,-99.3],[58.3,2.18,-119]],
 ["北区回望",[-38.67,70,-81.2],[42,1.9,-136.6]]
].map(([title,eye,target],i)=>{
 const world=([u,y,v])=>{const [x,z]=liugenWestPoint(u,v);return [x,y,z];};
 return {name:'柳根花园 · '+title,eye:world(eye),target:world(target),id:'liugen-north-'+i,
  keywords:'柳根花园 北排 院落 滑梯 跳房子 晾晒架 单元门 '+title,address:'环道以北五栋住宅 · 依图幅轮廓定位，楼色、单元门、游乐设施与晾晒位置均为估绘'};
});
export function isLiugenNorthRow(b){
 const [x,z]=local([b.x,b.z]);
 return b.type==='residential'&&b.frame==='overview'&&b.angle===.18&&x>-10&&x<102&&z<-91&&z>-190;
}
export function insideLiugenNorth(ring){
 return ring.some(p=>{
  const [u,v]=local(p);
  return u>-51&&u<129&&v<-78&&v>-209&&(v>-141||u>-37)&&(v>-157||u>-7);
 });
}

export function addLiugenNorth(site,survey,ground,distant,buildings){
 const {part,box,slab,rows,fixtures,cars,roads,walks,record,road,bed,seat,lamp,bin,shelter,parked,connectRows}=createLiugenRowKit(site,ground,distant);
 // Follow the five parallel roofs. At the NW pinch point the west lane
 // doglegs south of the gable, keeping the short approach to each stair open.
 slab(13.7,-119.8,129.5,84.4,'#999b91',.298,'courtyard');
 slab(95.9,-103,65,50.5,'#929a8c',.299,'courtyard');
 slab(45.86,-182.7,99.4,43.2,'#979c8f',.297,'courtyard');
 slab(85.8,-145,23.61,38.61,'#8e9884',.301,'courtyard');
 slab(-9,-150,56,30,'#989b8f',.302,'courtyard');
 road(-4.3,-164.32,92.66,-164.32,4.17,.344);
 road(92.66,-164.32,96,-157.4,3.964,.345);
 road(96,-157.4,96,-120.54,4.091,.346);
 road(-47,-130.37,27.67,-130.37,4.267,.347);
 road(27.67,-130.37,30.69,-120.54,4.251,.348);
 road(30.69,-120.54,126.5,-120.54,4.765,.35);
 road(-47,-130.37,-47,-92.9,4.688,.349);
 road(-49,-92.9,59,-92.9,4.53,.351);
 road(-27,-92.9,-27,-75.75,3.87,.352);
 const [ax,az]=local(survey.lanes.find(l=>l.width===5&&l.points.length===2&&local(l.points[0])[0]>50).points[0]);
 road(ax,-120.54,ax,az,5,.354);
 function drying(x,z,i){
  record('drying',x,z,6.84,2.11);
  slab(x,z,7.04,2.67,'#a2a293',.326);
  for(const k of [-1,1]){
   const u=x+k*3.18;
   part('stem','#718083',u,1.516,z,.105,2.38,.105);
   box('#929486',u,.485,z,.451,.281,.467);
   box('#65777a',u,2.585,z,.089,.087,1.81);
   box('#96a6a4',x,2.61,z+k*.739,6.535,.065,.071);
  }
  for(let j=0;j<3;j++){
   const u=x+1.924*(j-1),v=z+(j===1?-.739:.739);
   const t=['#ac7166','#e0d3bb','#577b83','#94a3a9'][(i+j)%4];
   box(t,u,1.957,v,1.666,1.43,.096);
   box(t,u,2.271,v+.083,1.664,.74,.081);
   for(const k of [-1,1]){
    box('#e2c8a7',u+.656*k,2.66,v+.05,.054,.195,.125);
    box('#e2d8bc',u,1.397+.087*k,v,1.667,.024,.105);
   }
  }
 }
 connectRows(survey,buildings,[-164.32,-130.37,-120.54,-92.9,-77.3],[1,4],({i,j,n,x,step,key,mid})=>{
  if(i===0){
   bed(x,-197.61,step-1.352,5.97,key+110);
   if(j%2)lamp(x,-201.86);else seat(x,-201.86);
  }
  if(i===2){
   if(j===1||j===3)drying(x,-156.81,key);
   else bed(x,-156.83,step-1.8,6.03,key+103);
  }
  if(i===3){
   if(j%2===0)parked(x,-126.24,key);
   if(j===2||j===4)bed(x,-87.36,step-1.86,4.69,key+13);
   if(j===3||j===5)shelter(x,-87.34,key);
  }
  if(i===4){
   if(j===0||j===3)shelter(x,-115.13,key);
   else if(j===2)parked(x,-115.11,key);
   else bed(x,-115.2,step-1.91,4.69,key+33);
  }
  if(j===n-1)return;
  const z=[-168.99,-136.46,-127.29,-99.48,-86.23][i];
  bed(mid,z,step-3.665,[3.04,4.055,4.69,3.871,5.63][i],key+215);
  const edge=z+[0,3.01,3.44,3.317,4.346][i];
  if(!i){
   if(j===0||j===4)bin(mid,-166.99);
   else lamp(mid,-166.97);
  }else{
   if(j===0||j===n-2)bin(mid-1.91,edge);
   else seat(mid-1.633,edge);
   lamp(mid+2.243,edge);
  }
 });
 for(const [i,x] of [32.5,43.1,52.47].entries()){
  bed(x,-87.32,i===2?6.343:8.016,6.35,320+i);
 }
 for(const x of [-42.94,-36.08])bed(x,-84.33,4.31,8.59,341);
 for(const [i,z] of [-188,-178,-170.33].entries())bed(-.21,z,7.5,6.332,358+i);
 for(const [i,x] of [79.8,89.44].entries()){
  bed(x,-170.11,7.54,5.347,360+i);
  if(i===0)bed(x,-182.9,7.52,12.348,368);
 }
 // The two roof grids meet at an angle. Keep the sitting area west of
 // the neighbouring lane, with open paths through both planted strips.
 slab(114,-140.85,31.51,35.8,'#819066',.308,'ground');
 slab(113.83,-141.33,31.84,3.413,'#b9af98',.32);
 slab(113.37,-140.21,3.969,39.51,'#b6ae9b',.322);
 slab(113.37,-141.6,13.45,10.84,'#a5947e',.324);
 slab(113.37,-141.6,12.74,10.13,'#b7ac94',.326);
 for(const [i,x] of [103.57,123.46].entries()){
  for(const [j,z] of [-153.35,-147.28,-135.25,-128.36].entries()){
   bed(x,z,7.655,5.177,400+i*13+j);
  }
  seat(x,-143.755);bin(x,-138.865);
  for(const z of [-150.25,-133.23])lamp(x+(i?-4.859:4.859),z);
 }
 for(const k of [-1,1]){
  const x=113.37+k*4.063;
  for(const z of [-145.62,-137.46])seat(x,z);
  bed(x,-154.884,2.856,5.732,421+k);
  bed(x,-128.404,2.856,6.653,425+k);
 }
 // Low stone exercise posts on two sides of the square.
 for(const side of [-1,1])for(let j=-2;j<=2;j++){
  const u=113.37+side*3.919+j*.689,v=-142.98+.184*(j%2);
  record('step',u,v,.51,.51);
  const h=[.12,.215,.308,.214,.134][j+2];
  part('stem','#867e6d',u,.326+h/2,v,.484,h,.484);
  part('stem','#c3b99f',u,.35+h,v,.486,.057,.486);
 }
 // An open play yard in the larger south-facing gap. The play surface is
 // flush with both paths. Keep a continuous walking strip down its centre.
 slab(42.15,-106.55,26.79,21.4,'#b1a590',.319);
 slab(42.15,-106.55,21.17,17.26,'#568581',.34);
 slab(42.15,-106.55,20.87,16.922,'#78a098',.345);
 for(const x of [35.1,50.29]){
  bed(x,-116.28,5.327,2.095,375+Math.round(x));
  seat(x,-96.61);
  lamp(x-2.44,-96.61);
 }
 for(const [i,z] of [-112,-104,-98.6].entries()){
  for(const x of [29.15,54.47])bed(x,z,2.616,i===0?6.81:3.772,390+i);
 }
 bin(29.49,-107.16);bin(54.33,-107.26);
 // Short covered landing, access steps and a two-colour slide with rails.
 const x=36.62,z=-110.61,red='#b85039',yellow='#efb751',blue='#39637a';
 record('slide',x,z+.81,3.8,7.38);
 slab(x,z+.68,6.915,8.6,'#c97f5d',.353);
 for(const k of [-1,1]){
  for(const t of [-1,1])part('stem',blue,x+k*.807,2.016,z+t*.745,.137,3.28,.137);
  box(yellow,x+k*.83,2.857,z,.094,.124,1.57);
  for(let j=-2;j<=2;j++)part('stem',red,x+k*.83,2.407,z+.266*j,.058,.815,.058);
  box(red,x+.647*k,1.435,z+2.263,.138,.319,3.466,0,.452);
  box(red,x+.647*k,.712,z+4.021,.134,.304,.61);
  box(blue,x+.624*k,2.011,z-1.672,.082,.079,2.588,0,-.679);
 }
 box(yellow,x,1.952,z,1.78,.18,1.64);
 part('roof',red,x,3.657,z,2.54,1.28,2.43);
 box(yellow,x,1.295,z+2.263,1.248,.097,3.465,0,.452);
 box(yellow,x,.54,z+4.021,1.252,.122,.61);
 for(let j=0;j<6;j++){
  const y=.52+j*.259,v=z-2.53+j*.316;
  box(j%2?red:yellow,x,y,v,1.29,.112,.338);
  for(const k of [-1,1])part('stem',blue,x+k*.624,y+.44,v,.058,.88,.058);
 }
 for(const [i,v] of [-111.65,-108.48].entries()){
  const u=48.96;
  record('seesaw',u,v,4.553,1.78);
  slab(u,v,5.834,2.805,'#d3a053',.355);
  for(const k of [-1,1]){
   box(blue,u,.708,v+k*.249,.394,.695,.143);
   box(i?red:blue,u+1.691*k,1.04,v,.564,.134,.485);
   part('stem',blue,u+1.31*k,1.25,v,.071,.495,.072);
   box(blue,u+1.31*k,1.496,v,.083,.078,.51);
  }
  box(i?blue:red,u,.906,v,3.835,.187,.276);
 }
 // Inlaid, seven-segment digits, with double landing squares at 4/5 and 7/8.
 for(const [i,{u,v}] of hopSquares.entries()){
  slab(u,v,.983,.982,'#ece7d6',.356);
  slab(u,v,.905,.904,[red,blue,'#c28a37'][i%3],.361);
  for(const j of ['12','01346','01236','1256','02356','023456','012','0123456','012356'][i]){
   const [a,b]=[[0,-2],[1,-1],[1,1],[0,2],[-1,1],[-1,-1],[0,0]][j];
   slab(u+a*.131,v+b*.13,a?.048:.287,a?.273:.052,'#f8f3df',.366);
  }
 }
 for(const [u,v] of [[11,-165.77],[54,-165.77],[-13,-128.91],[67,-119.02],[92,-119.02],[-29,-94.48],[16,-94.48],[52,-94.48]]){
  box('#515c59',u,.358,v,.774,.023,.443);
  for(let i=-3;i<=3;i++)box('#a19c8b',u+i*.093,.378,v,.042,.024,.352);
 }
 const meshes=addKerbsideCars(site.root,cars,.355);
 for(const m of meshes)m.userData.liugenNorthCar=true;
 return {rows,roads,walks,fixtures,cars};
}
