import * as T from 'three';
import {createCampusRefinement} from './campus-refinement.js';
import {mapData} from './map-data.js';
import {createModernSite} from './modern-site.js';
import {createSchoolFacades,schoolGroundMaterial,schoolSurfaceScale} from './school-appearance.js';
import {createCommerceMaterials} from './local-commerce-materials.js';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {pointInRing,segments} from './geography.js';

// Amap satellite view, 2026-12-02, zoom 19 at 112.167806,37.202716.
// Main facade/6 storeys: school-supplied 2023 registration photo. Dimensions
// remain approximate; the three former eastern "annexes" occupied open courts.
export const secondSchoolSurvey={id:'second-school',name:'平遥二中',origin:[-1858,156],angle:0,boundary:mapData.campus,accuracy:'2026-12-02 重核卫星轮廓与校方正门照片：南侧六层红色主楼朝北，双翼向北突出；西楼恢复原位，中部楼分栋，东侧空场不再放住宅附楼。尺寸为影像估算。'};
const campusAxis=.108;
const mainPart=(id,x,z,w,d)=>({id,name:id==='main-south'?'平遥二中 · 六层主教学楼':id==='main-front-west'?'主教学楼西翼':'主教学楼东翼',u:16+x*Math.cos(campusAxis)+z*Math.sin(campusAxis),v:111-x*Math.sin(campusAxis)+z*Math.cos(campusAxis),w,d,levels:6,storeyHeight:3.6,mainTeaching:true});
export const secondSchoolBuildings=[
 mainPart('main-south',0,0,104,16),mainPart('main-front-west',-42,-15.5,20,15),mainPart('main-front-east',42,-15.5,20,15),
 {id:'main-west',name:'西侧教学楼',u:-37.5,v:31,w:13,d:43,levels:3,pale:true},
 {id:'central-north',name:'中北部教学楼',u:52,v:21,w:20,d:40,levels:3,pale:true},
 {id:'central-south',name:'中部教学楼',u:78,v:52,w:23,d:38,levels:3,pale:true},
 {id:'east-service',name:'东侧附属用房',u:173,v:39,w:5,d:22,levels:1,type:'shed'},
 {id:'south-sports',name:'南侧蓝顶附属用房',u:141,v:137,w:63,d:14,levels:1,storeyHeight:5.8,type:'shed'},
].map(p=>({type:'public',...p,rotation:campusAxis,footprintEstimated:true,footprintSource:'Amap satellite 2026-12-02 / 1280x720 / zoom19',heightSource:p.mainTeaching?'school-published-front-photo-six-storeys':'exterior-and-type-estimate',confidence:p.mainTeaching?.8:.4}));
export const secondSchoolField={u:133,v:94,rotation:campusAxis};
export const secondSchoolGateStop={
 name:'平遥二中',keywords:'平遥县第二中学校 平遥二中北门 校名石 校牌 西关大街',
 address:'西关大街162号 · 北门校名石',eye:[-1861.8,1.68,133.8],target:[-1856.8,2,164.6],
};

