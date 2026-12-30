import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {streamCity} from '../dist/mobile-tiles.js';
import {streetRange,flightRange} from '../dist/tile-grid.js';

test('boarding preloads the outer illuminated ring without drawing it or changing ground collision',async t=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const city=streamCity(scene,()=>{});
  camera.position.set(-5235,2,-3231.3);
  const empty={ground:[],walls:[],parts:[]};
  const lamp={...empty,parts:[0,0xffffff,250,0,0,0,350,0,0,0,250,-4227000,5600,-3231300],glow:[0,0x643219]};
  let fetches=0;
  t.mock.method(globalThis,'fetch',async url=>({ok:true,json:async()=>{
    if(url.includes('/far_-7_-10?')){fetches++;return {'-21_-30':lamp};}
    return url.includes('/far_')?{}:empty;
  }}));
  city.setNight(true);
  let frame=0;
  async function settle(warm){
    do{
      assert.ok(++frame<160);
      city.update(camera.position,frame*16,streetRange,camera,frame*16,warm);
      await new Promise(r=>setImmediate(r));
    }while(!city.entryReady);
  }
  await settle(false);
  assert.equal(fetches,0);
  const blocked=city.blocked(-4227,1,-3231.3);
  await settle(true);
  assert.equal(fetches,1);
  const block=scene.getObjectByName('远景 -21_-30');
  assert.equal(block.visible,false);
  assert.equal(city.blocked(-4227,1,-3231.3),blocked);
  for(const far of [flightRange,streetRange,flightRange]){
    city.update(camera.position,++frame*16,far,camera,frame*16,true);
    assert.equal(block.visible,far===flightRange);
    assert.equal(scene.getObjectByName(block.name),block);
    assert.equal(fetches,1);
  }
  await settle(false);
  assert.equal(block.parent,null);
});

test('entry waits for pending downloads and visible geometry, then recovers after a failed region retry',async t=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),warnings=[];
  const city=streamCity(scene,message=>warnings.push(message));
  camera.position.set(-5235,2,-3231.3);
  const empty={ground:[],walls:[],parts:[]};
  const distant={...empty,parts:[0,0xffffff,250,0,0,0,350,0,0,0,250,-5235000,5600,-3231300],glow:[0,0x643219]};
  const region={'-30_-30':distant,'-31_-31':distant};
  let attempts=0,resolve;
  const wait=new Promise(r=>resolve=r);
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.includes('/far_-10_-10?')){
      if(++attempts===1)return {ok:false};
      await wait;
      return {ok:true,json:async()=>region};
    }
    return {ok:true,json:async()=>url.includes('/far_')?{}:empty};
  });
  const step=async now=>{
    city.update(camera.position,now,20,camera);
    await new Promise(r=>setImmediate(r));
  };
  const start=performance.now();
  assert.equal(city.entryReady,false);
  for(let i=0;i<6;i++)await step(start);
  assert.equal(attempts,1);
  assert.ok(warnings.includes('正在重连街区…'));
  assert.equal(city.entryReady,false);
  await step(start+5000);
  assert.equal(attempts,2);
  assert.equal(city.entryReady,false);
  resolve();
  await new Promise(r=>setImmediate(r));
  assert.equal(city.entryReady,false,'visible geometry still queued');
  await step(start+5020);
  assert.equal(city.entryReady,true,'unseen corner may remain cached');
  assert.ok(scene.getObjectByName('远景 -30_-30'));
  assert.equal(scene.getObjectByName('远景 -31_-31'),undefined);
  assert.equal(warnings.at(-1),'');
  city.revealHome();
  assert.equal(city.entryReady,false);
});

test('streamed independent faces retain exact Three.js normals and converted vertex colours',async t=>{
  const scene=new T.Scene(),city=streamCity(scene,()=>{});
  const ground=[],expected=[],vergeColors=[3,0x87ad93,0xaab202,0x331111];
  for(let i=0;i<256;i++){
    const h=i<<16|(255-i)<<8|(i*17%256);
    const x=2024000+17*i,z=-1930000+i*21;
    const vertices=[x,i,z,x-32779,i*21,z+307,x-1157,-81,z+i*11];
    if(i===0)vertices.fill(0);
    if(i===1)vertices.splice(0,9,0,0,0,0,5000,0,0,5000,8700);
    ground.push(h,...vertices);
    for(let j=0;j<3;j++){
      const col=new T.Color().setHex(i===3?vergeColors[j+1]:h);
      expected.push(...col.toArray().map(v=>Math.round(v*255)));
    }
  }
  const tile={ground,vergeColors,walls:[],parts:[],litFaces:[2,0x643219]};
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>tile}));
  await city.load(0,0);
  const mesh=scene.children.find(o=>o.isGroup&&o.children.length).children[0];
  const g=mesh.geometry,reference=new T.BufferGeometry();
  reference.setAttribute('position',g.attributes.position);
  reference.computeVertexNormals();
  assert.deepEqual(g.attributes.normal.array,reference.attributes.normal.array);
  assert.deepEqual(g.attributes.color.array,new Uint8Array(expected));
  assert.deepEqual([...g.attributes.nightColor.array.slice(18,27)],[1,.5,.25,1,.5,.25,1,.5,.25]);
});

test('fine tree geometry, visibility flags and night colours survive batch grouping',async t=>{
  const scene=new T.Scene(),city=streamCity(scene,()=>{});
  const row=kind=>[kind,0x818845,250,0,0,0,750,0,0,0,300,3100,200,10200];
  const tile={ground:[],parts:[...row(1),...row(2),...row(1),...row(0)],walls:[],
    leaves:[0,2],fineCrowns:[0],groveParts:[1],glow:[3,0x643219]};
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>tile}));
  await city.load(0,0);
  const meshes=scene.children.find(o=>o.isGroup&&o.children.length).children;
  assert.deepEqual(meshes.map(m=>m.userData.detail),[false,false,true,false]);
  assert.equal(meshes[0].geometry.parameters.detail,1);
  assert.equal(meshes[1].geometry.parameters.radialSegments,7);
  assert.equal(meshes[2].geometry.parameters.detail,0);
  assert.deepEqual([...meshes[3].geometry.attributes.nightColor.array],[1,.5,.25]);
  for(const mesh of meshes){
    assert.deepEqual(mesh.instanceColor.array,new Float32Array(new T.Color(0x818845).toArray()));
  }
});

test('walking stops at the thin rendered rail even when a streamed block has no wall polygons',async t=>{
  const city=streamCity(new T.Scene(),()=>{}),x=-1875,z=128.7,y=city.ground(x,z);
  const parts=[0,0xffffff,20000,0,0,0,40,0,0,0,30,x*1000,Math.round((y+1.1)*1000),z*1000];
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>({ground:[],walls:[],parts})}));
  await city.load(0,0);
  assert.ok(city.pavement.blocksStep({x,z:z-.35},x,z-.22,y));
  assert.ok(!city.pavement.blocksStep({x:x+11,z:z-.1},x+11,z+.05,y));
});
