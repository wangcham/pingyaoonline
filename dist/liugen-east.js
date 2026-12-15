import {createLiugenRowKit,liugenWestPoint} from './liugen-west.js';
import {addKerbsideCars} from './kerbside-cars.js';

const [cx,cz]=liugenWestPoint(0,0),c=Math.cos(.18),s=Math.sin(.18);
const local=([x,z])=>[(x-cx)*c-(z-cz)*s,(x-cx)*s+(z-cz)*c];
export const liugenEastStops=[
 ["花园东北三栋住宅",[57,125,-35],[56,0,-42]],
 ["花园北路东望",[-31.4,2.13,-42.09],[52,2.17,-42]],
 ["北楼花园",[7,26,-39],[8,1,-56]],
 ["北楼单元门",[6.78,2.18,-55.8],[6.73,1.97,-63.03]],
 ["绿篱深处",[12.33,2.08,-52.1],[7,2.14,-60]],
 ["环道北口",[5.45,2.14,-30],[5.47,1.34,-51]],
 ["东侧通巷",[59,2.17,-94],[62,2.08,-56]],
 ["连巷南弯",[61,2.19,-47],[69.5,1.8,-11]],
 ["东楼夜景",[64.5,2.18,-36],[118,2.6,-38]],
 ["东排楼前",[98.72,2.13,-36.34],[99,4.8,-48.4]],
 ["东排门廊",[85.99,2.13,-40.03],[86.16,1.812,-48.4]],
 ["两楼间车棚",[88,2.04,-36.6],[91,1.74,-32]],
 ["南排回看",[137,2.21,-4.1],[60,2.28,-4.6]],
 ["围栏外小路",[83.04,2.13,-3.68],[83.11,2.13,-9.71]],
 ["南排西山墙",[69.61,2.18,-14.87],[77,3.93,-19]],
 ["花架全景",[44.67,27.2,-14],[44.67,0.93,-22.83]],
 ["花架东口",[56.39,2.16,-21.4],[36.6,1.58,-21.3]],
 ["石桌",[47.07,2.11,-21.25],[42.8,1.08,-21.2]],
 ["东巷灯光",[34,2.19,-4.1],[81,2.18,-4.11]],
 ["晨练园与北楼",[72,72,32],[22,0,-36]]
].map(([title,eye,target],i)=>{
 const world=([u,y,v])=>{const [x,z]=liugenWestPoint(u,v);return [x,y,z];};
 return {name:'柳根花园 · '+title,eye:world(eye),target:world(target),id:'liugen-east-'+i,
  keywords:'柳根花园 东巷 北路 花架 石桌 单元门 '+title,address:'环道东北侧三栋住宅 · 按图幅轮廓布置，楼下花架、树种和单元细节为估绘'};
});
export function isLiugenEastRow(b){
 const [x,z]=local([b.x,b.z]);
 return b.type==='residential'&&b.frame==='overview'&&b.angle===.18&&x>0&&x<115&&z>-80&&z<-12;
}
export function insideLiugenEast(ring){
 return ring.some(p=>{
  const [u,v]=local(p);
  return u>-32.4&&u<139&&v<-1.3&&v>(u>48&&u<66?-105:-82);
 });
}

