import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addShunchengVerges,planShunchengVerges} from '../dist/shuncheng-verges.js';
import {clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {nearestShuncheng} from '../dist/west-road-layout.js';
import {nearShunchengJunction} from '../dist/shuncheng.js';

test('south verges taper around occupied areas and leave junctions and the entire pavement clear',()=>{
  const runs=planShunchengVerges(),entry=runs.find(r=>r.side<0);
  const door=clearanceRect(...entry.point(entry.start+28,10),6,10);
  const clipped=planShunchengVerges([door]);
  const length=plans=>plans.reduce((n,p)=>n+p.depths.length*6,0);
  assert.ok(length(clipped)<length(runs));
  assert.deepEqual(new Set(clipped.map(p=>p.side)),new Set([-1,1]));
  for(const {start,point,depths} of clipped){
    for(const [i,w] of depths.entries()){
      const a=start+i*6;
      const ring=[point(a,7.8),point(a+6,7.8),point(a+6,7.8+w),point(a,7.8+w)];
      assert.ok(!clearancePolygonsOverlap(door,ring));
      for(const p of ring){
        assert.ok(!nearShunchengJunction(p[1],26));
        assert.ok(nearestShuncheng(p).distance>=7.799);
      }
    }
  }
});

test('graded dirt has continuous heights and grass stays low outside the shoulder',()=>{
  const root=addShunchengVerges(new T.Scene(),[]);
  assert.ok(root.userData.tufts>0&&root.userData.metres>1000);
  assert.ok(root.children.length<=12);
  for(const mesh of root.children){
    assert.equal(mesh.castShadow,false);
    const {normal,position,color}=mesh.geometry.attributes;
    assert.equal(position.count,color.count);
    assert.ok(color.array.every(Number.isFinite));
    for(let i=0;i<position.count;i++){
      const y=position.getY(i);
      if(mesh.geometry.index)assert.ok(normal.getY(i)>.94);
      else assert.ok(y<.21);
      assert.ok(y>-.13&&y<.245);
    }
  }
});

import {createShunchengLayout,shunchengSouthRoofRows} from '../dist/shuncheng-layout.js';
test('supplemental shop rows on both sides are road-clear and never double an existing footprint',()=>{
  const {buildings,omitted}=createShunchengLayout();
  const proposed=shunchengSouthRoofRows();
  const added=buildings.filter(p=>p.id.startsWith('shuncheng-esri-front-'));
  assert.deepEqual(new Set(added.map(p=>p.side)),new Set(['west','east']));
  assert.equal(added.length+omitted.filter(p=>p.id.startsWith('shuncheng-esri-front-')).length,proposed.length);
  for(const item of added){
    for(const point of item.ring)assert.ok(nearestShuncheng(point).distance>7.8);
    for(const other of buildings)if(item!==other)assert.ok(!clearancePolygonsOverlap(item.ring,other.ring));
  }
});
