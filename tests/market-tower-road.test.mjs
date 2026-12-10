import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {landmarkRecords,heritageWorld} from '../dist/landmarks/data.js';
import {mapData} from '../dist/map-data.js';
import {marketTowerBuilding,marketTowerMasonryBlocks} from '../dist/landmarks/PingyaoBellTower.js';
import {marketRoadSegments,addMarketTowerPaving} from '../dist/market-tower-road.js';
import {segments} from '../dist/geography.js';
import {oldTownStonePavingRuns} from '../dist/street-survey.js';
import {createAvatarClearance} from '../dist/street-character.js';

test('南大街市楼两条通行轴可达、券肩仍有碰撞，凿面铺装与三个盖板均位于南口',()=>{
  const site=landmarkRecords.find(r=>r.id==='tower'),at=(u,y,v)=>heritageWorld(site,u,y,v);
  const generic=createAvatarClearance(mapData.buildings.filter(b=>b!==marketTowerBuilding).map(b=>[b[2],b[1]]),()=>0);
  for(const y of [.75,1.65,2]){
    for(let v=-7;v<=7;v+=.25)for(const u of [-1.2,0,1.2]){
      const p=at(u,y,v);assert.equal(generic(...p)||marketTowerMasonryBlocks(...p),false);
    }
    for(let u=-5;u<=5;u+=.25)for(const v of [-.32,0,.32]){
      const p=at(u,y,v);assert.equal(generic(...p)||marketTowerMasonryBlocks(...p),false);
    }
  }
  for(const u of [-3,3]){
    assert.equal(marketTowerMasonryBlocks(...at(u,1.65,2)),true);
    assert.equal(marketTowerMasonryBlocks(...at(u,2.37,0)),true);
  }
  const rd=mapData.roads.find(r=>r[2]==='南大街');
  const runs=segments(rd[3]).flatMap(line=>oldTownStonePavingRuns(rd[2],line,rd[1]))
    .flatMap(([a,b,w])=>marketRoadSegments(rd[2],a,b).filter(r=>r[2]).map(([p,q])=>[p,q,w]));
  const length=runs.reduce((n,[a,b])=>n+Math.hypot(a[0]-b[0],a[1]-b[1]),0);
  // The intersecting alley cuts off the last part of the nominal south approach.
  assert.ok(Math.abs(length-13.575)<.02);
  const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})}),original=globalThis.document,scene=new T.Scene();
  globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
  try{addMarketTowerPaving(scene,runs);}finally{if(original)globalThis.document=original;else delete globalThis.document;}
  scene.updateMatrixWorld(true);const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
  for(const [u,v] of [[-1.35,17.55],[.32,17.78],[1.15,16.31]]){
    ray.set(new T.Vector3(...at(u,2,v)),down);
    const names=ray.intersectObjects(scene.children).map(hit=>hit.object.name);
    assert.ok(names[0].includes('矩形盖板'));
    assert.ok(names.some(n=>n.includes('凿面铺装')));
  }
});
