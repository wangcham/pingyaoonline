import * as T from 'three';
import {createArchitecture} from './architecture.js';
import {surveyFrame} from './data.js';

function yamenPickets(a,x,base,z,width,height,mat){
  const n=Math.ceil(width/.31);
  for(let i=0;i<=n;i++)a.box(mat,x-width/2+i*width/n,base+height/2,z,.09,height,.10);
  for(const dy of [.12,height-.21])a.box(mat,x,base+dy,z,width+.10,.09,.13);
}

function yamenStreetWalls(a,x){
  const face=101.5,sideDoor=x+18.35;
  function blockAlong(mat,p,q,y,h,d,fine=false){
    const dx=q[0]-p[0],dz=q[1]-p[1];
    a.box(mat,(p[0]+q[0])/2,y,(p[1]+q[1])/2,Math.hypot(dx,dz),h,d,-Math.atan2(dz,dx),fine);
  }
  function straightWall(left,right){
    a.box('brick',(left+right)/2,1.69,face,right-left,3.38,.55);
    a.box('stone',(left+right)/2,3.41,face,right-left,.13,.67);
    a.box('tile',(left+right)/2,3.55,face,right-left,.16,.79);
  }
  straightWall(-55,x-13.05);straightWall(x+13.05,sideDoor-1.14);straightWall(sideDoor+1.14,55);
  for(const s of [-1,1]){
    // The dated street view shows two grey wing walls flaring from the main
    // gate, diamond-set masonry panels and a projecting tiled coping.
    const p=[x+s*6.75,99.98],q=[x+s*13.05,face];
    blockAlong('brick',p,q,1.59,3.18,.47);
    blockAlong('stone',p,q,.48,.16,.66);
    blockAlong('stone',p,q,2.94,.11,.67);
    blockAlong('tile',p,q,3.17,.27,.84);
    const inset=(t,forward)=>[p[0]+(q[0]-p[0])*t-s*.235*forward,p[1]+(q[1]-p[1])*t+.972*forward];
    blockAlong('stone',inset(.085,.245),inset(.915,.245),1.71,1.78,.045);
    for(let i=0;i<7;i++)for(let j=0;j<2;j++){
      const t=.19+i*.099+(j%2)*.047;
      const diamond=[[[t-.046,0],[t,.29]],[[t,.29],[t+.046,0]],[[t+.046,0],[t,-.29]],[[t,-.29],[t-.046,0]]];
      for(const [[ta,ya],[tb,yb]] of diamond){
        const b=inset(ta,.278),e=inset(tb,.278);
        a.beam([b[0],1.4+j*.60+ya,b[1]],[e[0],1.4+j*.60+yb,e[1]],.026,'brick',false);
      }
    }
    a.box('brick',q[0],1.76,q[1],.64,3.52,.68);
    a.box('tile',q[0],3.57,q[1],.79,.19,.82);
    // Pointed brickwork on the returns is visible beside both stone lions.
    for(let i=0;i<3;i++)a.box('brick',q[0],3.72+.09*i,q[1],.57-i*.12,.11,.68-i*.10);
  }
  // Separate small doorway east of the ticket gate, seen from the tower in
  // April 2018. Its sign and public access arrangements are unresolved.
  for(const s of [-1,1]){
    a.box('brick',sideDoor+s*1.31,1.76,face,.44,3.52,.81);
    a.box('stone',sideDoor+s*1.31,.27,face,.51,.54,.92);
    for(let i=0;i<3;i++)a.box('brick',sideDoor+s*(1.31+i*.04),3.15+i*.15,face,.56+i*.16,.15,.89+i*.14);
  }
  a.box('stone',sideDoor,2.95,face,2.49,.24,.68);
  a.box('brick',sideDoor,3.45,face,3.29,.79,.80);
  a.roof(sideDoor,3.86,face,3.93,1.94,.65,{hip:false});
}

