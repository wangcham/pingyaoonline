import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addFrontagePaving,planFrontagePaving,chengnanWalkLines,chengnanFieldPlots} from '../dist/frontage-paving.js';
import {southCityOpenGround} from '../dist/south-city-survey.js';
import {pointInRing} from '../dist/geography.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from '../dist/road-clearance.js';
import {regionalClearanceRoads} from '../dist/regional-survey.js';
import {isMoatCorridor} from '../dist/moat-data.js';
import {isGateApproach} from '../dist/gate-approaches.js';
import {pedestrianRoutes} from '../dist/pedestrians.js';

const pieces=planFrontagePaving();
test('Chengnan furrows stay inside surveyed open ground, with roads and reserved lots left clear',()=>{
  const plots=chengnanFieldPlots();
  const roads=createRoadClearance(regionalClearanceRoads.map(([,w,n,path])=>['service',w,n,path]));
  assert.ok(plots.length>=10);
  const land=southCityOpenGround.filter(g=>['field','soil'].includes(g.kind));
  for(const [i,ring] of plots.entries()){
    assert.ok(roads.clear(ring));
    assert.ok(land.some(g=>ring.every(p=>pointInRing(...p,g.ring))));
    assert.ok(!plots.slice(0,i).some(other=>clearancePolygonsOverlap(other,ring)));
  }
  const reserved=clearanceRect(-100,2600,6,6);
  const clipped=chengnanFieldPlots([reserved]);
  assert.equal(clipped.length,plots.length-1);
  const root=addFrontagePaving(new T.Scene(),[reserved]);
  const mesh=root.getObjectByName('城南路 · 西侧田垄');
  assert.equal(mesh.userData.plots,clipped.length);
  const {position,normal}=mesh.geometry.attributes;
  assert.ok(position.count<16000);
  for(let i=0;i<position.count;i++){
    assert.ok(normal.getY(i)>.85);
    assert.ok(position.getY(i)>.06&&position.getY(i)<.22);
  }
  const verge=root.getObjectByName('城南路 · 田边土道');
  const attr=verge.geometry.attributes;
  for(let i=0;i<attr.position.count;i+=16){
    for(const j of [i,i+15]){
      const x=attr.position.getX(j),z=attr.position.getZ(j);
      assert.ok(attr.normal.getY(j)>.99&&roads.clear(clearanceRect(x,z,.1,.1)));
      assert.ok(z<2726||z>2740);
    }
  }
});

test('east gate walkways and outer aprons are clear of side streets, riverbanks, bridges and reserved entrances',()=>{
  const cross=createRoadClearance(regionalClearanceRoads.filter(r=>!['上东关街','下东关街','城南路'].includes(r[2]))
    .map(([,width,name,path])=>['service',width,name,path]));
  const sample=pieces.find(p=>p.kind==='tree'&&!p.first&&!p.last);
  const door=clearanceRect(...sample.point(0,3.34),3,3);
  for(const p of planFrontagePaving([door])){
    const {point,step,outerStart,outerEnd}=p;
    const ring=[point(-step/2,.01),point(step/2,.01),point(step/2,outerEnd),point(-step/2,outerStart)];
    assert.ok(cross.clear(ring)&&!clearancePolygonsOverlap(door,ring));
    assert.ok(ring.every(q=>!isMoatCorridor(...q)&&!isGateApproach(...q)));
    if(p.first)assert.equal(outerStart,4.1);
    if(p.last)assert.equal(outerEnd,4.1);
  }
});

test('the three shopping streets have walkable ramps, trees, drainage and parked scooters in bounded batches',()=>{
  const root=addFrontagePaving(new T.Scene(),[]);
  assert.equal(Object.keys(root.userData.stats).length,3);
  for(const stats of Object.values(root.userData.stats))for(const count of Object.values(stats))assert.ok(count>0);
  let draws=0;
  root.traverse(o=>{
    if(!o.isMesh)return;
    draws++;
    const {position,normal}=o.geometry.attributes;
    assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
    if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite));
    if(o.name.endsWith('road-pavers')){
      for(let i=0;i<position.count;i++){
        assert.ok(position.getY(i)>.11&&position.getY(i)<.231);
        assert.ok(normal.getY(i)>.95);
      }
    }
  });
  assert.ok(draws<90);
});

test('Chengnan pedestrian paths stay on paved sections and out of the cultivated west side',()=>{
  const lines=chengnanWalkLines(pieces);
  assert.ok(lines.length>4);
  const routes=pedestrianRoutes([],[{street:'城南路',lines}]);
  for(const [a,b] of lines){
    assert.ok(routes.at(...a).every(r=>r.offset===0));
    for(let i=0;i<=10;i++){
      const p=a.map((u,k)=>u+(b[k]-u)*i/10);
      const footprint=clearanceRect(...p,.25,.25);
      assert.ok(pieces.some(q=>q.street==='城南路'&&clearancePolygonsOverlap(q.ring,footprint)));
    }
  }
  assert.ok(pieces.filter(q=>q.street==='城南路'&&q.point(0,0)[1]>2450)
    .every(p=>p.point(0,1)[0]>p.point(0,0)[0]));
});
