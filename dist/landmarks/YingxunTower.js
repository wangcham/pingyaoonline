import * as T from 'three';
import {addGateTowerRoofSkirt} from './GongjiTower.js';

// The long face with the blue plaque faces the southern barbican (+v).
// The upper floor is on the cantilevered balcony; the third eave covers
// the roof timbers, and does not enclose another occupied storey.
export function addYingxunTower(a,p){
 const deck=p.deckY??10.70,c=Math.cos(p.angle),s=Math.sin(p.angle);
 const point=(u,y,v)=>[p.x+c*u+s*v,deck+y,p.z-s*u+c*v];
 const box=(mat,u,y,v,w,h,d,fine=false)=>a.box(mat,...point(u,y,v),w,h,d,p.angle,fine);
 const post=(mat,u,y,v,h,r,fine=false)=>a.column(...point(u,y,v),h,r,mat,fine);
 const beam=(mat,start,end,width,fine=true)=>a.beam(point(...start),point(...end),width,mat,fine);
 const add=(g,mat,u=0,y=0,v=0,sizes=[1,1,1],yaw=0,fine=true)=>a.add(g,mat,point(u,y,v),sizes,p.angle+yaw,fine);
 const cube=new T.BoxGeometry(),paintCubes=new Map();
 function tintGeometry(g,color){
  const tint=new T.Color(color),colors=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<colors.length;i+=3){colors[i]=tint.r;colors[i+1]=tint.g;colors[i+2]=tint.b;}
  g.setAttribute('color',new T.BufferAttribute(colors,3));return g;
 }
 function paint(color,u,y,v,w,h,d,fine=true){
  if(!paintCubes.has(color))paintCubes.set(color,tintGeometry(cube.clone(),color));
  add(paintCubes.get(color),'wood',u,y,v,[w,h,d],0,fine);
 }
 function mesh(positions,mat,fine=false,tint=null){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();
  if(tint)tintGeometry(g,tint);add(g,tint?'wood':mat,0,0,0,[1,1,1],0,fine);g.dispose();
 }
 function roofSurface(vertices,mat,fine=false){
  if(mat!=='tile')return mesh(vertices,mat,fine);
  const positions=[],colours=[];
  const base=new T.Color(fine?'#85887c':'#74786e');
  for(let i=0;i<vertices.length;i+=9){
   const p=vertices.slice(i,i+3),q=vertices.slice(i+3,i+6),r=vertices.slice(i+6,i+9);
   const ny=(q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2]);
   const shade=.91+.09*Math.sin(Math.floor((p[0]+r[0])*1.9)*9+Math.floor((p[2]+r[2])*2)*1.7);
   const face=ny<0?[p,r,q]:[p,q,r];
   for(const v of face){positions.push(...v);colours.push(base.r*shade,base.g*shade,base.b*shade);}
   // Both slopes close on the ridge above the gable. When looking up
   // between the brackets the far roof must still have an interior face.
   if(!fine)for(const v of face.toReversed()){positions.push(...v);colours.push(.061,.047,.035);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colours,3));g.computeVertexNormals();
  add(g,'wood',0,0,0,[1,1,1],0,fine);g.dispose();
 }
 const roof=(...args)=>addGateTowerRoofSkirt({beam,mesh:roofSurface},...args);
 function band(mat,w,d,y,h,t,fine=false){
  for(const side of [-1,1]){box(mat,0,y,side*d/2,w,h,t,fine);box(mat,side*w/2,y,0,t,h,d,fine);}
 }
 function paintedBand(color,w,d,y,h,t,fine=true){
  for(const side of [-1,1]){paint(color,0,y,side*d/2,w,h,t,fine);paint(color,side*w/2,y,0,t,h,d,fine);}
 }
 const jade='#506c65',blue='#3d4e60',green='#4e6354',turquoise='#397d7f',ochre='#a58b57';
 function columns(width,depth,base,head,r,lower){
  // Measured in the full frontal photograph. The central bay is over
  // twice the width of either end bay; the intermediate bays are distinct.
  const xs=[-.5,-.365,-.151,.151,.365,.5].map(t=>t*width);
  const zs=[-.5,-.27,0,.27,.5].map(t=>t*depth);
  const grid=xs.flatMap(x=>[[x,-depth/2],[x,depth/2]]);
  for(const side of [-1,1])for(const z of zs.slice(1,-1))grid.push([side*width/2,z]);
  for(const [u,v] of grid){
   let foot=base;
   if(lower){
    box('stone',u,base+.045,v,.59,.09,.59);post('stone',u,base+.09,v,.135,.282);
    post('stone',u,base+.222,v,.095,.242);foot+=.317;
   }
   post('wood',u,foot,v,head-foot,r);
   if(lower)post('wood',u,foot+.12,v,.28,r*1.022,true);
  }
  band('wood',width+.33,depth+.29,head-.11,.32,.25);
  paintedBand(blue,width+.35,depth+.31,head-.14,.085,.26);
 }
 // One bracket combines two perpendicular stepped arms and a smaller
 // saddle at their crossing. Four rows show separately under the three
 // eaves and under the projecting upper floor in the 2019 side view.
 const arms=new Map();
 function arm(color,u,y,v,width,depth,scale,angle){
  if(!arms.has(color)){
   const profile=new T.Shape();
   profile.moveTo(-.50,.16);profile.lineTo(-.50,.035);profile.quadraticCurveTo(-.44,-.10,-.30,-.12);
   profile.lineTo(-.18,-.12);profile.lineTo(-.125,-.19);profile.lineTo(.125,-.19);profile.lineTo(.18,-.12);profile.lineTo(.30,-.12);
   profile.quadraticCurveTo(.44,-.10,.50,.035);profile.lineTo(.50,.16);profile.lineTo(.381,.16);profile.lineTo(.381,.069);
   profile.lineTo(-.381,.069);profile.lineTo(-.381,.16);profile.closePath();
   const g=new T.ExtrudeGeometry(profile,{depth:1,bevelEnabled:false,curveSegments:2});g.translate(0,0,-.5);arms.set(color,tintGeometry(g,color));
  }
  add(arms.get(color),'wood',u,y,v,[width,scale,depth],angle);
 }
 function brackets(w,d,y,scale){
  for(let side=0;side<4;side++){
   const long=side<2,dir=side%2?1:-1,len=long?w:d,count=long?10:7;
   const at=(along,out)=>long?[along,dir*(d/2+out)]:[dir*(w/2+out),along];
   const block=(color,u,out,h,along,high,across)=>{
    const [x,z]=at(u,out);paint(color,x,h,z,long?along:across,high,long?across:along);
   };
   for(let i=long?0:1;i<=count-(long?0:1);i++){
    const u=(i/count-.5)*len,k=scale,vary=i%2?green:blue;
    block('#50463e',u,0,y,.32*k,.16*k,.33*k);
    for(let n=0;n<2;n++){
     const off=n*.19*k,high=y+(.18+.22*n)*k,[x,z]=at(u,off);
     arm(vary,x,high,z,(.64+.23*n)*k,.18*k,.72*k,long?0:Math.PI/2);
     if(n){
      const [cx,cz]=at(u,off+.18*k);arm(jade,cx,high+.065*k,cz,.83*k,.155*k,.66*k,long?Math.PI/2:0);
     }
    }
    block('#837957',u,.40*k,y+.55*k,.41*k,.095*k,.33*k);
   }
  }
 }
 function soffit(w,d,y,innerW,innerD,rise,lift){
  const faces=[],rafters=[];
  for(let k=0;k<4;k++){
   const long=k<2,sign=k%2?1:-1;
   const pt=(u,t)=>{
    const width=(w+(innerW-w)*t)/2,depth=(d+(innerD-d)*t)/2;
    const h=y-.145+rise*(.46*t+.54*t*t)+lift*Math.abs(u)**6*(1-t)**2;
    return long?[u*width,h,sign*depth]:[sign*width,h,u*depth];
   };
   for(let i=0;i<16;i++)for(let j=0;j<3;j++){
    const u=i/8-1,next=(i+1)/8-1,t=j/3,n=(j+1)/3,q=[pt(u,t),pt(next,t),pt(next,n),pt(u,n)];
    const dx=q[1][0]-q[0][0],dz=q[1][2]-q[0][2],ex=q[2][0]-q[0][0],ez=q[2][2]-q[0][2];
    if(dz*ex-dx*ez>0)q.reverse();faces.push(...q[0],...q[1],...q[2],...q[0],...q[2],...q[3]);
   }
   const count=Math.floor((long?w:d)/.28),du=.062/(long?w:d);
   for(let i=0;i<count;i++)for(let j=0;j<2;j++){
    const u=(i+.5)*2/count-1,t=j*.35,n=t+.35,q=[pt(u-du,t),pt(u+du,t),pt(u+du,n),pt(u-du,n)];
    for(const v of q)v[1]-=.029;
    const nx=q[1][0]-q[0][0],nz=q[1][2]-q[0][2],ox=q[2][0]-q[0][0],oz=q[2][2]-q[0][2];
    if(nz*ox-nx*oz>0)q.reverse();rafters.push(...q[0],...q[1],...q[2],...q[0],...q[2],...q[3]);
   }
  }
  mesh(faces,'wood',false,'#493f35');
  mesh(rafters,'wood',true,'#736457');
 }
 box('stone',0,.09,0,14.45,.18,10.58);
 columns(13.93,10.02,.18,3.90,.190,true);
 const sideWall=5.20,endWall=3.33,opening=1.28;
 for(const side of [-1,1]){
  for(const end of [-1,1]){
   const x=end*(sideWall+opening)/2,w=sideWall-opening;
   paint('#292e2c',x,.79,side*endWall,w,1.22,.23,false);
   box('plaster',x,2.57,side*endWall,w,2.34,.23);
   box('wood',x,1.41,side*(endWall+.12),w,.075,.047,true);
   for(let i=0;i<4;i++)box('wood',x,.36+i*.235,side*(endWall+.119),w,.016,.025,true);
  }
  paint('#292e2c',side*sideWall,.79,0,.23,1.22,2*endWall,false);
  box('plaster',side*sideWall,2.57,0,.23,2.34,2*endWall);
  for(const sign of [-1,1])box('wood',sign*(opening+.07),1.89,side*endWall,.14,3.42,.35);
  box('wood',0,3.53,side*endWall,opening*2+.21,.40,.34);
  box('wood',0,3.86,side*endWall,sideWall*2+.22,.32,.25);
 }
 // Open leaves and dark inner reveals keep the sightline photographed in
 // 2009 and 2015. The northeast 2016 photograph records the doors closed.
 for(const side of [-1,1]){
  box('wood',side*(opening-.08),1.76,-endWall+.61,.12,3.06,1.22);
  box('wood',side*(opening-.08),1.76,endWall-.61,.12,3.06,1.22);
  box('dark',side*(sideWall-.121),2.18,0,.025,3.92,endWall*2-.20,true);
 }
 box('dark',0,3.95,0,sideWall*2,.14,endWall*2,true);
 brackets(14.02,10.08,4.01,1.28);
 paint('#483c32',0,4.41,0,13.64,.84,9.72,false);
 band('wood',15.12,11.22,4.72,.19,.25);
 roof(18.9,13.57,4.94,13.10,8.66,1.32,.69);
 soffit(18.9,13.57,4.94,13.10,8.66,1.32,.69);
 paintedBand(turquoise,13.15,8.70,6.44,.37,.16,false);
 paintedBand(ochre,13.21,8.76,6.25,.063,.16);
 brackets(12.76,8.42,6.67,1.24);
 paint('#483b31',0,6.92,0,12.39,1.23,8.05,false);
 box('wood',0,7.53,0,13.60,.25,9.05);
 paintedBand('#9e8259',13.62,9.08,7.54,.17,.11);
 // The rail panels are low and mostly closed; the narrow top opening
 // and vertical panel joints are visible against the plaster.
 for(const sign of [-1,1]){
  for(let i=0;i<12;i++){
   const u=(i+.5-6)*1.07;
   box('wood',u,7.95,sign*4.35,1.035,.50,.11,true);
   paint(i%2?'#8d7964':'#8a755e',u,7.96,sign*4.412,.94,.36,.025);
  }
  for(let i=0;i<8;i++)box('wood',sign*6.45,7.95,(i+.5-4)*1.08,.11,.50,1.04,true);
 }
 band('wood',12.92,8.72,8.42,.08,.12);
 for(const side of [-1,1]){
  for(let i=0;i<=12;i++)box('wood',(i-6)*1.07,8.06,side*4.35,.07,.73,.12,true);
  for(let i=1;i<8;i++)box('wood',side*6.45,8.06,(i-4)*1.08,.12,.73,.07,true);
 }
 columns(12.72,8.60,7.67,10.37,.122,false);
 function windowWing(side,front){
  const centre=side*3.33,cy=9.33,r=.74,w=2.82;
  const shape=new T.Shape();shape.moveTo(-w/2,7.68);shape.lineTo(w/2,7.68);shape.lineTo(w/2,10.54);shape.lineTo(-w/2,10.54);shape.closePath();
  const hole=new T.Path();hole.absarc(0,cy,r,0,Math.PI*2,true);shape.holes.push(hole);
  const g=new T.ExtrudeGeometry(shape,{depth:.19,bevelEnabled:false,curveSegments:16});
  add(g,'plaster',centre,0,front>0?front-.19:front,[1,1,1],0,false);g.dispose();
  const rim=new T.RingGeometry(r-.021,r+.064,40);
  add(rim,'wood',centre,cy,front+Math.sign(front)*.015,[1,1,1],front>0?0:Math.PI);rim.dispose();
  const sign=Math.sign(front),back=front-sign*.19;
  const recess=new T.CircleGeometry(r-.012,40);add(recess,'dark',centre,cy,back-sign*.11,[1,1,1],front>0?0:Math.PI);recess.dispose();
  for(let i=-4;i<=4;i++){
   const x=i*.145,h=2*Math.sqrt(r*r-x*x)-.023;
   box('wood',centre+x,cy,back-sign*.033,.055,h,.061,true);
  }
 }
 for(const sign of [-1,1]){
  const v=sign*2.90;
  for(const side of [-1,1])windowWing(side,v);
  paint('#292e2c',0,9.13,v-sign*.13,3.83,2.91,.12,false);
  for(const u of [-1.88,-.94,0,.94,1.88])box('wood',u,9.12,v,.089,2.86,.13,true);
  const slats=[];
  for(const lean of [-1,1])for(let t=-3.25;t<3.4;t+=.20){
   const from=Math.max(0,lean>0?-1.83-t:t-1.83),to=Math.min(1.70,lean>0?1.83-t:t+1.83);
   if(to<=from)continue;
   const start=t+lean*from,end=t+lean*to,z=v+sign*.041;
   const q=[[start-.016,8.42+from,z],[start+.016,8.42+from,z],[end+.016,8.42+to,z],[end-.016,8.42+to,z]];
   if(sign<0)q.reverse();slats.push(...q[0],...q[1],...q[2],...q[0],...q[2],...q[3]);
  }
  mesh(slats,'wood',true);
  box('plaster',sign*4.77,9.14,0,.22,2.91,5.83);
 }
 brackets(12.84,8.68,10.52,1.10);
 paint('#493e33',0,10.85,0,12.36,.76,8.09,false);
 roof(15.73,10.96,11.18,10.55,6.76,1.02,.69);
 soffit(15.73,10.96,11.18,10.55,6.76,1.02,.69);
 paintedBand(turquoise,10.55,6.75,12.35,.28,.14,false);
 paintedBand('#a59670',10.57,6.77,12.19,.045,.15);
 band('wood',10.50,6.70,12.60,.34,.14);
 brackets(10.44,6.65,12.66,1.03);
 paint('#574136',0,12.80,0,10.02,.93,6.14,false);
 roof(13.53,9.05,13.32,7.51,3.29,1.08,.67);
 soffit(13.53,9.05,13.32,7.51,3.29,1.08,.67);
 roof(7.51,3.29,14.40,7.51,.12,1.11,0,true);
 for(const side of [-1,1]){
  const x=side*3.75;
  const face=[[x,14.38,-1.65],[x,15.53,0],[x,14.38,1.65]];
  mesh([...face.flat(),...face.toReversed().flat()],'wood');
  for(const z of [-1.16,-.6,0,.6,1.16])box('wood',x+side*.045,14.38+.50*(1-Math.abs(z)/1.65),z,.08,.99*(1-Math.abs(z)/1.65),.075,true);
 }
 paint(turquoise,0,15.59,0,7.82,.21,.28,false);
 // The two round scroll-shaped chiwen and raised diagonal terminals are
 // legible in 2009, 2019 and 2025; the small animal figures are silhouettes.
 for(const side of [-1,1]){
  const ring=new T.TorusGeometry(.218,.067,5,20);tintGeometry(ring,'#958259');add(ring,'wood',side*3.74,15.89,0,[1,1,1],0);ring.dispose();
  beam('paint',[side*3.47,15.54,0],[side*3.74,15.73,0],.17);
  const curl=[[3.35,15.52],[3.53,15.58],[3.77,15.71],[3.88,15.85],[3.83,15.98],[3.70,16.00],[3.66,15.92],[3.72,15.88]];
  for(let j=1;j<curl.length;j++)beam('paint',[side*curl[j-1][0],curl[j-1][1],.022],[side*curl[j][0],curl[j][1],.022],.083);
  for(const [width,depth,y,lift] of [[18.9,13.57,4.94,.69],[15.73,10.96,11.18,.69],[13.53,9.05,13.32,.67]]){
   for(const end of [-1,1])for(let j=0;j<3;j++){
    const frac=j*.18,u=side*(width/2-.22-frac),v=end*(depth/2-.15-frac);
    const base=y+lift+.03+j*.015;
    beam('paint',[u,base,v],[u-side*.11,base+.18,v-end*.10],.10);
   }
  }
 }
 const boardY=10.09,boardV=4.65,boardW=2.80,boardH=.91;
 paint('#4b352e',0,boardY,boardV,boardW+.19,boardH+.15,.14,false);
 paint('#253c79',0,boardY,boardV+.082,boardW,boardH,.035,false);
 for(const side of [-1,1]){
  paint(ochre,side*(boardW+.056)/2,boardY,boardV+.111,.043,boardH+.08,.034);
  paint(ochre,0,boardY+side*(boardH+.044)/2,boardV+.111,boardW+.15,.042,.034);
 }
 const ink=[];
 for(const [row,runs] of yingxunPlaqueInk.entries()){
  for(let i=0;i<runs.length;i+=2){
   const x0=(runs[i]/192-.5)*boardW,x1=(runs[i+1]/192-.5)*boardW;
   const y1=boardY+(.5-row/64)*boardH,y0=y1-boardH/64,v=boardV+.114;
   ink.push(x0,y0,v,x1,y0,v,x1,y1,v,x0,y0,v,x1,y1,v,x0,y1,v);
  }
 }
 mesh(ink,'paint',false,'#c6a352');
 cube.dispose();for(const g of [...paintCubes.values(),...arms.values()])g.dispose();
}

