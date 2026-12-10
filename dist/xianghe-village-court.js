import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';
import {westGroundHeight} from './west-terrain.js';

// The public AMap navigation pin is on the paved forecourt. The south wall
// follows the separate pair of yards at the western edge of the roof row.
const xiangheAnchor=[2003.8,-1333.2],xiangheAngle=.163;
const xiangheCos=Math.cos(xiangheAngle),xiangheSin=Math.sin(xiangheAngle);
export function xiangheWorld(u,v){
 return [xiangheAnchor[0]+u*xiangheCos+v*xiangheSin,xiangheAnchor[1]-u*xiangheSin+v*xiangheCos];
}
export const xiangheSite={
 id:'B0L2VM7GWT',gate:xiangheAnchor,angle:xiangheAngle,westGate:-10.45,
 wallEnds:[-21.95,5.9],width:1.46,wallTop:2.48,clearHead:2.54,stepTops:[.12,.23,.34],
 apron:[[-21.95,.08],[5.9,.08],[5.9,20.2],[-20.2,8.55]],
 fields:[
  [[-56.4,-113.3],[-28.2,-114.5],[-26.3,8.3],[-53.5,15.4]],
  [[-86.9,-115.5],[-59.1,-114.7],[-56.4,15.9],[-94.4,18.3]],
  [[-28.2,13.9],[-20.1,11.7],[5.3,25.2],[6.9,95.3],[-34.2,100.2]],
  [[-49.7,16.9],[-30.1,14.5],[-36.5,100.3],[-56.6,102.9]],
 ],
};

function xiangheCanvas(w,h,paint){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 paint(canvas.getContext('2d'),w,h);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map;
}
function xianghePaving(){
 const map=xiangheCanvas(512,512,(c,w,h)=>{
  const palette=['#a39a8c','#b1a69a','#aaa499','#9e9a91','#afa190','#a69a8d','#a8a298','#9e9288'];
  c.fillStyle='#79776f';c.fillRect(0,0,w,h);
  for(let row=0;row<16;row++)for(let col=-1;col<8;col++){
   const x=(col+(row%2)*.5)*64,y=row*32,idx=(row*29+(col+1)*47+row*(col+1)*13)%palette.length;
   c.fillStyle=palette[idx];c.fillRect(x+1,y+1,62,30);
   c.fillStyle='rgba(223,219,206,.18)';c.fillRect(x+2,y+2,59,1);c.fillRect(x+2,y+2,1,27);
  }
  let seed=41977;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<8500;i++){c.fillStyle=i%2?'rgba(227,220,200,.13)':'rgba(61,63,58,.16)';c.fillRect(random()*w,random()*h,1+random()*3,1);}
 });
 map.wrapS=map.wrapT=T.RepeatWrapping;
 return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.012,roughness:.94});
}
function xianghePolygon(root,ring,y,material){
 const shape=new T.Shape(ring.map(([u,v])=>new T.Vector2(u,-v)));
 const g=new T.ShapeGeometry(shape);g.rotateX(-Math.PI/2);
 const p=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/2.24,p.getZ(i)/2.24);
 const mesh=new T.Mesh(g,material);mesh.position.y=y;mesh.receiveShadow=true;root.add(mesh);return mesh;
}
function xianghePlate(parent,name,u,y,v,w,h,paint,roughness=.73,turn=0,pixels=[512,256]){
 const map=xiangheCanvas(...pixels,paint);
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness,side:T.DoubleSide}));
 mesh.name=name;mesh.position.set(u,y,v);mesh.rotation.y=turn;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function xiangheWood(c,w,h){
 c.fillStyle='#814936';c.fillRect(0,0,w,h);
 for(let i=0;i<150;i++){
  c.strokeStyle=i%3?'rgba(69,34,26,.12)':'rgba(181,112,75,.18)';
  const x=(i*71)%w;c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+3,h*.3,x-3,h*.66,x+1,h);c.stroke();
 }
 for(const [y,hh] of [[.08,.13],[.26,.48],[.77,.12]]){
  for(const [inset,col] of [[0,'#72402d'],[3,'#a3654b'],[6,'#76402e']]){
   c.strokeStyle=col;c.lineWidth=2;c.strokeRect(w*.115+inset,h*y+inset,w*.77-inset*2,h*hh-inset*2);
  }
 }
 // The frontal photo shows raised lozenges in the centre and horizontal
 // framed panels. The surfaces inside these frames stay uncarved.
 c.strokeStyle='#a76b51';c.lineWidth=3;
 c.beginPath();c.moveTo(w*.5,h*.38);c.lineTo(w*.77,h*.5);c.lineTo(w*.5,h*.62);c.lineTo(w*.23,h*.5);c.closePath();c.stroke();
}

