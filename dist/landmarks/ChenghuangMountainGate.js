import * as T from 'three';

// One non-emissive atlas for the two plaster wings and the painted frieze.
// Its two halves follow their left/right order as seen from the street.
export function createChenghuangGatePaint(){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
 const c=canvas.getContext('2d');
 c.fillStyle='#c6c0b0';c.fillRect(0,0,2048,768);
 for(let i=0;i<5300;i++){
  const x=i*463%2048,y=(i*157+Math.floor(i/2048)*83)%768;
  c.fillStyle=['#b4a99936','#a39c8c25','#e2d8c94a','#ded8ca3a'][i%4];
  c.fillRect(x,y,3+i%29,.8+i%6);
 }
 for(const [i,glyph] of [...'應報惡善'].entries()){
  const x=[440,805,1243,1608][i],y=352;
  // One atlas half covers a long shallow wall. Account for the unequal
  // texel scales so each black ring and its character stay round in metres.
  c.save();c.translate(x,y);c.scale(.45,1);
  c.strokeStyle='#48453d';c.lineWidth=10;c.beginPath();c.arc(0,0,228,0,2*Math.PI);c.stroke();
  c.fillStyle='#43403a';c.textAlign='center';c.textBaseline='middle';
  c.font='bold 340px "KaiTi","SimSun",serif';c.fillText(glyph,0,4);c.restore();
 }
 const top=768;
 c.fillStyle='#394960';c.fillRect(0,top,2048,256);
 for(const dy of [18,33,219,235]){c.fillStyle=dy%2?'#95976c':'#7d9492';c.fillRect(0,top+dy,2048,6);}
 // The photo resolves blue/teal scroll panels and ochre centres, but not
 // the precise fine linework. Use repeating outlines at the timber scale.
 for(let i=0;i<5;i++){
  const x=31+i*397,y=top+128;
  for(const dir of [-1,1]){
   const mid=x+198;
   c.strokeStyle='#7379a4';c.lineWidth=8;c.beginPath();
   c.moveTo(mid,y+28);c.bezierCurveTo(mid+dir*31,y-85,mid+dir*99,y+78,mid+dir*122,y-33);
   c.bezierCurveTo(mid+dir*91,y-65,mid+dir*91,y+14,mid+dir*108,y-3);c.stroke();
   c.strokeStyle='#928c65';c.lineWidth=5;c.beginPath();
   c.moveTo(mid+dir*19,y+6);c.bezierCurveTo(mid+dir*43,y-35,mid+dir*68,y+15,mid+dir*82,y-15);c.stroke();
  }
  for(const xx of i===4?[x,x+397]:[x]){
   c.fillStyle='#687984';c.beginPath();c.ellipse(xx,y,28,82,0,0,Math.PI*2);c.fill();
   c.fillStyle='#c2a367';c.beginPath();c.ellipse(xx,y,15,57,0,0,Math.PI*2);c.fill();
   c.fillStyle='#5c6382';c.beginPath();c.ellipse(xx,y,9,34,0,0,Math.PI*2);c.fill();
  }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.MeshStandardMaterial({map,roughness:.96});
}

export const chenghuangEntryAxis=12.03,chenghuangShanmenZ=63.4,chenghuangPaifangZ=76;

function chenghuangAtlasPanel(a,x,y,z,w,h,left,right,top,bottom){
 const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,(left+uv.getX(i)*(right-left))/2048,1-(bottom-uv.getY(i)*(bottom-top))/1024);
 a.add(g,'chenghuangGatePaint',[x,y,z],[1,1,1],0,false,true);g.dispose();
}

