import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {roadEvidenceFor} from '../dist/road-evidence.js';
import {addWestRailCrossings,westTrackMeetsSidewalk} from '../dist/rail-crossings.js';
import {buildCityRoadSurfaces} from '../dist/road-surfaces.js';
import {segments} from '../dist/geography.js';

test('the three mapped level crossings keep the road between two steel heads and sleepers off the road',()=>{
  const scene=new T.Scene(),roads=citySurfaceRoads.filter(r=>[1352347892,1352347893].includes(roadEvidenceFor(r).id));
  const covered=addWestRailCrossings(scene,roads);
  const tracked=scene.getObjectByName('西城新区 · 三处地图平交道口').userData.tracks;
  assert.deepEqual(tracked.flatMap(t=>t.crossings).sort(),[6417460726,6417460727,6417460728]);
  const roadMesh=buildCityRoadSurfaces(scene,roads.flatMap(r=>segments(r[3]).map(({start:a,end:b})=>({
    a,b,width:r[1],surface:'road-lane',markings:[],gaps:[],chainage:0,
  }))),{ground:()=>0,materialFor:()=>new T.MeshStandardMaterial()});
  const top=scene.getObjectByName('道口 · 轨头'),bed=scene.getObjectByName('道口 · 轨床'),ties=scene.getObjectByName('道口 · 路外轨枕');
  scene.updateMatrixWorld(true);
  const hit=(object,x,z)=>new T.Raycaster(new T.Vector3(x,.6,z),new T.Vector3(0,-1,0),0,.65).intersectObject(object,true)[0];
  for(const path of covered)for(const road of roads){
    for(const [i,[x,z]] of path.entries()){
      if(!road[3].some(p=>p[0]===x&&p[1]===z))continue;
      assert.ok(westTrackMeetsSidewalk(x,z));
      assert.ok(hit(roadMesh,x,z).point.y>hit(bed,x,z).point.y);
      assert.equal(hit(ties,x,z),undefined);
      const [ax,az]=path[i-1],[bx,bz]=path[i+1];
      const nx=-(bz-az)/Math.hypot(bx-ax,bz-az),nz=(bx-ax)/Math.hypot(bx-ax,bz-az);
      for(const side of [-1,1]){
        const sample=d=>hit(top,x+nx*d*side,z+nz*d*side);
        assert.equal(sample(.71),undefined);
        assert.ok(Math.abs(sample(.75).point.y-.126)<.001);
        assert.equal(sample(.81),undefined);
      }
    }
  }
  // Check the actual drawn head gauge on the straight part between vertices.
  const path=[...covered][0],a=path[1],b=path[2];
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(a[1]-b[1])/length,nz=(b[0]-a[0])/length;
  for(const side of [-1,1])for(const [offset,expected] of [[.716,false],[.719,true]]){
    assert.equal(!!hit(top,(a[0]+b[0])/2+nx*side*offset,(a[1]+b[1])/2+nz*side*offset),expected);
  }
});
