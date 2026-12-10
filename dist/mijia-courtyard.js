import * as T from 'three';
import {createArchitecture} from './landmarks/architecture.js';

// Local u follows Mijia Lane towards Xingsheng Street, v runs into the
// restored lot. The parcel narrows towards its northern street frontage.
export const mijiaOrigin=[-72.1,199.45],mijiaAngle=.225;
export function mijiaWorld(u,y,v){
 const c=Math.cos(mijiaAngle),s=Math.sin(mijiaAngle);
 return [mijiaOrigin[0]+u*c+v*s,y,mijiaOrigin[1]-u*s+v*c];
}
const mijiaOutline=[[-8,2.8],[8.8,2.8],[8.7,65.5],[-12.4,65.5],[-12.1,32],[-8,32]];
export const mijiaParcel=mijiaOutline.map(([u,v])=>{const [x,,z]=mijiaWorld(u,0,v);return [x,z];});

// One small non-emissive atlas for this courtyard. The central hall has
// honey-coloured fretwork inside blue green main frames; the wing sashes
// have simpler vertical bars and their original warm timber colour.
function mijiaWindowMaterial(){
 const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const c=cv.getContext('2d');
 c.fillStyle='#322c26';c.fillRect(0,0,1024,512);
 function line(x1,y1,x2,y2,colour,width){
  c.strokeStyle=colour;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
 }
 for(let panel=0;panel<2;panel++){
  const x=panel*512;
  c.fillStyle=panel?'#433a2f':'#463c2d';c.fillRect(x+6,4,500,504);
  for(let i=0;i<1500;i++){
   c.fillStyle=i%3?'#b09a7134':'#241e1c4c';c.fillRect(x+5+i*71%498,4+(i*143+Math.floor(i/500)*19)%500,1+i%5,1+i%7);
  }
  c.strokeStyle=panel?'#8c6438':'#977242';c.lineWidth=13;c.strokeRect(x+10,11,491,490);
  if(panel===0){
   // Four tall panels across the centre hall window. Repeated square fret
   // corners and the inner diamond return are visible in the project image.
   for(let j=0;j<4;j++)for(let k=0;k<7;k++){
    const ox=x+20+j*119,oy=22+k*68;
    for(const sx of [-1,1])for(const sy of [-1,1]){
     const xx=ox+58+sx*43,yy=oy+31+sy*24;
     line(xx,yy,xx-sx*20,yy,'#b69763',3.6);line(xx,yy,xx,yy-sy*13,'#b69763',3.6);
     line(xx-sx*20,yy,xx-sx*20,yy-sy*12,'#9b7d52',3.2);
     line(ox+58,oy+31+sy*18,ox+58+sx*24,oy+31,'#9f8157',3.3);
    }
   }
   for(let j=1;j<4;j++)line(x+18+j*119,15,x+18+j*119,496,'#a17d47',9);
  }else{
   for(let j=1;j<7;j++)line(x+10+j*70,18,x+10+j*70,493,'#a47c49',8);
   for(const y of [92,124,376,415])line(x+12,y,x+499,y,'#ac8050',7);
  }
 }
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.MeshStandardMaterial({map,roughness:.95});
}

function mijiaSurfaceMaterial(kind){
 const cv=document.createElement('canvas');cv.width=cv.height=512;
 const c=cv.getContext('2d');let seed=32578;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const gray=(n,warm=0)=>'rgb('+[n+warm,n+warm*.46,n].map(Math.round).join(',')+')';
 if(kind==='brick'){
  c.fillStyle='#706e68';c.fillRect(0,0,512,512);
  for(let j=0;j<12;j++)for(let i=-1;i<9;i++){
   const x=i*64+(j%2)*32,y=j*512/12;
   c.fillStyle=gray(128+rand()*20,5);c.fillRect(x+.9,y+1.1,62.7,40.7);
   c.fillStyle='rgba(205,199,184,.2)';c.fillRect(x+2,y+1.1,61.1,1.2);
  }
 }else if(kind==='tile'){
  c.fillStyle='#83847f';c.fillRect(0,0,512,512);
  for(let i=0;i<180;i++){
   c.fillStyle=rand()>.5?'rgba(193,192,184,.055)':'rgba(51,54,55,.045)';
   c.fillRect(rand()*512,rand()*512,8+rand()*45,2+rand()*12);
  }
 }else{
  // Broad, lightly jointed grey slabs in the restored yard.
  c.fillStyle='#93918a';c.fillRect(0,0,512,512);
  for(let j=0;j<2;j++)for(let i=-1;i<4;i++){
   const x=i*256+j*128,y=j*256;
   c.fillStyle=gray(151+rand()*8,4);c.fillRect(x+.8,y+.9,254.7,254.8);
  }
 }
 for(let i=0;i<12000;i++){
  c.fillStyle=rand()>.50?'rgba(242,240,222,.085)':'rgba(48,45,42,.09)';
  c.fillRect(rand()*512,rand()*512,1+rand()*3,1+rand()*2);
 }
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
 if(kind==='yard')map.repeat.set(1.45,1.15);
 return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:kind==='brick'?.023:.012,roughness:.96,side:kind==='tile'?T.DoubleSide:T.FrontSide});
}

