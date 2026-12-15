import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {greenNorthWorld as at,greenNorthStops} from '../dist/green-north.js';
import {addXiguanCorridor} from '../dist/xiguan-corridor.js';
import {xiguanRoofCandidates} from '../dist/xiguan-corridor-data.js';
import {xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {createPavementSampler} from '../dist/street-character.js';
import {pointInRing} from '../dist/geography.js';

test('绿色都城西北三排斜楼留在原判读轮廓内，游园和两侧通道可以步行抵达',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:120})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addXiguanCorridor(scene),{root}=site;
  scene.updateMatrixWorld(true);
  const {rows,fixtures,pads}=root.userData.greenNorth;
  assert.deepEqual(rows.map(r=>r.doors.length),[3,4,4]);
  for(const row of rows){
   const raw=xiguanRoofCandidates.find(p=>p.id===row.id);
   const fit=xiguanHostBuildings.find(p=>p.id===row.id);
   assert.equal(fit.angle,raw.angle);
   assert.ok(fit.ring.every(p=>pointInRing(...p,raw.ring)));
   assert.ok(!xiguanHostBuildings.some(p=>p!==fit&&overlaps(p.ring,fit.ring)));
   assert.ok(xiguanRoadClearance.clear(fit.ring));
  }
  for(const ring of [...pads,...fixtures.map(b=>b.ring)]){
   assert.ok(xiguanRoadClearance.clear(ring));
   assert.ok(!xiguanHostBuildings.some(b=>overlaps(b.ring,ring)));
   assert.ok(!root.userData.gardenBeds.some(r=>overlaps(r,ring)));
  }
  for(const [i,q] of fixtures.entries()){
   assert.ok(!fixtures.slice(i+1).some(f=>overlaps(f.ring,q.ring)));
   assert.ok(!root.userData.paving.some(r=>overlaps(r,q.ring)));
  }
  for(const [kind,n] of Object.entries({tree:17,bench:9,lamp:10,bins:5,rail:3,pergola:1,play:1})){
   assert.equal(fixtures.filter(f=>f.kind===kind).length,n,kind);
  }
  const pavement=createPavementSampler(scene,()=>0);
  pavement.prepare(...at(0,13),98);
  for(const {name,eye:[x,y,z]} of greenNorthStops)if(y<3)assert.ok(!pavement.blocked(x,z,.22),name);
  function walk(u,v,x,z){
   let h=.223;const n=Math.ceil(Math.hypot(u-x,v-z)*10);
   for(let i=0;i<=n;i++){
    const q=at(u+(x-u)*i/n,v+(z-v)*i/n),y=pavement(...q,h);
    assert.ok(!pavement.blocked(...q,h),'blocked '+q);
    assert.ok(y>.17&&Math.abs(y-h)<.163,'step '+[...q,y,h]);h=y;
   }
  }
  for(const d of [-.29,0,.29]){
   walk(-63.21,20.93+d,30.1,20.93+d);
   walk(29.56+d,20.92,29.56+d,-18.58);
   walk(30.07,.21+d,78.18,.21+d);
   walk(-26.01+d,20.89,-26.01+d,-10.97);
   walk(-64,-11.42+d,30.11,-11.42+d);
   walk(29.56,-18.79+d,78.19,-18.79+d);
   walk(28.16,21.19+d,36.36,26.45+d);
   for(const row of rows)for(const x of row.doors){
    walk(x+d,row.number===27?.22:20.92,x+d,row.front+1.189);
   }
   walk(-13.4+d,21.18,-13.4+d,44.06);
   walk(-13.4,41.56+d,12.17,41.56+d);
   walk(12.17+d,41.56,12.17+d,21.18);
  }
  site.dispose();
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
