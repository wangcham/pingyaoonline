import {createSignalLamps} from './signal-lamps.js';
import * as T from 'three';
import {makeGrid,projectOnSegment} from './geography.js';
import {createUrbanBatch} from './urban-batch.js';
import {openLandClear,landPatch} from './open-land.js';
import {westGroundHeight} from './west-terrain.js';
import {surveyedZebras} from './street-survey.js';
import {yonganReserved,yonganWorld} from './yongan-crossing.js';
import {wenjingFrontReserved} from './wenjing-roadside.js';
import {liugenReplacesRoadside} from './liugen-underpass.js';
import {isMoatCorridor} from './moat-data.js';
import {isGateApproach} from './gate-approaches.js';
import {pingyaoInterchangeReserved} from './pingyao-interchange.js';
import {tollPlazaReserved} from './pingyao-toll-plaza.js';

export function addArterials(scene,runs){
 const root=new T.Group();root.name='主干道绿化与信号灯';scene.add(root);
 const batch=createUrbanBatch(root,{ground:westGroundHeight,chunkSize:640,shapes:{crown:new T.IcosahedronGeometry(.5,0)}});
 const nodes=new Map(),grid=makeGrid(48),trees=makeGrid(24),lamps=[[],[]];
 const treePositions=[];
 const stats={crossings:0,signals:0,trees:0,km:0,roads:new Set()};
 const key=([x,z])=>x.toFixed(3)+','+z.toFixed(3);
 const special=(x,z)=>yonganReserved(x,z,1)||wenjingFrontReserved(x,z,1)||liugenReplacesRoadside(x,z,1)||
   isMoatCorridor(x,z,2)||isGateApproach(x,z,2)||pingyaoInterchangeReserved(x,z,1)||tollPlazaReserved(x,z,1);
 function arm(run,p,q,dir,length){
  const id=key(p);
  if(!nodes.has(id))nodes.set(id,[]);
  nodes.get(id).push({p,q,run,dir,length,dx:(q[0]-p[0])/length,dz:(q[1]-p[1])/length});
 }
 for(const run of runs){
  const {a,b,width,road}=run,length=Math.hypot(a[0]-b[0],a[1]-b[1]);
  if(length<.04||run.infill)continue;
  const pad=width/2+3;
  grid.add({start:a,end:b,length,width},Math.min(a[0],b[0])-pad,Math.min(a[1],b[1])-pad,Math.max(a[0],b[0])+pad,Math.max(a[1],b[1])+pad);
  if(run.walk||!road||run.layer||width<5)continue;
  const pavedBoulevard=road.major&&run.surface==='road-pavers';
  if(!pavedBoulevard&&!['road-asphalt','road-concrete','road-lane'].includes(run.surface))continue;
  if(road.major&&!special((a[0]+b[0])/2,(a[1]+b[1])/2)){
   run.arterial=true;
   stats.km+=length/1000;if(road.name)stats.roads.add(road.name);
   if(pavedBoulevard&&!road.oneway)run.markings=[{offset:0,kind:'center-paint'}];
   if(!run.markings.length&&road.oneway&&!road.lanes)run.markings=[{offset:0,kind:'lane-paint'}];
   run.gaps=run.gaps.map(g=>g.slice());
  }
  arm(run,a,b,1,length);arm(run,b,a,-1,length);
 }
 function clear(x,z,r){
  return !grid.at(x,z).some(line=>projectOnSegment([x,z],line).distance<line.width/2+r);
 }
 function head(x,z,dx,dz,axis,y=5.64){
  const angle=Math.atan2(dx,dz);
  batch.box('#20282b',x,y,z,.59,1.64,.32,angle);
  for(let k=0;k<3;k++){
   const h=y+.51-k*.51;
   batch.box('#161c1d',x+dx*.25,h+.211,z+dz*.25,.49,.055,.36,angle);
   lamps[axis].push([x+dx*.18,h+westGroundHeight(x,z),z+dz*.18,angle]);
  }
  stats.signals++;
 }
 function pole(x,z,dx,dz,width,axis,oneway){
  const near=oneway?0:width*.25;
  for(const side of [-1,1]){
   const offset=side*(width/2+.9),px=x-dz*offset,pz=z+dx*offset;
   if(!clear(px,pz,.32))continue;
   const angle=Math.atan2(dx,dz),arm=(offset-near)*.5;
   batch.part('stem','#626b6b',px,3.18,pz,.22,6.64,.22);
   batch.box('#465153',px,.47,pz,.42,.74,.42,angle);
   batch.box('#717b7b',x-dz*arm,6.47,z+dx*arm,Math.abs(offset+near)+.45,.16,.18,angle);
   head(x+dz*near,z-dx*near,dx,dz,axis);break;
  }
 }
 // A divided junction has several nodes. Use one reference direction
 // across its carriageways so both sides see the same light.
 const junctionAxes=makeGrid(48);
 // Work outward from the real shared road nodes. Carry the setback through
 // survey vertices and reject short internal links of divided intersections.
 for(const arms of nodes.values()){
  const major=arms.filter(a=>a.run.arterial);
  if(arms.length<3||!major.length||special(...arms[0].p))continue;
  const axis=major.reduce((a,b)=>a.run.width>=b.run.width?a:b);
  if(!arms.some(a=>Math.abs(axis.dx*a.dz-axis.dz*a.dx)>.55))continue;
  let reference=junctionAxes.at(...axis.p).find(r=>Math.hypot(r.p[0]-axis.p[0],r.p[1]-axis.p[1])<31);
  if(!reference){
   reference=axis;
   const [x,z]=axis.p;
   junctionAxes.add(axis,x-31,z-31,x+31,z+31);
  }
  const controlled=major.some(a=>Math.abs(axis.dx*a.dz-axis.dz*a.dx)>.55)||arms.length>=4;
  for(const start of arms){
   if(!start.run.arterial&&!controlled)continue;
   const half=start.run.width/2;
   let setback=half;
   for(const b of arms){
    const sin=Math.abs(start.dx*b.dz-start.dz*b.dx);
    if(sin<.45)continue;
    const dot=Math.max(0,start.dx*b.dx+start.dz*b.dz);
    setback=Math.max(setback,(b.run.width/2+half*dot)/sin);
   }
   const distance=setback+2.65;
   let a=start,s=distance;
   while(s+1.65>a.length){
    const next=nodes.get(key(a.q));
    if(next?.length!==2||s<1.65){a=null;break;}
    const b=next.find(n=>n.run!==a.run);
    if(!b||b.run.width!==a.run.width||a.dx*b.dx+a.dz*b.dz<.97){a=null;break;}
    s-=a.length;a=b;
   }
   if(!a||s<1.65)continue;
   // No stop lines or signal poles between the two halves of a junction.
   const opposite=nodes.get(key(a.q));
   if(opposite?.length>=3&&a.length-s<setback+5){
    // No isolated fragments of paint in the central median opening.
    a.run.gaps=[[a.run.chainage,a.run.chainage+a.length]];
    continue;
   }
   const {p,dx,dz,dir,run,length}=a;
   const x=p[0]+dx*s,z=p[1]+dz*s;
   if(special(x,z)||surveyedZebras.some(c=>Math.hypot(c.point[0]-x,c.point[1]-z)<7))continue;
   const center=dir===1?s:length-s;
   if(run.crossings?.some(c=>Math.abs(c.center-center)<6))continue;
   const one=run.road.oneway,incoming=!one||one===-dir;
   (run.crossings??=[]).push({center,dir,incoming,one});
   run.gaps=[...run.gaps,[run.chainage+center-3,run.chainage+center+3]].sort((a,b)=>a[0]-b[0]);
   stats.crossings++;
   if(controlled&&incoming){
    const phase=Number(Math.abs(dx*reference.dx+dz*reference.dz)<.707);
    pole(x-1.65*dx,z-1.65*dz,dx,dz,run.width,phase,one);
   }
  }
 }
 // Attach heads to the two existing Yong'an masts without a second set of poles.
 if(runs.some(r=>r.road?.name==='曙光街'&&yonganReserved(...r.a))){
  for(const [u,v,sign] of [[-2.2,23,1],[15.5,-26.8,-1]]){
   const [x,z]=yonganWorld(u,v),[a,b]=yonganWorld(u,v+sign);
   head(x,z,a-x,b-z,0,5.53);
   const [cx,cz]=yonganWorld(sign>0?-14:29.6,sign>0?1.7:-8.2);
   const [ex,ez]=yonganWorld(1,0),[ox,oz]=yonganWorld(0,0);
   pole(cx,cz,(ox-ex)*sign,(oz-ez)*sign,11.4,1,true);
  }
 }
 // Keep trunks off the opposite carriageway, existing buildings and utilities.
 // Check the same 24 m parcel seed used by the streamed courtyard generator.
 for(const run of runs){
  if(!run.arterial)continue;
  const {a,b,width,chainage,gaps}=run,L=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,angle=-Math.atan2(dz,dx);
  const spacing=Math.abs(a[0])<4200&&Math.abs(a[1])<3900?12:23;
  for(let s=spacing/2-chainage%spacing;s<L;s+=spacing){
   if(s<0||gaps.some(([lo,hi])=>chainage+s>lo-7&&chainage+s<hi+7))continue;
   for(const side of [-1,1])for(const inset of [2.5,4.6,6.8]){
    const off=side*(width/2+inset),x=a[0]+dx*s-dz*off,z=a[1]+dz*s+dx*off;
    if(!clear(x,z,1.55)||!openLandClear(x,z,1.1)||special(x,z))continue;
    const plot=landPatch(Math.floor(x/24),Math.floor(z/24));
    if((plot&&plot.kind!=='grove')||trees.at(x,z).some(t=>Math.hypot(x-t.x,z-t.z)<7))continue;
    trees.add({x,z},x-7,z-7,x+7,z+7);
    const h=4.9+Math.sin(x*.41+z*.28)*.65;
    batch.part('stem','#76573d',x,h*.35-.12,z,.26,h*.7,.26);
    batch.part('stem','#dedacc',x,.45,z,.29,1.13,.29);
    batch.part('crown','#447643',x,h*.81,z,3.65,3.5,3.46,angle);
    batch.part('crown','#73994b',x+.54,h,z-.32,2.93,2.91,2.76,angle+.8);
    for(const k of [-1,1])batch.part('crown',k>0?'#628944':'#477144',x+k*dx,.29,z+k*dz,1.53,.94,1.15,angle);
    treePositions.push({x,y:westGroundHeight(x,z),z,height:h,crown:3.65});
    stats.trees++;break;
   }
  }
 }
 const foliage=batch.finish();
 foliage.userData.treePositions=treePositions;
 for(const mesh of foliage.children)if(mesh.geometry.type==='IcosahedronGeometry')mesh.userData.seasonFoliage=true;
 const update=createSignalLamps(root,lamps,1280);
 stats.roads=[...stats.roads];root.userData.arterials=stats;
 return {root,update,stats};
}