export function addLiugenEast(site,survey,ground,distant,buildings){
 const {part,box,slab,rows,fixtures,cars,roads,walks,record,road,bed,seat,lamp,bin,shelter,parked,facade,gable}=createLiugenRowKit(site,ground,distant);
 // Bridge the clipped portions of the overview trace. Keep the surveyed
 // north end and pass west of the two gables before turning to the fence.
 const approach=survey.lanes.find(l=>l.width===5&&l.points.length===2&&local(l.points[0])[0]>50);
 const [a,b]=local(approach.points[0]);
 slab(13.8,-57.5,92.3,39.9,'#96978b',.298,'courtyard');
 slab(97.8,-40.67,84.6,77.89,'#92978d',.297,'courtyard');
 slab(45,-21.88,28,40.09,'#96998b',.296,'courtyard');
 slab(11,-29.7,56.2,23.14,'#85945f',.294,'ground');
 slab(-24.55,-55.4,16.12,43.5,'#858f60',.299,'ground');
 slab(59,-86,13,38,'#9c9c8f',.301,'courtyard');
 road(-32.2,-42.03,61,-42.03,4.27,.342);
 road(-27,-75.75,-27,-41.94,3.87,.345);
 road(-33.1,-75.75,-27,-75.75,4.2,.343);
 road(61,-36.6,137.46,-36.6,4.34,.347);
 road(61,-77.3,126.9,-77.3,4.5,.346);
 road(31,-4.21,139.88,-4.21,3.76,.341);
 road(a,b,61,-72,5,.351);
 road(61,-72,61,-44,5,.352);
 road(61,-44,70,-10.4,5,.353);
 road(70,-10.4,70,-4.12,5,.354);
 // Footways from the north and east openings in the circular garden.
 road(5.55,-30.69,5.55,-42,3.12,.336);
 road(29.84,-6.35,34.52,-4.28,2.55,.338);
 for(const [x,z] of [[-18,-43.51],[14,-43.51],[38,-43.51],[59.2,-70],[59.2,-49],[79,-38.18],[104,-38.18],[129,-38.18],[72,-3],[112,-3]]){
  box('#4d5b57',x,.359,z,.845,.035,.5);
  for(let k=-3;k<=3;k++)box('#9c9e91',x+k*.102,.38,z,.043,.026,.425);
 }
 for(const [i,{tower:t,u,v}] of buildings.map(tower=>{
  const [u,v]=local([tower.x,tower.z]);
  return {tower,u,v};
 }).sort((a,b)=>a.v-b.v).entries()){
  const n=Math.round(t.w/11.5),step=t.w/n;
  const front=v+t.d/2,back=v-t.d/2,left=u-t.w/2,lane=[-42.03,-36.6,-4.21][i];
  const row={id:t.id.slice(survey.id.length+1),u,v,front,back,doors:[]};
  rows.push(row);
  facade(t,u,v,n,i);
  gable(t,u,v,i!==0,i);
  slab(u,front+1.36,t.w+.5,2.7,'#b6b19f',.324);
  slab(u,back-1.13,t.w+.5,2.27,'#a1a597',.322);
  for(let j=0;j<n;j++){
   const x=left+step*(j+.5),key=i*23+j,mid=x+step*.5;
   const path=[x,front+2.12,x,lane];
   row.doors.push(path);walks.push(path);
   const len=lane-front-3.97;
   slab(x,front+2.02+len/2,2.676,len,'#c0baaa',.33);
   for(const k of [-1,1])slab(x+1.231*k,front+2.02+len/2,.081,len,'#878779',.335);
   if(i){
    const z=i===1?-72.18:-32.16;
    if(j===1||j===n-1)shelter(x,z,key);
    else if(j%2===0)parked(x,z,key);
    else bed(x,z,step-1,3.456,key);
   }
   if(j===n-1)continue;
   const width=step-3.646;
   if(i===0){
    bed(mid,-56.7,width,6.48,key);
    bed(mid,-48.31,width,4.65,key+10,j%2===0);
    seat(mid-1.6,-52.478);
    lamp(mid+2.28,-52.46);
    if(j%2===0)bin(mid,-45.08);
   }else if(i===1){
    bed(mid,-43.35,width,4.125,key);
    if(j%2)bin(mid-1.6,-40.14);else seat(mid-1.54,-40.16);
    lamp(mid+2.37,-40.22);
   }else{
    bed(mid,-6.78,width-2.996,1.289,key,false);
    lamp(mid+3.36,-6.82);
    if(j===0||j===3)bin(mid-3.788,-6.82);
   }
  }
 }
 for(const [i,x] of [-23,-12,-1,12,23,34,45,55].entries()){
  bed(x,-36.8,i===7?5.3:i===6?7.31:8.87,4.53,i+73);
  if(i%2)seat(x,-33.7);else lamp(x,-33.63);
 }
 for(const [i,z] of [-69.37,-60.55,-50.46].entries()){
  bed(-30.93,z,2.65,7.7,102+i);
  bed(52.99,z,7.61,7.93,91+i);
 }
 // Align the path through the trellis with the breaks in all three hedges.
 slab(50.1,-23.22,2.21,33.6,'#bdbaa6',.341);
 for(const k of [-1,1])slab(50.1+k*.983,-23.22,.075,33.6,'#8c8776',.348);
 // Covered neighbourhood chess tables with stone stools, board markings,
 // a few pieces and grape clusters hanging from the edge of the pergola.
 const u=44.77,v=-21.28,wood='#815c3e',stone='#8c8a7d';
 record('arbour',u,v,15.6,7.81);
 slab(u,v,18.18,10.59,'#a08874',.324);
 slab(u,v,17.57,9.98,'#b6ac99',.328);
 for(const k of [-1,1]){
  const z=v+k*3.11;
  box(wood,u,3.268,z,15.53,.289,.295);
  for(let j=-2;j<=2;j++){
   const x=u+j*3.57;
   box(wood,x,1.815,z,.241,2.915,.241);
   box(stone,x,.594,z,.49,.535,.49);
   box('#ae8c66',x,3.041,z,.861,.207,.37);
  }
  for(let j=-9;j<=9;j++){
   const x=u+j*.789;
   part('foliage',j%3?'#5c7739':'#789345',x,3.53,z+.37*k,1.57,.64,1.03);
   if(j%3===0)for(let h=0;h<3;h++)part('globe','#714467',x+.053*h,3.224-h*.115,z+.46*k,.25-.062*h,.205,.212-.053*h);
  }
 }
 for(let j=-13;j<=13;j++)box('#966b49',u+j*.573,3.493,v,.143,.196,7.78);
 for(const side of [-1,1]){
  const x=u+side*3.57;
  part('stem',stone,x,.763,v,.53,.812,.53);
  box('#aba997',x,1.128,v,1.318,.149,1.398);
  for(let j=-4;j<=4;j++)for(const k of [-1,1])box('#574438',x+j*.119,1.208,v+k*.298,.009,.009,.48);
  for(let j=0;j<10;j++)box('#574438',x,1.209,v+(j-4.5)*.119,.968,.01,.009);
  for(let j=0;j<8;j++)part('stem',j%2?'#932f23':'#38372f',x+((j*5)%9-4)*.119,1.23,v+(j-3.5)*.119,.092,.039,.092);
  for(const k of [-1,1])for(const t of [-1,1]){
   const a=x+k*.61,b=v+t*1.256;
   part('stem',stone,a,.599,b,.357,.503,.357);
   part('stem','#b3ae9b',a,.82,b,.536,.119,.536);
  }
 }
 for(const [i,x] of [35.62,45.3,55.18].entries()){
  bed(x,-29.08,i===2?5.43:7.11,3.975,120+i);
  bed(x,-11.63,7.03,5.978,124+i);
  if(i===1)seat(x,-7.74);else lamp(x,-7.76);
 }
 for(const [i,z] of [-26.85,-16.2,-9.4].entries()){
  bed(59.73+i*1.775,z,3.054,i===0?6.254:4.834,155+i);
 }
 // Low shrubs around the curved edge avoid blocking the views of the loop.
 for(const [i,[x,z,w,d]] of [[-24.2,-28.22,9.7,4.1],[24.47,-28.62,9.8,4.48],[29.36,-22.48,5.3,4.02],[-28.86,-21.43,4.32,4.03]].entries()){
  bed(x,z,w,d,138+i,i%2===0);
 }
 bin(55.21,-18.03);bin(33.3,-24.24);lamp(33.51,-18.04);lamp(55.4,-24.5);
 const meshes=addKerbsideCars(site.root,cars,.355);
 for(const m of meshes)m.userData.liugenEastCar=true;
 return {rows,roads,walks,fixtures,cars};
}
