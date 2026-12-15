import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';
import {civicImagePoint,civicSiteSurveys} from './civic-sites-data.js';
import {westNeighbourImage,westNeighbourBlocks} from './west-neighbourhood-data.js';
import {xiguanImage,xiguanCores} from './xiguan-corridor-data.js';
import {xiguanBuildings} from './xiguan-corridor-layout.js';
import {schoolSites,schoolWorld} from './school-sites-data.js';
import {pointInRing} from './geography.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from './road-clearance.js';
import {citySurfaceRoads} from './city-extension.js';

// Coordinates are in the existing Amap image frames. The equipment is illustrative.
const gardenBlock=westNeighbourBlocks.find(b=>b.name.includes('柳根花园'));
const ziyueBlock=civicSiteSurveys.find(b=>b.id==='ziyuechen');
const plazaRoads=createRoadClearance(citySurfaceRoads);
export const communityCourts=[
 ['绿色都城',xiguanImage('green',162,398),.17,xiguanCores[0].ring,xiguanBuildings,'#698a80'],
 ['柳根花园',westNeighbourImage('garden',512,323),.18,gardenBlock.greens[0].ring,gardenBlock.buildings,'#ab715d'],
 ['紫悦宸',civicImagePoint('ziyuechen',834,428),.18,ziyueBlock.boundary,ziyueBlock.buildings,'#79859b'],
 ['又见平遥',[-1253+Math.cos(.132)*27+Math.sin(.132)*93,443.4-Math.sin(.132)*27+Math.cos(.132)*93],.132,null,[],'#917a62']
].map(([name,[x,z],a,boundary,roofs,color])=>{
 const ring=clearanceRect(x,z,10,7,a);
 const clear=(!boundary||ring.every(p=>pointInRing(...p,boundary)))&&plazaRoads.clear(ring)&&
  !roofs.some(b=>clearancePolygonsOverlap(b.ring,ring));
 return {name,x,z,a,ring,clear,color};
});
export const yardStops=communityCourts.filter(p=>p.clear).map(({name,x,z,a})=>({
 name:name+' · 健身角',address:'活动场地 · 铺装和器材位置含推测',
 keywords:'晨练 健身器材 小广场 乒乓球 '+(name==='紫悦宸'?'紫悦辰 紫悦城':''),
 eye:[x+Math.sin(a)*7,2.05,z+Math.cos(a)*7],target:[x,1.18,z]
}));
export const villageArchStops=[['ninggu','宁固',145,-77],['yuebi','岳壁',-65,-280]].map(([id,name,u,v])=>{
 const site=schoolSites.find(s=>s.id===id);
 const [x,z]=schoolWorld(site,u,v),[ex,ez]=schoolWorld(site,u,v+10);
 return {name:name+' · 村口牌坊',keywords:'乡镇 村庄 村口 牌楼 院落',address:'参考村街布局的示意牌坊，位置与样式待实拍核对',eye:[ex,1.85,ez],target:[x,3.24,z]};
});
export function addCommunityCourts(scene){
 for(const {name,x,z,a,clear,color} of communityCourts){
  if(!clear)continue;
  const root=new T.Group();root.name=name+' · 晨练场';root.position.set(x,name==='又见平遥'?.17:name==='绿色都城'?.045:name==='柳根花园'?.30:.21,z);
  root.rotation.y=a;scene.add(root);
  const batch=createUrbanBatch(root,{shapes:{wheel:new T.TorusGeometry(.45,.045,6,18)}}),box=batch.box;
  box('#999b8e',0,-.24,0,10,.48,7);
  const garden=name==='柳根花园',green=name==='绿色都城',theater=name==='又见平遥';
  if(green||garden){
   for(const u of [-4.5,4.5]){
    batch.part('stem','#695441',u,1.93,-2,.28,3.8,.28);
    for(let n=0;n<8;n++)batch.part('foliage',n%3?'#536e41':'#7a934d',u+Math.sin(n*2.4),3.8+n%3*.57,-2+Math.cos(n*2.4),2.3,2.6,2.5);
   }
  }
  for(let i=-4;i<=4;i++)for(let j=-2;j<=2;j++)
   box((i+j)%3?color:'#99a59a',i,.022,j,.986,.043,.986);
  // Two shoulder wheels, pivot plates and grips.
  const steel=green?'#246565':garden?'#763e3d':'#28658e',yellow=theater?'#efa039':'#ebc66c';
  if(!garden)for(const u of [-3,-2]){
   batch.part('stem',steel,u,.75,-1.45,.125,1.5,.125);
   batch.part('stem','#525951',u,.12,-1.45,.32,.15,.32);
   batch.part('wheel',yellow,u,1.35,-1.24,.98,.98,.98);
   for(const angle of [0,Math.PI/2])batch.part('box',yellow,u,1.35,-1.24,.05,.9,.05,0,0,angle);
   box(steel,u,1.35,-1.34,.14,.14,.28);
   box(steel,u+.29,1.65,-1.15,.065,.065,.18);
  }
  if(garden){
   box('#69514c',-2.55,1.47,-2.24,2.68,1.4,.19);
   for(const u of [-3.7,-1.4])box('#494e48',u,1.14,-2.24,.12,2.28,.14);
   box('#575b56',-2.55,2.26,-2.24,3.04,.17,.65);
   for(let n=0;n<5;n++){
    box(n%2?'#eae4cf':'#cfdbdd',-3.5+n*.47,1.49,-2.13,.4,.66,.02);
    for(let k=0;k<7;k++)box(k?'#97988b':'#a75347',-3.5+n*.47,1.72-k*.068,-2.115,.27,.019,.015);
   }
  }
  // Air walker with independent pendulum arms.
  if(name!=='紫悦宸'){
  for(const side of [-1,1]){
   box(steel,side*.72,.67,-1.45,.095,1.33,.11);
   box(yellow,side*.62,.71,-1.45,.08,1,.085);
   box(steel,side*.425,.24,-1.45,.41,.09,.44);
  }
  box(yellow,0,1.32,-1.45,1.56,.075,.075);
  }
  // Outdoor table with net, centreline and painted edges.
  if(!theater&&!garden){
  box('#306476',2.77,.79,-.12,1.525,.085,2.74);
  for(const u of [2.04,2.77,3.50])box('#edeada',u,.837,-.12,.019,.008,2.74);
  for(const s of [-1,1]){
   box('#a1aaa8',2.77,.39,-.12+s*.94,1.11,.75,.18);
   box('#edeada',2.77,.837,-.12+s*1.35,1.52,.01,.02);
  }
  box('#344247',2.77,.91,-.12,1.77,.152,.03);
  box('#ece7da',2.77,.992,-.12,1.77,.018,.032);
  }else{
   // Stone chess table and four low seats.
   batch.part('stem','#747973',2.55,.43,0,.41,.86,.41);
   box('#c4b89a',2.55,.89,0,1.02,.12,1.08);
   for(let n=-4;n<=4;n++){
    box('#665244',2.55+n*.086,.955,0,.006,.004,.79);
    box('#665244',2.55,.955,n*.097,.7,.004,.006);
   }
   for(const u of [-1,1])for(const v of [-1,1])batch.part('stem','#9d9989',2.55+u*.78,.26,v*.69,.48,.5,.48);
  }
  for(let k=-2;k<=2;k++)box('#825842',-2,.48,1.73+k*.105,2.55,.073,.09);
  for(const u of [-3,-1])box('#384244',u,.26,1.73,.095,.47,.5);
  for(const side of [-1,1]){
   const u=side*4.52;
   // The western garden path enters the fitness area through this opening.
   const entrance=garden&&side<0;
   if(entrance)for(const end of [-1,1])box('#868c87',u,.23,2.14*end,.82,.46,1.66);
   else box('#868c87',u,.23,0,.82,.46,5.94);
   for(let k=-5;k<=5;k++){
    if(entrance&&Math.abs(k)<3)continue;
    batch.part('foliage',k%3?'#54743d':'#8a984b',u,.61,k*.52,.78,.53,.82);
   }
  }
  batch.finish();
 }
}
