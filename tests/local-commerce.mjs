import assert from 'node:assert/strict';
import * as T from 'three';
import {addWestFrontages,planWestFrontages} from '../dist/west-corridor.js';
import {createShopPurchases} from '../dist/shop-purchase.js';
import {createTownBusiness,townJobs} from '../dist/local-business.js';
import {createCommerceMaterials} from '../dist/local-commerce-materials.js';

const noop=()=>{},ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
const scene=new T.Scene();addWestFrontages(scene,()=>{});
const root=scene.getObjectByName('下西关街连续商铺'),details=root.userData.commerceDetails;
const business=createTownBusiness();
const purchases=createShopPurchases(scene,business);
for(const i of [3,4]){
 const [name,x,z]=townJobs[i],circle=scene.getObjectByName('购买圈 · '+name);
 const center=circle.position,eye=new T.Vector3(x,center.y+1.8,z);
 purchases.update(eye,true,undefined,0);
 assert.ok(circle.visible&&circle.children.some(o=>o.isSprite&&o.visible));
 assert.equal(purchases.offerAt(eye),undefined,'roadside delivery is outside the circle');
 assert.equal(purchases.offerAt(center),i);
 assert.equal(purchases.offerAt(center.clone().add(new T.Vector3(0,1.8,0))),i);
 assert.equal(purchases.offerAt(center.clone().add(new T.Vector3(0,5,0))),undefined);
 const radius=Math.max(...circle.children.filter(o=>o.isMesh).map(o=>o.geometry.parameters.outerRadius));
 for(const delta of [-.01,.01]){
   const edge=center.clone().add(new T.Vector3(radius+delta,0,0));
   assert.equal(purchases.offerAt(edge),delta<0?i:undefined,'offer follows the painted edge');
 }
 business.select(0);business.act({x:townJobs[0][1],z:townJobs[0][2]},'cart',0);
 assert.equal(purchases.offerAt(center),undefined,'passenger trip has priority');
 business.cancel();business.select(i);
 assert.equal(business.act(center,null,0),'已购买'+name);
 purchases.update(eye,true,undefined,10);
 assert.equal(circle.visible,false);
 assert.equal(purchases.offerAt(center),undefined);
}
// Reopening creates new business and marker instances for the same streets.
const reopened=new T.Scene();reopened.add(root);
const fresh=createTownBusiness(),newOffers=createShopPurchases(reopened,fresh);
assert.equal(fresh.state.cash,999_999_999);
assert.deepEqual(fresh.state.owned,[]);
for(const i of [3,4]){
 const circle=reopened.getObjectByName('购买圈 · '+townJobs[i][0]);
 newOffers.update(circle.position.clone().add(new T.Vector3(0,1.8,-5)),true,undefined,0);
 assert.ok(circle.visible&&circle.children.some(o=>o.isSprite&&o.visible));
 assert.equal(newOffers.offerAt(circle.position),i);
 fresh.select(i);assert.equal(fresh.act(circle.position,null,0),'已购买'+townJobs[i][0]);
}
scene.add(root);
assert.equal(details.find(p=>p.name==='晓亮书店').role,'bookshop');
assert.equal(details.find(p=>p.name==='鲜活香超市').role,'grocer');
assert.equal(details.find(p=>p.name==='景林江米油糕').role,'breakfast');
assert.equal(details.find(p=>p.name==='蜜雪冰城').role,'drinks');
assert.ok(root.getObjectByName('饮品杯、蒸笼与花盆')?.isInstancedMesh,'food and beverage detail stays in one instance batch');
assert.ok(root.userData.materialBatches<75,'material seams must be batched rather than meshes per brick');
const apron=root.getObjectByName('商铺门前坡面铺装');
assert.equal(apron.geometry.attributes.uv.count,apron.geometry.attributes.position.count);
assert.ok(apron.material.map&&apron.material.bumpMap);
// New material geometry must be finite and retain the existing school-entry gap.
const plan=planWestFrontages();
for(const mesh of root.children.filter(o=>o.name.startsWith('生活街区材质-'))){
 assert.ok(mesh.material.map&&mesh.material.bumpMap);
 assert.ok(Array.from(mesh.geometry.attributes.position.array).every(Number.isFinite));
}
assert.ok(plan.units.every(p=>p.side!==1||p.x<=-1871||p.x>=-1845),'school gate gap remains open');
// Meter-scaled texture coordinates must not stretch when a facade doubles in width.
const probe=new T.Group(),m=createCommerceMaterials(probe);m.quad('brick','#ffffff',[[0,0,0],[9.6,0,0],[9.6,4.8,0],[0,4.8,0]]);const c=m.finish();
const uv=c.meshes[0].geometry.attributes.uv;assert.ok(Math.abs(uv.getX(1)-10)<1e-5);assert.ok(Math.abs(uv.getY(2)-5)<1e-5);
let released=0;c.meshes[0].material.map.addEventListener('dispose',()=>released++);c.dispose();assert.equal(probe.children.length,0);assert.equal(released,1);
console.log(JSON.stringify({connectedFrontages:plan.units.length,namedShops:details.length,materialBatches:root.userData.materialBatches,physicalUV:'passed',schoolGate:'open'}));
// Whole-street lighting must not place an opaque faux window over Jinglin's entrance.
const {addWestStreetExperience}=await import('../dist/west-experience.js');
const experience=addWestStreetExperience(scene),jinglin=root.getObjectByName('景林江米油糕 · 照片细化门店');
scene.updateMatrixWorld(true);
const eye=jinglin.localToWorld(new T.Vector3(0,1.5,4.2)),direction=new T.Vector3(0,0,-1).transformDirection(jinglin.matrixWorld);
assert.equal(new T.Raycaster(eye,direction,0,3.5).intersectObject(scene,true).length,0,'integrated storefront entry must stay unobstructed');
experience.dispose();
