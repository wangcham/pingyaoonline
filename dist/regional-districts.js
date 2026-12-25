import * as T from 'three';
import {addXuefuApartmentFront} from './xuefu-pair.js';
import {addRegionalLamps,addSurveyDistrict,createSurveyDistrictSteps,resolveSurveyBuildingRecord,addSurveyShedRoof,drawSurveyFacade} from './west-link-district.js';
import {createSurveyWindowBatch} from './building-lighting.js';
import {createUrbanBatch} from './urban-batch.js';
import {westGroundHeight} from './west-terrain.js';
import {createRegionalLayout,regionalFrames,regionalOpenGround,regionalAlleys,regionalSurvey,regionalFrameContains,regionalSurfaceOwner,regionalReserved,regionalRoadClear,regionalDetailClear,regionalImagePoint,regionalNames,regionalInRoof} from './regional-survey.js';
import {citySurfaceRoads} from './city-extension.js';
import {mapData} from './map-data.js';
import {segments,subtractConvexFootprint} from './geography.js';
import {clearancePolygonsOverlap,clearanceRect} from './road-clearance.js';

// The estimated green overlay is 20 mm above the original pond surfaces.
// Mask only its overlap, including the pond that straddles the parcel edge.
export function regionalParkCover(area){
 if(area.frame!=='north-gate'||area.kind!=='green')return area;
 const ponds=mapData.areas.filter(([k,r])=>k==='water'&&clearancePolygonsOverlap(area.ring,r));
 if(!ponds.length)return area;
 return maskSurveySurface(area,ponds.flatMap(([,pond])=>surveyTriangles(pond)));
}

// The original Huiji water boxes sit just 10.5 mm above the field. At
// altitude their depths round to the same value. Omit only the hidden
// field directly underneath each existing box, including its square ends.
export function regionalRiverCover(area){
 if(area.kind!=='field'||area.frame!=='east-gate')return area;
 const [width,path]=mapData.water.find(([w,p])=>w===7&&p.length>100);
 const strips=[];
 for(const {start:[x,z],end:[u,v],length} of segments(path)){
   const strip=clearanceRect((x+u)/2,(z+v)/2,length,width,-Math.atan2(v-z,u-x));
   if(clearancePolygonsOverlap(area.ring,strip))strips.push(strip);
 }
 return strips.length?maskSurveySurface(area,strips):area;
}

function surveyTriangles(ring){
 return T.ShapeUtils.triangulateShape(ring.map(([x,z])=>new T.Vector2(x,z)),[])
   .map(face=>face.map(i=>ring[i]));
}
function maskSurveySurface(area,cutters){
 let pieces=surveyTriangles(area.ring);
 for(const cutter of cutters){
   // Adjacent cutters can share a complete edge. Strict crossing tests
   // miss those cases, so only reject pieces outside the bounding box.
   const xs=cutter.map(v=>v[0]),zs=cutter.map(v=>v[1]);
   const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs);
   pieces=pieces.flatMap(p=>p.every(v=>v[0]<=l)||p.every(v=>v[0]>=r)||
     p.every(v=>v[1]<=t)||p.every(v=>v[1]>=b)?[p]:subtractConvexFootprint(p,cutter));
 }
 return {...area,cover:pieces};
}

