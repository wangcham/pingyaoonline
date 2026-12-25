import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addArterials} from '../dist/arterials.js';
import {arterialPhase} from '../dist/signal-cycle.js';
import {createSignalLamps} from '../dist/signal-lamps.js';
import {buildCityRoadSurfaces} from '../dist/road-surfaces.js';
import {plantMeadow} from '../dist/meadow.js';
import {createPavementSampler} from '../dist/street-character.js';

const point=(x,z)=>[4100+x,2100+z];
const run=(a,b,major=true)=>({a,b,surface:'road-asphalt',width:8,road:{major,oneway:0,name:'测试'},
  markings:[{offset:0,kind:'center-paint'}],chainage:0,gaps:[]});
test('分区信号灯保持每盏原灯的位置、镜片颜色与导出顺序，背后的街区可以独立裁剪',()=>{
 const lamps=[0,1].map(axis=>[-2560,-1280,-1,0,1279,1280,2560].flatMap(z=>
   [0,1,2].map(i=>[axis*4,6.15-i*.51,z,axis*Math.PI/2])));
 const original=new T.Group(),split=new T.Group(),camera=new T.PerspectiveCamera(58,16/9,.18,760);
 const a=createSignalLamps(original,lamps),b=createSignalLamps(split,lamps,1280);
 const collect=root=>root.children.flatMap(mesh=>{
   assert.equal(mesh.count%3,0);
   const {signalAxis,active}=mesh.userData;
   return Array.from({length:mesh.count},(_,i)=>[
     signalAxis,active,i%3,...mesh.instanceMatrix.array.slice(i*16,i*16+16),...mesh.instanceColor.array.slice(i*3,i*3+3)
   ].join(','));
 }).sort();
 for(const time of [0,26,27,29,30,32,59,62,64]){
   a(time);b(time);
   assert.deepEqual(collect(split),collect(original));
 }
 camera.position.set(0,6,10);camera.lookAt(0,6,0);camera.updateMatrixWorld();
 const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const submitted=root=>root.children.filter(mesh=>frustum.intersectsObject(mesh)).reduce((n,m)=>n+m.count,0);
 assert.ok(submitted(split)>=12);
 assert.ok(submitted(split)<submitted(original));
});
test('四向路口每臂一条横道，灯色互锁，路缘线和停止线贴合路面',()=>{
 const scene=new T.Scene();
 const runs=[[80,0],[0,80],[-80,0],[0,-80]].map(v=>run(point(0,0),point(...v)));
 runs.push({...run(point(1,1),point(18,18)),walk:true});
 const {stats,root,update}=addArterials(scene,runs);
 const positions=root.children.flatMap(o=>o.userData.treePositions??[]);
 assert.equal(positions.length,stats.trees,'one autumn source per arterial tree, excluding low shrubs');
 assert.ok(positions.every(p=>Number.isFinite(p.x+p.y+p.z)&&p.height>0&&p.crown>0));
 assert.equal(stats.crossings,4);
 assert.equal(stats.signals,4);
 assert.ok(!runs.at(-1).crossings);
 const heads=root.children.filter(o=>o.userData.signalAxis!==undefined);
 assert.deepEqual(heads.map(m=>m.count),[6,6]);
 for(const [seconds,a,b] of [[0,2,0],[28,1,0],[31,0,0],[32,0,2],[59,0,1],[63,0,0]]){
  update(seconds);assert.deepEqual(heads.map(m=>m.userData.active),[a,b]);
 }
 for(let t=0;t<128;t++)assert.ok(!arterialPhase(t,0)||!arterialPhase(t,1));
 const roads=buildCityRoadSurfaces(scene,runs.slice(0,4),{ground:()=>0,materialFor:()=>new T.MeshBasicMaterial()});
 const paint=roads.children.filter(m=>m.userData.roadSurface==='lane-paint');
 const hit=(x,z)=>new T.Raycaster(new T.Vector3(x+4100,2,z+2100),new T.Vector3(0,-1,0)).intersectObjects(paint)[0];
 assert.ok(Math.abs(hit(25,3.72).point.y-.1165)<.0001);
 assert.ok(hit(9.03,-2));assert.ok(!hit(9.03,2));assert.ok(!hit(1,1));
});
test('桥下投影和分隔带不生成额外的过街口',()=>{
 const arms=[];
 for(const x of [-7,7]){
  for(const z of [-80,80])arms.push(run(point(x,0),point(x,z)));
  arms.push(run(point(x,0),point(x*10,0)));
 }
 const link=run(point(-7,0),point(7,0));
 const deck={...run(point(-7,0),point(83,45)),layer:1};
 const {stats}=addArterials(new T.Scene(),[...arms,link,deck]);
 assert.equal(stats.crossings,6);
 assert.ok(!link.crossings&&!deck.crossings);
});
test('草丛没有碰撞体，步行与车轮采样保持原地面高度',()=>{
 const scene=new T.Scene();
 plantMeadow(scene,[[0,0,0,1,1,0]]);
 const sample=createPavementSampler(scene,()=>0);
 assert.equal(sample(0,0,0),0);
 assert.equal(sample.blocked(0,0,0),false);
});
