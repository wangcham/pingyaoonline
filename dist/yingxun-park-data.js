import {mapData} from './map-data.js';
import {isMoatCorridor} from './moat-data.js';
import {pointInRing,segments,projectOnSegment,createRingQuery,sample} from './geography.js';
import {westLinkImagePoint} from './west-link-survey.js';

const yingxunTrace=pixels=>pixels.map(p=>westLinkImagePoint('gate',...p));
const originalYingxunBoundary=yingxunTrace([[69,443],[96,390],[155,346],[218,321],[316,328],[392,295],[419,236],[476,221],[571,218],[612,204],[650,202],[666,213],[736,202],[801,253],[846,258],[925,226],[1028,200],[1210,166],[1240,375],[1185,394],[1050,419],[991,439],[820,476],[650,510],[491,544],[320,579],[106,618],[41,630]]);
const smallSouthTrace=pixels=>pixels.map(p=>westLinkImagePoint('smallSouth',...p));
// Extend the same park surface west to the actual street beside the southwest
// corner. One outline and one planting plan prevent overlapping grass/trees.
export const yingxunParkBoundary=[
  ...smallSouthTrace([[528,399],[572,381],[629,363],[684,344],[748,323],[792,314],[830,318],[862,342],[884,351],[915,347],[951,322],[978,290],[989,258],[998,234],[1005,214],[1018,191]]),
  ...originalYingxunBoundary.slice(2,26),
  ...smallSouthTrace([[1010,427],[800,465],[549,509]]),
];
export const smallSouthGateStop={name:'B02 小南门 · 城墙绿带',keywords:'小南门 南城墙 西南角 康宁路 绿化 B02',
  address:'小南门至西南角连续绿带 · 影像判读近似',eye:[-603,3.1,940],target:[-600,4,841]};
const yingxunBoundaryQuery=createRingQuery(yingxunParkBoundary);
export function isYingxunPark(x,z,radius=0){return yingxunBoundaryQuery.contains(x,z,radius);}
function parkCircle(u,v,r,n=64){return yingxunTrace(Array.from({length:n},(_,i)=>[u+Math.cos(i*2*Math.PI/n)*r,v+Math.sin(i*2*Math.PI/n)*r]));}
export const yingxunClearings=[
  {name:'城门前广场',ring:yingxunTrace([[568,221],[650,214],[738,203],[727,232],[686,258],[645,267],[604,250]])},
  {name:'东侧圆形广场',ring:parkCircle(1030,289,49)},
  {name:'西侧休憩广场',ring:parkCircle(308,422,22)},
  {name:'南侧圆形节点',ring:parkCircle(699,433,19)},
  {name:'小南门停车硬地',ring:smallSouthTrace([[1014,291],[1053,286],[1068,365],[1027,377]])},
];
export const yingxunPonds=mapData.areas.filter(([kind,ring])=>kind==='water'&&ring.some(p=>pointInRing(...p,yingxunParkBoundary))).map(([,ring])=>ring);
const yingxunClearingQueries=yingxunClearings.map(p=>createRingQuery(p.ring)),yingxunPondQueries=yingxunPonds.map(createRingQuery),yingxunWallQuery=createRingQuery(mapData.wall);
const yingxunBounds=[Math.min(...yingxunParkBoundary.map(p=>p[0])),Math.min(...yingxunParkBoundary.map(p=>p[1])),Math.max(...yingxunParkBoundary.map(p=>p[0])),Math.max(...yingxunParkBoundary.map(p=>p[1]))];
export const yingxunParkPaths=[...mapData.roads.map(([type,width,,points])=>({type,width,points})),...mapData.water.map(([width,points])=>({type:'water',width,points}))]
  .flatMap(({type,width,points})=>segments(points).map(line=>({line,width,type})))
  .filter(({line:{start:a,end:b},width})=>Math.max(a[0],b[0])+width>=yingxunBounds[0]&&Math.min(a[0],b[0])-width<=yingxunBounds[2]&&Math.max(a[1],b[1])+width>=yingxunBounds[1]&&Math.min(a[1],b[1])-width<=yingxunBounds[3]);