// The oblique gate photo shows a broad grey staircase with pale side rails.
// The school also describes the first-floor entrance underneath it. Fit the
// estimated run to the actual approach elevation and the second-floor sill.
function addSecondSchoolMainStair(site, building) {
 const {u,v,base,rotation,d}=building;
 const width=17, count=22, going=.36, landingDepth=4.4;
 const wall=-d/2-.32, landingFront=wall-landingDepth, foot=landingFront-count*going;
 const footU=u+foot*Math.sin(rotation), footV=v+foot*Math.cos(rotation);
 const approach=site.ground(footU,footV)+.21-base, landing=building.h/building.levels;
 const rise=(landing-approach)/count;
 const group=new T.Group();
 group.name='平遥二中主楼外台阶';
 group.position.set(u,base,v);
 group.rotation.y=rotation;
 site.root.add(group);
 const geometry=new T.BoxGeometry(1,1,1);
 // Light cut-stone treads and darker vertical risers remain distinguishable
 // in frontal daylight, even when the shadow map misses a narrow step edge.
 const normals=geometry.getAttribute('normal'),faceColors=[];
 const treadColor=new T.Color('#bcbdb7'),riserColor=new T.Color('#797d7e');
 for(let i=0;i<normals.count;i++){
   const color=normals.getY(i)>.9?treadColor:riserColor;
   faceColors.push(color.r,color.g,color.b);
 }
 geometry.setAttribute('color',new T.Float32BufferAttribute(faceColors,3));
 const slabs=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.9}),count+1);
 const transform=new T.Object3D();
 function slab(index,bottom,top,z,depth) {
   transform.position.set(0,(bottom+top)/2,z);
   transform.scale.set(width,top-bottom,depth);
   transform.updateMatrix();
   slabs.setMatrixAt(index,transform.matrix);
 }
 for(let i=0;i<count;i++)slab(i,approach-.3,approach+(i+1)*rise,foot+(i+.5)*going,going);
 // The landing spans an open ground-floor porch with room to enter from each side.
 slab(count,landing-.27,landing,(wall+landingFront)/2,landingDepth);
 slabs.userData.walkableStairs=true;
 slabs.castShadow=slabs.receiveShadow=true;
 group.add(slabs);

 const fittings=[];
 function straight(x,y,z,w,h,depth,angle=0) {
   transform.position.set(x,y,z);
   transform.rotation.set(angle,0,0);
   transform.scale.set(w,h,depth);
   transform.updateMatrix();
   fittings.push(transform.matrix.clone());
 }
 for(let i=0;i<count;i++){
   const edge=foot+i*going;
   straight(0,approach+(i+1)*rise-.009,edge+.015,width,.032,.085);
 }
 for(const side of [-1,1]){
   const x=side*(width/2-.13);
   const lower=approach+rise, upper=landing;
   const lowerZ=foot+going/2, upperZ=landingFront-going/2;
   const slope=-Math.atan2(upper-lower,upperZ-lowerZ);
   for(const offset of [.52,.97]){
     straight(x,(lower+upper)/2+offset,(lowerZ+upperZ)/2,.085,.085,Math.hypot(upperZ-lowerZ,upper-lower),slope);
     straight(x,landing+offset,(upperZ+wall)/2,.085,.085,wall-upperZ);
   }
   for(let step=0;step<count;step+=3)straight(x,approach+(step+1)*rise+.48,foot+(step+.5)*going,.085,.96,.085);
   for(const z of [upperZ,landingFront+2,wall-.25])straight(x,landing+.48,z,.085,.96,.085);
   for(const z of [landingFront+.24,wall-.38])straight(x,landing/2,z,.3,landing,.3);
 }
 const rails=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color:'#dddcd1',roughness:.58}),fittings.length);
 fittings.forEach((matrix,i)=>rails.setMatrixAt(i,matrix));
 rails.castShadow=true;
 group.add(rails);
}

// Sited between the gate and the teaching building on the forecourt axis.
function addSecondSchoolNameStone(site) {
 const u=1.2, v=9, width=12.8, base=site.ground(u,v)+.22;
 const c=Math.cos(campusAxis), sn=Math.sin(campusAxis);
 const position=(x,y,z)=>[u+x*c+z*sn,base+y,v-x*sn+z*c];
 const solid=(color,x,y,z,w,h,d)=>site.box(color,...position(x,y,z),w,h,d,campusAxis);
 // Individual blocks also register as solid obstacles for the character.
 for(let i=0;i<8;i++){
  const x=(i-3.5)*1.6;
  solid('#292c2e',x,.30,0,1.6,.60,.92);
  solid('#713e3b',x,1.73,0,1.6,2.26,.76);
 }
 solid('#a59a90',0,.61,-.01,width,.045,.89);
 const panel=site.sign('',...position(0,1.74,-.391),width,2.23,Math.PI+campusAxis,'#733c39','#edcb89');
 panel.name='平遥二中 · 北门校名石';
 const texture=panel.material.map, canvas=texture.image;
 canvas.width=1536; canvas.height=270;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#643634'; ctx.fillRect(0,0,canvas.width,canvas.height);
 for(let row=0;row<2;row++)for(let col=0;col<8;col++){
  ctx.fillStyle=['#703a38','#773f3c','#723b39'][(row*5+col)%3];
  ctx.fillRect(col*192+1,row*135+1,190,133);
 }
 ctx.font='bold 202px "STKaiti","KaiTi","Songti SC","SimSun",serif';
 ctx.textAlign='center'; ctx.textBaseline='middle';
 for(const [i,character] of Array.from('平遥二中').entries()){
  const x=285+i*322;
  ctx.fillStyle='#54352d'; ctx.fillText(character,x+2,145);
  ctx.fillStyle='#f1d48d'; ctx.fillText(character,x,141);
 }
 texture.needsUpdate=true;
 const motto='清新美丽和谐';
 for(let i=0;i<motto.length;i++){
  const x=(2.5-i)*2.09;
  solid('#773f39',x,.21,-1.12,2.02,.42,.73);
  const label=site.sign('',...position(x,.22,-1.5),1.75,.36,Math.PI+campusAxis,'#773f39','#e7d1a8');
  const face=label.material.map.image.getContext('2d');
  face.fillStyle='#e7d1a8'; face.font='bold 162px "STKaiti","KaiTi",serif';
  face.fillText(motto[i],512,99);
  label.material.map.needsUpdate=true;
  for(const dx of [-.55,0,.55]){
   const [px,,pz]=position(x+dx,0,-1.12);
   site.trees.shrub(px,pz,.78,.47,.59);
  }
 }
}

