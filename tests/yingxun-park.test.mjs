import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addYingxunGreenery,yingxunFountainStops} from '../dist/yingxun-greenery.js';
import {planYingxunPlanting} from '../dist/yingxun-park-data.js';
import {createTreeBatch,createTreeDistanceLOD} from '../dist/vegetation.js';
import {westGroundHeight as ground} from '../dist/west-terrain.js';
import {nearbyScenes} from '../dist/nearby-scenes.js';
import {createCitySeasons} from '../dist/seasons.js';

test('冬季首次加载迎薰公园时树冠与阴影同步，夜间喷泉灯保持点亮',t=>{
  const scene=new T.Group(),camera=new T.PerspectiveCamera();
  camera.position.set(310,2,860);
  const climate=createCitySeasons(scene,{shadowMap:{},domElement:{height:480}},camera,{streamed:true});
  const nearby=nearbyScenes(scene,ground);
  const previous=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  climate.setSeason('winter');
  climate.update(1000,true);
  nearby.setNight(true);
  nearby.update(camera.position,1016,30,camera);
  const park=scene.getObjectByName('迎薰门公园绿化'),crowns=[];
  park.traverseVisible(o=>{if(o.userData.seasonFoliage)crowns.push(o);});
  assert.ok(crowns.reduce((n,o)=>n+o.count,0)>3000);
  for(const visible of [false,true,false]){
    for(const o of crowns){
      assert.equal(o.material.visible,visible);
      assert.equal(o.customDepthMaterial.visible,visible);
    }
    assert.equal(park.getObjectByName('喷头地埋灯').visible,true);
    climate.setSeason(visible?'winter':'summer');
  }
});

test('迎薰公园分块切换保持树木坐标、树色、阴影与边界，停留时不重复上传',()=>{
  const ref=new T.Group(),plan=planYingxunPlanting(),chunkSize=180;
  const trees=createTreeBatch(ref,{ground,chunkSize,leafDensity:12,park:true});
  plan.trees.forEach(p=>trees.tree({...p,form:!p.row&&p.seed%3===0?'willow':'broadleaf'},p.seed));
  plan.shrubs.forEach(p=>trees.shrub(p.x,p.z,p.width,p.height,.03));
  const update=createTreeDistanceLOD(ref,trees.finish(),plan.trees,ground,chunkSize);
  const original=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  let park;
  try{park=addYingxunGreenery(new T.Scene());}finally{globalThis.document=original;}
  assert.equal(park.getObjectByName('迎薰公园 · 双投口分类标识').count,4);
  const beds=park.children.find(g=>g.name==='街区实例化建筑').children;
  for(const [leaf,parts,perBed] of [[true,2,3],[false,3,5]]){
    const group=beds.filter(m=>m.geometry.type==='IcosahedronGeometry'&&!!m.userData.seasonFoliage===leaf);
    assert.equal(group.length,parts);
    assert.equal(group.reduce((n,m)=>n+m.count,0),perBed*park.userData.flowerBeds);
    for(const m of group){
      assert.equal(m.material,group[0].material);
      assert.ok(m.boundingSphere.radius<500);
      const matrix=new T.Matrix4(),sphere=new T.Sphere();
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,matrix);
        sphere.copy(m.geometry.boundingSphere).applyMatrix4(matrix);
        assert.ok(sphere.center.distanceTo(m.boundingSphere.center)+sphere.radius<=m.boundingSphere.radius+.0001);
      }
    }
  }
  const packed=park.children.flatMap(g=>g.children.filter(m=>m.instanceMatrix?.usage===T.DynamicDrawUsage));
  assert.equal(packed.length,10);
  const point=new T.Vector3();
  function signature(meshes){
    const totals={};
    for(const m of meshes){
      if(!m.visible)continue;
      const key=[m.name,m.geometry.type,m.castShadow,!!m.userData.seasonFoliage].join('/');
      const bucket=totals[key]??=[0,0,0,0,0];
      bucket[0]+=m.count;
      for(let i=0;i<m.count;i++){
        point.fromArray(m.instanceMatrix.array,i*16+12);
        assert.ok(m.boundingSphere.containsPoint(point));
        bucket[1]+=point.x;bucket[2]+=point.y;bucket[3]+=point.z;
        bucket[4]+=m.instanceColor.getY(i);
      }
    }
    return totals;
  }
  const [x,z]=park.userData.fountain.center;
  for(const spot of [[x,2,z],[-70,3,716],[-650,3,812],[5000,500,4000],[x,2,z]]){
    const position=new T.Vector3(...spot);
    update(position);park.update({position},1100);
    assert.deepEqual(signature(packed),signature(ref.children.flatMap(g=>g.children)));
    const versions=packed.map(m=>m.instanceMatrix.version);
    assert.equal(park.update({position},1300),false);
    assert.deepEqual(packed.map(m=>m.instanceMatrix.version),versions);
  }
  const ripples=park.getObjectByName('喷头回落水纹');
  assert.equal(ripples.count,98);
  const previous=ripples.instanceMatrix.version;
  park.update({position:new T.Vector3(x,2,z)},2100);
  assert.ok(ripples.instanceMatrix.version>previous);
  park.update({position:new T.Vector3(5000,2,z)},3000);
  assert.equal(ripples.visible,false);
  const lights=park.getObjectByName('喷头地埋灯');
  assert.equal(lights.count,49);assert.equal(lights.visible,false);
  park.setNight(true);assert.equal(lights.visible,true);
  assert.equal(park.getObjectByName('喷泉散落水滴').count,49*12);
  assert.ok(park.getObjectByName('迎薰公园 · 环形石材和排水篦子').geometry.attributes.normal.getY(0)>.99);
  assert.equal(yingxunFountainStops.length,5);
});
