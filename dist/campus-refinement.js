import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {pointInRing} from './geography.js';
import {stableDetailVisibility} from './render-stability.js';

// Photo-informed construction details. Dimensions and unphotographed fittings
// remain explicit approximations; this module never changes a surveyed footprint.
export function createCampusRefinement(s,survey){
 const group=new T.Group();group.name='校园近景建筑细部';s.root.add(group);
 const batch=createUrbanBatch(group),items={buildings:[],entrances:[],features:[],facilities:[]};
 const box=(...args)=>batch.box(...args),parts=[];
 const tube=(a,b,r=.035,color='#82918a')=>parts.push({a,b,r,color});
 function building(b,p){
  if(p.neighbour)return;
  const angle=p.rotation??0,c=Math.cos(angle),sn=Math.sin(angle);
  const pos=(x,y,z)=>[b.u+x*c+z*sn,b.base+y,b.v-x*sn+z*c];
  const put=(col,x,y,z,w,h,d,a=0)=>box(col,...pos(x,y,z),w,h,d,a+angle);
  const pipe=(a,z,r,col)=>tube(pos(...a),pos(...z),r,col);
  const h=b.h,storey=h/b.levels;
  items.buildings.push(b.id);
  // Metal roofs have real standing seams and edge flashing.
  if(p.type==='shed'){
   for(let x=-b.w/2+.7;x<b.w/2;x+=1.35)put('#91a7af',x,h+.72,0,.045,.08,b.d-.25);
   for(const side of [-1,1])put('#465d6a',0,h+.72,side*(b.d/2-.12),b.w,.16,.16);
   return;
  }
  // A distinct glazed doorway stays visible over the ground-floor window grid.
  const entrySide=survey.id==='second-school'?-1:1,ez=entrySide*(b.d/2+.82);
  put('#4c605b',0,1.45,ez,3.4,2.9,.22);
  put('#55727a',0,1.45,ez+entrySide*.14,3.1,2.65,.08);
  for(const x of [-1.6,0,1.6])put('#dedfd2',x,1.45,ez+entrySide*.2,.08,2.9,.12);
  for(const x of [-.16,.16])put('#bec7ba',x,1.4,ez+entrySide*.3,.035,.5,.08);
  put('#c5c2b0',0,3.03,ez+entrySide*.3,4.4,.2,1.25);
  put('#a7a596',0,.07,ez+entrySide*.45,4,.14,1.1);
  items.entrances.push({building:b.id,position:pos(0,1.45,ez),side:entrySide});
  for(const side of [-1,1]){
   const z=side*(b.d/2+.42);
   for(const x of [-b.w/2+.65,b.w/2-.65]){
    pipe([x,.3,z],[x,h-.1,z],.045,'#a1aaa2');
    for(let y=1;y<h;y+=3)put('#e4e0d2',x,y,z,.19,.08,.17);
    put('#74867d',x,h-.1,z,.28,.27,.28);
   }
   // Small wall-mounted air conditioners, support brackets and louvres.
   for(let x=-b.w/2+5;x<b.w/2-3;x+=11)for(let f=1;f<b.levels;f+=2){
    const y=f*storey+.55;put('#bfc3b9',x,y,z,.85,.55,.4);
    for(let k=0;k<5;k++)put('#79857e',x,y-.18+k*.09,z+side*.22,.66,.025,.025);
    for(const dx of [-.32,.32])put('#69786e',x+dx,y-.35,z,.06,.15,.47);
   }
  }
  // Roof drains, skylights, vent caps and a short access ladder, all inside roof.
  for(let x=-b.w/2+3;x<b.w/2-2;x+=14){
   put('#92998f',x,h+.35,0,1.5,.35,1.2);
   put('#687f87',x,h+.57,0,1.38,.09,1.08);
   put('#d1d5c8',x,h+.62,0,.06,.04,1.1);
  }
  const lx=-b.w*.25,lz=-b.d*.15+1.52;
  for(const dx of [-.26,.26])pipe([lx+dx,h+.25,lz],[lx+dx,h+1.9,lz],.035);
  for(let y=h+.4;y<h+1.9;y+=.3)pipe([lx-.28,y,lz],[lx+.28,y,lz],.025);
  // School-specific façade articulation from the public photographs.
  if(survey.id==='vocational'){
   for(const side of [-1,1])for(let f=1;f<b.levels;f++){
    const z=side*(b.d/2+.34),y=f*storey+.38;
    put('#e5e3d8',0,y,z,b.w-.6,.22,.3);
    for(let x=-b.w/2+1.2;x<b.w/2;x+=3.8)put('#e9e8df',x,f*storey+1,z,.12,1.1,.16);
   }
   items.features.push({kind:'pale-gallery-bands',building:b.id});
  }
  if(survey.id==='pingyao-third-school'){
   for(const side of [-1,1])for(let x=-b.w/2+1;x<b.w/2;x+=Math.max(9,b.w/4))put('#b87554',x,h/2,side*(b.d/2+.22),.65,h,.24);
   items.features.push({kind:'ochre-red-piers',building:b.id});
  }
  if(survey.id==='gutao-second'&&p.name==='南教学主楼'){
   const z=b.d/2+.38;
   put('#b78658',0,h/2,z,7,h,.45);
   for(const x of [-3.2,3.2])put('#f0e9d5',x,h/2+1,z+.28,.26,h+2,.24);
   for(let f=0;f<b.levels;f++){
    put('#49656c',0,f*storey+storey*.6,z+.28,5.8,storey*.48,.1);
    for(const x of [-1.8,0,1.8])put('#c6d0ca',x,f*storey+storey*.6,z+.36,.06,storey*.48,.08);
   }
   put('#8c623e',0,h+.5,z,7,1,.6);
   const clock=s.sign('',...pos(0,h+.75,z+.5),1.6,1.6,angle,'#d9ddd0','#263a38');
   const ctx=clock.material.map.image.getContext('2d');ctx.fillStyle='#e4e7dc';ctx.fillRect(0,0,1024,192);
   ctx.strokeStyle='#52635e';ctx.lineWidth=8;ctx.beginPath();ctx.ellipse(512,96,82,82,0,0,Math.PI*2);ctx.stroke();
   for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.beginPath();ctx.moveTo(512+Math.sin(a)*67,96-Math.cos(a)*67);ctx.lineTo(512+Math.sin(a)*77,96-Math.cos(a)*77);ctx.stroke();}
   ctx.beginPath();ctx.moveTo(512,43);ctx.lineTo(512,96);ctx.lineTo(552,116);ctx.stroke();
   // A square canvas avoids stretching the analogue dial into an ellipse.
   const canvas=document.createElement('canvas');canvas.width=canvas.height=192;canvas.getContext('2d').drawImage(clock.material.map.image,416,0,192,192,0,0,192,192);clock.material.map.image=canvas;clock.material.map.needsUpdate=true;
   items.features.push({kind:'clock-frontispiece',building:b.id});
  }
  if(survey.id==='second-school'&&p.pale&&p.id==='central-north'){
   const z=-b.d/2-.31;
   for(const x of [-9,-4.5,0,4.5,9]){
    put('#a85d43',x,h/2,z,1,h,.32);
    for(let f=1;f<b.levels;f++)put('#d2aa7c',x,f*storey,z-.14,1.25,.18,.18);
   }
   put('#a2613e',0,3.5,z-1.1,13,.35,2.4);
   put('#d1ad6f',0,3.7,z-2.27,13.2,.12,.15);
   items.features.push({kind:'red-entry-piers',building:b.id});
  }
 }
 function gate(gu,gv,a){
  const c=Math.cos(a),sn=Math.sin(a),base=s.ground(gu,gv);
  const pos=(x,y,z)=>[gu+x*c+z*sn,base+y,gv-x*sn+z*c];
  const put=(col,x,y,z,w,h,d)=>box(col,...pos(x,y,z),w,h,d,a);
  const sign=(text,x,y,z,w,h,bg,ink)=>s.sign(text,...pos(x,y,z),w,h,a,bg,ink);
  // Gate leaves are folded at the edge; retain the central eleven metre passage.
  for(let x=5.9;x<7.4;x+=.24){
   tube(pos(x,.4,0),pos(x+.2,1.7,0),.025);tube(pos(x+.2,.4,0),pos(x,1.7,0),.025);
   put('#76847b',x,.21,0,.13,.24,.18);
  }
  if(survey.id==='experimental'){
   // Curved dark metal canopy, four tall round posts and a stone gatehouse.
   for(const x of [-7.5,7.5])for(const z of [-.55,.55])batch.part('stem','#a8aaa1',...pos(x,3.7,z),.48,7.4,.48);
   for(let x=-10;x<10;x+=.65){const y=6.1+.013*x*x;put('#515f61',x+.325,y,0,.69,.28,2.6);put('#9dadae',x+.325,y+.16,0,.69,.035,2.65);}
   put('#d3cdbf',-12,1.8,-2.5,6,3.6,5);
   put('#774637',-12,2.05,.04,4.3,2.1,.16);put('#526b73',-12,2.05,.14,4,1.85,.08);
   for(const x of [-13,-11])put('#864f3d',x,2.05,.22,.08,1.9,.08);
   for(let y=.45;y<3.6;y+=.5)put('#b0ac9f',-12,y,.05,6,.018,.02);
   put('#ece6d6',-12,3.7,-2.5,6.3,.2,5.3);
   sign('平遥县实验初级中学校',-12,3.15,.22,5.5,.48,'#d3cdbf','#514d45');
   items.features.push({kind:'curved-entrance-canopy'});
  }else{
   for(const side of [-1,1]){put('#b8b5a6',side*8,1.8,0,1.05,3.6,1.1);put('#dbd6c7',side*8,3.65,0,1.3,.16,1.35);}
   const black=survey.id==='gutao-second',voc=survey.id==='vocational';
   const wall=voc?'#8a8d83':black?'#343e3d':'#adae99';
   put(wall,-16,1.6,-.2,13,3.2,.65);
   for(let y=.25;y<3.2;y+=.32)put('#b0afa3',-16,y,.14,13,.018,.018);
   if(voc){
    for(let x=-22;x<-10;x+=.65)for(let y=.3;y<3.1;y+=.64)put('#b1b2a5',x,y,.15,.018,.32,.02);
    sign(survey.mapName,-16,2.15,.2,12,.9,wall,'#f4f1e9');
    sign('PINGYAO MODERN ENGINEERING TECHNOLOGY SCHOOL',-16,1.2,.2,12,.36,'#3f6468','#e6e7db');
   }else sign(survey.name,-16,1.9,.2,11.7,1,wall,black?'#d6b56d':'#cfaa58');
   items.features.push({kind:voc?'grey-brick-name-wall':black?'black-name-wall':'school-name-wall'});
  }
 }
 function facilities(boundary,buildings,occupied,gatePass){
  const solids=buildings.map(b=>clearanceRect(b.u,b.v,b.w+.8,b.d+.8,b.rotation??0));
  function reserve(kind,u,v,w,d){const ring=clearanceRect(u,v,w,d);if(!ring.every(p=>pointInRing(...p,boundary))||[...solids,...occupied,...(gatePass?[gatePass]:[])].some(r=>clearancePolygonsOverlap(ring,r)))return false;occupied.push(ring);items.facilities.push({kind,ring});return true;}
  // Small study/notice facilities fill only verified clear pockets beside wings.
  for(const b of buildings){
   for(const side of [-1,1]){
    const u=b.u+b.w/2+3.6,v=b.v+side*(b.d/2+3);
    if(reserve('notice-cabinet',u,v,3.2,1.2)){
     const y=s.ground(u,v);for(const dx of [-1.2,1.2])box('#586c64',u+dx,y+1.1,v,.08,2.2,.1);
     box('#c3c8b8',u,y+1.7,v,2.9,1.3,.15);box('#407477',u,y+1.7,v+.09,2.7,1.12,.04);
     for(let i=0;i<4;i++){box('#ded9c3',u-1+i*.65,y+1.75,v+.13,.48,.72,.02);for(let k=0;k<4;k++)box('#8d9a90',u-1+i*.65,y+1.9-k*.12,v+.15,.35,.02,.01);}
     box('#6c7f78',u,y+2.43,v,3.2,.12,.65);
    }
   }
  }
 }
 function finish(){
  batch.finish();
  if(parts.length){
   const geo=new T.CylinderGeometry(1,1,1,6),mat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.75}),mesh=new T.InstancedMesh(geo,mat,parts.length),o=new T.Object3D(),up=new T.Vector3(0,1,0),color=new T.Color();
   parts.forEach((p,i)=>{const a=new T.Vector3(...p.a),b=new T.Vector3(...p.b),d=b.clone().sub(a);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(up,d.clone().normalize());o.scale.set(p.r,d.length(),p.r);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,color.set(p.color));});mesh.castShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
  s.root.userData.campusRefinement={...items,approximate:true};
  return {update(camera){const distance=Math.hypot(camera.position.x-survey.origin[0],camera.position.z-survey.origin[1]);group.visible=stableDetailVisibility(group.visible,distance,900,1000)&&camera.position.y<(group.visible?700:600);}};
 }
 return {building,gate,facilities,finish};
}
