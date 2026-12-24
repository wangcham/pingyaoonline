import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addShunchengVerges,planShunchengVerges} from '../dist/shuncheng-verges.js';
import {clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {nearestShuncheng} from '../dist/west-road-layout.js';
import {nearShunchengJunction} from '../dist/shuncheng.js';
import {createCitySeasons} from '../dist/seasons.js';
import {buildLandTile} from '../dist/open-land.js';
import {exportShunchengGroves} from '../scripts/shuncheng-groves.mjs';
import {distantTile} from '../scripts/distant-tiles.mjs';

test('顺城南路东侧原树丛的树干、叶簇、草丛与原模型同位同色，远景保留树干',()=>{
  const original=new T.Group(),copy=new T.Group();
  for(const j of [10,11])original.add(buildLandTile(-7,j));
  exportShunchengGroves(copy);
  function records(root,source){
    const rows=[];
    root.traverse(m=>{
      if(!m.isInstancedMesh)return;
      for(let i=0;i<m.count;i++){
        const a=m.instanceMatrix.array.slice(16*i,16*i+16);
        const x=Math.floor(a[12]/24)*24+12,z=Math.floor(a[14]/24)*24+12;
        if(source&&!((x===-1260&&z>=2052&&z<=2124)||(x===-1236&&z===2124)))continue;
        assert.ok(nearestShuncheng([a[12],a[14]]).distance>10);
        const rgb=m.instanceColor.array.slice(3*i,3*i+3);
        rows.push([m.geometry.type,!!m.userData.seasonFoliage,...a,...rgb].join(','));
      }
    });
    return rows.sort();
  }
  const exported=records(copy,false);
  assert.equal(exported.length,5+24+272);
  assert.deepEqual(exported,records(original,true));
  const part=kind=>[kind,0,210,0,0,0,2000,0,0,0,210,0,1000,0];
  const far=distantTile({ground:[],parts:[...part(0),...part(2),...part(1)],groveParts:[1,2],leaves:[2]});
  assert.deepEqual(far.groveParts,[0,1]);
  assert.deepEqual(far.leaves,[1]);
});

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

test('顺城路肩的草叶随季节变色，裸土和脚印保持原色',()=>{
  const scene=new T.Scene(),root=addShunchengVerges(scene,[]);
  const soil=root.children.find(m=>m.userData.vergeFinish==='road-verge');
  const grass=root.children.find(m=>m.userData.vergeFinish==='verge-grass');
  const tint=soil.geometry.attributes.color.array.slice();
  const seasons=createCitySeasons(scene,{shadowMap:{},domElement:{height:360}},new T.PerspectiveCamera());
  seasons.setSeason('winter');
  assert.ok(grass.material.color.r>grass.material.color.g);
  assert.equal(soil.material.color.r,1);
  assert.deepEqual(soil.geometry.attributes.color.array,tint);
  seasons.setSeason('summer');
  assert.deepEqual(grass.material.color.toArray(),[1,1,1]);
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
