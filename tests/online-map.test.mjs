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
import {assembly,courses} from '../dist/race-course.js';
import {raceView,drawRaceMap} from '../dist/race-map.js';
import {createStreetMap} from '../dist/online-map.js';
import {indexRadarRoads} from '../dist/street-life-rules.js';

test('竞速跟随图前方朝上，全程图朝北且容纳两条赛道和偏离路线的选手',()=>{
  for(const {points,angle} of courses){
    const p=points[0],follow=raceView(380,320,p,angle,points,false);
    const [x,z]=follow.project(points[1]);
    assert.ok(Math.abs(x)<1e-8&&z<0);
    const away={x:p.x-850,z:p.z+430},overview=raceView(380,320,away,angle,points,true);
    assert.equal(overview.heading,0);
    for(const q of [away,...points]){
      const [u,v]=overview.project(q);
      assert.ok(Math.abs(u)<=153&&Math.abs(v)<=123);
    }
  }
  const nearby=indexRadarRoads([['secondary',9,'远端道路',[[650,0],[700,0]]]]);
  let count=0;
  nearby({x:0,z:0},.4,()=>count++);assert.equal(count,0);
  nearby({x:0,z:0},.1,()=>count++);assert.ok(count>0);
});

test('集合、发车和站前环岛共用街道与建筑，切换全图不改变转向提示',t=>{
  const previous=globalThis.Path2D;
  t.after(()=>{globalThis.Path2D=previous;});
  globalThis.Path2D=class {lineTo(){} closePath(){} ellipse(){} arc(){}};
  let visits=0;
  const streets=createStreetMap((origin,zoom,draw)=>{
    visits++;
    draw([[1,2],[3,4],[1,4]]);
  });
  const canvas={width:380,height:320,getContext:()=>ctx};
  const ctx=new Proxy({canvas},{get:(o,k)=>o[k]??(()=>{})});
  assert.equal(drawRaceMap(canvas,streets,{x:-1875,z:132},0,[assembly],0,[],false).street,'下西关街');
  for(const {points,angle} of courses){
    const local=drawRaceMap(canvas,streets,points[0],angle,points,1,[],false);
    const wide=drawRaceMap(canvas,streets,points[0],angle,points,1,[],true);
    assert.equal(local.street,'文景大道');
    assert.equal(local.turn,wide.turn);
    assert.equal(drawRaceMap(canvas,streets,points.at(-2),0,points,points.length-1,[],false).street,'站前环岛');
  }
  assert.ok(visits>=5);
});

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
