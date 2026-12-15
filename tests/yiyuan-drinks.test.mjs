import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addCampusCommerce,campusCommerceStops} from '../dist/campus-commerce.js';
import {yiyuanDrinkStops,yiyuanStationeryWorld as at} from '../dist/yiyuan-stationery-row.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';
import {clearancePolygonsOverlap,buildingRoadClearance} from '../dist/road-clearance.js';
import {schoolStreetFixtures} from '../dist/school-street-layout.js';

test('职中店按两张街景移到蓝色门头和建文画材之间，原位置保留超市东侧楼，取餐通道可达',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:96})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),commerce=addCampusCommerce(scene),{root}=commerce;
  scene.updateMatrixWorld(true);
  const id='B0H3X93IPN';
  const shop=root.userData.shops.find(p=>p.id===id);
  const details=root.userData.details.filter(p=>p.id===id);
  assert.equal(details.length,1);
  assert.ok(details[0].interiorPhoto&&details[0].walkIn&&details[0].goods===5);
  assert.equal(shop.newBuilding,false);
  assert.ok(Math.hypot(shop.x-shop.poiPosition[0],shop.z-shop.poiPosition[1])<18);
  const art=root.getObjectByName('艺苑东街 · 实拍门牌');
  assert.deepEqual(art.userData.panels.filter(p=>p.u<-7.33).map(p=>p.label),['熙品铺子','神话','蜜雪冰城','建文画材']);
  const stops=campusCommerceStops.filter(s=>s.id==='campus-shop-'+id);
  assert.equal(stops.length,1);assert.ok(Math.hypot(stops[0].target[0]-shop.x,stops[0].target[2]-shop.z)<.01);
  const buildings=collectBuildingRecords(root),east=buildings.find(p=>p.id==='campus-retail-chunlei-east-window');
  assert.ok(east&&buildingRoadClearance.clear(east.ring));
  assert.ok(!buildings.some(p=>p.id==='campus-retail-'+id));
  for(const p of [...buildings,...schoolStreetFixtures])if(p!==east)
   assert.equal(clearancePolygonsOverlap(p.ring,east.ring),false,p.id??p.kind);
  const pavement=createPavementSampler(scene,()=>0);
  const blocked=createAvatarClearance(buildings.map(p=>[p.ring,p.height,p.holes,p.holeHeights]),()=>0);
  function walk(x,z,u,v){
   let prev=.312;
   const n=Math.ceil(Math.hypot(x-u,z-v)*14);
   for(let i=0;i<=n;i++){
    const a=x+(u-x)*i/n,b=z+(v-z)*i/n,[wx,wz]=at(a,b),h=pavement(wx,wz,prev);
    assert.ok(h>.26&&Math.abs(h-prev)<.112,'paving '+[a,b,h,prev]);
    assert.ok(!pavement.blocked(wx,wz,h),'obstacle '+[a,b]);
    for(const [dx,dz] of [[0,0],[.27,0],[-.27,0],[0,.27],[0,-.27]])
     assert.ok(!blocked(wx+dx,h+1,wz+dz),'wall '+[a,b]);
    prev=h;
   }
  }
  for(const dx of [-.186,0,.186]){
   walk(-13.005+dx,9.426,-13.005+dx,-5.774);
   walk(-13.024+dx,-5.687,-12.174+dx,-5.845);
   walk(-27.283+dx,9.291,-27.283+dx,7.997);
  }
  for(const [x,z] of [[-14.213,-2.392],[-13.411,-6.849],[-12.234,-.458]]){
   const [wx,wz]=at(x,z);assert.ok(pavement.blocked(wx,wz,.38)||blocked(wx,1.38,wz),[x,z].join());
  }
  assert.equal(yiyuanDrinkStops.length,16);
  for(const stop of yiyuanDrinkStops){
   const [x,y,z]=stop.eye;
   assert.ok(campusCommerceStops.includes(stop));
   if(y<4)assert.ok(!pavement.blocked(x,z,.38)&&!blocked(x,y,z),stop.name);
  }
  const [wx,wz]=at(-13.005,2.33),[tx,tz]=at(-13.005,-6.33);
  const ray=new T.Raycaster(new T.Vector3(wx,1.288,wz),new T.Vector3(tx-wx,0,tz-wz).normalize(),.02,11);
  const hit=ray.intersectObject(root,true)[0];
  assert.ok(hit.distance>8.75&&hit.distance<9.1,'red counter visible through the door');
  commerce.dispose();
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
