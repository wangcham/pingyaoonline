import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {campusCommerceShops} from '../dist/campus-commerce-data.js';
import {addCampusCommerce,campusCommerceStops} from '../dist/campus-commerce.js';
import {cityRegionAt} from '../dist/city-plan-data.js';
import {addRegionalDistricts} from '../dist/regional-districts.js';
import {isShuguangShop} from '../dist/shuguang-shopfronts.js';
import {createRoadClearance,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {citySurfaceRoads} from '../dist/city-extension.js';

test('Shuguang signed fronts occupy the photographed order and keep their stone approaches clear',()=>{
 const previous=globalThis.document,noop=()=>{},gradient=()=>({addColorStop:noop});
 const ctx=new Proxy({measureText:()=>({width:100}),createLinearGradient:gradient,createRadialGradient:gradient},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const shops=campusCommerceShops.filter(p=>isShuguangShop(p.id)).sort((a,b)=>b.x-a.x);
  const [tobacco,pipe,salon]=shops;
  assert.deepEqual(shops.map(p=>p.id),['B0LA6UBBAK','B0FFGN5990','B0L3FH63I0']);
  const roads=createRoadClearance(citySurfaceRoads);
  for(const [i,p] of shops.entries()){
   assert.equal(cityRegionAt(p.x,p.z),'C03');
   assert.equal(p.hostId,tobacco.hostId);
   assert.equal(p.newBuilding,false);
   assert.deepEqual(campusCommerceStops.find(s=>s.id==='campus-shop-'+p.id).target,[p.x,2.2,p.z]);
   assert.ok(roads.clear(p.apron),'street steps stay out of the carriageway');
   if(i){
    const left=shops[i-1],gap=Math.hypot(left.x-p.x,left.z-p.z)-(left.w+p.w)/2;
    assert.ok(gap>.005&&gap<.03);
    assert.equal(clearancePolygonsOverlap(left.apron,p.apron),false);
   }
  }
  const scene=new T.Scene(),commerce=addCampusCommerce(scene,shops),regions=addRegionalDistricts(scene,{progressive:true});
  const host=regions.groups.find(g=>g.config.layout().roofs.some(r=>r.id===tobacco.hostId));
  host.config.retailFrontages=shops;
  const camera={position:new T.Vector3(host.center[0],2,host.center[1])};
  for(let i=0;i<3000&&host.state!=='ready'&&host.state!=='failed';i++)regions.update(camera,i*16);
  assert.equal(host.state,'ready');scene.updateMatrixWorld(true);
  function local(p,u,y,v){
   const c=Math.cos(p.angle),s=Math.sin(p.angle);
   return new T.Vector3(p.x+u*c+v*s,p.base+y,p.z-u*s+v*c);
  }
  function front(p,u,y){
   const ray=new T.Raycaster(local(p,u,y,5),new T.Vector3(-Math.sin(p.angle),0,-Math.cos(p.angle)),0,6);
   const hit=ray.intersectObjects([commerce.root,host.root],true)[0];
   assert.ok(commerce.root.getObjectById(hit.object.id),'photo frontage is visible in front of the fully streamed host');
   return hit;
  }
  for(const night of [false,true]){
   commerce.setNight(night);host.detail.setNight(night);
   for(const p of shops){
    assert.ok(front(p,0,4.005).object.name.includes('实名门头'));
    assert.ok(front(p,p.w*.265,1.47).object.name.includes('glass'));
    assert.ok(Math.abs(front(p,-p.w*.462,2.30).distance-4.676)<.003);
   }
   assert.ok(front(pipe,0,3.16).distance<4.40,'raised roller shutter projects below pipe fascia');
   const lamp=front(salon,salon.w*.734/2+.22,1.57);
   assert.ok(lamp.distance<4.38,'barber pole stands proud of the eastern stone jamb');
  }
  for(const p of shops)for(const [v,h] of [[1.10,.135],[.71,.29]]){
   const ray=new T.Raycaster(local(p,0,1,v),new T.Vector3(0,-1,0),0,2);
   const top=ray.intersectObjects([commerce.root,host.root],true)[0].point.y;
   assert.ok(Math.abs(top-p.base-h)<.003);
  }
 }finally{if(previous)globalThis.document=previous;else delete globalThis.document;}
});
