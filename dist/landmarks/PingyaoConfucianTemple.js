import * as T from 'three';
import {createArchitecture} from './architecture.js';

// The gray tile field, sweeping corner and raking ridge share the same profile,
// so the ridge stays seated on the tiles as it turns up at the tip.
function wenmiaoRoof(a,x,y,z,w,d,h,lift,tile,ridgeMat) {
  const shell=[],lining=[],gable=[];
  const ridge=w*.34,shoulder=d*.20,shoulderY=h*.46;
  function point(face,u,t){
    const front=face<2,s=face%2?-1:1;
    const along=u*((front?w:d)/2*(1-t)+(front?ridge:shoulder)*t);
    const across=s*((front?d:w)/2*(1-t)+(front?shoulder:ridge)*t);
    const rise=shoulderY*(.48*t+.52*t*t)+lift*Math.abs(u)**5*(1-t)**2;
    return [x+(front?along:across),y+rise,z+(front?across:along)];
  }
  function faceQuad(p,q,r,s){
    if((q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2])<0)[q,s]=[s,q];
    shell.push(...p,...q,...r,...p,...r,...s);
    for(const v of [p,r,q,p,s,r])lining.push(v[0],v[1]-.13,v[2]);
  }
  for(let face=0;face<4;face++) {
    const n=Math.ceil((face<2?w:d)/.48);
    for(let k=0;k<n;k++) {
      const u=k/n*2-1,v=(k+1)/n*2-1;
      let p=point(face,u,0),q=point(face,v,0);
      a.beam(p,q,.19,ridgeMat,false);
      for(let j=1;j<=4;j++) {
        const r=point(face,v,j/4),s=point(face,u,j/4);
        faceQuad(p,q,r,s);
        a.beam(p,s,k===0?.15:.075,k===0?ridgeMat:tile,k!==0);
        p=s;q=r;
      }
      if(face<2){
        const pTop=[x+u*ridge,y+h,z],qTop=[x+v*ridge,y+h,z];
        faceQuad(p,q,qTop,pTop);a.beam(p,pTop,.075,tile,true);
      }
    }
  }
  for(const s of [-1,1]) {
    const westEast=x+s*ridge;
    const triangle=[[westEast,y+shoulderY,z-shoulder],[westEast,y+h,z],[westEast,y+shoulderY,z+shoulder]];
    if(s<0)triangle.reverse();
    gable.push(...triangle.flat());
    for(const side of [-1,1])a.beam([westEast,y+shoulderY,z+side*shoulder],[westEast,y+h,z],.17,'gateWood',false);
    a.beam([westEast,y+h,z],[westEast+s*.29,y+h+.51,z],.26,ridgeMat,false);
  }
  for(const [vertices,mat] of [[shell,tile],[lining,'gateWood'],[gable,'wood']]) {
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();a.add(g,mat);g.dispose();
  }
  a.beam([x-ridge,y+h+.09,z],[x+ridge,y+h+.09,z],.27,ridgeMat,false);
}