export function addSecondSchool(scene){
 const s=createModernSite(scene,secondSchoolSurvey,{leafDensity:16,surfaceSegmentLength:2,surfaceMaterialFactory:(color,kind)=>schoolGroundMaterial(color,kind==='pavers'?'paving':kind),surfaceScale:schoolSurfaceScale});
 const refinement=createCampusRefinement(s,secondSchoolSurvey);
 const {box,glass,line,pad,trees}=s,skin=createCommerceMaterials(s.root),facades=createSchoolFacades(s,secondSchoolSurvey);
 const boundary=mapData.campus.map(s.local),footprints=secondSchoolBuildings.map(b=>clearanceRect(b.u,b.v,b.w,b.d,b.rotation,.35));
 const detail={paths:[],gardens:[],furniture:[],fences:[],buildings:secondSchoolBuildings,approximate:true};
 const field=Array.from({length:80},(_,i)=>{const a=i*Math.PI/40,dx=Math.cos(a)*48,dz=Math.sin(a)*26;return [secondSchoolField.u+dx*Math.cos(.108)+dz*Math.sin(.108),secondSchoolField.v-dx*Math.sin(.108)+dz*Math.cos(.108)];});
 const forecourt=clearanceRect(0,15,24,32);
 const occupied=[forecourt];
 const clear=(ring,extra=[])=>ring.every(p=>pointInRing(...p,boundary))&&![...footprints,field,...extra].some(p=>clearancePolygonsOverlap(ring,p));
 const at=(fn,col,u,y,v,w,h,d,a=0)=>fn(col,u,s.ground(u,v)+y,v,w,h,d,a);
 s.surface(boundary,'#a8aa8b',.07,'ground');
 for(const p of secondSchoolBuildings){
  const b=s.building({...p,color:p.neighbour?'#b6ac99':'#aa5c48',trimColor:'#dfd6bb'},{windows:false,photoLevels:true});facades.building(b,p);refinement.building(b,p);
  // The facade/refinement helpers apply each building's surveyed rotation.
  if(p.mainTeaching){
   const c=Math.cos(p.rotation),sn=Math.sin(p.rotation),front=-p.d/2-.36;
   const pos=(x,y,z)=>[p.u+x*c+z*sn,b.base+y,p.v-x*sn+z*c];
   const put=(col,x,y,z,w,h,d)=>box(col,...pos(x,y,z),w,h,d,p.rotation);
   // White open roof beams, red pilasters and a recessed north-facing entrance.
   for(let x=-p.w/2+1;x<p.w/2;x+=3.7)put('#e7dfd2',x,b.h+1.2,0,.15,1.6,p.d-.5);
   for(const z of [-p.d/2+.2,p.d/2-.2])put('#e7dfd2',0,b.h+2,z,p.w,.16,.19);
   if(p.id==='main-south'){
    for(const x of [-11,11])put('#9c4d42',x,b.h/2,front-.18,2.7,b.h+.9,.55);
    for(const x of [-8,-4,0,4,8])put('#e8e1d3',x,b.h/2,front-.2,.12,b.h-.8,.25);
    put('#93493e',0,b.h+.35,front,25,.7,.65);
    addSecondSchoolMainStair(s,b);
    // The original doorway below the landing belongs to the ground-floor hall.
    const upper=b.h/b.levels;
    put('#514f4a',0,upper+1.35,front-.1,6.6,2.7,.34);
    for(const x of [-2.4,-.8,.8,2.4])put('#46626a',x,upper+1.32,front-.32,1.5,2.58,.09);
    put('#e4dace',0,upper+2.78,front-.55,7.15,.18,1.35);
   }
  }
 }
 // Paths meet the edges of the uninterrupted stone-paved entrance plaza.
 const paths=[[[12,17],[31,17]],[[0,31],[0,65],[16,65],[16,99]],[[-12,20],[-26,20]],[[0,60],[-24,60],[-24,57]],[[31,17],[31,47],[53,47]],[[31,65],[58,65],[58,77]],[[95,28],[95,55],[95,64],[177,64]],[[177,64],[177,54]],[[91,64],[91,73]],[[77,75],[111,75]],[[77,117],[77,128],[114,128]],[[180,70],[183,113],[183,128]],[[16,65],[16,78],[38,78]]];
 for(const path of paths)for(const e of segments(path)){
  const yaw=-Math.atan2(e.end[1]-e.start[1],e.end[0]-e.start[0]),ring=clearanceRect((e.start[0]+e.end[0])/2,(e.start[1]+e.end[1])/2,e.length,2.8,yaw);
  if(!clear(ring))continue;s.surface(ring,'#bdb8a5',.21,'paving');detail.paths.push(ring);occupied.push(ring);
  for(const side of [-1,1]){const dx=Math.sin(yaw)*side*1.45,dz=Math.cos(yaw)*side*1.45;line('#918f80',[e.start[0]+dx,e.start[1]+dz],[e.end[0]+dx,e.end[1]+dz],.12,.12,.25);}
 }
 // Both sides of the freestanding monument lead into the same forecourt.
 pad(0,15,24,32,'#b9b4a8',.23,'paving');
 // Elliptical running field retained at its existing footprint; detailed rubber,
 // inner turf, lane paint and goals replace the earlier untextured disks.
 const ellipse=(rx,rz)=>Array.from({length:96},(_,i)=>{const a=i*Math.PI/48,dx=Math.cos(a)*rx,dz=Math.sin(a)*rz;return [secondSchoolField.u+dx*Math.cos(.108)+dz*Math.sin(.108),secondSchoolField.v-dx*Math.sin(.108)+dz*Math.cos(.108)];});
 s.surface(ellipse(47,25),'#a45e4d',.20,'rubber');s.surface(ellipse(40,19),'#5b8059',.23,'turf');
 for(let k=0;k<5;k++){const ring=ellipse(46-k*1.35,24-k*1.35);for(const e of segments([...ring,ring[0]]))line('#e3ddc8',e.start,e.end,.075,.018,.27);}
 const fp=(x,z)=>[secondSchoolField.u+x*Math.cos(.108)+z*Math.sin(.108),secondSchoolField.v-x*Math.sin(.108)+z*Math.cos(.108)];
 for(const z of [-12,12])line('#e2e1cf',fp(-27,z),fp(27,z),.09,.018,.28);
 for(const x of [-27,0,27])line('#e2e1cf',fp(x,-12),fp(x,12),.09,.018,.28);
 for(const side of [-1,1]){
  for(const z of [-3,3]){const [u,v]=fp(side*27,z);at(box,'#d8dace',u,1.4,v,.10,2.4,.10);}
  const [u,v]=fp(side*27,0);at(box,'#d8dace',u,2.64,v,.12,.12,6.1,.108);
  for(let z=-3;z<=3;z+=.35){const [x,y]=fp(side*28.4,z);at(box,'#a8b6a6',x,1.4,y,.02,2.3,.02);}
 }
 function reserve(kind,u,v,w,d){const ring=clearanceRect(u,v,w,d);if(!clear(ring,occupied))return false;occupied.push(ring);detail.furniture.push({kind,u,v,w,d,ring});return true;}
 for(const [u,v,w,d] of [[-15,47,8,20],[22,45,9,18],[-14,70,12,5],[23,68,12,5],[12,121,22,4],[101,35,18,5],[126,48,8,16],[202,130,13,6],[149,132,22,6]]){
  const ring=clearanceRect(u,v,w,d);if(!clear(ring,occupied))continue;occupied.push(ring);detail.gardens.push(ring);pad(u,v,w,d,'#677b51',.24,'soil');
  for(const side of [-1,1]){at(box,'#bbb5a1',u,.4,v+side*d/2,w+.3,.3,.25);at(box,'#bbb5a1',u+side*w/2,.4,v,.25,.3,d);}
  for(let x=-w/2+1.2;x<w/2-1;x+=2){trees.shrub(u+x,v-d/2+1,1.3,.7,.25);s.part('foliage','#617a48',u+x,s.ground(u,v)+.65,v-d/2+1,1.6,.7,1.2);}
  if(w>10)for(const dx of [-w*.28,w*.28]){trees.tree({x:u+dx,z:v,height:5.2,crown:3.3,base:.25});s.part('foliage','#6d8053',u+dx,s.ground(u,v)+4.6,v,2.4,2.3,2.4);}
 }
 for(const [u,v] of [[-12,31],[42,34],[118,28],[28,111],[145,124]])if(reserve('bench',u,v,2.5,1.2)){
  for(const dx of [-.85,.85])at(box,'#55645a',u+dx,.5,v,.1,.65,.6);
  for(let j=0;j<4;j++)at(box,'#907859',u,.79,v-.25+j*.16,2.2,.08,.12);at(box,'#907859',u,1.1,v-.3,2.2,.38,.08);
 }
 for(const [u,v] of [[-15,84],[180,135]])if(reserve('cycle-shelter',u,v,12,4)){
  pad(u,v,12,4,'#a8a696',.23,'paving');skin.box('roof','#728582',u,s.ground(u,v)+2.9,v,12,.15,3.8);
  for(const dx of [-5.5,5.5])for(const dz of [-1.5,1.5])at(box,'#56675e',u+dx,1.55,v+dz,.12,2.7,.12);
  for(let dx=-5;dx<=5;dx++)for(const dz of [-.45,.45]){at(box,'#aab7aa',u+dx,.6,v+dz,.05,.7,.05);at(box,'#aab7aa',u+dx,.96,v,.05,.05,1);}
 }
 for(const [u,v] of [[30,20],[-21,32],[120,60],[182,89],[45,111]])if(reserve('lamp',u,v,.7,.7))s.lamp(u,v,4.5);
 // Perimeter plinth, piers and metal infill, with a true northern gate opening.
 for(const e of segments([...boundary,boundary[0]])){
  const n=Math.ceil(e.length/2.6),a=-Math.atan2(e.end[1]-e.start[1],e.end[0]-e.start[0]);
  for(let i=0;i<n;i++){
   const u=e.start[0]+(e.end[0]-e.start[0])*(i+.5)/n,v=e.start[1]+(e.end[1]-e.start[1])*(i+.5)/n;
   if(v<12&&Math.abs(u)<12)continue;detail.fences.push([u,v]);
   skin.box('stone','#999789',u,s.ground(u,v)+.48,v,e.length/n,.65,.4,a);at(box,'#c4c0ad',u,.88,v,e.length/n,.12,.52,a);
   at(box,'#aeb0a1',u,1.47,v,.2,1.8,.4,a);
   for(const y of [1.05,2.15])at(box,'#4b6057',u,y,v,e.length/n,.065,.065,a);
   for(let dx=-1;dx<=1;dx+=.25)at(box,'#4b6057',u+dx*Math.cos(a),1.61,v-dx*Math.sin(a),.035,1.05,.035,a);
  }
 }
 for(const side of [-1,1]){
  at(box,'#565856',side*12,1.82,0,1.25,3.64,1.48);
  at(box,'#383c3a',side*12,.31,0,1.42,.62,1.62);
  at(box,'#414341',side*12,3.69,0,1.42,.14,1.62);
 }
 addSecondSchoolNameStone(s);
 s.root.userData.campusDetails=detail;
 refinement.facilities(boundary,secondSchoolBuildings,[field,...detail.paths,...detail.gardens,...detail.furniture.map(p=>p.ring)],forecourt);
 const refined=refinement.finish();
 const skinController=skin.finish(),faceController=facades.finish(),controller=s.finish(),release=controller.dispose;let disposed=false;
 const update=controller.update;controller.update=camera=>{update(camera);refined.update(camera);};
 controller.dispose=()=>{if(disposed)return;disposed=true;skinController.dispose();faceController.dispose();release();};return controller;
}
