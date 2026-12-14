import * as T from 'three';
import {mapData} from './map-data.js';
import {shunchengIsland} from './shuncheng-island.js';
import {tiansenSurvey,tiansenImagePoint,worldToSite,siteToWorld,tiansenEastStops} from './west-sites-data.js';
import {tiansenRetailFronts,tiansenShopDoor,tiansenFlowerSteps} from './tiansen-life-data.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {createUrbanBatch} from './urban-batch.js';
import {createTreeBatch} from './vegetation.js';
import {createShunchengParking} from './shuncheng.js';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {westGroundHeight} from './west-terrain.js';

// The curb and the storefronts are not parallel. Join the outer edge of the
// scooter bays to the existing 7.8 m Shuncheng pavement offset in site space.
const local=([x,z])=>worldToSite(tiansenSurvey,x,z);
const world=(u,v)=>siteToWorld(tiansenSurvey,u,v);
const [a,b]=mapData.shunchengWays[0].slice(-2);
const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
const [start,end]=[a,b].map(([x,z])=>local([x-7.74*(b[1]-a[1])/length,z+7.74*(b[0]-a[0])/length]));
const limit=v=>start[0]+(end[0]-start[0])*(v-start[1])/(end[1]-start[1]);
const approach=(v,width)=>clearanceRect(58,v,15,width);
const doors=[...tiansenRetailFronts.map(p=>approach(tiansenShopDoor(p),3.02)),approach(-39.495,8.36),approach(tiansenFlowerSteps.v,4.46)];
const existingTrees=[[986,252],[990,302],[992,352],[996,402]].map(p=>local(tiansenImagePoint(...p)));
const existingPoles=[[990,277],[996,378]].map(p=>local(tiansenImagePoint(...p)));
const first=-79,last=78;
export const tiansenApronStops=[
 ['田森 · 转盘北侧步道',[66.8,2.02,83.7],[57.62,2.773,63.5]],
 ['田森 · 行道树与停车区',[65.14,2.32,42.21],[57.67,2.38,23.05]],
 ['田森 · 双桶和长椅',[51.92,1.625,52.141],[53.908,1.039,54.421]],
 ['田森 · 夜间街景',[65,2.057,71.92],[55.36,3.7,50.47]],
 ['田森 · 超市门前通道',[64.1,2.108,-38.91],[41.59,3.09,-39.5]],
].map(([name,eye,target])=>{
 const view=([u,y,v])=>{const [x,z]=world(u,v);return [x,y,z];};
 return {name,eye:view(eye),target:view(target),keywords:'顺城路 商场 人行道 树池 垃圾桶 分类 田森汇 '+name,address:'田森汇东侧 · 门前照片参考，铺装和停车布置为估计'};
});

function frontagePlan(){
 // Finish the short wedge at the roundabout with a curved walking edge.
 const [cx,cz]=shunchengIsland.center;
 const bend=[[limit(last),last],[55.12,85.89]].map(([u,v])=>{
  const [x,z]=world(u,v);return Math.atan2(z-cz,x-cx);
 });
 const radius=shunchengIsland.asphalt+.052;
 const arc=Array.from({length:17},(_,i)=>{
  const angle=bend[0]+(bend[1]-bend[0])*i/16;
  return local([cx+radius*Math.cos(angle),cz+radius*Math.sin(angle)]);
 });
 const footprint=[[51.55,first],[limit(first),first],[limit(last),last],...arc,[55.12,85.89],[51.55,85.89]];
 const occupied=[...existingTrees.map(p=>clearanceRect(...p,2.36,2.36)),...existingPoles.map(p=>clearanceRect(...p,.66,.66)),...doors];
 for(const stop of tiansenEastStops){
  const [x,,z]=stop.eye;
  occupied.push(clearanceRect(...local([x,z]),1.04,1.04));
 }
 const fixtures=[];
 function reserve(kind,u,v,w,d){
  const ring=clearanceRect(u,v,w,d);
  if(occupied.some(other=>clearancePolygonsOverlap(ring,other)))return false;
  occupied.push(ring);fixtures.push({kind,u,v,ring});return true;
 }
 for(const v of [-74.4,-47.67,-33.27,-14.98,-2.21,14.37,26.98,46.6,61.39,73.85]){
  const u=Math.min(limit(v)-.93,60.68);
  reserve('tree',u,v,1.74,1.74);
 }
 for(const v of [-31.22,17.22,55.57,77.92]){
  reserve('seat',53.848,v,.93,2.256);
  reserve('bin',53.876,v-1.958,.862,1.11);
  reserve('bed',55.718,v-.425,2.628,3.517);
 }
 // Gaps remain aligned with the doors, including the basement's shared aisle.
 // White lines stay outside the two-wheeler parking and the strip for walkers.
 for(let i=0;i<59;i++){
  const v=-76.12+i*2.586;
  if(limit(v-1.29)<58.574)continue;
  reserve(i%5===1?'empty':'car',55.91,v,4.91,2.55);
 }
 return {footprint,arc,doors,fixtures,existingTrees,estimated:true};
}

