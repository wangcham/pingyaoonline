import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {atlasFootprintRows} from '../dist/atlas-footprints-data.js';
import {atlasSource,atlasReviewStops,addAtlasFootprints,yuhuangTempleBuilding} from '../dist/atlas-footprints.js';
import {addSurveyShedRoof} from '../dist/west-link-district.js';
import {createRoadClearance} from '../dist/road-clearance.js';
import {regionalClearanceRoads} from '../dist/regional-survey.js';
import {westShoppingFrontageStreets} from '../dist/west-shopping-route.js';
import {campusCommerceShops,campusCommerceInfill} from '../dist/campus-commerce-data.js';
import {clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {cityPlanScope} from '../dist/city-plan-data.js';
import {pointInRing} from '../dist/geography.js';

const buildings=addAtlasFootprints(new T.Scene()),records=buildings.userData.heightRecords;
function area(ring){return Math.abs(ring.reduce((a,p,i)=>{const q=ring[(i+1)%ring.length];return a+p[0]*q[1]-q[0]*p[1];},0))/2;}

test('satellite contours are in local metres and infill clears the full transport corridors',()=>{
  assert.equal(atlasSource.source,'ours2');assert.equal(atlasSource.license,'CC BY-NC 4.0');
  assert.equal(records.length,atlasFootprintRows.filter(r=>r[2]).length);
  assert.ok(records.length>1000&&atlasFootprintRows.length>7000);
  const clearance=createRoadClearance([
    ...regionalClearanceRoads.map(([,w,n,line])=>['primary',w+18,n,line]),
    ...westShoppingFrontageStreets.map(([n,w,line])=>['primary',w+28,n,line])
  ]);
  for(const r of records){
    assert.ok(r.ring.every(p=>pointInRing(...p,cityPlanScope.boundary)),r.id+' outside work area');
    assert.ok(clearance.clear(r.ring),r.id+' roadway');
    assert.ok(r.height>=2.5&&r.height<100,r.id+' height');
  }
  for(const {name,target:[x,,z]} of atlasReviewStops){
    if(name.startsWith('玉皇庙'))assert.ok(pointInRing(x,z,yuhuangTempleBuilding[2]));
    else assert.ok(records.filter(r=>Math.hypot(x-r.x,z-r.z)<180).length>=10);
  }
});

test('the school shop footprints and their entrance aprons are free of added masses',()=>{
  for(const shop of [...campusCommerceShops,...campusCommerceInfill])for(const p of records){
    if(Math.abs(shop.x-p.x)>p.w/2+50||Math.abs(shop.z-p.z)>p.d/2+50)continue;
    for(const ring of [shop.ring,shop.apron])if(ring)assert.ok(!clearancePolygonsOverlap(p.ring,ring),shop.name+' '+p.id);
  }
});

test('rendered roof area agrees with source rings after subtracting courtyards',()=>{
  let actual=0,triangles=0;
  for(const mesh of buildings.children){
    const {attributes:{position,normal},index}=mesh.geometry;
    triangles+=index.count/3;
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
      if(normal.getY(a)!==1)continue;
      const ax=position.getX(a),az=position.getZ(a);
      const signed=(position.getZ(b)-az)*(position.getX(c)-ax)-(position.getX(b)-ax)*(position.getZ(c)-az);
      assert.ok(signed>=-.001,'outward roof winding');
      actual+=signed/2;
    }
  }
  const expected=records.reduce((s,r)=>s+area(r.ring)-r.holes.reduce((a,h)=>a+area(h),0),0);
  assert.ok(Math.abs(actual-expected)<expected*1e-5,`roof area ${actual} vs. ${expected}`);
  assert.ok(records.some(r=>r.holes.length));
  assert.ok(buildings.children.length<130&&triangles<35000);
});

test('shed ridges follow the long axis in both the immediate and detailed models',()=>{
  for(const [w,d] of [[11,34],[45,9]]){
    const p={w,d,x:23,z:57,angle:.4,roofColor:'#82939c'};
    const roofs=[],edges=[],batch={part:(...args)=>roofs.push(args),box:(...args)=>edges.push(args)};
    addSurveyShedRoof(batch,p,4.5);addSurveyShedRoof(batch,p,4.5,true);
    assert.deepEqual(roofs[0],roofs[1]);
    assert.equal(roofs[0][5],Math.max(w,d));
    assert.equal(roofs[0][8],.4+(d>w?Math.PI/2:0));
    assert.equal(edges.length,3);
  }
});
