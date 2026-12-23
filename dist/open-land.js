import {plantMeadow} from './meadow.js';
import {neighbourhoodCorners,drawNeighbourhoodCorner} from './neighbourhood-corners.js';
import * as T from 'three';
import {setWindowNight} from './building-lighting.js';
import {occupiedLand} from './open-land-data.js';
import {mapData} from './map-data.js';
import {pointInRing} from './geography.js';
import {westGroundHeight} from './west-terrain.js';
import {isMoatCorridor} from './moat-data.js';
import {isGateApproach} from './gate-approaches.js';
import {createUrbanBatch} from './urban-batch.js';

// The mask includes buildings, paving, road shoulders, tree crowns and rail.
let landMask;
export function openLandClear(x,z,r){
 const {cols,rows,x0,z0,step,runs}=occupiedLand;
 if(!landMask){
  landMask=new Uint8Array(cols*rows);
  for(const run of runs.split(',')){
   const [start,n]=run.split('.').map(s=>parseInt(s,36));
   landMask.fill(1,start,start+n);
  }
 }
 const l=Math.floor((x-r-x0)/step),t=Math.floor((z-r-z0)/step);
 const right=Math.floor((x+r-x0)/step),bottom=Math.floor((z+r-z0)/step);
 if(l<0||t<0||right>=cols||bottom>=rows)return false;
 for(let j=t;j<=bottom;j++)for(let i=l;i<=right;i++)if(landMask[j*cols+i])return false;
 return true;
}
function landRandom(i,j){
 let seed=Math.imul(i,73856093)^Math.imul(j,19349663);
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
// Ground remains continuous under the street and across terrain tile seams.
export function fieldMaterial(){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
 mat.userData.meadow=true;mat.userData.weatherPermeable=true;
 if(typeof document==='undefined'){mat.color.set('#609451');return mat;}
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const pen=canvas.getContext('2d'),rand=landRandom(6,39);
 pen.fillStyle='#568345';pen.fillRect(0,0,1024,1024);
 for(let y=0;y<1024;y+=128){
  for(let x=0;x<1024;){
   const w=Math.min(1024-x,64*(1+Math.floor(rand()*4)));
   pen.fillStyle=['#548548','#689553','#5b914e','#74a45d','#578549','#6e9c55'][Math.floor(rand()*6)];
   pen.fillRect(x+1,y+1,w-2,126);
   pen.fillStyle='#34482a22';
   if(rand()<.55)for(let u=4;u<w;u+=4)pen.fillRect(x+u,y+2,1,124);
   else for(let v=4;v<128;v+=4)pen.fillRect(x+2,y+v,w-4,1);
   x+=w;
  }
 }
 for(let n=0;n<66000;n++){
  pen.fillStyle=n%2?'#18371728':'#f6f4c722';
  pen.fillRect(rand()*1024,rand()*1024,1+rand()*3,1+rand()*2);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
 mat.map=map;return mat;
}

export function landPatch(i,j){
 const rand=landRandom(i,j),x=i*24+12,z=j*24+12;
 if(!openLandClear(x,z,3)||Math.abs(x)<1050&&Math.abs(z)<950&&
    (pointInRing(x,z,mapData.wall)||isMoatCorridor(x,z,20)||isGateApproach(x,z,20)))return;
 // Avoid all foundations on the graded stretch of lower West Street.
 if(x>-2180&&x< -1160&&z> -115&&z<305)return;
 // The photographed Xinhua courtyard has a clear drive behind the gate.
 if(z===924&&(x===-2076||x===-2100||x===-2124||x===-2148))return;
 // Bespoke north-side storage courts, parking bays and trellises.
 if(z===900&&(x===-2028||x===-2004))return;
 // The east side-street courts have their own trees, nets and parking.
 if((j===39&&i>=-80&&i<=-77)||(i===-77&&(j===38||j===40)))return;
 // Low-rise courtyards south of 上西关街: keep generic plots off
 // the ball court, pergola, parking and frontage in the mapped gap.
 if((i===-83&&j===43)||(i===-77&&j>=43&&j<=47)||(i===-76&&(j===46||j===47)))return;
 // Bespoke street gardens, sports grounds and bicycle shelters at 柳根西街.
 if((i===-82&&(j===49||j===53))||(i===-79&&j===53)||(i===-77&&j===48)||(i===-76&&j>=48&&j<=51))return;
 // West Shuguang shop approaches and vine trellis have their own planting.
 if(((i===-76||i===-75)&&(j===65||j===66))||(i===-77&&j===69))return;
 // Dedicated estate landscaping takes precedence over the procedural layer.
 if(x> -2860&&x< -2410&&z>580&&z<1050)return;
 // Liu Xi's east apron and planting beds are modelled with the shop row.
 if(x> -2022&&x< -1974&&z>1281&&z<1316)return;
 const urban=x> -3500&&x<2500&&z> -2200&&z<2800;
 const clear=openLandClear(x,z,11);
 const edge=!openLandClear(x,z,45);
 const kind=clear&&edge&&rand()<(urban?.69:.23)?(urban?'residential':'yard'):
   clear&&urban&&rand()<.32?'court':'grove';
 return {x,z,kind,urban,clear,rand};
}
const corners=new Map(neighbourhoodCorners.map(p=>[p.x+','+p.z,p]));
function buildLandTile(i,j){
 const clumps=[],root=new T.Group(),batch=createUrbanBatch(root,{ground:westGroundHeight});
 for(let a=0;a<8;a++)for(let b=0;b<8;b++){
  const p=landPatch(i*8+a,j*8+b);if(!p)continue;
  const {x,z,kind,rand,urban,clear}=p;
  const box=(col,u,y,v,w,h,d)=>batch.box(col,x+u,y,z+v,w,h,d);
  const tree=(u,v)=>{
   const h=3+rand()*4;
   batch.part('stem','#705440',x+u,h*.29,z+v,.21,h*.63,.21);
   for(const side of [-1,1])batch.part('foliage',side<0?'#455f3c':rand()<.6?'#637f46':'#7c904c',x+u+side*.54,h*(side<0?.69:.8),z+v,2.7,h*.62,2.9);
  };
  if(kind==='grove'){
   const corner=corners.get(x+','+z);
   if(corner){drawNeighbourhoodCorner(batch,corner,tree);continue;}
   // Use a separate seed so existing courtyards and tree locations stay stable.
   const weed=landRandom(i*8+a+103,j*8+b-207);
   for(let k=0;k<16;k++){
    const u=(weed()-.5)*21,v=(weed()-.5)*21;
    // The Yiyuan park paths and table tennis courts postdate the occupancy raster.
    if(x+u>-587&&x+u<-493&&z+v>2528&&z+v<2588)continue;
    if(!openLandClear(x+u,z+v,1.1))continue;
    if(k%6===0)batch.part('foliage','#567b42',x+u,.18,z+v,1.5,.82,1.32);
    for(let n=0;n<4;n++)clumps.push([x+u+weed()- .5,-.135,z+v+weed()-.5,.66+weed()*.6,.28+weed()*.58,weed()*6.28]);
   }
   if(urban||rand()<.36)tree(0,0);
   if(clear)for(const u of [-7,7])for(const v of [-6,6])if(rand()<.57)tree(u,v);
   continue;
  }
  box('#93978c',0,-.045,0,21,.15,21);
  if(kind==='court'){
   for(const side of [-1,1]){
    box('#667955',side*7,.115,0,4,.17,18);
    for(const v of [-6,0,6])tree(side*7,v);
    for(const v of [-4,4]){
     box('#85624b',side*4,.48,v,.54,.12,2.2);
     for(const k of [-.83,.83])box('#4a554e',side*4,.25,v+k,.42,.45,.09);
    }
   }
   for(let n=-4;n<=4;n++)box('#737e7b',0,.037,n*2,9,.012,.065);
   continue;
  }
  const low=kind==='yard',floors=low?1:2+Math.floor(rand()*5),h=3.1*floors;
  const col=low?'#918b80':['#b3b2a8','#b99179','#cbc7b9','#aba8a2'][Math.floor(rand()*4)];
  box(col,0,h/2,-3,17,h,9);
  box('#716f6b',0,.42,-3,17.1,.85,9.1);
  if(low){
   batch.part('roof','#555755',x,h,z-3,10,1.6,18,Math.PI/2);
   for(const side of [-1,1]){
    box('#85817a',side*8.4,.93,5.6,.29,1.86,8);
    box('#85817a',side*5.2,.93,9.5,6.65,1.86,.3);
    box('#654033',side*1.76,1.2,9.5,.35,2.4,.42);
   }
   box('#494d4c',0,2.44,9.5,4.45,.25,1.05);
  }else{
   box('#656d6e',0,h+.14,-3,17.4,.28,9.4);
   box('#949794',-4,h+.86,-3,3.4,1.47,3);
   box('#a6a7a3',0,2.62,2.25,3.6,.21,1.65);
  }
  for(let f=0;f<floors;f++){
   const y=1.77+3.1*f;
   for(const u of [-6.7,-4.2,-1.7,1.7,4.2,6.7]){
    for(const side of [-1,1])batch.window('#45595d',x+u,y,z-3+side*4.54,1.54,1.43,.11);
    box('#d1cdc1',u,y-.75,1.61,1.8,.11,.31);
    box('#a5aba4',u,y,1.61,.05,1.42,.06);
   }
   if(!low)box('#ddd7ca',0,y+1.2,1.56,17.1,.13,.25);
  }
  box(low?'#6a392a':'#394747',0,1.23,1.61,1.72,2.46,.15);
  for(const side of [-1,1]){
   box('#647c4e',side*6.3,.18,6,4.5,.35,3);
   tree(side*6.3,6);
  }
 }
 batch.finish();plantMeadow(root,clumps);return root;
}
// Stream by 192 m block, never allocate an entire county of detailed meshes.
export function createOpenLand(scene,onChange=()=>{}){
 const root=new T.Group(),tiles=new Map();root.name='县城空地补景';scene.add(root);
 let previousNight,prevI,prevJ,prevRadius;
 const pending=[];
 function changed(i,j,group){
  if(group.children[0].children.length)onChange(i*192,j*192,192);
 }
 return (pos,night)=>{
  if(night!==previousNight){setWindowNight(root,night);previousNight=night;}
  const i=Math.floor(pos.x/192),j=Math.floor(pos.z/192),radius=pos.y>1400?0:2;
  let removed=false;
  if(i!==prevI||j!==prevJ||radius!==prevRadius){
   prevI=i;prevJ=j;prevRadius=radius;
   for(const [key,tile] of tiles)if(Math.max(Math.abs(tile.i-i),Math.abs(tile.j-j))>radius+1){
    const resources=new Set();
    tile.root.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material);o.dispose?.();}});
    resources.forEach(r=>r.dispose());root.remove(tile.root);tiles.delete(key);
    changed(tile.i,tile.j,tile.root);removed=true;
   }
   // Queue once per crossing. Prioritize the nearest edge of each block,
   // including the three adjacent tiles when standing on a corner.
   pending.length=0;
   for(let x=i-radius;x<=i+radius;x++)for(let z=j-radius;z<=j+radius;z++){
    const key=x+','+z;if(tiles.has(key))continue;
    const dx=Math.max(0,Math.abs(pos.x-x*192-96)-96);
    const dz=Math.max(0,Math.abs(pos.z-z*192-96)-96);
    pending.push({x,z,key,d:dx*dx+dz*dz,center:x===i&&z===j});
   }
   pending.sort((a,b)=>Number(a.center)-Number(b.center)||b.d-a.d);
  }
  if(!pending.length)return removed;
  const {x,z,key}=pending.pop(),group=buildLandTile(x,z);
  setWindowNight(group,night);root.add(group);tiles.set(key,{root:group,i:x,j:z});
  changed(x,z,group);return true;
 };
}
