import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {addWestBlocks} from '../dist/west-blocks.js';
import {createWestBlockLayout} from '../dist/west-block-layout.js';
import {setWindowNight} from '../dist/building-lighting.js';
import {addCivicSite} from '../dist/civic-sites.js';
import {civicSiteSurveys} from '../dist/civic-sites-data.js';
import {addSouthCity} from '../dist/south-city.js';
import {secondSchoolGateStop} from '../dist/second-school.js';

function inventory(root){
  const rows=[];
  for(const m of root.children){
    if(!m.isInstancedMesh)continue;
    const panes=m.geometry.attributes.roomLevel;
    const level=m.material.userData.windowBrightness;
    const matrix=m.instanceMatrix.array,color=m.instanceColor?.array;
    const sphere=new T.Sphere(),transform=new T.Matrix4();
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,transform);
      sphere.copy(m.geometry.boundingSphere).applyMatrix4(transform);
      assert.ok(m.boundingSphere.center.distanceTo(sphere.center)+sphere.radius<=m.boundingSphere.radius+.0001);
      const brightness=panes?panes.getX(i):level===undefined?'opaque':Math.fround(level);
      rows.push([m.geometry.type,m.castShadow,m.receiveShadow,m.material.roughness,m.material.metalness,brightness,
        ...matrix.subarray(16*i,16*i+16),...(color?color.subarray(3*i,3*i+3):[])].join(','));
    }
  }
  return rows.sort();
}

test('南城原版分区保留街坊构件和窗灯，二中视角可跳过画外建筑',t=>{
  const context=new Proxy({measureText:()=>({width:100})},{get:(obj,k)=>obj[k]??(()=>{})});
  const doc=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>context})};
  t.after(()=>{if(doc===undefined)delete globalThis.document;else globalThis.document=doc;});
  const source=addSouthCity(new T.Scene()),split=addSouthCity(new T.Scene(),null,{packWindows:true});
  const collect=({root})=>{
    const children=[];
    root.traverse(o=>{
      if(o.isInstancedMesh&&(o.geometry.type==='BoxGeometry'||o.name==='街坊住宅窗灯'))children.push(o);
    });
    return {children};
  };
  const before=collect(source),after=collect(split);
  assert.equal(after.children.length,before.children.length);
  assert.deepEqual(inventory(after),inventory(before));
  const panes=after.children.filter(m=>m.name==='街坊住宅窗灯');
  assert.equal(panes.length,1);
  assert.equal(new Set(panes[0].geometry.attributes.roomLevel.array).size,4);
  for(const night of [true,false,true]){
    split.setNight(night);
    assert.equal(panes[0].material.emissiveIntensity,Number(night));
  }
  const camera=new T.PerspectiveCamera(55,16/9,.18,1350);
  camera.position.set(...secondSchoolGateStop.eye);camera.lookAt(...secondSchoolGateStop.target);
  camera.updateMatrixWorld();
  const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const submitted=group=>group.children.filter(m=>m.geometry.type==='BoxGeometry'&&view.intersectsSphere(m.boundingSphere))
    .reduce((total,m)=>total+m.count,0);
  assert.ok(submitted(after)<submitted(before));
});

test('下西关街原版分区保留每个构件、各档窗灯、颜色与入口记录，绘制批数不增加',()=>{
  const layout=createWestBlockLayout();
  const reference=addWestBlocks(new T.Scene(),layout);
  const packed=addWestBlocks(new T.Scene(),layout,null,null,{packWindows:true});
  assert.deepEqual(packed.userData,reference.userData);
  assert.equal(packed.children.length,reference.children.length);
  assert.deepEqual(inventory(packed),inventory(reference));
  const windows=packed.children.filter(m=>m.geometry?.attributes.roomLevel);
  assert.equal(windows.length,1);
  const [pane]=windows;
  assert.equal(new Set(pane.geometry.attributes.roomLevel.array).size,4);
  for(const night of [true,false,true]){
    setWindowNight(packed,night);
    assert.equal(pane.material.emissiveIntensity,Number(night));
  }
  const walls=packed.children.filter(m=>m.isInstancedMesh&&m!==pane&&m.geometry.type==='BoxGeometry');
  assert.equal(walls.length,4);
  const old=reference.children.find(m=>m.isInstancedMesh&&m.material.userData.windowBrightness===undefined);
  assert.ok(walls.every(m=>m.boundingSphere.radius<old.boundingSphere.radius));
});

test('尚特奥特莱斯四段保留原构件和窗灯，内街视角可排除画外立面',t=>{
  const context=new Proxy({measureText:()=>({width:100})},{get:(obj,k)=>obj[k]??(()=>{})});
  const doc=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>context})};
  t.after(()=>{if(doc===undefined)delete globalThis.document;else globalThis.document=doc;});
  const survey=civicSiteSurveys.find(s=>s.id==='outlets');
  const reference=addCivicSite(new T.Scene(),survey);
  const split=addCivicSite(new T.Scene(),survey,{packWindows:true});
  t.after(()=>{reference.dispose();split.dispose();});
  const batches=site=>site.root.children.filter(g=>g.name==='街区实例化建筑');
  const old=batches(reference),now=batches(split);
  assert.equal(now.length,2);
  assert.equal(old.length,2);
  assert.equal(now[0].children.length+now[1].children.length,old[0].children.length+old[1].children.length);
  for(let i=0;i<2;i++)assert.deepEqual(inventory(now[i]),inventory(old[i]));
  assert.deepEqual(split.root.userData.siteDetails,reference.root.userData.siteDetails);
  const boxes=now[0].children.filter(m=>m.geometry.type==='BoxGeometry'&&m.material.userData.windowBrightness===undefined);
  assert.equal(boxes.length,4);
  const [glass]=now[1].children;
  assert.equal(new Set(glass.geometry.attributes.roomLevel.array).size,4);
  for(const night of [true,false,true]){
    split.setNight(night);
    assert.equal(glass.material.emissiveIntensity,Number(night));
  }
  const camera=new T.PerspectiveCamera(58,16/9,.18,760);
  camera.position.set(0,2,-20);
  camera.updateMatrixWorld();
  const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const visible=boxes.filter(m=>view.intersectsSphere(m.boundingSphere));
  assert.ok(visible.length>0&&visible.length<4);
});
