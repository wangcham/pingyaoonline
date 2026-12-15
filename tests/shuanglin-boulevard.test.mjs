import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {segments,projectOnSegment} from '../dist/geography.js';
import {clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {inShuguangMedian,planPairedBoulevard,addPairedBoulevard} from '../dist/shuanglin-boulevard.js';

test('Shuanglin plants, cycling strips and paving stay outside mapped lanes, intersections and bridge',()=>{
  const lanes=citySurfaceRoads.filter(r=>r[2]==='双林大道').flatMap(r=>segments(r[3]));
  const pieces=planPairedBoulevard('双林大道');
  for(const sign of [-1,1]){
    const row=pieces.filter(p=>p.tree&&p.sign===sign);
    assert.ok(row.length>60);
    assert.ok(row.every(p=>p.tree.seed>=0));
    for(const [i,p] of row.entries())if(i)assert.ok(p.tree.x-row[i-1].tree.x>8);
  }
  const median=pieces.filter(p=>p.kind==='median');
  assert.ok(median.length>420);
  for(const p of pieces){
    assert.ok(p.b<=-1297||p.a>=-1237);
    assert.ok(p.b<=-667.3||p.a>=-211.6);
    for(const v of p.ring){
      assert.ok(lanes.every(l=>projectOnSegment(v,l).distance>4.999),JSON.stringify(v));
    }
  }
  const entry=pieces.find(p=>p.tree).tree;
  const apron=clearanceRect(entry.x,entry.z,12,16);
  assert.ok(planPairedBoulevard('双林大道',[apron]).every(p=>!clearancePolygonsOverlap(p.ring,apron)));
});

test('Shuanglin has shaded pavements raised above cycle strips and switchable tree detail',()=>{
  const root=addPairedBoulevard(new T.Scene(),'双林大道',[]);
  const counts=root.userData;
  assert.ok(counts.trees>160&&counts.metres.median>1700);
  const cycle=root.getObjectsByProperty('name','双林大道 · road-cycle');
  const paved=root.getObjectsByProperty('name','双林大道 · road-pavers');
  assert.ok(paved.length&&cycle.length);
  for(const mesh of [...cycle,...paved]){
    const {position,normal}=mesh.geometry.attributes;
    for(let i=0;i<position.count;i++){
      assert.ok(normal.getY(i)>.99);
      assert.ok(Math.abs(position.getY(i)-(cycle.includes(mesh)?.124:.25))<.0001);
    }
  }
  assert.ok(root.updateTrees({x:4000,y:100,z:300}));
  assert.ok(root.updateTrees({x:-1420,y:2,z:2250}));
  let meshes=0;
  root.traverse(m=>{if(m.isMesh)meshes++;});
  assert.ok(meshes<160);
});

test('Shuguang central planting follows both bends and clears the Kangning and Chengnan junctions',()=>{
  const lanes=citySurfaceRoads.filter(r=>r[2]==='曙光街').flatMap(r=>segments(r[3]));
  const pieces=planPairedBoulevard('曙光街');
  assert.ok(inShuguangMedian(-396.927,1623.234));
  assert.ok(!inShuguangMedian(-396.927,1639));
  assert.ok(pieces.filter(p=>p.kind==='median').length>220);
  for(const sign of [-1,1])assert.ok(pieces.filter(p=>p.tree&&p.sign===sign).length>30);
  for(const p of pieces){
    assert.ok(p.b<=-1362||p.a>=-1300);
    assert.ok(p.b<=-522||p.a>=-484);
    assert.ok(p.b<=-152||p.a>=-116);
    for(const v of p.ring)assert.ok(lanes.every(l=>projectOnSegment(v,l).distance>3.499));
  }
});

import {pedestrianRoutes} from '../dist/pedestrians.js';
import {campusNeighbourhoodData} from '../dist/campus-neighbourhood-data.js';
import {boulevardWalkLines} from '../dist/shuanglin-boulevard.js';

test('walkers use rendered paths on both carriageways and keep clear of the Shuguang median',()=>{
  const street='曙光街',west=-2400,east=350;
  const sidewalks=campusNeighbourhoodData.sidewalks.filter(p=>p.road===street&&p.side===1);
  const pieces=planPairedBoulevard(street,sidewalks.map(p=>p.ring));
  const lines=boulevardWalkLines(street,pieces,sidewalks);
  const routes=pedestrianRoutes(citySurfaceRoads.filter(r=>r[2]===street),[{street,west,east,lines}]);
  const near=routes.at(-415,1632);
  assert.ok(near.length>5&&near.every(p=>p.offset===0));
  // Adjacent pieces may be merged. Measure usable length rather than the
  // number of slices so a continuous sidewalk has the same weight.
  const metres=lines.reduce((n,[a,b])=>n+Math.hypot(b[0]-a[0],b[1]-a[1]),0);
  assert.ok(metres>3500&&metres<(east-west)*2.1);
  for(const [a,b] of lines){
    const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2);
    for(let j=0;j<=count;j++){
      const x=a[0]+j*(b[0]-a[0])/count,z=a[1]+j*(b[1]-a[1])/count;
      assert.ok(!inShuguangMedian(x,z));
    }
  }
  const outer=routes.at(-2570,1955);
  assert.ok(outer.length>0&&outer.every(p=>p.sides.length===1&&p.sides[0]===1));
});
