import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {mapData} from '../dist/map-data.js';
import {segments,projectOnSegment} from '../dist/geography.js';
import {addShunchengIsland,shunchengIsland,shunchengIslandStops} from '../dist/shuncheng-island.js';

function buildIsland(){
 const original=globalThis.document;
 const context=new Proxy({},{get:(obj,key)=>obj[key]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>context})};
 try{return addShunchengIsland(new T.Scene());}
 finally{if(original)globalThis.document=original;else delete globalThis.document;}
}

test('顺城路转盘的路缘、花坛和标志都避让环形车道与各入口',()=>{
 const {center,kerb,asphalt}=shunchengIsland;
 const road=mapData.roads.find(r=>r[2]==='顺城路 × 上西关街');
 assert.deepEqual(road[3].slice(0,-1),mapData.roundabout);
 const limit=Math.min(...mapData.roads.flatMap(([,width,,points])=>
  segments(points).map(e=>projectOnSegment(center,e).distance-width/2)));
 assert.ok(limit>kerb+.32);
 for(const [x,z] of mapData.roundabout)assert.ok(Math.hypot(x-center[0],z-center[1])+road[1]/2<=asphalt);
 const {root,dispose}=buildIsland();
 const route=root.getObjectByName('转盘 · 环形车道');
 assert.equal(route.material.userData.streetFinish,'road-asphalt');
 assert.equal(root.getObjectByName('转盘 · 环形行驶标志').count,4);
 assert.equal(shunchengIslandStops.length,4);
 let triangles=0,draws=0;
 const v=new T.Vector3(),matrix=new T.Matrix4();
 root.updateMatrixWorld(true);
 root.traverse(m=>{
  if(!m.isMesh)return;
  draws++;
  const geo=m.geometry,p=geo.attributes.position,n=m.isInstancedMesh?m.count:1;
  triangles+=n*(geo.index?.count??p.count)/3;
  if(m===route)return;
  for(let i=0;i<n;i++){
   if(m.isInstancedMesh)m.getMatrixAt(i,matrix);
   else matrix.identity();
   for(let j=0;j<p.count;j++){
    v.fromBufferAttribute(p,j).applyMatrix4(matrix).applyMatrix4(m.matrix);
    assert.ok(Math.hypot(v.x,v.z)<limit&&Number.isFinite(v.y),m.name+' protrudes into traffic');
   }
  }
 });
 assert.ok(draws<=11&&triangles<50000,draws+' draws, '+triangles+' triangles');
 dispose();
});

test('转盘高杆灯可昼夜切换，释放标牌、路面和绿篱材质',()=>{
 const site=buildIsland(),lights=site.root.getObjectByName('转盘 · 高杆灯灯盘');
 const maps=new Set();let released=0;
 site.root.traverse(m=>{
  if(m.isMesh)for(const t of [m.material.map,m.material.bumpMap,m.material.emissiveMap])if(t)maps.add(t);
 });
 assert.equal(maps.size,5);
 maps.forEach(t=>t.addEventListener('dispose',()=>released++));
 const road=site.root.getObjectByName('转盘 · 环形车道').material;
 site.setNight(true);assert.ok(lights.material.emissiveIntensity>1&&road.emissiveIntensity>0);
 site.setNight(false);assert.equal(lights.material.emissiveIntensity,0);assert.equal(road.emissiveIntensity,0);
 site.dispose();site.dispose();
 assert.equal(released,maps.size);assert.equal(site.root.parent,null);
});
