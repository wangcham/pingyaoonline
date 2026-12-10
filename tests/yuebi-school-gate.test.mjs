import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {yuebiWorld,yuebiLocal,yuebiGateStop,yuebiPublicLane,yuebiReplacedAtlasIds,addYuebiSchoolGate} from '../dist/yuebi-school-gate.js';
import {campusNeighbourhoodStops} from '../dist/campus-neighbourhood.js';
import {cityRegionAt} from '../dist/city-plan-data.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {createRegionalLayout} from '../dist/regional-survey.js';
import {segments,projectOnSegment} from '../dist/geography.js';
import {addAtlasFootprints} from '../dist/atlas-footprints.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';
import {landscapeWalkingHeight} from '../dist/moat-terrain.js';

test('岳壁二中南门保留东侧估算楼外段、西侧蓝顶替换原高度、村路与已测道路相接',()=>{
 const ring=createRegionalLayout().roofs.find(q=>q.id==='regional-east-gate-81').ring.map(p=>yuebiLocal(...p));
 assert.ok(Math.abs(Math.min(...ring.map(p=>p[0]))-44.7)<.01);
 assert.ok(Math.max(...ring.map(p=>p[0]))>101.65);
 const whole=addAtlasFootprints(new T.Scene()).userData.heightRecords;
 const selected=addAtlasFootprints(new T.Scene(),yuebiReplacedAtlasIds).userData.heightRecords;
 const removed=whole.filter(p=>yuebiReplacedAtlasIds.has(p.sourceId));
 assert.equal(removed.length,1);assert.equal(removed[0].height,6.7);
 assert.ok(removed[0].ring.map(p=>yuebiLocal(...p)).every(([u,v])=>u> -40.2&&u< -13.05&&v> -17.6&&v<.18));
 assert.deepEqual(selected.map(p=>p.id),whole.filter(p=>p.id!==removed[0].id).map(p=>p.id));
 const village=citySurfaceRoads.find(r=>r[3].some(([x,z])=>x===1603.5&&z===1138.9)&&r[3].some(([x,z])=>x===1357.9&&z===940.4));
 assert.ok(segments(village[3]).some(s=>projectOnSegment(yuebiPublicLane[3][0],s).distance<.06));
 assert.equal(cityRegionAt(...yuebiWorld(2.45,-1.2)),'D01');
 assert.equal(campusNeighbourhoodStops.find(p=>p.id===yuebiGateStop.id),yuebiGateStop);
});

test('校门前四幅牌面可读，街道、东侧巷口与门槛连续，门柱和收拢门扇有实体',()=>{
 const prior=globalThis.document,noop=()=>{},ctx=new Proxy({},{get:(obj,k)=>obj[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),root=addYuebiSchoolGate(scene);scene.updateMatrixWorld(true);
  const meshes=[];scene.traverseVisible(m=>{if(m.isMesh)meshes.push(m);});
  const point=(u,y,v)=>{const [x,z]=yuebiWorld(u,v);return new T.Vector3(x,y,z);};
  const first=(from,to)=>{const d=to.clone().sub(from);return new T.Raycaster(from,d.clone().normalize(),.001,d.length()+.014).intersectObjects(meshes,false)[0];};
  const camera=new T.PerspectiveCamera(56,1.6,.1,9000);camera.position.set(...yuebiGateStop.eye);camera.lookAt(...yuebiGateStop.target);camera.updateMatrixWorld();
  const panels=root.getObjectByName('岳壁二中校名与告示');
  assert.deepEqual(panels.userData.panels.map(p=>p.id),['school','blueNotice','notice','noSmoking']);
  for(const p of panels.userData.panels){const target=point(p.u,p.y,p.v),projected=target.clone().project(camera);
   assert.equal(first(camera.position,target)?.object,panels,p.id);
   assert.ok(Math.abs(projected.x)<.94&&Math.abs(projected.y)<.94);
  }
  const records=collectBuildingRecords(root),solid=createAvatarClearance(records.map(r=>[r.ring,r.height]),landscapeWalkingHeight);
  for(const [u,v] of [[-.97,-1.15],[6.35,-1.15],[-3.86,-1.15],[-2.37,-1.28],[4.79,-1.30],[-31,-9],[22,-9]]){const p=point(u,1.3,v);assert.ok(solid(p.x,p.y,p.z));}
  const pavement=createPavementSampler(scene,landscapeWalkingHeight);
  const walk=(u0,v0,u1,v1,n)=>{
   let feet=.168;
   for(let i=0;i<=n;i++){
    const u=u0+(u1-u0)*i/n,v=v0+(v1-v0)*i/n,p=point(u,1.3,v),next=pavement(p.x,p.z,feet);
    assert.ok(next>.145&&next<.236&&Math.abs(next-feet)<.12,'surface '+[u,v]);
    assert.equal(pavement.blocked(p.x,p.z,feet),false,'collision '+[u,v]);
    for(const [x,z] of [[0,0],[.27,0],[-.27,0],[0,.27],[0,-.27]])assert.equal(solid(p.x+x,next+1,p.z+z),false,'wall '+[u,v]);
    feet=next;
   }
  };
  for(const u of [.45,1.55,2.95]){walk(u,8.5,u,-8,92);assert.equal(first(point(u,1.55,4.5),point(u,1.55,-8)),undefined);}
  for(const dv of [-.70,0,.70])walk(-52.02,4.76+dv,41.5,4.45+dv,470);
  walk(41.5,4.45,41.5,-45,260);
  for(const [u,min,max] of [[-25,3.20,3.68],[26,3.20,3.68]]){const h=first(point(u,10,-8),point(u,0,-8));assert.ok(h&&h.point.y>=min&&h.point.y<=max);}
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
