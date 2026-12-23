import test from 'node:test';
import assert from 'node:assert/strict';
import {stableDepthOptions,stableDetailVisibility,adaptiveRenderScale,adaptiveStreetRange} from '../dist/render-stability.js';

test('kilometer-scale detail uses logarithmic depth on normal 24-bit contexts',()=>{
  for(const extension of [null,{}]){
    const context={DEPTH_BITS:3414,getExtension:()=>extension,getParameter:()=>24};
    assert.deepEqual(stableDepthOptions(context),{reversedDepthBuffer:false,logarithmicDepthBuffer:true});
  }
  assert.deepEqual(stableDepthOptions({DEPTH_BITS:3414,getExtension:()=>({}),getParameter:()=>32}),{reversedDepthBuffer:true,logarithmicDepthBuffer:false});
});

test('render scaling drops only after sustained slow frames and recovers gradually',()=>{
  const changes=[],frame=adaptiveRenderScale(1.3,r=>changes.push(r));
  for(let i=0;i<11;i++)frame(34);
  assert.deepEqual(changes,[]);
  frame(1500);
  for(let i=0;i<12;i++)frame(34);
  assert.equal(changes.length,1);
  assert.ok(Math.abs(changes[0]-1.15)<1e-6);
  for(let i=0;i<99;i++)frame(16);
  assert.equal(changes.length,1);
  frame(16);
  assert.ok(Math.abs(changes[1]-1.25)<1e-6);
  for(let i=0;i<120;i++)frame(34);
  assert.equal(changes.at(-1),.7);
});
test('small movement around LOD threshold does not repeatedly switch details',()=>{
  let visible=false;
  for(const d of [259,261,258,262,240]){visible=stableDetailVisibility(visible,d,235,285);assert.equal(visible,false);}
  visible=stableDetailVisibility(visible,230,235,285);assert.equal(visible,true);
  for(const d of [259,261,284,260]){visible=stableDetailVisibility(visible,d,235,285);assert.equal(visible,true);}
  assert.equal(stableDetailVisibility(visible,286,235,285),false);
});

test('visual-quality mode never undersamples below native pixel density',()=>{
 const changes=[],frame=adaptiveRenderScale(1.8,r=>changes.push(r),{minimumRatio:1});
 for(let i=0;i<300;i++)frame(40);
 assert.equal(changes.at(-1),1);
});

test('持续慢帧逐渐收近街面远景，保留近景、天气雾和高空视距',()=>{
 const camera={far:17500,position:{y:2},updateProjectionMatrix(){}},fog={};
 let scale=1;
 const update=adaptiveStreetRange(camera,{scale:{setScalar(v){scale=v;}}},fog);
 for(let i=0;i<23;i++)update(45,.00017);
 assert.equal(camera.far,17500);
 update(1200,.00017);
 for(let i=0;i<80;i++)update(45,.00017);
 assert.ok(Math.abs(camera.far-1350)<1e-6&&12500*scale<camera.far);
 assert.ok(fog.density*camera.far>1.85);
 update(45,.0054);
 assert.equal(fog.density,.0054);
 camera.position.y=175;
 update(40,.00017);
 assert.equal(camera.far,17500);
 assert.equal(scale,1);
 assert.equal(fog.density,.00017);
 camera.position.y=2;
 for(let i=0;i<250;i++)update(16,.00017);
 assert.equal(camera.far,17500);
 for(let i=0;i<80;i++)update(45,.00017);
 update(45,.00017,false);
 assert.equal(camera.far,17500);
 assert.equal(fog.density,.00017);
});
