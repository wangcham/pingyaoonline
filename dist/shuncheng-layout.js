import {shunchengBuildings, shunchengBuildingSource} from './shuncheng-buildings-data.js';
import {matchShunchengAddresses} from './shuncheng-addresses.js';
import {clearanceRect, clearancePolygonsOverlap, createRoadClearance} from './road-clearance.js';
import {makeGrid, createRingQuery} from './geography.js';
import {nearestShuncheng} from './west-road-layout.js';
import {mapData} from './map-data.js';
import {regionalClearanceRoads, regionalOpenGround} from './regional-survey.js';
import {westLinkOpenGround} from './west-link-survey.js';
import {southCityOpenGround} from './south-city-survey.js';
import {xiguanBuildings} from './xiguan-corridor-layout.js';
import {commercialPlots} from './west-district.js';
import {planWestFrontages} from './west-corridor.js';
import {tiansenSurvey, tiansenBuildings, tiansenNeighbours, siteToWorld, westSiteSurveys} from './west-sites-data.js';
import {xinhuaBookstoreSurvey} from './tiansen-life-data.js';
import {createWestBlockLayout} from './west-block-layout.js';
import {schoolImageryGround} from './west-block-data.js';
import {shunchengLandmarkRings} from './shuncheng.js';
import {schoolSiteIntersects} from './school-sites-data.js';
import {southLandmarkIntersects} from './south-landmark-data.js';
import {campusCommerceShops, campusCommerceInfill} from './campus-commerce-data.js';
import {campusNeighbourhoodData} from './campus-neighbourhood-data.js';

function shunchengRingArea(ring) {
  return Math.abs(ring.reduce((sum,p,i)=>{
    const q=ring[(i+1)%ring.length];
    return sum + p[0]*q[1] - q[0]*p[1];
  },0))/2;
}

// A single connected clipping boundary preserves a traceable outline. If a
// half-plane would split the roof into pieces, leave the conflict for review.
function shunchengClipSide(ring, distance) {
  const clipped=[];
  let crossings=0;
  for(let i=0;i<ring.length;i++) {
    const p=ring[i],q=ring[(i+1)%ring.length],a=distance(p),c=distance(q);
    if(a>=0)clipped.push(p);
    if((a>=0)!==(c>=0)){
      crossings++;
      const t=a/(a-c);
      clipped.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);
    }
  }
  return crossings<=2 && clipped.length>=3 ? clipped : null;
}

function shunchengRoadAdjusted(b, clearance) {
  let ring=b.ring;
  for(const {line,width} of clearance.conflicts(ring)) {
    if(b.holes?.length)return null;
    const [ax,az]=line.start, dx=(line.end[0]-ax)/line.length, dz=(line.end[1]-az)/line.length;
    const side=Math.sign((b.z-az)*dx-(b.x-ax)*dz);
    ring=shunchengClipSide(ring,([x,z])=>side*((z-az)*dx-(x-ax)*dz)-width/2-.4);
    if(!ring)return null;
  }
  if(ring===b.ring)return b;
  if(shunchengRingArea(ring)<.70*shunchengRingArea(b.ring)||!clearance.clear(ring))return null;
  return {...b,ring,roadAdjusted:true};
}

// Preserve the existing detailed model, including its shop doors. When only a
// corner touches that model, trim along the host wall and retain the rest of
// the individual roof instead of dropping the entire neighbouring building.
function shunchengTrimOwner(ring, owner, minimumArea) {
  let result=null, best=minimumArea;
  const boundary=owner.ring;
  const winding=Math.sign(boundary.reduce((sum,p,i)=>{
    const q=boundary[(i+1)%boundary.length];
    return sum+p[0]*q[1]-q[0]*p[1];
  },0));
  for(let i=0;i<boundary.length;i++){
    const p=boundary[i],q=boundary[(i+1)%boundary.length];
    const dx=q[0]-p[0],dz=q[1]-p[1],length=Math.hypot(dx,dz);
    if(length<.1)continue;
    const part=shunchengClipSide(ring,([x,z])=>winding*(dz*(x-p[0])-dx*(z-p[1]))/length-.45);
    if(!part)continue;
    const area=shunchengRingArea(part);
    if(area>best&&!clearancePolygonsOverlap(part,boundary)){result=part;best=area;}
  }
  return result;
}

