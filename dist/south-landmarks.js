import {createModernSite} from './modern-site.js';
import {southLandmarkSites} from './south-landmark-data.js';

function addSouthLandmark(scene,site){
 const s=createModernSite(scene,site,{leafDensity:12,surfaceSegmentLength:12});
 const {w,d,color,accent}=site,front=d/2;
 const box=(color,u,y,v,w,h,d)=>s.box(color,u,s.ground(u,v)+y,v,w,h,d);
 s.surface(site.boundary.map(s.local),'#9d9b91',.15,'asphalt');
 const buildings=site.buildings.map(([name,u,v,w,d,levels],i)=>s.building({
  id:i===0?'main':`annex-${i}`,name:`${site.name} · ${name}`,u,v,w,d,levels,color,
  trimColor:'#e4dfd2',glassColor:'#52686e',pierColor:color,roofColor:'#727775',
  heightSource:'streetscape-estimate',confidence:.32,footprintEstimated:true
 },{photoLevels:true}));
 const main=buildings[0],facade=main.v+main.d/2;
 const canopyWidth=site.id==='old-court'?15:12;
 s.box(accent,main.u,main.base+3.7,facade+1.8,canopyWidth,.38,4);
 for(const side of [-1,1]){
  s.box(color,main.u+side*(canopyWidth/2-.6),main.base+1.7,facade+3.15,.45,3.4,.45);
  s.glass('#3b555c',main.u+side*2.5,main.base+1.45,facade+.34,2.3,2.85,.12);
 }
 s.sign(site.name,main.u,main.base+4.55,facade+.36,Math.min(27,main.w-2),1.45,0,accent,'#f4f1e8');
 if(site.id==='old-court'){
  for(const u of [-7,-4,4,7])s.box('#baa988',main.u+u,main.base+main.h/2,facade+.24,.64,main.h,.55);
  for(let i=0;i<3;i++)box('#a6a098',main.u,.12+i*.12,facade+3.9-i*.38,12,.22+i*.15,.75);
 }else{
  for(let y=6.6;y<main.h-1;y+=3.4)s.box(accent,main.u,main.base+y,facade+.13,main.w,.32,.24);
 }
 if(site.id==='old-hospital'){
  s.box('#dedacc',main.u,main.base+main.h-2,facade+.46,3.4,3.4,.22);
  s.box(accent,main.u,main.base+main.h-2,facade+.60,2.6,.7,.12);
  s.box(accent,main.u,main.base+main.h-2,facade+.60,.7,2.6,.12);
 }
 if(site.id==='eye-hospital'){
  const height=main.h-6.5;
  for(const u of [-15,15]){
   s.glass('#497a80',u,main.base+5.8+height/2,facade+.35,5,height,.16);
   for(const offset of [-1.6,0,1.6])s.box('#bccac6',u+offset,main.base+5.8+height/2,facade+.46,.08,height,.09);
  }
 }
 if(site.id==='traffic'){
  const booth=buildings[1],v=booth.v+booth.d/2;
  s.sign('门卫',booth.u,booth.base+2.9,v+.18,2.4,.58,0,accent,'#f4f1e8');
 }

 // An open driveway separates the two entrance walls and continues into the yard.
 for(const side of [-1,1]){
  const length=w/2-5,center=side*(w/2+5)/2;
  s.pad(center,front-2,length,3.6,'#b5b0a4',.22);
  s.line(color,[side*5,front-1],[side*(w/2-.4),front-1],.38,1.05,.67);
  box(color,side*5,1.06,front-1,.72,2.1,.72);
  box(accent,side*5,2.17,front-1,.8,.14,.8);
 }
 s.sign(site.parking,-10,s.ground(-10,front-1)+1.32,front-.77,8,.64,0,accent,'#f4f1e8');
 const parkingDepth=front-7;
 for(let i=0;i<6;i++){
  const u=8+i*2.65;
  s.line('#e9e3cf',[u,parkingDepth-2.4],[u,parkingDepth+2.4],.085,.018,.19);
  if(i===1||i===4){
   box(i===1?'#d8d9d4':'#565f66',u+1.3,.66,parkingDepth,1.7,.68,3.65);
   s.glass('#47595c',u+1.3,s.ground(u+1.3,parkingDepth)+1.15,parkingDepth-.25,1.48,.48,1.95);
  }
 }
 s.line('#e9e3cf',[8,parkingDepth-2.4],[21.25,parkingDepth-2.4],.085,.018,.19);
 for(const [i,u] of [-w/2+5,-w/2+13].entries()){
  s.pad(u,front-7,2.8,2.8,'#677759',.23,'soil');
  s.trees.tree({x:u,z:front-7,height:4.8+i*.7,crown:3.25,base:.23},i);
 }
 s.lamp(-w/2+3,front-4,5.6);
 s.lamp(w/2-3,front-4,5.6);
 return s.finish();
}

export function addSouthLandmarks(scene){
 return southLandmarkSites.map(site=>addSouthLandmark(scene,site));
}