function wenmiaoEntrance(a) {
  const z=106;
  const posts=[-9,-3.7,3.7,9];
  // The street photograph shows three separately roofed openings on four dark posts.
  for(const x of posts) {
    const inner=Math.abs(x)<4;
    a.box('stone',x,.46,z,1.08,.92,1.14);
    a.box('wood',x,4.0,z,.57,7.0,.57);
    for(const side of [-1,1]) {
      a.beam([x,.65,z+side*2.1],[x,5.5,z+side*.17],.38,'wood',false);
      a.box('stone',x,.38,z+side*2.05,.65,.76,.8);
    }
    const top=inner?10.5:9.3;
    a.column(x,6.9,z,top-6.9,.18,'wood');
    for(const dy of [0,.22,.45])a.column(x,top-.6+dy,z,.15,.28-dy*.25,'gold',true);
  }
  for(let bay=0;bay<3;bay++) {
    const span=posts[bay+1]-posts[bay],x=(posts[bay+1]+posts[bay])/2;
    const center=bay===1,eave=center?8.1:6.85;
    a.box('wood',x,eave-2.0,z,span,.94,.48);
    a.box('paint',x,eave-2.0,z+.27,span-.4,.65,.10);
    for(let i=0;i<4;i++) {
      const bx=x+span*((i+.5)/4-.5);
      a.box('gold',bx,eave-2,z+.34,span*.205,.47,.055,0,true);
      a.box('gatePaint',bx,eave-2,z+.38,span*.18,.37,.04,0,true);
      for(const side of [-1,1]){
        const end=bx+side*span*.071;
        a.beam([bx,eave-2.06,z+.414],[end,eave-1.91,z+.414],.065,'ivory',true);
        a.beam([end,eave-1.91,z+.414],[end+side*.12,eave-2.04,z+.414],.06,'gold',true);
      }
    }
    a.box('wood',x,eave-.83,z,span,.85,.54);
    for(let i=0;i<=6;i++) {
      const bx=x+(i-3)*(span-.65)/6;
      for(let tier=0;tier<3;tier++) {
        const by=eave-.56+tier*.2;
        a.box(tier%2?'wood':'gatePaint',bx,by,z,.33+tier*.21,.15,.78+tier*.46,0,true);
        for(const s of [-1,1]){
          const arm=.23+tier*.15;
          a.beam([bx,by-.13,z+.34+tier*.15],[bx+s*arm,by+.13,z+.47+tier*.18],.135,'gateWood',true);
        }
      }
    }
    wenmiaoRoof(a,x,eave,z,span+1.36,3.8,1.4,.85,'gateTile','paint');
    if(center)a.plaque('櫺星門',x,eave-.93,z+.39,4.65,.98);
  }
  for(let step=0;step<4;step++) {
    const h=(step+1)*.15;
    a.box('stone',0,h/2,z+3.88-step*.42,19.5,h,.44);
  }
  a.box('stone',0,.30,z-.20,19.5,.6,5.30);
  for(const s of [-1,1]) {
    const x=s*17;
    a.box('brick',x,1.66,z,13.4,3.32,.66);
    a.box('tile',x,3.44,z,13.7,.30,.91);
    a.box('stone',x,1.78,z+.39,9.8,2.0,.13);
    a.box('plaster',x,1.78,z+.49,9.42,1.68,.09,0,true);
    for(const dx of [-4.45,-2.25,0,2.25,4.45])a.box('stone',x+dx,1.77,z+.56,.10,1.49,.07,0,true);
  }
}

function wenmiaoPanBridge(a) {
  const radius=10.2,poolZ=73.8,bridgeZ=77.37;
  const halfLength=6.8,halfWidth=1.8;
  a.panPool(0,poolZ,radius);
  const deckY=t=>.2+1.18*Math.max(0,1-(t/halfLength)**2);
  // Extrude each continuous side elevation across the bridge. The void under
  // the masonry arch is visible from either bank, with the stone deck above it.
  function bridgeSection(shape,depth,mat) {
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:14});
    geo.translate(0,0,-depth/2);
    a.add(geo,mat,[0,0,bridgeZ],[1,1,1],-Math.PI/2);
    geo.dispose();
  }
  const masonry=new T.Shape();
  masonry.moveTo(-halfLength,.09);masonry.lineTo(-3.55,.09);
  masonry.quadraticCurveTo(0,2.16,3.55,.09);masonry.lineTo(halfLength,.09);
  for(let i=16;i>=0;i--) {
    const t=halfLength*(i/8-1);
    masonry.lineTo(t,deckY(t)-.10);
  }
  masonry.closePath();bridgeSection(masonry,halfWidth*2,'brick');
  const deck=new T.Shape();deck.moveTo(-halfLength,deckY(-halfLength)-.10);
  for(let i=0;i<=16;i++) {
    const t=halfLength*(i/8-1);
    deck.lineTo(t,deckY(t));
  }
  for(let i=16;i>=0;i--){const t=halfLength*(i/8-1);deck.lineTo(t,deckY(t)-.13);}
  deck.closePath();bridgeSection(deck,halfWidth*2+.18,'stone');

  // Solid stone panels with inset faces, posts and caps flank the bridge and pool.
  function parapet(points) {
    for(const [x,y,z] of points) {
      a.box('stone',x,y+.53,z,.29,1.06,.29);
      a.column(x,y+1.04,z,.15,.17,'plaster',true);
      a.column(x,y+1.17,z,.16,.115,'stone',true);
    }
    for(let i=1;i<points.length;i++) {
      const [x1,y1,z1]=points[i-1],[x2,y2,z2]=points[i];
      const length=Math.hypot(x2-x1,z2-z1),yaw=Math.atan2(z1-z2,x2-x1);
      const x=(x1+x2)/2,y=(y1+y2)/2,z=(z1+z2)/2;
      a.box('stone',x,y+.49,z,length-.22,.72,.18,yaw);
      a.beam([x1,y1+.83,z1],[x2,y2+.83,z2],.19,'stone',false);
      for(const s of [-1,1]){
        a.box('plaster',x+s*Math.sin(yaw)*.105,y+.49,z+s*Math.cos(yaw)*.105,length-.38,.47,.035,yaw,true);
        const along=Math.min(.43,(length-.45)*.36),face=.134*s;
        const point=(u,dy)=>[x+u*Math.cos(yaw)+face*Math.sin(yaw),y+.49+dy,z-u*Math.sin(yaw)+face*Math.cos(yaw)];
        for(const side of [-1,1]){
          a.beam(point(0,-.14),point(side*along,0),.062,'stone',true);
          a.beam(point(side*along,0),point(0,.14),.062,'stone',true);
        }
      }
    }
  }
  const gapAngle=Math.acos(halfWidth/radius);
  for(const s of [-1,1]){
    parapet(Array.from({length:8},(_,i)=>{
      const angle=gapAngle*i/7;
      return [s*radius*Math.cos(angle),.19,poolZ+radius*.7*Math.sin(angle)];
    }));
    parapet(Array.from({length:5},(_,i)=>[s*(halfWidth+(radius-halfWidth)*i/4),.19,poolZ]));
    parapet(Array.from({length:9},(_,i)=>{
      const t=halfLength*(i/4-1);
      return [s*halfWidth,deckY(t),bridgeZ+t];
    }));
  }
}

