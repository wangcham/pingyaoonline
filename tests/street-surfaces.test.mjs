import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {streetSurfaceKey,createStreetSurfaceMaterial} from '../dist/street-surfaces.js';
import {addShuncheng} from '../dist/shuncheng.js';

test('tagged street materials take precedence over the old-town and class defaults',()=>{
  for(const inside of [true,false]){
    for(const [tag,expected] of [['asphalt','road-asphalt'],['paving_stones','road-pavers'],
      ['sett','road-setts'],['concrete','road-concrete']]){
      assert.equal(streetSurfaceKey('residential',inside,tag),expected);
    }
  }
  assert.equal(streetSurfaceKey('footway',true),'ancient-paving');
  assert.equal(streetSurfaceKey('footway',false),'road-pavers');
  assert.equal(streetSurfaceKey('path',false),'road-earth');
  assert.equal(streetSurfaceKey('path',false,'paved'),'road-asphalt');
  assert.equal(streetSurfaceKey('residential',false),'road-lane');
  assert.equal(streetSurfaceKey('primary',false),'road-asphalt');
});

test('street materials retain metric repeat, separately filtered relief and shared pixel data',()=>{
  for(const key of ['road-asphalt','road-lane','road-earth','road-gravel','road-pavers','road-concrete','road-setts','road-kerb']){
    const m=createStreetSurfaceMaterial(key);
    const next=createStreetSurfaceMaterial(key);
    assert.equal(m.map.source,next.map.source);
    assert.equal(m.bumpMap,m.roughnessMap);
    assert.notEqual(m.map.source,m.bumpMap.source);
    assert.equal(m.map.colorSpace,T.SRGBColorSpace);
    assert.equal(m.bumpMap.colorSpace,T.NoColorSpace);
    assert.equal(m.map.wrapS,T.RepeatWrapping);
    assert.equal(m.map.minFilter,T.LinearMipmapLinearFilter);
    assert.ok(m.map.generateMipmaps);
    const data=m.bumpMap.image.data;
    const levels=new Set();
    for(let i=0;i<data.length;i+=4){
      levels.add(data[i]);
      assert.equal(data[i+3],255);
    }
    assert.ok(levels.size>35);
    const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
    m.onBeforeCompile(shader);
    assert.match(shader.vertexShader, /modelMatrix\*roadSurfacePoint/);
    assert.ok(shader.vertexShader.includes('/'+m.userData.repeatMetres.toFixed(2)));
    assert.ok(shader.fragmentShader.includes('roadPatina'));
    m.map.dispose();m.bumpMap.dispose();m.dispose();
    assert.equal(next.bumpMap.image.data,data);
    next.map.dispose();next.bumpMap.dispose();next.dispose();
  }
});

test('Shuncheng curb caps, bevels and vertical faces follow existing openings and use continuous metre UVs',()=>{
  const scene=new T.Scene();
  const printed=[];
  const ctx=new Proxy({measureText:()=>({width:800}),fillText:s=>printed.push(s)},{get:(target,key)=>target[key]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  try{
    addShuncheng(scene,()=>{},()=>{});
  }finally{
    delete globalThis.document;
  }
  const letters=scene.getObjectByName('家家利超市 平遥店 · 屋顶独立字');
  assert.ok(letters?.isInstancedMesh&&letters.material.alphaTest>0,'sky remains visible between the roof letters');
  assert.deepEqual(printed,['家家利超市','平遥店','平','遥','站']);
  assert.ok(scene.getObjectByName('家家利 · 连续带窗与屋顶字架'));
  const byFinish=key=>scene.children.filter(o=>o.material?.userData.streetFinish===key);
  assert.equal(byFinish('road-asphalt').length,1);
  assert.equal(byFinish('road-pavers').length,1);
  const median=scene.getObjectByName('顺城路 · 中央分隔带');
  assert.ok(median.userData.plantedMetres>2800);
  assert.ok(median.children.some(mesh=>mesh.userData.seasonFoliage));
  const [track]=byFinish('road-cycle');
  assert.equal(track.name,'顺城路 · 非机动车道');
  for(const mesh of [track,...byFinish('road-pavers'),...byFinish('road-asphalt')]){
    const normal=mesh.geometry.attributes.normal;
    for(let i=0;i<normal.count;i++)assert.ok(normal.getY(i)>.95,'both sides support the pavement sampler');
  }
  const [kerb]=byFinish('road-kerb');
  const {position,uv}=kerb.geometry.attributes;
  const sidewalk=byFinish('road-pavers')[0].geometry;
  assert.equal(uv.count,position.count);
  assert.equal(position.count,sidewalk.attributes.position.count*4);
  let length=0;
  for(let i=0;i<position.count;i+=16){
    length+=uv.getX(i+1)-uv.getX(i);
    for(let face=0;face<3;face++){
      const a=i+face*4;
      assert.equal(uv.getX(a+3),uv.getX(a+4));
      assert.equal(uv.getY(a+3),uv.getY(a+4));
    }
    // Travel-to-curb seam rises from the asphalt to the walk without moving
    // the curb edge into its traffic lane.
    assert.equal(position.getX(i),position.getX(i+3));
    assert.equal(position.getZ(i),position.getZ(i+3));
    assert.ok(position.getY(i+3)-position.getY(i)>.13);
  }
  assert.ok(length>5000,'covers both sides of a continuous major corridor');
  assert.equal(sidewalk.attributes.uv.count,sidewalk.attributes.position.count);
});