export function addChenghuangPaifangPaint(a){
 const axis=chenghuangEntryAxis,z=chenghuangPaifangZ;
 for(const [offset,bay,eave,depth,rise] of [[-5.35,4.1,5.55,3.2,1.2],[0,6.6,8.35,4.3,1.85],[5.35,4.1,5.55,3.2,1.2]]){
  const x=axis+offset,wide=bay+2.1,top=eave+.08,centre=offset===0;
  // The upper and lower painted lintels are separated by projecting rails.
  // The centre retains its independent three-character blue signboard.
  const y=centre?6.30:4.63,h=centre?.76:.55;
  a.box('gateWood',x,y,z,bay-.15,h+.20,.38);
  chenghuangAtlasPanel(a,x,y,z+.22,bay-.33,h,4,2044,771,1021);
  for(const level of [y-h/2-.07,y+h/2+.07])a.box('gold',x,level,z+.01,bay+.01,.066,.53,0,true);
  a.box('gateWood',x,y+h/2+.20,z,bay-.12,.32,.32);
  if(centre){
   for(const side of [-1,1]){
    a.box('gold',x+side*2.65,7.47,z+.27,.085,1.23,.13,0,true);
    chenghuangAtlasPanel(a,x+side*2.94,7.49,z+.29,.43,.91,56,451,779,1006);
   }
   for(const yy of [6.84,8.09])a.box('gold',x,yy,z+.24,5.36,.086,.15,0,true);
  }
  const ridge=wide*.31,crest=top+rise+.21;
  a.box('green',x,crest,z,ridge*2,.27,.29,0,true);
  for(const side of [-1,1]){
   const hook=[[ridge-.22,crest+.02],[ridge+.04,crest+.13],[ridge+.30,crest+.49],[ridge+.46,crest+.52],[ridge+.49,crest+.36]];
   for(let j=1;j<hook.length;j++)a.beam([x+side*hook[j-1][0],hook[j-1][1],z],[x+side*hook[j][0],hook[j][1],z],.14,'green');
   const edge=t=>[x+t*wide/2,top+.25*Math.abs(t)**8+.015,z+side*depth/2];
   for(let j=0;j<14;j++)a.beam(edge(j/7-1),edge((j+1)/7-1),.14,'green');
   for(let j=0;j<=Math.round(wide/.24);j++){
    const t=2*j/Math.round(wide/.24)-1,[xx,yy,zz]=edge(t);
    a.beam([xx,yy+.093,zz-side*.23],[xx,yy+.018,zz+side*.06],.106,'green');
   }
  }
 }
}

// The walking sampler uses these same treads and terrace. Keep their
// walkable flag off the monument's other batched roofs, beams and stonework.
export function addChenghuangGateStairs(root,materials){
 const deck=.99,front=3.78,rear=-3.52,tread=.38;
 const parts=[[0,deck-.065,.11,20.30,.13,7.70]];
 for(let i=1;i<=5;i++){
  const top=.115+(deck-.115)*i/5,v=front+.16+(5-i+.5)*tread;
  parts.push([0,(top+.10)/2,v,3.69,top-.10,tread+.008]);
 }
 for(let i=0;i<4;i++)parts.push([0,.10+(deck-.10)*(4-i)/8,rear-.26-i*.34,3.40,(deck-.10)*(4-i)/4,.36]);
 const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),materials.stone,parts.length),transform=new T.Object3D();
 parts.forEach(([u,y,v,w,h,d],i)=>{
  transform.position.set(chenghuangEntryAxis+u,y,chenghuangShanmenZ+v);
  transform.scale.set(w,h,d);transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);
 });
 mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true;mesh.userData.walkableStairs=true;
 mesh.name='城隍庙山门 · 踏步与廊台';root.add(mesh);
}

