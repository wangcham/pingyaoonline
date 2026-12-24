import assert from 'node:assert/strict';
import * as T from 'three';
import {schoolSites,schoolWorld,schoolSiteStops,schoolClearance} from '../dist/school-sites-data.js';
import {townStreetAxis,townShopPlots} from '../dist/town-school-data.js';
import {addSchoolSite} from '../dist/school-sites.js';
import {clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {cityExperienceBounds} from '../dist/city-extension.js';
import {geographicToLocal} from '../dist/landmarks/coordinates.js';
import {readFileSync} from 'node:fs';

const ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const evidence=JSON.parse(readFileSync(new URL('../data/town-school-pois.json',import.meta.url))).schools;
const [west,north,east,south]=cityExperienceBounds;
for(const id of ['ninggu','yuebi']){
 const site=schoolSites.find(s=>s.id===id),scene=new T.Scene(),controller=addSchoolSite(scene,site);
 const root=controller.root,{townStreet:street,townVillage:village,schoolDetails, campusRefinement}=root.userData;
 assert.equal(site.rejected.length,0);
 const [gu,gv]=site.gate,worldGate=schoolWorld(site,gu,gv);
 const entrance=geographicToLocal(evidence[id].anchor.split(',').map(Number),'GCJ-02');
 assert.ok(Math.hypot(...entrance.map((v,i)=>v-worldGate[i]))<15,'the doorway stays near the POI entrance, on the land side of the road');
 const feature=id==='ninggu'?'ninggu-four-arches':'yuebi-five-bay-school-crest';
 assert.ok(campusRefinement.features.some(p=>p.kind===feature));
 assert.ok(village.yards>10&&village.fields>20);
 assert.equal(street.shops.length,townShopPlots(site).length,'search stops must all have physical storefronts');
 assert.equal(street.stops.length,1);
 assert.ok(street.lamps.length>10&&street.trees.length>20&&street.scooters.length>=20);
 assert.equal(controller.streetLights.length,street.lamps.length);
 for(const [u,v] of street.lamps){
  const [x,z]=schoolWorld(site,u,v);
  assert.ok(controller.streetLights.some(p=>Math.abs(Math.hypot(p.x-x,p.z-z)-.73)<.001));
 }
 const stops=schoolSiteStops.filter(s=>s.name.startsWith(site.name+' · '));
 for(const {eye:[x,y,z],target} of stops){
  assert.ok(x>west&&x<east&&z>north&&z<south&&y>1.6);
  assert.ok(target.every(Number.isFinite));
 }
 const occupied=site.buildings.map(b=>clearanceRect(b.u,b.v,b.w,b.d));
 const names=evidence[id].nearby.map(p=>p.name);
 for(const p of street.shops){
  const r=clearanceRect(p.u,p.v,p.w,p.d);
  assert.ok(!occupied.some(other=>clearancePolygonsOverlap(other,r)),p.id+' storefront collision');
  assert.ok(schoolClearance.clear(r.map(q=>schoolWorld(site,...q))));
  assert.ok(r.every(([u,v])=>Math.abs(v-townStreetAxis(id,u))>(id==='ninggu'?6.3:4.5)));
  occupied.push(r);
  if(p.name){
   for(const name of p.name.split(' · '))assert.ok(names.some(n=>n.includes(name)),name+' must have a source');
   assert.ok(stops.some(stop=>stop.name.endsWith(' · '+p.name)));
   assert.ok(root.getObjectByName(site.name+'沿街 · '+p.name));
  }
 }
 assert.ok(schoolDetails.sports.every(p=>p.kind==='open-ground'));
 scene.updateMatrixWorld(true);
 for(const offset of [-5,-2,0,2,5]){
  const at=v=>root.localToWorld(new T.Vector3(gu+offset,1.5,v));
  const start=at(townStreetAxis(id,gu)),end=at(gv-15);
  const ray=new T.Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end));
  assert.equal(ray.intersectObject(root,true).length,0,id+' lane obstructed at '+offset);
 }
 const sign=root.getObjectByName(street.stops[0].stop+'站牌');
 controller.setNight(true);assert.ok(sign.material.emissiveIntensity>0);
 controller.setNight(false);assert.equal(sign.material.emissiveIntensity,0);
 console.log(site.name,street.shops.length,'处门面',street.shops.filter(p=>p.name).length,'处实名',village.yards,'处院落');
 controller.dispose();assert.equal(scene.children.length,0);
}
