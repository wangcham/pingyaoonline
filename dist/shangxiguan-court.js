import * as T from 'three';
import {shunchengIsland} from './shuncheng-island.js';
import {litterStation,woodSeat,binLabels} from './tiansen-apron.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {createUrbanBatch} from './urban-batch.js';
import {createTreeBatch} from './vegetation.js';
import {createShunchengParking} from './shuncheng.js';
import {clearanceRect} from './road-clearance.js';
import {geographicToLocal} from './landmarks/coordinates.js';

// Amap places the shared stop in the carriageway. Put the pole on the east
// pavement, just beyond the scooter entrance, without moving the source point.
export const shangxiguanBus={
 id:'BV11237029',name:'上西关街(公交站)',coordinate:[112.171753,37.197422],
 pole:[-1434.75,807.031],estimated:true
};
export const shangxiguanCourtStops=[
 ['上西关街 · 公交站牌',[-1439.733,1.878,805.062],[-1434.75,1.875,807.031]],
 ['顺城路 · 候车长椅',[-1431.551,1.617,821.435],[-1428.672,1.221,817.873]],
 ['上西关街 · 街角活动场',[-1421.546,1.909,838.458],[-1417.321,1.288,835.126]],
 ['上西关街 · 树荫便道',[-1361.924,1.92,853.173],[-1393,1.858,856.015]],
 ['田森对面 · 楼间小路',[-1395.406,2.364,799.598],[-1396.2,1.753,768.761]],
 ['上西关街 · 晚间站牌',[-1438.118,2.061,803.528],[-1434.615,1.945,807.031]],
 ['上西关街 · 转盘东北角',[-1395,92,826],[-1395,0,823]],
 ['田森对面 · 后院全景',[-1371,96,763],[-1371,0,760]],
 ['上西关街 · 晚间健身角',[-1417.439,2.014,839.614],[-1412.399,1.154,834.837]]
].map(([name,eye,target])=>({name,eye,target,keywords:'军寨 上西关街 田森对面 便道 健身器材 公交站 '+name,
 address:'公交点位参考高德，站牌样式、树池、健身区和院内布置为估计'}));

function busMarker(root,batch){
 const {pole:[x,z],coordinate}=shangxiguanBus;
 const yaw=-1.45;
 const frame=(color,y,w,h,d)=>batch.box(color,x,y,z,w,h,d,yaw);
 frame('#96958a',.344,.521,.298,.469);
 frame('#3d4e49',1.601,.095,2.565,.102);
 frame('#253d3a',2.028,1.113,1.442,.147);
 frame('#506964',2.814,1.247,.113,.316);
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=640;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#f7f6e4';ctx.fillRect(0,0,512,640);
 ctx.fillStyle='#165951';ctx.fillRect(0,0,512,255);
 ctx.textAlign='center';ctx.textBaseline='middle';
 function label(y,text,size,ink){
  ctx.fillStyle=ink;ctx.font='bold '+size+'px "Microsoft YaHei",sans-serif';ctx.fillText(text,256,y,466);
 }
 label(56,'P I N G Y A O    平 遥 公 交',29,'#f7e9bf');
 label(163,'上西关街',98,'#fffdf4');
 label(343,'平 遥    ↔    军 寨',48,'#1d4948');
 ctx.fillStyle='#578174';ctx.fillRect(61,427,390,7);
 for(const x of [61,256,451]){
  ctx.beginPath();ctx.arc(x,430,16,0,Math.PI*2);ctx.fill();
 }
 label(546,'请 在 路 边 候 车',39,'#475e57');
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mat=new T.MeshStandardMaterial({map,emissive:'#fff1d8',emissiveMap:map,emissiveIntensity:0});
 const sign=new T.Mesh(new T.PlaneGeometry(1.034,1.353),mat);
 sign.name='上西关街 · 站名板';sign.userData={...shangxiguanBus,sourcePosition:geographicToLocal(coordinate,'GCJ-02')};
 sign.position.set(x+.081*Math.sin(yaw),2.028,z+.081*Math.cos(yaw));sign.rotation.y=yaw;
 root.add(sign);return mat;
}

function exercise(batch,x,z){
 const {part,box}=batch,blue='#2e7196',yellow='#d6a533',dark='#484c49';
 const column=(u,v,h)=> {
  part('stem',blue,x+u,.229+h/2,z+v,.122,h,.124);
  part('stem',dark,x+u,.282,z+v,.254,.114,.254);
  part('stem',yellow,x+u,.278+h,z+v,.139,.099,.141);
 };
 // Paired shoulder wheels with radial spokes, hand grips and floor bolts.
 column(0,0,1.674);
 box(blue,x,1.627,z,1.252,.081,.082);
 for(const k of [-1,1]){
  const u=x+k*.53;
  part('stem',yellow,u,1.627,z+.106,.116,.298,.116,0,Math.PI/2);
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,dx=Math.cos(a),dy=Math.sin(a);
   box(yellow,u+.349*dx,1.627+.349*dy,z+.221,.048,.151,.046,0,0,a);
   if(i%4===0)box(blue,u+.179*dx,1.627+.179*dy,z+.22,.342,.038,.036,0,0,a);
  }
  part('stem',dark,u+k*.343,1.627,z+.306,.063,.186,.063,0,Math.PI/2);
 }
 // Three rotating waist discs around a post.
 column(3.421,.231,1.199);
 for(let i=0;i<3;i++){
  const a=i*Math.PI*2/3;
  const u=x+3.421+.847*Math.sin(a),v=z+.231+.847*Math.cos(a);
  part('stem',blue,u,.337,v,.229,.251,.226);
  part('stem',yellow,u,.498,v,.558,.086,.557);
  part('stem',dark,u,.554,v,.443,.027,.442);
  box(blue,(u+x+3.421)/2,.309,(v+z+.231)/2,.091,.112,.885,a);
  const px=x+3.421+.297*Math.sin(a),pz=z+.231+.297*Math.cos(a);
  box(yellow,px,1.322,pz,.72,.068,.073,a);
  box(blue,px,1.326,pz,.071,.061,.574,a);
 }
}

