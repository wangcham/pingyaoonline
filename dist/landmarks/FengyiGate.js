import * as T from 'three';
import {fengyiInner,fengyiRecess,fengyiGatePoint} from '../fengyi-layout.js';

// A rectified material for the street-facing wall. Brick dimensions and
// colours follow the June 2025 photograph and the existing 10.5 m wall.
// The stone course and the concentric brick arches are in this one atlas.
export function createFengyiWallFinish(){
 const p=fengyiInner,w=2048,h=1024,frontWidth=1984;
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const ctx=cv.getContext('2d'),sx=frontWidth/(2*p.half),sy=h/10.5;
 const px=u=>frontWidth/2+u*sx,py=y=>h-y*sy;
 ctx.fillStyle='#9b968a';ctx.fillRect(0,0,w,h);
 const stoneTop=1.50,course=.27;
 for(let j=0;j<96;j++){
  const y=stoneTop+j*.105;
  if(y>=10.5)break;
  const brickW=.41,joint=.016;
  for(let i=-41;i<=41;i++){
   const u=brickW*(i+(j%2)*.5),v=155+(Math.abs(i*97+j*81+i*j*13)%21);
   ctx.fillStyle='rgb('+(v+6)+','+(v+4)+','+(v-2)+')';
   ctx.fillRect(px(u),py(y+.105),sx*(brickW-joint),sy*.092);
  }
 }
 ctx.fillStyle='#918d81';ctx.fillRect(0,py(stoneTop),w,h*stoneTop/10.5);
 for(let row=0;row<6;row++){
  const bottom=row*course,top=Math.min(bottom+course,stoneTop);
  let u=-p.half-((row*37)%10)/10;
  for(let i=0;u<p.half;i++){
   const width=.75+(row*79+i*37)%68/100,v=169+(row*61+i*37)%30;
   ctx.fillStyle='rgb('+(v+7)+','+(v+4)+','+(v-5)+')';
   ctx.fillRect(px(u),py(top),sx*(width-.023),sy*(top-bottom-.017));
   u+=width;
  }
 }
 // Mortar beds curve around the arch. The angle and dimensions are taken
 // from the actual model opening so a wedge never ends inside the bore.
 function dressedArch(uc,spring,radius,rings,thickness){
  ctx.save();ctx.translate(px(uc),py(spring));ctx.scale(sx,-sy);
  for(let row=0;row<rings;row++){
   const inner=radius+row*thickness,outer=inner+thickness-.012,count=row?37:32;
   for(let i=0;i<count;i++){
    const a=(i+.035)/count*Math.PI,b=(i+.965)/count*Math.PI;
    ctx.beginPath();ctx.arc(0,0,inner,a,b);ctx.arc(0,0,outer,b,a,true);ctx.closePath();
    const v=163+(i*17+row*31)%19;ctx.fillStyle='rgb('+(v+5)+','+(v+3)+','+(v-4)+')';ctx.fill();
   }
  }
  ctx.restore();
 }
 dressedArch(0,p.spring,p.opening,3,.238);
 dressedArch(fengyiRecess.u,fengyiRecess.spring,fengyiRecess.radius,1,.13);
 for(let i=0;i<7200;i++){
  const x=i*331%w,y=(i*131+Math.floor(i/w)*71)%h;
  ctx.fillStyle=i%4?'#4f504718':'#e5e0ce35';ctx.fillRect(x,y,1+i%11,1+i%4);
 }
 // The brick elevation uses the left 1984 pixels. Two small adjacent
 // swatches let the tower retain its red infill and glazed lintel bands
 // in this same material batch.
 ctx.fillStyle='#97513c';ctx.fillRect(frontWidth,0,32,512);
 ctx.fillStyle='#789d90';ctx.fillRect(frontWidth,512,32,512);
 // In a long tunnel each mouth admits daylight; ambient skylight cannot
 // reach the crown halfway through. Bake that attenuation into the inner
 // barrel only. The non-emissive surface keeps the scene's normal lighting.
 for(let col=0;col<32;col++)for(let row=0;row<94;row++){
  const endDistance=Math.min(col,31-col)/15.5;
  const shade=Math.round(137-79*Math.sin(endDistance*Math.PI/2)**.74+(col*37+row*23)%8);
  ctx.fillStyle='rgb('+shade+','+(shade-1)+','+(shade-4)+')';
  ctx.fillRect(2016+col,row*11,1,11);
  ctx.fillStyle='#3836312e';ctx.fillRect(2016+col,row*11,1,1.25);
 }
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.MeshStandardMaterial({map,roughness:.97});
}

