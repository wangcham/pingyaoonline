import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addCampusCommerce,campusCommerceStops} from '../dist/campus-commerce.js';
import {campusCommerceShops} from '../dist/campus-commerce-data.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {createAvatarClearance,createPavementSampler,createStreetCharacter} from '../dist/street-character.js';
import {pointInRing} from '../dist/geography.js';
import {campusNeighbourhoodData} from '../dist/campus-neighbourhood-data.js';
import {yiyuanAlleyLinks,yiyuanEastLane,yiyuanStationeryWorld as at,yiyuanRetailIds,yiyuanStationeryView,yiyuanStationeryOblique} from '../dist/yiyuan-stationery-row.js';
import {cityRegionAt} from '../dist/city-plan-data.js';
import {clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {schoolStreetFixtures} from '../dist/school-street-layout.js';

test('艺苑东街七间连续门脸与东邻、旧商铺位置、关闭玻璃门和路缘通行',()=>{
 const prior=globalThis.document,noop=()=>{},ctx=new Proxy({},{get:(obj,k)=>obj[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),c=addCampusCommerce(scene);scene.updateMatrixWorld(true);
  const row=c.root.getObjectByName('艺苑东街北侧 · 书苑商铺连续沿街面');assert.ok(row);
  const point=(u,y,v)=>{const [x,z]=at(u,v);return new T.Vector3(x,y,z);};
  assert.equal(cityRegionAt(...at(3,-.53)),'E03');assert.ok(campusCommerceStops.includes(yiyuanStationeryView));
  const records=collectBuildingRecords(c.root),r=records.filter(p=>p.id.startsWith('campus-retail-yiyuan-'));
  assert.equal(r.length,3);assert.deepEqual(r.map(p=>p.holes.length),[5,3,7]);assert.ok(r[1].height>r[2].height+3.2);
  for(const a of r)for(const b of records)if(!r.includes(b))assert.equal(clearancePolygonsOverlap(a.ring,b.ring),false,'exterior '+b.id);
  for(const id of yiyuanRetailIds){
   assert.ok(!records.some(p=>p.id==='campus-retail-'+id));const old=campusCommerceShops.find(p=>p.id===id),fresh=c.root.userData.shops.find(p=>p.id===id);
   assert.equal(fresh.newBuilding,false);if(id==='B0MGT18PFB')assert.equal(c.root.userData.details.find(p=>p.id===id).doorWidth,null);
   else assert.ok(Math.hypot(old.x-fresh.x,old.z-fresh.z)>6.2);
  }
  const shops=c.root.userData.details.filter(p=>p.front==='photo-located-shop-row');assert.equal(shops.length,7);assert.equal(shops.find(s=>s.id==='B0H3X93IPN')?.role,'drinks');
  const art=row.getObjectByName('艺苑东街 · 实拍门牌'),labels=art.userData.panels.filter(p=>p.u>-3.15&&p.y<4);
  assert.deepEqual(labels.map(p=>p.label),['智宸书苑','文昌苑文具','智宸书苑','易得商店','一三五超市','美术用品','酥先生烤鱼饭','张亮麻辣烫']);
  const meshes=[];row.traverseVisible(p=>{if(p.isMesh)meshes.push(p);});
  const camera=new T.PerspectiveCamera(56,1.6,.1,9000);
  for(const [i,v] of [yiyuanStationeryView,yiyuanStationeryOblique].entries()){
   camera.position.set(...v.eye);camera.lookAt(...v.target);camera.updateMatrixWorld();
   for(const p of i?art.userData.panels:labels){
    const target=point(p.u,p.y,p.v),q=target.clone().project(camera),d=target.clone().sub(camera.position);
    assert.ok(Math.abs(q.x)<.96&&Math.abs(q.y)<.96,'framing '+p.label);
    assert.equal(new T.Raycaster(camera.position,d.clone().normalize(),.01,d.length()+.01).intersectObjects(meshes,false)[0]?.object,art,'ray '+p.label);
   }
  }
  const blocked=createAvatarClearance(records.map(p=>[p.ring,p.height,p.holes,p.holeHeights]),()=>0),pavement=createPavementSampler(c.root,()=>0);
  function walk(u0,v0,u1,v1,n){
   let prev=pavement(...at(u0,v0));for(let i=0;i<=n;i++){
    const t=i/n,[x,z]=at(u0+(u1-u0)*t,v0+(v1-v0)*t),h=pavement(x,z,prev);
    assert.ok(h>=.18&&Math.abs(h-prev)<.19,'floor '+[u0,v0,i]);assert.equal(pavement.blocked(x,z,prev),false,'objects '+[u0,v0,i]);
    for(const [dx,dz] of [[0,0],[.27,0],[-.27,0],[0,.27],[0,-.27]])assert.equal(blocked(x+dx,h+1,z+dz),false,'door '+[u0,v0,i]);prev=h;
   }
  }
  for(const v of [1.85,3.25,7.15,19.4])walk(-22.3,v,40.7,v,250);
  for(const p of labels){
   const door=p.u+(p.kind==='books'?.47:p.kind==='school'?.26:0),face=p.u<8.46?-.53:-1.03;
   for(const off of [-.18,.18])walk(door+off,8.4,door+off,p.kind==='stationery'?face+.28:face-.84,72);
   if(p.kind==='stationery')assert.ok(blocked(...point(door,1.4,face-.36).toArray()));
   else assert.equal(blocked(...point(door,1.4,face-.88).toArray()),false);
  }
  const lower=pavement(...at(2.4,12.1)),upper=pavement(...at(2.4,11.68));
  assert.ok(upper-lower>.11&&upper-lower<.17);assert.ok(schoolStreetFixtures.some(p=>p.kind==='covered-car'&&p.shopId==='B0FFHXN5TV'));
  const dummy={scene:new T.Group(),animations:['idle','walk','run'].map(name=>new T.AnimationClip(name,1,[]))};
  const character=createStreetCharacter(new T.Scene(),()=>0,dummy,blocked,pavement);
  for(const roof of r){
   assert.equal(character.teleport([roof.x,roof.height+10,roof.z],[roof.x,0,roof.z+30]),true,roof.id+' roof spawn');
   const {x,z}=character.root.position;
   assert.ok(!pointInRing(x,z,roof.ring)||roof.holes.some(h=>pointInRing(x,z,h)),'spawn in wall');
   assert.equal(blocked(x,1.25,z),false);assert.equal(pavement.blocked(x,z,pavement(x,z)),false);
  }
  c.setNight(true);assert.ok(art.material.emissiveIntensity>.5);c.setNight(false);assert.equal(art.material.emissiveIntensity,0);
  c.dispose();
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});

test('职校后巷转弯处铺装连续，绕过东侧通窗楼并接通碗托店旁巷口',()=>{
 const source=campusNeighbourhoodData.lanes;
 const lanes=source.map(yiyuanEastLane).filter(p=>p.followEdges).sort((a,b)=>a.z-b.z);
 assert.equal(lanes.length,5);
 const shop=campusCommerceShops.find(p=>p.id==='B0K3JLEDLH');
 const block=[[8.46,-17.7],[38.756,-17.7],[38.756,-1.03],[8.46,-1.03]].map(q=>at(...q));
 let prev=source.find(p=>p.school==='vocational'&&p.x===-606.64);
 for(const p of lanes){
  assert.deepEqual(p.ring[0],prev.ring[1]);
  assert.deepEqual(p.ring[3],prev.ring[2]);
  for(const ring of [block,shop.ring,shop.apron])assert.ok(!clearancePolygonsOverlap(p.ring,ring));
  for(const [i,j] of [[0,3],[1,2]]){
   const [x,z]=p.ring[i],[a,b]=p.ring[j];
   assert.ok(Math.hypot(x-a,z-b)>3.64);
  }
  prev=p;
 }
 assert.ok(clearancePolygonsOverlap(prev.ring,yiyuanAlleyLinks()[0].ring));
});