export function addRegionalDistricts(scene,{progressive=false,excludeRoof=()=>false,registerStreetLights,onInstall,preloadWindows=false}={}){
 const glass=progressive&&preloadWindows?createSurveyWindowBatch():null;
 const layout=createRegionalLayout(),groups=[],farGeometry=new T.IcosahedronGeometry(.5,1),farMaterial=new T.MeshStandardMaterial({color:'#70815b',roughness:1});
 let night=false,nextUpdate=0,active=null;
 const status={total:0,ready:0,failed:0};
 function disposeProxy(proxy){
  const geometries=new Set(),materials=new Set();
  proxy.removeFromParent();
  proxy.traverse(o=>{
   // The temporary poles and lenses own GPU instance buffers separately
   // from their shared geometry. Retire both when the street is ready.
   if(o.isInstancedMesh)o.dispose();
   if(o.geometry)geometries.add(o.geometry);
   if(o.material)materials.add(o.material);
  });
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
 }
 function shell(roofs,root){
  const batch=createUrbanBatch(root,{chunkSize:500}),records=[],windows=[];
  for(const p of roofs){
   const r=resolveSurveyBuildingRecord(p,false),{x,z,w,d,angle,kind}=p,h=r.height-(kind==='shed'?1.1:.55),base=Math.max(...p.ring.map(v=>westGroundHeight(...v)))+.08,c=Math.cos(angle),s=Math.sin(angle);
   records.push(r);const box=(color,u,y,v,ww,hh,dd)=>batch.box(color,x+u*c+v*s,base+y,z-u*s+v*c,ww,hh,dd,angle);
   const paint=p.wallColor??(kind==='residential'?'#b7b4a3':kind==='public'?'#c8b991':kind==='shed'?'#b2b4a7':['#b9b1a0','#b9ae9a','#c0bba8'][p.id.length%3]);
   box('#88867a',0,-.08,0,w+.2,.4,d+.2);box(paint,0,h/2,0,w,h,d);
   addXuefuApartmentFront(p,h/r.floors,box);
   if(glass)drawSurveyFacade(p,r,base,()=>{},windows);
   if(kind==='shed')addSurveyShedRoof(batch,p,base+h);
   else{box(p.roofColor,0,h+.08,0,w+.22,.16,d+.22);for(const side of [-1,1]){box('#aaa99a',0,h+.35,side*(d/2-.08),w,.45,.16);box('#aaa99a',side*(w/2-.08),h+.35,0,.16,.45,d);}if(w>30&&r.floors>2)box('#aaa99b',w*.22,h+.5,-d*.18,3.3,.8,2.4);}
  }
  // Panes belong to the permanent parent, so a proxy swap never darkens
  // a block or uploads a second copy of its window transforms.
  glass?.add(root,windows);
  const proxy=batch.finish();proxy.name='建筑主体 · 细节准备中';root.userData.heightRecords=records;return proxy;
 }
 function install(g,d,onGeometryChange){
  const trees=d.root.userData.planting,far=new T.InstancedMesh(farGeometry,farMaterial,trees.length),transform=new T.Object3D();
  far.userData.seasonFoliage=true;
  trees.forEach((p,i)=>{transform.position.set(p.x,westGroundHeight(p.x,p.z)+(p.base??0)+p.height*.72,p.z);transform.scale.set(p.crown,p.height*.56,p.crown);transform.rotation.set(0,i*2.4,0);transform.updateMatrix();far.setMatrixAt(i,transform.matrix);});far.computeBoundingSphere();far.name='远景树冠';far.visible=false;d.root.add(far);
  // Bind the lighting to both near and distant crowns before their
  // seasonal materials inherit the shader hooks on attachment.
  onInstall?.(d.root);
  if(g.proxy){
   // Check both sets in their attached world transforms. Removed geometry
   // can affect a cached pavement sample even when the new street does not.
   onGeometryChange?.(g.proxy);
   disposeProxy(g.proxy);g.proxy=null;delete d.root.userData.heightRecords;g.root.add(d.root);
   onGeometryChange?.(d.root);
  }
  Object.assign(g,{detail:d,far,treeRoot:d.treeRoot,near:true,state:'ready',iterator:null,staging:null});d.setNight(night);status.ready++;
  // The initial lamps left with their proxy. Reuse their registered sources.
  if(!g.initialLamps)registerStreetLights?.(d.streetLights);
  g.initialLamps=null;
 }
 for(const frame of regionalFrames){
  const roofs=layout.roofs.filter(p=>p.renderFrame===frame.id&&!excludeRoof(p.ring)),ground=regionalOpenGround.filter(p=>p.frame===frame.id).map(regionalParkCover).map(regionalRiverCover);
  if(!roofs.length&&!ground.length)continue;
  const contains=(x,z,pad=0)=>regionalFrameContains(frame.id,x,z,pad)&&regionalSurfaceOwner(x,z)===frame.id;
  const config={name:`全城街坊 · ${regionalNames[frame.id]}`,layout:()=>({roofs,omitted:layout.omitted.filter(p=>p.id.startsWith(`regional-${frame.id}-`))}),survey:regionalSurvey,openGround:ground,alleys:regionalAlleys,contains,roadClear:regionalRoadClear,reserved:regionalReserved,useRaster:false,roads:citySurfaceRoads,treeSpacing:55,treeSeparation:22,chunkSize:500,fieldTextureOnly:true,courtyardWalls:true,streetFurniture:true,detailClear:regionalDetailClear,isOccupied:regionalInRoof};
  const g={config,center:regionalImagePoint(frame.id,640,360),state:'pending',iterator:null,proxy:null};
  config.preloadedWindows=!!glass;
  if(progressive){g.root=new T.Group();g.root.name=config.name;g.root.userData.seasonStream=true;scene.add(g.root);g.root.userData.survey=regionalSurvey;g.proxy=shell(roofs,g.root);}
  else{const d=addSurveyDistrict(scene,config);g.root=d.root;install(g,d);}
  groups.push(g);
 }
 status.total=groups.length;
 function distance(g,camera){return Math.hypot(camera.position.x-g.center[0],camera.position.z-g.center[1],camera.position.y);}
 // Run after the city has supplied all road and building exclusions. A
 // failed detail build keeps its working lamps until a successful swap.
 function prepareLamps(){
  for(const g of groups){
   if(!g.proxy||g.initialLamps)continue;
   g.initialLamps=addRegionalLamps(g.proxy,g.config);
   g.initialLamps.setNight(night);
   registerStreetLights?.(g.initialLamps.streetLights);
  }
 }
 return {groups,status,prepareLamps,setNight(value){night=value;glass?.setNight(value);groups.forEach(g=>(g.detail??g.initialLamps)?.setNight(value));},retryFailed(){
  for(const g of groups)if(g.state==='failed'){g.state='pending';status.failed--;}
 },update(camera,now,onGeometryChange){
  let changed=false;
  if(progressive&&status.ready+status.failed<status.total){
   if(!active){active=groups.filter(g=>g.state==='pending').sort((a,b)=>distance(a,camera)-distance(b,camera))[0]??null;
    if(active){active.state='building';active.staging=new T.Group();active.iterator=createSurveyDistrictSteps(active.staging,active.config);}}
   if(active){const end=performance.now()+3;
    try{do{const result=active.iterator.next();if(result.done){install(active,result.value,onGeometryChange);changed=true;active=null;break;}}while(performance.now()<end);}
    catch(error){console.error('街区细节加载失败',active.config.name,error);active.state='failed';status.failed++;active.iterator=null;if(active.staging)disposeProxy(active.staging);active.staging=null;active=null;}
   }
  }
  if(now>=nextUpdate){nextUpdate=now+250;
   for(const g of groups){if(!g.detail)continue;const d=distance(g,camera),near=g.near?d<1900:d<1500;
    if(near===g.near)continue;
    onGeometryChange?.(g.near?g.treeRoot:g.far);
    g.near=near;g.treeRoot.visible=near;g.far.visible=!near;changed=true;
    onGeometryChange?.(near?g.treeRoot:g.far);
   }
  }
  return changed;
 }};
}