export function createMijiaCourtyard(materials){
 // Each colour is batched across the court. The window atlas sits behind
 // the projecting frames and does not emit light.
 const tint=(color)=>new T.MeshStandardMaterial({color,roughness:.9});
 const local={...materials,brick:mijiaSurfaceMaterial('brick'),tile:mijiaSurfaceMaterial('tile'),paving:mijiaSurfaceMaterial('yard'),
  mijiaWindow:mijiaWindowMaterial(),mijiaRed:tint('#a44e40'),mijiaTeal:tint('#496b61'),
  mijiaClay:tint('#a37a50'),mijiaGold:tint('#c09f67'),mijiaSoot:tint('#3e3934'),mijiaWash:tint('#d8cfb9')};
 const a=createArchitecture(local),records=[];
 const box=(m,u,y,v,w,h,d,fine=false)=>a.box(m,u,y,v,w,h,d,0,fine);
 const beam=(m,start,end,width,fine=true)=>a.beam(start,end,width,m,fine);
 const record=(u,v,w,d,top)=>{
  const [x,,z]=mijiaWorld(u,0,v);records.push({x,z,w,d,angle:mijiaAngle,height:top});
 };
 const solid=(mat,u,v,w,d,bottom,top)=>{
  box(mat,u,(top+bottom)/2,v,w,top-bottom,d);record(u,v,w,d,top);
 };
 function mesh(positions,mat,fine=false){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();
  a.add(g,mat,[0,0,0],[1,1,1],0,fine);g.dispose();
 }
 const quad=(list,aa,b,c,d)=>list.push(...aa,...b,...c,...aa,...c,...d);
 function pitched(u,v,length,depth,eave,rise,alongDepth=false,detailed=false){
  const hw=length/2,hd=depth/2,top=[],ends=[],caps=[],soffit=[];
  const pos=(x,y,z)=>alongDepth?[u+z,y,v+x]:[u+x,y,v+z];
  const bending=(x,t)=>eave+rise*(.66*t+.34*t*t)+(detailed?.20:.09)*(Math.abs(x)/hw)**9*(1-t);
  const profile=(x,t,sign,up=0)=>pos(x,bending(x,t)+up,sign*hd*(1-t));
  for(const sign of [-1,1]){
   for(let j=0;j<5;j++)for(let k=-9;k<9;k++){
    const p=(i,f)=>profile(i*hw/9,f/5,sign),a=p(k,j),b=p(k+1,j),c=p(k+1,j+1),d=p(k,j+1);
    const face=(sign===1)!==alongDepth?[a,b,c,d]:[a,d,c,b];
    quad(top,...face);
    if(j===0)quad(soffit,...[...face].reverse().map(([x,y,z])=>[x,y-.118,z]));
   }
   for(let k=-10;k<10;k++){
    const x=k*hw/10,xx=(k+1)*hw/10;
    beam('gateWood',profile(x,0,sign,-.107),profile(xx,0,sign,-.107),.14);
   }
   if(detailed){
    const n=Math.ceil(hw/.176);
    for(let k=-n;k<=n;k++){
     const x=k/n*hw,w=k===n||k===-n?.076:.045;
     for(let j=0;j<5;j++)for(const side of [-1,1]){
      const t=j/5,tt=(j+1)/5;
      const face=[profile(x,t,sign,.052),profile(x,tt,sign,.052),profile(x+side*w,tt,sign,.005),profile(x+side*w,t,sign,.005)];
      if((side===sign)!==alongDepth)face.reverse();
      quad(caps,...face);
     }
     if(k%2===0){
      const [xx,yy,zz]=profile(x,0,sign);
      beam('mijiaClay',pos(x,yy-.19,sign*(hd-.37)),[xx,yy-.117,zz],.078);
     }
    }
   }
   for(const side of [-1,1])for(let j=0;j<5;j++){
    const x=side*(hw-.34),lo=j/5,hi=(j+1)/5;
    const foot=t=>pos(x,eave-.12,sign*hd*(1-t));
    const face=[foot(lo),profile(x,lo,sign,-.065),profile(x,hi,sign,-.065),foot(hi)];
    if((side===sign)!==alongDepth)face.reverse();
    quad(ends,...face);
   }
  }
  mesh(top,'tile');mesh(ends,'brick');mesh(soffit,'wood',true);if(caps.length)mesh(caps,'tile',true);
  beam('tile',pos(-hw-.05,eave+rise+.075,0),pos(hw+.05,eave+rise+.075,0),.22,false);
  if(detailed)for(const side of [-1,1]){
   // Simple seated finials; exact carved motifs are not resolved.
   beam('tile',pos(side*(hw-.20),eave+rise+.07,0),pos(side*(hw-.07),eave+rise+.34,0),.14);
   beam('tile',pos(side*(hw-.07),eave+rise+.34,0),pos(side*(hw-.145),eave+rise+.39,0),.12);
  }
 }
 function screen(u,y,v,w,h,dir,wing=false){
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(wing?.502:.002)+uv.getX(i)*.496,.005+uv.getY(i)*.990);
  a.add(g,'mijiaWindow',[u,y,v],[1,1,1],dir,true,true);g.dispose();
  const side=Math.sin(dir),front=Math.cos(dir),x=u+side*.050,z=v+front*.050,mat=wing?'mijiaClay':'mijiaTeal';
  for(const sy of [-1,1])a.box(mat,x,y+sy*h/2,z,w+.12,.093,.12,dir,true);
  for(const sx of [-1,1])a.box(mat,x+sx*w/2*front,y,z-sx*w/2*side,.11,h+.10,.12,dir,true);
  if(!wing)for(const sx of [-1,0,1])a.box('mijiaClay',x+sx*w*.25*front,y,z-sx*w*.25*side,.040,h,.057,dir,true);
 }
 function spandrel(u,v,reverse){
  const s=new T.Shape();
  s.moveTo(0,0);s.lineTo(.02,.61);s.lineTo(.79,.61);s.lineTo(.79,.51);
  s.quadraticCurveTo(.67,.51,.59,.40);s.quadraticCurveTo(.53,.26,.39,.29);
  s.quadraticCurveTo(.31,.30,.28,.19);s.quadraticCurveTo(.23,.11,.13,.13);s.lineTo(.09,.03);s.closePath();
  const hole=new T.Path();hole.absellipse(.30,.43,.072,.038,0,Math.PI*2,true,0);s.holes.push(hole);
  const cut=new T.ExtrudeGeometry(s,{depth:.083,curveSegments:6,bevelEnabled:false});
  if(reverse){cut.rotateY(Math.PI);cut.translate(0,0,.083);}
  a.add(cut,'mijiaGold',[u,2.53,v],[1,1,1],0,true);cut.dispose();
 }
 // North row reaches the lane. The unlabelled passage at its east end is
 // a circulation estimate, distinguished from the photographed inner door.
 const frontV=6.63;
 solid('brick',-.40,frontV,13.68,5.38,.10,3.20);
 solid('brick',8.32,frontV,.42,5.38,.10,3.20);
 box('gateWood',7.24,2.97,frontV,1.78,.48,5.38);
 pitched(.57,frontV,16.0,6.15,3.17,1.31,false,true);
 const floor=.145;a.groundPolygon(mijiaOutline,'paving',floor);
 a.groundPolygon([[6.32,2.22],[8.15,2.22],[8.15,2.8],[6.32,2.8]],'paving',floor);
 // Documented restored front: a three-bay grey brick facade, two red
 // porch columns, a through-door between two warm fretwork screens.
 const axis=1.62,porch=20.58,frontWall=22.04,backWall=28.68,clear=.71,eave=3.64;
 const mainLeft=-6.67,mainRight=8.39;
 for(const side of [-1,1]){
  const edge=side<0?mainLeft:mainRight,inside=axis+side*clear,mid=(inside+edge)/2,width=Math.abs(edge-inside);
  solid('brick',mid,(frontWall+backWall)/2,width,backWall-frontWall,.11,eave);
  box('mijiaSoot',inside+side*.08,1.60,frontWall+.76,.13,2.20,1.29,true);
  box('mijiaClay',inside,1.63,frontWall-.08,.095,2.22,.17);
  record(inside,frontWall-.08,.095,.17,2.74);
  const win=axis+side*2.84;screen(win,1.93,frontWall-.020,1.59,1.40,Math.PI);
  const u=axis+side*1.52;
  box('stone',u,.635,porch,.40,.115,.40);a.column(u,.69,porch,.15,.19,'stone');
  a.column(u,.84,porch,2.26,.134,'mijiaRed');box('wood',u,3.18,porch,.34,.23,.39);
  record(u,porch,.38,.38,3.1);
  for(const k of [-1,1])spandrel(u+k*.08,porch-.105,k<0);
 }
 box('gateWood',axis,3.13,frontWall-.053,1.72,.64,.19);box('mijiaClay',axis,2.79,frontWall-.137,1.60,.105,.11,true);
 box('gateWood',axis,3.24,porch,12.95,.29,.44);
 box('mijiaTeal',axis,3.42,porch,13.21,.135,.46,true);
 for(const side of [-1,1])for(const u of [mainLeft+.68,mainRight-.75]){
  beam('gateWood',[u,3.22,porch+side*.28],[u,3.52,porch+side*.88],.15);
 }
 pitched((mainLeft+mainRight)/2,24.88,15.80,9.25,eave,1.87,false,true);
 box('mijiaSoot',axis,2.81,(backWall+frontWall)/2,1.55,.17,backWall-frontWall,true);
 // Opposed wings each have a pale wash above a grey brick skirt. Door and
 // window surrounds remain proud of the plaster, as in the project photo.
 for(const side of [-1,1]){
  const inner=side<0?-2.20:5.85,outer=side<0?-7.20:8.43,mid=(inner+outer)/2,w=Math.abs(inner-outer),length=10.14,vc=15.58;
  solid('brick',mid,vc,w,length,.10,3.02);
  const face=inner-side*.015;
  box('mijiaWash',face,1.99,vc,.065,1.88,length-.18);
  box('stone',face,1.09,vc,.09,.12,length-.1,true);
  box('mijiaTeal',face-side*.08,2.99,vc,.15,.15,length+.12,true);
  box('mijiaRed',face-side*.13,3.14,vc,.22,.13,length+.10,true);
  spandrel(inner-side*.06,porch-.105,side>0);
  for(const vv of [12.20,15.32,18.67]){
   const dir=side<0?Math.PI/2:-Math.PI/2;
   if(vv===15.32){
    box('mijiaClay',face-side*.09,1.64,vv,.11,2.18,1.11,true);
    screen(face-side*.16,1.93,vv,.83,1.17,dir,true);
   }else screen(face-side*.10,1.91,vv,1.53,1.39,dir,true);
  }
  pitched(mid,vc,length+1.02,w+1.03,3.26,.97,true,true);
  box('stone',inner-side*.35,.255,vc,.79,.22,length+.09);
 }
 // Further south the imagery resolves transverse and longitudinal roof
 // masses. Give them plain courtyard faces without assigning room uses.
 for(const [u,v,w,d,h,along] of [
  [-3.54,39.10,5.02,13.92,3.18,true],[5.59,39.38,5.25,14.08,3.22,true],
  [.20,48.11,16.45,4.97,3.58,false],[-7.43,53.69,5.04,6.90,3.12,true],
  [5.27,55.45,6.16,8.60,3.14,true],[-.96,62.32,18.86,5.42,3.33,false]
 ]){
  solid('brick',u,v,w,d,.1,h);
  pitched(u,v,(along?d:w)+.48,(along?w:d)+.50,h,along?1.03:1.32,along);
 }
 // The line of short steps and the low terrace continue across the portal.
 // A separate walkable mesh avoids registering tiled roof slopes as steps.
 const group=a.finish(),solids=[];
 // The timber is batched by finish. The combined bounds of two jambs
 // span the opening; use the individual jamb and column records instead.
 const withColliders=new Set([local.mijiaRed,local.mijiaClay,local.mijiaSoot]);
 group.traverse(mesh=>{if(mesh.isMesh&&withColliders.has(mesh.material))mesh.userData.hasDetailedCollider=true;});
 for(let i=1;i<=3;i++){
  const h=floor+i*.147;solids.push([1.825,h,porch-(3-i+.5)*.28,7.86,.28]);
 }
 solids.push([1.825,floor+3*.147,(porch+backWall)/2,7.86,backWall-porch]);
 for(let i=0;i<3;i++)solids.push([axis,floor+(3-i)*.147,backWall+(i+.5)*.30,2.0,.30]);
 const walk=new T.InstancedMesh(new T.BoxGeometry(1,1,1),materials.stone,solids.length),transform=new T.Object3D();
 solids.forEach(([u,h,v,w,d],i)=>{transform.position.set(u,(h+.12)/2,v);transform.scale.set(w,h-.12,d+.006);transform.updateMatrix();walk.setMatrixAt(i,transform.matrix);});
 walk.computeBoundingSphere();walk.castShadow=walk.receiveShadow=true;walk.userData.walkableStairs=true;group.add(walk);
 group.position.set(mijiaOrigin[0],0,mijiaOrigin[1]);group.rotation.y=mijiaAngle;
 group.name='米家巷12号 · 修缮院落';group.userData.heightRecords=records;
 return group;
}
