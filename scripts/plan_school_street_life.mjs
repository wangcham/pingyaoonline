// Offline placement against an inventory exported with collectBuildingRecords(scene).
// Run with the project's Three.js loader and a path to the full-city inventory.
import fs from 'node:fs';
import {ShapeUtils,Vector2} from 'three';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {regionalClearanceRoads} from '../dist/regional-survey.js';
import {schoolStreetApproachRings} from '../dist/school-street-approaches.js';
import {schoolSites} from '../dist/school-sites-data.js';
import {schoolBoundary} from '../dist/pingyao-school-data.js';
import {campusCommerceShops,campusCommerceInfill} from '../dist/campus-commerce-data.js';
import {campusNeighbourhoodData as neighbourhood} from '../dist/campus-neighbourhood-data.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from '../dist/road-clearance.js';
import {segments,projectOnSegment,pointInRing} from '../dist/geography.js';
import {mapData} from '../dist/map-data.js';

const inventory=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const overlap=clearancePolygonsOverlap;
const fixtures=[],paving=[];
const sizes={tree:[1.45,1.25],hedge:[3.6,1.1],lamp:[.36,.36],'cycle-bay':[4.8,1.9],
 'curb-detail':[1.4,.45],board:[.70,.48],crate:[.95,.62],umbrella:[2,2],canopy:[2.6,2.2],
 'no-parking':[.68,.24],'cargo-trike':[3.2,1.5],'covered-car':[4.7,2.0]};
