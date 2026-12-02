// Offline authoring tool: node scripts/plan_campus_commerce.mjs /tmp/campus-buildings.json
// Inventory is taken from a complete boot, including progressive proxy footprints.
// POI centroids are not door surveys: resulting bay extents are explicitly estimates.
import fs from 'node:fs';
import {geographicToLocal} from '../dist/landmarks/coordinates.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from '../dist/road-clearance.js';
import {segments,projectOnSegment,sample,pointInRing,makeGrid} from '../dist/geography.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {schoolSites,schoolWorld} from '../dist/school-sites-data.js';
import {schoolBoundary} from '../dist/pingyao-school-data.js';
import {thirdSchoolSurvey} from '../dist/west-sites-data.js';
import {mapData} from '../dist/map-data.js';
import {jinglinContextRing} from '../dist/jinglin-context-data.js';
import {westGroundHeight} from '../dist/west-terrain.js';
const records=JSON.parse(fs.readFileSync(process.argv[2]??'/tmp/campus-buildings.json')).filter(b=>!b.id?.startsWith('campus-retail-')).map((b,index)=>({...b,index,ring:b.ring??b.footprint??clearanceRect(b.x,b.z,b.w,b.d,b.angle??0)}));
const raw=JSON.parse(fs.readFileSync('data/campus-shop-selection.json'));
const reserved=[...schoolSites.map(s=>s.boundary),schoolBoundary,thirdSchoolSurvey.boundary,mapData.campus,jinglinContextRing,...mapData.areas.map(a=>a[1])];
const gates=[...schoolSites.map(s=>schoolWorld(s,...s.gate))];
const clearance=createRoadClearance(citySurfaceRoads),grid=makeGrid(60);
for(const b of records){const xs=b.ring.map(p=>p[0]),zs=b.ring.map(p=>p[1]);grid.add(b,Math.min(...xs)-2,Math.min(...zs)-2,Math.max(...xs)+2,Math.max(...zs)+2);}
const roads=citySurfaceRoads.filter(([t,w])=>w>=5&&!['footway','path','service','steps','motorway','trunk'].includes(t)).flatMap(([type,width,name,path])=>segments(path).map(line=>({line,name,width})));
const reused=['鲜活香超市','十凤牛肉丸子面','耿龙超市','晓亮书店'];
const placements=[],deferred=[],occupied=[],hosts=new Set();
function neighbours(ring){const out=new Set();for(const [x,z] of [...ring,[ring.reduce((n,p)=>n+p[0],0)/ring.length,ring.reduce((n,p)=>n+p[1],0)/ring.length]])for(const b of grid.at(x,z))out.add(b);return [...out];}
const blocked=(ring,except=-1)=>!clearance.clear(ring)||reserved.some(r=>clearancePolygonsOverlap(ring,r))||neighbours(ring).some(b=>b.index!==except&&clearancePolygonsOverlap(ring,b.ring))||occupied.some(r=>clearancePolygonsOverlap(ring,r));
function finish(p,f){const drift=Math.hypot(p.poiPosition[0]-f.x,p.poiPosition[1]-f.z);return {...p,...f,offsetMetres:+drift.toFixed(2),placementEstimated:true};}
for(const [index,source] of raw.entries()){
 const p={id:source.id,name:source.name,school:source.school,schoolName:source.schoolName,address:source.address,coordinate:source.location.split(',').map(Number),crs:'GCJ-02',source:'https://www.amap.com/place/'+source.id,checked:'2026-12-01'};p.poiPosition=geographicToLocal(p.coordinate,'GCJ-02');
 if(reused.some(n=>p.name.startsWith(n))){deferred.push({...p,status:'existing-model'});continue;}
 const roadOptions=roads.filter(r=>p.school!=='pingyao'||p.coordinate[1]>37.205||r.name==='阳平线').map(r=>({...r,p:projectOnSegment(p.poiPosition,r.line)})).sort((a,b)=>a.p.distance-b.p.distance);
 const road=roadOptions[0],rp=sample(road.line,road.p.t),dx=(road.line.end[0]-road.line.start[0])/road.line.length,dz=(road.line.end[1]-road.line.start[1])/road.line.length;
 let ox=-dz,oz=dx;if((p.poiPosition[0]-rp[0])*ox+(p.poiPosition[1]-rp[1])*oz<0){ox=-ox;oz=-oz;}
 const angle=Math.atan2(-ox,-oz),c=Math.cos(angle),s=Math.sin(angle),displayRoad=({pingyao:p.coordinate[1]>37.205?'学府东街':'平南路',vocational:'艺苑街 / 春蕾路','gutao-second':'育才街 / 东外环路'})[p.school]??road.name;
 const hostOptions=[];
 for(const b of records){
  if(Math.hypot(p.poiPosition[0]-b.x,p.poiPosition[1]-b.z)>Math.max(b.w,b.d)/2+42||hosts.has(b.index)||b.kind==='public'||b.type==='public'||b.buildingType==='public'||b.kind==='shed'||b.type==='shed')continue;
  if(b.id?.startsWith('gutao-')||b.name?.startsWith('平遥中学')||b.id?.startsWith('pingyao-'))continue;
  if(b.id?.startsWith('west-shop-')&&b.name!=='沿街商铺（未核实名称）')continue;
  for(const e of segments([...b.ring,b.ring[0]])){
   if(e.length<4.4)continue;
   const mid=sample(e,.5),ex=(e.end[0]-e.start[0])/e.length,ez=(e.end[1]-e.start[1])/e.length;let nx=-ez,nz=ex;if(pointInRing(mid[0]+nx*.2,mid[1]+nz*.2,b.ring)){nx=-nx;nz=-nz;}
   const nearest=sample(road.line,projectOnSegment(mid,road.line).t),vx=nearest[0]-mid[0],vz=nearest[1]-mid[1],dist=Math.hypot(vx,vz);
   if((vx*nx+vz*nz)/dist<.85||(mid[0]-rp[0])*ox+(mid[1]-rp[1])*oz<1||dist>65)continue;
   const w=b.id?.startsWith('west-shop-')?e.length-.12:Math.min(7,e.length-.4),t=Math.max((w/2+.06)/e.length,Math.min(1-(w/2+.06)/e.length,projectOnSegment(p.poiPosition,e).t));
   const [x,z]=sample(e,t),a=Math.atan2(nx,nz),apron=clearanceRect(x+nx*.65,z+nz*.65,w,1.25,a),offset=Math.hypot(p.poiPosition[0]-x,p.poiPosition[1]-z);
   if(offset>32||blocked(apron,b.index))continue;
   // Do not dress an inner courtyard wall behind another footprint.
   if([.25,.5,.75].some(t=>{const q=[x+(nearest[0]-x)*t,z+(nearest[1]-z)*t];return grid.at(...q).some(o=>o.index!==b.index&&pointInRing(...q,o.ring));}))continue;
   hostOptions.push({x,z,w,angle:a,apron,hostId:b.id??`inventory-${b.index}`,hostIndex:b.index,base:b.base??westGroundHeight(x,z)+.03,hostHeight:b.height,hostRing:b.ring,newBuilding:false,score:offset-(p.school==='second-school'?50:0),road:displayRoad});
  }
 }
 hostOptions.sort((a,b)=>a.score-b.score);
 const options=hostOptions.slice(0,1);
 for(const w of [7.2,5.8])for(let shift=-28;shift<=28;shift+=1.4){
  const rowSetback=p.school==='pingyao'&&p.coordinate[1]<37.205?16:p.school==='vocational'&&p.poiPosition[1]<2620&&p.poiPosition[0]>-735?29:p.school==='third-school'&&p.poiPosition[1]>1880&&p.poiPosition[0]<-1850?44:road.p.distance;
  const setback=Math.max(road.width/2+3.2,Math.min(rowSetback,road.width/2+44)),x=rp[0]+ox*setback+c*shift,z=rp[1]+oz*setback-s*shift,depth=p.school==='gutao-second'?7.5:9;
  const ring=clearanceRect(x+ox*depth/2,z+oz*depth/2,w,depth,angle,.12),apron=clearanceRect(x-ox*.7,z-oz*.7,w,1.4,angle);
  if(blocked(ring)||blocked(apron)||gates.some(g=>Math.hypot(x-g[0],z-g[1])<19))continue;
  const offset=Math.hypot(p.poiPosition[0]-x,p.poiPosition[1]-z);if(offset>34)continue;
  options.push({x,z,w,angle,apron,ring,depth,newBuilding:true,base:Math.max(...ring.map(q=>westGroundHeight(...q)))+.1,score:offset+7+(7.2-w)*2,road:displayRoad});
 }
 options.sort((a,b)=>a.score-b.score);const choice=options[0];
 if(!choice){deferred.push({...p,status:'unresolved-frontage',reason:'32–34 m 范围内缺少不占道路、校园或现有楼房的门面，保留资料待复核'});continue;}
 if(choice.newBuilding)occupied.push(choice.ring);else hosts.add(choice.hostIndex);occupied.push(choice.apron);delete choice.score;
 placements.push(finish(p,choice));
}
// Short attached neutral bays give photographed terrace frontage continuity.
// They carry no invented tenant names and never extend into existing parcels.
const infill=[];
for(const p of placements.filter(p=>p.newBuilding&&p.school!=='second-school'))for(const side of [-1,1]){
 let along=p.w/2;
 for(let step=1;step<=2;step++){
  const w=5.8,offset=side*(along+w/2+.30),c=Math.cos(p.angle),sn=Math.sin(p.angle),x=p.x+c*offset,z=p.z-sn*offset,depth=p.depth;
  const ring=clearanceRect(x-sn*depth/2,z-c*depth/2,w,depth,p.angle,.12),apron=clearanceRect(x+sn*.7,z+c*.7,w,1.4,p.angle);
  if(blocked(ring)||blocked(apron)||gates.some(g=>Math.hypot(x-g[0],z-g[1])<19))break;
  const q={id:`context-${p.id}-${side}-${step}`,name:'沿街铺面（店名未核实）',school:p.school,schoolName:p.schoolName,road:p.road,x,z,w,angle:p.angle,depth,ring,apron,newBuilding:true,base:Math.max(...ring.map(q=>westGroundHeight(...q)))+.1,contextOnly:true,placementEstimated:true};
  occupied.push(ring,apron);infill.push(q);along+=w+.3;
 }
}
fs.writeFileSync('data/campus-commerce-layout.json',JSON.stringify({checked:'2026-12-01',placements,infill,deferred},null,2)+'\n');
console.log('Neutral connecting bays:',infill.length);
for(const school of new Set(raw.map(p=>p.school)))console.log(school,placements.filter(p=>p.school===school).length,'new',placements.filter(p=>p.school===school&&p.newBuilding).length,'unresolved',deferred.filter(p=>p.school===school&&p.status==='unresolved-frontage').map(p=>p.name));
