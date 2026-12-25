import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {atlasFootprintRows} from '../dist/atlas-footprints-data.js';
import {atlasSource,atlasReviewStops,addAtlasFootprints,addReviewedGaps,yuhuangTempleBuilding} from '../dist/atlas-footprints.js';
import {mapData} from '../dist/map-data.js';
import {regionalAlleys,regionalOpenGround} from '../dist/regional-survey.js';
import {openLandClear,buildLandTile} from '../dist/open-land.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {addSurveyShedRoof} from '../dist/west-link-district.js';
import {createRoadClearance} from '../dist/road-clearance.js';
import {regionalClearanceRoads} from '../dist/regional-survey.js';
import {westShoppingFrontageStreets} from '../dist/west-shopping-route.js';
import {campusCommerceShops,campusCommerceInfill} from '../dist/campus-commerce-data.js';
import {clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {cityPlanScope} from '../dist/city-plan-data.js';
import {pointInRing} from '../dist/geography.js';

const buildings=addAtlasFootprints(new T.Scene()),records=buildings.userData.heightRecords;
test('reviewed infill keeps the original road network, yards, plants and rail clear',()=>{
  const gaps=addReviewedGaps(new T.Scene()).userData.heightRecords;
  assert.deepEqual(gaps.map(p=>p.id),['atlas-528','atlas-4619','atlas-6361','atlas-6639']);
  const clearance=createRoadClearance([
    ...regionalClearanceRoads.map(([,w,n,line])=>['primary',w+18,n,line]),
    ...citySurfaceRoads.map(([,w,n,line])=>['primary',w+8,n,line]),
    ...regionalAlleys.map(p=>['primary',p.width+4,p.id,p.points]),
    ...mapData.rail.map(line=>['primary',25,'rail',line]),
    ...mapData.water.map(([w,line])=>['primary',w+12,'water',line])
  ]);
  const occupied=[...records.map(p=>p.ring),...mapData.areas.map(p=>p[1]),...regionalOpenGround.map(p=>p.ring)];
  for(const p of gaps){
    assert.ok(clearance.clear(p.ring),p.id);
    assert.ok(!occupied.some(other=>clearancePolygonsOverlap(p.ring,other)),p.id);
    occupied.push(p.ring);
    const {x,z,w,d}=p;
    assert.ok(openLandClear(x,z,Math.max(w,d)/2+1),p.id);
    const bounds=new T.Box3(new T.Vector3(x-w/2-.25,-Infinity,z-d/2-.25),new T.Vector3(x+w/2+.25,Infinity,z+d/2+.25));
    for(let i=Math.floor((x-w/2-5)/192);i<=Math.floor((x+w/2+5)/192);i++)
      for(let j=Math.floor((z-d/2-5)/192);j<=Math.floor((z+d/2+5)/192);j++){
        const tile=buildLandTile(i,j),m=new T.Matrix4();
        tile.updateMatrixWorld();
        tile.traverse(o=>{
          if(!o.isMesh)return;
          o.geometry.computeBoundingBox();
          for(let n=0;n<(o.count??1);n++){
            if(o.isInstancedMesh)o.getMatrixAt(n,m);else m.identity();
            const box=o.geometry.boundingBox.clone().applyMatrix4(m).applyMatrix4(o.matrixWorld);
            assert.ok(!bounds.intersectsBox(box),p.id+' overlaps existing land detail');
          }
        });
      }
  }
});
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