function yamenStreetGate(a,x){
  const z=96,w=13.2;
  a.box('stone',x,.28,z,w+.60,.56,8.10);
  for(let i=0;i<3;i++){
    const h=.21+(i+1)*(.56-.21)/3;
    a.box('stone',x,h/2,100.97-i*.32,5.3,h,.36);
  }
  for(const side of [-1,1]){
    a.box('brick',x+side*6.89,1.72,100.37,.72,3.40,2.34);
    a.box('tile',x+side*6.89,3.47,100.37,.86,.17,2.46);
    a.box('plaster',x+side*(w/2-.15),2.5,z,.3,3.88,7.55);
    a.box('plaster',x+side*4.52,2.5,z-3.55,4.22,3.88,.3);
    yamenPickets(a,x+side*4.42,.56,99.62,3.92,2.13,side<0?'red':'dark');
  }
  for(const dx of [-6.6,-2.2,2.2,6.6])for(const zz of [92.4,99.6]){
    a.column(x+dx,.55,zz,4.10,.23,'dark');
    a.column(x+dx,.48,zz,.22,.30,'stone');
    for(let i=0;i<3;i++)a.box('wood',x+dx,4.15+i*.19,zz,.46+i*.28,.22,.50+i*.22);
  }
  a.box('wood',x,3.99,99.62,13.4,.38,.46);
  a.box('wood',x,4.69,99.64,14,.25,.60);
  for(let i=0;i<31;i++)a.box('wood',x-6.82+i*.45,4.83,99.7,.13,.15,1.55,0,true);
  a.roof(x,4.88,z,15.6,9.4,2.60,{hip:false});
  for(const s of [-1,1])for(let i=0;i<4;i++){
    a.box('tile',x+s*(7.52+i*.055),7.54+i*.12,z+.025*i,.52-i*.055,.18,.38-i*.035);
  }
  a.plaque('平遙縣署',x,4.25,99.99,3.0,.94);
  const carving=new T.IcosahedronGeometry(1,1);
  for(const side of [-1,1]){
    const stoneX=x+side*6.46,stoneZ=100.76;
    a.box('stone',stoneX,.43,stoneZ,.89,.86,.92);
    a.add(carving,'stone',[stoneX,1.16,stoneZ-.08],[.32,.44,.40]);
    a.add(carving,'stone',[stoneX,1.66,stoneZ+.11],[.34,.34,.30]);
    a.add(carving,'stone',[stoneX,1.60,stoneZ+.35],[.19,.13,.16]);
    for(const dx of [-.20,.20]){
      a.add(carving,'stone',[stoneX+dx,.99,stoneZ+.20],[.11,.21,.16]);
      a.add(carving,'stone',[stoneX+dx,1.88,stoneZ+.05],[.10,.09,.08]);
    }
    const xx=x+side*2.23;
    a.box('lantern',xx,3.82,100.15,.46,.72,.42,0,true);
    for(const dx of [-.24,.24])for(const dz of [-.23,.23])a.box('wood',xx+dx,3.82,100.15+dz,.045,.80,.045,0,true);
    for(const yy of [3.45,4.17])a.box('red',xx,yy,100.15,.56,.09,.55);
    a.column(xx,4.20,100.15,.55,.023,'dark',true);
    a.column(xx,3.14,100.15,.31,.032,'red',true);
  }
  carving.dispose();
}