export function addFengyiGate(a){
 const p=fengyiInner,d=p.depth,top=10.5,n=fengyiRecess,point=fengyiGatePoint;
 const box=(m,u,y,v,w,h,dep,fine=false)=>a.box(m,...point(u,y,v),w,h,dep,p.angle,fine);
 const post=(m,u,base,v,h,r,fine=false)=>a.column(...point(u,base,v),h,r,m,fine);
 const beam=(m,from,to,w,fine=true)=>a.beam(point(...from),point(...to),w,m,fine);
 const add=(g,m,u=0,y=0,v=0,fine=false,uv=false)=>a.add(g,m,point(u,y,v),[1,1,1],p.angle,fine,uv);
 function outline(recess){
  const s=new T.Shape();
  s.moveTo(-p.half,-.18);s.lineTo(-p.opening,-.18);s.lineTo(-p.opening,p.spring);
  s.absarc(0,p.spring,p.opening,Math.PI,0,true);s.lineTo(p.opening,-.18);s.lineTo(p.half,-.18);
  s.lineTo(p.half,top);s.lineTo(-p.half,top);s.closePath();
  if(recess){
   const hole=new T.Path();hole.moveTo(n.u-n.radius,n.base);hole.lineTo(n.u-n.radius,n.spring);
   hole.absarc(n.u,n.spring,n.radius,Math.PI,0,true);hole.lineTo(n.u+n.radius,n.base);hole.closePath();s.holes.push(hole);
  }
  return s;
 }
 for(const [shape,v,dep] of [[outline(false),-d,2*d-n.depth],[outline(true),d-n.depth,n.depth]]){
  const g=new T.ExtrudeGeometry(shape,{depth:dep,curveSegments:24,bevelEnabled:false});
  add(g,'brick',0,0,v);g.dispose();
 }
 const face=new T.ShapeGeometry(outline(true),24),pos=face.attributes.position,uv=face.attributes.uv;
 for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)/p.half+1)/2*1984/2048,pos.getY(i)/top*.5);
 add(face,'fengyiWall',0,0,d+.019,false,true);face.dispose();
 const barrel=[],barrelUV=[],radius=p.opening-.010,profile=[[-radius,0]];
 for(let i=0;i<=48;i++){
  const t=Math.PI*(1-i/48);profile.push([radius*Math.cos(t),p.spring+radius*Math.sin(t)]);
 }
 profile.push([radius,0]);
 let walked=0;const circumference=2*p.spring+Math.PI*radius;
 for(let i=1;i<profile.length;i++){
  const [x1,y1]=profile[i-1],[x2,y2]=profile[i],arc=Math.hypot(x2-x1,y2-y1),ta=walked/circumference,tb=(walked+arc)/circumference;
  const slices=[[x1,y1,-d+.023,0,ta],[x2,y2,-d+.023,0,tb],[x2,y2,d-.023,1,tb],[x1,y1,d-.023,1,ta]];
  for(const k of [0,1,2,0,2,3]){
   const [x,y,v,len,rise]=slices[k];barrel.push(x,y,v);barrelUV.push((2016.5+31*len)/2048,(.005+.99*rise)*.5);
  }
  walked+=arc;
 }
 const lining=new T.BufferGeometry();lining.setAttribute('position',new T.Float32BufferAttribute(barrel,3));lining.setAttribute('uv',new T.Float32BufferAttribute(barrelUV,2));
 lining.computeVertexNormals();add(lining,'fengyiWall',0,0,0,false,true);lining.dispose();
 // A shallow, barred recess is set above the foundation immediately north
 // of the portal. Keep the reveal and curved hood above the grille visible.
 box('dark',n.u,2.43,d-n.depth+.027,1.48,1.55,.04,true);
 for(const u of [-.73,.73])box('wood',n.u+u,2.44,d-.16,.056,1.55,.07,true);
 for(const yy of [n.base+.07,2.23,2.84,3.16])box('wood',n.u,yy,d-.15,1.46,.047,.07,true);
 for(let i=-8;i<=8;i++)box('wood',n.u+i*.083,2.44,d-.13,.027,1.47,.04,true);
 box('stone',n.u,n.base-.045,d-.15,1.69,.095,.43,true);
 box('stone',0,10.57,0,2*p.half,.14,2*d);
 const deck=[[-p.half,-d],[p.half,-d],[p.half,d],[-p.half,d]].map(([u,v])=>{const [x,,z]=point(u,0,v);return [x,z];});
 a.groundPolygon(deck,'paving',10.655);
 // The city-facing coping has an open dark railing. The aerial photograph
 // shows a clear walk on both sides of the smaller timber platform.
 box('brick',0,10.84,d-.18,2*p.half,.33,.33);
 for(let i=-7;i<=7;i++)box('wood',i*2.15,11.31,d-.17,.103,.79,.100,true);
 for(const yy of [11.16,11.62])box('wood',0,yy,d-.17,30.36,.072,.085,true);
 buildFengyiPavilion(a,p,point,box,post,beam);
}