// Esri World Imagery, 900 x 1520 export, north up, approximate 0.5 m/px.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.1653718794,37.177230327,112.1704471621,37.1840574919&bboxSR=4326&imageSR=3857&size=900,1520&format=jpg&f=image
// Split the long, low frontage roofs at visible changes and access gaps.
// Heights, bay divisions and facade uses are illustrative. No new POI names.
export function shunchengSouthRoofRows(){
  const rows=[];
  const traces=[
    [268,109,296,263,15,3,'west'],[321,320,358,525,16,4,'west'],
    [366,552,425,878,16,6,'west'],[469,257,518,504,13,5,'east'],
    [534,561,575,774,14,4,'east'],[578,777,590,851,14,2,'east'],
    [334,1090,364,1264,13,3,'west'],[500,1349,531,1487,17,3,'west'],
  ];
  for(const [i,[ax,az,bx,bz,width,count,side]] of traces.entries()){
    const angle=-Math.atan2(bz-az,bx-ax),w=Math.hypot(bx-ax,bz-az)*.5/count-.65;
    for(let j=0;j<count;j++){
      const t=(j+.5)/count,x=-1430+(ax+t*(bx-ax))*.5,z=2220+(az+t*(bz-az))*.5;
      rows.push({id:'shuncheng-esri-front-'+i+'-'+j,x,z,side,ring:clearanceRect(x,z,w,width*.5,angle),
        levels:i===5?1:2,buildingType:'commercial',roofColor:i===5?'#925952':'#878079',
        footprintEstimated:true,footprintSource:'Esri World Imagery roof interpretation',heightSource:'estimated-frontage-levels'});
    }
  }
  return rows;
}

