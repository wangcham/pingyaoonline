import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {changshengFront,changshengWorld,changshengStop,changshengRing} from '../dist/changshengyuan-winery.js';
import {oldTownFrontages,oldTownStreetRoutes,oldTownBusinessPlacements,oldTownDetailStops} from '../dist/old-town-streets-data.js';
import {addOldTownStreetDetails} from '../dist/old-town-streets.js';
import {buildingRoadClearance,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {cityRegionAt} from '../dist/city-plan-data.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';
import {landscapeWalkingHeight} from '../dist/moat-terrain.js';
import {marketTowerMasonryBlocks} from '../dist/landmarks/PingyaoBellTower.js';

test('长升源黄酒庄五开间与南大街石板、门柱、酒坛、石碑和内柜的位置相符',()=>{
 const shop=oldTownBusinessPlacements.find(p=>p.business.id===changshengStop.id).frontage;
 assert.deepEqual(oldTownDetailStops.filter(s=>s.id===changshengStop.id),[changshengStop]);
 assert.equal(cityRegionAt(shop.x,shop.z),'A02');assert.equal(shop.street,'南大街');
 assert.ok(Math.hypot(shop.generationAnchor[0]+232.322,shop.generationAnchor[1]-38.824)<.002);
 assert.equal(shop.ring,changshengRing);assert.ok(buildingRoadClearance.clear(shop.ring));
 assert.deepEqual(oldTownFrontages.filter(p=>clearancePolygonsOverlap(p.ring,shop.ring)),[shop]);
 const prev=globalThis.document,noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),near=(x,z)=>Math.hypot(x-changshengFront.x,z-changshengFront.z);
  const detail=addOldTownStreetDetails(scene,{frontages:oldTownFrontages.filter(p=>near(p.x,p.z)<38),routes:oldTownStreetRoutes.filter(r=>r[3].some(q=>near(...q)<110))});
  scene.updateMatrixWorld(true);const root=detail.root.getObjectByName('南大街41号 · 长升源黄酒庄');
  assert.equal(root.userData.bays,5);assert.equal(root.userData.lanternCount,4);
  const meshes=[];scene.traverseVisible(m=>{if(m.isMesh)meshes.push(m);});
  const painted=root.getObjectByName('长升源金字、彩绘和彩牌'),eye=new T.Vector3(...changshengStop.eye);
  const point=(u,y,v)=>{const [x,z]=changshengWorld(u,v);return new T.Vector3(x,y,z);};
  const first=(from,to)=>{const d=to.clone().sub(from);return new T.Raycaster(from,d.clone().normalize(),.002,d.length()+.016).intersectObjects(meshes,false)[0];};
  const panels=painted.userData.panels.filter(p=>['name','coupletS','coupletN','tablet','lantern'].includes(p.id));
  assert.equal(panels.length,8);
  for(const p of panels)assert.equal(first(eye,point(p.u,p.y,p.v))?.object,painted,p.id);
  const records=collectBuildingRecords(scene).filter(p=>p.id?.startsWith('changsheng-'));
  const solid=createAvatarClearance(records.map(r=>[r.ring,r.height]),landscapeWalkingHeight);
  const floor=createPavementSampler(scene,landscapeWalkingHeight);
  const entries=[()=>-4.55,v=>-2.98+.46*Math.max(0,Math.min(1,.5-v)),()=>0,()=>2.58,()=>5.32];
  for(const entry of entries){
   let feet=.177;
   for(let i=0;i<46;i++){
    const v=5.15-i*.16,u=entry(v),[x,z]=changshengWorld(u,v),height=floor(x,z,feet);
    assert.ok(height>.12&&height<.63&&Math.abs(height-feet)<.16,'continuous stairs and floor '+[u,v,height]);
    assert.equal(floor.blocked(x,z,feet),false,'stone and furniture clearance '+[u,v]);
    for(const [dx,dz] of [[0,0],[.27,0],[-.27,0],[0,.27],[0,-.27]])assert.equal(solid(x+dx,height+1,z+dz)||marketTowerMasonryBlocks(x+dx,height+1,z+dz),false);
    feet=height;
   }
   assert.equal(first(point(entry(0),1.79,4.1),point(entry(0),1.79,-2.34)),undefined);
  }
  for(const part of records)assert.ok(solid(part.x,Math.min(1,part.height*.8),part.z),part.name);
  assert.ok(first(point(0,1.55,.8),point(0,1.55,-3.70)),'central shop counter');
  detail.setNight(true);assert.ok(painted.material.emissiveIntensity>0);detail.setNight(false);assert.equal(painted.material.emissiveIntensity,0);
  detail.dispose();
 }finally{if(prev)globalThis.document=prev;else delete globalThis.document;}
});
