import * as T from 'three';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {createUrbanBatch} from './urban-batch.js';

// GCJ-02 satellite tile 212743/101856 at z18. Local +v points to 上西关街.
export const xingpingGate={x:-2607,z:1081.83,angle:-Math.PI+Math.atan2(2.89,16.85)};
export const xingpingView={eye:[-2612.75,2.4,1048.31],target:[-2607,4.2,1081.83]};
const xpCos=Math.cos(xingpingGate.angle),xpSin=Math.sin(xingpingGate.angle);
export function xingpingWorld(u,v){
 return [xingpingGate.x+u*xpCos+v*xpSin,xingpingGate.z-u*xpSin+v*xpCos];
}
function xingpingLocalU(x,z){return (x-xingpingGate.x)*xpCos-(z-xingpingGate.z)*xpSin;}
const xingpingCourtOutline=[[-11.6,39.4],[13,39.4],[13,23],[14.1,9],[14.1,-4.25],[7.5,-6],[7.5,-31],[-7.5,-31],[-7.5,-6],[-13.65,-4.25],[-13.65,9],[-11.6,23]];
const xingpingCourtRing=xingpingCourtOutline.map(([u,v])=>xingpingWorld(u,v));
export function xingpingCourtIntersects(ring){
 if(!ring.some(([x,z])=>Math.abs(x-xingpingGate.x)<90&&Math.abs(z-xingpingGate.z)<74))return false;
 return clearancePolygonsOverlap(ring,xingpingCourtRing);
}
// Keep the two ends of a previously continuous roof at their original locations.
// A very short sliver of an inferred edge shop cannot support a separate shop bay.
export function splitXingpingRow(p,left,right){
 const center=xingpingLocalU(p.x,p.z),projection=Math.cos(p.angle-xingpingGate.angle);
 const cuts=[(left-center)/projection,(right-center)/projection].sort((a,b)=>a-b);
 const lo=-p.w/2,hi=p.w/2;
 if(cuts[0]>=hi||cuts[1]<=lo)return [p];
 return [[lo,Math.min(hi,cuts[0])],[Math.max(lo,cuts[1]),hi]].filter(([a,b])=>b-a>=3.7).map(([a,b])=>{
  const t=(a+b)/2,w=b-a,x=p.x+t*Math.cos(p.angle),z=p.z-t*Math.sin(p.angle);
  return {...p,id:p.id+(xingpingLocalU(x,z)>right?'-west':'-east'),x,z,w,u:(p.u??p.x)+x-p.x,v:(p.v??p.z)+z-p.z,ring:clearanceRect(x,z,w,p.d,p.angle)};
 });
}

// The bright roofs on either side of the portal are distinct from their long
// northward shadows. The west building's lower podium projects toward the street.
export function xingpingRoofContext(block){
 const source='https://webst01.is.autonavi.com/appmaptile?style=6&x=212743&y=101856&z=18';
 const prepared=block.buildings.flatMap(p=>{
  if(p.id==='C04-10-12')return splitXingpingRow(p,-15.2,16.3);
  if(p.id!=='C04-10-17')return [p];
  const cut=7.7/2,x=p.x-Math.sin(p.angle)*cut,z=p.z-Math.cos(p.angle)*cut,d=p.d-2*cut;
  return [{...p,x,z,u:x-block.origin[0],v:z-block.origin[1],d,ring:clearanceRect(x,z,p.w,d,p.angle)}];
 });
 for(const [side,u,v,w,d] of [['west',41.4,-18.03,66.55,14.15],['east',-46.65,-17.10,49.45,15.55]]){
  const [x,z]=xingpingWorld(u,v),angle=xingpingGate.angle+Math.PI;
  prepared.push({id:'xingping-tower-'+side,name:'兴平家园'+(side==='west'?'西':'东')+'侧住宅',xingpingTower:true,x,z,u:x-block.origin[0],v:z-block.origin[1],w,d,angle,rotation:angle,
   ring:clearanceRect(x,z,w,d,angle),type:'residential',levels:11,levelsEstimateRange:[9,15],storeyHeight:3.05,color:'#c5aa7b',pitched:false,frontage:false,
   heightSource:'facade-photo-and-shadow-estimate',confidence:.44,estimated:true,footprintEstimated:true,footprintSource:source});
 }
 return prepared;
}

