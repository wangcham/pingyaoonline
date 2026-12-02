import './boot.mjs';
import assert from 'node:assert/strict';
import {Raycaster,Vector3} from 'three';
import {campusCommerceShops,campusCommerceInfill} from '../dist/campus-commerce-data.js';
import {campusNeighbourhoodData} from '../dist/campus-neighbourhood-data.js';
import {clearancePolygonsOverlap,createRoadClearance} from '../dist/road-clearance.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {pointInRing,projectOnSegment} from '../dist/geography.js';
import {schoolStreetApproachRings} from '../dist/school-street-approaches.js';
import {schoolStreetFixtures,schoolStreetPaving} from '../dist/school-street-layout.js';
import {schoolStreetViews} from '../dist/school-street-views.js';
import {westGroundHeight} from '../dist/west-terrain.js';

const scene=testRenderer.scene;
const root=scene.getObjectByName('校门外沿街生活与铺装');
assert.ok(root,'both street scenes must load in the complete game');
const roads=createRoadClearance(citySurfaceRoads);
const shops=[...campusCommerceShops,...campusCommerceInfill];
const shopById=new Map(shops.map(shop=>[shop.id,shop]));
const details=scene.getObjectByName('校园周边实名商铺').userData.details;
const neighbourhood=campusNeighbourhoodData;
const routes=[...schoolStreetApproachRings,...neighbourhood.sidewalks.map(p=>p.ring),...neighbourhood.links.map(p=>p.ring)];

function ringCentre(ring){
  return ring.reduce(([x,z],p)=>[x+p[0]/ring.length,z+p[1]/ring.length],[0,0]);
}
for(const item of [...schoolStreetFixtures,...schoolStreetPaving]){
  const label=item.school+' '+item.kind;
  assert.ok(item.ring.length>=3&&item.ring.every(([x,z])=>Number.isFinite(x)&&Number.isFinite(z)),label+' has an invalid footprint');
  if(item.kind!=='edge-line'){
    assert.ok(roads.clear(item.ring),label+' occupies a mapped roadway');
  }else{
    const middle=ringCentre(item.ring);
    const atEdge=roads.conflicts(item.ring).some(({line,width})=>
      Math.abs(projectOnSegment(middle,line).distance-width/2)<.8);
    assert.ok(atEdge,label+' paint strays from the roadway edge');
  }
  assert.ok(!shops.some(shop=>clearancePolygonsOverlap(item.ring,shop.apron)),label+' overlaps a shop entrance');
  assert.ok(!schoolStreetApproachRings.some(ring=>clearancePolygonsOverlap(item.ring,ring)),label+' overlaps a school approach');
}
for(const [i,fixture] of schoolStreetFixtures.entries()){
  assert.ok(!routes.some(ring=>clearancePolygonsOverlap(fixture.ring,ring)),fixture.kind+' blocks a pedestrian route');
  assert.ok(!schoolStreetFixtures.slice(i+1).some(p=>clearancePolygonsOverlap(p.ring,fixture.ring)),fixture.kind+' intersects another fixture');
}
for(const [shopId,kind] of [
  ['B0FFJ03M3Y','canopy'],['B0FFHXN5TV','covered-car'],['B0FFHJZ1MO','cargo-trike'],
]){
  assert.ok(schoolStreetFixtures.some(p=>p.shopId===shopId&&p.kind===kind),shopId+' is missing its '+kind);
}
// Walk parallel to the storefronts between two photographed shops. Side lanes
// already have their own surface, and should not leave a stretch of bare earth.
for(const [startId,endId,floor] of [
  ['B0H3X93IPN','B0K3JLEDLH','brick'],
  ['B0JDYZ2SP9','B0FFFYUFRG','concrete'],
]){
  const a=shopById.get(startId),b=shopById.get(endId);
  const paved=[...schoolStreetPaving.filter(p=>p.kind===floor),...neighbourhood.lanes,
    ...neighbourhood.links,...neighbourhood.sidewalks].map(p=>p.ring);
  const length=Math.hypot(b.x-a.x,b.z-a.z);
  for(const offset of [3,5,7]){
    let gap=0;
    for(let metres=0;metres<length;metres+=.25){
      const t=metres/length;
      const x=a.x+t*(b.x-a.x)+Math.sin(a.angle)*offset,z=a.z+t*(b.z-a.z)+Math.cos(a.angle)*offset;
      gap=paved.some(r=>pointInRing(x,z,r))?0:gap+.25;
      assert.ok(gap<.75,floor+' is interrupted between adjacent storefronts');
    }
  }
}