export function addShangxiguanCourt(scene){
 const root=new T.Group();root.name='上西关街 · 转盘东北院落';scene.add(root);
 const bulb=new T.BoxGeometry();
 const surface=createSurveySurfaces(root),batch=createUrbanBatch(root,{shapes:{bulb}}),green=createTreeBatch(root,{park:true,leafDensity:16});
 const cars=createShunchengParking(root);
 const {box}=batch,fixtures=[],plots=[];
 const paving=(ring,color,y,kind='paving')=>surface.polygon(ring,color,y,kind);
 const patch=(x,z,w,d,color,y,kind,a=0)=>paving(clearanceRect(x,z,w,d,a),color,y,kind);
 const strip=(p,q,w,color,y)=>surface.strip(p,q,w,color,y,'ground');
 const [cx,cz]=shunchengIsland.center;
 // The kerb follows the roundabout and turns into the north pavement.
 const arc=Array.from({length:25},(_,i)=>{
  const t=-.388-i*.0286;
  return [cx+20.93*Math.cos(t),cz+20.93*Math.sin(t)];
 });
 const corner=[[-1436.481,800.861],[-1434.98,800.67],[-1432.71,806.45],[-1399.63,803.5],
  [-1399.32,795.59],[-1390.87,795.59],[-1390.87,839.391],[-1321,839.391],[-1321,851.898],...arc];
 paving(corner,'#b2b2aa',.193);
 for(let i=1;i<arc.length;i++)strip(arc[i-1],arc[i],.202,'#83837b',.204);
 // Link the two existing courtyard systems. Keep paving below the streamed
 // terraces and their green beds, preserving their steps and amenity courts.
 paving([[-1403.2,742.419],[-1352.23,736.581],[-1352.23,781.32],[-1320.41,777.61],
  [-1320.41,840.47],[-1399.85,840.47],[-1399.63,803.5],[-1403.27,799.89]],'#92a276',.013,'grass');
 paving([[-1401.5,741.29],[-1353.97,736.75],[-1352.64,744.237],[-1383.22,747.91],[-1380.293,782.275],
  [-1321.4,775.924],[-1321.4,787.953],[-1391.72,794.743],[-1391.661,845.172],[-1399.341,845.172],
  [-1400.021,799.854],[-1403.216,799.922],[-1403.06,751.96]],'#999b94',.086,'ground');
 for(const [x,z] of [[-1395.36,815.891],[-1368,815.891],[-1344,815.891]]){
  if(x>-1390)patch(x,815.922,2.74,48.24,'#bcb8ac',.059);
  patch(x+11.84,z,23.63,2.691,'#c1bbad',.062);
 }
 patch(-1373.426,840.091,48.64,3.137,'#bcb7ad',.198);
 strip([-1419.621,860.672],[-1321.54,849.891],.166,'#767972',.218);
 strip([-1419.392,862.42],[-1321.44,851.655],.233,'#979183',.211);
 for(let i=0;i<32;i++){
  const x=-1418.138+i*3.026,z=861.313-i*.334;
  for(let k=0;k<3;k++)box('#c4a46a',x,.224,z+.094*k,2.974,.034,.041,.11);
 }
 // Parallel service aisle, slotted covers, gully and wheel stops.
 strip([-1392.382,749.123],[-1392.382,840.287],.224,'#7f8278',.121);
 for(let i=0;i<11;i++){
  const z=752.674+i*8.391;
  box('#525854',-1392.377,.132,z,.391,.041,.537);
  for(let j=-4;j<=4;j++)box('#98988c',-1392.377,.164,z+j*.056,.363,.038,.027);
 }
 function bays(x,z,n,a){
  const c=Math.cos(a),s=Math.sin(a),point=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
  const paint=['#e4e1d8','#69757a','#b7b7af','#414c57','#a75d46','#f4f1e6'];
  for(let i=0;i<n;i++){
   const u=i*2.738,[px,pz]=point(u,0);
   plots.push(clearanceRect(px,pz,2.642,5.15,a));
   box('#797b75',px,.092,pz,2.734,.207,5.192,a);
   patch(px,pz,2.737,5.197,'#898e88',.201,'ground',a);
   for(const k of [-1,1]){
    strip(point(u+1.317*k,-2.514),point(u+1.317*k,2.514),.053,'#e9e7d4',.214);
    const [wx,wz]=point(u+.686*k,-1.834);
    box('#474843',wx,.298,wz,.537,.182,.142,a);
    box('#d7b24a',wx,.399,wz,.227,.021,.147,a);
   }
   if(i%4!==2)cars.car(px,pz,.218,a+(i%3===1?Math.PI:0),paint[(i+n)%paint.length],4.451,i%3===1?1.66:1.444);
  }
 }
 bays(-1386.641,753.665,10,-Math.PI/2);
 bays(-1419.816,824.772,6,.042);
 bays(-1383.71,845.388,7,.074);
 function bed(x,z,w,d,n){
  const ring=clearanceRect(x,z,w,d);
  fixtures.push({kind:'bed',ring});
  paving(ring,'#728754',.307,'grass');
  for(const k of [-1,1]){
   box('#a29c8e',x+k*w/2,.169,z,.141,.369,d+.121);
   box('#a29c8e',x,.169,z+k*d/2,w-.064,.369,.133);
  }
  const long=w>d;
  for(let i=0;i<n;i++){
   const t=((i+.5)/n-.5)*Math.max(w,d);
   green.tree({x:x+(long?t:0),z:z+(long?0:t),height:5.942+.744*Math.sin(x+z+i),crown:4.237,base:.302});
  }
  const count=Math.floor(Math.max(w,d)/1.73);
  for(let i=0;i<count;i++){
   const t=((i+.5)/count-.5)*Math.max(w,d);
   green.shrub(x+(long?t:.348*Math.sin(i)),z+(long?.348*Math.sin(i):t),1.748,.721+.113*Math.cos(i),.304);
  }
 }
 bed(-1400.917,768.43,2.014,29.42,4);
 bed(-1385.949,785.81,5.978,2.136,1);
 bed(-1370.824,788.452,19.324,2.06,3);
 bed(-1345.291,785.712,21.943,2.074,3);
 bed(-1424.945,826.302,2.033,6.152,1);
 bed(-1423.496,836.071,2.376,8.713,1);
 bed(-1413.642,841.743,14.885,2.622,2);
 bed(-1401.634,832.311,2.439,18.071,3);
 bed(-1381.803,851.316,12.571,2.193,2);
 bed(-1369.71,850.021,6.129,1.921,1);
 bed(-1398.872,852.392,3.223,6.791,1);
 bed(-1399.902,797.233,2.493,6.576,1);
 bed(-1390.278,843.875,1.827,4.964,1);
 patch(-1414.743,835.376,13.989,7.607,'#ae7561',.218,'ground');
 patch(-1414.754,835.361,13.247,6.816,'#718e7d',.232,'ground');
 exercise(batch,-1418.836,834.837);
 exercise(batch,-1412.262,834.837);
 for(const [u,v] of [[-1428.417,817.942],[-1404.132,835.517],[-1399.091,843.708],[-1365.267,850.456]]){
  woodSeat(batch,u,v);litterStation(batch,u,v-2.092);
  fixtures.push({kind:'bin',u,v:v-2.092,ring:clearanceRect(u,v-2.092,.633,1.067)});
  fixtures.push({kind:'seat',u,v,ring:clearanceRect(u,v,.739,2.205)});
 }
 binLabels(root,fixtures);
 const sign=busMarker(root,batch);
 // Shielded, low garden lighting. Emissive panels share a single draw.
 for(const [u,v] of [[-1421.811,831.267],[-1407.343,831.262],[-1407.318,839.473],
  [-1421.803,839.463],[-1397.793,803.516],[-1398.018,786.214],[-1398.206,762.03],
  [-1389.178,851.781],[-1364.281,841.881],[-1398.87,847.51]]){
  fixtures.push({kind:'light',ring:clearanceRect(u,v,.41,.41)});
  box('#5b5b53',u,.188,v,.332,.347,.341);
  box('#39423d',u,.658,v,.168,.658,.172);
  batch.part('bulb','#f4dfb6',u,1.067,v,.176,.213,.175);
  for(const h of [1.004,1.089])box('#50554e',u,h,v,.184,.014,.186);
  box('#39423d',u,1.194,v,.224,.071,.224);
 }
 const pavingGroup=surface.finish(),parts=batch.finish();green.finish();cars.finish();
 const lamps=parts.children.find(m=>m.geometry===bulb).material;
 lamps.emissive.set('#ffbc61');lamps.emissiveIntensity=0;
 root.userData.court={plots,fixtures,corner,estimated:true};
 let disposed=false;
 return {root,setNight(value){sign.emissiveIntensity=value?.644:0;lamps.emissiveIntensity=value?1.51:0;},dispose(){
  if(disposed)return;disposed=true;root.removeFromParent();pavingGroup.dispose();
  const resources=new Set();
  root.traverse(node=>{if(node.isMesh){resources.add(node.geometry);resources.add(node.material);if(node.material.map)resources.add(node.material.map);node.dispose?.();}});
  resources.forEach(r=>r.dispose());
 }};
}
