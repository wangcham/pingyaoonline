import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addLicunTemple,licunRoofs,licunVillageRoofs} from '../dist/licun-temple.js';
import {licunWorld} from '../dist/licun-layout.js';
import {createAvatarClearance} from '../dist/street-character.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {roadEvidenceFor} from '../dist/road-evidence.js';
import {createRegionalLayout} from '../dist/regional-survey.js';
import {segments,projectOnSegment,pointInRing} from '../dist/geography.js';
import {clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {yuhuangTempleBuilding} from '../dist/atlas-footprints.js';
import {cityRegionAt} from '../dist/city-plan-data.js';

test('里村庙院保留露天院地、三个独立屋脊以及临巷屋面净空',()=>{
  const scene=new T.Scene(),site=addLicunTemple(scene);
  scene.updateMatrixWorld(true);
  const rec=site.userData.heightRecords;
  assert.equal(rec.length,licunRoofs.length+licunVillageRoofs.length);
  assert.equal(rec.filter(r=>r.buildingType==='place_of_worship').length,3);
  const blocked=createAvatarClearance(rec.map(r=>[r.footprint,r.height]),()=>0);
  const [ox,oz]=licunWorld(0,0);
  const roads=citySurfaceRoads.flatMap(([,w,,line])=>segments(line).map(s=>({s,w})))
    .filter(({s})=>projectOnSegment([ox,oz],s).distance<100);
  assert.ok(roads.length>=3);
  for(const [i,r] of rec.entries()) {
    assert.equal(cityRegionAt(r.x,r.z),'F01');
    assert.ok(blocked(r.x,1.65,r.z));
    assert.ok(r.footprint.every(p=>roads.every(({s,w})=>projectOnSegment(p,s).distance>w/2)));
    for(const q of rec.slice(i+1))assert.ok(!clearancePolygonsOverlap(r.footprint,q.footprint));
  }
  const down=new T.Vector3(0,-1,0),ray=new T.Raycaster();
  function top(u,v) {
    const [x,z]=licunWorld(u,v);
    ray.set(new T.Vector3(x,12,z),down);
    return ray.intersectObject(site,true)[0]?.point.y;
  }
  let previouslySolid=0;
  for(let u=-9;u<=-2;u++)for(let v=-4;v<=9;v++){
    const [x,z]=licunWorld(u,v);
    if(pointInRing(x,z,yuhuangTempleBuilding[2]))previouslySolid++;
    assert.ok(!blocked(x,1.65,z)&&Math.abs(top(u,v)-.045)<.002);
  }
  assert.ok(previouslySolid>95);
  for(const r of licunRoofs) {
    const u=(r.u0+r.u1)/2,v=(r.v0+r.v1)/2;
    const along=r.transverse?[2,0]:[0,2],cross=[along[1],along[0]];
    assert.ok(Math.abs(top(u,v)-top(u+along[0],v+along[1]))<.002);
    for(const s of [-1,1])assert.ok(top(u,v)-top(u+s*cross[0],v+s*cross[1])>.4);
  }
  const rows=createRegionalLayout().roofs.filter(r=>r.id==='regional-northwest-edge-1912'||r.id==='regional-northwest-edge-1914');
  assert.equal(rows.length,2);
  for(const row of rows){
    for(const p of [licunWorld(44,8),licunWorld(44,46)])assert.ok(!pointInRing(...p,row.ring));
    assert.ok(row.w>65);
  }
  const lines=new Map(citySurfaceRoads.filter(r=>r.osmPoints).map(r=>[roadEvidenceFor(r).id,r[3]]));
  for(const id of [1450127680,1450127681]){
    const cross=lines.get(id);
    for(const other of [541642537,1450127679])assert.ok(cross.some(p=>lines.get(other).includes(p)));
  }
});
