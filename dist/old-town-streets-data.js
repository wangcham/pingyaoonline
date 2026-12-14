import {mapData} from './map-data.js';
import {segments,projectOnSegment,pointInRing,makeGrid} from './geography.js';
import {geographicToLocal} from './landmarks/coordinates.js';
import {landmarkRecords,orientedParcel} from './landmarks/data.js';
import {createRoadClearance,buildingRoadClearance,clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {oldTownBusinesses} from './old-town-businesses.js';
import {gongjiWallBase} from './gongji-layout.js';
import {fengyiEntryReserve} from './fengyi-layout.js';
import {yingxunInnerLaneParcel,yingxunOpenCourtParcel} from './yingxun-inner-lane.js';
import {mijiaOrigin,mijiaAngle,mijiaParcel} from './mijia-courtyard.js';
import {changshengFront,changshengRing,changshengWorld,changshengStop,changshengReplaces} from './changshengyuan-winery.js';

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
function wuTempleView(x,y,z){
 const c=Math.cos(wuTemple.angle),s=Math.sin(wuTemple.angle);
 return [wuTemple.position[0]+x*c+z*s,y,wuTemple.position[1]-x*s+z*c];
}
const oldStreetLines=oldTownStreetRoutes.flatMap(([,width,name,path])=>segments(path).map(line=>({line,width,name})));
const chenghuangForecourt=landmarkRecords.find(p=>p.id==='chenghuang').site.entryExtension;
const oldProtectedRings=[...landmarkRecords.filter(p=>p.ring).map(p=>p.site?.originalStreetRing??p.ring),...mapData.areas.map(a=>a[1])];
const oldMappedRings=mapData.buildings.map(b=>b[2]).filter(r=>!clearancePolygonsOverlap(r,wuTemple.ring));
const frontageGrid=makeGrid(48);
function indexFrontageRing(ring){const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);frontageGrid.add(ring,Math.min(...xs)-16,Math.min(...zs)-16,Math.max(...xs)+16,Math.max(...zs)+16);}
[...oldProtectedRings,wuTemple.ring,...oldMappedRings].forEach(indexFrontageRing);
export const oldTownFrontages=[];
const replacedYingxunRings=[];
let candidateFrontages=0;
for(const {line,width,name} of oldStreetLines){
 const dx=(line.end[0]-line.start[0])/line.length,dz=(line.end[1]-line.start[1])/line.length;
 const primary=originalStreets.includes(name)||['东大街','西大街','北大街','城隍庙街'].includes(name);
 for(let distance=primary?5.2:7.2;distance<line.length-4;distance+=primary?9.2:14.8)for(const side of [-1,1]){
  const variant=(Math.round(distance)+candidateFrontages*3)%7,w=primary?8.35:12.8,d=name==='南大街'?9.3:7.8,offset=width/2+2.1+d/2;
  const x=line.start[0]+dx*distance-dz*offset*side,z=line.start[1]+dz*distance+dx*offset*side,angle=-Math.atan2(dz,dx)+(side>0?Math.PI:0);
  const ring=clearanceRect(x,z,w+.7,d+2.1,angle);
  if(!ring.every(p=>pointInRing(...p,mapData.wall))||!buildingRoadClearance.clear(ring))continue;
  if(frontageGrid.at(x,z).some(r=>clearancePolygonsOverlap(ring,r)))continue;
  indexFrontageRing(ring);
  // Preserve the generation order and facade variants on all other streets.
  candidateFrontages++;
  if(clearancePolygonsOverlap(ring,gongjiWallBase)||clearancePolygonsOverlap(ring,chenghuangForecourt)||clearancePolygonsOverlap(ring,fengyiEntryReserve))continue;
  if(clearancePolygonsOverlap(ring,yingxunInnerLaneParcel)||clearancePolygonsOverlap(ring,yingxunOpenCourtParcel)){replacedYingxunRings.push(ring);continue;}
  const frontage={x,z,w,d,angle,variant,primary,street:name,ring,height:variant===2||variant===5?6.3:4.05+(variant%3)*.28};
  if(clearancePolygonsOverlap(ring,mijiaParcel)){
   // Preserve the street frontage immediately west of the conserved lot.
   // The next placeholder and its stall occupied the actual entrance.
   const localU=([px,pz])=>(px-mijiaOrigin[0])*Math.cos(mijiaAngle)-(pz-mijiaOrigin[1])*Math.sin(mijiaAngle);
   const projection=Math.cos(angle-mijiaAngle);
   if(name!=='米家巷'||localU([x,z])>=-8||projection>-.95)continue;
   const cut=(Math.max(...ring.map(localU))+8.55)/-projection;
   if(w-cut<5)continue;
   frontage.generationAnchor=[x,z];
   frontage.w=w-cut;frontage.x+=Math.cos(angle)*cut/2;frontage.z-=Math.sin(angle)*cut/2;
   frontage.ring=clearanceRect(frontage.x,frontage.z,frontage.w+.7,d+2.1,angle);
  }
  if(changshengReplaces(frontage)){
   const [cx,cz]=changshengWorld(0,-changshengFront.depth/2);
   Object.assign(frontage,{generationAnchor:[x,z],winery:true,x:cx,z:cz,w:changshengFront.width,d:changshengFront.depth,
    angle:changshengFront.angle,ring:changshengRing,street:'南大街',primary:true,height:6.16});
  }
  oldTownFrontages.push(frontage);
 }
}
// The open court and the two bores occupy the same protected site as its walls.
indexFrontageRing(gongjiWallBase);
indexFrontageRing(chenghuangForecourt);
indexFrontageRing(fengyiEntryReserve);
indexFrontageRing(yingxunInnerLaneParcel);
indexFrontageRing(yingxunOpenCourtParcel);
indexFrontageRing(mijiaParcel);
const detailGrid=makeGrid(64),oldTownDetailSites=[wuTemple.ring,gongjiWallBase,fengyiEntryReserve,yingxunInnerLaneParcel,yingxunOpenCourtParcel,...replacedYingxunRings,mijiaParcel,...oldTownFrontages.map(p=>p.ring)];
// Keep mapped footprints; differentiated street elevations are photo-informed,
// not measured facades or claims about present-day tenants.
export const oldTownStreetProfiles={
 '南大街':{character:'market',walls:['#a7a394','#bbb19e','#989d96'],wood:['#633b2e','#6d4734','#833f31'],roof:['#727b79','#82847e','#747e80'],trades:[0,1,2,3,4,5,6,1,4],gateEvery:18},
 '衙门街':{character:'merchant',walls:['#a69f90','#aea690','#b0aaa2'],wood:['#694031','#69372b','#584939'],roof:['#76807b','#7a8587','#727976'],trades:[3,1,5,4,6],gateEvery:6},
 '书院街':{character:'scholar',walls:['#b5aea0','#c7bfaf','#aaa99d'],wood:['#63523f','#76513c','#575b4f'],roof:['#767d7a','#7a807e','#778082'],trades:[1,2,5,6,5],gateEvery:4},
 '海子街':{character:'residential',walls:['#959995','#a3a498','#b3ada0'],wood:['#6d4835','#74382e','#473c32'],roof:['#77817d','#747778','#757c7a'],trades:[4,5,2,6],gateEvery:3},
 '街巷民居':{character:'residential',walls:['#939897','#a5a6a0','#b3aea4'],wood:['#704c3b','#744334','#51443a'],roof:['#707a78','#74797a','#69716d'],trades:[2,4,5,6],gateEvery:1},
 '东大街':{walls:['#c6b597','#b7b5a1','#cebea4'],wood:['#694c38','#794f36','#825740'],roof:['#8c9487','#828e83','#969687'],trades:[1,3,0,5,4,1,6],gateEvery:9},
 '西大街':{character:'merchant',walls:['#b9ad98','#c7baa4','#b4b09e'],wood:['#594535','#665546','#485b51'],roof:['#899184','#92988a','#7f8b80'],trades:[1,1,5,3,6,0,1],gateEvery:7},
 '城隍庙街':{character:'temple',walls:['#c7ad92','#bfa58b','#d0bba0'],wood:['#793f32','#855442','#655446'],roof:['#718b77','#8c9583','#7d8a78'],trades:[5,1,4,6,3,0,5],gateEvery:5},
 '文庙街':{character:'scholar',walls:['#d0c5ae','#b9b8a5','#c8baa0'],wood:['#6b5c47','#776049','#546653'],roof:['#92998a','#819184','#939786'],trades:[5,6,1,5,6],gateEvery:3},
 '照壁南街':{character:'residential',walls:['#cbbda4','#c0b39a','#d4c6af'],wood:['#8a6148','#725443','#696950'],roof:['#93998b','#8b9487','#9c9b8c'],trades:[6,2,5,4,6],gateEvery:2},
 '北大街':{walls:['#c7bba3','#b9b69f','#d2c4aa'],wood:['#784c3a','#5c6352','#916449'],roof:['#909887','#879186','#9b9989'],trades:[2,6,5,4,2,0,6],gateEvery:5},
};
for(const p of oldTownFrontages){
 const [seedX,seedZ]=p.generationAnchor??[p.x,p.z];
 const seed=Math.abs(Math.round(seedX*11+seedZ*19));
 if(p.winery){p.streetProfile='南大街';p.detailSeed=seed;p.variant=3;p.entranceType='shop';continue;}
 // Keep the broad commercial axes, but break up long runs of identical retail
 // in the smaller alleys. No named business is assigned here.
 const lane=!p.primary&&!oldTownStreetProfiles[p.street]&&seed%10<(p.street==='古城巷道'?7:4);
 const profileKey=lane?'街巷民居':p.street,profile=oldTownStreetProfiles[profileKey];if(!profile)continue;
 p.streetProfile=profileKey;p.detailSeed=seed;p.variant=profile.trades[seed%profile.trades.length];
 p.entranceType=seed%profile.gateEvery===0?'courtyard':'shop';
 const heightSeed=profile.character?Math.floor(seed/11):seed;
 p.height=Number((p.entranceType==='courtyard'?4.15:heightSeed%(profile.character==='residential'?13:7)===0?6.15+(heightSeed%3)*.19:4.1+(heightSeed%4)*.17).toFixed(2));
 p.roofRise=1.02+(seed%4)*.15;
}
export const oldTownBusinessPlacements=[];
for(const business of oldTownBusinesses){
 if(business.id===changshengStop.id){
  const p=oldTownFrontages.find(f=>f.winery);
  if(p){p.business=business;oldTownBusinessPlacements.push({business,anchor:[changshengFront.x,changshengFront.z],frontage:p,offset:p.d/2});}
  continue;
 }
 const anchor=geographicToLocal(business.coordinate,'GCJ-02');
 const candidates=oldTownFrontages.filter(p=>p.street===business.street&&!p.business&&!p.winery)
  .map(p=>({p,distance:Math.hypot(p.x-anchor[0],p.z-anchor[1])})).filter(p=>p.distance<36).sort((a,b)=>a.distance-b.distance);
 if(!candidates.length)continue;
 const {p,distance}=candidates[0];
 p.business=business;p.variant=business.trade;p.entranceType=business.kind==='inn'?'courtyard':'shop';
 if(business.kind==='inn'&&!p.streetProfile){p.streetProfile='照壁南街';p.detailSeed=Math.abs(Math.round(p.x*11+p.z*19));p.height=4.2;}
 oldTownBusinessPlacements.push({business,anchor,frontage:p,offset:distance});
}
// Sidewalk objects are outside the shop counters and inside the road edge.
// Check against footpaths too, since many old-town streets are pedestrianised.
const oldTownWalkways=createRoadClearance(mapData.roads.map(([,w,name,path])=>['residential',w,name,path]));
const oldTownFittings=makeGrid(20);
for(const p of oldTownFrontages){
 const [seedX,seedZ]=p.generationAnchor??[p.x,p.z];
 const seed=(Math.imul(Math.round(seedX*10),673129)^Math.imul(Math.round(seedZ*10),193939))>>>0;
 p.lifeSeed=seed;
 if(p.business?.id==='B0FFH5S24N'||p.winery)continue;
 const court=p.entranceType==='courtyard',main=p.primary||p.business||p.streetProfile&&p.streetProfile!=='街巷民居';
 if(!main&&seed%5>1)continue;
 const options=court?['cycle','vat','bench','planter','hitch','cycle','planter']:
  [['cart','basket','planter'],['lacquer','hitch','planter'],['silks','cycle','basket'],['jars','bench','cart'],['cart','basket','table'],['table','planter','bench'],['cycle','planter','hitch']][p.variant];
 const kind=options[(seed>>>4)%options.length],w=kind==='cart'?2.54:kind==='cycle'?2.1:kind==='hitch'?.66:2.08;
 const v=p.d/2+1.56,d=.86;
 for(const side of [seed%2?1:-1,seed%2?-1:1]){
  const u=side*Math.min(p.w/2-w/2-.25,p.w*.31),x=p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle),z=p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle);
  const ring=clearanceRect(x,z,w,d,p.angle);
  if(!oldTownWalkways.clear(ring)||frontageGrid.at(x,z).some(r=>r!==p.ring&&clearancePolygonsOverlap(r,ring))||
     oldTownFittings.at(x,z).some(r=>clearancePolygonsOverlap(r,ring))||!ring.every(q=>pointInRing(...q,mapData.wall)))continue;
  oldTownFittings.add(ring,x-4,z-4,x+4,z+4);
  p.fitting={kind,u,v,side,ring};
  break;
 }
}
// Reserve the outer apron only after the larger merchant displays are placed.
for(const p of oldTownFrontages){
 const seed=p.lifeSeed;
 if(p.winery||p.business?.id==='B0FFH5S24N'||p.w<5.5)continue;
 if(!p.primary&&!['西大街','南大街','北大街','东大街','衙门街','城隍庙街'].includes(p.street)&&seed%7!==0)continue;
 const c=Math.cos(p.angle),s=Math.sin(p.angle);
 p.apronStones=[];
 for(const side of [-1,1]){
  if(side===p.fitting?.side||(side===1&&seed%3===0))continue;
  const u=side*(p.w/2-.66),v=p.d/2+1.5+(seed%5)*.055;
  const x=p.x+u*c+v*s,z=p.z-u*s+v*c,ring=clearanceRect(x,z,.65,.65,p.angle);
  if(!oldTownWalkways.clear(ring)||!ring.every(q=>pointInRing(...q,mapData.wall))||
     frontageGrid.at(x,z).some(r=>r!==p.ring&&clearancePolygonsOverlap(r,ring))||
     oldTownFittings.at(x,z).some(r=>clearancePolygonsOverlap(r,ring)))continue;
  oldTownFittings.add(ring,x-1,z-1,x+1,z+1);
  p.apronStones.push({u,v,ring,style:(seed>>>5)%3});
 }
}
for(const ring of oldTownDetailSites){const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);detailGrid.add(ring,Math.min(...xs)-40,Math.min(...zs)-40,Math.max(...xs)+40,Math.max(...zs)+40);}
export function oldTownDetailIntersects(ring){
 const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]),candidates=new Set();
 for(let x=Math.floor(Math.min(...xs)/64)*64;x<=Math.max(...xs);x+=64)for(let z=Math.floor(Math.min(...zs)/64)*64;z<=Math.max(...zs);z+=64)for(const r of detailGrid.at(x,z))candidates.add(r);
 return [...candidates].some(r=>clearancePolygonsOverlap(ring,r));
}
export function isOldTownDetailParcel(x,z,radius=0){
 return (radius<=39?detailGrid.at(x,z):oldTownDetailSites).some(r=>pointInRing(x,z,r)||segments([...r,r[0]]).some(e=>projectOnSegment([x,z],e).distance<radius+.6));
}
export const oldTownDetailStops=[
 {name:'西大街 · 票号街景',keywords:'西大街 日昇昌 日升昌 票号 木窗',address:'西大街 · 木构铺面、漆器陈列与票号院门',eye:[-510,2.1,-65],target:[-399,3.4,-87]},
 {name:'城隍庙街 · 庙前街景',keywords:'城隍庙街 红墙 绿瓦',address:'城隍庙街 · 院门、茶铺与庙前石板路',eye:[18,2.1,286],target:[114,3.1,270]},
 {name:'文庙街 · 花窗与书香院落',keywords:'文庙街 花窗 书院 院落',address:'文庙街 · 低矮木构、书卷陈列与浅色石板',eye:[254,2.1,490],target:[329,3.0,463]},
 {name:'照壁南街 · 生活院落',keywords:'照壁南街 照壁 院门 生活街景',address:'照壁南街 · 高低院墙、盆栽与生活小院',eye:[-402,2.1,604],target:[-418,3.0,518]},
 {name:'日昇昌 · 账房与窄院',keywords:'日昇昌 日升昌 账房 票号 窄院',address:'票号院内 · 木窗、账册与分段铺装，细节按照片近似',eye:[-401.545, 2.25, -70.37],target:[-395.795, 1.6, -66.253]},
 {name:'东大街 · 木构商铺与院门',keywords:'东大街 新街景 门面 清虚观',address:'东大街 · 木构、店铺陈列与院门细化',eye:[-140,2.1,-136.5],target:[-52,3.3,-152]},
 {name:'北大街 · 院门与生活街景',keywords:'北大街 新街景 北门 拱极门',address:'北大街 · 高低铺房、院门与布艺陈列',eye:[-481,2.1,-274],target:[-496,3.2,-361]},
 {name:'明清街 · 南大街',keywords:'明清一条街 南大街 木门面 灯笼',address:'普通段铺装按《中国大百科全书》记载的约5米街宽近似建模，店面退距待实测。',eye:[-171,1.85,254],target:[-192,3.4,165]},
 {name:'县衙 · 衙门街',keywords:'县衙 衙门街 县署',address:'县衙门前 · 灰瓦木构、石阶与沿街店面',eye:[-428,1.85,389],target:[-441,3.2,363]},
 {name:'武庙 · 书院街',keywords:'武庙 关帝庙 书院街 山门 实景',address:'书院街51号 · 从街面看武庙山门',eye:wuTempleView(0,2.25,61),target:wuTempleView(0,4,45)},
 {name:'武庙 · 献殿前轩',keywords:'武庙 关帝庙 实景 照片 献殿 戏台',address:'从院内看献殿、前轩与香炉 · 尺寸按照片估算',eye:wuTempleView(.6,2.8,18.7),target:wuTempleView(0,3.8,-6)},
];
for(const {business:b,frontage:p} of oldTownBusinessPlacements){
 if(p.winery){oldTownDetailStops.push(changshengStop);continue;}
 const at=(u,y,v)=>[p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle),y,p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle)];
 const address=b.facadePhoto?`${b.address} · 三开间木门面按高德地点实拍复原，尺寸估算`:`${b.address} · ${b.positionMethod==='address-interpolation'?'按门牌街段估位':b.evidence==='public-poi-archive'?'历史地图记录':'地图点位参考'}，门面近似`;
 oldTownDetailStops.push({name:b.name,keywords:`${b.name} ${b.address} 古城实店`,address,eye:at(0,2.05,p.d/2+7),target:at(0,2.6,p.d/2)});
}
for(const [name,coordinate] of [['北部街坊',[112.185,37.207]],['县衙西侧街坊',[112.182,37.202]],['东部街坊',[112.189,37.205]]]){
 const [x,z]=geographicToLocal(coordinate,'GCJ-02');
 oldTownDetailStops.push({name:`${name} · 院落补齐`,keywords:`${name} 空白区块 补齐建筑 新增院落`,address:'卫星图街坊形态参考 · 低矮院落近似补齐',eye:[x+75,135,z+150],target:[x,0,z]});
}

