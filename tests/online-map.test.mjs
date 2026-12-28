import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {streamCity} from '../dist/mobile-tiles.js';
import {dealership} from '../dist/fleet.js';
import {places,drawRadar,mapControls} from '../dist/street-radar.js';
import {pickup} from '../dist/street-games.js';
import {homes} from '../dist/residences.js';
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

test('顺城路转盘在均衡模式保留原种植土、花带和高杆灯的环形光照',t=>{
  const old=globalThis.document;
  t.after(()=>{globalThis.document=old;});
  const ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  const scene=new T.Scene(),city=streamCity(scene,()=>{});
  const visit=(x,z)=>city.preview({x,y:2,z},0,100);
  city.setNight(true);visit(-1440,870);
  const root=scene.getObjectByName('上西关街 · 顺城路转盘');
  const road=root.getObjectByName('转盘 · 环形车道');
  const mast=root.getObjectByName('转盘 · 高杆灯灯盘');
  assert.equal(road.geometry.type,'CircleGeometry');
  assert.ok(road.material.emissiveMap&&road.material.emissiveIntensity>0);
  assert.ok(root.getObjectByName('转盘 · 种植土'));
  assert.ok(root.getObjectByName('转盘 · 桧柏与花带').count>1000);
  assert.ok(mast.count===8&&mast.material.emissiveIntensity>0);
  visit(-3450,5100);assert.equal(root.visible,false);
  city.setNight(false);visit(-1440,870);
  assert.ok(root.visible);
  assert.equal(road.material.emissiveIntensity,0);
  assert.equal(mast.material.emissiveIntensity,0);
  assert.equal(scene.children.filter(o=>o.name===root.name).length,1);
});

test('均衡模式进出迎薰公园保留原有枝条，喷头灯服从当前昼夜',async t=>{
  const old=globalThis.document,path=globalThis.Path2D;
  t.after(()=>{globalThis.document=old;globalThis.Path2D=path;});
  const noop=()=>{},gradient=()=>({addColorStop:noop});
  globalThis.Path2D=class {};
  globalThis.document={createElement:()=>({getContext:()=>new Proxy({
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:gradient,createRadialGradient:gradient,measureText:()=>({width:100})
  },{get:(o,k)=>o[k]??noop})})};
  const scene=new T.Scene(),city=streamCity(scene,()=>{}),camera=new T.PerspectiveCamera();
  function visit(x,z,time){
    camera.position.set(x,2,z);city.preview(camera.position,time,280,camera);
  }
  city.setNight(true);visit(-340,885,100);
  const park=scene.getObjectByName('迎薰门公园绿化');
  assert.ok(park?.visible);
  const branches=park.getObjectsByProperty('name','渐细树干与分枝');
  assert.ok(branches.some(o=>o.visible&&o.count>0));
  const lights=park.getObjectByName('喷头地埋灯');
  assert.ok(lights.visible&&lights.count===49);
  visit(310,779,300);
  assert.ok(park.getObjectByName('动态喷泉水柱').visible);
  visit(-3440,5000,500);assert.equal(park.visible,false);
  city.setNight(false);visit(-340,885,800);
  assert.equal(lights.visible,false);
  assert.equal(scene.children.filter(o=>o.name===park.name).length,1);
});

test('小地图使用实际购车、送货、竞速和房产坐标，远处目标指向圆周',()=>{
  const targets=[dealership,pickup,assembly,...homes.map(({entry:[x,z]})=>({x,z}))];
  const xy=({x,z})=>[x,z];
  assert.deepEqual(places.map(xy),targets.map(xy));
  const marks=[];
  const ctx=new Proxy({fillText:(...args)=>marks.push(args)},{get:(o,k)=>o[k]??(()=>{})});
  const me={x:dealership.x+1500,z:dealership.z};
  drawRadar({width:300,getContext:()=>ctx},()=>{},me,new Map(),[],places[0],0);
  const [,x,z]=marks.find(([icon])=>icon==='车');
  assert.ok(x< -100&&x> -150&&Math.abs(z)<2);
});

test('地图可点选、缩放和拖动，配送中查看送货点不会取消订单',t=>{
  const previous=globalThis.document;
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  const nodes={},el=id=>nodes[id]??={getClientRects:()=>[{}]};
  globalThis.document={createElement:()=>({style:{},append(){}})};
  el('place-list').append=()=>{};
  const canvas=el('street-map');
  Object.assign(canvas,{width:860,getBoundingClientRect:()=>({width:430}),setPointerCapture(){}});
  const me={x:10,z:3};
  const map=mapControls(el,()=>{},()=>{},me);
  map.select(places[1]);
  map.updateActions(true);assert.equal(el('place-action').disabled,true);
  map.updateActions(false);assert.equal(el('place-action').disabled,false);
  const scale=map.state.scale;
  el('map-plus').onclick();assert.ok(map.state.scale>scale);
  canvas.onpointerdown({pointerId:1,clientX:0,clientY:0});
  canvas.onpointermove({pointerId:1,clientX:40,clientY:0});
  assert.ok(map.state.x<pickup.x);
  el('map-me').onclick();assert.equal(map.state.x,me.x);
  assert.equal(map.state.goal,places[1]);
  el('place-clear').onclick();assert.equal(map.state.goal,null);
});
