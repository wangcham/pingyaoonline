import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {streamCity} from '../dist/mobile-tiles.js';
import {dealership} from '../dist/fleet.js';
import {streetRange,flightRange} from '../dist/tile-grid.js';
import {spawnPoint} from '../dist/profiles.js';
import {schoolSites} from '../dist/school-sites-data.js';
import {thirdSchoolSurvey} from '../dist/west-sites-data.js';
import {schoolEntrance} from '../dist/pingyao-school-data.js';

test('均衡模式在远处加载原校模，进出街区只显示一份校园',async t=>{
  const old=globalThis.document;
  const path=globalThis.Path2D;globalThis.Path2D=class {};t.after(()=>{globalThis.Path2D=path;});
  const noop=()=>{},gradient=()=>({addColorStop:noop});
  globalThis.document={createElement:()=>({getContext:()=>new Proxy({
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:gradient,createRadialGradient:gradient,measureText:()=>({width:100})
  },{get:(o,k)=>o[k]??noop})})};
  t.after(()=>{globalThis.document=old;});
  t.mock.method(globalThis,'fetch',async url=>({ok:true,json:async()=>url.includes('far_')?{}:{ground:[],walls:[],parts:[]}}));
  const scene=new T.Scene(),warnings=[],city=streamCity(scene,msg=>{if(msg)warnings.push(msg);});
  const [x,z]=spawnPoint(1);
  city.update({x,z},0,streetRange);
  assert.equal(scene.getObjectByName('山西省平遥中学'),undefined);
  assert.ok(scene.getObjectByName('平遥二中 · 北门校名石'));
  assert.ok(scene.getObjectByName('校园周边店铺 · 实名门头').material.map.isCanvasTexture);
  const camera=new T.PerspectiveCamera();
  for(const survey of [thirdSchoolSurvey,...schoolSites]){
    const [px,pz]=survey.boundary[0];
    camera.position.set(px,3,pz);
    city.update(camera.position,100,streetRange,camera);
    const school=scene.getObjectByName(survey.name);
    assert.ok(school?.visible,survey.name);
    assert.equal(school.userData.survey.id,survey.id);
  }
  city.update({x:dealership.x,z:dealership.z+flightRange-50},200,flightRange);
  const campus=scene.getObjectByName('山西省平遥中学');
  assert.ok(campus?.visible);
  const wall=campus.getObjectByName('白色弧角校名景墙');
  assert.equal(wall.geometry.type,'ExtrudeGeometry');
  assert.deepEqual([wall.position.x,wall.position.z],schoolEntrance.wall);
  assert.ok(campus.getObjectByName('主楼屋顶金属球体'));
  assert.ok(campus.getObjectByName('北门校名石墙').material.map.isCanvasTexture);
  assert.ok(campus.children.some(o=>o.name==='山西省平遥中学'&&o.material.map.isCanvasTexture));
  city.update(dealership,400,streetRange);
  city.update({x,z},600,streetRange);
  assert.equal(campus.parent,null);
  city.update(dealership,800,streetRange);
  assert.ok(scene.getObjectByName('山西省平遥中学')?.visible);
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(warnings,[]);
  assert.equal(scene.children.filter(o=>o.name===campus.name).length,1);
});
