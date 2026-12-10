import * as T from 'three';
import assert from 'node:assert/strict';
import test from 'node:test';
import {addCampusCommerce} from '../dist/campus-commerce.js';
import {campusCommerceShops} from '../dist/campus-commerce-data.js';
import {cityRegionAt} from '../dist/city-plan-data.js';
import {clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {createRegionalLayout} from '../dist/regional-survey.js';
import {addXuefuApartmentFront,isXuefuShop,xuefuApartmentBay} from '../dist/xuefu-pair.js';

test('学府东街双店共用前檐和三级台阶，后排住宅只修照片所及开间',()=>{
 const old=globalThis.document,noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const pair=campusCommerceShops.filter(p=>isXuefuShop(p.id)).sort((a,b)=>a.x-b.x),[noodles,furniture]=pair;
  assert.deepEqual(pair.map(p=>p.id),['B0FFKMWYER','B0FFK7XMG7']);
  assert.equal(pair.length,2);assert.equal(noodles.angle,furniture.angle);
  assert.ok(!clearancePolygonsOverlap(noodles.ring,furniture.ring));
  assert.ok(!clearancePolygonsOverlap(noodles.apron,furniture.apron));
  const scene=new T.Scene(),shop=addCampusCommerce(scene,pair);scene.updateMatrixWorld(true);
  const meshes=[],signs=[];shop.root.traverse(m=>{if(m.isMesh){meshes.push(m);if(m.name==='校园周边店铺 · 实名门头')signs.push(m);}});
  function at(p,u,y,v){const c=Math.cos(p.angle),s=Math.sin(p.angle);return new T.Vector3(p.x+c*u+s*v,p.base+y,p.z-s*u+c*v);}
  function height(p,u,v){const h=new T.Raycaster(at(p,u,.75,v),new T.Vector3(0,-1,0),0,.8).intersectObjects(meshes,false)[0];return h.point.y-p.base;}
  function depth(p,u,y,list){
   const h=new T.Raycaster(at(p,u,y,1.4),new T.Vector3(-Math.sin(p.angle),0,-Math.cos(p.angle)),0,4.4).intersectObjects(list,false)[0];
   return h?1.4-h.distance:-Infinity;
  }
  for(const p of pair){
   assert.equal(cityRegionAt(p.x,p.z),'D02');assert.equal(p.levels,1);
   assert.ok(Math.abs(depth(p,0,3.74,signs)-.309)<.002,'a legible fascia sits in front of its backing');
   assert.equal(depth(p,0,5.4,meshes),-Infinity,'no upper template windows over the retail podium');
   for(const [v,h] of [[.20,.45],[.50,.30],[.85,.15]])assert.ok(Math.abs(height(p,p.w*.24,v)-h)<.002);
   for(const v of [2,9,15,19.9])assert.ok(Math.abs(height(p,p.w*.24,v)-(.029+.086*(v-1.525)/(20.10-1.525)))<.002,'continuous paving to the existing sidewalk');
  }
  const ramp=noodles.w*.12;
  for(const v of [.25,.61,1.08])assert.ok(Math.abs(height(noodles,ramp,v)-(.45-(v-.04)*.422/1.25))<.002);
  assert.ok(depth(noodles,-noodles.w*.005,1.65,meshes)<-.10,'strips are recessed behind the red entrance frame');
  assert.ok(depth(furniture,-furniture.w*.025+.42,1.68,meshes)<.02,'the double glass entrance is recessed behind its columns');
  const block=createRegionalLayout().roofs.find(p=>p.id==='regional-northeast-34'),box=[];
  addXuefuApartmentFront(block,3.02,(...values)=>box.push(values));
  assert.ok(box.length>60&&box.every(([,u,y,v])=>u> -73&&u< -52&&y>=3.02&&y<9.06&&v>=block.d/2));
  assert.ok(!clearancePolygonsOverlap(block.ring,noodles.ring)&&!clearancePolygonsOverlap(block.ring,furniture.ring));
  assert.ok(xuefuApartmentBay(block.id,0,2,6));assert.ok(!xuefuApartmentBay(block.id,0,3,6));assert.ok(!xuefuApartmentBay(block.id,2,2,6));
  shop.dispose();
 }finally{globalThis.document=old;}
});
