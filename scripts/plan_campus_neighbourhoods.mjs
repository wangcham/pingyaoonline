// Offline, deterministic detail planning. Buildings and streets keep their surveyed geometry.
import fs from 'node:fs';
import {geographicToLocal} from '../dist/landmarks/coordinates.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {southCityAlleys} from '../dist/south-city-survey.js';
import {westLinkAlleys} from '../dist/west-link-survey.js';
import {regionalAlleys,regionalClearanceRoads} from '../dist/regional-survey.js';
import {schoolSites,schoolLocal,schoolWorld} from '../dist/school-sites-data.js';
import {schoolBoundary,schoolNorthEntrance,schoolToWorld,schoolAngle} from '../dist/pingyao-school-data.js';
import {thirdSchoolSurvey} from '../dist/west-sites-data.js';
import {mapData} from '../dist/map-data.js';
import {westNeighbourBlocks} from '../dist/west-neighbourhood-data.js';
import {campusCommerceShops,campusCommerceInfill} from '../dist/campus-commerce-data.js';
import {jinglinContextRing} from '../dist/jinglin-context-data.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from '../dist/road-clearance.js';
import {segments,projectOnSegment,sample,makeGrid,pointInRing} from '../dist/geography.js';
import {westGroundHeight} from '../dist/west-terrain.js';
const input=JSON.parse(fs.readFileSync(process.argv[2]||'/tmp/campus-neighbourhood-buildings.json'));
const evidence=JSON.parse(fs.readFileSync('data/campus-neighbourhood-pois.json'));
const names={experimental:'实验中学',gutao:'古陶一中','gutao-second':'古陶二中',vocational:'职业中学','second-school':'平遥二中','third-school':'平遥三中',pingyao:'平遥中学'};
const zones=Object.entries(names).map(([id,name])=>({id,name,anchors:evidence.results.filter(r=>r.id===id||r.id===id+'-west'||r.id===id+'-south').map(r=>geographicToLocal(r.center,'GCJ-02')),radius:440}));
zones.find(z=>z.id==='pingyao').anchors.push(geographicToLocal([112.2046,37.207036],'GCJ-02'));
const nearest=(x,z)=>zones.map(p=>({zone:p,d:Math.min(...p.anchors.map(a=>Math.hypot(x-a[0],z-a[1])))})).sort((a,b)=>a.d-b.d)[0];
const gateRings=[...zones.flatMap(z=>z.anchors.map(p=>clearanceRect(...p,34,34))),clearanceRect(...schoolToWorld(...schoolNorthEntrance.gate),36,36,schoolAngle)];
const campus=[schoolBoundary,thirdSchoolSurvey.boundary,mapData.campus,...schoolSites.map(s=>s.boundary)];
const existingDetailed=[...schoolSites.flatMap(s=>s.contextBoundaries),...westNeighbourBlocks.map(s=>s.boundary)];
const immutable=[...campus,jinglinContextRing,...gateRings];
const contextLanes=[...regionalAlleys,...southCityAlleys,...westLinkAlleys];
const extraLanes=[...schoolSites.flatMap(s=>s.lanes.map(l=>({...l,points:l.points.map(p=>schoolWorld(s,...schoolLocal(s,p)))}))),...westNeighbourBlocks.flatMap(s=>s.lanes)];
const roads=[...citySurfaceRoads,...contextLanes.map(l=>['service',l.width,'卫星判读巷道',l.points]),...extraLanes.map(l=>['service',l.width,'既有楼间通道',l.points])];
const clearance=createRoadClearance([...regionalClearanceRoads,...southCityAlleys.map(l=>['service',l.width+.3,'南城楼间通道',l.points]),...westLinkAlleys.map(l=>['service',l.width+.3,'西城楼间通道',l.points]),...extraLanes.map(l=>['service',l.width+.4,'既有楼间通道',l.points])]);
const edges=roads.filter(r=>!['motorway','railway','footway'].includes(r[0])).flatMap(([type,width,name,path])=>segments(path).map(e=>({...e,width:width||4,name,type})));
const records=input.filter(b=>Number.isFinite(b.x)&&Number.isFinite(b.z)&&b.w&&b.d).map((b,i)=>({...b,key:b.id||`existing-${i}`,ring:b.ring||b.footprint||clearanceRect(b.x,b.z,b.w,b.d,b.angle||0)}));
function index(){const grid=makeGrid(40);return {add(p){const r=p.ring,x=r.map(p=>p[0]),z=r.map(p=>p[1]);grid.add(p,Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z));},hits(r){const xs=r.map(p=>p[0]),zs=r.map(p=>p[1]),items=new Set();for(let x=Math.floor(Math.min(...xs)/40)*40;x<=Math.max(...xs);x+=40)for(let z=Math.floor(Math.min(...zs)/40)*40;z<=Math.max(...zs);z+=40)for(const p of grid.at(x+.01,z+.01))items.add(p);return [...items].filter(p=>clearancePolygonsOverlap(p.ring,r));}};}
const buildings=index(),occupied=index();records.forEach(b=>buildings.add(b));
for(const ring of immutable)occupied.add({ring,kind:'protected'});
for(const p of [...campusCommerceShops,...campusCommerceInfill])occupied.add({ring:p.apron,kind:'shop-access'});
const details=[],facades=[],sidewalks=[],links=[],lanes=[];
function safe(r,host=null,{roads=true,detailed=false,paving=false}={}){return (!roads||clearance.clear(r))&&!buildings.hits(r).some(b=>b.key!==host)&&!occupied.hits(r).some(p=>!paving||p.kind!=='sidewalk')&&(!detailed||!existingDetailed.some(p=>clearancePolygonsOverlap(p,r)));}
function add(kind,x,z,w,d,angle,school,extra={}){const ring=clearanceRect(x,z,w,d,angle);if(!safe(ring,null,{detailed:true}))return null;const p={kind,x,z,w,d,angle,ring,school,base:westGroundHeight(x,z),...extra};details.push(p);occupied.add(p);return p;}
// Continuous paving is split only where a surveyed building, campus entrance,
// side road, or previously modelled shop apron occupies the strip.
for(const [type,width,name,path] of citySurfaceRoads){
 if(!['primary','secondary','tertiary','residential','unclassified','living_street'].includes(type)||width<5)continue;
 for(const e of segments(path)){
  const angle=-Math.atan2(e.end[1]-e.start[1],e.end[0]-e.start[0]),n=[Math.sin(angle),Math.cos(angle)],count=Math.ceil(e.length/4);
  for(let i=0;i<count;i++)for(const side of [-1,1]){
   const mid=sample(e,(i+.5)/count),x=mid[0]+n[0]*side*(width/2+1.65),z=mid[1]+n[1]*side*(width/2+1.65),near=nearest(x,z);
   if(near.d>near.zone.radius)continue;
   const length=e.length/count-.04,ring=clearanceRect(x,z,length,2.7,angle);
   if(!safe(ring))continue;
   const p={x,z,w:length,d:2.7,angle,side,school:near.zone.id,road:name,ring,kind:'sidewalk'};sidewalks.push(p);occupied.add(p);
  }
 }
}
// Pick residential faces only; school, shop, and previously refined parcel
// entrances are not overwritten. Candidate doors must have a clear apron.
for(const zone of zones){
 const candidates=records.filter(b=>b.buildingType==='residential'&&nearest(b.x,b.z).zone.id===zone.id&&nearest(b.x,b.z).d<zone.radius&&!campus.some(r=>clearancePolygonsOverlap(b.ring,r))&&!existingDetailed.some(r=>clearancePolygonsOverlap(b.ring,r))&&!String(b.id).startsWith('campus-retail-')).sort((a,b)=>nearest(a.x,a.z).d-nearest(b.x,b.z).d);
 let accepted=0;
 for(const b of candidates){
  if(accepted>=42)break;
  const options=[0,Math.PI,Math.PI/2,-Math.PI/2].map(turn=>{
   const angle=(b.angle||0)+turn,depth=Math.abs(Math.sin(turn))>.5?b.w:b.d,w=Math.abs(Math.sin(turn))>.5?b.d:b.w,x=b.x+Math.sin(angle)*(depth/2+.14),z=b.z+Math.cos(angle)*(depth/2+.14);
   const lane=edges.map(e=>({e,...projectOnSegment([x,z],e)})).sort((a,b)=>a.distance-b.distance)[0];return {x,z,angle,w,lane};
  }).filter(p=>p.w>5&&!campusCommerceShops.some(q=>{const dx=q.x-p.x,dz=q.z-p.z,c=Math.cos(p.angle),sn=Math.sin(p.angle);return Math.cos(q.angle-p.angle)>.9&&Math.abs(dx*sn+dz*c)<2&&Math.abs(dx*c-dz*sn)<(p.w+q.w)/2+1;})).sort((a,b)=>a.lane.distance-b.lane.distance);
  let entry;
  for(const p of options){const x=p.x+Math.sin(p.angle)*1.1,z=p.z+Math.cos(p.angle)*1.1,ring=clearanceRect(x,z,3.2,2.1,p.angle);if(!safe(ring,b.key))continue;entry={...p,ring};break;}
  if(!entry)continue;
  const {x,z,angle,lane}=entry,c=Math.cos(angle),s=Math.sin(angle),height=b.height||6.4;
  const p={school:zone.id,hostId:b.key,x,z,w:entry.w,angle,height,levels:b.floors||Math.max(1,Math.round(height/3.05)),base:b.base??westGroundHeight(x,z),ring:entry.ring,hostRing:b.ring,hostX:b.x,hostZ:b.z,kind:height<9?'lane-house':'apartment',estimated:true};
  let view;
  for(const distance of [14,10,7,5,3.6]){for(const side of [2,0,-2]){const ex=x+s*distance+c*side,ez=z+c*distance-s*side,er=clearanceRect(ex,ez,1.2,1.2);const start=[x+s*.7,z+c*.7],dx=ex-start[0],dz=ez-start[1],sight=clearanceRect((ex+start[0])/2,(ez+start[1])/2,Math.hypot(dx,dz),.5,-Math.atan2(dz,dx));if(!buildings.hits(er).length&&!buildings.hits(sight).some(q=>q.key!==b.key)){view=[ex,3.4,ez];break;}}if(view)break;}
  p.view=view||[x+s*2.2,3.4,z+c*2.2];
  facades.push(p);occupied.add(entry);accepted++;
  // A link starts beyond the clear apron and ends outside the existing lane.
  if(lane.distance>5&&lane.distance<45){
   const target=sample(lane.e,lane.t),dx=target[0]-x,dz=target[1]-z,L=Math.hypot(dx,dz),a=[x+dx/L*2.3,z+dz/L*2.3],bEnd=[target[0]-dx/L*(lane.e.width/2+.35),target[1]-dz/L*(lane.e.width/2+.35)],len=Math.hypot(bEnd[0]-a[0],bEnd[1]-a[1]);
   if(L>lane.e.width/2+3&&len>1){const ring=clearanceRect((a[0]+bEnd[0])/2,(a[1]+bEnd[1])/2,len,1.8,-Math.atan2(bEnd[1]-a[1],bEnd[0]-a[0]));if(safe(ring,b.key,{paving:true})){const link={school:zone.id,ring,a,b:bEnd,kind:'entry-link',hostId:b.key};links.push(link);occupied.add(link);}}
  }
  const at=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
  // Courtyard features occupy measured empty margins, never the access aisle.
  for(const side of [-1,1]){
   const [gx,gz]=at(side*6.3,5.7);add('garden',gx,gz,3.6,2.2,angle,zone.id,{hostId:b.key});
   const [px,pz]=at(side*9.7,8.2);add('parking',px,pz,5.4,5.1,angle,zone.id,{hostId:b.key,car:(accepted%3)!==0});
  }
  const [bx,bz]=at(-6,2.2);add('cycle-shelter',bx,bz,4.8,2.7,angle,zone.id,{hostId:b.key});
  const [sx,sz]=at(5.1,2.2);add('bench',sx,sz,2.2,1.1,angle,zone.id,{hostId:b.key});
 }
}
// Supplement street furniture behind the paving, so the pedestrian clear width
// and the uninterrupted school / shop entrances remain usable.
sidewalks.forEach((p,i)=>{if(i%23)return;const q=[p.x+Math.sin(p.angle)*p.side*2.65,p.z+Math.cos(p.angle)*p.side*2.65];add(i%69===0?'cycle-rack':'street-tree',...q,i%69===0?3.6:1.6,1.6,p.angle,p.school);});
const publicRoadClearance=createRoadClearance(citySurfaceRoads);
for(const l of contextLanes)for(const e of segments(l.points)){
 const count=Math.ceil(e.length/5),angle=-Math.atan2(e.end[1]-e.start[1],e.end[0]-e.start[0]);
 for(let i=0;i<count;i++){const [x,z]=sample(e,(i+.5)/count),near=nearest(x,z);if(near.d>near.zone.radius)continue;const w=e.length/count-.04,d=Math.max(1.4,l.width-.35),ring=clearanceRect(x,z,w,d,angle);if(!publicRoadClearance.clear(ring)||!safe(ring,null,{roads:false,detailed:true,paving:true}))continue;lanes.push({x,z,w,d,angle,ring,school:near.zone.id,kind:'lane'});}
}
const places=[],seen=new Set();
for(const result of evidence.results)for(const p of result.pois){
 if(seen.has(p.id)||!p.typecode.startsWith('1203')||/店|茶|花里|公馆|57号/.test(p.name))continue;
 const [x,z]=geographicToLocal(p.location.split(',').map(Number),'GCJ-02'),near=nearest(x,z);if(near.d>560)continue;seen.add(p.id);
 places.push({id:p.id,name:p.name,school:near.zone.id,x,z,address:p.address,source:'https://www.amap.com/place/'+p.id,coordinate:p.location.split(',').map(Number),photos:p.photos||[],estimated:true});
}
// Merge only collinear clear pieces on almost level terrain. Retain all gap
// boundaries and each protected crossing; fewer meshes/vertices on long streets.
const walkGroups=new Map();
for(const p of sidewalks){const c=Math.cos(p.angle),s=Math.sin(p.angle),key=[p.school,p.road,p.side,p.angle.toFixed(6),(p.x*s+p.z*c).toFixed(2)].join('|');if(!walkGroups.has(key))walkGroups.set(key,[]);walkGroups.get(key).push({...p,t:p.x*c-p.z*s});}
const mergedWalks=[];
for(const group of walkGroups.values()){
 group.sort((a,b)=>a.t-b.t);let last;
 for(const p of group){const gap=last?p.t-p.w/2-last.t-last.w/2:Infinity;
  if(last&&Math.abs(gap-.04)<.008&&last.w+p.w<20&&Math.abs(westGroundHeight(last.x,last.z)-westGroundHeight(p.x,p.z))<.06){const left=last.t-last.w/2,right=p.t+p.w/2,t=(left+right)/2,shift=t-last.t;last.x+=Math.cos(last.angle)*shift;last.z-=Math.sin(last.angle)*shift;last.w=right-left;last.t=t;last.ring=clearanceRect(last.x,last.z,last.w,last.d,last.angle);}
  else {last=p;mergedWalks.push(last);}
 }
}
mergedWalks.forEach(p=>delete p.t);
const result={checked:'2026-12-01',accuracy:'住宅与道路沿用现有地图/卫星判读轮廓；入口分户、设施位置、立面细部为照片参考下的近似。小区 POI 不等于测绘边界。',zones,sidewalks:mergedWalks,facades,links,lanes,details,places};
const compact=JSON.stringify(result,(_k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v);
fs.writeFileSync('dist/campus-neighbourhood-data.js','// Generated by scripts/plan_campus_neighbourhoods.mjs; public evidence in data/campus-neighbourhood-pois.json.\nexport const campusNeighbourhoodData='+compact+';\n');
fs.writeFileSync('data/campus-neighbourhood-layout.json',JSON.stringify(result,null,2)+'\n');
for(const z of zones)console.log(z.name,JSON.stringify({walks:sidewalks.filter(p=>p.school===z.id).length,facades:facades.filter(p=>p.school===z.id).length,links:links.filter(p=>p.school===z.id).length,fixtures:details.filter(p=>p.school===z.id).length}));
console.log('places',places.length);