function yamenCourtHall(a,x,z,westEdge,eastEdge) {
  const w=21,base=1.22,eaves=6.67,front=z+6.4;
  // The central five bays project from lower wings on both sides of the mapped outline.
  for(const [inner,outer] of [[x-w/2,westEdge],[x+w/2,eastEdge]]){
    const wingWidth=Math.abs(outer-inner)-.38;
    a.hall({x:(inner+outer)/2,z:z+.25,w:wingWidth,d:8,h:3.62,bays:3});
    a.lamp((inner+outer)/2,3.18,z+4.45,.86);
  }
  a.box('brick',x,base/2,z+1.1,w+1.0,base,16.9);
  a.box('stone',x,base-.065,z+1.1,w+1.15,.13,17.08);
  for(let step=0;step<6;step++){
    const rise=(step+1)*base/6,zz=z+11.54-step*.37;
    for(const side of [-1,1])a.box('stone',x+side*1.85,rise/2,zz,2.06,rise,.41);
  }
  // An inclined stone panel divides the two flights. Size follows the photo proportions.
  const panel=new T.BoxGeometry(1,.15,2.57);
  panel.rotateX(Math.atan2(base,2.23));a.add(panel,'plaster',[x,base/2+.11,z+10.63],[1.56,1,1]);panel.dispose();
  for(const xx of [-3.03,-.81,.81,3.03])a.beam([x+xx,.14,z+11.78],[x+xx,base+.09,z+9.5],.19,'stone',false);
  for(const s of [-1,1]){
    a.box('plaster',x+s*(w/2-.18),(eaves+base)/2,z,.36,eaves-base,12.8);
    // The two rear doorways flank the judge's screen and lead on to the next court.
    a.box('plaster',x+s*7.54,(eaves+base)/2,z-6.18,5.90,eaves-base,.38);
    a.box('plaster',x+s*3.63,5.45,z-6.18,2.05,2.43,.38);
  }
  a.box('plaster',x,(eaves+base)/2,z-6.18,5.08,eaves-base,.38);
  for(let i=0;i<6;i++)for(const zz of [front,z-5.92]){
    const xx=x-w/2+i*w/5;
    a.column(xx,base,zz,eaves-base,.21,'wood');
    a.column(xx,base,zz,.19,.27,'stone');
    for(let j=0;j<3;j++){
      a.box('wood',xx,eaves-.6+j*.2,zz,.50+j*.29,.17,.56+j*.17,0,true);
      for(const s of [-1,1])a.beam([xx,eaves-.55+j*.16,zz+.10],[xx+s*(.43+j*.13),eaves-.30+j*.16,zz+.10],.15,'gatePaint',true);
    }
  }
  for(const dx of [-8.4,-4.2,4.2,8.4])yamenPickets(a,x+dx,base,front,3.73,2.23,'wood');
  a.box('wood',x,eaves-.41,front,w+.48,.50,.55);
  a.box('gatePaint',x,eaves-.39,front+.30,w+.34,.19,.07,0,true);
  for(let i=0;i<50;i++)a.box('wood',x-11.10+i*.45,eaves-.06,front,.13,.17,2.20,0,true);
  a.roof(x,eaves,z,w+2.31,15.60,3.38,{hip:false});
  // Close-set rolls and the squared ridge give the main roof a different silhouette to its wings.
  for(let i=0;i<70;i++){
    const xx=x-11.26+i*.326;
    for(let j=0;j<5;j++){
      const slope=t=>[xx,eaves+3.38*(.5*t+.5*t*t)+.25*(Math.abs(xx-x)/11.655)**8*(1-t)**3+.036,z+7.80*(1-t)];
      a.beam(slope(j/5),slope((j+1)/5),.091,'tile',true);
    }
  }
  a.box('tile',x,eaves+3.55,z,23.0,.42,.38);
  for(const dx of [-9.4,-7.25,-5.1,-2.95,2.95,5.1,7.25,9.4])a.lamp(x+dx,5.70,front+.35,.89);
  a.plaque('親民堂',x,5.72,front+.47,3.27,1.08);

  const screenZ=z-4.38;
  a.box('dark',x,3.61,screenZ,4.05,4.54,.19);
  a.box('plaster',x,3.64,screenZ+.11,3.68,2.85,.05);
  const sun=new T.CircleGeometry(.63,32);
  a.add(sun,'red',[x,3.87,screenZ+.15]);sun.dispose();
  const wave=new T.CircleGeometry(.36,16,0,Math.PI),foam=new T.RingGeometry(.29,.317,14,1,0,Math.PI);
  for(let row=3;row>=0;row--)for(let i=-2;i<=2;i++){
    const xx=x+i*.64+(row%2)*.14,yy=2.36+row*.16,depth=screenZ+.165+(3-row)*.009;
    a.add(wave,'courtBlue',[xx,yy,depth],[1.06,.91,1],0,true);
    a.add(foam,'ivory',[xx,yy,depth+.004],[1.06,.91,1],0,true);
  }
  wave.dispose();foam.dispose();
  a.plaque('明鏡高懸',x,5.36,screenZ+.15,2.64,.65);
  a.box('wood',x,2.29,z-2.43,2.87,.19,1.15);
  a.box('courtBlue',x,1.83,z-1.91,2.15,.81,.08,0,true);
  for(const dx of [-1.20,1.20])for(const dz of [-.41,.41])a.box('wood',x+dx,1.77,z-2.43+dz,.13,1.09,.13);
  a.box('dark',x+.72,2.43,z-2.39,.31,.11,.14,0,true);
  a.column(x-.81,2.39,z-2.49,.27,.12,'ivory',true);
}

