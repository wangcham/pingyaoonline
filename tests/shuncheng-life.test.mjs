import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createCitySeasons} from '../dist/seasons.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {nearShunchengJunction} from '../dist/shuncheng.js';
import {clearanceRect} from '../dist/road-clearance.js';
import {nearestShuncheng,atYufengAccess} from '../dist/west-road-layout.js';
import {planShunchengLife,addShunchengLife} from '../dist/shuncheng-life.js';

test('both sides have furnishings outside the rider and pedestrian lines, with open crossings',()=>{
  const sites=planShunchengLife().filter(p=>p.kind);
  for(const way of [0,1,2,3]){
    const kinds=new Set(sites.filter(p=>p.way===way).map(p=>p.kind));
    assert.deepEqual(kinds,new Set(['bikes','pole','bin','bed']));
  }
  for(const site of sites){
    const [x,z]=site.point(0,7.08);
    assert.ok(!nearShunchengJunction(z,23)&&!atYufengAccess(x,z));
    for(const s of [-4,0,4])assert.ok(nearestShuncheng(site.point(s,6.49)).distance>6.4);
  }
  const sample=sites[0],ring=clearanceRect(...sample.point(0,7.08),4,4);
  assert.ok(!planShunchengLife([ring]).some(p=>p.seed===sample.seed&&p.kind));
});

test('the full corridor uses finite shared instance transforms and includes drainage and repairs',()=>{
  const root=addShunchengLife(new T.Scene(),[]);
  for(const count of Object.values(root.userData.counts))assert.ok(count>0);
  let calls=0;
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    assert.ok(mesh.isInstancedMesh);
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    calls++;
  });
  assert.ok(calls<170);
});

test('asphalt repairs and gutter sediment follow both slopes without crossing the kerb',()=>{
  const root=addShunchengLife(new T.Scene(),[]);
  const matrix=new T.Matrix4(),v=new T.Vector3(),materials=new Set(),shapes=new Set();
  let road=0,drain=0;
  root.traverse(mesh=>{
    if(mesh.name!=='顺城路 · 沥青补缝与沟边积沙')return;
    materials.add(mesh.material);shapes.add(mesh.geometry);
    assert.equal(mesh.castShadow,false);
    assert.ok(mesh.material.vertexColors&&mesh.material.polygonOffset);
    const {position,normal}=mesh.geometry.attributes;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      for(let j=0;j<position.count;j++){
        assert.ok(normal.getY(j)>.99);
        v.fromBufferAttribute(position,j).applyMatrix4(matrix);
        const u=nearestShuncheng([v.x,v.z]).distance;
        assert.ok(u<4.78);
        const surface=westGroundHeight(v.x,v.z)+.121-Math.max(0,u-4.56)*.013/.22;
        assert.ok(v.y-surface>.002&&v.y-surface<.008);
        if(u>4.56)drain++;else road++;
      }
    }
  });
  assert.ok(road>0&&drain>0);
  assert.equal(shapes.size,1);assert.equal(materials.size,1);
});

test('roadside trees leave narrow frontages clear and follow seasonal changes',()=>{
  const plan=planShunchengLife(),planting=plan.filter(p=>p.tree);
  assert.deepEqual(new Set(planting.map(p=>p.way)),new Set([0,1,2,3]));
  for(const {kind,tree} of planting){
    assert.equal(kind,'bed');
    assert.ok(Math.abs(nearestShuncheng([tree.x,tree.z]).distance-7.11)<.01);
    assert.ok(tree.height+tree.base<6);
  }
  // The obstruction is outside the stone edging but inside the canopy.
  const site=planting[0],wall=clearanceRect(...site.point(0,8.6),.4,2,site.angle);
  const revised=planShunchengLife([wall]).find(p=>p.seed===site.seed);
  assert.equal(revised.kind,'bed');assert.equal(revised.tree,undefined);
  const scene=new T.Scene(),root=addShunchengLife(scene,[]);
  const trees=root.getObjectByName('顺城路 · 绿化带行道树');
  const camera=new T.PerspectiveCamera(),renderer={domElement:{height:640},shadowMap:{}};
  const seasons=createCitySeasons(scene,renderer,camera);
  assert.equal(seasons.sourceCount,planting.length);
  assert.equal(root.userData.counts.tree,planting.length);
  camera.position.set(site.tree.x,2,site.tree.z);
  seasons.setSeason('autumn');seasons.update(0);
  assert.ok(seasons.leaves.geometry.drawRange.count>=24);
  seasons.setSeason('winter');
  for(const mesh of trees.children)assert.equal(mesh.material.visible,!mesh.userData.seasonFoliage);
  seasons.setSeason('summer');
  assert.ok(trees.children.every(mesh=>mesh.material.visible));
});

test('cycle stencils face the traffic and stay on the riding surface in both directions',()=>{
  const root=addShunchengLife(new T.Scene(),[]),matrix=new T.Matrix4(),v=new T.Vector3();
  const ways=new Set(),sites=planShunchengLife().filter(s=>s.seed%4===0);
  let marks=0;
  root.traverse(mesh=>{
    if(mesh.name!=='顺城路 · 骑行方向标记')return;
    assert.equal(mesh.castShadow,false);
    const {position,normal}=mesh.geometry.attributes;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);marks++;
      const centre=v.setFromMatrixPosition(matrix);
      const site=sites.find(s=>{
        const [x,z]=s.point(3,3.505);
        return Math.hypot(x-centre.x,z-centre.z)<.001;
      });
      assert.ok(site);ways.add(site.way);
      assert.ok(v.set(0,0,1).transformDirection(matrix).z*site.side<-.7);
      for(let j=0;j<position.count;j++){
        assert.ok(normal.getY(j)>.99);
        v.fromBufferAttribute(position,j).applyMatrix4(matrix);
        const u=nearestShuncheng([v.x,v.z]).distance;
        assert.ok(u>2.45&&u<4.56);
        assert.ok(!nearShunchengJunction(v.z,11)&&!atYufengAccess(v.x,v.z));
        const lift=v.y-westGroundHeight(v.x,v.z)-.121;
        assert.ok(lift>.002&&lift<.008);
      }
    }
  });
  assert.equal(marks,root.userData.counts.mark);
  assert.deepEqual(ways,new Set([0,1,2,3]));
});
