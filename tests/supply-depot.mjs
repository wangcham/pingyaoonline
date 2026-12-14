import assert from 'node:assert/strict';
import * as T from 'three';
import {createTownBusiness,townJobs} from '../dist/local-business.js';
import {createSupplyDepot} from '../dist/supply-depot.js';
let label;
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(t){label=t;}})})};
for(const shop of [3,4]){
 const scene=new T.Scene(),b=createTownBusiness({getItem:()=>JSON.stringify({cash:0,owned:[shop],trips:3,orders:3,fault:shop}),setItem(){}});
 const update=createSupplyDepot(scene,b);
 const eye=new T.Vector3(-2027,2,151),boxes=scene.getObjectByName('中转点待取货箱');
 update(eye,true);assert.ok(boxes.visible);assert.match(label,shop===3?/糯米/:/教辅/);
 b.act(eye,'cart',0);update(eye,true);assert.ok(!boxes.visible);assert.match(label,/已装车/);
 b.cancel();update(eye,true);assert.ok(boxes.visible);
 b.act(eye,'cart',0);const [,x,z]=townJobs[shop];b.act({x,z},'cart',0);
 update(eye,true);assert.ok(!boxes.visible);assert.equal(label,'供货正常');
 update(new T.Vector3(),true);assert.ok(!boxes.parent.visible);
}
console.log('Depot pickup, cancellation and delivery passed');