function yamenImmortalTower(a,x){
  const z=-88;
  a.box('stone',x,.25,z,14.8,.50,8.30);
  a.box('brick',x,2.99,z-3.80,14.5,5.0,.44);
  for(const side of [-1,1]){
    a.box('brick',x+side*7.03,2.99,z,.44,5.0,7.7);
    a.box('brick',x+side*4.25,2.99,z+2.6,5.85,5.0,.50);
    a.box('wood',x+side*4.24,2.33,z+2.91,2.56,1.74,.16);
    a.box('window',x+side*4.24,2.36,z+3.02,2.32,1.38,.042);
    for(let i=-2;i<=2;i++)a.box('dark',x+side*4.24+i*.46,2.36,z+3.05,.075,1.39,.05,0,true);
  }
  a.box('wood',x,4.69,z+2.6,2.7,1.55,.50);
  a.box('wood',x,5.37,z,14.7,.22,8.3);
  a.hall({x,z:z-.36,w:12.1,d:6.45,h:3.30,base:5.48,bays:3,hip:false});
  // A single sloping veranda roof hides the join below the upper floor.
  const canopy=new T.BufferGeometry();
  const half=8.08,high=5.52,low=3.80;
  canopy.setAttribute('position',new T.Float32BufferAttribute([-half,low,5.70,half,low,5.70,half,high,2.34,-half,low,5.70,half,high,2.34,-half,high,2.34],3));
  canopy.computeVertexNormals();a.add(canopy,'tile',[x,0,z]);canopy.dispose();
  for(let i=0;i<=44;i++)a.beam([x-half+i*half/22,low+.035,z+5.70],[x-half+i*half/22,high+.035,z+2.34],.082,'tile',true);
  for(const dx of [-6.82,-2.28,2.28,6.82])a.column(x+dx,.32,z+5.2,3.53,.19,'wood');
  for(const dx of [-3.39,3.39]){a.lamp(x+dx,3.0,z+5.33,.88);a.lamp(x+dx*.71,7.67,z+2.95,.74);}
  a.plaque('大仙樓',x,7.63,z+3.10,2.68,.76);
  for(const s of [-1,1]){
    const xx=x+s*5.65,zz=z+10.7;
    a.tree(xx,zz,9.2,2.35);
    for(let i=0;i<8;i++){
      const p=i*Math.PI/4,q=p+Math.PI/4;
      const u=xx+Math.sin(p)*1.9,v=zz+Math.cos(p)*1.9;
      a.beam([u,.56,v],[xx+Math.sin(q)*1.9,.56,zz+Math.cos(q)*1.9],.32,'wood',false);
      a.box('wood',u,.29,v,.13,.51,.13);
    }
  }
}

export function createPingyaoCountyYamen(materials,record) {
  const a=createArchitecture(materials,{enclosedGables:true});
  const toLocal=([x,z])=>{x-=record.position[0];z-=record.position[1];return [x*Math.cos(record.rotation)-z*Math.sin(record.rotation),x*Math.sin(record.rotation)+z*Math.cos(record.rotation)];};
  const ring=surveyFrame('yamenHall').ring.map(toLocal);
  const hx=[0,1,6,7].reduce((sum,i)=>sum+ring[i][0]/4,0);
  const hz=(Math.min(...ring.map(p=>p[1]))+Math.max(...ring.map(p=>p[1])))/2;
  a.courtyard(110,203,14,hx,3.5,false);
  yamenStreetWalls(a,hx);
  yamenStreetGate(a,hx);
  yamenCourtHall(a,hx,hz,Math.min(...ring.map(p=>p[0])),Math.max(...ring.map(p=>p[0])));
  yamenImmortalTower(a,hx);
  for(const [z,w,d,h] of [[65,22,9,5.2],[-20,28,12,5.5],[-53,25,12,5.5]])a.hall({x:hx,z,w,d,h,bays:5,through:true,painted:true});
  for(const z of [81,-38,-71])for(const side of [-1,1]){
    if(z===81&&side===-1)continue;
    a.hall({x:hx+side*24,z,w:23,d:6,h:3.7,bays:5,yaw:-side*Math.PI/2});
  }
  for(const side of [-1,1])for(const z of [72,24,-25,-73]){
    if(z===72&&side===-1)continue;
    a.hall({x:side*43,z,w:16,d:8,h:4,bays:3});
  }
  const [px,pz]=toLocal(surveyFrame('yamenPrison').center);a.hall({x:px,z:pz,w:36,d:7,h:3.5,bays:7});
  for(const key of ['yamenEast','yamenWest']){
    const [x,z]=toLocal(surveyFrame(key).center);
    a.hall({x,z,w:36,d:8,h:3.7,bays:7,yaw:key==='yamenEast'?-Math.PI/2:Math.PI/2});
  }
  a.plaque('二堂',hx,5,-13.7,3.5,1.0);
  for(const [z,y] of [[69.8,4],[-13.5,4]])for(const s of [-1,1])a.lamp(hx+s*7,y,z,1.05);
  a.path(hx,0,4.95,194);
  a.box('paving',hx,.117,36.2,4.94,.024,51);
  for(let i=0;i<36;i++){
    const zz=11.0+i*1.40;
    a.box('stone',hx,.132,zz,4.91,.01,.036,0,true);
    for(const dx of [-1.46,.22,1.67])a.box('stone',hx+dx+(i%2?.38:-.1),.132,zz+.70,.034,.01,1.37,0,true);
  }
  for(const side of [-1,1]){
    for(let z=11;z<61;z+=1.35)a.box('stone',hx+side*2.64,.16,z,.18,.15,1.28);
    for(const z of [44,-37,-70])a.tree(side*31,z,7.6,2.1);
  }
  return a.finish();
}
