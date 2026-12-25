import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {cornerStops,neighbourhoodCorners} from '../dist/neighbourhood-corners.js';
import {createOpenLand,landPatch,openLandClear} from '../dist/open-land.js';
import {createPavementSampler} from '../dist/street-character.js';
import {clearanceRect,createRoadClearance} from '../dist/road-clearance.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {createTreeBatch,createStaticTreeLOD} from '../dist/vegetation.js';

test('街角小院全部落在空闲格，保留原有住宅和街道',()=>{
 const roads=createRoadClearance(citySurfaceRoads),seen=new Set();
 for(const {x,z,kind,w,d} of neighbourhoodCorners){
  const key=[x,z].join();
  assert.ok(!seen.has(key));seen.add(key);
  assert.equal(landPatch(Math.floor(x/24),Math.floor(z/24))?.kind,'grove',key);
  assert.ok(roads.clear(clearanceRect(x,z,w*2,d*2)),key);
  for(let a=-w;a<=w;a++)for(let b=-d;b<=d;b++)assert.ok(openLandClear(x+a,z+b,0),[x,z,kind,a,b].join());
 }
});

test('街角小院首帧落地，通道可走，夜灯随时间切换，跨区释放旧模型',()=>{
 const scene=new T.Scene(),update=createOpenLand(scene);
 const tiles=scene.getObjectByName('县城空地补景');
 for(const {eye:[x,y,z],name} of cornerStops){
  const pos={x,y,z};
  assert.ok(update(pos,false));
  assert.equal(tiles.children.length,1);
  const sample=createPavementSampler(scene,()=>0);
  const u=Math.floor(x/24)*24+12,v=Math.floor(z/24)*24+12;
  for(const [a,b] of [[x,z],...Array.from({length:43},(_,i)=>[u,v-10.5+i*.5])]){
   const h=sample(a,b);
   assert.ok(h>.05&&h<.11&&!sample.blocked(a,b,h),[name,a,b,h].join());
  }
  let light;
  tiles.traverse(o=>{if(o.material?.userData.windowBrightness===1.5)light=o.material;});
  assert.equal(light.emissiveIntensity,0);
  update(pos,true);
  assert.equal(light.emissiveIntensity,1.5);
 }
});

test('平移旋转后的园区支持远近切换，临界移动不会来回跳变',()=>{
 const scene=new T.Scene(),campus=new T.Group();
 campus.position.set(1160,0,440);campus.rotation.y=Math.PI/2;scene.add(campus);
 const batch=createTreeBatch(campus);
 for(let i=0;i<6;i++)batch.tree({x:i*5,z:0});
 batch.shrub(3,4);
 const group=batch.finish(),update=createStaticTreeLOD(scene);
 const count=()=>{
  let n=0;group.traverseVisible(o=>{if(o.isMesh)n+=o.count*(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});return n;
 };
 const full=count();
 assert.equal(update(campus.position),false);
 assert.equal(update(new T.Vector3(1500,0,440)),true);
 assert.ok(count()>0&&count()<full*.1);
 assert.equal(update(new T.Vector3(1430,0,440)),false);
 assert.equal(update(campus.position),true);
 assert.equal(count(),full);
});

test('碰撞采样保留偏心、旋转及非等比缩放的实例，只在覆盖区域变化后重建',()=>{
 const scene=new T.Scene(),parent=new T.Group(),mesh=new T.InstancedMesh(
  new T.BoxGeometry(2,.2,2).translate(20,0,0),new T.MeshBasicMaterial(),1);
 mesh.setMatrixAt(0,new T.Matrix4().makeRotationY(Math.PI/2).scale(new T.Vector3(3,1,1)));
 parent.position.set(37,.25,10);parent.rotation.y=.46;parent.scale.set(2,1,1);
 parent.add(mesh);scene.add(parent);
 const {x,z}=parent.localToWorld(new T.Vector3(0,0,-60));
 const sample=createPavementSampler(scene,()=>0);
 assert.ok(Math.abs(sample(x,z)-.35)<.001);
 sample.invalidateObject(parent);
 assert.ok(!sample.covers(x,z),'transformed local instances invalidate the sample');
 assert.ok(Math.abs(sample(x,z)-.35)<.001);
 sample.invalidateRegion(x+10,z,192);
 assert.ok(sample.covers(x,z));
 sample.invalidateRegion(x-193,z,192);
 assert.ok(!sample.covers(x,z));
});

test('远处街区替换不影响脚下路面，新增和移除的近处台阶、车挡都要更新',()=>{
 const scene=new T.Scene(),sample=createPavementSampler(scene,()=>0);
 const group=new T.Group(),material=new T.MeshStandardMaterial();
 const distant=new T.InstancedMesh(new T.BoxGeometry(1,2,1),material,2);
 for(let i=0;i<2;i++)distant.setMatrixAt(i,new T.Matrix4().makeTranslation(i?300:-300,1,0));
 group.add(distant);scene.add(group);
 sample.prepare(0,0,36);
 sample.invalidateObject(group);
 assert.ok(sample.covers(0,0,36),'a broad batch sphere alone cannot invalidate the cache');
 const step=new T.Mesh(new T.BoxGeometry(2,.24,2),material);
 step.userData.walkableStairs=true;
 step.position.y=.12;group.add(step);
 sample.invalidateObject(group);
 assert.ok(!sample.covers(0,0));
 assert.ok(Math.abs(sample.stepHeight(0,0,0)-.24)<.001);
 const bollard=new T.Mesh(new T.BoxGeometry(.6,2,.6),material);
 bollard.position.set(2,1,0);group.add(bollard);
 sample.invalidateObject(group);
 assert.ok(!sample.covers(0,0));
 assert.ok(sample.blocked(2,0));
 assert.ok(sample.carEdges(2,0,0).length);
 sample.invalidateObject(group);
 group.removeFromParent();
 assert.equal(sample.stepHeight(0,0,0),undefined);
 assert.ok(!sample.blocked(2,0));
 assert.equal(sample.carEdges(2,0,0).length,0);
});

test('靠近区块交点优先加载脚下和相邻格，静止后不再重复加载',()=>{
 const seen=[],scene=new T.Scene(),update=createOpenLand(scene,(x,z)=>seen.push([x,z]));
 const pos={x:575.99,y:1.8,z:1728.01};
 for(let n=0;n<25;n++)assert.ok(update(pos,false));
 assert.deepEqual(seen[0],[384,1728]);
 assert.deepEqual(new Set(seen.slice(0,4).map(String)),new Set(['384,1728','576,1728','384,1536','576,1536']));
 assert.equal(update(pos,false),false);
});