function buildFengyiPavilion(a,p,point,box,post,beam){
 const deck=10.70,base=deck+.42;
 const ring=(m,w,d,y,h,t,fine=false)=>{
  for(const dir of [-1,1]){
   box(m,0,y,dir*d/2,w,h,t,fine);box(m,dir*w/2,y,0,t,h,d,fine);
  }
 };
 const mesh=(verts,mat,fine=false)=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();
  a.add(g,mat,point(0,0,0),[1,1,1],p.angle,fine);g.dispose();
 };
 const quad=(list,a,b,c,d)=>list.push(...a,...b,...c,...a,...c,...d);
 function paintedBoards(u,y,v,w,h,d,green=false){
  const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.976,green?.13:.37);
  a.add(g,'fengyiWall',point(u,y,v),[1,1,1],p.angle,false,true);g.dispose();
 }
 box('stone',0,deck+.20,0,14.35,.4,10.70);
 box('stone',0,base+.035,0,14.48,.08,10.83,true);
 for(let i=0;i<3;i++)box('stone',0,deck+.055*(3-i),5.51+i*.28,3.1,.11*(3-i),.30);
 function gallery(width,depth,foot,head,upper){
  for(const side of [-1,1]){
   for(let k=0;k<6;k++){
    const u=(k/5-.5)*width;
    if(!upper){post('stone',u,foot,side*depth/2,.15,.27);post('stone',u,foot+.13,side*depth/2,.16,.224);}
    const h=foot+(upper?.12:.26);
    post('wood',u,h,side*depth/2,head-h,upper?.155:.19);
   }
   for(let j=1;j<4;j++){
    const v=(j/4-.5)*depth;
    if(!upper)post('stone',side*width/2,foot,v,.23,.255);
    post('wood',side*width/2,foot+.20,v,head-foot-.20,.155);
   }
  }
  ring('wood',width+.12,depth+.14,head-.12,.26,.26);
  for(let side=0;side<4;side++){
   const long=side<2,dir=side%2?1:-1,num=long?9:6;
   const coord=(u,y,inset)=>long?[u,y,dir*(depth/2+inset)]:[dir*(width/2+inset),y,u];
   for(let j=0;j<num;j++){
    const u=(j/(num-1)-.5)*(long?width:depth);
    for(let k=0;k<3;k++){
     const y=head+.10+k*.146,arm=.36+k*.17;
     const [x,,z]=coord(u,y,k*.075);
     box('wood',x,y,z,long?arm:.37+k*.15,.119,long?.37+k*.15:arm,true);
     beam(k===1?'paint':'wood',coord(u-.055,y,.18),coord(u+.095,y+.12,.38+k*.16),.102);
    }
   }
  }
 }
 const roofBase=15.23,upperFloor=16.62,upperHead=19.11;
 gallery(13.50,9.64,base,14.63,false);
 // The 2018 aerial resolves a compact enclosed lower body behind the open
 // colonnade, and three lattice bays with open returns under the upper eave.
 box('wood',0,13.03,0,10.15,3.82,6.28);
 for(const sign of [-1,1])for(let j=-2;j<=2;j++){
  const u=j*1.77;
  box('dark',u,13.04,sign*3.17,1.47,2.48,.08,true);
  for(const yy of [12.15,13.04,13.95])box('wood',u,yy,sign*3.225,1.40,.08,.06,true);
  if(j%2===0)for(let k=-2;k<=2;k++)box('wood',u+k*.26,13.17,sign*3.225,.042,1.92,.06,true);
  if(sign<0)paintedBoards(u,12.52,sign*3.226,1.32,.63,.047);
 }
 for(const side of [-1,1])for(let i=-1;i<=1;i++){
  const v=i*1.85;
  paintedBoards(side*5.096,13.09,v,.063,2.51,1.64);
  for(const offset of [-.64,0,.64])box('wood',side*5.15,13.10,v+offset,.048,2.54,.062,true);
  for(const y of [12.01,13.04,14.17])box('wood',side*5.15,y,v,.048,.07,1.66,true);
 }
 // One open-centred hipped skirt. The upper storey begins on its inner
 // perimeter; no roof ever slices through an upstairs room or gallery.
 const skirt=[],tileRolls=[],edgeTrim=[];
 for(let side=0;side<4;side++){
  const long=side<2,dir=side%2?1:-1;
  const width=long?8.52:6.31,inner=long?6.39:4.33;
  const half=long?6.31:8.52,innerHalf=long?4.33:6.39;
  const at=(u,t,h=0,offset=0)=>{
   const along=(width+(inner-width)*t)*u+offset,across=dir*(half+(innerHalf-half)*t);
   const y=roofBase+(upperFloor-.18-roofBase)*(.36*t+.64*t*t)+.42*Math.abs(u)**7*(1-t)**2+h;
   return long?[along,y,across]:[across,y,along];
  };
  for(let j=0;j<5;j++)for(let k=-12;k<12;k++)quad(skirt,at(k/12,j/5),at((k+1)/12,j/5),at((k+1)/12,(j+1)/5),at(k/12,(j+1)/5));
  for(let k=-20;k<20;k++)quad(edgeTrim,at(k/20,0,-.08),at((k+1)/20,0,-.08),at((k+1)/20,0,.035),at(k/20,0,.035));
  const count=Math.round(width/.19);
  for(let k=-count;k<=count;k++){
   const u=k/count;
   for(let j=0;j<3;j++)for(const edge of [-1,1]){
    quad(tileRolls,at(u,j/3,.037),at(u,(j+1)/3,.037),at(u,(j+1)/3,0,edge*.046),at(u,j/3,0,edge*.046));
   }
  }
  for(let k=-10;k<=10;k++)beam('wood',at(k/10,.3,-.14),at(k/10,0,-.085),.089);
 }
 mesh(skirt,'tile');mesh(tileRolls,'tile',true);mesh(edgeTrim,'paint',true);
 ring('wood',12.80,8.68,upperFloor-.125,.27,.15);
 ring('paint',12.82,8.70,upperFloor-.125,.225,.155,true);
 for(const dir of [-1,1]){
  paintedBoards(0,upperFloor-.12,dir*4.44,12.84,.136,.050,true);
  paintedBoards(dir*6.50,upperFloor-.12,0,.050,.136,8.85,true);
  box('wood',0,roofBase-.09,dir*5.98,16.60,.20,.20,true);
  box('wood',dir*8.15,roofBase-.09,0,.20,.20,12.03,true);
 }
 box('wood',0,upperFloor,0,12.75,.19,8.66);
 gallery(12.42,8.31,upperFloor+.08,upperHead,true);
 for(const side of [-1,1]){
  for(const v of [side*4.15,side*3.09]){
   box('wood',0,upperFloor+.45,v,12.49,.78,.11);
   box('wood',0,upperFloor+.91,v,12.53,.14,.15,true);
  }
  box('wood',side*6.21,upperFloor+.45,0,.13,.78,8.31);
  box('wood',side*6.21,upperFloor+.91,0,.15,.14,8.35,true);
  for(let j=-1;j<=1;j++){
   const u=j*2.49,v=side*3.07,y=upperFloor+1.62;
   box('wood',u,y,v,2.32,1.40,.18);
   box('dark',u,y,v+side*.099,2.25,1.32,.025,true);
   for(const edge of [-1,1])box('wood',u+edge*1.13,y,v+side*.14,.085,1.40,.075,true);
   // Diagonal lattice in the inner three bays. End bays are open to sky.
   for(let k=-13;k<=13;k++){
    const off=k*.165;
    for(const dir of [-1,1]){
     const low=Math.max(-.64,-1.08-off),high=Math.min(.64,1.08-off);
     if(high<=low)continue;
     beam('wood',[u+off+low,y+dir*low,v+side*.14],[u+off+high,y+dir*high,v+side*.14],.027);
    }
   }
  }
 }
 a.roof(p.x,19.72,p.z,16.65,11.94,3.37,{mat:'tile',yaw:p.angle});
 // Exposed timber in both hip-and-gable heads. The green fascia and ridge
 // have a thin upturned silhouette in the high oblique views.
 const ridge=16.65*.31,mid=11.94*.24;
 for(const side of [-1,1]){
  const tri=[[side*ridge,21.29,-mid],[side*ridge,21.29,mid],[side*ridge,23.05,0]];
  const moved=tri.map(([u,y,v])=>[u+side*.018,y,v]);
  mesh([...moved.flat(),...moved.toReversed().flat()],'wood',true);
  for(const v of [-1.72,-.85,0,.85,1.72]){
   const tip=1.66*(1-Math.abs(v)/mid);box('paint',side*(ridge+.045),21.32+tip*.5,v,.076,tip,.077,true);
  }
  for(let i=0;i<20;i++){
   const u=i*.10-1,t=u+.1;
   beam('paint',[u*8.325,19.739+.25*Math.abs(u)**8,side*5.97],[t*8.325,19.739+.25*Math.abs(t)**8,side*5.97],.145);
  }
 }
 box('paint',0,23.35,0,2*ridge,.29,.31,true);
 for(const sign of [-1,1]){
  const pts=[[ridge-.20,23.31],[ridge+.03,23.48],[ridge+.24,23.80],[ridge+.40,23.82],[ridge+.45,23.61],[ridge+.32,23.53]];
  for(let i=1;i<pts.length;i++)beam('paint',[sign*pts[i-1][0],pts[i-1][1],0],[sign*pts[i][0],pts[i][1],0],.152);
 }
}
