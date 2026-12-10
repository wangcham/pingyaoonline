import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addTaggedRoadEdges,planTaggedRoadEdges} from '../dist/tagged-road-edges.js';
import {cityPlanScope} from '../dist/city-plan-data.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {roadEvidenceFor} from '../dist/road-evidence.js';
import {pointInRing,segments,sample} from '../dist/geography.js';
import {clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';

const runs=planTaggedRoadEdges();
const roads=new Map(citySurfaceRoads.map(r=>[roadEvidenceFor(r).id,r]));

test('Dongnan Road sidewalks and separated cycle tracks follow the original way direction and mapped sides',()=>{
  assert.deepEqual(new Set(runs.map(r=>r.way)),new Set([749951381,749951268,887006558]));
  assert.deepEqual(new Set(runs.filter(r=>r.way===887006558).map(r=>r.side.name)),new Set(['left','right']));
  for(const r of runs){
    const {side}=r,tags=roadEvidenceFor(roads.get(r.way));
    assert.equal(tags['sidewalk:'+side.name]??tags['sidewalk:both'],'yes');
    assert.equal(side.track,(tags['cycleway:'+side.name]??tags['cycleway:both'])==='track');
    assert.ok(r.samples.at(-1).station-r.samples[0].station>=12);
    const lines=segments(roads.get(r.way)[3]);
    for(const section of r.samples){
      let distance=section.station,index=0;
      while(index+1<lines.length&&distance>lines[index].length){distance-=lines[index++].length;}
      const line=lines[index],p=sample(line,distance/line.length),q=section.point(r.width/2+2);
      const signed=(line.end[0]-line.start[0])*(q[1]-p[1])-(line.end[1]-line.start[1])*(q[0]-p[0]);
      assert.equal(Math.sign(signed),side.name==='right'?1:-1);
      assert.ok(pointInRing(...q,cityPlanScope.boundary));
    }
  }
});

test('a new occupied footprint cuts a gap across the path instead of placing a walk under it',()=>{
  const longest=runs.reduce((a,b)=>a.samples.length>b.samples.length?a:b);
  const mid=longest.samples[Math.floor(longest.samples.length/2)].point(longest.width/2+2);
  const obstruction=clearanceRect(...mid,20,20,.5);
  const clipped=planTaggedRoadEdges([obstruction]);
  const atWay=clipped.filter(r=>r.way===longest.way&&r.side.name===longest.side.name);
  assert.ok(atWay.some(r=>r.samples.at(-1).station<longest.samples.at(-1).station));
  for(const r of atWay){
    for(let i=1;i<r.samples.length;i++){
      const a=r.samples[i-1],b=r.samples[i];
      assert.ok(!clearancePolygonsOverlap(obstruction,[a.point(r.width/2),b.point(r.width/2),
        b.point(r.width/2+3.8),a.point(r.width/2+3.8)]));
    }
  }
});

test('bike tracks, walks and dividers form three batched surface families inside the project boundary',()=>{
  const group=addTaggedRoadEdges(new T.Scene(),[]);
  assert.ok(group.userData.metres.walk>2500&&group.userData.metres.track>2000);
  assert.equal(new Set(group.children.map(m=>m.material)).size,3);
  assert.ok(group.children.length<85);
  for(const mesh of group.children){
    const {position,normal,uv}=mesh.geometry.attributes;
    assert.equal(position.count,uv.count);
    for(let i=0;i<position.count;i++){
      assert.ok(Number.isFinite(position.getX(i)));
      assert.ok(pointInRing(position.getX(i),position.getZ(i),cityPlanScope.boundary));
      if(mesh.material.userData.streetFinish!=='road-kerb')assert.ok(normal.getY(i)>.97);
    }
  }
});