function wenmiaoDachengHall(a) {
  const z=14,w=25,d=21,base=1.02,front=z+d/2,back=z-d/2;
  a.box('brick',0,base/2,z,w+1.2,base,d+1.2);
  a.box('stone',0,base-.09,z,w+1.42,.18,d+1.42);
  for(const side of [-1,1]){
    a.box('brick',side*(w/2-.2),3.35,z,.4,4.7,d);
    a.box('brick',side*7.05,3.35,back,11.0,4.7,.40);
  }
  a.box('wood',0,5.47,back,w,.49,.5);
  // The central opening sits in the same plane as the timber screens. The upper
  // registers have closely spaced lattice lights and solid lower door panels.
  for(const x of [-10,-5,5,10])for(let leaf=0;leaf<4;leaf++){
    const px=x+(leaf-1.5)*1.13;
    a.box('wood',px,3.04,front-.15,1.12,3.98,.19);
    a.box('red',px,1.92,front-.035,.91,1.27,.05,0,true);
    a.box('plaster',px,3.70,front-.035,.91,1.80,.055);
    for(const offset of [-.31,-.105,.105,.31])a.box('wood',px+offset,3.7,front+.02,.061,1.79,.075,0,true);
    for(const y of [3.14,3.66,4.18])a.box('wood',px,y,front+.022,.94,.063,.075,0,true);
  }
  for(const s of [-1,1]){
    const face=s>0?front:back;
    a.box('wood',0,5.45,face,w+.55,.93,.56);
    a.box('gatePaint',0,5.57,face+s*.31,w,.27,.06,0,true);
    for(const x of [-12.5,-7.5,-2.5,2.5,7.5,12.5]){
      a.column(x,base,face,4.75,.30,'wood');
      a.column(x,base,face,.21,.38,'stone',true);
      for(let tier=0;tier<3;tier++){
        const y=5.86+tier*.27;
        a.box('gateWood',x,y,face+s*(.16+tier*.23),.78+tier*.57,.20,.8+tier*.40);
        for(const wing of [-1,1]){
          const arm=wing*(.40+tier*.28);
          a.beam([x+arm*.57,y,face+s*(.24+tier*.24)],[x+arm,y+.30,face+s*(.39+tier*.24)],.22,'gateWood');
        }
      }
      a.beam([x,6.66,face-.30*s],[x,6.22,face+1.36*s],.24,'wood',false);
    }
  }
  for(let x=-13.7;x<=13.7;x+=.48)a.box('gateWood',x,6.79,z,.13,.19,d+3.9,0,true);
  wenmiaoRoof(a,0,6.90,z,w+4.7,d+4.4,4.35,.50,'stone','gateTile');
  a.plaque('大成殿',0,5.96,front+1.33,1.00,2.09);
  // Bring the raised terrace right up to the hall sill, with steps from the court.
  a.box('brick',0,.47,32.95,20.9,.94,16.0);
  a.box('stone',0,.97,32.95,21.12,.12,16.16);
  for(let step=0;step<6;step++){
    const h=.11+(step+1)*.152;
    a.box('stone',0,h/2,43.56-step*.45,8.6,h,.47);
  }
  for(const s of [-1,1]){
    a.rail(s*10.45,25.0,s*10.45,41.0,1.02);
    a.rail(s*4.45,41.0,s*10.45,41.0,1.02);
    a.box('stone',s*10.45,1.44,33.0,.15,.73,15.9);
    a.box('stone',s*7.45,1.44,41,5.9,.73,.15);
  }
  a.burner(5.3,35.8,1.03);
}

