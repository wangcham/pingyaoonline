import {licunSurveyedVerge} from './licun-layout.js';
import {addYonganHostRecess,yonganHostWindowHidden} from './yongan-corner-shops.js';
import {campusResidentialFaceReserved} from './campus-neighbourhood-reservations.js';
import {isSchoolSite,schoolSiteIntersects} from './school-sites-data.js';
import * as T from 'three';
import {xuefuApartmentBay,addXuefuApartmentFront} from './xuefu-pair.js';
import {createSurveyWindowBatch,setWindowNight} from './building-lighting.js';
import {createUrbanBatch} from './urban-batch.js';
import {createTreeBatch} from './vegetation.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {resolveBuildingHeight} from './building-heights.js';
import {westGroundHeight} from './west-terrain.js';
import {mapData} from './map-data.js';
import {pointInRing,segments,projectOnSegment,sample,makeGrid} from './geography.js';
import {isWestSiteParcel} from './west-sites-data.js';
import {createWestLinkLayout,westLinkSurvey,westLinkOpenGround,westLinkAlleys,isWestLinkStudy,westLinkRoadClear} from './west-link-survey.js';
import {isQixiangBlock} from './qixiang-block-data.js';
import {westTrackMeetsSidewalk} from './rail-crossings.js';
import {huijiBedOffset,huijiRoadRun} from './huiji-bridge.js';
import {wenjingOwnsCentre} from './wenjing-median.js';
import {wenjingFrontReserved} from './wenjing-roadside.js';
import {tollPlazaReserved} from './pingyao-toll-plaza.js';
import {liugenReplacesRoadside} from './liugen-underpass.js';
import {yonganReserved} from './yongan-crossing.js';

export function addWestLinkDistrict(scene,{extraReserved=()=>false,excludeRoof=()=>false,packWindows=true}={}){
  return addSurveyDistrict(scene,{packWindows,name:'平遥二中至三中街坊',layout:()=>{const layout=createWestLinkLayout();return {...layout,roofs:layout.roofs.filter(p=>!excludeRoof(p.ring))};},survey:westLinkSurvey,openGround:westLinkOpenGround.filter(g=>!schoolSiteIntersects(g.ring)),alleys:westLinkAlleys,contains:(x,z,pad=0)=>!extraReserved(x,z,pad)&&isWestLinkStudy(x,z,pad)&&!isSchoolSite(x,z,pad)&&!isQixiangBlock(x,z,3),roadClear:westLinkRoadClear,reserved:(x,z,pad=0)=>extraReserved(x,z,pad)||isSchoolSite(x,z,pad)||isWestSiteParcel(x,z,pad)||isQixiangBlock(x,z,pad+3)});
}
export function addSurveyDistrict(scene,config){
  const steps=createSurveyDistrictSteps(scene,config);let result;
  do{result=steps.next();}while(!result.done);return result.value;
}
export function resolveSurveyBuildingRecord(p,useRaster){
  const {x,z,w,d,angle,kind}=p;
  const r=resolveBuildingHeight({x,z,w,d,angle,buildingType:kind==='lowrise'?'residential':kind==='shed'?'industrial':kind,fallbackFloors:p.levels,levels:p.xinhuaResidence?p.levels:undefined,knownHeight:p.knownHeight,osmHeight:p.osmHeight,osmLevels:p.osmLevels,source:p.heightSource,useRasterHeight:useRaster,preserveFloorClass:true,preferRasterHeight:useRaster!==false&&p.levels<8});
  return {...p,...r,heightSource:r.heightSource==='existing-approximation'?'satellite-morphology-estimate':r.heightSource,levelsSource:'类型和建筑形态估计，非实测层数',heightClass:r.floors<=1?'single-storey':r.floors<=3?'low-rise':r.floors<=7?'multi-storey':'high-rise',name:kind==='residential'?'影像判读住宅楼':kind==='public'?'影像判读公共楼群':kind==='shed'?'影像判读蓝顶长屋':'影像判读低层连排楼房',confidence:r.estimated?Math.min(r.confidence,p.levels>=10?.25:.4):r.confidence,estimated:r.estimated,footprintEstimated:true};
}

