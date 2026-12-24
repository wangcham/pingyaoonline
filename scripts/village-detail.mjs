import {buildLandTile,landPatch} from '../dist/open-land.js';
import {createFringeBoundary} from '../dist/fringe-detail.js';
import {regionalAlleys,regionalClearanceRoads,regionalDetailClear,regionalFrameContains,regionalFrames,regionalImagePoint,regionalOpenGround,regionalParcelClear,regionalReserved,regionalRoadClear,regionalSurfaceOwner} from '../dist/regional-survey.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from '../dist/road-clearance.js';
import {schoolSiteIntersects} from '../dist/school-sites-data.js';
import {civicSiteIntersects} from '../dist/civic-sites-data.js';
import {isMoatCorridor} from '../dist/moat-data.js';
import {schoolBoundary} from '../dist/pingyao-school-data.js';
import {createRingQuery,makeGrid,projectOnSegment,segments} from '../dist/geography.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {neighbourhoodCorners} from '../dist/neighbourhood-corners.js';
import {mapData} from '../dist/map-data.js';
import {drawSurveyFacade,drawSurveyedAlleys,resolveSurveyBuildingRecord,surveyAprons,surveyTrackLayers,surveySidewalkPlan,surveyTreePlan} from '../dist/west-link-district.js';
import {createTreeBatch} from '../dist/vegetation.js';
import {cityExtensionData} from '../dist/city-extension-data.js';
import {roadEvidenceFor} from '../dist/road-evidence.js';
import {huijiBedOffset} from '../dist/huiji-bridge.js';
import {createUrbanBatch} from '../dist/urban-batch.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {windowLightLevel} from '../dist/building-lighting.js';

export const villageFrames=new Set(['north-villages','north-gate','northeast','east-gate','southeast','northwest-edge']);

// Only the surveyed field and its immediate surroundings are in scope on
// the west-rail photo. Keep the station, other parcels and lanes separate.
const withinHighways=createFringeBoundary();
const westFields=regionalOpenGround.filter(g=>g.frame==='west-rail'&&g.kind==='field'&&
  g.ring.every(([x,z])=>withinHighways(x,z))).map(g=>createRingQuery(g.ring));
const margin=100;
export function villageDetailAt(frame,x,z){
  return villageFrames.has(frame)||frame==='west-rail'&&westFields.some(q=>q.contains(x,z,margin));
}
export const villageBounds=regionalFrames.filter(f=>villageFrames.has(f.id)).map(({id,zoom})=>{
  const [x,z]=regionalImagePoint(id,640,360),s=zoom===17?1:2;
  return [x-610*s,z-340*s,x+610*s,z+340*s];
});
for(const {bounds:[l,t,r,b]} of westFields)villageBounds.push([l-margin,t-margin,r+margin,b+margin]);

// A track is an indivisible source model. Skip the entire parcel if the
// ground, running surface or infield meets a protected site or route.
export function exportVillageTracks(groups,walls,inside,surfaces){
  const roads=createRoadClearance(regionalClearanceRoads.map(([,w,n,path])=>['service',w,n,path]));
  const excluded=[schoolBoundary,...mapData.areas.map(([,ring])=>ring),...walls.map(([ring])=>ring)];
  const ids=[];
  for(const {config,proxy} of groups){
    if(!proxy)continue;
    for(const area of config.openGround){
      if(area.kind!=='sports'||!villageFrames.has(area.frame))continue;
      const layers=surveyTrackLayers(area);
      if(layers.some(([ring])=>!ring.every(([x,z])=>inside(x,z)&&!regionalReserved(x,z,35))||
        schoolSiteIntersects(ring)||!roads.clear(ring)||excluded.some(q=>clearancePolygonsOverlap(q,ring))))continue;
      for(const layer of layers)surfaces.polygon(...layer);
      ids.push(area.id);
    }
  }
  return ids;
}

