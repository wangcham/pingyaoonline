import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {photoWalk,photoVerdict,shuttleVerdict} from '../dist/town-trails.js';
import {showAtYingxun} from '../dist/yingxun-show.js';
import {audienceFraction,spectatorPlaces,pingyaoMinutes} from '../dist/yingxun-audience.js';
import {pancakeTime} from '../dist/pingyao-mornings.js';
import {communityCourts} from '../dist/community-courts.js';
import {landPatch,openLandClear} from '../dist/open-land.js';
import {occupiedLand} from '../dist/open-land-data.js';
import {townStops} from '../dist/local-business.js';

test('Regular 20:00 show, Beijing clock rollover, arrivals and dispersal',()=>{
 assert.equal(pingyaoMinutes(Date.parse('2026-12-15T12:00:00Z')),1200);
 assert.equal(pingyaoMinutes(Date.parse('2026-12-15T16:00:00Z')),0);
 assert.deepEqual([1199,1200,1217,1218].map(showAtYingxun),[false,true,true,false]);
 assert.deepEqual([1180,1190,1200,1218,1223,1228].map(audienceFraction),[0,.5,1,1,.5,0]);
 const audience=spectatorPlaces();assert.equal(audience.length,80);
 for(const {x,z,yaw} of audience){
  assert.ok(Math.abs(x+43-(z-695)*.18)>4);
  assert.ok(Math.cos(yaw)<0);
 }
});
test('Photo stops, camera direction, time windows and transport guards',()=>{
 assert.deepEqual([359,360,539,540].map(pancakeTime),[false,true,true,false]);
 assert.ok(communityCourts.every(p=>p.clear));assert.equal(photoWalk.length,6);
 for(const [i,stop] of photoWalk.entries()){
  const eye=new T.Vector3(...stop.eye),aim=new T.Vector3(...stop.target).sub(eye).normalize(),m=i===0?360:i===5?1200:850;
  assert.equal(photoVerdict(stop,eye,aim,m),'');
  assert.ok(photoVerdict(stop,eye,aim.negate(),m));
 }
 const stop=townStops[0],car={driving:true,spec:{id:'sedan'},speed:0,position:new T.Vector3(...stop.eye)};
 assert.equal(shuttleVerdict(car,stop),'');
 assert.ok(shuttleVerdict({...car,speed:2},stop));assert.ok(shuttleVerdict(car,townStops[1]));
 assert.ok(shuttleVerdict({...car,spec:{id:'helicopter'}},stop));
});
test('Infill respects the geometry mask and county limits',()=>{
 const {x0,z0,step,cols,runs}=occupiedLand;
 for(const run of runs.split(',').filter((_,i)=>i%400===0)){
  const n=parseInt(run.split('.')[0],36);
  assert.equal(openLandClear(x0+(n%cols+.5)*step,z0+(Math.floor(n/cols)+.5)*step,0),false);
 }
 assert.equal(openLandClear(x0,z0,1),false);
 // No generic grove in the dedicated Liu Xi pocket garden or across its paths.
 for(const [x,z] of [[-2004,1284],[-2004,1308],[-1980,1284]])assert.equal(landPatch((x-12)/24,(z-12)/24),undefined);
 const seen=new Set();
 for(let i=-165;i<90;i+=2)for(let j=-110;j<96;j+=2){
  const patch=landPatch(i,j);if(!patch)continue;
  seen.add(patch.kind);
  assert.ok(openLandClear(patch.x,patch.z,patch.kind==='grove'?3:11));
 }
 assert.equal(seen.size,4);
});
