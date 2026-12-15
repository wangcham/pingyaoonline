import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {planStreetRoofRows,streetRoofCandidates} from '../dist/street-roof-rows.js';
import {addShunchengBuildings} from '../dist/shuncheng-buildings.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {indexRadarBuildings} from '../dist/street-life-rules.js';
import {clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {schoolGateForecourtIntersects,schoolSiteIntersects} from '../dist/school-sites-data.js';
import {mapData} from '../dist/map-data.js';

const rows=planStreetRoofRows([]);
test('street roof interpretation keeps existing models, parks, school grounds and access clear',()=>{
  const candidates=streetRoofCandidates();
  assert.equal(new Set(candidates.map(b=>b.id)).size,candidates.length);
  for(const street of ['双林大道','柳根街']){
    const parts=rows.filter(b=>b.street===street);
    assert.ok(parts.length>10);
    for(const sign of [-1,1])assert.ok(parts.some(b=>(b.z-b.roadPoint[1])*sign>0));
  }
  const safe=planStreetRoofRows([{footprint:rows[0].ring}],[rows[1].ring]);
  for(const b of safe)for(const first of rows.slice(0,2))assert.ok(!clearancePolygonsOverlap(b.ring,first.ring));
  for(const [i,b] of rows.entries()){
    assert.ok(!schoolGateForecourtIntersects(b.ring)&&!schoolSiteIntersects(b.ring));
    assert.ok(!mapData.areas.some(([,r])=>clearancePolygonsOverlap(b.ring,r)));
    assert.ok(rows.slice(0,i).every(other=>!clearancePolygonsOverlap(b.ring,other.ring)));
  }
});

test('supplemental facade batch and radar use the same approximate collision footprints',()=>{
  const scene=new T.Scene();
  addShunchengBuildings(scene,rows,{groupName:'县城街道 · 补绘沿街建筑'});
  const records=collectBuildingRecords(scene);
  assert.equal(records.length,rows.length);
  const draw=indexRadarBuildings(records.map(b=>[b.footprint]));
  for(const b of records){
    assert.ok(b.estimated&&b.footprintEstimated&&b.height>0&&b.confidence<=.3);
    const visible=[];
    draw(b,2,r=>visible.push(r));
    assert.ok(visible.includes(b.ring));
  }
});

import {southLandmarkIntersects} from '../dist/south-landmark-data.js';
import {regionalClearanceRoads} from '../dist/regional-survey.js';
import {southCityAlleys} from '../dist/south-city-survey.js';
import {createRoadClearance} from '../dist/road-clearance.js';
import {pointInRing} from '../dist/geography.js';
test('road-end cuts retain the original roof footprint and never block the southern access lanes',()=>{
  const before=new Map(streetRoofCandidates().map(b=>[b.id,b]));
  const clearance=createRoadClearance([
    ...regionalClearanceRoads.map(([,w,n,p])=>['service',w+2,n,p]),
    ...southCityAlleys.map(a=>['service',a.width+2,'巷道',a.points]),
  ]);
  assert.ok(rows.some(b=>b.trimmedMetres));
  for(const street of ['城南路','曙光街','康宁路']){
    const buildings=rows.filter(b=>b.street===street),axis=street==='曙光街'?1:0;
    assert.ok(buildings.length>=10);
    for(const sign of [-1,1])assert.ok(buildings.some(b=>sign*([b.x,b.z][axis]-b.roadPoint[axis])>0));
  }
  for(const b of rows){
    assert.ok(clearance.clear(b.ring)&&!southLandmarkIntersects(b.ring),b.id);
    if(b.trimmedMetres){
      const original=before.get(b.id);
      assert.ok(b.ring.every(p=>pointInRing(...p,original.envelope)),b.id);
      assert.ok(b.trimmedMetres<=15);
    }
  }
});

import {isMoatCorridor} from '../dist/moat-data.js';
import {isGateApproach} from '../dist/gate-approaches.js';
test('east gate shops and residences on both sides keep the landscaped bank and bridge open',()=>{
  for(const street of ['上东关街','下东关街','学府西街','学府东街']){
    const group=rows.filter(b=>b.street===street);
    for(const sign of [-1,1])assert.ok(group.some(b=>sign*(b.z-b.roadPoint[1])>0));
    for(const b of group)for(const [x,z] of b.ring){
      assert.ok(!isMoatCorridor(x,z,2)&&!isGateApproach(x,z),b.id);
    }
  }
});
