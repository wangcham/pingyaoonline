import {inShuguangMedian} from './shuanglin-boulevard.js';
import {yiyuanAlleyLinks,yiyuanEastLane} from './yiyuan-stationery-row.js';
import {parkedBike} from './bike-parking.js';
import {setWindowNight} from './building-lighting.js';
import * as T from 'three';
import {campusNeighbourhoodData} from './campus-neighbourhood-data.js';
import {createUrbanBatch} from './urban-batch.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {createCommerceMaterials} from './local-commerce-materials.js';
import {westGroundHeight} from './west-terrain.js';
import {stableDetailVisibility} from './render-stability.js';
import {addSchoolStreetLife} from './school-street-life.js';
import {schoolStreetViews} from './school-street-views.js';
import {xingpingView} from './xingping-entrance.js';
import {changyuanSidewalkPlan,isChangyuanShopParcel} from './changyuan-shop-row.js';
import {yonganSidewalkPlan,yonganReserved} from './yongan-crossing.js';
import {liugenReplacesRoadside} from './liugen-underpass.js';
import {yuebiGateStop} from './yuebi-school-gate.js';
import {shuguangGardenView,shuguangGardenStreet,shuguangGardenShopStops,addShuguangGardenFront,gardenSidewalkPlan,gardenReplacesFixture,gardenWestLane,gardenEntryLinks} from './shuguang-garden-front.js';

export const campusNeighbourhoodStops=campusNeighbourhoodData.zones.map(z=>{
 const p=campusNeighbourhoodData.facades.find(p=>p.school===z.id),x=p?.x??z.anchors[0][0],v=p?.z??z.anchors[0][1],a=p?.angle??0;
 return {id:'school-neighbourhood-'+z.id,name:z.name+'周边街区',keywords:`${z.name} 街道 小区 巷子 住宅 街区`,address:'街道与住宅细节 · 地图及照片参考，细部近似',eye:p?.view??[x+Math.sin(a)*10,3.4,v+Math.cos(a)*10],target:[x,4,v]};
}).concat(campusNeighbourhoodData.places.map(p=>{
 const stop={id:'neighbourhood-poi-'+p.id,name:p.name+' · 周边街坊',keywords:`${p.name} ${campusNeighbourhoodData.zones.find(z=>z.id===p.school).name} 住宅 小区`,address:p.address+' · 地图位置，边界未测绘',eye:[p.x+40,75,p.z+75],target:[p.x,3,p.z]};
 if(p.id==='B0FFFEV70N')return {...stop,name:'曙光花园 · 北门',address:shuguangGardenStreet.address,...shuguangGardenView};
 return p.id==='B0FFGAMFPI'?{...stop,name:'兴平家园 · 上西关街正门',address:'上西关街南侧 · 高德实拍及屋檐复核，尺寸估算',...xingpingView}:stop;
}),schoolStreetViews,yuebiGateStop,shuguangGardenStreet,shuguangGardenShopStops);