export function addXingpingTowerFace(b,at,box,glass){
 const floors=b.levels,storey=b.h/floors;
 for(let side=0;side<4;side++){
  const a=side*Math.PI/2,cs=Math.cos(a),sn=Math.sin(a),span=side%2?b.d:b.w,edge=(side%2?b.w:b.d)/2;
  const count=Math.max(3,Math.round(span/3.7)),bay=span/count;
  const f=(fn,col,u,y,off,w,h,d)=>at(fn,col,u*cs+(edge+off)*sn,y,-u*sn+(edge+off)*cs,w,h,d,a);
  for(let i=0;i<count;i++){
   const u=(i+.5)*bay-span/2,projected=i%4===1||i%4===2,offset=projected?.38:.01;
   if(projected)f(box,'#c9ac7b',u,b.h/2,.19,bay-.08,b.h,.39);
   for(let level=0;level<floors;level++){
    const y=(level+.57)*storey,w=bay*(projected?.80:.54),h=storey*(projected?.61:.49);
    f(box,'#a29275',u,y,offset+.055,w+.13,h+.13,.095);
    f(glass,'#66777a',u,y,offset+.121,w,h,.052);
    f(box,'#b3b3a1',u,y,offset+.16,.051,h,.043);
    if(projected)f(box,'#bbb8a4',u,y+.23,offset+.161,w,.041,.044);
    f(box,'#cfc1a2',u,y-h/2-.055,offset+.115,w+.15,.11,.23);
   }
  }
 }
}

function xingpingHip(){
 const [a,b,c,d,e,f]=[[-.5,0,.5],[.5,0,.5],[.5,0,-.5],[-.5,0,-.5],[-.33,1,0],[.33,1,0]];
 const vertices=[a,b,f,a,f,e,b,c,f,c,d,e,c,e,f,d,a,e];
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));g.computeVertexNormals();return g;
}