// The shared pitched geometry has its ridge along local X. Long north-south
// sheds use the same metre footprint with the ridge turned through 90 degrees.
export function addSurveyShedRoof(batch,p,eave,withDetails=false){
  const length=Math.max(p.w,p.d),width=Math.min(p.w,p.d);
  const angle=p.angle+(p.d>p.w?Math.PI/2:0),rise=1.1;
  batch.part('roof',p.roofColor,p.x,eave,p.z,length,rise,width,angle);
  if(!withDetails)return;
  // A ridge cap and the two eave flashings sit on the outside of the roof.
  batch.box('#87939a',p.x,eave+rise,p.z,length,.08,.17,angle);
  for(const side of [-1,1]){
    const offset=side*(width/2-.055);
    batch.box('#78868b',p.x+offset*Math.sin(angle),eave+.035,p.z+offset*Math.cos(angle),length,.12,.12,angle);
  }
}
// The district lamp pass runs before interactive streaming. Its filtered
// road segments also drive the sidewalks. Occupancy is still tested live.
const regionalLampRoads=new WeakMap();
function surveyRoads(config){
  const isWestLinkStudy=config.contains;
  return (config.roads??mapData.roads).filter(([type])=>!['path','footway','pedestrian'].includes(type)).flatMap(road=>segments(road[3]).map(line=>({road,line,width:road[1],name:road[2],customBridge:huijiRoadRun(road,line)===null})))
    .filter(({line})=>[0,.25,.5,.75,1].some(t=>isWestLinkStudy(...sample(line,t),30)));
}
// Keep the original 3 m sampling, junction exclusions and loading pauses
// identical for full districts and the mobile tile export.
export function surveySidewalkPlan(config,inRoof=config.isOccupied){
  const {contains:isWestLinkStudy,reserved:isWestSiteParcel}=config;
  const roads=regionalLampRoads.get(config)??surveyRoads(config);
  const roadNeighbourGrid=makeGrid(80);
  for(const item of roads){const {line,width}=item,pad=width/2+8;roadNeighbourGrid.add(item,Math.min(line.start[0],line.end[0])-pad,Math.min(line.start[1],line.end[1])-pad,Math.max(line.start[0],line.end[0])+pad,Math.max(line.start[1],line.end[1])+pad);}
  function* draw({line,width,customBridge},dx,dz,surfaces,accept){
    for(let d=2;!customBridge&&d<line.length;d+=3){
      if(Math.floor((d-2)/3)%24===0)yield;
      const [x,z]=sample(line,d/line.length);
      for(const side of [-1,1]){
        const px=x-dz*(width/2+1.3)*side,pz=z+dx*(width/2+1.3)*side;
        if(!isWestLinkStudy(px,pz)||isWestSiteParcel(px,pz,2)||inRoof(px,pz,1.5)||westTrackMeetsSidewalk(px,pz)||wenjingOwnsCentre(px,pz,1.5)||wenjingFrontReserved(px,pz,1.5)||licunSurveyedVerge(px,pz)||tollPlazaReserved(px,pz,2.4)||liugenReplacesRoadside(px,pz,2.4)||yonganReserved(px,pz,1.5)||
          roadNeighbourGrid.at(px,pz).some(other=>other.line!==line&&projectOnSegment([px,pz],other.line).distance<other.width/2+1.8))continue;
        if(!accept(px,pz))continue;
        surfaces.strip([px-dx*1.5,pz-dz*1.5],[px+dx*1.5,pz+dz*1.5],1.8,'#b5b09e',.145,'paving');
      }
    }
  }
  return {roads,draw};
}