export function addCampusNeighbourhood(scene,data=campusNeighbourhoodData,roofIntersects){
 const includeSchoolStreets=data===campusNeighbourhoodData;
 if(roofIntersects){
  const clear=items=>items.filter(p=>!roofIntersects(p.ring));
  data={...data,sidewalks:clear(data.sidewalks),details:clear(data.details)};
 }
 const root=new T.Group();root.name='七校周边街道与住宅细节';scene.add(root);
 const batch=createUrbanBatch(root,{chunkSize:140}),skin=createCommerceMaterials(root,{chunkSize:140}),chunks=new Map();
 // Windows and lamp lenses stay in the scene beyond the street furniture
 // cutoff. Batch sixteen adjacent cells together, retaining each room level.
 const windows=createUrbanBatch(root,{chunkSize:560}),lamps=createCommerceMaterials(root,{chunkSize:560});
 function surface(p,color,y,kind='paving'){
  const key=Math.floor(p.x/140)+':'+Math.floor(p.z/140);if(!chunks.has(key)){const g=new T.Group();g.name='街区铺装分块';root.add(g);chunks.set(key,createSurveySurfaces(g));}chunks.get(key).polygon(p.ring,color,y,kind);
 }
 function tools(p){const c=Math.cos(p.angle||0),s=Math.sin(p.angle||0),base=p.base??westGroundHeight(p.x,p.z),at=(u,y,v)=>[p.x+u*c+v*s,base+y,p.z-u*s+v*c];return {
 box:(color,u,y,v,w,h,d)=>batch.box(color,...at(u,y,v),w,h,d,p.angle||0),
 tex:(kind,color,u,y,v,w,h,d)=>kind==='glass'?batch.box(color,...at(u,y,v),w,h,d,p.angle||0):(kind==='lamp'?lamps:skin).box(kind,color,...at(u,y,v),w,h,d,p.angle||0),
 window:(color,u,y,v,w,h,d)=>windows.window(color,...at(u,y,v),w,h,d,p.angle||0),
 part:(kind,color,u,y,v,w,h,d)=>batch.part(kind,color,...at(u,y,v),w,h,d,p.angle||0),at};}
 const hasGarden=data.places?.some(p=>p.id==='B0FFFEV70N'),sidewalks=[],details=[];
 const lanes=data.lanes.map(p=>yiyuanEastLane(hasGarden?gardenWestLane(p):p));
 const links=hasGarden?data.links.flatMap(gardenEntryLinks):data.links;
 for(const [i,part] of data.sidewalks.entries())for(const p of changyuanSidewalkPlan(part).flatMap(yonganSidewalkPlan).flatMap(p=>hasGarden?gardenSidewalkPlan(p):[p])){
  if(p.road==='柳根街'&&liugenReplacesRoadside(p.x,p.z,2.4))continue;
  if(p.road==='曙光街'&&inShuguangMedian(p.x,p.z))continue;
  sidewalks.push(p);
  const {box}=tools(p);
  if(p.road==='顺城北路'){
    // The continuous corridor already supplies paving and the bevel. Keep
    // the guidance tiles on the 5.8 m walking line, clear of the parking row.
    box('#b4a16b',0,.249,-p.side*.35,p.w,.016,.34);
    for(const v of [-.1,0,.1])box('#d2bd7b',0,.263,-p.side*.35+v,p.w,.012,.025);
    continue;
  }
  surface(p,'#bdb7a6',.225);
  // Segmented kerbs follow local terrain. Yellow guidance stays within paving;
  // the cleared breaks at roads, school gates and shop aprons remain open.
  box('#96998b',0,.22,-p.side*1.27,p.w,.22,.16);
  box('#d1c9b4',0,.235,p.side*1.28,p.w,.07,.14);
  box('#b4a16b',0,.239,p.side*.22,p.w,.016,.34);
  for(const v of [-.1,0,.1])box('#d2bd7b',0,.253,p.side*.22+v,p.w,.012,.025);
  if(i%7===0){box('#56615a',0,.24,-p.side*1.06,.72,.018,.28);for(let u=-.28;u<=.3;u+=.11)box('#8b9185',u,.255,-p.side*1.06,.035,.012,.26);}
 }
 if(includeSchoolStreets)lanes.push(...yiyuanAlleyLinks());
 for(const p of lanes){
  surface(p,'#92958b',p.top??.19,'asphalt');
  if(p.yiyuan)continue; // Gully and curb follow the two buildings.
  if(p.followEdges){
   for(const [i,j] of [[0,1],[2,3]]){
    const [x,z]=p.ring[i],[xx,zz]=p.ring[j],w=Math.hypot(xx-x,zz-z);
    const cx=(x+xx)/2-(zz-z)*.1/w,cz=(z+zz)/2+(xx-x)*.1/w;
    batch.box('#b9b6a4',cx,westGroundHeight(cx,cz)+.213,cz,w,.05,.16,-Math.atan2(zz-z,xx-x));
   }
  }else{
   const {box}=tools(p);
   for(const side of [-1,1])box('#b9b6a4',0,.213,side*(p.d/2-.10),p.w,.05,.16);
  }
 }
 for(const p of links){const x=(p.a[0]+p.b[0])/2,z=(p.a[1]+p.b[1])/2;surface({...p,x,z},'#c9c0a9',.235);}
 for(const [i,p] of data.facades.entries()){
  const {box,tex,part,window}=tools(p),low=p.kind==='lane-house',trim=low?'#b8b0a0':'#d2cdbb';
  const wall=low?['#b4a48b','#bcae97','#b49c83'][i%3]:['#c4b9a4','#b4b7a8','#cab89f'][i%3];
  tex(low?'brick':'plaster',wall,0,p.height/2,-.09,p.w-.06,p.height,.065);
  tex('stone','#928f7c',0,.34,-.025,p.w-.04,.68,.10);
  const rows=Math.max(1,p.levels),storey=(p.height-.5)/rows,cols=Math.max(1,Math.floor(p.w/3.25)),bay=p.w/cols;
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
   const u=(col+.5)*bay-p.w/2,y=row*storey+storey*.56,ww=Math.min(1.95,bay*.60),hh=Math.min(1.58,storey*.5);
   if(row===0&&Math.abs(u)<2.8||y+hh/2>p.height-.3)continue;
   box('#d3d2bf',u,y,.015,ww+.16,hh+.17,.11);window('#688285',u,y,.082,ww,hh,.035);
   for(const du of [-ww/2,0,ww/2])box('#ccd2c0',u+du,y,.12,.045,hh+.06,.045);
   box('#c0c8b6',u,y+.19,.12,ww,.04,.045);box('#9c9e8b',u,y-hh/2-.12,.15,ww+.28,.10,.38);
   if(row===0&&low)for(let bar=0;bar<5;bar++)box('#829280',u+(bar-2)*ww/5,y,.22,.022,hh,.025);
  }
  for(let row=1;row<rows;row++)box('#cfc6b0',0,row*storey,-.015,p.w,.12,.14);
  box('#d1c6af',0,p.height-.18,.015,p.w,.17,.24);
  // Shallow door surround, canopy, intercom and mail slots on an existing wall.
  // No invented house numbers or compound name is stamped on an inferred door.
  tex('stone',trim,0,1.44,.04,2.8,2.88,.22);box('#3e4947',0,1.37,.18,1.82,2.6,.12);
  window('#536b6c',0,1.43,.255,1.58,2.28,.035);
  for(const u of [-.84,0,.84])box('#aab4a9',u,1.4,.29,.055,2.45,.055);
  for(const u of [-.12,.12])box('#d7d1b9',u,1.25,.34,.035,.36,.07);
  box('#b1a996',0,.095,.85,3,.19,1.55);box('#9d9789',0,.18,.53,2.65,.13,.82);
  box('#767e73',0,2.99,.72,3.05,.10,1.7);tex('glass','#91a6a0',0,3.05,.72,2.95,.025,1.56);
  for(const u of [-1.25,1.25])box('#68756b',u,2.77,.66,.06,.37,1.1);
  tex('lamp','#ffe8c0',0,2.89,.28,.55,.065,.16);
  box('#b3b5a7',1.12,1.45,.24,.31,.47,.10);box('#3c5050',1.12,1.55,.30,.21,.16,.025);
  for(let k=0;k<3;k++)box('#626c61',1.12,1.4-k*.06,.30,.14,.016,.02);
  // Mailbox bank remains flush with the facade and outside the doorway.
  if(p.w>8)for(let col=0;col<2;col++)for(let row=0;row<3;row++){const u=-2.5+col*.32,y=.8+row*.27;box('#8c978e',u,y,.18,.30,.25,.23);box('#4c5b53',u,y+.06,.305,.22,.025,.02);}
  const pipe=Math.min(p.w/2-.3,4.8);box('#848e82',pipe,p.height/2,.11,.085,p.height,.09);box('#778275',pipe,.30,.25,.15,.18,.32);
  // AC housings, window sills and drying rails are confined to the existing
  // facade envelope. Only a restrained band is added to avoid duplicate windows.
  if(!low)for(let level=1;level<Math.min(p.levels,12);level++){
   const y=level*3.05+.75;if(y+1.0>p.height)break;
   for(const side of [-1,1]){const u=side*Math.min(p.w*.28,7.2);box('#b7bdb0',u,y,.25,.78,.48,.42);box('#6e7d74',u,y,.475,.62,.33,.025);for(let k=0;k<4;k++)box('#bdc5b7',u,y-.12+k*.08,.495,.58,.018,.02);}
   if(level%2===1&&p.w>12){box('#a7b0a0',0,y-.35,.38,2.3,.08,.55);for(const side of [-1,1])box('#73867a',side*1.1,y+.10,.65,.04,.85,.04);box('#73867a',0,y+.50,.65,2.25,.04,.04);}
  }
  if(low){box('#8b7c68',-1.04,1.4,.30,.11,2.6,.03);box('#8b7c68',1.04,1.4,.30,.11,2.6,.03);}
 }
 function bike(t,u,v,color,angle){const {box,part}=t;
  batch.trackBike(parkedBike('bicycle',...t.at(u,.19,v),angle+Math.PI,color));
  // Two wheels and forks, a sloped-frame suggestion, saddle and handlebars.
  for(const dv of [-.52,.52]){part('globe','#364740',u,.36,v+dv,.12,.62,.62);part('globe','#c4c7b7',u,.36,v+dv,.135,.42,.42);}
  box(color,u,.61,v,.10,.10,1.0);box(color,u,.69,v+.43,.07,.63,.07);box('#4e6055',u,.93,v-.2,.30,.08,.29);box('#738577',u,1.03,v+.43,.63,.045,.06);
  batch.trackBike(null);
 }
 for(const [i,p] of data.details.entries()){
  if(hasGarden&&gardenReplacesFixture(p))continue;
  if(yonganReserved(p.x,p.z))continue;
  if((p.kind==='street-tree'||p.kind==='cycle-rack')&&inShuguangMedian(p.x,p.z))continue;
  if(liugenReplacesRoadside(p.x,p.z))continue;
  if(p.kind==='cycle-rack'&&isChangyuanShopParcel(p.x,p.z))continue;
  details.push(p);
  const t=tools(p),{box,tex,part}=t;
  if(p.kind==='parking'){
   surface(p,'#a1a293',.165,'asphalt');
   for(const u of [-2.65,0,2.65])box('#dddcc6',u,.182,0,.075,.018,5);
   for(const v of [-2.48,2.48])box('#dddcc6',0,.182,v,5.3,.018,.075);
   for(const u of [-1.32,1.32]){box('#656d5e',u,.25,-1.85,1.3,.17,.15);box('#c3b377',u,.34,-1.85,.35,.02,.15);}
   if(p.car){const u=i%2?1.32:-1.32,color=['#a8b6b2','#c5c5b6','#727f87','#a77c69'][i%4];box(color,u,.70,.05,1.7,.65,3.85);box(color,u,1.21,-.18,1.53,.52,2.18);tex('glass','#526d74',u,1.27,.93,1.40,.38,.035);tex('glass','#526d74',u,1.27,-1.29,1.40,.37,.035);for(const side of [-1,1]){tex('glass','#526d74',u+side*.78,1.26,-.15,.025,.34,1.98);for(const v of [-1.22,1.25])part('globe','#39433c',u+side*.85,.45,v,.19,.57,.57);box('#e8dabb',u+side*.57,.78,1.99,.40,.16,.035);box('#934c40',u+side*.57,.80,-1.9,.4,.13,.025);}box('#e6ded1',u,.69,2.01,.40,.12,.025);}
  }else if(p.kind==='garden'||p.kind==='street-tree'){
   surface(p,'#6c8058',.20,'green');
   for(const v of [-p.d/2,p.d/2])box('#a6a38a',0,.26,v,p.w,.18,.12);
   for(const u of [-p.w/2,p.w/2])box('#a6a38a',u,.26,0,.12,.18,p.d);
   if(p.kind==='street-tree'){
    part('stem','#77735b',0,1.8,0,.18,3.2,.18);part('foliage','#6f8759',0,3.8,0,3.1,2.6,3.1);part('foliage','#81945f',.42,4.6,.28,2.5,1.9,2.4);
    if(i%5===0){box('#657b6d',.57,2.15,.4,.075,3.8,.075);box('#657b6d',.29,4.05,.4,.63,.08,.12);tex('lamp','#ffe4b4',.03,4.0,.4,.34,.06,.21);}
    for(const u of [-.42,.42])box('#788674',u,.85,0,.055,1.35,.055);box('#788674',0,1.35,0,.9,.05,.055);
   }else for(let j=0;j<5;j++)part('foliage',j%2?'#829365':'#698359',(j-2)*.6,.55,0,.90,.65,1.5);
  }else if(p.kind==='cycle-shelter'||p.kind==='cycle-rack'){
   surface(p,'#b1b2a0',.19);
   if(p.kind==='cycle-shelter'){
    for(const u of [-2.2,2.2])for(const v of [-1.1,1.1])box('#657b70',u,1.35,v,.07,2.3,.07);
    box('#809a91',0,2.59,0,4.7,.09,2.6);tex('glass','#9fb7a6',0,2.65,0,4.58,.025,2.5);
    for(const u of [-1.6,-.8,0,.8,1.6])box('#60786d',u,2.53,0,.045,.055,2.55);
   }
   for(let k=0;k<4;k++){const u=(k-1.5)*.77;box('#81998b',u,.30,-.65,.045,.30,.40);box('#81998b',u,.47,-.65,.42,.04,.04);if(k<3)bike(t,u,0,['#9a7964','#617c83','#8c9a68'][k],p.angle??0);}
  }else if(p.kind==='bench'){
   for(const u of [-.75,.75])box('#657a6c',u,.37,0,.12,.51,.68);
   for(let k=0;k<4;k++)box('#a78f67',0,.64,-.24+k*.15,2,.065,.11);
   for(let k=0;k<3;k++)box('#a78f67',0,.87+k*.13,-.40,2,.10,.055);
  }
 }
 for(const surfaces of chunks.values())surfaces.finish();batch.finish();const materials=skin.finish(),meshes=[];
 root.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingSphere();meshes.push(o);}});
 const glass=windows.finish(),lenses=lamps.finish();
 root.userData={details,facades:data.facades,sidewalks,links,lanes,estimated:true,source:'Amap public POIs and photos, existing satellite-traced footprints',heightRecords:[]};
 const garden=hasGarden?addShuguangGardenFront(root):null;
 const streetLife=includeSchoolStreets?addSchoolStreetLife(root):null;
 const center=new T.Vector3();let disposed=false;
 return {root,streetLights:streetLife?.streetLights??[],
   setNight(value){
     materials.setNight(value);lenses.setNight(value);setWindowNight(root,value);streetLife?.setNight(value);garden?.setNight(value);
   },
   update(camera){
     let changed=streetLife?.update(camera)??false;
     for(const m of meshes){
       const sphere=m.isInstancedMesh?m.boundingSphere:m.geometry.boundingSphere;
       center.copy(sphere.center).applyMatrix4(m.matrixWorld);
       const show=stableDetailVisibility(m.visible,camera.position.distanceTo(center)-sphere.radius,300,380);
       if(m.visible!==show){m.visible=show;changed=true;}
     }
     return changed;
   },
   dispose(){
     if(disposed)return;
     disposed=true;
     streetLife?.dispose();
     lenses.dispose();
     meshes.push(...glass.children);
     garden?.root.traverse(o=>{if(o.isMesh)meshes.push(o);});
     const gs=new Set(),ms=new Set(),ts=new Set();
     for(const mesh of meshes){
       if(mesh.isInstancedMesh)mesh.dispose();
       gs.add(mesh.geometry);
       for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
         ms.add(material);
         for(const value of Object.values(material))if(value?.isTexture)ts.add(value);
       }
     }
     gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());root.removeFromParent();
   },
 };
}