// Decorate only the surveyed shells already present in the exported scene.
// Keep their height records, roof geometry and collision outlines untouched.
// Some east-gate and southeast homes belong to the adjoining render tile.
// Only their residential facades and the original paving at their doors
// are included. This does not extend the village tree or road bounds.
function southSeamHome(p,ring){
  return p.renderFrame==='south-seam'&&(p.kind==='residential'||p.kind==='lowrise')&&
    !schoolSiteIntersects(ring)&&!civicSiteIntersects(ring)&&
    !mapData.areas.some(([,q])=>clearancePolygonsOverlap(ring,q))&&
    ring.every(([x,z])=>!isMoatCorridor(x,z,40));
}
export function exportVillageFacades(scene,groups,inside){
  const batch=createUrbanBatch(scene),windows=[],roofs=[];
  for(const {config,proxy} of groups){
    if(!proxy)continue;
    for(const p of config.layout().roofs){
      const envelope=clearanceRect(p.x,p.z,p.w,p.d,p.angle,1.5);
      const village=villageDetailAt(p.renderFrame,p.x,p.z)&&envelope.every(([x,z])=>villageDetailAt(p.renderFrame,x,z));
      if(!village&&!southSeamHome(p,envelope))continue;
      if(!envelope.every(([x,z])=>inside(x,z)&&!regionalReserved(x,z,35)))continue;
      const r=resolveSurveyBuildingRecord(p,config.useRaster);
      const base=Math.max(...p.ring.map(([x,z])=>westGroundHeight(x,z)))+.08;
      drawSurveyFacade(p,r,base,batch.box,windows);
      roofs.push(p);
    }
  }
  batch.finish();
  return {roofs,windows};
}

export function packVillageWindows(windows,at){
  for(const {x,y,z,w,h,angle} of windows){
    // Calculate occupancy before rounding so both renderers light the same rooms.
    const block=at(x,z);
    (block.panes??=[]).push(Math.round(x*1000),Math.round(y*1000),Math.round(z*1000),
      Math.round(w*1000),Math.round(h*1000),Math.round(angle*1e6),Math.round(windowLightLevel(x,y,z)*100));
  }
}

// The occupancy raster predates some detailed building models. Query the
// same collision footprints that will be saved in this build, including
// rotated buildings and sites split across tile boundaries.
export function mobileWalls(scene){
  const walls=[];
  for(const r of collectBuildingRecords(scene)){
    const {x,z,w,d,angle=0,height}=r;
    const ring=r.ring??r.footprint??([x,z,w,d].every(Number.isFinite)?clearanceRect(x,z,w,d,angle):null);
    if(ring?.length&&height>.4)walls.push([ring,height,r.holes??[],r.holeHeights??[]]);
  }
  return walls;
}

function wallIndex(walls){
  const occupied=makeGrid(64);
  for(const [ring] of walls){
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    occupied.add(ring,Math.min(...xs)-12,Math.min(...zs)-12,Math.max(...xs)+12,Math.max(...zs)+12);
  }
  return occupied;
}

// Recover the original south-seam lanes independently of the village
// boundary. Never extend a strip through a later building or a crossing.
export function exportSouthAlleys(groups,walls,inside,surfaces){
  const occupied=wallIndex(walls),frame='south-seam';
  const lanes=regionalAlleys.filter(a=>a.frame===frame);
  const paths=new Set(lanes.map(a=>a.points));
  const routes=createRoadClearance(regionalClearanceRoads.filter(r=>!paths.has(r[3]))
    .map(([,w,n,path])=>['service',w,n,path]));
  let metres=0;
  function strip(a,b,width,...style){
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
    const ring=clearanceRect(x,z,length,width,-Math.atan2(dz,dx));
    if(!ring.every(([u,v])=>inside(u,v)&&!regionalReserved(u,v,35)&&!isMoatCorridor(u,v,40)))return;
    if(!routes.clear(ring)||schoolSiteIntersects(ring)||civicSiteIntersects(ring)||
      overlapsArea(ring,false)||occupied.at(x,z).some(q=>clearancePolygonsOverlap(ring,q)))return;
    surfaces.strip(a,b,width,...style);
    metres+=length;
  }
  for(const {config,proxy} of groups){
    if(!proxy)continue;
    const alleys=config.alleys.filter(a=>paths.has(a.points));
    const contains=(x,z)=>regionalSurfaceOwner(x,z)===frame&&config.contains(x,z);
    for(const _ of drawSurveyedAlleys({...config,alleys,contains},{strip})){}
  }
  return metres;
}