function surveyLamps(config,line,width,dx,dz,inRoof,box,lampHeads,drain,cover){
  const {contains:isWestLinkStudy,reserved:isWestSiteParcel,roadClear:westLinkRoadClear}=config;
  for(let distance=24;distance<line.length;distance+=70){
    const [x,z]=sample(line,distance/line.length);
    if(!isWestLinkStudy(x,z)||tollPlazaReserved(x,z)||liugenReplacesRoadside(x,z)||yonganReserved(x,z)||wenjingFrontReserved(x,z))continue;
    for(const side of [-1,1]){
      const px=x-dz*(width/2+2.5)*side,pz=z+dx*(width/2+2.5)*side;
      if(!isWestLinkStudy(px,pz)||isWestSiteParcel(px,pz,.8)||inRoof(px,pz,1)||!westLinkRoadClear(px,pz,.7)||wenjingOwnsCentre(px,pz,1)||wenjingFrontReserved(px,pz,1)||licunSurveyedVerge(px,pz)||tollPlazaReserved(px,pz,1)||liugenReplacesRoadside(px,pz,1)||yonganReserved(px,pz,1))continue;
      const y=westGroundHeight(px,pz),a=-Math.atan2(dz,dx);
      box('#6b716d',px,y+3.25,pz,.15,6.5,.15);
      box('#717874',px+dz*side*.55,y+6.35,pz-dx*side*.55,.15,.15,1.2,a);
      lampHeads.push({x:px+dz*side,y:y+6.36,z:pz-dx*side,angle:a});
      drain?.(px,y,pz,a);
    }
    cover?.(x,z);
  }
}

// The initial district and the finished street must use identical lamp
// positions and night materials, including the offset below each lens.
function installSurveyLights(root,lampHeads){
  const transform=new T.Object3D();
  const lampMaterial=new T.MeshStandardMaterial({color:'#e4dfbf',emissive:'#f7dba1',emissiveIntensity:0,roughness:.45});
  lampMaterial.userData.streetLamp=true;
  if(lampHeads.length){const heads=new T.InstancedMesh(new T.BoxGeometry(1,1,1),lampMaterial,lampHeads.length);lampHeads.forEach((p,i)=>{transform.position.set(p.x,p.y,p.z);transform.rotation.set(0,p.angle,0);transform.scale.set(.35,.16,.9);transform.updateMatrix();heads.setMatrixAt(i,transform.matrix);});heads.computeBoundingSphere();root.add(heads);}
  const streetLights=lampHeads.map(({x,y,z})=>new T.Vector3(x,y-.23,z));
  return {streetLights,setNight(value){lampMaterial.emissiveIntensity=value?1.8:0;}};
}

export function addRegionalLamps(root,config){
  const batch=createUrbanBatch(root),heads=[];
  if(config.streetFurniture){
    const roads=surveyRoads(config);
    regionalLampRoads.set(config,roads);
    for(const {line,width,customBridge} of roads){
      if(customBridge||width<6)continue;
      const dx=(line.end[0]-line.start[0])/line.length,dz=(line.end[1]-line.start[1])/line.length;
      surveyLamps(config,line,width,dx,dz,config.isOccupied,batch.box,heads);
    }
  }
  batch.finish();
  return installSurveyLights(root,heads);
}

// Tile export runs before the progressive pass. Both paths use the original
// 1.5 metre sections and the same survey and obstruction checks.
export function* drawSurveyedAlleys(config,surfaces,inRoof=config.isOccupied,inside=null){
  const drawn=[];
  for(const {points,width} of config.alleys)for(const line of segments(points)){
    const n=Math.ceil(line.length/1.5),nx=-(line.end[1]-line.start[1])/line.length,nz=(line.end[0]-line.start[0])/line.length;
    for(let i=0;i<n;i++){
      if(i%96===0)yield;
      const a=sample(line,i/n),b=sample(line,(i+1)/n),corners=[a,b].flatMap(([x,z])=>[-1,1].map(k=>[x+nx*k*width/2,z+nz*k*width/2]));
      if(!corners.every(([x,z])=>config.contains(x,z)&&!config.reserved(x,z)&&!inRoof(x,z,.45)&&
        config.roadClear(x,z)&&!config.openGround.some(p=>pointInRing(x,z,p.ring))))continue;
      if(inside&&!corners.every(([x,z])=>inside(x,z)))continue;
      surfaces.strip(a,b,width,'#94968b',.17,'asphalt');drawn.push({a,b,width});
    }
  }
  return drawn;
}

