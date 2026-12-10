import fs from 'node:fs';
import {cityPlanScope,cityPlanRegions,cityRegionAt} from '../dist/city-plan-data.js';
import {mapData} from '../dist/map-data.js';
import {geographicToLocal} from '../dist/landmarks/coordinates.js';
import {isLandmarkParcel} from '../dist/landmarks/data.js';
import {pointInRing,makeGrid} from '../dist/geography.js';
import {clearancePolygonsOverlap,clearanceRect,createRoadClearance} from '../dist/road-clearance.js';
import {createRegionalLayout,regionalClearanceRoads,regionalImagePoint,regionalReserved,isRegionalSurveyArea} from '../dist/regional-survey.js';
import {regionalSurveyNotes} from '../dist/regional-survey-data.js';
import {isCivicSite} from '../dist/civic-sites-data.js';
import {isMoatCorridor} from '../dist/moat-data.js';
import {isSouthLandmark} from '../dist/south-landmark-data.js';
import {campusNeighbourhoodData} from '../dist/campus-neighbourhood-data.js';
import {campusCommerceShops,campusCommerceInfill} from '../dist/campus-commerce-data.js';
import {westShoppingFrontageStreets} from '../dist/west-shopping-route.js';

const source=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const [left,top,right,bottom]=mapData.bounds;
const barriers=createRoadClearance([
  ...regionalClearanceRoads.map(([,width,name,points])=>['primary',width+18,name,points]),
  ...westShoppingFrontageStreets.map(([name,width,points])=>['primary',width+28,name,points])
]);
const occupied=makeGrid(80),rows=[];
function bounds(ring){
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  return [Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
}
function reserve(ring){occupied.add(ring,...bounds(ring));}
function overlaps(ring,[minX,minZ,maxX,maxZ]){
  const nearby=new Set();
  for(let i=Math.floor(minX/80);i<=Math.floor(maxX/80);i++)for(let j=Math.floor(minZ/80);j<=Math.floor(maxZ/80);j++){
    for(const other of occupied.at(i*80+1,j*80+1))nearby.add(other);
  }
  return [...nearby].some(other=>clearancePolygonsOverlap(ring,other));
}
for(const record of createRegionalLayout().roofs)reserve(clearanceRect(record.x,record.z,record.w,record.d,record.angle,8));
for(const area of regionalSurveyNotes.ground)reserve(area.points.map(p=>regionalImagePoint(area.frame,...p)));
for(const [,ring] of mapData.areas)reserve(ring);
for(const [,,ring] of mapData.buildings)reserve(ring);
for(const p of [...campusCommerceShops,...campusCommerceInfill]){
  if(p.ring)reserve(p.ring);
  if(p.apron)reserve(p.apron);
}
for(const key of ['sidewalks','facades','links','lanes','details']){
  for(const p of campusNeighbourhoodData[key]){
    if(p.ring)reserve(p.ring);
    if(p.hostRing)reserve(p.hostRing);
  }
}
const counts={candidate:0,rendered:0,courtyards:0};
const regionCounts=Object.fromEntries(cityPlanRegions.map(p=>[p.id,{name:p.name,source:0,added:0}]));
for(const [origin,id,sourceHeight,geometry] of source){
  if(origin!=='ours2')continue;
  const rings=geometry.map(vertices=>vertices.slice(0,-1).map(v=>geographicToLocal(v).map(m=>Math.round(m*10))));
  const outline=rings[0].map(v=>v.map(m=>m/10));
  if(!outline.every(p=>pointInRing(...p,cityPlanScope.boundary)))continue;
  counts.candidate++;
  const rect=bounds(outline),[x0,z0,x1,z1]=rect,x=(x0+x1)/2,z=(z0+z1)/2,r=Math.hypot(x1-x0,z1-z0)/2+12;
  const ruledOut=sourceHeight<2.5||!Number.isFinite(sourceHeight)||regionalReserved(x,z,r)||isMoatCorridor(x,z,r)
    ||isCivicSite(x,z,r)||isSouthLandmark(x,z,r)||isLandmarkParcel(x,z,r)
    ||campusNeighbourhoodData.zones.some(zone=>zone.anchors.some(a=>Math.hypot(x-a[0],z-a[1])<zone.radius+r))
    // Ordinary procedural roadside buildings only run in this inner box.
    // Inside it, allow the satellite infill only in areas reserved from them.
    ||(x+r>left&&x-r<right&&z+r>top&&z-r<bottom&&
      ![[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x,z]].every(p=>isRegionalSurveyArea(...p)))
    ||!barriers.clear(outline)||overlaps(outline,rect);
  const render=ruledOut?0:1;
  if(render){counts.rendered++;if(rings.length>1)counts.courtyards++;reserve(outline);}
  const region=regionCounts[cityRegionAt(x,z)];
  if(region){region.source++;region.added+=render;}
  rows.push([id,Math.round(sourceHeight*10),render,rings.map(r=>r.flat())]);
}
const output=new URL('../dist/atlas-footprints-data.js',import.meta.url);
fs.writeFileSync(output,'// GBA.Polygon and GBA.LoD1, Zhu et al. (2025), CC BY-NC 4.0. Source Cooperative GeoParquet.\n'
  +'// Source IDs, estimated height in decimetres, main-scene selection, polygon rings in local decimetres.\n'
  +'export const atlasFootprintRows='+JSON.stringify(rows)+';\n');
const review=new URL('../data/street-review-20261209/',import.meta.url);
fs.mkdirSync(review,{recursive:true});
fs.writeFileSync(new URL('building-coverage.json',review),JSON.stringify({
  checked:'2026-12-09',dataset:'GlobalBuildingAtlas GBA.Polygon / GBA.LoD1 (2025), source=ours2',
  provenance:'../atlas-footprint-provenance.json',counts,regions:regionCounts,
  method:'按建筑外接矩形中心归属现有工程分区。source 是工作边界内的遥感源轮廓，added 是排除既有街区、道路、绿地、建筑和商铺冲突后的主场景新增楼体数。courtyards 是新增楼体中带内环的数量。',
  accuracy:'XY 为卫星识别轮廓，Z 为遥感估高；平面屋顶仅表达体量。源库存在漏检与合并，未能证明全城现状逐栋一致。',
  osm:{source:'https://api.openstreetmap.org/api/0.6/map?bbox=112.123,37.145,112.231,37.230',extraWays:[
    {id:1305155978,name:'玉皇庙',result:'额外建模',detail:'OSM 四角地块和 GBA 同 ID 遥感估高 3.679 米用于保留原始依据。第六轮用两套俯视影像把整块建筑分为三座屋面与开敞院地，参见 licun-temple.json。'},
    {id:1157106287,name:'广惠寺',result:'待道路线位复核',detail:'原轮廓与一段 5.5 米居民路及一段 4 米影像判读内部巷道相交。'},
    {id:1029676277,name:'平遥古城站',result:'沿用现有专门站房模型'},
    {id:455125028,result:'building=dam，坝体，不作为建筑补入'}
  ]}
},null,2)+'\n');
console.log(counts);
