import * as T from 'three';
import {festivalFireworks} from './festival-fireworks.js';
import {mapData} from './map-data.js';
import {makeGrid,projectOnSegment,segments,sample} from './geography.js';
import {createUrbanBatch} from './urban-batch.js';
import {landscapeWalkingHeight} from './moat-terrain.js';
import {gateApproaches} from './gate-approaches.js';
import {oldTownFrontages} from './old-town-streets-data.js';
import {collectBuildingRecords} from './building-heights.js';
import {westGroundHeight} from './west-terrain.js';
import {buildingRoadClearance,clearanceRect} from './road-clearance.js';

const festivalColors=['#ff4138','#ffb83b','#54df99','#5ba9ff','#ff74bf','#b78aff'];
const festivalRoadNames=new Set(['东大街','西大街','北大街','南大街','南街','衙门街','城隍庙街','文庙街','书院街','下西关街','上西关街','永安北路','柳根街']);

export function createSpringFestival(scene){
 const root=new T.Group();root.name='春节装饰';scene.add(root);root.visible=false;
 const fixtures=createUrbanBatch(root,{ground:landscapeWalkingHeight,chunkSize:175});
 const lanterns=createUrbanBatch(root,{ground:landscapeWalkingHeight,chunkSize:175});
 const strings=[],charms=[],poles=[],glowBatches=new Map(),glowColor=new T.Color();
 let lanternCount=0,coloredTrees=0,facades=0;
 function glow(x,y,z,color,kind){
  const key=`${kind}:${Math.floor(x/200)}:${Math.floor(z/200)}`;
  if(!glowBatches.has(key))glowBatches.set(key,{kind,positions:[],colors:[]});
  const b=glowBatches.get(key);glowColor.set(color);
  b.positions.push(x,y,z);b.colors.push(glowColor.r,glowColor.g,glowColor.b);
 }
 function lantern(x,z,y,scale,color=festivalColors[0]){
  lanternCount++;
  lanterns.part('globe',color,x,y,z,.86*scale,.64*scale,.86*scale);
  glow(x,landscapeWalkingHeight(x,z)+y,z,color,'lantern');
  for(const side of [-1,1])fixtures.part('stem','#ce9a38',x,y+side*.33*scale,z,.34*scale,.055,.34*scale);
  fixtures.box(color,x,y-.48*scale,z,.075*scale,.28*scale,.075*scale);
  fixtures.box('#e1a640',x,y-.615*scale,z,.11*scale,.05,.11*scale);
 }
 function decorate(path,width,spacing,overhead){
  let next=spacing*.58;
  for(const line of segments(path)){
   const dx=(line.end[0]-line.start[0])/line.length,dz=(line.end[1]-line.start[1])/line.length;
   for(;next<line.length;next+=spacing){
    const [x,z]=sample(line,next/line.length);
    if(poles.some(p=>Math.hypot(x-p[0],z-p[1])<spacing*.55))continue;
    poles.push([x,z]);
    const span=width/2+.90;
    const sides=[-1,1].filter(side=>buildingRoadClearance.clear(clearanceRect(x-dz*side*span,z+dx*side*span,.45,.45)));
    const spanLights=overhead&&sides.length===2&&poles.length%2===0,top=spanLights?5.75:4.45;
    for(const side of sides){
     const offset=side*span,px=x-dz*offset,pz=z+dx*offset,a=Math.atan2(dx,dz);
     fixtures.box('#654839',px,top/2,pz,.13,top,.13);
     fixtures.box('#9b7a4b',px,.1,pz,.31,.2,.31);
     fixtures.box('#947044',px+dz*side*.36,4.39,pz-dx*side*.36,.76,.077,.085,-Math.atan2(-dx,dz));
     lantern(px+dz*side*.68,pz-dx*side*.68,3.96,1.17);
     lantern(px,pz,3.07,.86,poles.length%3===0?festivalColors[1]:festivalColors[0]);
     if(poles.length%3===2){
      // Suspend paired red crackers from the tassel of an existing lantern.
      const sx=px+dz*side*.68,sz=pz-dx*side*.68;
      strings.push({x:sx,z:sz,y:landscapeWalkingHeight(sx,sz)+2.54,phase:(poles.length*2939)%12000});
      fixtures.box('#f2b443',sx,2.91,sz,.024,.73,.024,a);
      for(let i=0;i<10;i++){
       const offset=i%2?.048:-.048;
       fixtures.part('stem','#dc2617',sx+dz*offset,2.54+i*.064,sz-dx*offset,.068,.145,.068,a,0,offset*12);
       fixtures.part('stem','#ffc94c',sx+dz*offset*1.54,2.5+i*.064,sz-dx*offset*1.54,.07,.022,.07,a,0,offset*12);
      }
     }
     if(poles.length%3===1)charms.push({x:px,z:pz,y:2.55,angle:a+Math.PI/2});
    }
    if(spanLights){
     fixtures.box('#594435',x,5.68,z,span*2,.036,.038,-Math.atan2(-dx,dz));
     for(let i=0;i<7;i++){
      const t=(i-3)*span*.24,px=x+dz*t,pz=z-dx*t,y=5.24+Math.abs(i-3)*.065;
      fixtures.box('#8c683c',px,(y+5.68)/2,pz,.022,5.68-y,.022);
      lantern(px,pz,y,.67,festivalColors[(poles.length+i)%festivalColors.length]);
     }
    }
   }
   next-=line.length;
  }
 }
 const streetGrid=makeGrid(75);
 const streets=mapData.roads.filter(([,,name,path])=>festivalRoadNames.has(name)&&path.some(([x,z])=>x>-3400&&x<900&&z>-970&&z<1590));
 function indexStreet(path,width){
  for(const line of segments(path)){
   const [x,z]=line.start,[xx,zz]=line.end,pad=width/2+55;
   streetGrid.add({line,width},Math.min(x,xx)-pad,Math.min(z,zz)-pad,Math.max(x,xx)+pad,Math.max(z,zz)+pad);
  }
 }
 function nearestStreet(x,z){
  let best=null;
  for(const {line,width} of streetGrid.at(x,z)){
   const p=projectOnSegment([x,z],line);
   if(!best||p.distance<best.distance)best={...p,line,width};
  }
  return best;
 }
 for(const [,width,,path] of streets)indexStreet(path,width);
 for(const [,width,name,path] of streets)decorate(path,width,['柳根街','永安北路','上西关街'].includes(name)?23:14,true);
 for(const approach of gateApproaches){
  const points=approach.points;
  const at=approach.deckSegment;
  const landing=[points[at+1],points[at+2]];
  const [x,z]=landing[1],dx=x-landing[0][0],dz=z-landing[0][1],length=Math.hypot(dx,dz);
  landing.push([x+dx*16/length,z+dz*16/length]);
  indexStreet(landing,approach.bridge.width);
  decorate(landing,approach.bridge.width,8,false);
 }

 // Use the centers and crown sizes from the rendered trees, including rotated
 // campus groups. LEDs are grouped into instanced-size point batches.
 scene.updateMatrixWorld(true);
 const point=new T.Vector3(),treesByCell=new Set();
 scene.traverse(group=>{
  for(const tree of group.userData.treePositions??[]){
   point.set(tree.x,tree.y,tree.z).applyMatrix4(group.matrixWorld);
   const {x,y,z}=point,road=nearestStreet(x,z),cell=`${Math.round(x/8)}:${Math.round(z/8)}`;
   if(!road||road.distance>road.width/2+20||treesByCell.has(cell))continue;
   treesByCell.add(cell);coloredTrees++;
   for(let i=0;i<36;i++){
    const t=i/35,a=i*.58+coloredTrees*.73,r=tree.crown*(.31+.13*Math.sin(t*Math.PI));
    glow(x+Math.cos(a)*r,y+tree.height*(.42+t*.49),z+Math.sin(a)*r,festivalColors[(i+coloredTrees)%festivalColors.length],'tree');
   }
   for(let i=0;i<14;i++){
    const a=i*.92,r=.18+tree.height*.008;
    glow(x+Math.cos(a)*r,y+.42+i*tree.height*.035,z+Math.sin(a)*r,festivalColors[(i+1)%festivalColors.length],'tree');
   }
  }
 });
 const facadeCells=new Set();
 for(const b of [...oldTownFrontages,...collectBuildingRecords(scene)]){
  const {x,z,w,d,height,angle=0}=b;
  if(![x,z,w,d,height].every(Number.isFinite)||height<2.8||w<3.5||b.kind==='shed')continue;
  const street=nearestStreet(x,z),cell=`${Math.round(x/7)}:${Math.round(z/7)}`;
  if(!street||street.distance>street.width/2+27||facadeCells.has(cell))continue;
  const [tx,tz]=sample(street.line,street.t),dx=tx-x,dz=tz-z;
  const q=[0,1,2,3].map(i=>angle+i*Math.PI/2).sort((a,c)=>dx*(Math.sin(c)-Math.sin(a))+dz*(Math.cos(c)-Math.cos(a)))[0];
  const across=Math.abs(Math.cos(q-angle))<.5,span=across?d:w,depth=across?w:d;
  const nx=Math.sin(q),nz=Math.cos(q),base=b.base??westGroundHeight(x,z);
  const rows=height>8?Math.min(3,Math.ceil(height/7)):1;
  const count=Math.min(9,Math.max(3,Math.round(span/1.6)));
  facadeCells.add(cell);facades++;
  for(let row=0;row<rows;row++){
   const y=base+Math.min(height-.63,3.0+row*3.3)+(height>6&&row===0?.32:0);
   for(let i=0;i<count;i++){
    const u=((i+.5)/count-.5)*span*.92,px=x+u*nz+nx*(depth/2+.53),pz=z-u*nx+nz*(depth/2+.53);
    const localY=y-landscapeWalkingHeight(px,pz);
    const color=festivalColors[(facades+i+row*2)%festivalColors.length];
    fixtures.box('#786146',px,localY+.46,pz,.028,.56,.028,q);
    lantern(px,pz,localY,height>8?.83:.70,color);
   }
  }
 }
 const frames=fixtures.finish(),light=lanterns.finish(),chunks=new Map();
 for(const mesh of [...frames.children,...light.children]){
  mesh.castShadow=false;
  const id=mesh.userData.chunkId;
  if(!chunks.has(id)){
   const [u,v]=id.split(':').map(Number);
   chunks.set(id,{x:u*175,z:v*175,meshes:[],visible:true});
  }
  chunks.get(id).meshes.push(mesh);
 }
 const lampMaterial=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false});
 const lanternGeometry=new T.SphereGeometry(.5,12,8);
 lampMaterial.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 lanternLocal;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nlanternLocal=position;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 lanternLocal;')
   .replace('#include <color_fragment>',`#include <color_fragment>
    float latitude=clamp(1.0-abs(lanternLocal.y)*2.0,0.0,1.0);
    float rib=pow(abs(sin(atan(lanternLocal.z,lanternLocal.x)*6.0)),.35);
    diffuseColor.rgb*=mix(.62,1.0,sqrt(latitude))*(.87+.13*rib);
    diffuseColor.rgb+=vec3(.10,.055,.012)*latitude*latitude;`);
 };
 const replaced=new Set();
 light.traverse(o=>{if(!o.isMesh)return;replaced.add(o.material);o.geometry=lanternGeometry;o.material=lampMaterial;o.castShadow=false;});
 replaced.forEach(mat=>mat.dispose());
 const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=64;
 const haloCtx=haloCanvas.getContext('2d'),gradient=haloCtx.createRadialGradient(32,32,0,32,32,32);
 gradient.addColorStop(0,'rgba(255,255,255,1)');gradient.addColorStop(.15,'rgba(255,255,255,.94)');
 gradient.addColorStop(.36,'rgba(255,255,255,.38)');gradient.addColorStop(1,'rgba(255,255,255,0)');
 haloCtx.fillStyle=gradient;haloCtx.fillRect(0,0,64,64);
 const glowMap=new T.CanvasTexture(haloCanvas);
 const glowMaterials={};
 for(const [kind,size] of [['tree',.69],['lantern',1.58]])glowMaterials[kind]=new T.PointsMaterial({
  size,map:glowMap,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,opacity:.38
 });
 for(const {kind,positions,colors} of glowBatches.values()){
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const points=new T.Points(geometry,glowMaterials[kind]);points.name=kind==='tree'?'树上多色彩灯':'多色灯笼光晕';root.add(points);
 }
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#b62720';ctx.fillRect(0,0,128,128);ctx.strokeStyle='#f3bf5b';ctx.lineWidth=5;ctx.strokeRect(8,8,112,112);
 ctx.fillStyle='#f4d075';ctx.font='bold 83px KaiTi,serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('福',64,64);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const plaques=new T.InstancedMesh(new T.PlaneGeometry(.36,.36),new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.83}),charms.length),obj=new T.Object3D();
 charms.forEach((p,i)=>{
  obj.position.set(p.x,landscapeWalkingHeight(p.x,p.z)+p.y,p.z);
  obj.rotation.set(0,p.angle,Math.PI/4);obj.updateMatrix();plaques.setMatrixAt(i,obj.matrix);
 });
 plaques.computeBoundingSphere();root.add(plaques);
 const fireworks=festivalFireworks(root,glowMap,strings);
 root.userData={display:'春节',firecrackerStrings:strings.length,lanternPairs:poles.length,lanternCount,coloredTrees,facades};
 return {root,setVisible(value){root.visible=value;},update(camera,ms=Date.now(),sound){
  if(!root.visible)return;
  fireworks.update(camera.position,ms,sound);
  const {x,y,z}=camera.position;
  for(const chunk of chunks.values()){
   const dx=Math.max(chunk.x-x,0,x-chunk.x-175),dz=Math.max(chunk.z-z,0,z-chunk.z-175);
   const visible=Math.hypot(dx,dz,y*1.5)<(chunk.visible?320:270);
   if(visible===chunk.visible)continue;
   chunk.visible=visible;
   for(const mesh of chunk.meshes)mesh.visible=visible;
  }
 },setNight(value){
  fireworks.setNight(value);
  lampMaterial.color.setScalar(value?1.4:.82);
  glowMaterials.tree.opacity=value?1:.51;
  glowMaterials.lantern.opacity=value?.83:.27;
 }};
}
