import * as T from 'three';
import {registerNativeStreetLights} from './fixed-lighting.js';
import {createUrbanBatch} from './urban-batch.js';
import {createCommerceMaterials} from './local-commerce-materials.js';
import {addStationRoofName} from './gucheng-station-sign.js';
import {createStationCladding} from './gucheng-station-cladding.js';
import {stationLocal} from './gucheng-station-data.js';

// Pole positions are estimates from the two apparent depth rows on the plaza.
const facadeMasts=[[27.1,-74.85],[-20.45,-74.85],[-24.8,-89.5]];
export function stationFacadeLampBlocks(x,z,r=.3){
 const [u,v]=stationLocal(x,z);
 return facadeMasts.some(([a,b])=>(a-u)**2+(b-v)**2<(.31+r)**2);
}

// The two dated front elevations and the 2014 oblique photograph agree on
// the ten clerestory openings, central grouped windows and deep front eaves.
// Local -u is the right-hand wing when facing the station from the square.
export function addStationFacade(parent,world,angle){
 const root=new T.Group();root.name='古城站 · 临广场实拍立面';parent.add(root);
 const batch=createUrbanBatch(root),skin=createCommerceMaterials(root),clad=createStationCladding(root,world);
 const trim='#544c48',metal='#788185';
 const local=(u,y,v)=>{const [x,z]=world(u,v);return [x,y,z];};
 const box=(col,u,y,v,w,h,d)=>batch.box(col,...local(u,y,v),w,h,d,angle);
 const tex=(kind,col,u,y,v,w,h,d)=>skin.box(kind,col,...local(u,y,v),w,h,d,angle);
 const glass=(u,y,v,w,h)=>{
  batch.window('#748791',...local(u,y,v),w,h,.055,angle);
  clad.panel('glazing',u,y,v-.031,w-.01,h-.01);
 };
 function frame(u,y,v,w,h,ww,col){
  for(const k of [-1,1]){
   box(col,u+k*(w-ww)/2,y,v,ww,h,.055);
   box(col,u,y+k*(h-ww)/2,v,w,ww,.055);
  }
 }
 function window(u,y,v,w,h){
  glass(u,y,v,w,h);frame(u,y,v-.06,w,h,.096,metal);
  frame(u,y,v-.08,w-.42,h-.4,.041,trim);
  const a=w/2,b=h/2;
  for(const k of [-1,1]){
   box(trim,u+k*(a-.31),y,v-.088,.038,h-.12,.038);
   for(const j of [-1,1]){
    box(trim,u+k*(a-.24),y+j*(b-.35),v-.094,.36,.038,.038);
    box(trim,u+k*(a-.52),y+j*(b-.17),v-.094,.035,.31,.038);
   }
  }
 }
 function door(u,v,w){
  glass(u,5.36,v,w,2.74);
  frame(u,5.36,v-.06,w,2.74,.10,'#a5a59b');
  box('#92968e',u,5.35,v-.086,.065,2.72,.06);
  box('#788080',u,6.38,v-.086,w,.055,.06);
  for(const side of [-1,1])box('#acafa7',u+side*.16,5.16,v-.145,.037,.47,.055);
 }
 const facadeV=-18.80,centreBay=4.58;
 tex('plaster','#6c5044',0,9.40,facadeV+.14,48.6,11.10,.30);
 clad.panel('metal',0,9.40,facadeV-.014,48.6,11.10);
 for(let j=0;j<10;j++){
  const u=(j-4.5)*centreBay;
  glass(u,13.55,facadeV-.05,3.04,.82);
  frame(u,13.55,facadeV-.11,3.08,.89,.063,trim);
  for(const d of [-.53,.53])box(trim,u+d,13.55,facadeV-.14,.054,.81,.06);
  const shared=(j===4||j===5);
  if(!shared){window(u,9.22,facadeV-.055,3.15,1.93);door(u,facadeV-.055,3.11);}
  for(const side of [-1,1]){
   if(shared&&j+(side>0?1:0)===5)continue;
   const col=u+side*centreBay*.465;
   tex('plaster','#745342',col,7.55,facadeV-.24,.47,7.20,.58);
   clad.panel('metal',col,7.55,facadeV-.532,.47,7.20);
   box('#59453f',col,11.19,facadeV-.24,.55,.13,.62);
  }
 }
 for(const u of [-3.42,-1.14,1.14,3.42])window(u,9.22,facadeV-.055,2.25,1.93);
 for(const u of [-2.76,0,2.76])door(u,facadeV-.16,2.72);
 for(let j=0;j<10;j++){
  if(j===4||j===5)continue;
  const u=(j-4.5)*centreBay;
  for(let row=0;row<8;row++)box(row%2?'#899298':'#727f85',u,6.83+row*.072,facadeV-.102,3.10,.065,.034);
 }
 // The shallow light-coloured canopy sits below the large timber-coloured
 // eaves. Its ends hang free above the walking area.
 box('#a59f8b',0,7.73,-20.13,13.6,.18,2.7);
 box('#d1cab3',0,7.70,-21.47,13.73,.21,.13);
 function plaque(text,u,y,v,w,h){
  const c=document.createElement('canvas');c.width=512;c.height=96;
  const g=c.getContext('2d');g.fillStyle='#33424d';g.fillRect(0,0,512,96);
  g.font='bold 51px "Microsoft YaHei",sans-serif';g.fillStyle='#e7e6d8';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,49,465);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.71}));
  m.position.set(...local(u,y,v));m.rotation.y=angle+Math.PI;m.name='站房导向 · '+text;root.add(m);
 }
 plaque('进站口',0,6.57,facadeV-.28,8.7,.64);
 for(const side of [-1,1]){
  const u=side*31.5;
  tex('stone','#c4b59b',u,12.23,-19.99,15.1,16.60,.25);
  clad.panel('limestone',u,12.23,-20.119,15.1,16.60);
  tex('stone','#845e4e',u,4.27,-20.17,15.18,.82,.21);
  box('#59483f',u,20.57,-9.2,15.65,.18,22.6);
  box('#735847',u,20.77,-9.2,15.95,.14,22.91);
  const wing=side*47.9;
  tex('stone','#bead90',wing,9.11,-18.59,17.7,10.38,.24);
  clad.panel('limestone',wing,9.11,-18.715,17.7,10.38);
  glass(wing,13.95,-18.77,15.9,.77);frame(wing,13.95,-18.82,16,.85,.08,trim);
  for(let j=-4;j<=4;j++)box(trim,wing+j*1.61,13.95,-18.89,.075,.8,.058);
  const doorBlock=u+side*10.7;box('#58473c',doorBlock,6.84,-18.83,7.6,5.84,.28);
  for(const off of [-2.46,0,2.46]){window(doorBlock+off,8.89,-19.0,2.2,1.62);door(doorBlock+off,-19.03,2.27);}
  box('#cac2ab',doorBlock,6.67,-19.65,7.78,.15,1.8);
  if(side===-1)plaque('出口',doorBlock-2.46,6.28,-19.17,2.24,.49);
 }
 // Interlaced red lattice, side loops and tassels are visible on both piers
 // in 2023 and 2025. The pattern below is drawn independently from the photos.
 const knot=document.createElement('canvas');knot.width=384;knot.height=430;
 const k=knot.getContext('2d');k.lineCap='round';k.lineJoin='round';
 k.strokeStyle='#8a3d4b';k.lineWidth=6;
 function line(points){k.beginPath();points.forEach(([x,y],i)=>i?k.lineTo(x,y):k.moveTo(x,y));k.stroke();}
 for(const side of [-1,1])for(const i of [0,1,2]){
  k.beginPath();k.ellipse(192+side*97,147,78-i*13,55-i*11,0,0,Math.PI*2);k.stroke();
 }
 for(let i=-3;i<=3;i++){
  const y=i*14,w=79-Math.abs(y);
  line([[192+y-w,147-y-w],[192+y+w,147-y+w]]);
  line([[192+y-w,147+y+w],[192+y+w,147+y-w]]);
 }
 for(const n of [0,1,2]){const w=86+n*6;line([[192,147-w],[192+w,147],[192,147+w],[192-w,147],[192,147-w]]);}
 for(let i=-4;i<=4;i++)line([[192+i*5.8,243],[192+i*5.8,375-(i%2)*3]]);
 const knotTex=new T.CanvasTexture(knot);knotTex.colorSpace=T.SRGBColorSpace;
 const knotMat=new T.MeshStandardMaterial({map:knotTex,transparent:true,alphaTest:.4,roughness:.84,emissive:'#ff9692',emissiveMap:knotTex,emissiveIntensity:0});
 for(const u of [-31.5,31.5]){
  const knotMesh=new T.Mesh(new T.PlaneGeometry(5.12,5.37),knotMat);
  knotMesh.position.set(...local(u,11.35,-20.15));knotMesh.rotation.y=angle+Math.PI;knotMesh.name='站房石壁 · 盘长结';root.add(knotMesh);
 }
 // Each mast has a white shaft, bronze hub, curved radial arms and pale globes.
 const lenses=[],mastHeightScale=.76;
 function globe(u,y,v,diam,h=diam){lenses.push([...local(u,y*mastHeightScale,v),diam,h]);}
 for(const [u0,v0] of facadeMasts){
  const stem=(colour,u,y,v,w,h)=>batch.part('stem',colour,...local(u,y*mastHeightScale,v),w,h*mastHeightScale,w,angle);
  stem('#b6afa3',u0,.62,v0,.61,1.19);stem('#d5d3c5',u0,5.11,v0,.31,9.16);
  stem('#756c51',u0,9.56,v0,.57,1.0);stem('#645c48',u0,10.25,v0,1.04,.94);
  for(let j=0;j<6;j++){
   const a=2*Math.PI*j/6,du=Math.cos(a),dv=Math.sin(a);
   let prev=[u0+.36*du,10.28,v0+.36*dv];
   for(const [t,y] of [[.57,10.02],[.82,9.96],[1.0,10.17],[1.2,10.65]]){
    const q=[u0+t*du,y,v0+t*dv];
    const a3=new T.Vector3(...local(prev[0],prev[1]*mastHeightScale,prev[2])),b3=new T.Vector3(...local(q[0],q[1]*mastHeightScale,q[2]));
    const direction=b3.clone().sub(a3),mid=a3.clone().addScaledVector(direction,.5);
    const yaw=Math.atan2(direction.x,direction.z),pitch=-Math.atan2(direction.y,Math.hypot(direction.x,direction.z));
    batch.part('box','#76694f',mid.x,mid.y,mid.z,.068,.068,direction.length(),yaw,pitch);prev=q;
   }
   globe(u0+1.2*du,10.87,v0+1.2*dv,.46);
  }
  stem('#6d6149',u0,11.11,v0,.15,1.03);globe(u0,11.78,v0,.45,.60);
 }
 const lightMat=new T.MeshStandardMaterial({color:'#ddd9bc',roughness:.63,emissive:'#ffdb96',emissiveIntensity:0});
 const lamps=new T.InstancedMesh(new T.SphereGeometry(.5,12,10),lightMat,lenses.length),t=new T.Object3D();
 lenses.forEach(([x,y,z,d,h],i)=>{t.position.set(x,y,z);t.scale.set(d,h,d);t.updateMatrix();lamps.setMatrixAt(i,t.matrix);});
 lamps.computeBoundingSphere();lamps.name='站前多球花灯';root.add(lamps);
 batch.finish();const finish=skin.finish(),panelFinish=clad.finish(),sign=addStationRoofName(root,world,angle);
 const mastLights=facadeMasts.map(([u,v])=>new T.Vector3(...local(u,10.35*mastHeightScale,v)));
 registerNativeStreetLights(root,mastLights);
 return {root,mastLights,setNight(value){knotMat.emissiveIntensity=value?1.4:0;sign.setNight(value);finish.setNight(value);panelFinish.setNight(value);lightMat.emissiveIntensity=value?1.35:0;}};
}