export function drawSurveyFacade(p,r,base,box,windows){
  const {x,z,w,d,angle,kind}=p,c=Math.cos(angle),s=Math.sin(angle);
  const storey=(r.height-(kind==='shed'?1.1:.55))/r.floors;
  const cornerHost=p.id==='link-south-46',eastHost=p.id==='link-south-50',bakeryHost=p.id==='link-south-14';
  function local(fn,color,u,y,v,ww,hh,dd,a=0){fn(color,x+u*c+v*s,base+y,z-u*s+v*c,ww,hh,dd,angle+a);}
  for(let face=0;face<4;face++){
    if(p.xinhuaResidence&&face===0)continue;
    const a=face*Math.PI/2,ca=Math.cos(a),sa=Math.sin(a),span=face%2?d:w,depth=face%2?w:d;
    if(campusResidentialFaceReserved(x+Math.sin(angle+a)*(depth/2+.14),z+Math.cos(angle+a)*(depth/2+.14),angle+a,span))continue;
    const bays=Math.max(1,Math.round(span/(kind==='shed'?7:3.8))),bay=span/bays;
    for(let floor=0;floor<r.floors;floor++)for(let i=0;i<bays;i++){
      if((bakeryHost||p.shuguangRetailTrim)&&face===3&&(floor<2||(i>0&&i<bays-1)))continue;
      if(xuefuApartmentBay(p.id,face,floor,i)||yonganHostWindowHidden(p,face,floor,i,bays))continue;
      const off=(i+.5)*bay-span/2,u=off*ca+(depth/2+.035)*sa,v=-off*sa+(depth/2+.035)*ca;
      const ww=Math.min(2.5,bay*.73),hh=Math.min(1.75,storey*.53),y=floor*storey+storey*.57;
      if(face%2===0&&floor===0&&(i%4===1||bays===1)){
        const du=off*ca+(depth/2+.12)*sa,dv=-off*sa+(depth/2+.12)*ca;
        local(box,'#576668',du,1.12,dv,1.3,2.24,.12,a);
        local(box,'#93978f',du,2.46,dv,2.3,.16,1.1,a);
        if(kind==='lowrise'||kind==='commercial')local(box,['#586961','#92725d','#586e7a'][i%3],du,2.8,dv,Math.min(4,bay*.94),.62,.22,a);
      }else windows?.push({x:x+u*c+v*s,y:base+y,z:z-u*s+v*c,w:ww,h:hh,angle:angle+a});
      // Projecting window cages above the photographed Shuguang shops.
      if((cornerHost||eastHost)&&face===0&&floor>0&&i%3!==0&&(i+floor)%3!==0){
        const trim=(i+floor)%2?'#ebe5d9':'#d5d2c8',y0=y-hh*.5;
        for(const k of [-1,1]){
          local(box,trim,u+k*ww*.511,y,v+.258,.044,hh+.12,.489);
          local(box,trim,u,y+k*(hh*.5+.042),v+.258,ww+.146,.075,.501);
        }
        for(let j=-6;j<=6;j++)local(box,trim,u+j*ww/13,y,v+.492,.023,hh,.021);
        for(const dy of [.28,.63])local(box,trim,u,y0+dy,v+.509,ww+.087,.027,.027);
      }
      if(face%2===0&&floor>0&&i%3===0&&kind==='residential'){
        local(box,'#c6c4b5',u,floor*storey+.6,v,ww+.35,.13,.6,a);
        local(box,'#bdbcae',u,floor*storey+.95,v+.22*ca,ww+.25,.55,.08,a);
      }
    }
    if((bakeryHost||p.shuguangRetailTrim)&&face===3)continue;
    if(r.floors>1)for(let f=1;f<r.floors;f++)local(box,'#aaa99d',(depth/2+.02)*sa,f*storey,-0+(depth/2+.02)*ca,span,.12,.14,a);
  }
}