// Four gold characters sampled from Xiquinho Silva's December 9, 2019 photograph.
// Blue-board perspective corrected; each pair bounds one ink run on the scan line.
// Source https://commons.wikimedia.org/wiki/File:76657-Pingyao_(49215396848).jpg
// Outline adaptation licensed under https://creativecommons.org/licenses/by/2.0/
const yingxunPlaqueInk=[
 [],
 [],
 [],
 [],
 [],
 [],
 [],
 [],
 [],
 [],
 [],
 [],
 [],
 [36,38,85,88,123,126],
 [23,26,28,40,83,89,123,126],
 [23,37,38,40,81,90,123,127],
 [22,28,30,40,77,80,81,90,124,127],
 [22,28,30,40,45,48,67,71,77,89,124,127,131,133],
 [22,40,42,49,67,72,76,89,123,127,131,135],
 [20,40,42,49,67,73,76,89,121,126,132,135],
 [19,24,28,33,35,40,42,48,68,73,76,88,121,126,131,135],
 [18,24,28,33,35,39,43,47,69,73,78,87,117,128,130,135,163,170],
 [18,23,28,33,35,39,81,87,117,133,160,172],
 [20,21,28,39,82,89,116,132,159,172],
 [24,30,31,33,35,39,82,91,116,121,124,131,158,175],
 [23,33,36,37,46,51,79,93,116,121,124,130,156,167,171,175],
 [22,33,36,37,45,51,78,86,89,93,117,120,123,129,154,167,172,175],
 [21,28,30,34,36,39,43,51,67,69,78,85,90,93,123,128,149,167,172,176],
 [20,26,30,33,36,39,40,49,67,70,78,85,90,92,122,130,148,161,163,168,172,175],
 [20,24,29,34,35,39,40,48,68,71,78,87,90,92,120,133,148,159,164,167,171,175],
 [18,24,28,38,41,47,69,72,77,79,83,88,90,92,119,134,149,160,164,167,171,175],
 [17,24,27,37,43,46,68,71,77,81,83,87,90,92,118,127,131,135,149,160,163,167,171,174],
 [17,24,28,33,34,37,43,46,68,71,77,87,90,92,117,124,131,135,149,155,156,160,162,166,170,174],
 [19,32,35,38,44,46,68,70,78,86,90,92,115,124,131,135,149,155,157,165,170,173],
 [20,32,33,38,44,46,68,70,78,86,89,92,113,128,131,135,151,155,158,164,169,173],
 [21,28,29,37,44,46,68,70,77,80,82,86,88,92,111,116,120,128,131,134,151,155,158,164,168,174],
 [21,25,30,37,44,47,68,72,77,92,111,115,121,128,131,134,152,155,158,164,170,173],
 [21,24,30,31,34,37,45,47,69,72,77,93,111,114,121,127,131,134,152,155,157,172],
 [21,24,29,32,33,38,44,47,69,72,77,87,88,93,121,126,131,134,152,172],
 [21,24,29,37,44,47,70,73,77,84,90,93,120,127,131,134,152,171],
 [21,24,29,30,34,36,44,47,71,73,77,80,82,84,90,93,120,128,131,134,152,171],
 [21,24,29,31,34,38,44,47,71,73,77,80,82,85,90,93,120,127,131,135,153,160,164,170],
 [21,24,29,40,44,47,71,73,77,79,83,85,89,92,120,124,132,135,165,170],
 [21,24,28,40,44,47,70,74,76,79,83,85,88,92,120,123,132,135,166,169],
 [21,24,28,32,44,46,67,80,83,84,88,92,120,125,126,128,132,135],
 [21,24,29,31,43,46,67,84,88,93,120,135],
 [21,24,29,31,39,41,43,46,75,85,88,97,120,125,129,134],
 [21,25,29,31,39,46,78,95,122,125,130,134],
 [21,24,29,31,40,45,81,96,131,134],
 [41,45,85,95],
 [87,91],
 [],
 [],
 [],
 [],
 [],
 [],
 [],
 [],
 [],
 [],
 [],
 [],
 [],
];