// A long diagonal rail can have a bounding box more than a kilometre wide.
// For upright parts use the four transformed corners of the actual box.
// Keep a conservative envelope for tilted parts.
export function villagePartFootprint(p,i,ceiling=400){
  if(p[i]>=4)return null;
  const span=k=>Math.abs(p[i+k])+Math.abs(p[i+k+3])+Math.abs(p[i+k+6]);
  if(p[i+12]-span(3)/2>ceiling||p[i+12]+span(3)/2<=0)return null;
  const x=p[i+11]/1000,z=p[i+13]/1000;
  if(p[i+5]||p[i+7])return clearanceRect(x,z,span(2)/1000,span(4)/1000);
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[
    x+(a*p[i+2]+b*p[i+8])/2000,z+(a*p[i+4]+b*p[i+10])/2000
  ]);
}

// Where a long village road spans detail levels its triangles must agree
// on the finish. Restrict this to surveyed areas within the road boundary.
export function villageRoadFace(ground,i,inside){
  return [1,4,7].every(k=>{
    const x=ground[i+k]/1000,z=ground[i+k+2]/1000;
    const frame=regionalSurfaceOwner(x,z);
    return villageDetailAt(frame,x,z)&&regionalFrameContains(frame,x,z)&&inside(x,z)&&!regionalReserved(x,z,35);
  });
}

// The original north park walk and planting sit above two turf layers.
// Require the complete footprint to be inside both mapped outlines. All
// other polygons, including the four ponds, remain obstacles.
const park=mapData.areas.find(([kind,r])=>kind==='park'&&r[0][0]===223.9&&r[0][1]===-1360.1)?.[1];
const lawn=regionalOpenGround.find(g=>g.frame==='north-gate'&&g.kind==='green'&&g.id==='regional-open-8');
const parkArea=park&&createRingQuery(park),greenArea=lawn&&createRingQuery(lawn.ring);
function inParkLawn(frame,ring){
  return frame==='north-gate'&&ring.every(([u,v])=>parkArea?.contains(u,v)&&greenArea?.contains(u,v));
}
function overlapsArea(ring,inPark){
  return mapData.areas.some(([,q])=>!(inPark&&q===park)&&clearancePolygonsOverlap(q,ring));
}
function parkTurfFaces(g,finishes){
  const indices=new Set();
  for(const [key,y,color] of [['park-turf',25,0x829468],['regional-green',45,0x788768]]){
    for(const index of finishes?.[key]??[]){
      const i=index*10;
      if(g[i]===color&&g[i+2]===y&&g[i+5]===y&&g[i+8]===y)indices.add(i);
    }
  }
  return indices;
}

// Extend only the surveyed footways and their original rows of trees
// into the south seam. Keep the open-land generator's boundary separate.
function streetDetailAt(frame,x,z){
  return frame==='south-seam'?!isMoatCorridor(x,z,40):villageDetailAt(frame,x,z);
}
function streetEnvelopeClear(frame,ring,config,inside){
  if(frame==='south-seam'&&(schoolSiteIntersects(ring)||civicSiteIntersects(ring)))return false;
  return ring.every(([u,v])=>streetDetailAt(frame,u,v)&&inside(u,v)&&config.contains(u,v)&&!regionalReserved(u,v,35));
}