// Share the original front paving layout with the mobile tile exporter.
// Only the full district builds yard walls and gates.
export function* surveyAprons(p,r,config,inRoof=config.isOccupied){
  const {openGround:westLinkOpenGround,contains:isWestLinkStudy,roadClear:westLinkRoadClear,reserved:isWestSiteParcel}=config;
  const {x,z,w,d,angle,kind}=p,c=Math.cos(angle),s=Math.sin(angle);
  if(!campusResidentialFaceReserved(x+Math.sin(angle)*(d/2+.14),z+Math.cos(angle)*(d/2+.14),angle,w)&&config.courtyardWalls&&kind==='lowrise'&&r.floors<=2&&!config.retailFrontages?.some(s=>s.buildingId===p.id&&Math.cos(s.angle-angle)>.9)){
    for(let u=-w/2+6;u<w/2-6;u+=12){
      const v=d/2+2.45,wx=x+u*c+v*s,wz=z-u*s+v*c;
      const corners=[[-5.5,-2.1],[5.5,-2.1],[5.5,2.1],[-5.5,2.1]].map(([du,dv])=>[wx+du*c+dv*s,wz-du*s+dv*c]);
      if(!corners.every(([xx,zz])=>isWestLinkStudy(xx,zz)&&!inRoof(xx,zz,.15))||!config.detailClear?.(corners))continue;
      yield {corners,wx,wz,u,v,tint:'#b1ae9f',height:.082,yard:true};
    }
  }
  // Image-visible setbacks between parallel roof rows: small paved aprons,
  // clipped before they meet another building, a lane, field or campus.
  for(const side of [-1,1])for(let u=-w/2+1.5;u<w/2-1.5;u+=3){
    const v=side*(d/2+2.25),wx=x+u*c+v*s,wz=z-u*s+v*c;
    const corners=[[-1.5,-1.8],[1.5,-1.8],[1.5,1.8],[-1.5,1.8]].map(([du,dv])=>[wx+du*c+dv*s,wz-du*s+dv*c]);
    if(!corners.every(([x,z])=>isWestLinkStudy(x,z)&&!isWestSiteParcel(x,z)&&!inRoof(x,z,.3)&&westLinkRoadClear(x,z)&&!westLinkOpenGround.some(g=>pointInRing(x,z,g.ring))))continue;
    yield {corners,wx,wz,tint:kind==='shed'?'#aaa696':'#b3af9f',height:.085,yard:false};
  }
}

// The source uses an axis-aligned oval over the surveyed land outline.
// Check both footprints during export because their edges need not coincide.
export function surveyTrackLayers(area){
  const xs=area.ring.map(p=>p[0]),zs=area.ring.map(p=>p[1]);
  const cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2;
  const rx=(Math.max(...xs)-Math.min(...xs))*.42,rz=(Math.max(...zs)-Math.min(...zs))*.39;
  const oval=Array.from({length:64},(_,i)=>[cx+Math.cos(i*Math.PI/32)*rx,cz+Math.sin(i*Math.PI/32)*rz]);
  const inner=oval.map(([x,z])=>[cx+(x-cx)*.87,cz+(z-cz)*.77]);
  return [[area.ring,area.color,.045,'ground'],[oval,'#a0715c',.06,'ground'],[inner,'#68806a',.075,'ground']];
}