export function createPingyaoConfucianTemple(materials) {
  const a=createArchitecture(materials,{enclosedGables:true});
  a.courtyard(48,221,42,0,7);
  wenmiaoEntrance(a);
  wenmiaoPanBridge(a);
  // Recess the side leaves behind an open colonnade. Both plaques face the
  // corresponding courtyard, as seen on the gate's two elevations.
  a.box('stone',0,.25,56,25.6,.5,9.9);
  for(const side of [-1,1]) {
    a.box('brick',side*12.30,2.77,56,.4,4.55,8.8);
    a.box('wood',side*7.0,2.65,54.7,10.76,4.30,.25);
    for(let leaf=0;leaf<9;leaf++)a.box('red',side*(2.21+1.17*leaf),2.23,54.89,1.05,3.22,.10,0,true);
    for(const x of [-12.5,-7.5,-2.5,2.5,7.5,12.5]){
      a.column(x,.5,56+side*4.5,4.86,.27,'wood');
      a.column(x,.5,56+side*4.5,.27,.36,'stone',true);
      a.box('gateWood',x,5.31,56+side*4.5,1.15,.31,1.1);
    }
    a.box('wood',0,5.19,56+side*4.5,25.7,.61,.49);
    a.box('gatePaint',0,5.29,56+side*4.79,25.3,.24,.08,0,true);
  }
  for(let step=0;step<3;step++){
    const h=(step+1)/6;
    for(const side of [-1,1])a.box('stone',0,h/2,56+side*(5.99-step*.35),5.6,h,.36);
  }
  wenmiaoRoof(a,0,5.62,56,27.3,11.65,3.3,.66,'stone','paint');
  a.plaque('文廟學宮',0,4.76,60.85,4.5,1.05);
  a.plaque('大成門',0,4.78,51.15,4.5,1.05,Math.PI);
  wenmiaoDachengHall(a);
  for(const side of [-1,1]) {
    a.hall({x:side*19,z:31,w:30,d:6,h:3.6,bays:7,yaw:-side*Math.PI/2});
    a.hall({x:side*19,z:-44,w:30,d:6,h:3.6,bays:7,yaw:-side*Math.PI/2});
    for(const z of [44,67,-9,-62])a.tree(side*13.8,z,8.8,1.8);
    a.stele(side*9,-9,2.3);
  }
  a.hall({z:-27,w:24,d:11,h:5,bays:5});
  a.hall({z:-61,w:9,d:8,h:4,open:true,bays:3,hip:true});
  a.hall({z:-96,w:23,d:10,h:4.2,bays:5});
  a.hall({z:-96,w:19,d:8,h:3.3,base:7.5,bays:3,hip:true});
  a.plaque('明倫堂',0,4.6,-21.2,4.2,.85);
  a.plaque('尊經閣',0,9.6,-90.8,3.8,.9);
  for(const [z,d] of [[93.6,18.2],[65.6,9.8],[47.4,7.2],[-10,10],[-44,9]])a.path(0,z,3.55,d);
  const model=a.finish();
  model.userData.heritage.halls.push({x:0,z:56,w:25,d:9,h:5.12,base:.5,yaw:0,through:true,open:false});
  model.userData.heritage.halls.push({x:0,z:14,w:25,d:21,h:5.88,base:1.02,yaw:0,through:true,open:false});
  return model;
}
