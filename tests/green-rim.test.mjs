import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {greenGateWorld as at} from '../dist/green-estate.js';
import {greenRimAxis,greenRimStops} from '../dist/green-rim.js';
import {addXiguanCorridor} from '../dist/xiguan-corridor.js';
import {xiguanImage} from '../dist/xiguan-corridor-data.js';
import {xiguanHostBuildings,xiguanRoadClearance} from '../dist/xiguan-corridor-layout.js';
import {clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {createPavementSampler} from '../dist/street-character.js';
import {pointInRing} from '../dist/geography.js';

test('绿色都城东侧通路沿原图幅贯通九排，院内球场与停车带避开步行路',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:120})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addXiguanCorridor(scene),{root}=site;
  scene.updateMatrixWorld(true);
  const {fixtures,pads,routes,cars,courts}=root.userData.greenRim;
  for(const ring of [...pads,...fixtures.map(b=>b.ring)]){
   assert.ok(xiguanRoadClearance.clear(ring));
   assert.ok(!xiguanHostBuildings.some(b=>overlaps(b.ring,ring)));
   assert.ok(!root.userData.gardenBeds.some(r=>overlaps(r,ring)));
  }
  for(const [i,q] of fixtures.entries()){
   assert.ok(!fixtures.slice(i+1).some(f=>overlaps(f.ring,q.ring)));
   assert.ok(!root.userData.greenEast.pads.some(p=>overlaps(p,q.ring)),q.kind+' on courtyard at '+q.x+','+q.z);
   assert.ok(!root.userData.greenEast.facilities.some(f=>overlaps(f.ring,q.ring)));
   assert.ok(![...root.userData.paving,...routes].some(r=>overlaps(r,q.ring)));
  }
  for(const [kind,n] of Object.entries({garden:42,seat:15,lamp:18,bins:11,parking:7,court:2,pergola:4,exercise:4})){
   assert.equal(fixtures.filter(f=>f.kind===kind).length,n,kind);
  }
  assert.equal(cars.length,30);
  for(const {u,v} of cars)assert.ok(fixtures.some(q=>q.kind==='parking'&&pointInRing(u,v,q.ring)));
  assert.equal(courts.length,2);
  assert.ok(courts.every(q=>q.halfWidth===3.05&&q.halfLength===6.7&&q.netHeight===1.524));
  for(const [u,v,z] of [[516,493,-3.4],[492,106,-369.88]]){
   const pix=xiguanImage('green',u,v),actual=at(greenRimAxis(z),z);
   assert.ok(Math.hypot(pix[0]-actual[0],pix[1]-actual[1])<.02);
  }
  const pavement=createPavementSampler(scene,()=>0);
  for(const {name,eye:[x,y,z]} of greenRimStops)if(y<3)assert.ok(!pavement.blocked(x,z,.22),name);
  function walk(u,v,x,z){
   let h=.223;const n=Math.ceil(Math.hypot(u-x,v-z)*10);
   for(let i=0;i<=n;i++){
    if(i%520===0)pavement.prepare(...at(u+(x-u)*i/n,v+(z-v)*i/n),42);
    const q=at(u+(x-u)*i/n,v+(z-v)*i/n),y=pavement(...q,h);
    assert.ok(!pavement.blocked(...q,h),'blocked '+q);
    assert.ok(y>.17&&Math.abs(y-h)<.163,'step '+[...q,y,h]);h=y;
   }
  }
  for(const d of [-.29,0,.29]){
   walk(greenRimAxis(-4)+d,-4,greenRimAxis(-380.14)+d,-380.14);
   walk(greenRimAxis(-380.12),-380.12+d,-25.05,-380.12+d);
   walk(-25.05+d,-380.12,-25.05+d,-373);
   for(const row of root.userData.greenEast.rows)walk(row.right-1.3,row.lane+d,greenRimAxis(row.lane),row.lane+d);
   walk(greenRimAxis(-212.43),-212.43+d,155.8,-212.43+d);
   for(const x of [85.57,119.83])walk(x+d,-371.1,x+d,-191.14);
   for(const x of [99.7,109.37])walk(x+d,-237.49,x+d,-245.98);
  }
  site.dispose();
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
