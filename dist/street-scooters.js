import {parkedBike,bikePlateBlue} from './bike-parking.js';
import * as T from 'three';

// Use existing marked bays. Keep variation stable across chunk reloads.
export const showParkedScooters=true;

// Instanced parked electric scooters, metre scale. Parking rows are authored
// separately so this helper cannot place a vehicle across an entrance or road.
export function addParkedScooters(root,placements,ground=()=>0,chunkSize=0){
 if(!showParkedScooters)return {meshes:[],dispose(){}};
 const geometries={box:new T.BoxGeometry(1,1,1),wheel:new T.TorusGeometry(.22,.055,5,12),hub:new T.CylinderGeometry(.13,.13,.07,10)};
 const chunks=new Map(),mat=new T.MeshStandardMaterial({vertexColors:false,roughness:.74,metalness:.12});
 let slot,parts;
 function piece(kind,col,p,x,y,z,w,h,d,pitch=0){const c=Math.cos(p.angle),sn=Math.sin(p.angle);parts[kind].push({slot,col,x:p.u+x*c+z*sn,y:ground(p.u,p.v)+y,z:p.v-x*sn+z*c,w,h,d,a:p.angle,pitch});}
 for(const [i,p]of placements.entries()){
  // Keep every part on the same bike in one block. Use the original row
  // index for colour, licence plate and accessories even at block edges.
  const key=chunkSize?Math.floor(p.u/chunkSize)+':'+Math.floor(p.v/chunkSize):'all';
  if(!chunks.has(key))chunks.set(key,{box:[],wheel:[],hub:[]});
  parts=chunks.get(key);
  const seed=Math.abs(Math.round(p.u*137+p.v*211+i*31));
  const color=['#7a9299','#ab5c51','#d1c9b5','#4b565c','#73856c','#adb2b1'][seed%6];
  slot=parkedBike('ebike',p.u,ground(p.u,p.v),p.v,p.angle+Math.PI,color);
  slot.label=p.side;
  slot.number=String(10000+seed%90000);
  piece('box','#d5e2f8',p,0,.504,-.839,.235,.112,.018);
  piece('box',bikePlateBlue,p,0,.504,-.852,.218,.094,.011);
  for(const z of [-.55,.55]){piece('wheel','#303638',p,0,.29,z,1,1,1);piece('hub','#acb6b1',p,0,.29,z,1,1,1);}
  piece('box','#35433e',p,0,.4,0,.44,.13,1.35);
  piece('box',color,p,0,.53,-.37,.53,.38,.53);piece('box','#343e3b',p,0,.82,-.30,.55,.13,.67);
  piece('box',color,p,0,.67,.45,.47,.71,.19,-.22);piece('box','#b5bbb0',p,0,1.08,.42,.055,.43,.055);
  piece('box','#414b47',p,0,1.27,.39,.73,.055,.07);
  for(const side of [-1,1]){piece('box','#535f58',p,side*.31,1.40,.39,.025,.26,.025);piece('box','#bbc5bf',p,side*.36,1.54,.39,.16,.1,.055);}
  piece('box','#ded9b7',p,0,1.02,.58,.25,.14,.055);piece('box','#9e4232',p,0,.61,-.69,.28,.09,.045);
  if(p.detail){
   // Rear mudguard and licence bracket, front fork, split grips and stand.
   piece('box','#414949',p,0,.59,-.723,.194,.047,.241,.24);
   piece('box','#454747',p,0,.535,-.813,.167,.114,.032);
   piece('box','#373939',p,0,.583,.561,.179,.053,.413,-.06);
   for(const s of [-1,1]){
    piece('box','#9ba9a4',p,.081*s,.434,.539,.034,.317,.032,-.11);
    piece('box','#303637',p,.299*s,1.269,.397,.158,.077,.077);
    piece('box','#9c9d93',p,.132*s,.176,-.161,.026,.352,.033,.29);
    piece('box','#424341',p,.142*s,.024,-.211,.057,.027,.125);
   }
   piece('box','#7a8179',p,0,.31,.018,.393,.062,.49);
  }
  // Winter covers are attached to the vehicle slot so they go with the bike.
  if(p.cover){
   piece('box',p.cover,p,0,1.048,.177,.596,.672,.111,-.393);
   piece('box',p.cover,p,0,.737,.012,.556,.254,.127,-.532);
   for(const k of [-1,1]){
    piece('box',p.cover,p,k*.295,1.284,.283,.207,.182,.379,-.133);
    piece('box','#40343b',p,k*.294,1.255,.098,.149,.105,.028,-.133);
    piece('box','#edd9b7',p,k*.244,1.055,.121,.022,.633,.018,-.393);
   }
   for(let j=-2;j<=2;j++)piece('box',p.cover,p,0,1.055+j*.116,.12+j*.048,.495,.034,.02,-.393);
  }
  if(seed%4===0){
   piece('box','#344444',p,0,1.04,-.52,.425,.27,.36);
   piece('box',color,p,0,1.183,-.52,.44,.05,.38);
   piece('box','#cd4937',p,0,1.09,-.704,.28,.055,.012);
  }
  if(seed%5===0)continue;
  piece('box','#4d5e56',p,0,1.0,.48,.45,.31,.03); // shallow front basket
  for(const z of [.42,.68])piece('box','#4d5e56',p,0,.97,z,.45,.035,.035);
  for(const side of [-1,1])piece('box','#4d5e56',p,side*.21,.97,.55,.025,.28,.28);
 }
 const m=new T.Object3D(),col=new T.Color(),meshes=[];
 for(const block of chunks.values())for(const [kind,items]of Object.entries(block)){
  const mesh=new T.InstancedMesh(geometries[kind],mat,items.length);mesh.name=`沿街电动车-${kind}`;
  items.forEach((p,i)=>{p.slot.bind(mesh,i);m.position.set(p.x,p.y,p.z);m.rotation.set(kind==='hub'?0:p.pitch,kind==='wheel'?p.a+Math.PI/2:p.a,kind==='hub'?Math.PI/2:0,'YXZ');m.scale.set(p.w,p.h,p.d);m.updateMatrix();mesh.setMatrixAt(i,m.matrix);mesh.setColorAt(i,col.set(p.col));});mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);meshes.push(mesh);
 }
 return {meshes,dispose(){meshes.forEach(m=>m.removeFromParent());Object.values(geometries).forEach(g=>g.dispose());mat.dispose();}};
}
