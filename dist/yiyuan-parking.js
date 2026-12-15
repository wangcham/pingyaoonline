import * as T from 'three';
import {addKerbsideCars} from './kerbside-cars.js';

// Photographs of the same shops from different visits. Colours and silhouettes
// follow the references, the changing number and exact positions are estimated.
export const yiyuanParkedCars=[
 ['白色高顶车','crossover','#e4e4dd',-15.54,14.85,.027],
 ['浅色轿车','saloon','#dadace',-8.73,14.36,-.041],
 ['银灰旅行车','estate','#a8b0b4',-3.35,14.85,.018],
 ['黄色两厢车','hatch','#d39d35',22.82,16.79,-.026],
 ['深色轿车','saloon','#303941',27.60,13.92,.043],
 ['巷口小车','hatch','#6d818b',32.43,15.51,Math.PI-.052]
].map(([label,model,paint,u,v,angle])=>({label:'艺苑东街 · '+label,model,paint,u,v,angle}));

const west=-23.71,east=38.86,north=11.922,south=21.35;
export const apronRamps=[-22.19,.61,14.29,35.57];
function roadTexture(){
 const canvas=document.createElement('canvas'),w=3072,h=464;
 canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d'),sx=w/(east-west),sy=h/(south-north);
 let state=8232;
 const next=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 ctx.fillStyle='#85817b';ctx.fillRect(0,0,w,h);
 ctx.save();ctx.scale(sx,sy);ctx.translate(-west,-north);
 function puddle(x,z,a,b,tint){
  ctx.fillStyle=tint;ctx.beginPath();
  for(let i=0;i<31;i++){
   const t=i*2*Math.PI/31,r=.71+next()*.29;
   ctx.lineTo(x+Math.cos(t)*a*r,z+Math.sin(t)*b*r);
  }
  ctx.closePath();ctx.fill();
 }
 for(let j=0;j<700;j++)puddle(west+next()*(east-west),north+next()*9.5,next()*1.76,next()*.4,j%3?'#4c453e13':'#bfb9ae1d');
 for(let i=0;i<240;i++)puddle(west+next()*(east-west),12+next()*.52,next()*1.14,next()*.41,'#4d403526');
 for(const [x,z,a,b] of [[-19.3,15.6,1.82,.75],[2.41,14.76,2.65,1.16],[19.75,17.61,2.43,.74],[36.57,14.24,1.03,.89]]){
  ctx.fillStyle='#625d58';ctx.fillRect(x,z,a,b);
  ctx.fillStyle='#76726d';ctx.fillRect(x+.03,z+.046,a-.07,b-.077);
 }
 // Keep painted outlines off the access lane and leave a broad break
 // opposite the covered vehicle and cycle group already on the school map.
 for(const [l,r] of [[-18.09,-12.61],[-11.28,-.69],[6.83,12.87],[15.28,20.62],[20.62,35.02]]){
  ctx.fillStyle='#cecbc0';ctx.fillRect(l,18.51,r-l,.103);
  for(const x of [l,r])ctx.fillRect(x-.043,12.22,.086,6.3);
 }
 for(const x of [-6.057,25.049,30.253])ctx.fillRect(x,12.223,.086,6.298);
 for(let j=0;j<58;j++){
  ctx.strokeStyle=j%3?'#4a443e87':'#b2a79770';ctx.lineWidth=.018+next()*.018;
  ctx.beginPath();let x=west+next()*(east-west),z=12+next()*8;
  const dx=next()*.3-.15,dy=next()*.32-.16;
  ctx.moveTo(x,z);
  for(let k=0;k<11;k++){x+=dx+(next()-.5)*.186;z+=dy+(next()-.5)*.15;ctx.lineTo(x,z);}
  ctx.stroke();
 }
 for(const u of apronRamps){
  for(const sign of [-1,1])for(let i=0;i<5;i++){
   ctx.fillStyle='#d8d2bd';ctx.fillRect(u+sign*.742,13.698+i*.939,.068,.529);
  }
 }
 for(const {u,v,angle} of yiyuanParkedCars){
  ctx.save();ctx.translate(u,v);ctx.rotate(-angle);
  for(let k=0;k<8;k++)puddle(0,0,2.62-.088*k,1.31-.058*k,'#1f1b1930');
  ctx.restore();
 }
 ctx.restore();
 for(let i=0;i<49000;i++){
  ctx.fillStyle=i%2?'#4d463e38':'#dad6c633';
  ctx.fillRect(next()*w,next()*h,.7+next()*1.67,.67+next());
 }
 for(let i=0;i<640;i++){
  ctx.fillStyle=['#a4854f','#766648','#bc9c64','#594e3c'][i%4];
  const x=next()*w,y=i%3?next()*39:next()*h;
  ctx.fillRect(x,y,1+next()*4,1+next()*2);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return map;
}

export function addYiyuanParking(root,ground){
 const road=new T.Mesh(new T.PlaneGeometry(east-west,south-north),new T.MeshStandardMaterial({map:roadTexture(),roughness:.966}));
 road.name='艺苑东街 · 沥青停车带';road.rotation.x=-Math.PI/2;road.receiveShadow=true;
 road.position.set((east+west)/2,.189,(south+north)/2);
 road.userData.walkableStairs=true;root.add(road);
 // Rise from the service yard to the brick apron. Walkable inclined slabs
 // instead of a high step at the ends of the through routes.
 const slope=Math.atan2(.13,1.64);
 for(const u of apronRamps){
  ground.box('#a09e95',u,.281,11.862,1.526,.074,.18);
  ground.box('#a09e95',u,.223,12.74,1.53,.065,1.666,0,slope);
  for(let j=0;j<9;j++)ground.box('#797870',u,.307-.0129*j,12.123+.163*j,1.352,.011,.036,0,slope);
 }
 addKerbsideCars(root,yiyuanParkedCars,.191);
}
