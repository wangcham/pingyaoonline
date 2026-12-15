import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addCampusCommerce} from '../dist/campus-commerce.js';
import {campusCommerceShops} from '../dist/campus-commerce-data.js';
import {campusNeighbourhoodData} from '../dist/campus-neighbourhood-data.js';
import {addCampusNeighbourhood} from '../dist/campus-neighbourhood.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';
import {yiyuanStationeryWorld as world,yiyuanRetailIds,yiyuanAlleyLinks,yiyuanAlleyStops} from '../dist/yiyuan-stationery-row.js';
import {clearancePolygonsOverlap as overlap,clearanceRect} from '../dist/road-clearance.js';

test('职中东巷贯通原有两端，路缘与凯凯碗托入户畅通',()=>{
 const previous=globalThis.document;
 const context=new Proxy({measureText:()=>({width:84})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>context})};
 try{
  const scene=new T.Scene(),links=yiyuanAlleyLinks();
  const region=clearanceRect(...world(41,-1),14,46,.18);
  const lanes=campusNeighbourhoodData.lanes.filter(q=>overlap(q.ring,region));
  assert.equal(links.length,4);assert.equal(yiyuanAlleyStops.length,16);
  assert.ok(lanes.some(q=>overlap(q.ring,links[0].ring)));
  assert.ok(lanes.some(q=>overlap(q.ring,links.at(-1).ring)));
  const commerce=addCampusCommerce(scene,campusCommerceShops.filter(p=>yiyuanRetailIds.has(p.id)||p.id==='B0K3JLEDLH'));
  const street=addCampusNeighbourhood(scene,{lanes:lanes.concat(links),links:[],sidewalks:[],details:[],facades:[]});
  scene.updateMatrixWorld(true);
  const records=collectBuildingRecords(scene),{details,shops}=commerce.root.userData;
  const blocked=createAvatarClearance(records.map(p=>[p.ring,p.height,p.holes,p.holeHeights]),()=>0);
  const sample=createPavementSampler(scene,()=>0);
  for(const lane of [...lanes,...links]){
   for(const b of records)assert.ok(!overlap(lane.ring,b.ring),b.id);
   for(const shop of shops)assert.ok(!overlap(lane.ring,shop.apron),shop.name);
  }
  const p=shops.find(p=>p.id==='B0K3JLEDLH'),detail=details.find(d=>d.id===p.id);
  assert.ok(detail.walkIn&&detail.entryPhoto&&detail.estimatedInterior&&detail.doorWidth>1.6);
  const at=(u,v)=>[p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle),p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle)];
  function follow(points){
   let feet=.19;
   for(const [x,z] of points){
    const h=sample(x,z,feet);
    assert.ok(h>=.174&&Math.abs(h-feet)<.155,[x,z,h,feet].join());
    assert.ok(!sample.blocked(x,z,h),[x,z,'fixture'].join());
    for(const [a,b] of [[0,0],[.27,0],[-.27,0],[0,.27],[0,-.27]])assert.ok(!blocked(x+a,h+1,z+b));
    feet=h;
   }
  }
  for(const bias of [-.91,0,.91]){
   const route=[];
   for(let i=0;i<=380;i++){
    const v=-6+i*.05;
    const u=v< -3.224?41.018+Math.min(1,(-3.224-v)/2.118)*.992:41.018+Math.min(1,Math.max(0,v-6.86)/2.98)*.299;
    route.push(world(u+bias,v));
   }
   follow(route);follow(route.reverse());
  }
  for(const u of [-.34,0,.34])follow(Array.from({length:150},(_,i)=>at(u,1.31-i*.051)));
  const [x,z]=at(0,-4);assert.ok(blocked(x,4,z));
  const [tx,tz]=at(-2.172,-2.052);
  const bowl=new T.Raycaster(new T.Vector3(tx,2,tz),new T.Vector3(0,-1,0),0,1.4).intersectObject(scene,true)[0];
  assert.ok(bowl.point.y>1.29&&bowl.point.y<1.43);
  commerce.dispose();street.dispose();assert.equal(scene.children.length,0);
 }finally{if(previous)globalThis.document=previous;else delete globalThis.document;}
});