// Retain only the original strips along unnamed residential roads. The named
// avenues, custom bridges, footways and tagged cycle routes own their edges.
export function exportVillageSidewalks(groups,walls,inside,surfaces,tiles){
  const occupied=wallIndex(walls);
  // The 610 m regional-lane-8 trace follows a road for part of its length.
  // drawSurveyedAlleys has already removed that overlap. The 170 mm alley
  // faces are in the tile grid below. Continue reserving all other routes,
  // railways and waterways, even where the renderer doesn't draw a surface.
  const traces=new Set(regionalAlleys.filter(a=>villageFrames.has(a.frame)).map(a=>a.points));
  const routes=createRoadClearance([
    ...regionalClearanceRoads.filter(r=>!traces.has(r[3])).map(([,w,n,p])=>['service',w,n,p]),
    ...cityExtensionData.water.map(([w,p])=>['service',w+4,'',p])
  ]);
  // Inspect the final road meshes, front paving and other low parts too.
  // Their rendered width can differ from the survey centreline record.
  const blocked=makeGrid(16),turf=new WeakSet();
  function reserve(ring){
    const x=ring.map(p=>p[0]),z=ring.map(p=>p[1]);
    blocked.add(ring,Math.min(...x)-2,Math.min(...z)-2,Math.max(...x)+2,Math.max(...z)+2);
  }
  for(const {ground:g,parts:p,finishes} of tiles){
    const grass=parkTurfFaces(g,finishes);
    for(let i=0;i<g.length;i+=10){
      if(Math.max(g[i+2],g[i+5],g[i+8])<=0||Math.min(g[i+2],g[i+5],g[i+8])>400)continue;
      const face=[1,4,7].map(k=>[g[i+k]/1000,g[i+k+2]/1000]);
      if(grass.has(i))turf.add(face);
      reserve(face);
    }
    for(let i=0;i<p.length;i+=14){
      const ring=villagePartFootprint(p,i);
      if(ring)reserve(ring);
    }
  }
  const stats={};
  for(const {config,proxy} of groups){
    if(!proxy)continue;
    const {roads,draw}=surveySidewalkPlan(config);
    for(const item of roads){
      const {road,line,name}=item;
      if(name||!['residential','living_street','service','unclassified','tertiary'].includes(road[0]))continue;
      const tags=roadEvidenceFor(road);
      if(tags.bridge||tags.tunnel||Number(tags.layer)||Object.keys(tags).some(k=>/^(sidewalk|cycleway)/.test(k)))continue;
      const dx=(line.end[0]-line.start[0])/line.length,dz=(line.end[1]-line.start[1])/line.length;
      const angle=-Math.atan2(dz,dx);
      function clear(x,z){
        const frame=regionalSurfaceOwner(x,z);
        if(!streetDetailAt(frame,x,z)||!inside(x,z)||regionalReserved(x,z,35))return false;
        const ring=clearanceRect(x,z,3,1.8,angle);
        if(!streetEnvelopeClear(frame,ring,config,inside)||ring.some(([u,v])=>huijiBedOffset(u,v)!==0))return false;
        const inPark=inParkLawn(frame,ring);
        if(occupied.at(x,z).some(q=>clearancePolygonsOverlap(q,ring))||blocked.at(x,z).some(q=>!(inPark&&turf.has(q))&&clearancePolygonsOverlap(q,ring)))return false;
        if(!routes.clear(ring)||!regionalParcelClear(ring,inPark?lawn:null)||overlapsArea(ring,inPark))return false;
        stats[frame]=(stats[frame]??0)+1;
        return true;
      }
      for(const _ of draw(item,dx,dz,surfaces,clear)){}
    }
  }
  return stats;
}

// Replay all source samples before applying the mobile boundary. Omitting
// an earlier alley or tree would change the later tree shapes and spacing.
export function exportVillageTrees(scene,groups,walls,inside,tiles){
  const occupied=wallIndex(walls),near=makeGrid(16),candidates=[];
  for(const {config,proxy} of groups){
    if(!proxy)continue;
    const steps=drawSurveyedAlleys(config,{strip(){}});
    let result;
    do{result=steps.next();}while(!result.done);
    const plan=surveyTreePlan(config,result.value);
    for(const item of surveySidewalkPlan(config).roads){
      const {start:a,end:b,length}=item.line;
      plan.row(item,(b[0]-a[0])/length,(b[1]-a[1])/length);
    }
    for(const [p,index] of plan.visible()){
      const {x,z}=p,frame=regionalSurfaceOwner(x,z);
      if(!streetDetailAt(frame,x,z)||!inside(x,z)||regionalReserved(x,z,40))continue;
      const ring=clearanceRect(x,z,p.crown+1,p.crown+1);
      if(!streetEnvelopeClear(frame,ring,config,inside))continue;
      const inPark=inParkLawn(frame,ring);
      if(!regionalDetailClear(ring,inPark?lawn:null)||occupied.at(x,z).some(q=>clearancePolygonsOverlap(q,ring)))continue;
      if(overlapsArea(ring,inPark))continue;
      const item={p,index,ring,inPark,foot:clearanceRect(x,z,1.4,1.4),blocked:false};
      candidates.push(item);
      near.add(item,x-8,z-8,x+8,z+8);
    }
  }
  excludeTileObstacles(candidates,near,tiles);
  const trees=createTreeBatch(scene,{ground:westGroundHeight,leafDensity:12,park:true,chunkSize:500});
  for(const {p,index,blocked} of candidates)if(!blocked)trees.tree(p,index);
  return trees.finish();
}

