import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {yiyuanStationeryWorld as at,yiyuanMarketStops,addYiyuanStationeryRow} from '../dist/yiyuan-stationery-row.js';
import {campusCommerceStops} from '../dist/campus-commerce.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';

test('易得独立，一三五超市与美术用品双门相通，中岛东侧和后排可以绕行',()=>{
 const prior=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),row=addYiyuanStationeryRow(scene);
  scene.updateMatrixWorld(true);
  const shop=row.details.get('B0FFMCSKI3'),market=row.details.get('B0FFH6GBNZ');
  const counts=row.root.userData.marketCounts;
  assert.ok(shop.walkIn&&market.walkIn&&shop.goods>150&&market.goods>350);
  assert.equal(shop.goods,counts.shop);
  assert.equal(market.goods,counts.market+counts.art);
  for(const p of [shop,market]){
   const stops=campusCommerceStops.filter(s=>s.id==='campus-shop-'+p.id);
   assert.equal(stops.length,1);
   const [x,,z]=p.doorCenter;
   assert.ok(Math.hypot(stops[0].target[0]-x,stops[0].target[2]-z)<.22);
  }
  const blocked=createAvatarClearance(row.records.map(r=>[r.ring,r.height,r.holes,r.holeHeights]),()=>0);
  const pavement=createPavementSampler(scene,()=>0);
  function walk(path,offset){
   let prev=.359;
   for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],n=Math.ceil(Math.hypot(x-u,z-v)*16);
    for(let j=0;j<=n;j++){
     const a=x+(u-x)*j/n+offset,b=z+(v-z)*j/n;
     const [wx,wz]=at(a,b),h=pavement(wx,wz,prev);
     assert.ok(h>.29&&Math.abs(h-prev)<.131,'step '+[a,b,h,prev]);
     assert.ok(!pavement.blocked(wx,wz,h),'rack '+[a,b]);
     for(const [dx,dz] of [[0,0],[.27,0],[-.27,0],[0,.27],[0,-.27]])
      assert.ok(!blocked(wx+dx,h+1,wz+dz),'wall '+[a,b]);
     prev=h;
    }
   }
  }
  for(const dx of [-.085,0,.085]){
   walk([[10.305,8.51],[10.305,-8.932]],dx);
   walk([[14.015,8.51],[14.015,-8.61],[18.237,-8.61],[18.237,-3.105],
    [16.587,-3.105],[16.587,-8.58],[14.306,-8.58],[14.306,-2.669],[17.59,-2.669],[17.59,8.51]],dx);
  }
  for(const [a,b] of [[8.906,-.684],[9.416,-2.43],[11.432,-1.381],[12.15,-5.358],
   [12.597,-3.929],[15.629,-6.209],[17.46,-5.19],[18.921,-6.13],[16.177,-9.878]]){
   const [x,z]=at(a,b);
   assert.ok(blocked(x,1.28,z)||pavement.blocked(x,z,.39),'missing '+[a,b]);
  }
  assert.equal(yiyuanMarketStops.length,20);
  for(const stop of yiyuanMarketStops){
   assert.ok(campusCommerceStops.includes(stop));const [x,y,z]=stop.eye;
   if(y<3)assert.ok(!pavement.blocked(x,z,.391)&&!blocked(x,y,z),stop.name);
  }
  for(const [u,min,max] of [[10.305,9.4,11.1],[14.015,9.38,10.287],[17.59,4.315,5.471]]){
   const [x,z]=at(u,0),[tx,tz]=at(u,-11);
   const ray=new T.Raycaster(new T.Vector3(x,1.191,z),new T.Vector3(tx-x,0,tz-z).normalize(),.03,12);
   const hit=ray.intersectObject(row.root,true)[0];
   assert.ok(hit.distance>min&&hit.distance<max,[u,hit.distance]);
  }
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
