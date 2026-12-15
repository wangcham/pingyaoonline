import * as T from 'three';
import {addParkedScooters} from './street-scooters.js';

// Local metres on the north side of 艺苑东街. The hedges and groups of
// scooters follow the shop photographs. Leave through routes at each door.
const wine='#843e43',navy='#394357',quilt='#736978';
export const forecourtBikes=[
 [-18.93,5.24,2.87,navy],[-10.86,5.12,3.37],[-7.85,5.21,3.43,wine],[-6.71,5.42,3.27],
 [-3.57,5.34,-.26,quilt],[-2.48,5.21,-.15],[1.13,5.04,3.04],[4.76,5.28,3.29,navy],
 [8.59,5.18,3.46],[11.72,5.27,3.19,wine],[12.68,5.05,3.07],[19.34,5.22,.17],
 [-16.59,9.67,-.32],[-15.48,9.68,-.38,quilt],[-14.39,9.57,-.25],
 [27.89,10.21,3.19],[29.11,10.12,3.09,wine],[31.52,10.11,.03],[32.72,10.08,.07,navy]
].map(([u,v,angle,cover])=>({u,v,angle,cover,detail:true,side:'艺苑东街'}));
export const forecourtTrees=[[-20.7,10.4],[-11.9,13.8],[23.3,12.8],[36.72,10.4]];
export const forecourtHedges=[[-14.95,5.3,2.24],[15.78,5.32,1.69]];

function streetBins(root,box,x,v){
 const steel='#5b6260';
 box('#777675',x,.372,v,1.52,.104,.669);
 for(const j of [-1,0,1])box(steel,x+.658*j,.968,v,.062,1.148,.51);
 box('#354143',x,1.556,v,1.467,.104,.67);
 box('#8c9994',x,1.623,v,1.503,.042,.708);
 const labels=['可回收物','其他垃圾'],colors=['#246c90','#525655'];
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
 const ctx=canvas.getContext('2d');
 ctx.textAlign='center';ctx.font='bold 47px "Microsoft YaHei",sans-serif';
 for(const [i,s] of [-1,1].entries()){
  const u=x+s*.329,col=colors[i];
  box('#b1b3a9',u,.838,v,.574,.813,.51);
  box(col,u,.861,v+.263,.55,.751,.027);
  box('#242e30',u,1.37,v-.191,.58,.273,.082);
  box(steel,u,1.276,v+.012,.577,.061,.567);
  box('#c4c0af',u,.501,v+.286,.142,.021,.022);
  for(const dx of [-.241,.241])box(steel,u+dx,.855,v+.28,.018,.676,.015);
  ctx.fillStyle=col;ctx.fillRect(256*i,0,256,128);ctx.fillStyle='#fffef1';
  ctx.fillText(labels[i],128+256*i,71,191);ctx.fillRect(44+i*256,92,168,6);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const plate=new T.Mesh(new T.PlaneGeometry(1.316,.248),new T.MeshStandardMaterial({map,roughness:.84}));
 // Leave space for the central post between the two enamel signs.
 ctx.clearRect(222,0,68,128);ctx.clearRect(0,0,34,128);ctx.clearRect(478,0,34,128);
 plate.material.alphaTest=.5;plate.position.set(x,.906,v+.287);
 plate.name='艺苑东街 · 分类投放标识';plate.userData.labels=labels;root.add(plate);
}

export function addYiyuanForecourt({root,shell,floor}){
 const {box,part}=shell;
 const {meshes}=addParkedScooters(root,forecourtBikes,(_u,v)=>v<6.16?.318:.315);
 for(const m of meshes){m.name='艺苑东街 · '+m.name;m.computeBoundingSphere();}
 for(const [x,z,w] of forecourtHedges){
  floor('#69513f',x,z,w,1.23,.359,.318);
  for(const s of [-1,1]){
   box('#999180',x+s*w*.5,.414,z,.099,.185,1.39);
   for(let j=0;j<4;j++)box(j===1?'#a29b8c':'#b2a897',x+w*(j-1.5)*.25,.416,z+s*.65,w*.25-.014,.196,.107);
  }
  for(const s of [-1,1])for(let j=0;j<7;j++){
   const u=x+w*(j-3)/7,v=z+s*.42,tone=['#526636','#506231','#485d33','#65783f'][(j+s+1)%4];
   box('#384c2d',u,.712,v,w/7,.432,.421);
   part('foliage',tone,u,.913+Math.sin(j*4+s)*.03,v,.542,.312,.529,j*.07);
   part('foliage',tone,u,.746,v+.166*s,.428,.415,.223,j*.034);
  }
  for(const s of [-1,1])part('foliage','#506335',x+s*(w*.5-.149),.784,z,.454,.564,.826);
 }
 streetBins(root,box,23.824,5.264);
 // Four parked bikes and a spare locking position on the east side.
 for(let j=0;j<6;j++){
  const u=27.29+j*1.208,v=10.12;
  for(const s of [-1,1]){
   box('#535957',u,.354,v+s*.457,.18,.072,.147);
   part('stem','#a3aaa6',u,.742,v+s*.457,.058,.831,.058);
   part('globe','#a3aaa6',u,1.149,v+s*.457,.073,.072,.072);
   box('#e5b457',u,.949,v+s*.457,.061,.119,.061);
  }
  part('stem','#a3aaa6',u,1.15,v,.064,.915,.063,0,Math.PI/2);
 }
 for(const [l,r,v] of [[27.18,33.434,10.12],[-17.45,-13.51,9.61]]){
  for(const s of [-1,1])floor('#dcd8be',(l+r)/2,v+s*1.109,r-l,.056,.324,.313);
  for(const u of [l,r])floor('#dbd3b6',u,v,.058,2.21,.323,.313);
 }
 // Functional kerb detail with catch basins below the raised brick apron.
 for(const u of [-8.23,5.86,18.05,31.9]){
  const z=12.144;
  floor('#7a7970',u,z,1.093,.455,.196,.186);
  floor('#343e3c',u,z,.96,.354,.2,.19);
  for(let i=-6;i<=6;i++)floor('#606965',u+i*.076,z,.036,.36,.211,.194);
  floor('#69716d',u,z,.966,.027,.213,.2);
  box('#4e5552',u,.25,11.929,.787,.077,.02);
 }
 for(const [i,[x,z]] of forecourtTrees.entries()){
  const h=z<11.8?.321:.196;
  floor('#66503e',x,z,1.365,1.399,h+.009,h);
  for(const s of [-1,1]){
   floor('#444e49',x+s*.635,z,.055,1.298,h+.039,h);
   floor('#444e49',x,z+s*.627,1.217,.063,h+.039,h);
   floor('#555f55',x+s*.305,z,.051,1.205,h+.038,h);
   for(let j=-6;j<=6;j++){
    const side=Math.abs(j)<4;
    floor('#556054',x+j*.093,z+s*(side?.459:.301),.061,side?.283:.605,h+.035,h+.019);
   }
  }
  for(let j=0;j<23;j++){
   const a=(j+i*2)*2.398,r=.41+((j*7+i*9)%17)*.074;
   const u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;
   if(v>11.64&&v<12.05)continue;
   const top=Math.max(Math.abs(u-x),Math.abs(v-z))<.76?h+.048:v>12?.192:.323;
   part('globe',['#976c36','#ba873c','#857242','#bd9e52'][j%4],u,top,v,.108,.013,.053,a);
  }
 }
 return {bikes:forecourtBikes.length,covered:forecourtBikes.filter(p=>p.cover).length,hoops:6,drains:4,pits:forecourtTrees.length,hedges:forecourtHedges.length};
}