export function litterStation(batch,u,v){
 const box=(color,x,y,z,w,h,d)=>batch.box(color,u+x,.223+y,v+z,w,h,d);
 const frame='#414948';
 box(frame,0,.073,0,.546,.127,.955);
 for(const side of [-1,1]){
  const z=side*.223;
  box('#696f69',0,.487,z,.473,.742,.42);
  box(frame,0,.903,z,.481,.173,.425);
  box(side>0?'#315e76':'#445949',0,.789,z,.496,.074,.416);
  for(const x of [-.246,.246]){
   box('#1f2927',x,.909,z,.022,.116,.346);
   box('#d3d4c6',x,.784,z,.021,.031,.221);
   for(let k=-2;k<=2;k++)box(frame,x,.478,z+k*.066,.026,.488,.029);
  }
 }
 for(const k of [-1,0,1])box(frame,0,.556,k*.446,.54,1.068,.033);
 box('#505b59',0,1.074,0,.589,.112,1.022);
 box('#adb2a4',0,1.142,0,.48,.036,.88);
 box('#282e2a',0,1.166,0,.141,.023,.216);
}

export function binLabels(root,fixtures){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=144;
 const ctx=canvas.getContext('2d');
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 67px "Microsoft YaHei", sans-serif';
 for(const [i,label] of ['其他垃圾','可回收物'].entries()){
  ctx.fillStyle=i?'#18608a':'#535654';ctx.fillRect(i*384,0,384,144);
  ctx.fillStyle='#eeeeea';ctx.fillText(label,i*384+192,74,352);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 // Leave the metal divider visible between the two labels.
 ctx.clearRect(372,0,24,144);
 const twin=new T.PlaneGeometry(.867,.148);
 const bins=fixtures.filter(f=>f.kind==='bin');
 const labels=new T.InstancedMesh(twin,new T.MeshStandardMaterial({map,roughness:.72,alphaTest:.5}),bins.length);
 labels.name='田森 · 双投口分类标识';
 bins.forEach(({u,v},i)=>labels.setMatrixAt(i,new T.Matrix4().makeRotationY(-Math.PI/2).setPosition(u-.266,.878,v)));
 labels.computeBoundingSphere();root.add(labels);return labels;
}

export function woodSeat(batch,x,z){
 for(let j=0;j<5;j++)batch.box(j%2?'#a77952':'#967152',x-.224+.111*j,.694,z,.095,.051,2.094);
 for(let j=0;j<4;j++)batch.box('#a5794d',x+.263+j*.023,.834+j*.104,z,.052,.086,2.094);
 for(const k of [-1,0,1]){
  const v=z+k*.891;
  for(const s of [-1,1])batch.box('#3a4140',x+s*.19,.445,v,.052,.458,.062,0,0,s*.171);
  batch.box('#343e3f',x,.639,v,.55,.062,.067);
  batch.box('#343e3f',x+.295,.949,v,.053,.678,.061,0,0,-.211);
  batch.box('#343e3f',x+.046,.864,v,.417,.043,.058);
  batch.box('#343e3f',x-.151,.785,v,.043,.195,.059);
 }
}

export function addTiansenApron(scene){
 const root=new T.Group();root.name='田森 · 顺城路门前铺装';
 root.position.set(tiansenSurvey.origin[0],0,tiansenSurvey.origin[1]);root.rotation.y=tiansenSurvey.angle;scene.add(root);
 const plan=frontagePlan();root.userData.apron=plan;
 const ground=(u,v)=>westGroundHeight(...world(u,v));
 const surface=createSurveySurfaces(root,{ground}),batch=createUrbanBatch(root,{ground});
 const green=createTreeBatch(root,{ground,park:true,leafDensity:19});
 const cars=createShunchengParking(root,ground);
 // Cap the small clearance between the curved paving and the asphalt disc.
 for(let i=1;i<plan.arc.length;i++)surface.strip(plan.arc[i-1],plan.arc[i],.434,'#bcb7a6',.215,'ground');
 surface.polygon(plan.footprint,'#bebdb5',.207,'paving');
 surface.polygon([[53.395,first],[58.49,first],[58.49,last],[53.395,last]],'#96978f',.213,'ground');
 for(const ring of doors){
  const v0=ring[0][1],v1=ring[2][1];
  surface.polygon([[51.564,v0],[limit(v0),v0],[limit(v1),v1],[51.564,v1]],'#d3cabc',.221,'paving');
  for(const v of [v0,v1])surface.strip([51.565,v],[limit(v),v],.077,'#676d67',.232,'paving');
 }
 // Slotted drain and inspection covers along the continuous pedestrian strip.
 for(let i=0;i<3;i++){
  const u=51.829+.043*i;
  surface.strip([u,first],[u,85.67],.023,'#454641',.231,'ground');
 }
 for(let v=-75;v<85;v+=7.2){
  batch.box('#55574f',52.049,.238,v,.568,.017,.691);
  for(let j=-5;j<=5;j++)batch.box('#939087',52.045,.251,v+j*.055,.521,.012,.033);
 }
 function planter(u,v,w,d,y){
  surface.polygon(clearanceRect(u,v,w,d),'#655540',y,'ground');
  for(const k of [-1,1]){
   batch.box('#9d9888',u+k*w/2,(y+.298)/2,v,.101,y-.154,d+.109);
   batch.box('#b0a995',u,(y+.298)/2,v+k*d/2,w-.094,y-.154,.106);
  }
 }
 for(const [u,v] of existingTrees)planter(u,v,2.14,2.14,.278);
 const paints=['#e8e5dc','#505b63','#e5e4df','#b1b9b8','#eeeee8','#38434d','#d9ddde','#a45950'];
 let n=0;
 for(const {u,v,kind} of plan.fixtures){
  if(kind==='seat'){woodSeat(batch,u,v);continue;}
  if(kind==='bin'){litterStation(batch,u,v);continue;}
  if(kind==='tree'){
   planter(u,v,1.553,1.553,.278);
   green.tree({x:u,z:v,height:6.64+Math.sin(v)*.76,crown:4.55+.35*Math.cos(v),base:.269});
   for(const k of [-1,1])for(const j of [-1,1]){
    batch.part('stem','#755d3f',u+.43*k,.931,v+.43*j,.067,1.371,.067);
    batch.box('#806244',u+.43*k,1.538,v,.069,.068,.966);
    batch.box('#806244',u,1.491,v+.43*j,.938,.06,.066);
   }
   continue;
  }
  if(kind==='bed'){
   planter(u,v,2.457,3.315,.481);
   for(let j=-1;j<=1;j++)for(const k of [-1,1])green.shrub(u+.586*k,v+j*1.077,1.032,.593+.17*Math.sin(v+j),.466);
   continue;
  }
  for(const k of [-1,1]){
   batch.box('#e2ded0',u,.228,v+1.26*k,4.902,.014,.055);
   batch.box('#454740',u-1.78,.312,v+.649*k,.136,.184,.573);
   for(const j of [-1,1])batch.box('#d6b356',u-1.78,.411,v+.649*k+j*.166,.136,.017,.094);
  }
  batch.box('#e2ded0',u-2.427,.228,v,.064,.014,2.504);
  if(kind==='empty')continue;
  const tall=n%4===1;
  cars.car(u+.073,v+.064*Math.sin(v),.221,n%3===1?Math.PI/2:-Math.PI/2,paints[n++%paints.length],tall?4.612:4.368,tall?1.664:1.47);
 }
 binLabels(root,plan.fixtures);
 const paving=surface.finish();green.finish();batch.finish();cars.finish().name='田森 · 停放车辆';
 let disposed=false;
 return {root,dispose(){
  if(disposed)return;disposed=true;root.removeFromParent();paving.dispose();
  root.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.map?.dispose();m.material.dispose();}});
 }};
}
