import {mapData} from './map-data.js';
import {segments,projectOnSegment,pointInRing,makeGrid} from './geography.js';
import {geographicToLocal} from './landmarks/coordinates.js';
import {landmarkRecords,orientedParcel} from './landmarks/data.js';
import {buildingRoadClearance,clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';

// POI anchors use GCJ-02 conversion once. Facades and temple dimensions remain
// photo-based approximations; ordinary trade boards do not assert real tenants.
const originalStreets=['南大街','衙门街','书院街'];
// Dress only complete road segments inside the wall, never the exterior road
// belonging to the same map feature. Preserve the established three streets first.
export const oldTownStreetRoutes=[...mapData.roads].sort((a,b)=>Number(originalStreets.includes(b[2]))-Number(originalStreets.includes(a[2])))
 .flatMap(([type,width,name,path])=>width>=4?segments(path).filter(e=>[e.start,e.end,[(e.start[0]+e.end[0])/2,(e.start[1]+e.end[1])/2]].every(p=>pointInRing(...p,mapData.wall)))
 .map(e=>[type,width,name||'古城巷道',[e.start,e.end]]):[]);
export const wuTemple={name:'武庙',position:geographicToLocal([112.180893,37.198661],'GCJ-02'),angle:.24,w:28,d:98};
wuTemple.ring=orientedParcel(wuTemple.position,wuTemple.w,wuTemple.d,wuTemple.angle);
const oldStreetLines=oldTownStreetRoutes.flatMap(([,width,name,path])=>segments(path).map(line=>({line,width,name})));
const oldProtectedRings=[...landmarkRecords.filter(p=>p.ring).map(p=>p.ring),...mapData.areas.map(a=>a[1])];
const oldMappedRings=mapData.buildings.map(b=>b[2]).filter(r=>!clearancePolygonsOverlap(r,wuTemple.ring));
const frontageGrid=makeGrid(48);
function indexFrontageRing(ring){const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);frontageGrid.add(ring,Math.min(...xs)-16,Math.min(...zs)-16,Math.max(...xs)+16,Math.max(...zs)+16);}
[...oldProtectedRings,wuTemple.ring,...oldMappedRings].forEach(indexFrontageRing);
export const oldTownFrontages=[];
for(const {line,width,name} of oldStreetLines){
 const dx=(line.end[0]-line.start[0])/line.length,dz=(line.end[1]-line.start[1])/line.length;
 const primary=originalStreets.includes(name)||['东大街','西大街','北大街','城隍庙街'].includes(name);
 for(let distance=primary?5.2:7.2;distance<line.length-4;distance+=primary?9.2:14.8)for(const side of [-1,1]){
  const variant=(Math.round(distance)+oldTownFrontages.length*3)%7,w=primary?8.35:12.8,d=name==='南大街'?9.3:7.8,offset=width/2+2.1+d/2;
  const x=line.start[0]+dx*distance-dz*offset*side,z=line.start[1]+dz*distance+dx*offset*side,angle=-Math.atan2(dz,dx)+(side>0?Math.PI:0);
  const ring=clearanceRect(x,z,w+.7,d+2.1,angle);
  if(!ring.every(p=>pointInRing(...p,mapData.wall))||!buildingRoadClearance.clear(ring))continue;
  if(frontageGrid.at(x,z).some(r=>clearancePolygonsOverlap(ring,r)))continue;
  indexFrontageRing(ring);
  oldTownFrontages.push({x,z,w,d,angle,variant,primary,street:name,ring,height:variant===2||variant===5?6.3:4.05+(variant%3)*.28});
 }
}
const detailGrid=makeGrid(64);
// Keep mapped footprints; differentiated street elevations are photo-informed,
// not measured facades or claims about present-day tenants.
export const oldTownStreetProfiles={
 '东大街':{walls:['#c6b597','#b7b5a1','#cebea4'],wood:['#694c38','#794f36','#825740'],roof:['#8c9487','#828e83','#969687'],trades:[1,3,0,5,4,1,6],gateEvery:9},
 '西大街':{character:'merchant',walls:['#b9ad98','#c7baa4','#b4b09e'],wood:['#594535','#665546','#485b51'],roof:['#899184','#92988a','#7f8b80'],trades:[1,1,5,3,6,0,1],gateEvery:7},
 '城隍庙街':{character:'temple',walls:['#c7ad92','#bfa58b','#d0bba0'],wood:['#793f32','#855442','#655446'],roof:['#718b77','#8c9583','#7d8a78'],trades:[5,1,4,6,3,0,5],gateEvery:5},
 '文庙街':{character:'scholar',walls:['#d0c5ae','#b9b8a5','#c8baa0'],wood:['#6b5c47','#776049','#546653'],roof:['#92998a','#819184','#939786'],trades:[5,6,1,5,6],gateEvery:3},
 '照壁南街':{character:'residential',walls:['#cbbda4','#c0b39a','#d4c6af'],wood:['#8a6148','#725443','#696950'],roof:['#93998b','#8b9487','#9c9b8c'],trades:[6,2,5,4,6],gateEvery:2},
 '北大街':{walls:['#c7bba3','#b9b69f','#d2c4aa'],wood:['#784c3a','#5c6352','#916449'],roof:['#909887','#879186','#9b9989'],trades:[2,6,5,4,2,0,6],gateEvery:5},
};
for(const p of oldTownFrontages){
 const profile=oldTownStreetProfiles[p.street];if(!profile)continue;
 const seed=Math.abs(Math.round(p.x*11+p.z*19));
 p.streetProfile=p.street;p.detailSeed=seed;p.variant=profile.trades[seed%profile.trades.length];
 p.entranceType=seed%profile.gateEvery===0?'courtyard':'shop';
 const heightSeed=profile.character?Math.floor(seed/11):seed;
 p.height=Number((p.entranceType==='courtyard'?4.15:heightSeed%(profile.character==='residential'?13:7)===0?6.15+(heightSeed%3)*.19:4.1+(heightSeed%4)*.17).toFixed(2));
 p.roofRise=1.02+(seed%4)*.15;
}
for(const ring of [wuTemple.ring,...oldTownFrontages.map(p=>p.ring)]){const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);detailGrid.add(ring,Math.min(...xs)-40,Math.min(...zs)-40,Math.max(...xs)+40,Math.max(...zs)+40);}
export function oldTownDetailIntersects(ring){
 const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]),candidates=new Set();
 for(let x=Math.floor(Math.min(...xs)/64)*64;x<=Math.max(...xs);x+=64)for(let z=Math.floor(Math.min(...zs)/64)*64;z<=Math.max(...zs);z+=64)for(const r of detailGrid.at(x,z))candidates.add(r);
 return [...candidates].some(r=>clearancePolygonsOverlap(ring,r));
}
export function isOldTownDetailParcel(x,z,radius=0){
 return (radius<=39?detailGrid.at(x,z):[wuTemple.ring,...oldTownFrontages.map(p=>p.ring)]).some(r=>pointInRing(x,z,r)||segments([...r,r[0]]).some(e=>projectOnSegment([x,z],e).distance<radius+.6));
}
export const oldTownDetailStops=[
 {name:'西大街 · 票号街景',keywords:'西大街 日昇昌 日升昌 票号 木窗',address:'西大街 · 木构铺面、漆器陈列与票号院门',eye:[-510,2.1,-65],target:[-399,3.4,-87]},
 {name:'城隍庙街 · 庙前街景',keywords:'城隍庙街 红墙 绿瓦',address:'城隍庙街 · 院门、茶铺与庙前石板路',eye:[18,2.1,286],target:[114,3.1,270]},
 {name:'文庙街 · 花窗与书香院落',keywords:'文庙街 花窗 书院 院落',address:'文庙街 · 低矮木构、书卷陈列与浅色石板',eye:[254,2.1,490],target:[329,3.0,463]},
 {name:'照壁南街 · 生活院落',keywords:'照壁南街 照壁 院门 生活街景',address:'照壁南街 · 高低院墙、盆栽与生活小院',eye:[-402,2.1,604],target:[-418,3.0,518]},
 {name:'日昇昌 · 账房与窄院',keywords:'日昇昌 日升昌 账房 票号 窄院',address:'票号院内 · 木窗、账册与分段铺装，细节按照片近似',eye:[-401.545, 2.25, -70.37],target:[-395.795, 1.6, -66.253]},
 {name:'东大街 · 木构商铺与院门',keywords:'东大街 新街景 门面 清虚观',address:'东大街 · 木构、店铺陈列与院门细化',eye:[-140,2.1,-136.5],target:[-52,3.3,-152]},
 {name:'北大街 · 院门与生活街景',keywords:'北大街 新街景 北门 拱极门',address:'北大街 · 高低铺房、院门与布艺陈列',eye:[-481,2.1,-274],target:[-496,3.2,-361]},
 {name:'明清街 · 南大街',keywords:'明清一条街 南大街 木门面 灯笼',address:'南大街 · 道路来自地图，门面细节按实景近似',eye:[-171,1.85,254],target:[-192,3.4,165]},
 {name:'县衙 · 衙门街',keywords:'县衙 衙门街 县署',address:'县衙门前 · 灰瓦木构、石阶与沿街店面',eye:[-428,1.85,389],target:[-441,3.2,363]},
 {name:'武庙 · 书院街',keywords:'武庙 关帝庙 书院街',address:'书院街51号 · 高德 POI 定位，建筑尺寸近似',eye:[-615,1.85,727],target:[-619,4.2,705]},
];

// A visitable example exposes the new courtyard details from the pedestrian axis.
const livingCourt=oldTownFrontages.filter(p=>p.street==='照壁南街'&&p.entranceType==='courtyard').sort((a,b)=>Math.hypot(a.x+402,a.z-604)-Math.hypot(b.x+402,b.z-604))[0];
if(livingCourt){
 const p=livingCourt,toWorld=(u,y,v)=>[p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle),y,p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle)];
 oldTownDetailStops.push({name:'照壁南街 · 小院近景',keywords:'照壁南街 院内 盆栽 水缸',address:'门内石板、花池、水缸与砖雕窗 · 细节近似',eye:toWorld(0,2.05,p.d/2-.7),target:toWorld(0,1.5,-p.d/2+1)});
}
