import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createHeritageMaterials} from '../dist/landmarks/architecture.js';
import {createHeritageTemple} from '../dist/landmarks/HeritageTemples.js';
import {heritageWorld,landmarkRecords} from '../dist/landmarks/data.js';
import {chenghuangEntryAxis as axis,chenghuangShanmenZ as gateZ} from '../dist/landmarks/ChenghuangMountainGate.js';
import {createPavementSampler} from '../dist/street-character.js';
import {oldTownFrontages} from '../dist/old-town-streets-data.js';
import {clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {segments,projectOnSegment} from '../dist/geography.js';

test('mapped City God Temple entrance reaches the painted shanmen by five real walkable risers',()=>{
 const glyphs=[],ctx=new Proxy({fillText:t=>glyphs.push(t)},{get:(o,k)=>o[k]??(()=>{})});
 const prior=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const record=landmarkRecords.find(r=>r.id==='chenghuang'),scene=new T.Scene();
 let materials,compound;
 try{materials=createHeritageMaterials();compound=createHeritageTemple(materials,record);}
 finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
 compound.position.set(record.position[0],0,record.position[1]);compound.rotation.y=record.rotation;scene.add(compound);scene.updateMatrixWorld(true);
 const point=(u,y,v)=>new T.Vector3(...heritageWorld(record,axis+u,y,gateZ+v));
 const cast=(a,b)=>{
  const p=point(...a),q=point(...b);
  return new T.Raycaster(p,q.clone().sub(p).normalize(),0,p.distanceTo(q)).intersectObject(compound,true);
 };
 const historicWalk=segments([[98.1,272.1],[94.7,254.6],[92.6,241.6]]);
 const center=point(0,0,0);
 assert.ok(Math.min(...historicWalk.map(l=>projectOnSegment([center.x,center.z],l).distance))<.3);
 assert.ok(oldTownFrontages.every(p=>!clearancePolygonsOverlap(p.ring,record.site.entryExtension)));
 for(const u of [-.87,0,.87])for(const y of [1.2,2.25,3.5])assert.equal(cast([u,y,20],[u,y,-7]).length,0,'walk through both gates');
 for(const [u,index] of [[-6.1,0],[-3.0,1],[3.0,2],[6.1,3]]){
  const hit=cast([u,2.9,1.40],[u,2.9,.6])[0];
  assert.equal(hit?.object.material,materials.chenghuangGatePaint,'non-emissive plaster');
  assert.ok(materials.chenghuangGatePaint.emissive.getHex()===0);
  assert.ok(hit.uv.x>index/4&&hit.uv.x<(index+1)/4,'right-to-left character arrangement');
 }
 assert.equal(glyphs.filter(g=>['應','報','惡','善'].includes(g)).join(''),'應報惡善');
 for(const [v,h] of [[5.65,.29],[5.27,.465],[4.89,.64],[4.51,.815],[4.13,.99],[2.35,.99]]){
  const hit=cast([0,1.45,v],[0,-.1,v])[0];
  assert.equal(hit?.object.userData.walkableStairs,true);
  assert.ok(Math.abs(hit.point.y-h)<.012,'tread elevation');
 }
 const sample=createPavementSampler(scene,()=>0);
 let feet=.111,highest=0;
 for(let v=7;v>=-5.6;v-=.10){
  const {x,z}=point(0,0,v),next=sample(x,z,feet);
  assert.ok(!sample.blocked(x,z,feet),'walk blocked on central path '+v);
  assert.ok(Math.abs(next-feet)<.30,'discontinuous floor '+v);
  feet=next;highest=Math.max(highest,next);
 }
 assert.ok(highest>.98&&feet<.18,'ascends onto the terrace and descends into the court');
});