function excludeTileObstacles(candidates,near,tiles){
  // Test the whole projected face, not just its first vertex or centre.
  // Some long faces and signs reach into a different streaming tile.
  function exclude(ring,low,turf=false){
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for(const [x,z] of ring){
      left=Math.min(left,x);top=Math.min(top,z);
      right=Math.max(right,x);bottom=Math.max(bottom,z);
    }
    function check(items){
      for(const item of items){
        if(item.blocked||item.last===ring||turf&&item.inPark)continue;
        item.last=ring;
        if(clearancePolygonsOverlap(low?item.foot:item.ring,ring))item.blocked=true;
      }
    }
    // Huge faces are cheaper to check against the short list of sites.
    if((right-left+16)*(bottom-top+16)>16*16*candidates.length)return check(candidates);
    for(let x=Math.floor(left/16)*16;x<=right;x+=16){
      for(let z=Math.floor(top/16)*16;z<=bottom;z+=16)check(near.at(x,z));
    }
  }
  for(const {parts,trees=[],ground,signs=[],finishes} of tiles){
    for(let i=0;i<trees.length;i+=5){
      const x=trees[i]/1000,z=trees[i+2]/1000;
      for(const item of near.at(x,z)){
        if(Math.hypot(item.p.x-x,item.p.z-z)<(item.p.crown+trees[i+4]/1000)/2+1)item.blocked=true;
      }
    }
    for(let i=0;i<parts.length;i+=14){
      if(parts[i]>=4)continue;
      const ring=villagePartFootprint(parts,i,8500);
      if(!ring)continue;
      const x=parts[i+11]/1000,z=parts[i+13]/1000;
      for(const item of near.at(x,z)){
        if(!item.blocked&&Math.hypot(item.p.x-x,item.p.z-z)<3.2&&parts[i+12]<8500)item.blocked=true;
      }
      exclude(ring,false);
    }
    const grass=parkTurfFaces(ground,finishes);
    for(let i=0;i<ground.length;i+=10){
      const high=Math.max(ground[i+2],ground[i+5],ground[i+8]);
      if(high<=0||Math.min(ground[i+2],ground[i+5],ground[i+8])>8500)continue;
      exclude([1,4,7].map(k=>[ground[i+k]/1000,ground[i+k+2]/1000]),high<=400,grass.has(i));
    }
    for(const sign of signs){
      if(Math.min(sign[4],sign[7],sign[10],sign[13])>8500)continue;
      exclude([3,6,12,9].map(k=>[sign[k]/1000,sign[k+2]/1000]),false);
    }
  }
}

