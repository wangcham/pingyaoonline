import {landRandom,meadowTexture,createMeadowBatch} from './meadow.js';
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
// Ground remains continuous under the street and across terrain tile seams.
export function fieldMaterial(){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
 mat.userData.meadow=true;mat.userData.weatherPermeable=true;
 if(typeof document==='undefined'){mat.color.set('#609451');return mat;}
 mat.map=meadowTexture();return mat;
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
// The detailed and streamed clients share this list. Local centre X/Z,
// atlas row, source id and original storeys (default 2). See the parcel
// checks in scripts/reviewed-homes.mjs before adding a location.
export const reviewedHomes=[
 [2052,60,1374,'6993'],[1932,204,1118,'7195'],
 [2244,-156,1393,'6839'],[1812,324,1098,'7354'],
 [1020,-1260,1754,'6092'],
 [780,-1740,76,'5673'],[1044,-1332,1770,'6013'],
 [1188,1020,948,'8107',4],[1548,-108,1358,'6870',3],
 [1236,1188,863,'8759'],[1284,1380,863,'8759'],
 [1260,1428,863,'8759'],[-612,-924,1913,'11808',3],
 [-900,-852,2056,'11943'],[-4020,6300,4995,'22937',1]
];
export const residentialRoofThickness=.28;
export const courtyardRoofRise=1.6;
export function buildLandTile(i,j,include=null,includeShrub=null,meadow=createMeadowBatch(),{packWindows=false}={}){
 const seasonTrees=[],root=new T.Group(),batch=createUrbanBatch(root,{ground:westGroundHeight,packWindows});
 for(let a=0;a<8;a++)for(let b=0;b<8;b++){
  const p=landPatch(i*8+a,j*8+b);if(!p||include&&!include(p))continue;
  const {x,z,kind,rand,urban,clear}=p;
  const box=(col,u,y,v,w,h,d)=>batch.box(col,x+u,y,z+v,w,h,d);
  const tree=(u,v)=>{
   const h=3+rand()*4;
   const base=kind==='grove'?0:kind==='court'? .20:.355;
   seasonTrees.push({x:x+u,y:westGroundHeight(x+u,z+v)+base,z:z+v,height:h,crown:3.78});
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
    if(k%6===0&&(!includeShrub||includeShrub(p,x+u,z+v)))batch.part('foliage','#567b42',x+u,.18,z+v,1.5,.82,1.32);
    for(let n=0;n<4;n++)meadow.add(x+u+weed()- .5,-.135,z+v+weed()-.5,.66+weed()*.6,.28+weed()*.58,weed()*6.28);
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
   batch.part('roof','#555755',x,h,z-3,10,courtyardRoofRise,18,Math.PI/2);
   for(const side of [-1,1]){
    box('#85817a',side*8.4,.93,5.6,.29,1.86,8);
    box('#85817a',side*5.2,.93,9.5,6.65,1.86,.3);
    box('#654033',side*1.76,1.2,9.5,.35,2.4,.42);
   }
   box('#494d4c',0,2.44,9.5,4.45,.25,1.05);
  }else{
   box('#656d6e',0,h+residentialRoofThickness/2,-3,17.4,residentialRoofThickness,9.4);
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
 batch.finish().userData.seasonTrees=seasonTrees;meadow.finish(root);return root;
}
// A detailed block can replace its night-only counterpart between dusk
// and dawn. Detached batches will miss the next scene-wide clock update.
function detachNightBlock(group){
 if(!group?.parent)return;
 setWindowNight(group,false);
 group.removeFromParent();
}
function releaseLandBlock(group){
 const resources=new Set();
 group.traverse(o=>{
  if(!o.isMesh)return;
  if(o.material.userData.windowBrightness!==undefined)o.material.emissiveIntensity=0;
  resources.add(o.geometry);resources.add(o.material);
  if(o.customDepthMaterial)resources.add(o.customDepthMaterial);
  o.dispose?.();
 });
 resources.forEach(r=>r.dispose());
 group.removeFromParent();
}

// Within the camera's street range an existing residential block can still
// be visible after the detailed 5x5 area has moved on. Prepare its original
// houses and yards incrementally during the day, outside the scene. Reuse
// the same group through successive evening and morning transitions.
function prepareDistantHomes(root,lighting,blocks,preloadRange){
 const cache=new Map(),queue=[],meadow=createMeadowBatch();
 let lastX=Infinity,lastZ=Infinity,lastRange=0;
 const edge=(i,j,pos)=>Math.hypot(Math.max(0,Math.abs(pos.x-i*192-96)-96),
                                 Math.max(0,Math.abs(pos.z-j*192-96)-96));
 function mount(key,group,night,tiles){
  if(!group)return;
  if(!night||tiles.has(key)){detachNightBlock(group);return;}
  if(!group.parent){setWindowNight(group,true);root.add(group);}
 }
 function update(pos,range,night,tiles,resync){
  if(!range&&!lastRange)return;
  if(range!==lastRange||Math.hypot(pos.x-lastX,pos.z-lastZ)>=48){
   lastX=pos.x;lastZ=pos.z;lastRange=range;
   // The flight camera extends its fog plane in a single frame. Build
   // that extra ring ahead of time, but leave it out of the street scene.
   const reach=Math.max(range,preloadRange);
   for(const [key,entry] of cache){
    const d=edge(entry.i,entry.j,pos);
    if(!range||d>reach+240){
     if(entry.group)releaseLandBlock(entry.group);
     cache.delete(key);
    }else{
     const active=d<=range+(entry.active?240:128);
     if(active!==entry.active){
      entry.active=active;
      mount(key,entry.group,night&&active,tiles);
     }
    }
   }
   queue.length=0;
   const cx=Math.floor(pos.x/192),cz=Math.floor(pos.z/192);
   const span=range?Math.ceil((reach+128)/192):0;
   for(let i=cx-span;i<=cx+span;i++)for(let j=cz-span;j<=cz+span;j++){
    const key=i+','+j;
    if(cache.has(key))continue;
    const d=edge(i,j,pos);
    // At high altitude the detailed ring contains only the centre tile.
    // Keep the inner neighbours available too. mount() prevents duplicates.
    if(d<=reach+128)
     queue.push({i,j,key,active:d<=range+128,priority:d+(tiles.has(key)?range:0)});
   }
   queue.sort((a,b)=>b.priority-a.priority);
  }
  if(resync)for(const [key,{group,active}] of cache)mount(key,group,night&&active,tiles);
  if(!queue.length)return;
  const start=performance.now();
  for(let n=0;n<8&&queue.length;n++){
   const {i,j,key,active}=queue.pop(),reserved=blocks.get(key)?.cells;
   const include=p=>(p.kind==='residential'||p.kind==='yard')&&!reserved?.has(p.x+','+p.z);
   const group=buildLandTile(i,j,include,null,meadow,{packWindows:true});
   const populated=group.children[0].children.length>0;
   cache.set(key,{i,j,active,group:populated?group:null});
   if(populated){
    lighting?.bind(group);
    mount(key,group,night&&active,tiles);
   }
   if(performance.now()-start>=2)break;
  }
 }
 return {update,get pending(){return queue.length;},replace(key){detachNightBlock(cache.get(key)?.group);}};
}

// Prebuild the same complete, seeded parcels for lit street corners and
// reviewed houses. Mount these only while the full block is absent at
// night. No duplicate surfaces, extra trees or floating window lights.
function prepareNightParcels(scene,lighting,preloadRange){
 const root=new T.Group(),groups=new Map(),blocks=new Map();
 root.name='街角与住宅夜景';root.userData.seasonStream=true;scene.add(root);
 for(const [x,z] of [...reviewedHomes,...neighbourhoodCorners.map(p=>[p.x,p.z])]){
  const i=Math.floor(x/192),j=Math.floor(z/192),key=i+','+j;
  if(!blocks.has(key))blocks.set(key,{i,j,cells:new Set()});
  blocks.get(key).cells.add(x+','+z);
 }
 for(const [key,{i,j,cells}] of blocks){
  const group=buildLandTile(i,j,p=>cells.has(p.x+','+p.z));
  lighting?.bind(group);
  groups.set(key,group);
 }
 const distant=prepareDistantHomes(root,lighting,blocks,preloadRange);
 return {
  update:distant.update,
  get pending(){return distant.pending;},
  sync(tiles,night){
   for(const [key,group] of groups){
    if(!night||tiles.has(key)){detachNightBlock(group);continue;}
    // The global dawn pass may have dimmed this group before detaching it.
    if(!group.parent){setWindowNight(group,true);root.add(group);}
   }
  },
  replace(key){detachNightBlock(groups.get(key));distant.replace(key);}
 };
}
// Stream by 192 m block, never allocate an entire county of detailed meshes.
export function createOpenLand(scene,onChange=()=>{},lighting,preloadRange=0){
 const root=new T.Group(),tiles=new Map();root.name='县城空地补景';
 root.userData.seasonStream=true;scene.add(root);
 let previousNight,prevI,prevJ,prevRadius;
 const pending=[],meadow=createMeadowBatch(),parcels=prepareNightParcels(scene,lighting,preloadRange);
 function changed(i,j,group){
  if(group.children[0].children.length)onChange(i*192,j*192,192);
 }
 function update(pos,night,range=0){
  const clockChanged=night!==previousNight;
  if(clockChanged){setWindowNight(root,night);previousNight=night;}
  const i=Math.floor(pos.x/192),j=Math.floor(pos.z/192),radius=pos.y>1400?0:2;
  let removed=false;
  if(i!==prevI||j!==prevJ||radius!==prevRadius){
   prevI=i;prevJ=j;prevRadius=radius;
   for(const [key,tile] of tiles)if(Math.max(Math.abs(tile.i-i),Math.abs(tile.j-j))>radius+1){
    releaseLandBlock(tile.root);tiles.delete(key);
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
  if(clockChanged||removed)parcels.sync(tiles,night);
  parcels.update(pos,range,night,tiles,clockChanged||removed);
  if(!pending.length)return removed;
  const {x,z,key}=pending.pop(),group=buildLandTile(x,z,null,null,meadow);
  lighting?.bind(group);
  parcels.replace(key);
  setWindowNight(group,night);root.add(group);tiles.set(key,{root:group,i:x,j:z});
  changed(x,z,group);return true;
 }
 // Only the entry screen drains both queues. Normal play still streams
 // one nearby block and a small slice of the distant ring per frame.
 update.prepare=(pos,night,range)=>{
  const start=performance.now();
  do{
   update(pos,night,range);
   if(!pending.length&&!parcels.pending)return true;
  }while(performance.now()-start<6);
  return false;
 };
 return update;
}
