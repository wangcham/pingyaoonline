import {xiguanRoofCandidates,xiguanRouteRoads,xiguanSchoolGround,xiguanBusinessReferences,xiguanImage,isXiguanCore} from './xiguan-corridor-data.js';
import {geographicToLocal,localToGeographic} from './landmarks/coordinates.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from './road-clearance.js';
import {segments,sample,projectOnSegment,pointInRing,makeGrid} from './geography.js';
import {citySurfaceRoads} from './city-extension.js';
import {createRegionalLayout,regionalOpenGround,regionalAlleys} from './regional-survey.js';
import {createWestLinkLayout,westLinkOpenGround,westLinkAlleys} from './west-link-survey.js';
import {westNeighbourBlocks} from './west-neighbourhood-data.js';
import {civicSiteSurveys,civicSiteIntersects} from './civic-sites-data.js';
import {schoolSites,schoolSiteIntersects} from './school-sites-data.js';
import {westSiteIntersectsRing} from './west-sites-data.js';
import {mapData} from './map-data.js';
import {campusCommerceShops,campusCommerceInfill} from './campus-commerce-data.js';
import {westGroundHeight} from './west-terrain.js';
import {xingpingCourtIntersects,splitXingpingRow} from './xingping-entrance.js';
import {yonganConflictingRow} from './yongan-crossing.js';