const roads=createRoadClearance(regionalClearanceRoads);
const retail=[...campusCommerceShops,...campusCommerceInfill];
const round=n=>Math.round(n*10000)/10000;
function local(x,z,angle,along,out){
 return [x+Math.cos(angle)*along+Math.sin(angle)*out,z-Math.sin(angle)*along+Math.cos(angle)*out];
}
function roadSample(line,x){
 const t=(x-line.start[0])/(line.end[0]-line.start[0]);
 return [x,line.start[1]+t*(line.end[1]-line.start[1])];
}
// Keep the portion of a shop forecourt outside a forbidden footprint. A
// passing driveway may take a corner of the paving without deleting the bay.
function splitPolygon(ring,distance){
 const inside=[],outside=[];
 for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length],da=distance(a),db=distance(b);
  (da>=0?inside:outside).push(a);
  if((da>=0)!==(db>=0)){
   const t=da/(da-db),cut=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
   inside.push(cut);outside.push(cut);
  }
 }
 return {inside,outside};
}
function cross(a,b,p){return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);}
function signedArea(ring){
 return ring.slice(1,-1).reduce((sum,p,i)=>sum+cross(ring[0],p,ring[i+2]),0)/2;
}
function subtractConvex(floor,obstacle){
 if(!overlap(floor,obstacle))return [floor];
 const outside=[],winding=Math.sign(signedArea(obstacle));
 let inside=floor;
 for(let i=0;i<obstacle.length&&inside.length>=3;i++){
  const a=obstacle[i],b=obstacle[(i+1)%obstacle.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(len<.001)continue;
  // A two-millimetre joint survives rounding the offline layout to four decimals.
  const parts=splitPolygon(inside,p=>winding*cross(a,b,p)/len+.002);
  if(parts.outside.length>=3&&Math.abs(signedArea(parts.outside))>.005)outside.push(parts.outside);
  inside=parts.inside;
 }
 return outside;
}
function convexFootprints(raw){
 const ring=raw.filter((p,i)=>i===0||Math.hypot(p[0]-raw[i-1][0],p[1]-raw[i-1][1])>.001);
 if(ring.length>2&&Math.hypot(ring[0][0]-ring.at(-1)[0],ring[0][1]-ring.at(-1)[1])<.001)ring.pop();
 if(ring.length<3)return [];
 const winding=Math.sign(signedArea(ring));
 if(ring.every((p,i)=>winding*cross(p,ring[(i+1)%ring.length],ring[(i+2)%ring.length])>=-.001))return [ring];
 return ShapeUtils.triangulateShape(ring.map(([x,z])=>new Vector2(x,z)),[]).map(face=>face.map(i=>ring[i]));
}
const referenceProps={
 B0JDYZ2SP9:['no-parking','hedge','cycle-bay'], B0J1UZ6VSD:['hedge','crate'], B0FFJ03M3Y:['canopy','crate','cycle-bay'],
 B0K6BKBDJ5:['umbrella','crate','cycle-bay'], B0FFHXN5TV:['covered-car','tree','cycle-bay'], B0FFFTRRKO:['hedge'], B0FFFYUFRG:['crate'],
 B0FFHJZ1MO:['cargo-trike','cycle-bay','cycle-bay','cycle-bay'],
};
for(const section of [
 {school:'pingyao',xmin:1730,xmax:2150,cz:129,gateX:1936},
 {school:'vocational',xmin:-780,xmax:-410,cz:2600,gateX:-604},
]){
 const {school,xmin,xmax,cz,gateX}=section;
 const isSouth=school==='pingyao';
 const inArea=([x,z],margin=0)=>x>xmin-margin&&x<xmax+margin&&Math.abs(z-cz)<110+margin;
 const nearbyRing=r=>r?.some(p=>inArea(p,65));
 const buildingRings=[...inventory.map(b=>b.ring??b.footprint??(b.w&&b.d?clearanceRect(b.x,b.z,b.w,b.d,b.angle):null)),...mapData.buildings.map(b=>b[2])].filter(nearbyRing);
 const occupied=[...buildingRings,schoolBoundary,schoolSites.find(s=>s.id==='vocational').boundary,...schoolStreetApproachRings];
 for(const p of [...neighbourhood.details,...neighbourhood.facades,...neighbourhood.links,...neighbourhood.lanes])if(nearbyRing(p.ring))occupied.push(p.ring);
 const nearbyShops=retail.filter(p=>inArea([p.x,p.z],5));
 for(const p of nearbyShops){occupied.push(p.apron);if(p.newBuilding)occupied.push(p.ring);}
 const walkways=neighbourhood.sidewalks.filter(p=>inArea([p.x,p.z],10));
 const noSolid=[...occupied,...walkways.map(p=>p.ring)];
 const mainRoads=citySurfaceRoads.filter(([type,,name,ps])=>(isSouth?name==='阳平线':type==='secondary')&&segments(ps).some(e=>projectOnSegment([gateX,cz],e).distance<65));
 const lines=mainRoads.flatMap(([,width,,ps])=>segments(ps).map(e=>({...e,width})));
 const otherRoads=createRoadClearance(citySurfaceRoads.filter(r=>!mainRoads.includes(r)).map(([type,w,n,p])=>[type,w+5,n,p]));
 const streetShops=[],fronts=[];
 for(const shop of nearbyShops){
  const line=lines.reduce((best,e)=>projectOnSegment([shop.x,shop.z],e).distance<projectOnSegment([shop.x,shop.z],best).distance?e:best);
  const projection=projectOnSegment([shop.x,shop.z],line),[rx,rz]=roadSample(line,shop.x);
  const front=(rx-shop.x)*Math.sin(shop.angle)+(rz-shop.z)*Math.cos(shop.angle);
  if(front<8||front>46||projection.distance>46)continue;
  streetShops.push(shop);
  // Maintain a direct pedestrian aisle from the actual rendered door to the sidewalk.
  const du=shop.facade?.door==='center'?0:shop.facade?.door==='left'?-shop.w*.29:shop.w*.29;
  const run=Math.max(2,projection.distance-line.width/2-2.6);
  noSolid.push(clearanceRect(...local(shop.x,shop.z,shop.angle,du,run/2),1.7,run,shop.angle));
  fronts.push({shop,line,distance:projection.distance});
 }
 // Only aligned storefronts on the same side of the street share the space
 // between narrow bays. Rear rows, intersections and long vacant lots stop it.
 const floorExclusions=[...buildingRings,schoolBoundary,schoolSites.find(s=>s.id==='vocational').boundary,
  ...schoolStreetApproachRings,...nearbyShops.map(p=>p.apron),...nearbyShops.filter(p=>p.newBuilding).map(p=>p.ring),
  ...walkways.map(p=>p.ring),...[...neighbourhood.links,...neighbourhood.lanes].filter(p=>nearbyRing(p.ring)).map(p=>p.ring),
 ].flatMap(convexFootprints);
 const streetFloors=[];
 for(const {shop,line,distance} of fronts.sort((a,b)=>a.distance-b.distance)){
  const half=shop.w*.5*Math.abs(Math.cos(shop.angle));
  const ends=[shop.x-half,shop.x+half];
  for(const [i,direction] of [-1,1].entries()){
   const next=fronts.filter(p=>direction*(p.shop.x-shop.x)>0&&Math.cos(shop.angle-p.shop.angle)>.99&&Math.abs(p.distance-distance)<1.5)
    .sort((a,b)=>Math.abs(a.shop.x-shop.x)-Math.abs(b.shop.x-shop.x))[0]?.shop;
   if(!next)continue;
   const facingEnd=next.x-direction*next.w*.5*Math.abs(Math.cos(next.angle));
   const gap=direction*(facingEnd-ends[i]);
   if(gap>0&&gap<8)ends[i]=(facingEnd+ends[i])/2;
  }
  const roadSlope=(line.end[1]-line.start[1])/(line.end[0]-line.start[0]);
  const side=Math.sign(shop.z-roadSample(line,shop.x)[1]);
  const wall=x=>[x,shop.z-(x-shop.x)*Math.tan(shop.angle)];
  const kerb=x=>{
   const [,wallZ]=wall(x),roadZ=roadSample(line,x)[1];
   const curbOffset=side*(line.width/2+.006)*Math.hypot(1,roadSlope);
   const projectedX=x+roadSlope*(wallZ-roadZ-curbOffset)/(1+roadSlope*roadSlope);
   return [projectedX,roadSample(line,projectedX)[1]+curbOffset];
  };
  const ring=[wall(ends[0]),wall(ends[1]),kerb(ends[1]),kerb(ends[0])];
  let pieces=[ring];
  const exclusions=[...roads.conflicts(ring).map(road=>road.ring),...floorExclusions,...streetFloors];
  for(const obstacle of exclusions){
   if(!overlap(ring,obstacle))continue;
   pieces=pieces.flatMap(piece=>subtractConvex(piece,obstacle));
  }
  for(const piece of pieces){
   if(Math.abs(signedArea(piece))<.015)continue;
   streetFloors.push(piece);paving.push({school,kind:isSouth?'concrete':'brick',ring:piece});
  }
 }
 function place(kind,x,z,angle,variant,shop){
  const [w,d]=sizes[kind],ring=clearanceRect(x,z,w,d,angle),buffer=clearanceRect(x,z,w,d,angle,.22);
  if(!roads.clear(buffer)||!otherRoads.clear(buffer)||noSolid.some(r=>overlap(buffer,r)))return false;
  if(kind==='tree'&&neighbourhood.details.some(p=>p.kind==='street-tree'&&Math.hypot(p.x-x,p.z-z)<6))return false;
  const y=paving.some(p=>pointInRing(x,z,p.ring)) ? .18 : .035;
  fixtures.push({school,kind,x,z,y,w,d,angle,variant,ring,...(shop?{shopId:shop.id}:{})});noSolid.push(buffer);
  return true;
 }
 // Shop-specific objects seen in the photographs take precedence over the rhythm along the road.
 for(const shop of streetShops){
  const kinds=referenceProps[shop.id]??[];
  for(const [index,kind] of kinds.entries()){
   const isVehicle=kind==='cargo-trike'||kind==='covered-car'||kind==='cycle-bay';
   const attempts=isVehicle?[8.5,6.3,10.5,4.2,12.4]:kind==='hedge'||kind==='no-parking'?[5.5,7.6,4,3]:[3.0,4.5,5.8,2.1];
   outer:for(const out of attempts)for(const f of [-.25,.26,-.40,.40,-.56,.56]){
    const [x,z]=local(shop.x,shop.z,shop.angle,f*shop.w,out);
    if(place(kind,x,z,shop.angle,index,shop))break outer;
   }
  }
 }
 // Only the outward two kerbs of the vocational school's divided street receive furniture.
 for(const side of [-1,1]){
  function roadside(x){
   const spans=lines.filter(e=>x>=Math.min(e.start[0],e.end[0])&&x<=Math.max(e.start[0],e.end[0]));
   if(!spans.length)return null;
   const edge=spans.sort((a,b)=>side*(roadSample(b,x)[1]-roadSample(a,x)[1]))[0];
   const [cx,cz]=roadSample(edge,x);
   const slope=(edge.end[1]-edge.start[1])/(edge.end[0]-edge.start[0]);
   return {cx,cz,angle:-Math.atan(slope),half:edge.width/2};
  }
  const pattern=isSouth?['hedge','tree','hedge','lamp','hedge','cycle-bay','tree']:['tree','cycle-bay','tree','lamp','tree','cycle-bay'];
  for(let x=xmin+(side<0?3:9),i=0;x<xmax;x+=(isSouth?8.7:11.1)+(i%4)*1.2,i++){
   const e=roadside(x);if(!e||Math.abs(x-gateX)<10)continue;
   const kind=pattern[(i+(side<0?0:2))%pattern.length];
   for(const offset of [4.4,5.7,7.6,3.95]){
    const [px,pz]=local(e.cx,e.cz,e.angle,0,side*(e.half+offset));
    const facing=e.angle+(side===1?Math.PI:0);
    if(place(kind,px,pz,facing,i))break;
   }
  }
  if(!isSouth){
   for(let x=xmin+2;x<xmax-4;x+=5){
    const e=roadside(x);if(!e)continue;
    const [px,pz]=local(e.cx,e.cz,e.angle,0,side*(e.half-.27));
    const ring=clearanceRect(px,pz,5/Math.cos(e.angle)-.015,.13,e.angle);
    if(otherRoads.clear(ring))paving.push({school,kind:'edge-line',ring});
   }
  }
 }
 for(const [i,shop] of streetShops.entries()){
  if(shop.contextOnly||referenceProps[shop.id]||i%3===1)continue;
  const kind=i%5===0?'cycle-bay':shop.role==='grocer'?'crate':shop.role==='food'||shop.role==='bakery'?'board':null;
  if(!kind)continue;
  for(const du of [-shop.w*.27,shop.w*.30,-shop.w*.40]){
   const [x,z]=local(shop.x,shop.z,shop.angle,du,kind==='cycle-bay'?5:2.2);
   if(place(kind,x,z,shop.angle,i,shop))break;
  }
 }
}
const compact=obj=>JSON.stringify(obj,(key,v)=>typeof v==='number'?round(v):v);
const rows=(name,list)=>'export const '+name+'=[\n'+list.map(p=>' '+compact(p)).join(',\n')+'\n];\n';
fs.writeFileSync('dist/school-street-layout.js','// Generated by scripts/plan_school_street_life.mjs. Fixture locations and sizes are approximate.\n'+rows('schoolStreetFixtures',fixtures)+rows('schoolStreetPaving',paving));
for(const id of ['pingyao','vocational'])console.log(id,[...fixtures,...paving].filter(p=>p.school===id).reduce((c,p)=>(c[p.kind]=(c[p.kind]??0)+1,c),{}));
