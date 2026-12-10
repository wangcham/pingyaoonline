import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildCityRoadSurfaces,cityRoadMarkingGaps,cityRoadMarkings,cityRoadPaintIntervals} from '../dist/road-surfaces.js';

test('an oblique marked crossing meets both road edges with no cracks',()=>{
  const motor=[[1209.9,-1273.5],[1222.6,-1274.8],[1477.9,-1300.4]];
  const walk=[[1221.3,-1293.9],[1222.6,-1274.8],[1223.6,-1260.2]];
  const strips=(points,width,surface,walk)=>points.slice(1).map((b,i)=>({
    a:points[i],b,width,surface,walk,markings:[],gaps:[],chainage:0
  }));
  const scene=new T.Scene();
  const mesh=buildCityRoadSurfaces(scene,[...strips(motor,5,'asphalt',false),...strips(walk,2,'pavers',true)],
    {ground:()=>0,materialFor:()=>new T.MeshStandardMaterial()});
  scene.updateMatrixWorld(true);
  for(const offset of [-.64,0,.64])for(let i=-40;i<=40;i++){
    const distance=i/10;
    const pos=new T.Vector3(1222.6+.1*distance+.995*offset,3,-1274.8+.995*distance-.1*offset);
    const hits=new T.Raycaster(pos,new T.Vector3(0,-1,0)).intersectObjects(mesh.children);
    assert.ok(hits.length,'no gap at '+pos.toArray());
    if(Math.abs(distance)>2.52||Math.abs(distance)<2.48){
      assert.deepEqual(new Set(hits.map(h=>h.object.userData.roadSurface)),new Set([Math.abs(distance)>2.5?'pavers':'asphalt']),pos.toArray().join(',')+' offset='+offset+' cross='+distance);
    }
  }
});

test('branch clearance follows shared street nodes through short segments',()=>{
  const roads=[
    ['secondary',9,'',[[-31,0],[-2,0],[0,0],[3,0],[31,0]]],
    ['residential',5.5,'',[[0,0],[0,18]]],
    ['secondary',9,'',[[31,0],[52,0]]],
    ['primary',10,'',[[10,-12],[10,12]]], // grade unknown, no shared node
    ['footway',2,'',[[-2,0],[-2,5]]],
  ];
  const [main,side,continuation,unconnected]=cityRoadMarkingGaps(roads);
  assert.deepEqual(main,[[25.5,36.5]]);
  assert.deepEqual(side,[[-5.5,5.5]]);
  assert.deepEqual(continuation,[]);
  assert.deepEqual(unconnected,[]);
  assert.deepEqual(cityRoadPaintIntervals(22,47,main),[[36.5,39],[45,47]]);
  assert.deepEqual(cityRoadPaintIntervals(23,31,main),[]);
});

test('paint has metric spacing across survey vertices and follows one-way lane evidence',()=>{
  assert.deepEqual(cityRoadPaintIntervals(0,11,[]),[[0,3],[9,11]]);
  assert.deepEqual(cityRoadPaintIntervals(11,19,[]),[[11,12],[18,19]]);
  assert.deepEqual(cityRoadMarkings('primary',10,false,{oneway:'yes',lanes:3}).map(p=>[p.kind,Math.round(p.offset*1000)]),[['lane-paint',-1667],['lane-paint',1667]]);
  assert.deepEqual(cityRoadMarkings('secondary',9,false,{oneway:'-1',lanes:2}),[{kind:'lane-paint',offset:0}]);
  for(const tags of [{oneway:'yes'},{lanes:1},{junction:'roundabout'},{surface:'gravel'},{lane_markings:'no'}])
    assert.deepEqual(cityRoadMarkings('secondary',9,false,tags),[]);
  assert.deepEqual(cityRoadMarkings('primary',10,true),[]);
  assert.equal(cityRoadMarkings('primary',10,false)[0].kind,'center-paint');
});

test('street mesh closes an outside bend at the modelled width and preserves clipped passages',()=>{
  const surface='road',markings=[{kind:'center-paint',offset:0}],width=8;
  const run=(a,b,chainage)=>({a,b,chainage,width,surface,markings,gaps:[]});
  const scene=new T.Scene(),ground=(x,z)=>x*.08+z*.025;
  const root=buildCityRoadSurfaces(scene,[
    run([-20,0],[0,0],0),run([0,0],[0,20],20),
    run([30,0],[35,0],0),run([45,0],[53,0],15),
  ],{ground,materialFor:()=>new T.MeshStandardMaterial()});
  scene.updateMatrixWorld(true);
  const roads=root.children.filter(m=>m.userData.roadSurface==='road');
  function hit(x,z){return new T.Raycaster(new T.Vector3(x,20,z),new T.Vector3(0,-1,0)).intersectObjects(roads)[0];}
  assert.equal(root.userData.bendJoins,1);
  assert(Math.abs(hit(2,-2).point.y-ground(2,-2)-.1075)<1e-5);
  assert(hit(0,-3.98));
  assert(!hit(3,-3),'round join stays inside the half-width radius');
  assert(!hit(40,0),'a trimmed gate gap stays open');
  for(const m of root.children){
    assert(m.geometry.attributes.normal.array.every(Number.isFinite));
    const n=m.geometry.attributes.normal;
    for(let i=0;i<n.count;i++)assert(n.getY(i)>.98);
  }
});

test('crossroads, T junctions and coincident routes have a single visible finish',()=>{
  const run=(a,b,width,surface,walk=false)=>({a,b,width,surface,walk,markings:[],chainage:0,gaps:[]});
  const main=run([-20,0],[20,0],6,'asphalt');
  const routes=[main,run([0,-15],[0,15],5,'concrete'),
    run([8,-14],[8,0],4,'lane'),run([14,0],[-12,0],2,'brick',true)];
  for(const order of [routes,[...routes].reverse()]){
    const city=new T.Scene();
    const root=buildCityRoadSurfaces(city,order,{ground:()=>0,materialFor:()=>new T.MeshStandardMaterial()});
    city.updateMatrixWorld(true);
    const finishes=(x,z)=>new Set(new T.Raycaster(new T.Vector3(x,6,z),new T.Vector3(0,-1,0)).intersectObjects(root.children).map(h=>h.object.userData.roadSurface));
    for(const [x,z] of [[.3,-.4],[8.4,-.7],[11,.45],[-6,-.56]])assert.deepEqual(finishes(x,z),new Set(['asphalt']));
    assert.deepEqual(finishes(.3,8),new Set(['concrete']));
    assert.deepEqual(finishes(8.4,-8),new Set(['lane']));
    for(const mesh of root.children){
      const n=mesh.geometry.attributes.normal;
      for(let i=0;i<n.count;i++)assert(n.getY(i)>.99);
      assert(mesh.geometry.attributes.position.getY(0)<.121,'Shuncheng dedicated surface wins over a general road');
    }
  }
});
