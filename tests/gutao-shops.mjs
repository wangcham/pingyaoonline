import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {schoolSites,schoolClearance,schoolWorld} from '../dist/school-sites-data.js';
import {gutaoShops} from '../dist/gutao-shops-data.js';
import {addSchoolSite} from '../dist/school-sites.js';
import {clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';
const noop=()=>{},ctx=new Proxy({},{get:()=>noop});globalThis.document={createElement:()=>({getContext:()=>ctx})};
const pois=JSON.parse(readFileSync(new URL('../data/gutao-shop-pois.json',import.meta.url))).pois;
const adjacent=JSON.parse(readFileSync(new URL('../data/jinglin-context-pois.json',import.meta.url))).flatMap(group=>group.pois??[]);
const scene=new T.Scene(),survey=schoolSites.find(s=>s.id==='gutao'),site=addSchoolSite(scene,survey),d=site.root.userData.gutaoShops;
assert.equal(d.named.length,gutaoShops.length);assert.equal(new Set(d.named.map(p=>p.id)).size,gutaoShops.length);
for(const shop of d.named){
 const source=pois.find(p=>p.id===shop.id)??adjacent.find(p=>p.id===shop.id);assert.ok(source,'every named sign has a returned POI');
 assert.deepEqual(shop.coordinate,source.location.split(',').map(Number));assert.equal(shop.address,source.address);
 const building=survey.buildings.find(p=>p.id===shop.building);assert.ok(shop.u-shop.w/2>=building.u-building.w/2&&shop.u+shop.w/2<=building.u+building.w/2,'sign stays on its host facade');
}
const ground=d.named.filter(p=>!p.upper||p.streetEntrance);
for(let i=0;i<ground.length;i++)for(let j=i+1;j<ground.length;j++)if(ground[i].building===ground[j].building)assert.ok(Math.abs(ground[i].u-ground[j].u)>(ground[i].w+ground[j].w)/2,'ground-floor tenants do not occupy the same bay');
const gate=clearanceRect(...survey.gate,14,45);for(const b of survey.buildings.filter(p=>p.type==='commercial'))assert.ok(!clearancePolygonsOverlap(gate,clearanceRect(b.u,b.v,b.w,b.d)),'extended retail keeps the school gate open');
scene.updateMatrixWorld(true);
for(const shop of d.named){
 const label=site.root.getObjectByName(`古陶商铺门头-${shop.id}`),start=label.position.clone().add(new T.Vector3(0,0,3)),end=label.position.clone();site.root.localToWorld(start);site.root.localToWorld(end);
 const ray=new T.Raycaster(start,end.clone().sub(start).normalize(),0,3.1);
 assert.equal(ray.intersectObject(site.root,true)[0]?.object,label,`${shop.name}: fascia or geometry hides the name`);
 if(!shop.upper||shop.streetEntrance){
  const eye=site.root.localToWorld(new T.Vector3(shop.door,1.72,shop.front+3.7)),target=site.root.localToWorld(new T.Vector3(shop.door,1.72,shop.front+.85));
  const doorRay=new T.Raycaster(eye,target.clone().sub(eye).normalize(),0,eye.distanceTo(target));assert.equal(doorRay.intersectObject(site.root,true).length,0,`${shop.name}: street display blocks its door`);
 }
}
const lane=d.alley;
const hall=d.named.find(s=>s.id==='B0MBKZPP9N'),art=d.named.find(s=>s.id==='B0IGCS9ULP');
assert.ok(hall.upper&&hall.signHeight>6&&hall.u-hall.w/2>=lane.right);
assert.ok(art.u+art.w/2<lane.left&&art.building!==hall.building);
assert.equal(lane.trees.length,3);
for(const offset of [-1.6,0,1.6]){
 const eye=site.root.localToWorld(new T.Vector3(lane.center+offset,1.71,81));
 const end=site.root.localToWorld(new T.Vector3(lane.center+offset,1.71,54));
 const ray=new T.Raycaster(eye,end.clone().sub(eye).normalize(),0,eye.distanceTo(end));
 assert.equal(ray.intersectObject(site.root,true).length,0,'lane beside the chess room must be open to the street');
}
assert.equal(d.scooters.length,16);
assert.deepEqual([d.eastGarden.trees.length,d.eastGarden.bins.length,d.eastGarden.benches.length],[12,2,4]);
for(const [u,v] of [...d.eastGarden.trees,...d.eastGarden.bins,...d.eastGarden.benches]){
 const ring=clearanceRect(u,v,2.5,2.5);
 assert.ok(schoolClearance.clear(ring.map(p=>schoolWorld(survey,...p))));
 for(const b of survey.buildings)assert.ok(!clearancePolygonsOverlap(ring,clearanceRect(b.u,b.v,b.w,b.d)));
}
const clinic=d.named.find(s=>s.id==='B0MAU1UW7H'),neighbour=d.anonymous.find(s=>s.photoFrom==='B0K3MZSSAW');
assert.equal(clinic.eaveCount,3);
assert.equal(clinic.doors.length,2);
assert.ok(neighbour&&neighbour.u+neighbour.w/2<clinic.u-clinic.w/2);
assert.ok(neighbour.rack-neighbour.door>1.5,'towel rack must stay away from the entrance');
for(const door of [...clinic.doors,neighbour.door]){
 const eye=site.root.localToWorld(new T.Vector3(door,1.7,clinic.front+5));
 const end=site.root.localToWorld(new T.Vector3(door,1.7,clinic.front+.7));
 const ray=new T.Raycaster(eye,end.clone().sub(eye).normalize(),0,eye.distanceTo(end));
 assert.equal(ray.intersectObject(site.root,true).length,0,'both doors and the adjacent shop stay clear of fixtures');
 assert.ok(d.scooters.every(s=>Math.abs(s.u-door)>1));
}
const row=['B0LKZADXGY','B0MAJC35C7','B0K3MZSSAW'].map(id=>d.named.find(s=>s.id===id));
for(let i=1;i<row.length;i++)assert.ok(Math.abs(row[i].u-row[i-1].u-(row[i].w+row[i-1].w)/2)<.35,'adjacent shops must match the shared street photograph');
for(const bike of d.scooters)for(const shop of ground.filter(p=>p.building==='gutao-retail-east'))
 assert.ok(Math.abs(bike.u-shop.door)>1,'parked scooters must leave a clear door approach');
const glasses=d.named.find(p=>p.id==='B0H1JHPQU3'),tiles=d.named.find(p=>p.id==='B0H3AUCZZG');
assert.ok(tiles.u-tiles.w/2-glasses.u-glasses.w/2<.5,'Fukang directly adjoins the ceramic showroom in the shared photo');
assert.equal(tiles.u,d.named.find(p=>p.id==='B0H09UKBT3').u,'upper GOLDME and ground floor Ourlife share a bay');
for(const id of ['B0FFIZ8I8B','B0FFL2D7O8','B0H3AUCZZG','B0LKZADXGY','B0K3MZSSAW','B0MAU1UW7H']){
 const q=d.named.find(shop=>shop.id===id);
 assert.equal(q.recess,4.6);
 for(const door of q.doors??[q.door]){
  const eye=site.root.localToWorld(new T.Vector3(door,1.9,q.front+1.9));
  const inside=site.root.localToWorld(new T.Vector3(door,1.9,q.front-1.9));
  const ray=new T.Raycaster(eye,inside.clone().sub(eye).normalize(),0,eye.distanceTo(inside));
  assert.equal(ray.intersectObject(site.root,true).length,0,'front wall must be cut away at '+q.name);
  ray.far=8;
  assert.ok(ray.intersectObject(site.root,true).length>0,'a fitted back wall must close '+q.name);
 }
}
site.setNight(true);assert.ok(d.named.every(p=>site.root.getObjectByName(`古陶商铺门头-${p.id}`).material.emissiveIntensity>0));site.setNight(false);
assert.ok(!site.root.userData.schoolDetails.enclosures.some(p=>p.parcel===2),'open shopping row must not be fenced off as housing');
site.dispose();assert.equal(scene.children.length,0);
console.log(JSON.stringify({poiCandidates:pois.length,namedSigns:d.named.length,groundFloorShops:ground.length,unnamedBays:d.anonymous.length,checks:'source mapping, bay overlap, visible fascia, unblocked door approaches, open retail frontage, night state and disposal'}));
