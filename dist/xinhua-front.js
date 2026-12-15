import * as T from 'three';
import {litterStation,woodSeat,binLabels} from './tiansen-apron.js';
import {createShunchengParking} from './shuncheng.js';
import {clearanceRect} from './road-clearance.js';

// The north cornice turns around the northeast entrance. Project a continuous
// sign onto the surveyed faces and join the mitres instead of floating labels.
function fascia(s,ring,faces,base){
 const mesh=s.sign('',0,0,0,1,1),canvas=mesh.material.map.image;
 mesh.name='新华书店 · 弧形灯字';
 canvas.width=3072;canvas.height=512;
 const ctx=canvas.getContext('2d'),xyz=[],uv=[],indices=[];
 function label(text,u,v,size,w,script=false){
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold '+size+'px '+(script?'"KaiTi","STKaiti",':'')+'"Microsoft YaHei",sans-serif';
  ctx.fillStyle='#fff9eb';ctx.fillText(text,u,v,w);
 }
 // Both signs share the same transparent lettering atlas. Only glyphs glow.
 for(const y of [0,256]){
  for(let i=0;i<4;i++)label('新华书店'[i],551+174*i,y+101,149,166,true);
  label('X I N H U A   B O O K S T O R E',812,y+203,37,683);
 }
 ctx.fillRect(1195,35,9,187);
 label('S',1329,89,137,149);label('M',1468,89,137,151);label('C',1719,89,137,149);
 for(const k of [-1,1])for(let j=0;j<4;j++){
  ctx.save();ctx.translate(1595,136);ctx.rotate(k*(.213+j*.146));ctx.fillRect(-4,-96,8,96);ctx.restore();
 }
 label('新华现代连锁',1514,199,51,524);
 label('平遥店',2066,131,94,411);
 function edge(i){
  const a=faces[(i+faces.length-1)%faces.length],b=faces[i];
  const r=.427/(1+a.nx*b.nx+a.nz*b.nz);
  return [ring[i][0]+r*(a.nx+b.nx),ring[i][1]+r*(a.nz+b.nz)];
 }
 function panel(a,b,u,v,row){
  const start=xyz.length/3;
  for(const [p,tx,ty] of [[a,u,0],[b,v,0],[b,v,1],[a,u,1]]){
   xyz.push(p[0],base+3.375+ty*1.864,p[1]);uv.push(tx,(1-row+ty)*.5);
  }
  indices.push(start,start+1,start+2,start,start+2,start+3);
 }
 let offset=0;
 const length=faces[2].length+faces[3].length+faces[4].length;
 for(let i=4;i>=2;i--){
  panel(edge(i+1),edge(i),offset/length,(offset+faces[i].length)/length,0);
  offset+=faces[i].length;
 }
 const n=faces[0],at=u=>[n.u+n.nx*.427+u*n.nz,n.v+n.nz*.427-u*n.nx];
 panel(at(-5.67),at(5.67),.01,.506,1);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
 mesh.geometry.dispose();mesh.geometry=geo;
 mesh.material.alphaTest=.33;mesh.material.map.anisotropy=4;
 mesh.material.emissive.set('#e3ebff');
 return mesh;
}