// These are existing open-land cells, including the original benches and
// planting. A conflict anywhere in the parcel excludes the whole model.
export function exportSouthPlots(scene,walls,inside,tiles){
  const frame='south-seam',[cx,cz]=regionalImagePoint(frame,640,360);
  const scale=regionalFrames.find(f=>f.id===frame).zoom===17?1:2;
  const occupied=wallIndex(walls),near=makeGrid(16),candidates=[];
  const corners=new Set(neighbourhoodCorners.map(p=>p.x+','+p.z));
  for(let i=Math.floor((cx-610*scale)/24);i<=(cx+610*scale)/24;i++){
    for(let j=Math.floor((cz-340*scale)/24);j<=(cz+340*scale)/24;j++){
      const cell=landPatch(i,j);
      if(!cell?.clear||!['court','grove'].includes(cell.kind))continue;
      const {x,z}=cell,ring=clearanceRect(x,z,23,23);
      if(corners.has(x+','+z)||!regionalRoadClear(x,z,21)||!regionalDetailClear(ring))continue;
      if(!ring.every(([u,v])=>inside(u,v)&&regionalSurfaceOwner(u,v)===frame&&regionalFrameContains(frame,u,v)&&
        !regionalReserved(u,v,40)&&!isMoatCorridor(u,v,40)))continue;
      if(schoolSiteIntersects(ring)||civicSiteIntersects(ring)||overlapsArea(ring,false)||
        occupied.at(x,z).some(q=>clearancePolygonsOverlap(ring,q)))continue;
      const item={p:{x,z,crown:24},kind:cell.kind,ring,foot:ring,blocked:false};
      candidates.push(item);
      near.add(item,x-20,z-20,x+20,z+20);
    }
  }
  excludeTileObstacles(candidates,near,tiles);
  const selected=new Set(),chunks=new Map(),result={court:[],grove:[]};
  for(const {p:{x,z},kind,blocked} of candidates){
    if(blocked)continue;
    selected.add(x+','+z);
    result[kind].push([x,z]);
    const i=Math.floor(x/192),j=Math.floor(z/192);
    chunks.set(i+','+j,[i,j]);
  }
  for(const [i,j] of chunks.values()){
    const tile=buildLandTile(i,j,p=>selected.has(p.x+','+p.z));
    scene.add(tile.children[0]);
  }
  // Each accepted grove has a clear 23 m square. Its original clumps
  // are centred within 11 m and their blades extend less than 0.5 m.
  exportMeadowClumps(scene,result.grove);
  return result;
}

export function exportVillagePaving(groups,roofs,walls,inside,surfaces){
  const selected=new Set(roofs),occupied=wallIndex(walls);
  let yards=0,aprons=0;
  for(const {config,proxy} of groups){
    if(!proxy)continue;
    for(const p of config.layout().roofs){
      if(!selected.has(p))continue;
      const r=resolveSurveyBuildingRecord(p,config.useRaster);
      for(const {corners,wx,wz,tint,height,yard} of surveyAprons(p,r,config)){
        const south=p.renderFrame==='south-seam';
        if(south&&!southSeamHome(p,corners))continue;
        if(!corners.every(([x,z])=>(south||villageDetailAt(p.renderFrame,x,z))&&inside(x,z)&&!regionalReserved(x,z,south?35:30)))continue;
        if(occupied.at(wx,wz).some(ring=>clearancePolygonsOverlap(ring,corners)))continue;
        if(!regionalDetailClear(corners)||mapData.areas.some(([,ring])=>clearancePolygonsOverlap(ring,corners)))continue;
        surfaces.polygon(corners,tint,height,'paving');
        if(yard)yards++;else aprons++;
      }
    }
  }
  return {yards,aprons};
}

