import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {addShangxiguanCourt,shangxiguanCourtStops,shangxiguanBus} from '../dist/shangxiguan-court.js';
import {shunchengBuildings} from '../dist/shuncheng-buildings-data.js';
import {buildingRoadClearance,clearanceRect,clearancePolygonsOverlap as overlap} from '../dist/road-clearance.js';
import {shunchengIsland} from '../dist/shuncheng-island.js';

test('上西关街站按高德点位对照，转盘东北角步道及院内活动场避让车道、住宅和出入口',()=>{
 const original=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),site=addShangxiguanCourt(scene);
  scene.updateMatrixWorld(true);
  const data=JSON.parse(readFileSync(new URL('../data/tiansen-life-pois.json',import.meta.url))).results.street;
  const poi=data.find(p=>p.id===shangxiguanBus.id);
  assert.deepEqual(poi.location.split(',').map(Number),shangxiguanBus.coordinate);
  assert.equal(poi.name,shangxiguanBus.name);
  assert.equal(poi.address,'军寨-平遥;平遥-军寨');
  const sign=site.root.getObjectByName('上西关街 · 站名板');
  const [sx,sz]=sign.userData.sourcePosition;
  assert.ok(Math.hypot(sign.position.x-sx,sign.position.z-sz)<11);
  const eye=new T.Vector3(...shangxiguanCourtStops[0].eye);
  const ray=new T.Raycaster(eye,sign.position.clone().sub(eye).normalize(),0,8);
  assert.ok(ray.intersectObject(site.root,true)[0]?.object===sign);
  site.setNight(true);assert.ok(sign.material.emissiveIntensity>0);
  site.setNight(false);assert.equal(sign.material.emissiveIntensity,0);
  const {corner,fixtures,plots}=site.root.userData.court;
  assert.ok(buildingRoadClearance.clear(corner));
  assert.equal(plots.length,23);
  assert.equal(fixtures.filter(f=>f.kind==='bin').length,4);
  assert.equal(fixtures.filter(f=>f.kind==='bed').length,13);
  const fixed=[
   ...shunchengBuildings.filter(p=>p.id.startsWith('shuncheng-north-5')).map(p=>p.ring),
   clearanceRect(-1424,803.025,26,2.81,.103),
   clearanceRect(-1395.361,796.337,3.694,93.921),
   clearanceRect(-1366.521,757.503,29.34,14.262),
   clearanceRect(-1365.381,774.518,26.55,7.905),
   ...[[-1380,801],[-1380,825],[-1356,801]].map(p=>clearanceRect(...p,17.5,9.6))
  ];
  const rings=[...fixtures.map(p=>p.ring),...plots,clearanceRect(...shangxiguanBus.pole,.51,1.28,.12)];
  for(const [i,ring] of rings.entries()){
   assert.ok(buildingRoadClearance.clear(ring));
   assert.ok(!fixed.some(r=>overlap(r,ring)),'blocked: '+JSON.stringify(ring));
   for(let j=0;j<i;j++)assert.ok(!overlap(rings[j],ring),'fixtures '+i+' and '+j);
  }
  let draws=0,triangles=0;
  const point=new T.Vector3(),matrix=new T.Matrix4(),[cx,cz]=shunchengIsland.center;
  site.root.traverse(m=>{
   if(!m.isMesh)return;
   draws++;
   const g=m.geometry,positions=g.attributes.position;
   triangles+=(g.index?.count??positions.count)*(m.count??1)/3;
   for(let i=0;i<(m.count??1);i++){
    if(m.isInstancedMesh)m.getMatrixAt(i,matrix);else matrix.identity();
    for(let j=0;j<positions.count;j++){
     point.fromBufferAttribute(positions,j).applyMatrix4(matrix).applyMatrix4(m.matrixWorld);
     assert.ok(Math.hypot(point.x-cx,point.z-cz)>shunchengIsland.asphalt);
     if(point.x< -1425||point.z>845)
      assert.ok(buildingRoadClearance.clear(clearanceRect(point.x,point.z,.002,.002)));
    }
   }
  });
  assert.ok(draws<=16&&triangles<125000);
  site.dispose();site.dispose();assert.equal(scene.children.length,0);
 }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
