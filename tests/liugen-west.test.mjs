import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {westNeighbourBlocks,westNeighbourRoadClearance as roads} from '../dist/west-neighbourhood-data.js';
import {createWestNeighbourhoodSteps} from '../dist/west-neighbourhood.js';
import {clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {liugenWestStops,liugenWestPoint as at} from '../dist/liugen-west.js';
import {createPavementSampler} from '../dist/street-character.js';

test('柳根花园西侧三排住宅，单元门可从巷道步行到达，车棚花池避让通路',()=>{
 const prior=globalThis.document,ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),block=westNeighbourBlocks.find(b=>b.id==='C04-09');
  const it=createWestNeighbourhoodSteps(scene,block);
  let next=it.next();
  while(!next.done)next=it.next();
  const site=next.value,{root}=site;
  scene.updateMatrixWorld(true);
  const {rows,roads:lanes,walks,fixtures,cars}=root.userData.liugenWest;
  assert.equal(rows.length,6);
  assert.equal(walks.length,38);
  assert.equal(lanes.length,5);
  for(const row of rows){
   const b=block.buildings.find(b=>b.id===row.id);
   assert.equal(b.frame,'garden');
   assert.equal(b.levels,5);
   const [x,z]=at(row.u,row.v);
   assert.ok(Math.hypot(x-b.x,z-b.z)<.001);
   assert.equal(row.doors.length,Math.round(b.w/11.5));
  }
  for(const [kind,n] of Object.entries({parking:13,garden:48,bins:11,light:23,seat:14,shelter:7,planter:12})){
   assert.equal(fixtures.filter(q=>q.kind===kind).length,n,kind);
  }
  const lenses=[],m=new T.Matrix4(),color=new T.Color();
  const unmatched=new Set(site.streetLights);
  let gardenLenses=0;
  root.traverse(o=>{
   if(!o.material?.userData.streetLamp)return;
   for(let i=0;i<o.count;i++){
    o.getColorAt(i,color);
    if(color.getHex()===0xf5dfa7)gardenLenses++;
    else if(color.getHex()!==0xf3d7a1)continue;
    o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);
    const p=new T.Vector3().setFromMatrixPosition(m);p.y-=.23;
    const source=site.streetLights.find(q=>p.distanceTo(q)<.001);
    assert.ok(unmatched.delete(source),'each path or residential lamp has a distinct source');
    lenses.push(o.material);
   }
  });
  assert.equal(gardenLenses,10);
  assert.equal(lenses.length-gardenLenses,116);
  assert.equal(unmatched.size,0);
  assert.equal(lenses.length,site.streetLights.length);
  for(const {u,v} of fixtures.filter(f=>f.kind==='light')){
   const [x,z]=at(u,v);
   assert.ok(site.streetLights.some(p=>Math.hypot(x-p.x,z-p.z)<.001));
  }
  const covered=[];
  root.traverse(o=>{
   if(!o.isInstancedMesh||!o.instanceColor)return;
   for(let i=0;i<o.count;i++){
    o.getColorAt(i,color);
    if(color.getHex()===0xffe4b1)covered.push(o.material);
   }
  });
  assert.ok(covered.length>=rows.flatMap(row=>row.doors).length);
  site.setNight(true);
  assert.ok(covered.every(m=>m.emissiveIntensity>0&&!m.userData.streetLamp));
  assert.ok(lenses.every(m=>m.emissiveIntensity>0&&m.roughness===.35&&m.metalness===.16));
  site.setNight(false);
  assert.ok(covered.every(m=>m.emissiveIntensity===0));
  assert.ok(lenses.every(m=>m.emissiveIntensity===0));
  const buildings=westNeighbourBlocks.flatMap(b=>b.buildings);
  for(const {ring} of [...lanes,...fixtures]){
   assert.ok(roads.clear(ring));
   assert.ok(!buildings.some(b=>overlaps(b.ring,ring)));
   assert.ok(!root.userData.gardenWalk.items.some(q=>overlaps(q.ring,ring)));
  }
  for(const [i,q] of fixtures.entries()){
   assert.ok(!lanes.some(b=>overlaps(b.ring,q.ring)));
   assert.ok(!fixtures.slice(i+1).some(b=>overlaps(b.ring,q.ring)));
  }
  const p=createPavementSampler(scene,()=>0);
  for(const {name,eye:[x,y,z]} of liugenWestStops)if(y<3)assert.ok(!p.blocked(x,z,.31),name);
  function walk(u,v,x,z){
   let h=.322;
   const n=Math.ceil(Math.hypot(u-x,v-z)*10);
   for(let j=0;j<=n;j++){
    const a=u+(x-u)*j/n,b=v+(z-v)*j/n,q=at(a,b);
    if(j%450===0)p.prepare(...q,42);
    const y=p(...q,h);
    assert.ok(!p.blocked(...q,h),'blocked '+[a,b]);
    assert.ok(Math.abs(y-h)<.163&&y>.26,'step '+[a,b,h,y]);
    h=y;
   }
  }
  for(const d of [-.42,0,.42]){
   for(const {u,v,x,z} of lanes)if(x===u)walk(u+d,v,x+d,z);else walk(u,v+d,x,z+d);
   for(const [u,v,x,z] of walks)walk(u+d,v,x+d,z);
   walk(-44,.62+d,-20,d);
  }
  const meshes=root.children.filter(m=>m.userData.liugenCar);
  assert.equal(meshes.length,cars.length);
  assert.equal(cars.length,13);
  const camera=new T.PerspectiveCamera();
  site.update(camera,0);
  assert.ok(meshes.every(m=>!m.visible));
  const [x,z]=at(-105,0);
  camera.position.set(x,2,z);
  site.update(camera,300);
  assert.ok(meshes.every(m=>m.visible));
  site.dispose();
  assert.equal(scene.children.length,0);
 }finally{
  if(prior===undefined)delete globalThis.document;
  else globalThis.document=prior;
 }
});