export function addChenghuangMountainGate(a){
 const x=chenghuangEntryAxis,z=chenghuangShanmenZ,half=9.84,deck=.99,front=3.78,rear=-3.52;
 const box=(m,u,y,v,w,h,d,fine=false)=>a.box(m,x+u,y,z+v,w,h,d,0,fine);
 const beam=(m,from,to,thickness,fine=true)=>a.beam([x+from[0],from[1],z+from[2]],[x+to[0],to[1],z+to[2]],thickness,m,fine);
 const col=(mat,u,y,v,h,r,fine=false)=>a.column(x+u,y,z+v,h,r,mat,fine);
 function paint(u,y,v,w,h,left,right,top,bottom){
  chenghuangAtlasPanel(a,x+u,y,z+v,w,h,left,right,top,bottom);
 }
 box('brick',0,.51,.11,20.18,.84,7.60);
 const tread=.38,stepCount=5;
 function cheek(u){
  const g=new T.BufferGeometry(),h=deck+.065,low=.13,inner=front+.14,outer=inner+stepCount*tread;
  const p=[];
  const quad=(a,b,c,d)=>p.push(...a,...b,...c,...a,...c,...d);
  const lo=u-.16,hi=u+.16;
  quad([lo,h,inner],[lo,low,outer],[hi,low,outer],[hi,h,inner]);
  for(const side of [lo,hi]){
   const face=[[side,.105,inner],[side,.105,outer],[side,low,outer],[side,h,inner]];
   quad(...(side===hi?face:face.reverse()));
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();a.add(g,'stone',[x,0,z]);g.dispose();
 }
 cheek(-2.0);cheek(2.0);
 const jamb=1.25,wall=.82,wallTop=4.58;
 for(const sign of [-1,1]){
  const u=sign*(half+jamb)/2,w=half-jamb;
  box('brick',u,(deck+wallTop)/2,wall-.10,w,wallTop-deck,.24);
  box('brick',u,(deck+wallTop)/2,rear,w,wallTop-deck,.24);
  box('brick',sign*half,(deck+wallTop)/2,-.19,.36,wallTop-deck,6.69);
  box('wood',sign*(jamb+.078),(deck+wallTop)/2,wall,.18,wallTop-deck,.37);
  box('wood',sign*(jamb+.10),2.56,-.63,.12,3.05,2.68);
  for(const v of [-1.55,-.80,-.05,.35])for(const y of [1.39,2.44,3.42])box('bronze',sign*(jamb+.017),y,v,.052,.076,.076,true);
  const paintedH=2.88,paintedY=1.48+paintedH/2;
  paint(u,paintedY,wall+.035,w-.15,paintedH,sign<0?2:1026,sign<0?1022:2046,4,764);
  box('stone',u,1.28,wall+.045,w,.38,.09);
  box('wood',u,4.45,wall,w+.10,.24,.37);
  const start=sign*2.22,end=sign*9.55,span=Math.abs(end-start),mid=(start+end)/2;
  for(const y of [1.17,2.01])box('gateWood',mid,y,front-.02,span,.080,.105);
  for(let i=0;i<=27;i++)box('gateWood',start+(end-start)*i/27,1.60,front-.02,.053,.955,.075,true);
  // Horses are visible as stationary porch exhibits in both the photograph
  // and the later site description. Only the silhouette is represented.
  const globe=new T.IcosahedronGeometry(1,1),horseX=sign*6.83;
  const lump=(du,y,v,w,h,d)=>a.add(globe,sign>0?'earth':'stone',[x+horseX+du,y,z+v],[w,h,d],0,true);
  lump(0,1.86,2.07,.71,.37,.24);lump(-sign*.51,2.13,2.07,.22,.44,.18);
  lump(-sign*.68,2.45,2.06,.28,.155,.15);
  for(const side of [-1,1])for(const v of [1.92,2.22]){
   const xx=horseX+side*.43;
   beam(sign>0?'earth':'stone',[xx,1.70,v],[xx+side*.07,1.35,v],.114);
   beam(sign>0?'earth':'stone',[xx+side*.07,1.35,v],[xx+side*.04,1.01,v+.035],.078);
  }
  for(const v of [1.995,2.14])beam('wood',[horseX-sign*.55,2.51,v],[horseX-sign*.55,2.70,v],.065);
  beam('wood',[horseX+sign*.66,2.00,2.07],[horseX+sign*.79,1.43,2.11],.135);
  globe.dispose();
 }
 box('wood',0,4.25,wall,jamb*2+.35,.48,.41);
 box('wood',0,4.39,rear,jamb*2+.35,.39,.38);
 box('wood',0,4.61,-1.38,19.88,.25,4.11);
 const columns=[-9.20,-5.55,-1.87,1.87,5.55,9.20];
 for(const u of columns){
  for(const v of [front-.44,rear+.07]){
   box('stone',u,1.065,v,.57,.15,.57);col('stone',u,1.14,v,.19,.29);
   col('gateWood',u,1.32,v,3.37,.185);
  }
 }
 box('wood',0,4.72,front-.44,19.05,.32,.43);
 paint(0,4.73,front-.202,19.0,.23,4,2044,771,1021);
 // Open, staggered brackets and rafter tails remain legible below the eave.
 for(let i=0;i<15;i++){
  const u=-9.13+i*1.30;
  for(let j=0;j<3;j++){
   const v=front-.44+j*.19,y=4.88+j*.17,w=.45+j*.26;
   box('paint',u,y,v,w,.13,.51+j*.20,true);
   box('gateWood',u,y+.09,v,.20,.085,.41+j*.12,true);
   for(const dir of [-1,1])beam('paint',[u+dir*.11,y+.04,v+.09],[u+dir*w*.49,y+.20,v+.24],.115);
  }
 }
 for(const v of [front+.59,rear-.61])box('wood',0,5.34,v,20.00,.22,.315);
 a.roof(x,5.46,z,20.85,8.78,1.92,{hip:false,mat:'gateTile'});
 for(const sign of [-1,1]){
  for(let i=-39;i<=39;i++){
   const u=i*.258,y=5.43+.23*Math.abs(u/10.425)**8;
   beam('wood',[u,y-.19,sign*3.90],[u,y-.06,sign*4.32],.093);
   beam('stone',[u,y-.069,sign*4.29],[u,y-.056,sign*4.335],.076);
   beam('green',[u,y+.008,sign*4.37],[u,y+.11,sign*4.00],.128);
  }
 }
 const lantern=new T.LatheGeometry([[.09,0],[.166,.04],[.211,.11],[.222,.42],[.204,.51],[.135,.56],[.087,.59]].map(v=>new T.Vector2(...v)),14);
 for(const u of [-7.4,-3.71,0,3.71,7.4]){
  const v=front+.31;
  col('wood',u,4.73,v,.49,.020,true);
  a.add(lantern,'lantern',[x+u,4.15,z+v],[1,1,1],0,true);
  col('gold',u,4.06,v,.105,.068,true);
  for(const du of [-.043,0,.043])col('gold',u+du,3.93,v,.15,.012,true);
 }
 lantern.dispose();
}