export function canPlantYingxun(x,z,clearance=3){
  if(isMoatCorridor(x,z,clearance))return false;
  if(!yingxunBoundaryQuery.contains(x,z)||yingxunWallQuery.contains(x,z))return false;
  if(yingxunClearingQueries.some(q=>q.contains(x,z,clearance)))return false;
  if(yingxunPondQueries.some(q=>q.contains(x,z,clearance)))return false;
  if(yingxunParkPaths.some(({line,width})=>projectOnSegment([x,z],line).distance<width/2+clearance))return false;
  // Keep the actual gate opening and its approach visible and walkable.
  if(Math.abs(x+71.5)<20&&z<720)return false;
  return !mapData.buildings.some(([, ,ring])=>pointInRing(x,z,ring));
}
let yingxunPlantingCache;
// OSM natural=tree_row ways, all version 1, in the 2026-12-09 /map snapshot.
// Positions are ordered line vertices in local metres, not individual trunks.
export const yingxunTreeRows=[
  [792911081,[[-48.9,740.7],[-28.5,848.6]]],
  [792911082,[[-9.6,844.5],[-30,736.9]]],
  [792911083,[[-32.8,737.7],[-30,736.9],[-28,736.2],[-20.3,733.8],[-2.5,723.4],[4.6,716.3],[10.8,710.1]]],
  [792911084,[[-32.8,737.7],[-12.5,845.1]]],
  [792911085,[[-51.9,741],[-31.6,849.1]]],
  [792911086,[[-111,725.6],[-101.2,732.1],[-92.9,736.2],[-84.4,739.5],[-71.7,742.1],[-62,742],[-51.9,741],[-48.9,740.7]]],
];
const yingxunRowSegments=yingxunTreeRows.flatMap(([,path])=>segments(path));
function withinYingxunRows(x,z){
  return yingxunRowSegments.some(line=>projectOnSegment([x,z],line).distance<8);
}

function planYingxunRows(){
  const trees=[];
  for(const [way,path] of yingxunTreeRows){
    // Sample parallel rows in the same direction with staggered trunks.
    const ordered=path.length===2&&path[0][1]>path[1][1]?[path[1],path[0]]:path;
    let station=way===792911084||way===792911085?5.4:1.8,from=0;
    for(const line of segments(ordered)){
      const end=from+line.length;
      for(;station<end;station+=7.2){
        const [x,z]=sample(line,(station-from)/line.length);
        if(!canPlantYingxun(x,z,3.2)||trees.some(p=>Math.hypot(x-p.x,z-p.z)<3.2))continue;
        const seed=10000+trees.length, height=5.8+(seed%7)*.19;
        trees.push({x,z,height,crown:4.3+(seed%5)*.17,base:.04,estimated:true,row:way,seed});
      }
      from=end;
    }
  }
  return trees;
}
export function planYingxunPlanting(){
  if(yingxunPlantingCache)return yingxunPlantingCache;
  const trees=[],shrubs=[],xs=yingxunParkBoundary.map(p=>p[0]),zs=yingxunParkBoundary.map(p=>p[1]);
  // Deterministic density approximation within image-observed green land only.
  // Trunks are not surveyed tree positions. No camera-dependent regeneration.
  for(let z=Math.min(...zs)+8;z<Math.max(...zs);z+=12.5)for(let x=Math.min(...xs)+8;x<Math.max(...xs);x+=12.5){
    const hash=(Math.imul(Math.round(x),73856093)^Math.imul(Math.round(z),19349663))>>>0;
    const px=x+(hash%11-5)*.65,pz=z+((hash>>>4)%11-5)*.65;
    if(!canPlantYingxun(px,pz,3.2))continue;
    trees.push({x:px,z:pz,height:8.6+hash%28/10,crown:9.4+hash%21/10,base:.04,estimated:true,seed:trees.length});
    if(hash%5===0&&canPlantYingxun(px+4,pz+3,2))shrubs.push({x:px+4,z:pz+3,width:2.3,height:.8});
  }
  const rowTrees=planYingxunRows();
  yingxunPlantingCache={trees:[...trees.filter(p=>!withinYingxunRows(p.x,p.z)),...rowTrees],
    shrubs:shrubs.filter(p=>!withinYingxunRows(p.x,p.z)),rowTrees};
  return yingxunPlantingCache;
}