export function addXingpingEntrance(site,origin){
 const root=new T.Group();root.name='上西关街 · 兴平家园正门';root.rotation.y=xingpingGate.angle;
 root.position.set(xingpingGate.x-origin[0],0,xingpingGate.z-origin[1]);root.userData.heightRecords=[];site.root.add(root);
 const batch=createUrbanBatch(root,{shapes:{xingpingRoof:xingpingHip(),xingpingStone:new T.SphereGeometry(.5,18,12)}});
 const box=batch.box,part=batch.part,grade=.285,materialCache=new Map();
 function material(color){if(!materialCache.has(color))materialCache.set(color,new T.MeshStandardMaterial({color,roughness:.85,side:T.DoubleSide}));return materialCache.get(color);}
 function face(name,g,color,x,y,z){const m=new T.Mesh(g,material(color));m.name=name;m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=true;root.add(m);return m;}
 function record(name,u,v,w,d,height){
  const [x,z]=xingpingWorld(u,v);
  root.userData.heightRecords.push({id:'xingping-'+name,name:'兴平家园 · '+name,x,z,w,d,height,angle:xingpingGate.angle,ring:clearanceRect(x,z,w,d,xingpingGate.angle),estimated:true});
 }
 // The road kerb is 39.85 m from the roof centre. Join its existing outer apron.
 for(const outline of [xingpingCourtOutline.slice(2),[xingpingCourtOutline[0],xingpingCourtOutline[1],xingpingCourtOutline[2],xingpingCourtOutline.at(-1)]]){
  const slab=new T.Shape(outline.map(([u,v])=>new T.Vector2(u,-v))),sg=new T.ShapeGeometry(slab);sg.rotateX(-Math.PI/2);
  for(let i=0;i<sg.attributes.position.count;i++){
   const v=sg.attributes.position.getZ(i);sg.attributes.position.setY(i,grade-.069*Math.max(0,(v-23)/(39.4-23)));
  }
  sg.computeVertexNormals();const surface=face('兴平家园出入口混凝土前场',sg,'#afa99b',0,0,0);surface.castShadow=false;
 }
 // Fine saw-cuts in the public-facing concrete. Stop before the tapered footway.
 for(const v of [6,11.3,16.6,21.9])box('#9d978c',0,grade+.004,v,22.9,.008,.019);
 for(const u of [-10.25,-6.75,6.75,10.25])box('#9d978c',u,grade+.006,12.3,.019,.009,24.4);
 const cream='#c8c4b5',stone='#b5b1a5',dark='#575958',trim='#a09d90';
 function pier(u,w,d,h){
  box(cream,u,grade+h/2,0,w,h,d);box(trim,u,grade+.18,0,w+.12,.36,d+.13);
  box('#9d736b',u,grade+.34,d/2+.077,w*.59,.31,.028);
  for(const y of [1.42,2.62,3.82])if(y<h)box('#b3b1a5',u,grade+y,d/2+.006,w,.015,.016);
  record('门柱'+u,u,0,w,d,h+grade);
 }
 const beam=4.93,houseTop=8.86,h=houseTop-beam,bodyW=15.55,d=6.86;
 for(const side of [-1,1]){
  const u=side*7.12;pier(u,1.31,d,beam);
  box('#a54c42',u,grade+2.23,3.47,.31,2.12,.055);
  for (const y of [1.31,3.15])box('#ba7054',u,grade+y,3.501,.25,.03,.018);
 }
 box(stone,0,grade+beam+.16,0,bodyW,.32,d);
 box('#585a59',0,grade+beam-.028,0,12.95,.055,d-.05);
 for(const u of [-4.4,0,4.4])for(const v of [-1.72,1.72])box('#d7d6c6',u,grade+beam-.064,v,.43,.028,.38);
 box(cream,0,grade+beam+h/2,0,bodyW,h,d);
 box('#aca99c',0,grade+beam+.065,0,bodyW+.18,.13,d+.15);
 box('#a44843',0,grade+beam+.30,d/2+.044,.82,.25,.06);
 box('#b5b3a5',0,grade+houseTop-.08,0,bodyW+.17,.17,d+.14);
 for(const u of [-6.48,-3.85,3.85,6.48])box('#b9b6a9',u,grade+beam+h/2,3.438,.016,h-.22,.018);
 box(dark,0,grade+houseTop+.105,0,16.58,.21,7.97);
 part('xingpingRoof','#5a6264',0,grade+houseTop+.209,0,16.58,.68,7.97);
 box('#626a68',0,grade+houseTop+.883,0,11.05,.105,.15);
 function arch(u){
  const w=1.59,edge=grade+6.19,leg=1.34,r=w/2,front=d/2;
  function panel(rad,legHeight,col,z,name){
   const sh=new T.Shape();sh.moveTo(-rad,0);sh.lineTo(rad,0);sh.lineTo(rad,legHeight);sh.absarc(0,legHeight,rad,0,Math.PI,false);sh.closePath();
   face(name,new T.ShapeGeometry(sh,22),col,u,edge,z);
  }
  panel(r+.118,leg,'#a09d92',front+.033,'兴平家园圆拱窗石套');
  panel(r+.05,leg,'#d0cfc2',front+.048,'兴平家园圆拱窗压边');
  panel(r,leg,'#556970',front+.062,'兴平家园圆拱玻璃');
  box('#71868a',u,edge+.42,front+.077,w-.06,.77,.02);
  box('#aab4b0',u,edge+.66,front+.096,.046,1.33,.023);box('#aab4b0',u,edge+.81,front+.099,w,.052,.026);
  box('#b0b8b3',u,edge+leg,front+.094,w,.055,.026);box('#a29e92',u,edge-.036,front+.067,w+.31,.077,.24);
 }
 arch(-4.9);arch(4.9);
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
 const ctx=canvas.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#a4433f';ctx.font='bold 183px "KaiTi","FangSong","Microsoft YaHei",serif';
 Array.from('兴平家园').forEach((ch,i)=>ctx.fillText(ch,140+i*249,138,214));
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(7.03,1.8),new T.MeshStandardMaterial({map,transparent:true,alphaTest:.19,roughness:.83}));
 sign.position.set(0,grade+7.46,3.476);sign.name='兴平家园四字红色门额';root.add(sign);
 for(const side of [-1,1]){
  const mid=side*10.38,front=2.57;pier(side*12.54,.58,4.65,3.82);
  box(stone,mid,grade+3.25,-.015,4.44,1.19,4.68);
  box('#737973',mid,grade+3.66,front-.17,3.33,.51,.08);
  for(const off of [-1.67,-.47,.70,1.67])box('#b7b7a9',mid+off,grade+3.66,front-.11,.062,.54,.07);
  box('#666761',mid,grade+3.94,-.015,5.3,.19,5.38);
  part('xingpingRoof','#646966',mid,grade+4.035,-.015,5.32,.70,5.39);
  box('#b4b2a3',mid,grade+2.68,-.015,4.53,.12,4.78);
 }
 // Flat-roof keeper's booth inside the opening, with a deep door reveal.
 const bv=-2.4,bw=2.63,bd=3.24,bh=3.14;
 box(stone,0,grade+bh/2,bv-.31,bw,bh,bd-.62);
 for(const side of [-1,1]){
  box('#beb9aa',side*.99,grade+bh/2,bv+bd/2-.32,.64,bh,.64);
  box('#516668',side*(bw/2+.012),grade+1.69,bv-.23,.045,1.21,1.32);
  box('#90958a',side*(bw/2+.042),grade+1.84,bv-.23,.03,.05,1.31);
 }
 box('#40575b',0,grade+1.25,bv+bd/2-.602,1.24,2.5,.052);
 box('#adb0a4',0,grade+2.28,bv+bd/2-.566,1.20,.07,.077);box('#798980',.45,grade+1.18,bv+bd/2-.55,.052,.4,.06);
 box('#b9b3a4',0,grade+3.18,bv,bw+.32,.21,bd+.32);box('#948f85',0,grade+3.35,bv,bw+.47,.13,bd+.46);record('岗亭',0,bv,bw,bd,3.45);
 function island(radius,front,back,lift,color,name){
  const sh=new T.Shape();sh.moveTo(-radius,back);sh.lineTo(-radius,front);
  sh.absarc(0,front,radius,Math.PI,0,true);sh.lineTo(radius,back);sh.absarc(0,back,radius,0,Math.PI,true);sh.closePath();
  const g=new T.ExtrudeGeometry(sh,{depth:lift,bevelEnabled:false,curveSegments:15});g.rotateX(-Math.PI/2);face(name,g,color,0,grade,0);
 }
 // Shape coordinates use -v. The rounded ends clear both vehicle approaches.
 island(2.12,-6.25,-14.65,.205,'#b7b4a6','兴平家园分流岛石沿');island(1.90,-6.25,-14.65,.219,'#766c59','兴平家园分流岛种植土');
 for(let row=0;row<7;row++)for(const col of [-1,0,1]){
  const u=col*(row===0||row===6?.72:1.12)+.14*Math.sin(row*2+col),v=5.9+row*1.48+.20*Math.cos(row-col);
  part('foliage',['#646a4e','#62684e','#727754'][(row+col+7)%3],u,grade+.67,v,1.44+.13*Math.cos(row),.72+.18*Math.sin(row+col),1.76,.6*row);
 }
 part('stem','#74624b',.05,grade+1.23,8.1,.21,2.14,.21);
 for(const [u,y,v,w,ht,dp] of [[-.3,1.38,8.1,1.8,.86,1.49],[.38,1.95,8.2,1.53,.77,1.21],[-.12,2.5,8,1.24,.69,1.05],[.04,2.93,8.2,.86,.55,.71]])part('foliage','#4c634d',u,grade+y,v,w,ht,dp);
 for(const [i,[u,v]] of [[-2.35,18.7],[2.36,18.7],[.01,21.4]].entries()){
  box('#aaa394',u,grade+.057,v,.55,.114,.55);part('xingpingStone','#ada695',u,grade+.46,v,.72,.73,.72);record('石球'+(i+1),u,v,.66,.66,.80);
 }
 batch.finish();return ()=>map.dispose();
}