function nightGrilles(s,faces,base){
 // One alpha-tested mesh for folding metal grilles. Each bay repeats a
 // diamond scissor linkage, including the two halves across the main doors.
 const mesh=s.sign('',0,0,0,1,1),canvas=mesh.material.map.image;
 mesh.name='新华书店 · 夜间伸缩栅';mesh.visible=false;
 canvas.width=128;canvas.height=512;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#b5b5a8';ctx.fillRect(0,0,13,512);ctx.fillRect(64,0,13,512);
 ctx.fillStyle='#efebdf';ctx.fillRect(0,0,5,512);ctx.fillRect(64,0,5,512);
 ctx.strokeStyle='#d4d3c5';ctx.lineWidth=9;
 for(const y of [44,205,368])for(const u of [0,64])for(const k of [-1,1]){
  ctx.beginPath();ctx.moveTo(u+6,y+36+36*k);ctx.lineTo(u+70,y+36-36*k);ctx.stroke();
 }
 const xyz=[],uv=[],indices=[];
 for(const [i,f] of faces.entries()){
  if(i>5)continue;
  const n=i===3?1:Math.round(f.length/4.7),step=f.length/n;
  const w=i===3?3.236:step-.356;
  for(let j=0;j<n;j++){
   const first=xyz.length/3;
   for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
    const u=(j+.5)*step-f.length/2+(a-.5)*w;
    xyz.push(f.u+u*f.nz+.508*f.nx,base+(i===3?.413:.196)+b*(i===3?2.576:2.924),f.v-u*f.nx+.508*f.nz);
    uv.push(a*Math.round(w/.367),b);
   }
   indices.push(first,first+1,first+2,first,first+2,first+3);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
 mesh.geometry.dispose();mesh.geometry=geo;
 mesh.material.alphaTest=.34;mesh.material.map.wrapS=T.RepeatWrapping;mesh.material.map.anisotropy=4;
 return mesh;
}

function flags(s,faces,top){
 for(const [i,f] of faces.entries()){
  if(i>5)break;
  const n=Math.floor(f.length/2.38);
  for(let j=0;j<n;j++){
   const u=((j+.5)/n-.5)*f.length;
   const x=f.u+u*f.nz-f.nx*.251,z=f.v-u*f.nx-f.nz*.251;
   s.box('#818384',x,top+.777,z,.034,1.563,.034);
   // Three folds with different angles catch the side lighting.
   let a=x,b=z;
   for(let k=0;k<3;k++){
    const phi=.35+.43*Math.sin(i*7+j*3+k*2),dx=.208*Math.cos(phi),dz=-.208*Math.sin(phi);
    s.box(k===1?'#b4322d':'#c53a35',a+dx/2,top+1.303-k*.021,b+dz/2,.215,.371,.019,phi);
    a+=dx;b+=dz;
   }
  }
 }
}

export function addXinhuaFront(s,faces,ring,base,h,furniture,safe){
 const title=fascia(s,ring,faces,base),gate=nightGrilles(s,faces,base);
 flags(s,faces,base+h);
 // Follow Shangxiguan's southern kerb and the southwest arc of the
 // roundabout. The narrower north pavement is kept free of parking.
 const walk=[[-1533.82,876.713],[-1477.04,869.796],[-1461.02,874.263]];
 for(let i=1;i<=16;i++){
  const a=2.962-i*.056;
  walk.push([-1440.15+21.285*Math.cos(a),870.3+21.285*Math.sin(a)]);
 }
 walk.push([-1445.843,891.074],[-1442.623,916.662],[-1468.51,920.4],[-1500.22,924.8],[-1521.73,927.225],[-1523.8,916.61]);
 const apron=walk.map(s.local);
 s.surface(apron,'#b3afa2',.218).name='新华书店 · 连续前坪';
 s.line('#a39c8d',apron[0],apron[1],.143,.163,.159);
 for(let i=2;i<18;i++)s.line('#9c998d',apron[i],apron[i+1],.439,.115,.167);
 const bins=[];
 for(const [u,v] of [[46.723,1.491],[48.136,10.172]]){
  const r=clearanceRect(u,v-.887,.927,3.942);
  if(!safe(r))continue;
  furniture.push({kind:'bench',u,v,ring:r});
  woodSeat(s,u,v);litterStation(s,u,v-2.101);
  bins.push({kind:'bin',u,v:v-2.101});
 }
 const labels=binLabels(s.root,bins);
 labels.name='新华书店 · 分类桶';
 labels.material.addEventListener('dispose',()=>labels.material.map.dispose());
 const cars=createShunchengParking(s.root,s.ground),stalls=[];
 const colours=['#e4e2d6','#3a4049','#515863','#b5b5ad','#c1bcb2','#edf0e8'];
 function stall(x,z,a,paint){
  const [u,v]=s.local([x,z]),r=clearanceRect(u,v,2.646,5.023,a);
  if(!safe(r))return;
  stalls.push(r);furniture.push({u,v,kind:'stall',ring:r});
  for(const k of [-1,1]){
   const point=(l,d)=>[u+l*Math.cos(a)+d*Math.sin(a),v-l*Math.sin(a)+d*Math.cos(a)];
   s.line('#e6e2d5',point(k*1.292,-2.46),point(k*1.292,2.46),.058,.018,.236);
   const [x,z]=point(k*.628,-1.936);
   s.box('#595953',x,.314,z,.523,.172,.153,a);
   s.box('#dbb358',x,.402,z,.179,.017,.151,a);
  }
  if(paint!=null)cars.car(u,v,.228,a+Math.PI,colours[paint],4.475,paint%2?1.478:1.657);
 }
 for(let i=0;i<6;i++)stall(-1465.588+.284*i,892.833+2.838*i,1.469,[1,0,3,null,4,2][i]);
 for(let i=0;i<3;i++)stall(-1491.18+2.762*i,873.913+.692*i,2.893,[5,2,1][i]);
 // Near the display windows: segmented steps, planter boxes and short posts.
 const face=faces[3],a=Math.atan2(face.nx,face.nz);
 const pt=(u,d)=>[face.u+face.nz*u+face.nx*d,face.v-face.nx*u+face.nz*d];
 for(let j=0;j<3;j++){
  const [u,v]=pt(0,.399+.188*j);
  s.box('#aea695',u,.291+(2-j)*.057,v,4.086,.142+(2-j)*.114,.793+.376*j,a);
 }
 for(const k of [-1,1]){
  const [u,v]=pt(k*2.95,.946);
  s.box('#844338',u,.399,v,1.692,.391,.811,a);
  s.box('#ad6950',u,.599,v,1.793,.099,.894,a);
  for(let j=-2;j<=2;j++){
   const [x,z]=pt(k*2.95+j*.327,.944);
   s.part('globe',j%2?'#425336':'#5c7341',x,.784,z,.544,.522,.65);
  }
  const [x,z]=pt(k*1.728,.47);
  s.box('#a82f26',x,1.934,z,.189,2.416,.098,a);
  const [p,q]=pt(k*2.154,.435);
  s.box(k<0?'#9d7437':'#892f32',p,2.794,q,.549,.344,.072,a);
 }
 // The air gap under the back and west elevations is closed with a plinth.
 for(const f of faces){
  const a=Math.atan2(f.nx,f.nz);
  s.box('#847c6d',f.u,.134,f.v,f.length+.048,.394,.176,a);
  if(f===faces[6]||f===faces[7])continue;
  s.box('#ded8c8',f.u+f.nx*.169,base+h-.276,f.v+f.nz*.169,f.length+.12,.184,.493,a);
  const n=Math.ceil(f.length/1.347);
  for(let i=0;i<n;i++){
   const u=(i+.5)*f.length/n-f.length/2;
   s.box('#6e2630',f.u+u*f.nz+f.nx*.396,base+4.309,f.v-u*f.nx+f.nz*.396,.013,1.923,.018,a);
  }
 }
 cars.finish().name='新华书店 · 门前停车';
 return {apron,stalls,setNight(night){
  title.material.emissiveIntensity=night?2.74:.183;
  gate.visible=night;gate.material.emissiveIntensity=night?.234:0;
 }};
}
