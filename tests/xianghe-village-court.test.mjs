import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {addXiangheVillageCourt,xiangheWorld,xiangheSite as site} from '../dist/xianghe-village-court.js';
import {createPavementSampler,createAvatarClearance} from '../dist/street-character.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {geographicToLocal} from '../dist/landmarks/coordinates.js';
import {cityRegionAt} from '../dist/city-plan-data.js';
import {clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {createRegionalLayout} from '../dist/regional-survey.js';

test('F03 south-facing courtyard matches the navigation apron and preserves the two photographed gates',()=>{
 const prior=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const scene=new T.Scene();let root;
 try{root=addXiangheVillageCourt(scene);}finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
 scene.updateMatrixWorld(true);
 assert.equal(cityRegionAt(...site.gate),'F03');
 const entrance=geographicToLocal([112.21052778110126,37.21648143925123],'GCJ-02');
 assert.ok(Math.hypot(entrance[0]-site.gate[0],entrance[1]-site.gate[1])<8);
 const records=root.userData.heightRecords;
 const regional=createRegionalLayout().roofs.filter(b=>Math.abs(b.x-site.gate[0])<150&&Math.abs(b.z-site.gate[1])<150);
 for(const record of records)assert.ok(regional.every(b=>!clearancePolygonsOverlap(b.ring,record.ring)));
 const blocked=createAvatarClearance(records.map(r=>[r.ring,r.height]),westGroundHeight),pave=createPavementSampler(scene,westGroundHeight);
 const at=(u,y,v)=>root.localToWorld(new T.Vector3(u,y,v));
 const hits=(a,b)=>new T.Raycaster(a,b.clone().sub(a).normalize(),0,a.distanceTo(b)).intersectObject(root,true);
 for(const u of [-.11,0,.11]){
  let foot=.027;
  for(let v=6.7;v>=-6;v-=.14){
   const [x,z]=xiangheWorld(u,v),h=pave(x,z,foot);
   assert.ok(Math.abs(h-foot)<.34,'approach steps at '+v);
   assert.ok(!blocked(x,h+1.65,z)&&!pave.blocked(x,z,h),'door passage at '+[u,v,h]);
   foot=h;
  }
  assert.equal(hits(at(u,1.66,4),at(u,1.66,-7)).length,0);
 }
 for(const [v,height] of [[1.40,.027],[1.11,.12],[.84,.23],[.49,.34]]){
  assert.ok(Math.abs(hits(at(0,.66,v),at(0,-.10,v))[0].point.y-root.position.y-height)<.006);
 }
 assert.ok(hits(at(site.westGate+.15,1.68,5),at(site.westGate+.15,1.68,-2)).length,'neighbour gate is closed');
 assert.ok(hits(at(-5,1.5,6),at(-5,1.5,-4)).length,'street wall remains solid');
 assert.equal(hits(at(0,2.91,6),at(0,2.91,0))[0]?.object.name,'祥和 · 金字题额');
 assert.ok(hits(at(-3.58,.85,.54),at(-3.58,4.05,.54)).length>0,'paired elevated pipes');
 const [houseX,houseZ]=xiangheWorld(-6,-12);
 assert.ok(blocked(houseX,1.65,houseZ));
 for(const [index,field] of site.fields.entries()){
  assert.ok(root.getObjectByName('通城街村边 · 俯视判读田块 '+(index+1)));
  assert.ok(!clearancePolygonsOverlap(field,site.apron));
  for(const roof of regional)assert.ok(!clearancePolygonsOverlap(field.map(p=>xiangheWorld(...p)),roof.ring));
 }
});