let shunchengLayoutCache;
export function createShunchengLayout() {
  if(shunchengLayoutCache)return shunchengLayoutCache;
  // The school-neighbourhood pass attaches shop and apartment fronts to
  // stable west-interior IDs. Keep the exact two-house plot under each front.
  const hostIds=new Set([...campusNeighbourhoodData.facades,...campusCommerceShops,...campusCommerceInfill].map(p=>p.hostId));
  const westPlotsWithFacades=new Set();
  let westHouseNumber=0;
  for(const plot of createWestBlockLayout().plots){
    const count=plot.kind==='imagery'?1:2;
    for(let i=0;i<count;i++)if(hostIds.has(`west-interior-${++westHouseNumber}`))westPlotsWithFacades.add(plot);
  }
  const reserved=[
    ...shunchengLandmarkRings,
    ...commercialPlots.map(p=>({name:p.name,ring:clearanceRect(p.x,p.z,p.w,p.d)})),
    ...planWestFrontages().units.map(p=>({name:p.shop?.name??'下西关街沿街铺房',ring:clearanceRect(p.x,p.z,p.width,p.depth,p.yaw)})),
    ...createWestBlockLayout().plots.filter(p=>p.kind==='imagery'||westPlotsWithFacades.has(p)).map(p=>({name:p.name??(p.kind==='imagery'?'既有影像楼体':'已有住宅门面的宿主地块'),ring:clearanceRect(...p.world,p.w,p.d,p.angle)})),
    ...xiguanBuildings.map(p=>({name:p.name??p.zone,ring:p.ring})),
    ...[...tiansenBuildings,...tiansenNeighbours].map(p=>({name:'田森街区 · '+p.id,ring:clearanceRect(...siteToWorld(tiansenSurvey,p.u,p.v),p.w,p.d,tiansenSurvey.angle)})),
    {name:xinhuaBookstoreSurvey.name,ring:xinhuaBookstoreSurvey.boundary},
    ...westSiteSurveys.filter(p=>p!==tiansenSurvey).map(p=>({name:p.name,ring:p.boundary})),
    ...campusNeighbourhoodData.facades.map(p=>({name:'已核实的住宅立面',ring:p.hostRing})),
    ...[...campusCommerceShops,...campusCommerceInfill].flatMap(p=>[p.ring,p.apron].map(ring=>({name:p.name,ring}))),
  ].filter(p=>p.ring?.length>=3);
  const openGround=[...mapData.areas.map(p=>p[1]),...schoolImageryGround.map(p=>p.ring),
    ...[...regionalOpenGround,...westLinkOpenGround,...southCityOpenGround].filter(p=>p.id!=='liugen-east-green').map(p=>p.ring)];
  const roads=createRoadClearance([
    ...regionalClearanceRoads.map((r)=>['service',r[2]?.includes('顺城')?Math.max(9.8,r[1]):r[1],r[2],r[3]]),
  ]);
  const buildings=[],omitted=[];
  for(const original of [...shunchengBuildings,...shunchengSouthRoofRows()]) {
    let b=shunchengRoadAdjusted(original,roads);
    if(!b){omitted.push({id:original.id,reason:'road'});continue;}
    let owner=null;
    const minArea=.8*shunchengRingArea(original.ring);
    for(const model of reserved) {
      if(!clearancePolygonsOverlap(b.ring,model.ring))continue;
      const ring=b.holes?.length?null:shunchengTrimOwner(b.ring,model,minArea);
      if(!ring){owner=model;break;}
      b={...b,ring,adjustedFor:[...(b.adjustedFor??[]),model.name]};
    }
    let reason;
    if(owner)reason='existing-model';
    else if(schoolSiteIntersects(b.ring)||southLandmarkIntersects(b.ring))reason='existing-site';
    else if(openGround.some(r=>clearancePolygonsOverlap(b.ring,r)))reason='open-ground';
    else if(buildings.some(p=>clearancePolygonsOverlap(b.ring,p.ring)))reason='duplicate';
    if(reason)omitted.push({id:b.id,reason,owner:owner?.name});
    else buildings.push(b);
  }
  const byId=new Map(buildings.map(p=>[p.id,p]));
  // Include non-rendered candidates in the correspondence so their businesses
  // cannot be reassigned to an adjacent roof after resolving a collision.
  const addressesByBuilding=matchShunchengAddresses(shunchengBuildings.map(p=>byId.get(p.id)??p));
  for(const id of addressesByBuilding.keys())if(!byId.has(id))addressesByBuilding.delete(id);
  const grid=makeGrid(80);
  for(const b of buildings){
    const query=createRingQuery(b.ring);
    grid.add({...b,query},...query.bounds);
  }
  function intersects(ring) {
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    const candidates=new Set();
    for(let i=Math.floor(Math.min(...xs)/80);i<=Math.floor(Math.max(...xs)/80);i++)
      for(let j=Math.floor(Math.min(...zs)/80);j<=Math.floor(Math.max(...zs)/80);j++)
        for(const b of grid.at(i*80+1,j*80+1))candidates.add(b);
    return [...candidates].some(b=>clearancePolygonsOverlap(b.ring,ring));
  }
  function contains(x,z,pad=0){
    if(pad>0)return intersects(clearanceRect(x,z,pad*2,pad*2));
    return grid.at(x,z).some(b=>b.query.contains(x,z,0,true));
  }
  function surveyed(x,z){
    if(x< -1900||x> -830||z< -220||z>3890)return false;
    return nearestShuncheng([x,z]).distance<=shunchengBuildingSource.bandMeters;
  }
  return shunchengLayoutCache={buildings,omitted,addressesByBuilding,intersects,contains,surveyed,westPlotsWithFacades};
}
