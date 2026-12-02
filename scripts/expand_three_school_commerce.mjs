// Incremental placement: preserve the hand-authored campuses and named shops.
// Run with an inventory exported from a full scene boot before this extension.
import fs from 'node:fs';
import {geographicToLocal} from '../dist/landmarks/coordinates.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from '../dist/road-clearance.js';
import {segments,projectOnSegment,sample,pointInRing,makeGrid} from '../dist/geography.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {schoolSites,schoolWorld} from '../dist/school-sites-data.js';
import {schoolBoundary,schoolToWorld} from '../dist/pingyao-school-data.js';
import {thirdSchoolSurvey} from '../dist/west-sites-data.js';
import {mapData} from '../dist/map-data.js';
import {jinglinContextRing} from '../dist/jinglin-context-data.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {regionalClearanceRoads} from '../dist/regional-survey.js';
import {southCityAlleys} from '../dist/south-city-survey.js';
import {westLinkAlleys} from '../dist/west-link-survey.js';

const layout=JSON.parse(fs.readFileSync('data/campus-commerce-base-layout.json'));
const evidence=JSON.parse(fs.readFileSync('data/three-school-shop-evidence-20261202.json'));
const overrides=fs.existsSync('data/campus-commerce-location-overrides.json')?JSON.parse(fs.readFileSync('data/campus-commerce-location-overrides.json')):{};
const records=JSON.parse(fs.readFileSync(process.argv[2]??'/tmp/campus-buildings.json')).filter(b=>!b.id?.startsWith('campus-retail-')).map((b,index)=>({...b,index,ring:b.ring??b.footprint??clearanceRect(b.x,b.z,b.w,b.d,b.angle??0)}));
const clearance=createRoadClearance([...regionalClearanceRoads,...southCityAlleys.map(l=>['service',l.width+.3,'南城楼间通道',l.points]),...westLinkAlleys.map(l=>['service',l.width+.3,'西城楼间通道',l.points])]),grid=makeGrid(40);
const buildings=[...records,...layout.placements.filter(p=>p.newBuilding).map(p=>({...p,index:records.length+1000,ring:p.ring,x:p.x-Math.sin(p.angle)*p.depth/2,z:p.z-Math.cos(p.angle)*p.depth/2}))];
for(const b of buildings){const xs=b.ring.map(p=>p[0]),zs=b.ring.map(p=>p[1]);grid.add(b,Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs));}
const reserved=[...schoolSites.map(s=>s.boundary),schoolBoundary,thirdSchoolSurvey.boundary,mapData.campus,jinglinContextRing,...mapData.areas.map(a=>a[1])];
// Preserve a continuous, unobstructed approach at both north campus openings.
const gates=[...schoolSites.map(s=>schoolWorld(s,...s.gate)),schoolToWorld(175,0),schoolToWorld(300,0)];
const all=()=>[...layout.placements,...layout.infill];
function near(r){const xs=r.map(p=>p[0]),zs=r.map(p=>p[1]),out=new Set();for(let x=Math.floor(Math.min(...xs)/40)*40;x<=Math.max(...xs);x+=40)for(let z=Math.floor(Math.min(...zs)/40)*40;z<=Math.max(...zs);z+=40)for(const b of grid.at(x+.01,z+.01))out.add(b);return [...out];}
function blocked(r,host=-1){return !clearance.clear(r)||reserved.some(b=>clearancePolygonsOverlap(r,b))||near(r).some(b=>b.index!==host&&clearancePolygonsOverlap(r,b.ring))||all().some(b=>clearancePolygonsOverlap(r,b.apron)||(b.newBuilding&&clearancePolygonsOverlap(r,b.ring)));}
const roads=citySurfaceRoads.filter(([t,w])=>w>=5&&!['footway','path','service','steps','motorway','trunk'].includes(t)).flatMap(([type,width,name,path])=>segments(path).map(line=>({line,name,width})));
const selected=new Map(),excluded=[],retained=[];
const excludedNames=/服务窗口|公共厕所|劳务市场|运输机械施工队|韩木子公寓|平遥九门状元|平遥维博会计|律师事务所|平遥货场|网易有道|美团外卖|小米之家|聚源市场$|市场步行街$|真灵验起名|熳游旅行社/;
for(const group of evidence.results)for(const p of group.pois){
 if(selected.has(p.id))continue;
 if(excludedNames.test(p.name)){excluded.push({id:p.id,name:p.name,reason:'公共设施、楼内机构、市场整体或疑似重复，不能直接作为独立门面'});continue;}
 const school=group.id.startsWith('pingyao')?'pingyao':group.id;
 selected.set(p.id,{...p,school,schoolName:school==='pingyao'?'平遥中学':school==='second-school'?'平遥二中':'平遥三中',area:group.id,source:'https://www.amap.com/place/'+p.id});
}
const existingIds=new Set(layout.placements.map(p=>p.id));
const candidates=[...selected.values()].filter(p=>!existingIds.has(p.id)).sort((a,b)=>Number(a.distance)-Number(b.distance));
const names=p=>p.replace(/[（(].*$/,'').trim();
const deferred=[];
for(const source of candidates){
 const p={id:source.id,name:source.name,address:source.address,school:source.school,schoolName:source.schoolName,area:source.area,coordinate:source.location.split(',').map(Number),crs:'GCJ-02',source:source.source,checked:'2026-12-02',revision:'three-school-expansion',placementEstimated:true};
 p.poiPosition=geographicToLocal(p.coordinate,'GCJ-02');
 const existing=records.find(b=>b.name&&b.name!=='沿街商铺（未核实名称）'&&names(source.name)===names(b.name)&&Math.hypot(b.x-p.poiPosition[0],b.z-p.poiPosition[1])<90);
 if(existing||source.name==='景林江米油糕'){retained.push({...p,status:'existing-model',hostId:existing?.id});continue;}
 // First convert a nearby neutral bay, without adding another building shell.
 const slots=layout.infill.filter(q=>q.school===p.school).map(q=>({q,d:Math.hypot(q.x-p.poiPosition[0],q.z-p.poiPosition[1])})).filter(o=>o.d<29).sort((a,b)=>a.d-b.d);
 let chosen=overrides[p.id]?{...p,...overrides[p.id]}:undefined;
 if(!chosen&&slots.length){const {q,d}=slots[0];chosen={...q,...p,contextOnly:false,offsetMetres:+d.toFixed(2),replacedNeutralBay:q.id};layout.infill=layout.infill.filter(o=>o!==q);}
 if(!chosen){
  const roadOptions=roads.filter(r=>p.school!=='pingyao'||p.coordinate[1]>37.205||r.name==='阳平线').map(r=>({...r,p:projectOnSegment(p.poiPosition,r.line)})).sort((a,b)=>a.p.distance-b.p.distance).slice(0,3),options=[];
  for(const road of roadOptions){
   const rp=sample(road.line,road.p.t),dx=(road.line.end[0]-road.line.start[0])/road.line.length,dz=(road.line.end[1]-road.line.start[1])/road.line.length;let ox=-dz,oz=dx;if((p.poiPosition[0]-rp[0])*ox+(p.poiPosition[1]-rp[1])*oz<0){ox=-ox;oz=-oz;}
   const roadName=p.school==='pingyao'?(p.coordinate[1]>37.205?'学府东街':'平南路'):road.name;
   for(const b of records){
    if(Math.hypot(b.x-p.poiPosition[0],b.z-p.poiPosition[1])>Math.hypot(b.w,b.d)/2+35||b.buildingType==='public'||b.kind==='public'||b.kind==='shed'||b.name?.startsWith('平遥中学')||b.id?.startsWith('pingyao-'))continue;
    if(b.id?.startsWith('west-shop-')&&b.name!=='沿街商铺（未核实名称）')continue;
    for(const edge of segments([...b.ring,b.ring[0]])){
     if(edge.length<4.5)continue;
     const mid=sample(edge,.5),ex=(edge.end[0]-edge.start[0])/edge.length,ez=(edge.end[1]-edge.start[1])/edge.length;let nx=-ez,nz=ex;if(pointInRing(mid[0]+nx*.2,mid[1]+nz*.2,b.ring)){nx=-nx;nz=-nz;}
     const nearest=sample(road.line,projectOnSegment(mid,road.line).t),vx=nearest[0]-mid[0],vz=nearest[1]-mid[1],dist=Math.hypot(vx,vz);
     if((vx*nx+vz*nz)/dist<.82||dist>65||(mid[0]-rp[0])*ox+(mid[1]-rp[1])*oz<1)continue;
     for(const width of [6.4,5.2,4.5])for(const shift of [0,-5,5,-10,10,-15,15,-20,20]){
      const w=Math.min(width,edge.length-.12),t=Math.max((w/2+.06)/edge.length,Math.min(1-(w/2+.06)/edge.length,projectOnSegment(p.poiPosition,edge).t+shift/edge.length));
      const [x,z]=sample(edge,t),angle=Math.atan2(nx,nz),apron=clearanceRect(x+nx*.7,z+nz*.7,w,1.4,angle),offset=Math.hypot(p.poiPosition[0]-x,p.poiPosition[1]-z);
      if(offset>34||blocked(apron,b.index))continue;
      if([.25,.5,.75].some(t=>{const q=[x+(nearest[0]-x)*t,z+(nearest[1]-z)*t];return grid.at(...q).some(o=>o.index!==b.index&&pointInRing(...q,o.ring));}))continue;
      options.push({x,z,w,angle,apron,hostId:b.id??`inventory-${b.index}`,base:b.base??westGroundHeight(x,z)+.03,hostHeight:b.height,newBuilding:false,score:offset+(6.4-w)*2,road:roadName});
     }
    }
   }
   // Unoccupied gaps can receive modest shop shells, never taller than nearby
   // unverified low-rise context. All footprints/door aprons are collision checked.
   const angle=Math.atan2(-ox,-oz),c=Math.cos(angle),sn=Math.sin(angle);
   for(const w of [6.4,5.2,4.5])for(let shift=-28;shift<=28;shift+=2.5){
    const setback=Math.max(road.width/2+3.4,Math.min(road.p.distance,road.width/2+28)),x=rp[0]+ox*setback+c*shift,z=rp[1]+oz*setback-sn*shift,depth=7.5;
    if(Math.hypot(x-p.poiPosition[0],z-p.poiPosition[1])>34||gates.some(g=>Math.hypot(x-g[0],z-g[1])<22))continue;
    const ring=clearanceRect(x+ox*depth/2,z+oz*depth/2,w,depth,angle,.12),apron=clearanceRect(x-ox*.7,z-oz*.7,w,1.4,angle);
    if(blocked(ring)||blocked(apron))continue;
    options.push({x,z,w,angle,ring,apron,depth,newBuilding:true,levels:2,base:Math.max(...ring.map(q=>westGroundHeight(...q)))+.1,road:roadName,score:Math.hypot(x-p.poiPosition[0],z-p.poiPosition[1])+10+(6.4-w)*2});
   }
  }
  options.sort((a,b)=>a.score-b.score);if(options.length){chosen={...p,...options[0]};delete chosen.score;chosen.offsetMetres=+Math.hypot(p.poiPosition[0]-chosen.x,p.poiPosition[1]-chosen.z).toFixed(2);}
 }
 if(chosen)layout.placements.push(chosen);else deferred.push({...p,status:'unresolved-frontage',reason:'地图点位附近34米内没有可用临街门面；不强行移动到别的街道或挤占出入口'});
}
layout.checked='2026-12-02';layout.deferred=[...layout.deferred.filter(p=>!selected.has(p.id)),...retained,...deferred];
fs.writeFileSync('data/campus-commerce-layout.json',JSON.stringify(layout,null,2)+'\n');
fs.writeFileSync('data/three-school-commerce-placement-review.json',JSON.stringify({checked:layout.checked,excluded,retained,deferred,added:layout.placements.filter(p=>p.revision).map(p=>({id:p.id,name:p.name,school:p.school,area:p.area,offsetMetres:p.offsetMetres,newBuilding:p.newBuilding,replacedNeutralBay:p.replacedNeutralBay}))},null,2)+'\n');
for(const id of ['second-school','third-school','pingyao'])console.log(id,'total',layout.placements.filter(p=>p.school===id).length,'added',layout.placements.filter(p=>p.school===id&&p.revision).length,'unresolved',deferred.filter(p=>p.school===id).length);
console.log('retained existing',retained.length,'neutral bays remaining',layout.infill.length);