export const xiguanRoadClearance=createRoadClearance([...citySurfaceRoads,...regionalAlleys.filter(p=>!p.points.some(q=>isXiguanCore(...q,6))).map(p=>['service',p.width,'巷道',p.points]),...westLinkAlleys.map(p=>['service',p.width,'巷道',p.points]),['service',5,'学校入口通道',xiguanSchoolGround.approach]]);
const xiguanNearby=p=>p.x> -3300&&p.x< -1300&&p.z>150&&p.z<2350;
const xiguanExisting=[...createWestLinkLayout().roofs,...createRegionalLayout().roofs,...westNeighbourBlocks.flatMap(s=>s.buildings),...civicSiteSurveys.flatMap(s=>s.buildings),...schoolSites.flatMap(s=>s.buildings)].filter(xiguanNearby).map(p=>({...p,ring:p.ring??clearanceRect(p.x,p.z,p.w,p.d,p.angle??0)}));
const xiguanOpen=[...mapData.areas.map(([,ring])=>ring),...westLinkOpenGround.map(p=>p.ring),...regionalOpenGround.map(p=>p.ring)];
export const xiguanBuildings=[],xiguanOmitted=[];
function xiguanAccept(p,core=false){
 const envelope=clearanceRect(p.x,p.z,p.w,p.d,p.angle,1.1);
 let reason=!xiguanRoadClearance.clear(envelope)?'road-or-lane':schoolSiteIntersects(envelope)||westSiteIntersectsRing(envelope)||civicSiteIntersects(envelope)?'existing-site':!core&&xiguanOpen.some(r=>clearancePolygonsOverlap(envelope,r))?'open-ground':[...xiguanExisting,...xiguanBuildings].some(q=>clearancePolygonsOverlap(envelope,q.ring))?'existing-building':null;
 if(reason){xiguanOmitted.push({id:p.id,reason,zone:p.zone});return false;}
 const base=Math.max(...p.ring.map(([x,z])=>westGroundHeight(x,z)))+.18;
 xiguanBuildings.push({...p,base,height:p.levels*3.1,u:p.x,v:p.z,rotation:p.angle,estimated:true});return true;
}
// The western ends of three centre rows overlap the adjacent traced roofs.
// Reserve their eastern ends and fit them after the street runs so existing
// generated shop identifiers stay stable.
const greenGables=new Map([['xiguan-roof-18','xiguan-roof-4'],['xiguan-roof-19','xiguan-roof-5'],['xiguan-roof-20','xiguan-roof-6']]);
// The three diagonal traces share a bearing but overlap by up to 35 m.
// Keep each new envelope inside its own source rectangle and leave two
// passages. Measurements use the centre of the middle trace as the origin.
const greenDiagonalBounds=new Map([
 ['xiguan-roof-25',[-64.4,-28.4,3.06,17.15]],
 ['xiguan-roof-26',[-23.65,27.13,-9.05,9.05]],
 ['xiguan-roof-27',[32.03,78.67,-16.57,-3.27]]
]);
function greenDiagonalRoof(p){
 const [l,r,n,s]=greenDiagonalBounds.get(p.id),ref=xiguanRoofCandidates.find(b=>b.id==='xiguan-roof-26');
 const u=(l+r)/2,v=(n+s)/2,c=Math.cos(p.angle),sn=Math.sin(p.angle),w=r-l,d=s-n;
 const x=ref.x+u*c+v*sn,z=ref.z-u*sn+v*c;
 return {...p,x,z,w,d,coordinate:localToGeographic([x,z]),ring:clearanceRect(x,z,w,d,p.angle),
  footprintMethod:'fit-staggered-diagonal-rows',diagonal:{l,r,n,s}};
}
// The east neighbourhood also appears in the west-link frame. Only
// keep the ends west of its long roofs and the north-south lane.
const greenLaneEnds=new Map(Array.from({length:7},(_,i)=>['xiguan-roof-'+(48+i),i]));
for(const p of xiguanRoofCandidates){
 if(greenLaneEnds.has(p.id))continue;
 if(p.id==='xiguan-roof-26')xiguanAccept(greenDiagonalRoof(p),true);
 else if(!greenGables.has(p.id)&&!greenDiagonalBounds.has(p.id))xiguanAccept(p,p.zone==='绿色都城'||p.zone==='西关小学');
}
// Fill only observed developed street edges, between existing traced roofs.
// The low shop shells are pattern estimates, never claimed as measured parcels.
const xiguanObserved=[...xiguanExisting,...xiguanBuildings];
for(const [,width,road,path] of xiguanRouteRoads)for(const line of segments(path)){
 const dx=(line.end[0]-line.start[0])/line.length,dz=(line.end[1]-line.start[1])/line.length;
 for(let t=18;t<line.length-13;t+=24)for(const side of [-1,1]){
  const [cx,cz]=sample(line,t/line.length),nx=-dz*side,nz=dx*side,w=18,d=9,off=width/2+5.2+d/2;
  const x=cx+nx*off,z=cz+nz*off,angle=Math.atan2(-nx,-nz);
  if(x< -2820||x> -1470||z<200||z>2290||isXiguanCore(x,z,10))continue;
  if(!xiguanObserved.some(p=>Math.hypot(x-p.x,z-p.z)<65+Math.max(p.w,p.d)/2))continue;
  const ring=clearanceRect(x,z,w,d,angle);
  // Do not cover existing named storefronts or their circulation aprons.
  if([...campusCommerceShops,...campusCommerceInfill].some(p=>Math.hypot(x-p.x,z-p.z)<15))continue;
  xiguanAccept({id:`xiguan-edge-${xiguanBuildings.length}`,zone:road,x,z,w,d,angle,ring,type:'commercial',levels:2,footprintMethod:'observed-street-row-infill-estimate',footprintSource:'既有卫星判读楼排与2026-12-03沿线地图复核',confidence:.2});
 }
}
// The photographed compound entrance interrupts the inferred two-storey street row.
const yonganReplacedRows=xiguanBuildings.filter(yonganConflictingRow);
const xinhuaOldRows=[];
for(let i=xiguanBuildings.length-1;i>=0;i--){
 const p=xiguanBuildings[i];
 // The mapped entrance to 上西关街西5号 interrupts a generic shop bay.
 if(p.footprintMethod==='observed-street-row-infill-estimate'&&Math.hypot(p.x+2081.394,p.z-936.36)<.1){
  xinhuaOldRows.push(p);
  const cut=6.574,w=p.w-cut,x=p.x-cut/2*Math.cos(p.angle),z=p.z+cut/2*Math.sin(p.angle);
  xiguanBuildings[i]={...p,x,z,u:x,v:z,w,ring:clearanceRect(x,z,w,p.d,p.angle),entranceTrim:'B0L2B5JWV7'};
 }else if(yonganReplacedRows.includes(p))xiguanBuildings.splice(i,1);
 else if(p.footprintMethod==='observed-street-row-infill-estimate'&&xingpingCourtIntersects(p.ring))
  xiguanBuildings.splice(i,1,...splitXingpingRow(p,-11.6,13));
}
for(const [id,neighbour] of greenGables){
 const p=xiguanRoofCandidates.find(b=>b.id===id),west=xiguanBuildings.find(b=>b.id===neighbour);
 if(!west){xiguanAccept(p,true);continue;}
 const c=Math.cos(p.angle),s=Math.sin(p.angle);
 const cut=Math.max(0,(west.x-p.x)*c-(west.z-p.z)*s+(west.w+p.w)/2+4.65);
 const x=p.x+c*cut/2,z=p.z-s*cut/2,w=p.w-cut;
 xiguanAccept({...p,x,z,w,coordinate:localToGeographic([x,z]),ring:clearanceRect(x,z,w,p.d,p.angle),
  footprintMethod:'trim-overlap-at-west-gable',trimmedWest:cut},true);
}
for(const p of xiguanRoofCandidates)if(greenDiagonalBounds.has(p.id)&&p.id!=='xiguan-roof-26')xiguanAccept(greenDiagonalRoof(p),true);
for(const p of xiguanRoofCandidates){
 if(!greenLaneEnds.has(p.id))continue;
 const index=greenLaneEnds.get(p.id),[ox,oz]=xiguanImage('green',402,516);
 const c=Math.cos(p.angle),s=Math.sin(p.angle),u=(p.x-ox)*c-(p.z-oz)*s,v=(p.x-ox)*s+(p.z-oz)*c;
 const l=Math.max(136.65,u-p.w/2+.04),r=index===6?197.56:157.12;
 const mid=(l+r)/2,w=r-l,x=ox+mid*c+v*s,z=oz-mid*s+v*c;
 xiguanAccept({...p,x,z,w,coordinate:localToGeographic([x,z]),ring:clearanceRect(x,z,w,p.d,p.angle),
  footprintMethod:'western-end-before-link-roofs',laneEnd:{id:p.id,l,r,index,n:v-p.d/2,s:v+p.d/2}});
}
export const xiguanHostBuildings=[...xiguanExisting,...xiguanBuildings];
const xiguanRoadEdges=xiguanRouteRoads.flatMap(([,width,name,path])=>segments(path).map(line=>({line,width,name})));
export const xiguanFrontages=[];
for(const b of xiguanHostBuildings){
 if(b.type==='public'||b.kind==='public'||b.type==='shed'||b.kind==='shed')continue;
 for(const edge of segments([...b.ring,b.ring[0]])){
  if(edge.length<4)continue;const [x,z]=sample(edge,.5),dx=(edge.end[0]-edge.start[0])/edge.length,dz=(edge.end[1]-edge.start[1])/edge.length;
  let nx=-dz,nz=dx;if(pointInRing(x+nx*.2,z+nz*.2,b.ring)){nx=-nx;nz=-nz;}
  const road=xiguanRoadEdges.map(r=>({...r,p:projectOnSegment([x,z],r.line)})).filter(r=>{const q=sample(r.line,r.p.t);return r.p.distance>r.width/2+1&&r.p.distance<r.width/2+35&&((q[0]-x)*nx+(q[1]-z)*nz)/r.p.distance>.85;}).sort((a,b)=>a.p.distance-b.p.distance)[0];
  if(!road)continue;const count=Math.max(1,Math.floor(edge.length/5.4)),bay=edge.length/count,angle=Math.atan2(nx,nz);
  for(let i=0;i<count;i++){
   const along=(i+.5)*bay-edge.length/2,px=x+Math.cos(angle)*along,pz=z-Math.sin(angle)*along,w=bay-.25;
   const apron=clearanceRect(px+nx*.5,pz+nz*.5,w,1,angle),q=sample(road.line,projectOnSegment([px,pz],road.line).t);
   if(!xiguanRoadClearance.clear(apron))continue;
   let blocked=false;for(let t=.1;t<.98;t+=.1)if(xiguanHostBuildings.some(o=>o!==b&&pointInRing(px+(q[0]-px)*t,pz+(q[1]-pz)*t,o.ring))){blocked=true;break;}
   if(blocked)continue;
   xiguanFrontages.push({x:px,z:pz,w,angle,base:b.base??westGroundHeight(px,pz)+.18,buildingId:b.id,road:road.name,variant:(i+xiguanFrontages.length)%12,estimated:true});
  }
 }
}
export const xiguanNamedShops=[];
for(const ref of xiguanBusinessReferences){
 const anchor=ref.coordinate?geographicToLocal(ref.coordinate,'GCJ-02'):xiguanImage(ref.frame,...ref.pixels);
 let candidates=xiguanFrontages;
 if(ref.core){candidates=xiguanBuildings.filter(p=>p.zone==='绿色都城').flatMap(b=>{const a=b.angle,c=Math.cos(a),s=Math.sin(a);const off=Math.max(-b.w/2+3,Math.min(b.w/2-3,(anchor[0]-b.x)*c-(anchor[1]-b.z)*s));return [-1,1].map(k=>({x:b.x+off*c+s*k*(b.d/2+.03),z:b.z-off*s+c*k*(b.d/2+.03),w:5.2,angle:a+(k<0?Math.PI:0),base:b.base,buildingId:b.id,road:'绿色都城院内'}));});}
 const p=candidates.filter(p=>!xiguanNamedShops.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<6)).map(p=>({...p,distance:Math.hypot(p.x-anchor[0],p.z-anchor[1])})).sort((a,b)=>a.distance-b.distance)[0];
 if(p&&p.distance<55)xiguanNamedShops.push({...p,...ref,anchor,estimated:true});
}
export function xiguanNamedFaceReserved(p){return xiguanNamedShops.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<(p.w+q.w)/2+.6);}
// The original commerce planner owns x >= -2200. Supply only its western gap.
export const xiguanWestFrontages=xiguanFrontages.filter(p=>p.x< -2200&&!xiguanNamedFaceReserved(p));
export function xiguanBuildingIntersects(ring){return xiguanBuildings.some(p=>clearancePolygonsOverlap(ring,p.ring));}
// Query the final adjusted rows, including the split entrance row. At any
// rotation the sum of the padded half-extents bounds both world axes.
const xiguanBuildingGrid=makeGrid(80);
for(const p of xiguanBuildings){
 const r=(p.w+p.d)/2+32;
 xiguanBuildingGrid.add(p,p.x-r,p.z-r,p.x+r,p.z+r);
}
export function isXiguanBuilding(x,z,pad=0,preserveInfillSeed=false){
 const inside=p=>{const c=Math.cos(p.angle),s=Math.sin(p.angle),dx=x-p.x,dz=z-p.z;return Math.abs(dx*c-dz*s)<p.w/2+pad&&Math.abs(dx*s+dz*c)<p.d/2+pad;};
 const candidates=pad<=16?xiguanBuildingGrid.at(x,z):xiguanBuildings;
 return candidates.some(inside)||(preserveInfillSeed&&(yonganReplacedRows.some(inside)||xinhuaOldRows.some(inside)));
}

export const xiguanShopStops=xiguanNamedShops.map(p=>({name:p.name,keywords:'西城 绿色都城 上西关街 店面',address:p.address+' · 门面近似',eye:[p.x+Math.sin(p.angle)*8,3,p.z+Math.cos(p.angle)*8],target:[p.x,2.5,p.z]}));
