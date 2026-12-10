import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addCampusCommerce,campusCommerceStops} from '../dist/campus-commerce.js';
import {campusCommerceShops} from '../dist/campus-commerce-data.js';
import {yonganCornerRole,yonganCornerStop} from '../dist/yongan-corner-shops.js';
import {addYonganCrossing,yonganWorld} from '../dist/yongan-crossing.js';
import {createWestLinkLayout} from '../dist/west-link-survey.js';
import {addSurveyDistrict} from '../dist/west-link-district.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';
import {landscapeWalkingHeight} from '../dist/moat-terrain.js';
import {cityRegionAt} from '../dist/city-plan-data.js';

test('曙光小区转角的两面店牌、三处可入门线与楼上住宅实体均能从正常入口使用',()=>{
 const prev=globalThis.document,noop=()=>{},ctx=new Proxy({measureText:()=>({width:110})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),shops=campusCommerceShops.filter(p=>yonganCornerRole(p.id));
  assert.equal(shops.length,3);assert.equal(campusCommerceStops.find(s=>s.id===yonganCornerStop.id),yonganCornerStop);
  const host=createWestLinkLayout().roofs.find(r=>r.id==='link-south-46');
  addSurveyDistrict(scene,{name:'校验住宅',layout:()=>({roofs:[host],omitted:[]}),openGround:[],alleys:[],roads:[],contains:()=>false,roadClear:()=>true,reserved:()=>false});
  addYonganCrossing(scene);const commerce=addCampusCommerce(scene,shops);scene.updateMatrixWorld(true);
  const meshes=[];scene.traverseVisible(m=>{if(m.isMesh)meshes.push(m);});
  const point=(u,y,v)=>{const [x,z]=yonganWorld(u,v);return new T.Vector3(x,y,z);};
  const first=(from,to)=>{const d=to.clone().sub(from);return new T.Raycaster(from,d.clone().normalize(),.001,d.length()+.008).intersectObjects(meshes,false)[0];};
  const cam=new T.PerspectiveCamera(56,1.6,.1,5000);cam.position.set(...yonganCornerStop.eye);cam.lookAt(...yonganCornerStop.target);cam.updateMatrixWorld();
  let panelCount=0;
  for(const shop of shops){
   assert.equal(cityRegionAt(shop.x,shop.z),'C03');
   const signs=scene.getObjectByName('永安转角店面图案 · '+shop.shortName);assert.ok(signs);
   for(const q of signs.userData.panels){
    const p=q.f==='W'?point(35.08-q.out,q.y,q.t):point(q.t,q.y,-43.28+q.out);
    assert.equal(first(cam.position,p)?.object,signs,q.id);
    const projected=p.clone().project(cam);assert.ok(Math.abs(projected.x)<.94&&Math.abs(projected.y)<.94);
    panelCount++;
   }
  }
  assert.equal(panelCount,9);
  const records=collectBuildingRecords(scene),building=records.find(r=>r.id===host.id);
  assert.equal(building.holes.length,1);assert.equal(building.holeHeights[0],4.20);
  const solid=createAvatarClearance(records.map(r=>[r.ring??r.footprint,r.height,r.holes,r.holeHeights]),landscapeWalkingHeight),pave=createPavementSampler(scene,landscapeWalkingHeight);
  const bay=(face,t,y,out)=>face==='W'?point(35.08-out,y,t):point(t,y,-43.28+out);
  for(const [face,t,landing] of [['W',-48.43,.257],['S',43.61,.356],['W',-65.725,.249]])for(const bias of [-.23,0,.23]){
   let feet=.236;
   for(let i=0;i<75;i++){
    const q=bay(face,t+bias,1.68,6-i*.12),next=pave(q.x,q.z,feet);
    assert.ok(Math.abs(next-feet)<.13&&next>=.23&&next<=.36,'paving and shop floors must meet');
    assert.equal(pave.blocked(q.x,q.z,feet),false);
    for(const [x,z] of [[0,0],[.27,0],[-.27,0],[0,.27],[0,-.27]])assert.equal(solid(q.x+x,next+1,q.z+z),false);
    feet=next;
   }
   assert.ok(Math.abs(feet-landing)<.002);
   assert.equal(first(bay(face,t+bias,1.72,5.8),bay(face,t+bias,1.72,-2.86)),undefined);
  }
  for(const [u,v] of [[38.7,-43.3],[35.07,-51.91],[35.07,-44.99],[40.38,-48.18]]){const p=point(u,1.4,v);assert.ok(solid(p.x,p.y,p.z),'wall or shutter '+[u,v]);}
  const inside=point(43.61,1.58,-45.68);assert.equal(solid(inside.x,inside.y,inside.z),false);
  assert.equal(solid(inside.x,5.30,inside.z),true,'the occupied upper floor spans the ground-floor recess');
  assert.ok(first(inside,point(43.61,6.25,-45.68)),'a real slab spans the entrance');
  commerce.setNight(true);assert.ok(scene.getObjectByName('永安转角店面图案 · 赵一鸣零食').material.emissiveIntensity>0);commerce.dispose();
 }finally{if(prev)globalThis.document=prev;else delete globalThis.document;}
});