// A visitable example exposes the new courtyard details from the pedestrian axis.
const livingCourt=oldTownFrontages.filter(p=>p.street==='照壁南街'&&p.entranceType==='courtyard').sort((a,b)=>Math.hypot(a.x+402,a.z-604)-Math.hypot(b.x+402,b.z-604))[0];
if(livingCourt){
 const p=livingCourt,toWorld=(u,y,v)=>[p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle),y,p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle)];
 oldTownDetailStops.push({name:'照壁南街 · 小院近景',keywords:'照壁南街 院内 盆栽 水缸',address:'门内石板、花池、水缸与砖雕窗 · 细节近似',eye:toWorld(0,1.88,p.d/2+.63),target:toWorld((p.lifeSeed%2?1:-1)*1.25,1.53,-p.d/2+1)});
}

// Frame the nearby goods from the pedestrian side of the stall. Keep the
// camera bound to the generated frontage even when a map segment is revised.
oldTownDetailStops.push({id:'gutown-market',name:'南大街 · 街市望市楼',keywords:'明清街 古城 街市 金井楼',address:'沿青石板路北望市楼，两侧是摊车、布架与晋商店铺',eye:[-208.5,1.88,101],target:[-224.225,4.75,23.66]});
for(const [id,street,kind,near,title,desc] of [
 ['lacquer','西大街','lacquer',-497,'推光漆器','黑红漆盒、铜扣与描金边饰'],
 ['lane','海子街','cycle',-549,'青砖小巷','停靠的自行车、院门花窗与青砖门前地'],
 ['cart','南大街','cart',-217,'街边摊车','木轮花篷车与果篮'],
 ['silks','南大街','silks',-221,'彩布架','沿街挂布与镶边流苏'],
 ['tea','书院街','table',-417,'檐下茶桌','木桌、矮凳与陶壶茶盏'],
]){
 const p=oldTownFrontages.filter(p=>p.street===street&&p.fitting?.kind===kind&&(kind!=='cycle'||p.entranceType==='courtyard')).sort((a,b)=>Math.abs(a.x-near)-Math.abs(b.x-near))[0];
 if(!p)continue;
 const {u,v,side}=p.fitting,c=Math.cos(p.angle),s=Math.sin(p.angle);
 const view=(x,y,z)=>[p.x+x*c+z*s,y,p.z-x*s+z*c],lane=kind==='cycle';
 oldTownDetailStops.push({id:'gutown-'+id,name:street+' · '+title,keywords:'平遥古城 街景 '+desc,address:desc+' · 场景陈设为近似表现',
  eye:view(u+side*(lane?4.7:2.4),1.77,v+(lane?3.57:2.8)),target:view(u-side*(lane?2.6:.56),lane?1.67:1.28,v-.21)});
}