// Preserve the placement order and seed of each original tree, even when
// the mobile exporter needs only a subset of the district.
export function surveyTreePlan(config,drawnAlleys,inRoof=config.isOccupied){
  const {openGround:westLinkOpenGround,contains:isWestLinkStudy,roadClear:westLinkRoadClear,reserved:isWestSiteParcel}=config;
  const planting=[],spacing=config.treeSeparation??10,neighbours=makeGrid(32),lanes=makeGrid(32);
  function plant(p){
    planting.push(p);
    neighbours.add(p,p.x-spacing,p.z-spacing,p.x+spacing,p.z+spacing);
  }
  for(const {a,b,width} of drawnAlleys){
    const limit=width/2+3,line={start:a,end:b,length:Math.hypot(b[0]-a[0],b[1]-a[1])};
    lanes.add({line,limit},Math.min(a[0],b[0])-limit,Math.min(a[1],b[1])-limit,
      Math.max(a[0],b[0])+limit,Math.max(a[1],b[1])+limit);
  }
  function freeTree(x,z){return !licunSurveyedVerge(x,z)&&isWestLinkStudy(x,z)&&!isWestSiteParcel(x,z,4)&&!inRoof(x,z,4)&&westLinkRoadClear(x,z,2.5)&&
    !westLinkOpenGround.some(p=>p.kind!=='green'&&pointInRing(x,z,p.ring))&&
    !lanes.at(x,z).some(({line,limit})=>projectOnSegment([x,z],line).distance<limit)&&
    neighbours.at(x,z).every(p=>Math.hypot(p.x-x,p.z-z)>spacing);}
  function row({name,width,line},dx,dz){
    // No second tree row is added to the existing Shuncheng detailed road module.
    if(name.includes('顺城')||width<6)return;
    for(let d=12;d<line.length;d+=(config.treeSpacing??28)){const [x,z]=sample(line,d/line.length);for(const side of [-1,1]){
      const px=x-dz*(width/2+5)*side,pz=z+dx*(width/2+5)*side;if(freeTree(px,pz))plant({x:px,z:pz,height:6.8,crown:4.6,base:.16});
    }}
  }
  function* visible(){
    // Planted internal yards are visible within the apartment estates. These
    // sparse rows follow the open spaces between roofs, never the north fields.
    for(const area of westLinkOpenGround.filter(p=>p.kind==='green')){
      const xs=area.ring.map(p=>p[0]),zs=area.ring.map(p=>p[1]);
      for(let x=Math.min(...xs)+5;x<Math.max(...xs);x+=18)for(let z=Math.min(...zs)+5;z<Math.max(...zs);z+=18)if(pointInRing(x,z,area.ring)&&freeTree(x,z))plant({x,z,height:6.1,crown:5.5,base:.08});
    }
    // Resolve spacing before dropping trees in the channel, so bank trees retain
    // their exact locations and the stable indices used by the crown generator.
    for(const [i,p] of planting.entries()){
      if(huijiBedOffset(p.x,p.z)<-.1||wenjingOwnsCentre(p.x,p.z)||wenjingFrontReserved(p.x,p.z)||tollPlazaReserved(p.x,p.z,p.crown/2)||liugenReplacesRoadside(p.x,p.z,p.crown/2)||yonganReserved(p.x,p.z))continue;
      yield [p,i];
    }
  }
  return {row,visible};
}