export function addXiangheVillageCourt(scene){
 const site=xiangheSite,root=new T.Group();
 root.name='通城街北侧村巷 · 祥和民宿';root.position.set(site.gate[0],westGroundHeight(...site.gate),site.gate[1]);
 root.rotation.y=site.angle;scene.add(root);
 const batch=createUrbanBatch(root),stairBatch=createUrbanBatch(root),box=batch.box,glass=batch.window,maroon='#703e39',edge='#5e3934',plinth='#393b38';
 const records=[];root.userData.heightRecords=records;root.userData.xiangheSite=site;
 const rectangle=(u,v,w,d)=>[[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]];
 function body(id,u,v,w,d,h,color){
  box(color,u,h/2+.035,v,w,h,d);
  const [x,z]=xiangheWorld(u,v);records.push({id:'xianghe-'+id,name:'通城街西侧院屋',x,z,w,d,angle:site.angle,ring:rectangle(u,v,w,d).map(p=>xiangheWorld(...p)),height:h,buildingType:'lowrise',estimated:true,footprintEstimated:true,heightSource:'photo-estimate',footprintSource:'AMap / Esri World Imagery'});
 }
 const paving=xianghePaving();
 xianghePolygon(root,site.apron,.027,paving).name='村巷 · 错缝砖铺前场';
 xianghePolygon(root,rectangle(-7.95,-3.55,27.8,7.35),.052,paving).name='院内 · 入口铺地';
 // The western apron narrows to the field. At the east end the forecourt
 // meets the visible lane running beside the adjoining roofs.
 const sideLane=[[5.9,-18.15],[8.55,-18.15],[9.15,20.5],[5.9,20.2]];
 xianghePolygon(root,sideLane,.023,paving).name='村巷 · 东侧接道';
 // The separate strips end at the oblique field track and village lane on
 // both imagery services. The summer colour is illustrative.
 const cropMap=xiangheCanvas(128,128,(c,w,h)=>{
  c.fillStyle='#92977c';c.fillRect(0,0,w,h);
  for(let line=0;line<12;line++){c.fillStyle=line%3?'rgba(80,88,61,.16)':'rgba(164,153,116,.25)';c.fillRect(line*11+2,0,2,h);}
  let seed=107;const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<1300;i++){c.fillStyle=i%2?'rgba(106,118,82,.23)':'rgba(180,175,129,.24)';c.fillRect(next()*w,next()*h,2+next()*4,1+next()*3);}
 });
 cropMap.wrapS=cropMap.wrapT=T.RepeatWrapping;
 for(const [i,ring] of site.fields.entries()){
  const mat=new T.MeshStandardMaterial({map:cropMap,color:['#8b956a','#98a170','#7f905c','#909c69'][i],roughness:1});
  const field=xianghePolygon(root,ring,-.078,mat);field.name='通城街村边 · 俯视判读田块 '+(i+1);
 }
 body('back',-8.04,-12.46,27.32,8.70,5.16,'#c8c2b5');
 const left=site.wallEnds[0],right=site.wallEnds[1];
 box('#837b6c',-8.04,5.23,-12.46,27.48,.14,8.82);
 box('#775949',-8.04,5.05,-8.03,27.33,.22,.14);
 box('#a79e91',-8.04,2.49,-8.03,27.32,.16,.17);
 // Only the upper street-facing band is visible in the photograph. The
 // bays behind the yard remain plain where the real elevation is hidden.
 for(const u of [-19.4,-15.7,-12,-8.3,-4.6,-.9,2.8]){
  box('#977860',u,3.77,-8.01,3.20,2.13,.15);
  glass('#70858b',u,3.78,-7.90,2.85,1.78,.08);
  for(const dx of [-1.42,-.37,1.42])box('#665e53',u+dx,3.78,-7.837,.062,1.83,.065);
  box('#6c6557',u,4.32,-7.835,2.88,.062,.074);
 }
 for(const u of [-15.55,.35]){box('#9b8b7c',u,4.85,-7.66,3.78,.21,.83);box('#a89c8c',u,2.72,-7.64,3.52,.16,.78);}
 body('west-return',-19.81,-2.34,4.16,4.40,2.53,'#c9c8bd');
 box('#b8b8ae',-19.81,2.64,-2.34,4.37,.13,4.58);
 glass('#88989a',-20.04,1.52,-.057,1.54,.88,.07);
 for(const dx of [-.78,0,.78])box('#7c837e',-20.04+dx,1.52,.001,.055,.94,.06);
 const plaster=xiangheCanvas(256,256,(c,w,h)=>{
  c.fillStyle='#dbd8cc';c.fillRect(0,0,w,h);
  for(let i=0;i<2500;i++){
   c.fillStyle=i%2?'rgba(139,137,122,.085)':'rgba(247,244,224,.10)';
   c.fillRect((i*31+i*i*17)%w,(i*97+Math.floor(i/3))%h,1+i%3,.85+i%2);
  }
 });
 plaster.wrapS=plaster.wrapT=T.RepeatWrapping;
 const plasterMaterial=new T.MeshStandardMaterial({map:plaster,bumpMap:plaster,bumpScale:.006,roughness:.97});
 function wall(a,b){
  if(b<=a)return;
  const count=Math.ceil((b-a)/3.4);
  for(let j=0;j<count;j++){
   const span=(b-a)/count,u=a+(j+.5)*span;
   box('#d3d1c5',u,site.wallTop/2,-.015,span+.008,site.wallTop,.29);
  }
  const g=new T.PlaneGeometry(b-a,site.wallTop-.07),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(b-a)/2.1,uv.getY(i));
  const mesh=new T.Mesh(g,plasterMaterial);mesh.position.set((a+b)/2,site.wallTop/2,.145);root.add(mesh);
  box('#c0c1b8',(a+b)/2,site.wallTop+.035,-.012,b-a,.073,.37);
 }
 const flank=site.width/2+.42;
 wall(-17.73,site.westGate-flank);wall(site.westGate+flank,-flank);wall(flank,right);
 box('#cfcec2',right,1.25,-4.10,.24,2.50,8.20);
 function pipe(a,b,r,col){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),d=end.clone().sub(start);
  const m=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),12),new T.MeshStandardMaterial({color:col,roughness:.73,metalness:.19}));
  m.position.copy(start.add(end).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  m.castShadow=true;m.receiveShadow=true;root.add(m);
 }
 function gate(u,isMain){
  const steps=site.stepTops;
  for(let j=0;j<3;j++){
   const depth=1.08-j*.29,top=steps[j];
   stairBatch.box(j===2?'#bbb7ab':'#a5a397',u,top/2,.19+depth/2,2.66,top,depth);
  }
  stairBatch.box('#a8a599',u,.18,-.08,2.36,.32,.64);
  for(const side of [-1,1]){
   const x=u+side*(site.width/2+.21);
   box(plinth,x,.485,.07,.42,.58,.74);
   box(maroon,x,1.99,.07,.42,2.45,.74);
   box('#815047',x+side*.14,1.98,.45,.095,2.43,.025);
   for(const y of [1.42,2.24])box('#583a35',x,y,.45,.415,.013,.028);
  }
  box(edge,u,2.89,.06,2.32,.71,.73);
  box('#1c2829',u,2.91,.475,1.36,.53,.048);
  if(isMain)xianghePlate(root,'祥和 · 金字题额',u,2.91,.506,1.32,.48,(c,w,h)=>{
   c.fillStyle='#252b2b';c.fillRect(0,0,w,h);c.fillStyle='#dfc479';c.textAlign='center';c.textBaseline='middle';
   c.font='bold 156px "KaiTi","STKaiti","Microsoft YaHei",serif';c.fillText('祥',w*.28,h*.51);c.fillText('和',w*.72,h*.51);
  });
  box('#c9c5b7',u,3.38,.11,2.53,.14,1.05);
  box(maroon,u,3.53,.10,2.50,.15,1.01);
  box('#ad9b86',u,3.88,.03,2.13,.62,.60);
  xianghePlate(root,'院门嵌板 · 斜格',u,3.88,.338,1.73,.48,(c,w,h)=>{
   c.fillStyle='#ccc7b9';c.fillRect(0,0,w,h);c.strokeStyle='#a39e90';c.lineWidth=1.7;
   for(let x=-h;x<w+h;x+=38)for(const sign of [-1,1]){c.beginPath();c.moveTo(x,0);c.lineTo(x+sign*h,h);c.stroke();}
  });
  for(const side of [-1,1]){box(maroon,u+side*1.0,3.91,.07,.27,.80,.69);box('#593b37',u+side*1.0,4.34,.06,.35,.13,.77);}
  box(edge,u,4.22,.04,2.18,.12,.71);
  // The primary pair is open in the oblique photograph. The neighbour's
  // inscription cannot be read; it has no assigned name or logo.
  const leafW=site.width/2-.035,doorH=2.11;
  for(const side of [-1,1]){
   const hinge=u+side*(site.width/2-.012),turn=isMain?-side*1.45:0;
   const center=hinge-side*leafW*Math.cos(turn)/2,v=-.14+side*leafW*Math.sin(turn)/2;
   box('#764535',center,.37+doorH/2,v,leafW,doorH,.075,turn);
   xianghePlate(root,'院门 · 木门板',center+Math.sin(turn)*.043,.37+doorH/2,v+Math.cos(turn)*.043,leafW-.018,doorH-.035,xiangheWood,.62,turn);
  }
 }
 gate(0,true);gate(site.westGate,false);
 xianghePlate(root,'院墙 · 圆形标志',-2.12,1.71,.166,.86,.71,(c,w,h)=>{
  c.fillStyle='#d9d9d5';c.fillRect(0,0,w,h);const x=w/2,y=h/2;
  c.strokeStyle='#373b37';c.lineWidth=9;c.beginPath();c.ellipse(x,y,103,99,0,0,Math.PI*2);c.stroke();
  c.fillStyle='#383c37';c.beginPath();c.moveTo(x-80,y+19);c.lineTo(x-41,y-8);c.lineTo(x-17,y+5);c.lineTo(x+6,y-23);c.lineTo(x+36,y+9);c.lineTo(x+73,y+16);c.lineTo(x+34,y+11);c.lineTo(x+8,y-8);c.lineTo(x-13,y+17);c.closePath();c.fill();
 });
 // Both AMap photographs show the two dark pipes, differently coloured
 // supports and short grey right-angle branches. Their utility is unknown.
 for(const [y,v,r] of [[3.81,.54,.081],[3.63,.32,.064]])pipe([left,y,v],[right,y,v],r,'#343f43');
 for(const [u,col] of [[-15.5,'#838780'],[-3.02,'#89918a'],[1.69,'#795b4b'],[5.16,'#747f79']]){
  pipe([u,.045,.64],[u,3.89,.64],.043,col);box(col,u,3.59,.43,.09,.08,.57);
 }
 for(const [u,y] of [[1.41,3.0],[1.66,2.88]]){
  pipe([u,3.62,.33],[u,y+.065,.33],.044,'#7f8b89');
  pipe([u,y+.065,.33],[u-.11,y-.01,.31],.046,'#8d9791');
  pipe([u-.11,y-.01,.31],[u-.24,y-.01,.02],.045,'#8d9791');
 }
 batch.finish();const stairs=stairBatch.finish();stairs.name='祥和院门 · 灰石踏步';
 for(const mesh of stairs.children)mesh.userData.walkableStairs=true;
 return root;
}