function rayBetween(start,end,object){
  const direction=end.clone().sub(start);
  return new Raycaster(start,direction.clone().normalize(),0,direction.length()).intersectObject(object,true);
}
function groundPoint([x,z],height){
  return new Vector3(x,westGroundHeight(x,z)+height,z);
}
function interpolate(a,b,t){
  return a.map((value,i)=>value+t*(b[i]-value));
}

const player=scene.getObjectByName('街景玩家角色');
if(player.visible)window.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code:'KeyP'}));
const get=id=>document.getElementById(id);
for(const [i,spec] of [
  {school:'pingyao',area:'south',name:'平遥中学南门 · 平南路街景',floor:'concrete',anchor:'B0JDYZ2SP9',kind:'no-parking'},
  {school:'vocational',area:'vocational',name:'职业中学 · 艺苑街街景',floor:'brick',anchor:'B0K6BKBDJ5',kind:'umbrella'},
].entries()){
  const view=schoolStreetViews.find(v=>v.area===spec.area);
  assert.equal(view?.name,spec.name);
  get('minimap-streets').click();
  assert.ok(get('street-dialog').open);
  get('street-query').value=spec.name;
  get('street-query').dispatchEvent(new Event('input'));
  const result=get('street-results').children.find(row=>row.children[0].textContent===spec.name);
  assert.ok(result,spec.name+' must be searchable by its full name');
  result.click();
  testRenderer.frame(performance.now()+10_000+i*100);
  const camera=testRenderer.camera;
  assert.ok(camera.position.distanceTo(groundPoint([view.eye[0],view.eye[2]],view.eye[1]))<.05,'search lands at the pedestrian view');
  scene.updateMatrixWorld(true);
  const group=root.children.find(child=>child.userData.school===spec.school);
  assert.ok(group?.getObjectByName('卫星判读地表-'+spec.floor)?.isMesh,spec.name+' has its photographed pavement type');
  const worldMeshes=[];
  scene.traverseVisible(o=>{if(o.isMesh&&o.material.visible!==false)worldMeshes.push(o);});
  for(const kind of new Set(schoolStreetPaving.filter(p=>p.school===spec.school).map(p=>p.kind))){
    const candidates=schoolStreetPaving.filter(p=>p.school===spec.school&&p.kind===kind);
    const mesh=group.getObjectByName('卫星判读地表-'+kind);
    // An old ground mesh can cover new paving. Sample separated locations,
    // allowing an occasional piece of street furniture above the pavement.
    const samples=[candidates[0],candidates[Math.floor(candidates.length/2)],candidates.at(-1)];
    const exposed=samples.some(({ring})=>{
      const probe=new Raycaster(groundPoint(ringCentre(ring),.65),new Vector3(0,-1,0),0,1);
      return probe.intersectObjects(worldMeshes,false)[0]?.object===mesh;
    });
    assert.ok(exposed,spec.name+' has no exposed '+kind+' surface at the sampled locations');
  }
  const furniture=group.getObjectByName('平南路沿街设施');
  let visible=0;
  furniture.traverseVisible(o=>{if(o.isMesh)visible++;});
  assert.ok(visible>0,spec.name+' must show actual furniture when selected');
  const local=schoolStreetFixtures.filter(p=>p.school===spec.school);
  assert.ok(local.some(p=>p.shopId===spec.anchor&&p.kind===spec.kind),spec.name+' is missing its photograph-specific furnishing');
  // Trace through the actual meshes as well as the declared plan footprints:
  // overhanging props can protrude beyond an otherwise unobstructed rectangle.
  for(const id of new Set(local.map(f=>f.shopId).filter(Boolean))){
    const shop=shopById.get(id),door=details.find(p=>p.id===id)?.doorCenter;
    assert.ok(shop&&door,'photo-anchored prop has a real shop and rendered doorway');
    const outward=new Vector3(Math.sin(shop.angle),0,Math.cos(shop.angle));
    const base=new Vector3(...door);
    base.y=shop.base+1.45;
    const start=base.clone().addScaledVector(outward,.65),end=base.clone().addScaledVector(outward,2.3);
    assert.equal(rayBetween(start,end,furniture).length,0,shop.name+' has an obstructed storefront');
  }
  const [left,right,endRight,endLeft]=schoolStreetApproachRings[i];
  for(const t of [.2,.5,.8]){
    const start=groundPoint(interpolate(left,right,t),1.5),end=groundPoint(interpolate(endLeft,endRight,t),1.5);
    assert.equal(rayBetween(start,end,furniture).length,0,spec.name+' gate approach is obstructed');
  }
}
console.log('Both school streets passed full-game search, photographed features, road clearance, shop door and gate checks.');
