import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addYiyuanStationeryRow,yiyuanStationeryWorld as world,yiyuanCourtStops} from '../dist/yiyuan-stationery-row.js';
import {campusCommerceInfill,campusCommerceShops} from '../dist/campus-commerce-data.js';
import {campusNeighbourhoodData as data} from '../dist/campus-neighbourhood-data.js';
import {addCampusNeighbourhood} from '../dist/campus-neighbourhood.js';
import {createPavementSampler} from '../dist/street-character.js';
import {createSouthCityLayout,southCityAlleys} from '../dist/south-city-survey.js';
import {buildingRoadClearance,createRoadClearance,clearanceRect,clearancePolygonsOverlap as overlap} from '../dist/road-clearance.js';

test('艺苑东街北院与三排住宅、巷道不重叠，两条入户路、楼间车道与后门横向可通行',()=>{
 const prev=globalThis.document;
 const ctx=new Proxy({measureText:()=>({width:84})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const area=clearanceRect(...world(90,-44),110,96,.18);
  const near=p=>p.ring&&overlap(p.ring,area);
  const scene=new T.Scene(),row=addYiyuanStationeryRow(scene);
  const {courts}=row.root.userData;
  const items=Object.fromEntries(['lanes','links','facades','sidewalks','details'].map(k=>[k,data[k].filter(near)]));
  const neighbourhood=addCampusNeighbourhood(scene,items);
  const housing=createSouthCityLayout().roofs.filter(near);
  const alleys=createRoadClearance(southCityAlleys.map(({width,points})=>['service',width,'巷',points]));
  assert.equal(housing.length,3);assert.equal(items.links.length,2);
  const occupied=[...Object.values(items).flat(),...housing,...row.records,...campusCommerceInfill.filter(near),...campusCommerceShops.filter(near)];
  // The district renderer opens the second of every four ground-floor bays.
  for(const b of housing)for(const side of [-1,1]){
   const bays=Math.round(b.w/3.8),c=Math.cos(b.angle),s=Math.sin(b.angle);
   for(let i=1;i<bays;i+=4){
    const u=side*((i+.5)/bays-.5)*b.w,v=side*(b.d/2+2.64);
    occupied.push({kind:b.id+' door '+i,ring:clearanceRect(b.x+u*c+v*s,b.z-u*s+v*c,2.018,5.23,b.angle)});
   }
  }
  for(const [i,p] of courts.entries()){
   const msg=[p.kind,p.u,p.v].join();
   assert.ok(alleys.clear(p.ring)&&buildingRoadClearance.clear(p.ring),msg);
   for(const b of [...occupied,...courts.slice(i+1)])assert.ok(!overlap(p.ring,b.ring),msg+' '+(b.id??b.kind));
  }
  for(const [key,count] of [['bed',31],['car',11],['charger',4],['laundry',4],['fitness',2],['chess',1],['bins',10]])
   assert.equal(courts.filter(p=>p.kind===key).length,count,key);
  scene.updateMatrixWorld(true);
  const sample=createPavementSampler(scene,()=>0);
  const route=(u,v,x,z)=>{
   const steps=Math.ceil(Math.hypot(x-u,z-v)*4);
   let last=.18;
   for(let i=0;i<=steps;i++){
    const a=u+(x-u)*i/steps,b=v+(z-v)*i/steps;
    const [wx,wz]=world(a,b),h=sample(wx,wz,last);
    assert.ok(h>.14&&Math.abs(h-last)<.122,[a,b,h,last].join());
    assert.ok(!sample.blocked(wx,wz,h),[a,b,'obstacle'].join());
    last=h;
   }
  };
  for(const d of [-.72,0,.72]){
   route(54.643+d,-82.631,54.643+d,-8.778);
   route(130.289+d,-14.931,130.289+d,-6.305);
   route(44.68,-9.934+d,63.89,-9.934+d);
   for(const v of [-77.937,-47.985,-16.831])route(47.154,v-.754+d,136.571,v+1.941+d);
   for(const v of [-33.139,-63.064])route(46.677,v-.997+d,69.714,v-.025+d);
  }
  assert.equal(yiyuanCourtStops.length,20);
  for(const {eye,name} of yiyuanCourtStops){
   const [x,,z]=eye;
   assert.ok(!sample.blocked(x,z,.18),name);
  }
  const [x,z]=world(60.721,-59.642);
  const result=new T.Raycaster(new T.Vector3(x,1.87,z),new T.Vector3(0,-1,0),0,1.1).intersectObject(scene,true);
  assert.ok(result[0].point.y>1.08&&result[0].point.y<1.1);
  neighbourhood.dispose();
 }finally{if(prev)globalThis.document=prev;else delete globalThis.document;}
});
