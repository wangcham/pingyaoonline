import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {roadEvidenceFor} from '../dist/road-evidence.js';
import {oldTownStonePavingRuns,surveyedPavingWidth} from '../dist/street-survey.js';
import {addOldTownStreetDetails} from '../dist/old-town-streets.js';
import {oldTownFrontages} from '../dist/old-town-streets-data.js';
import {changshengFront,changshengRing} from '../dist/changshengyuan-winery.js';
import {landmarkRecords} from '../dist/landmarks/data.js';
import {segments,sample,projectOnSegment} from '../dist/geography.js';
import {buildCityRoadSurfaces} from '../dist/road-surfaces.js';

test('the five-metre South Street paving leaves the shop wall lines and the shared junctions intact',()=>{
  const road=citySurfaceRoads.find(r=>roadEvidenceFor(r).id===180972563),lines=segments(road[3]);
  assert.equal(surveyedPavingWidth(road),5);
  assert.equal(road[1],7,'the layout used for frontages stays separate from the paving');
  const mappedLaneWidths=new Map([[751432145,3.5],[751432144,3.0],[180972557,3.5]]);
  for(const other of citySurfaceRoads)if(other!==road){
    assert.equal(surveyedPavingWidth(other),mappedLaneWidths.get(roadEvidenceFor(other).id)??other[1]);
  }
  // The winery used to face a side alley. Its photographed east front now
  // faces this street. Five of the old 132 anonymous fronts occupied the
  // roofless archaeological display north of Yingxun Gate.
  const winery=oldTownFrontages.filter(p=>p.street==='南大街'&&p.winery);
  assert.equal(winery.length,1);
  assert.deepEqual(winery[0].ring,changshengRing);
  assert.ok(Math.hypot(winery[0].x+Math.sin(winery[0].angle)*winery[0].d/2-changshengFront.x,
    winery[0].z+Math.cos(winery[0].angle)*winery[0].d/2-changshengFront.z)<.001);
  const southFronts=oldTownFrontages.filter(p=>p.street==='南大街'&&!p.winery);
  assert.equal(southFronts.length,132-5);
  for(const p of southFronts){
    const front=[p.x+Math.sin(p.angle)*p.d/2,p.z+Math.cos(p.angle)*p.d/2];
    assert.ok(lines.some(l=>Math.abs(projectOnSegment(front,l).distance-5.6)<.001),'shop retains its former distance from the road axis');
  }

  const scene=new T.Scene(),junctions=new Set(road[3].map(p=>p.join(',')));
  const roads=citySurfaceRoads.filter(r=>r[3].some(p=>junctions.has(p.join(','))));
  const runs=roads.flatMap(r=>segments(r[3]).map(({start:a,end:b})=>({
    a,b,width:surveyedPavingWidth(r),surface:'ancient-paving',markings:[],gaps:[],chainage:0,
  })));
  const ground=buildCityRoadSurfaces(scene,runs,{ground:()=>0,materialFor:()=>new T.MeshStandardMaterial()});
  const oldDocument=globalThis.document,noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  const p=lines[4],mid=sample(p,51.2/p.length),forward=[(p.end[0]-p.start[0])/p.length,(p.end[1]-p.start[1])/p.length];
  const facingShops=southFronts.filter(shop=>Math.hypot(shop.x-mid[0],shop.z-mid[1])<11);
  assert.equal(facingShops.length,2);
  let overlay;
  try{overlay=addOldTownStreetDetails(scene,{frontages:facingShops,routes:[road]});}
  finally{if(oldDocument)globalThis.document=oldDocument;else delete globalThis.document;}
  scene.updateMatrixWorld(true);
  const hits=(root,[x,z])=>new T.Raycaster(new T.Vector3(x,.35,z),new T.Vector3(0,-1,0),0,.35).intersectObject(root,true);
  const heights=(root,point)=>hits(root,point).map(hit=>hit.point.y);
  const normal=offset=>[mid[0]-forward[1]*offset,mid[1]+forward[0]*offset];
  for(const side of [-1,1]){
    assert.ok(heights(ground,normal(side*2.48)).length>0);
    assert.equal(heights(ground,normal(side*2.52)).length,0);
    assert.equal(hits(overlay.root,normal(side*2.48))[0].object.material.name,'街巷磨面青石板');
    for(const offset of [2.52,3,3.49,3.51,4.35]){
      const [top]=hits(overlay.root,normal(side*offset));
      assert.equal(top.object.material.name,'院落错缝青砖');
      assert.ok(Math.abs(top.point.y-.167)<.0001,'brick apron meets the road at its original walking level');
    }
    assert.equal(heights(overlay.root,normal(side*3).map((v,i)=>v+forward[i]*13)).length,0,'no frontage here to extend');
    assert.ok(heights(overlay.root,normal(side*(2.5-.18))).some(y=>y>.20),'drain follows the new edge');
  }
  for(const point of [road[3][4],road[3][6],landmarkRecords.find(p=>p.id==='tower').position]){
    assert.ok(heights(ground,point).some(y=>Math.abs(y-.1075)<.001),'connected road at junction or tower');
    assert.equal(heights(overlay.root,point).length,0,'no overlapping main street overlay at junction or tower');
  }
  assert.deepEqual(oldTownStonePavingRuns(road[2],lines[6],road[1]),[],'the two adjacent junction mouths occupy the entire short segment');
  overlay.dispose();
});