// Recover the original courts, trees and shrubs, outside individually
// modelled sites. The mobile exporter never creates buildings or walls.
export function exportVillageDetail(scene,walls=mobileWalls(scene)){
  const inside=createFringeBoundary(),courts=[],groves=[],fieldTrees=[],bankTrees=[];
  const fields=regionalOpenGround.filter(g=>g.kind==='field').map(g=>createRingQuery(g.ring));
  const river=segments(mapData.water.find(([width,path])=>width===7&&path.length>100)[1]);
  const besideRiver=(x,z)=>x>=780&&x<=2600&&z>=-610&&z<=1800&&
    river.some(line=>projectOnSegment([x,z],line).distance<=32);
  const corners=new Set(neighbourhoodCorners.map(({x,z})=>x+','+z));
  const occupied=wallIndex(walls);
  function unobstructed(x,z,size,bank=false){
    let frame=regionalSurfaceOwner(x,z);
    // The nearest image centre to the bridge lies on a different sheet
    // from the one actually covering its bank. Keep one complete frame.
    if(bank&&villageFrames.has(frame)&&!regionalFrameContains(frame,x,z)){
      frame=[...villageFrames].find(id=>regionalFrameContains(id,x,z));
    }
    if(!villageDetailAt(frame,x,z)||!regionalFrameContains(frame,x,z))return false;
    const ring=clearanceRect(x,z,size,size);
    if(occupied.at(x,z).some(wall=>clearancePolygonsOverlap(wall,ring)))return false;
    if(!ring.every(([u,v])=>villageDetailAt(frame,u,v)&&inside(u,v)&&regionalFrameContains(frame,u,v,4)))return false;
    if(!regionalRoadClear(x,z,16)||!regionalDetailClear(ring))return false;
    if(mapData.areas.some(([,area])=>clearancePolygonsOverlap(area,ring)))return false;
    return true;
  }
  function include(p){
    const {x,z,kind}=p;
    if(kind!=='court'&&kind!=='grove')return false;
    if(corners.has(x+','+z)||regionalReserved(x,z,40))return false;
    // A partly occupied cell has no outer four trees. The original urban
    // grove keeps one central tree, even where its cell straddles a field.
    // Check that crown and each scattered shrub separately, never the crop.
    if(!p.clear){
      if(kind!=='grove'||!p.urban)return false;
      const field=fields.some(q=>q.contains(x,z,14));
      if((!field&&!besideRiver(x,z))||!unobstructed(x,z,5,!field))return false;
      (field?fieldTrees:bankTrees).push([x,z]);
    }else{
      if(!unobstructed(x,z,23))return false;
      (kind==='court'?courts:groves).push([x,z]);
    }
    return true;
  }
  const includeShrub=(p,x,z)=>p.clear||(!regionalReserved(x,z,35)&&unobstructed(x,z,2,besideRiver(x,z)));
  // Adjacent aerial frames overlap. Build each original 192 m tile once.
  const tiles=new Map();
  for(const [l,t,r,b] of villageBounds){
    for(let i=Math.floor(l/192);i<=Math.floor(r/192);i++){
      for(let j=Math.floor(t/192);j<=Math.floor(b/192);j++){
        tiles.set(i+','+j,[i,j]);
      }
    }
  }
  for(const [i,j] of tiles.values()){
    const tile=buildLandTile(i,j,include,includeShrub);
    // The first group is the original urban batch. Grass has its own seed
    // and colour sequence, so extract it from the complete source below.
    const batch=tile.children[0];
    if(batch.children.length)scene.add(batch);
  }
  const bankGrass=exportMeadowClumps(scene,bankTrees,(x,z)=>
    besideRiver(x,z)&&!regionalReserved(x,z,35)&&unobstructed(x,z,1.5,true));
  return {courts,groves,fieldTrees,bankTrees,bankGrass};
}

// Colours cycle by instance number across the full 192 m tile. Selecting
// patches before generating the grass changes even the retained colours.
export function exportMeadowClumps(scene,centres,accept=()=>true){
  const cells=new Set(centres.map(([x,z])=>[Math.floor(x/24),Math.floor(z/24)].join(',')));
  const patches=new Set(centres.map(([x,z])=>[Math.floor(x/192),Math.floor(z/192)].join(',')));
  let count=0;
  for(const key of patches){
    const [i,j]=key.split(',').map(Number);
    const grass=buildLandTile(i,j).children.find(m=>m.userData.meadowClumps);
    if(!grass)continue;
    const matrices=grass.instanceMatrix.array,colours=grass.instanceColor.array;
    let kept=0;
    for(let n=0;n<grass.count;n++){
      const x=matrices[n*16+12],z=matrices[n*16+14];
      if(!cells.has([Math.floor(x/24),Math.floor(z/24)].join(',')))continue;
      if(!accept(x,z))continue;
      matrices.copyWithin(kept*16,n*16,n*16+16);
      colours.copyWithin(kept*3,n*3,n*3+3);
      kept++;
    }
    if(!kept)continue;
    grass.count=kept;
    grass.computeBoundingSphere();
    scene.add(grass);count+=kept;
  }
  return count;
}