// The same geometry path can be consumed synchronously by local districts or
// cooperatively by the regional loader. No reduced-detail replacement code.
export function* createSurveyDistrictSteps(scene,config){
  const {layout:createWestLinkLayout,survey:westLinkSurvey,openGround:westLinkOpenGround}=config;
  const root=new T.Group();root.name=config.name;scene.add(root);
  const batch=createUrbanBatch(root,{chunkSize:config.chunkSize??0,boxSplit:config.boxSplit}),surfaces=createSurveySurfaces(root,{batchFineGround:config.batchFineGround}),trees=createTreeBatch(root,{ground:westGroundHeight,leafDensity:12,park:true,chunkSize:config.chunkSize??0});
  const {roofs,omitted}=createWestLinkLayout(),heightRecords=[],windows=[],lampHeads=[];
  const roofGrid=makeGrid(80);
  for(const p of roofs){const xs=p.ring.map(v=>v[0]),zs=p.ring.map(v=>v[1]);roofGrid.add(p,Math.min(...xs)-8,Math.min(...zs)-8,Math.max(...xs)+8,Math.max(...zs)+8);}
  const box=(...p)=>batch.box(...p);
  const inRoof=(x,z,pad=0)=>config.isOccupied?config.isOccupied(x,z,pad):roofGrid.at(x,z).some(p=>{
    if(Math.abs(x-p.x)>p.w/2+p.d/2+pad||Math.abs(z-p.z)>p.w/2+p.d/2+pad)return false;
    const c=Math.cos(p.angle),s=Math.sin(p.angle),dx=x-p.x,dz=z-p.z;
    return Math.abs(dx*c-dz*s)<p.w/2+pad&&Math.abs(dx*s+dz*c)<p.d/2+pad;
  });
  const forecourtSamples=[],courtyardRecords=[];
  for(const p of roofs){
    const {x,z,w,d,angle,kind}=p,c=Math.cos(angle),s=Math.sin(angle);
    const base=Math.max(...p.ring.map(([x,z])=>westGroundHeight(x,z)))+.08;
    const r=resolveSurveyBuildingRecord(p,config.useRaster);
    const height=r.height,h=height-(kind==='shed'?1.1:.55),storey=h/r.floors;
    heightRecords.push(r);
    const cornerHost=p.id==='link-south-46',eastHost=p.id==='link-south-50';
    // The photo above 晨晨酥饼 shows an ochre end wall with a circled 2.
    const bakeryHost=p.id==='link-south-14';
    const paint=bakeryHost?'#daa856':cornerHost||eastHost?'#d4b16e':p.wallColor??(kind==='residential'?'#b7b4a3':kind==='public'?'#c8b991':kind==='shed'?'#b2b4a7':['#b9b1a0','#b9ae9a','#c0bba8'][p.id.length%3]);
    function local(fn,color,u,y,v,ww,hh,dd,a=0){fn(color,x+u*c+v*s,base+y,z-u*s+v*c,ww,hh,dd,angle+a);}
    if(cornerHost||eastHost){
      addYonganHostRecess(p,r,h,(...args)=>local(box,...args),paint);
      if(eastHost){
        local(box,'#a25d4a',-w/2-.028,1.685,d/2-2.526,.073,3.354,4.931);
        local(box,'#9c604d',-w/2-.064,3.449,d/2-2.526,.087,.143,4.942);
      }else for(const y of [.37*h,.59*h,.82*h]){
        local(box,'#a68e64',-w/2-.044,y,-.34,.090,.70,.92);
        local(box,'#535d58',-w/2-.10,y,-.34,.035,.57,.76);
        local(box,'#ab9f84',-w/2-.13,y,-.34,.033,.58,.050);
      }
      local(box,'#865140',-w/2-.13,h+.21,0,.32,.36,d+.62);
    }else{local(box,'#88867a',0,-.08,0,w+.2,.4,d+.2);local(box,paint,0,h/2,0,w,h,d);}
    if(bakeryHost||p.shuguangRetailTrim){
      for(const k of [-1,1]){
        local(box,'#944d38',0,h+.36,k*d/2,w+.38,.46,.294);
        local(box,'#914b35',k*w/2,h+.36,0,.32,.46,d+.33);
        local(box,'#c99d5e',-w/2-.043,h/2,k*(d/2-.226),.102,h,.361);
      }
    }
    if(kind==='shed'){
      addSurveyShedRoof(batch,p,base+h,true);
    }else{
      local(box,p.roofColor,0,h+.08,0,w+.22,.16,d+.22);
      for(const side of [-1,1]){local(box,'#aaa99a',0,h+.35,side*(d/2-.08),w,.45,.16);local(box,'#aaa99a',side*(w/2-.08),h+.35,0,.16,.45,d);}
      if(w>30&&r.floors>2)local(box,'#aaa99b',w*.22,h+.5,-d*.18,3.3,.8,2.4);
    }
    // One textured quad per recessed framed window (two triangles), backed by
    // actual walls/sills/entrances. Keeps long apartment rows inexpensive.
    addXuefuApartmentFront(p,storey,(...args)=>local(box,...args));
    drawSurveyFacade(p,r,base,box,config.preloadedWindows?null:windows);
    for(const {corners,wx,wz,u,v,tint,height:lift,yard} of surveyAprons(p,r,config,inRoof)){
      if(yard){
        for(const side of [-1,1]){local(box,'#96958a',u+side*5.4,.85,v,.16,1.7,4.2);local(box,'#aaa99b',u+side*5.4,1.73,v,.22,.1,4.3);}
        local(box,'#96958a',u-3.25,.85,v+2.02,4.3,1.7,.16);
        local(box,'#96958a',u+3.25,.85,v+2.02,4.3,1.7,.16);
        local(box,'#66726d',u,.94,v+2.05,2.05,1.88,.13);
        local(box,'#aaa99b',u,1.96,v+2.05,2.3,.15,.4);
        courtyardRecords.push({x:wx,z:wz,ring:corners});
      }else forecourtSamples.push([wx,wz]);
      surfaces.polygon(corners,tint,lift,'paving');
    }
    // A single long residential row can have many apron and entry checks.
    // Let the regional scheduler inspect its time budget after each roof.
    yield;
  }
  for(const area of westLinkOpenGround){
    if(area.kind==='sports'){
      for(const layer of surveyTrackLayers(area))surfaces.polygon(...layer);
      yield;
      continue;
    }
    const field=area.kind==='field';
    // The mapped park overlay must change with the underlying lawn.
    // Keep sports grounds and the other yard surfaces in their own batches.
    const kind=area.kind==='soil'?'soil':area.kind==='paving'?'paving':
      area.kind==='green'&&area.cover?'regional-green':field&&config.fieldTextureOnly?'field':'ground';
    for(const ring of area.cover??[area.ring])surfaces.polygon(ring,field?'#719452':area.color,.045,kind);
    const xs=area.ring.map(p=>p[0]),zs=area.ring.map(p=>p[1]);
    if(area.kind==='field'&&!config.fieldTextureOnly){
      // Thin field furrows, clipped to the observed field polygon; not houses.
      for(let x=Math.min(...xs)+4;x<Math.max(...xs);x+=12)for(let z=Math.min(...zs);z<Math.max(...zs);z+=5){
        const a=[x,z],b=[x+.6,z+4.95];if(pointInRing(...a,area.ring)&&pointInRing(...b,area.ring))surfaces.strip(a,b,1.5,'#777f5c',.052,'ground');
      }
    }
    yield;
  }
  // Build verified minor lanes behind frontages. Clip every short section to
  // the study boundary, occupied footprints, campuses, fields and public roads.
  const drawnAlleys=yield* drawSurveyedAlleys(config,surfaces,inRoof);
  // Street edges / setbacks along the real network; leave carriageways and
  // intersections untouched. Stops and original camera controls are unchanged.
  const {roads,draw}=surveySidewalkPlan(config,inRoof),curbs=[];
  const plan=surveyTreePlan(config,drawnAlleys,inRoof);
  for(const item of roads){
    const {line,width,customBridge}=item;
    const dx=(line.end[0]-line.start[0])/line.length,dz=(line.end[1]-line.start[1])/line.length;
    yield* draw(item,dx,dz,surfaces,(px,pz)=>curbs.push([px,pz]));
    if(!customBridge&&config.streetFurniture&&width>=6){
      surveyLamps(config,line,width,dx,dz,inRoof,box,lampHeads,(px,y,pz,a)=>{
          box('#666b65',px,y+.18,pz,1,.035,.33,a);
          for(let k=-.35;k<=.35;k+=.14)box('#9b9d91',px+k*dx,y+.204,pz+k*dz,.025,.015,.30,a);
      },(x,z)=>batch.part('stem','#666d69',x,westGroundHeight(x,z)+.156,z,.65,.018,.65));
    }
    plan.row(item,dx,dz);
  }
  const visiblePlanting=[];
  for(const [p,i] of plan.visible()){
    visiblePlanting.push(p);trees.tree(p,i);if(i%16===0)yield;
  }
  const treeRoot=trees.finish();yield;surfaces.finish();yield;batch.finish();yield;
  if(!config.preloadedWindows)createSurveyWindowBatch().add(root,windows,config.packWindows);
  const lamps=installSurveyLights(root,lampHeads);
  root.userData={...root.userData,heightRecords,approximate:true,survey:westLinkSurvey,roofCount:roofs.length,omitted,treeCount:visiblePlanting.length,drawnAlleys,curbSamples:curbs,forecourtSamples,planting:visiblePlanting,courtyardRecords,lampCount:lampHeads.length};
  return {root,treeRoot,streetLights:lamps.streetLights,setNight(value){setWindowNight(root,value);lamps.setNight(value);}};
}
