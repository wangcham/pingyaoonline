import assert from 'node:assert/strict';
import * as T from 'three';
import {addSecondSchool,secondSchoolSurvey,secondSchoolBuildings,secondSchoolField} from '../dist/second-school.js';
import {clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {pointInRing} from '../dist/geography.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {geographicToLocal} from '../dist/landmarks/coordinates.js';
import {createPavementSampler,createStreetCharacter} from '../dist/street-character.js';
const noop=()=>{},ctx=new Proxy({},{get:()=>noop});globalThis.document={createElement:()=>({getContext:()=>ctx})};
const scene=new T.Scene(),school=addSecondSchool(scene),d=school.root.userData.campusDetails;
const boundary=secondSchoolSurvey.boundary.map(([x,z])=>[x+1858,z-156]);
const field=Array.from({length:96},(_,i)=>{const t=i*Math.PI/48,x=47*Math.cos(t),z=25*Math.sin(t);return [secondSchoolField.u+x*Math.cos(.108)+z*Math.sin(.108),secondSchoolField.v-x*Math.sin(.108)+z*Math.cos(.108)];});
const buildings=secondSchoolBuildings.map(b=>clearanceRect(b.u,b.v,b.w,b.d,b.rotation));
// Independently project the checked satellite screenshot anchors (GCJ-02,
// zoom 19, 1280x720), rather than just repeating model dimensions in a test.
function satellitePoint(x,y){
 const n=256*2**19,lon=112.167806,lat=37.202716;
 const px=(lon+180)/360*n+x-640,py=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*n+y-360;
 const [wx,wz]=geographicToLocal([px/n*360-180,Math.atan(Math.sinh(Math.PI*(1-2*py/n)))*180/Math.PI],'GCJ-02');
 return [wx+1858,wz-156];
}
for(const [id,x,y,tolerance] of [['main-south',444,557,8],['main-west',218,243,3],['central-north',599,205,4],['central-south',699,310,8]]){
 const b=secondSchoolBuildings.find(b=>b.id===id),q=satellitePoint(x,y);
 assert.ok(Math.hypot(b.u-q[0],b.v-q[1])<tolerance,id+' drifted away from the checked satellite roof');
}
const trackPoint=satellitePoint(934,508);
assert.ok(Math.hypot(secondSchoolField.u-trackPoint[0],secondSchoolField.v-trackPoint[1])<2);
const mainRecord=school.root.userData.heightRecords.find(b=>b.id==='second-school-main-south');
assert.ok(mainRecord.height>20&&mainRecord.levels===6,'rendered height must retain the photo-observed six storeys');
const mainEntry=school.root.userData.campusRefinement.entrances.find(e=>e.building==='second-school-main-south');
assert.ok(mainEntry.position[2]<secondSchoolBuildings.find(b=>b.id==='main-south').v,'main entrance faces north toward the school gate');
const main=secondSchoolBuildings.find(b=>b.id==='main-south');
assert.equal(main.levels,6,'school-published facade has six storeys');
assert.ok(main.mainTeaching,'red main teaching block is distinct from the pale three-storey blocks');
assert.ok(secondSchoolBuildings.filter(b=>b.id.startsWith('main-front-')).every(b=>b.v<main.v),'main wings project north toward the gate, not south behind the building');
assert.ok(secondSchoolBuildings.find(b=>b.id==='main-west').u< -30,'west classroom must not be shifted east to make room for an invented alley');
assert.ok(!secondSchoolBuildings.some(b=>b.id.startsWith('annex-')),'open eastern courts must not contain the old residential annex placeholders');
for(let i=0;i<buildings.length;i++)for(let j=i+1;j<buildings.length;j++){const a=secondSchoolBuildings[i],b=secondSchoolBuildings[j];assert.ok(!clearancePolygonsOverlap(clearanceRect(a.u,a.v,a.w,a.d,a.rotation,-.02),clearanceRect(b.u,b.v,b.w,b.d,b.rotation,-.02)),'school building volumes overlap');};
for(const ring of buildings){assert.ok(ring.every(p=>pointInRing(...p,boundary)));assert.ok(!clearancePolygonsOverlap(ring,field),'annex overlaps track');}
for(const ring of [...d.paths,...d.gardens,...d.furniture.map(p=>p.ring)]){assert.ok(ring.every(p=>pointInRing(...p,boundary)));assert.ok(![...buildings,field].some(b=>clearancePolygonsOverlap(ring,b)),'detail occupies a building or track');}
for(const p of d.furniture)assert.ok(!d.paths.some(r=>clearancePolygonsOverlap(p.ring,r)),'furniture blocks a path');
assert.ok(d.paths.length>10&&d.gardens.length>=4&&d.furniture.some(p=>p.kind==='cycle-shelter'));
scene.updateMatrixWorld(true);
// Follow the school's real rendered solids up from the courtyard. A shallow
// doorstep, floating risers or a sealed ground-floor landing fail these checks.
const sampler=createPavementSampler(scene,westGroundHeight);
// Approach each original fence panel on both sides, including oblique runs.
for(const [u,v] of d.fences){
 const x=u+secondSchoolSurvey.origin[0],z=v+secondSchoolSurvey.origin[1];
 for(const side of [-1,1]){
  const hit=[[side,0],[0,side]].some(([dx,dz])=>
   sampler.blocksStep({x:x+.57*dx,z:z+.57*dz},x+.43*dx,z+.43*dz,westGroundHeight(x,z)));
  assert.ok(hit,'campus fence at '+[x,z,side]);
 }
}
const northFaceZ=-main.d/2;
function stairPoint(x,z){
 return [mainRecord.x+x*Math.cos(main.rotation)+z*Math.sin(main.rotation),
         mainRecord.z-x*Math.sin(main.rotation)+z*Math.cos(main.rotation)];
}
const climb=[];
let standing;
for(let z=northFaceZ-13.5;z<=northFaceZ-1.5;z+=.13){
 const [x,wz]=stairPoint(0,z);
 const top=sampler(x,wz,standing);
 if(standing!==undefined){
  assert.ok(top>=standing-.04&&top-standing<.35,'stair heights should rise continuously toward the landing');
  assert.ok(!sampler.blocked(x,wz,standing),'riser or obstacle blocks the stair centerline');
 }
 standing=top;climb.push(top);
}
assert.ok(standing-climb[0]>3&&new Set(climb.map(y=>y.toFixed(2))).size>=17,'front stair must reach the upper floor in distinct treads');
// The upper side rails block a walker on the landing. The entrance below
// the very same railing must still be reachable from the courtyard.
for(const side of [-1,1]){
 const [x,z]=stairPoint(side*8,northFaceZ-2.7),[u,v]=stairPoint(side*8.14,northFaceZ-2.7);
 assert.ok(sampler.blocksStep({x,z},u,v,standing),'upper landing handrail must stop lateral movement');
 assert.ok(!sampler.blocksStep({x,z},u,v,sampler(x,z)),'open porch below the handrail');
}
for(let z=northFaceZ-1.5;z>=northFaceZ-13.5;z-=.13){
 const [x,wz]=stairPoint(0,z),top=sampler(x,wz,standing);
 assert.ok(Math.abs(top-standing)<.35&&!sampler.blocked(x,wz,standing),'steps must also descend into the courtyard');
 standing=top;
}
for(let x=-9.5;x<=0;x+=.5){
 const [wx,wz]=stairPoint(x,northFaceZ-2.7),floor=sampler(wx,wz);
 assert.ok(floor<mainRecord.base+.65&&!sampler.blocked(wx,wz,floor),'side approach below landing must stay on the ground floor');
}
// Use the normal movement controls as well as the surface probes. This
// catches a regression where the feet sample the treads but WASD stays below.
const rig={scene:new T.Group(),animations:['idle','walk','run'].map(name=>new T.AnimationClip(name,1,[]))};
const walker=createStreetCharacter(new T.Scene(),westGroundHeight,rig,()=>false,sampler);
const camera=new T.PerspectiveCamera(),bounds=new T.Vector3(20000,20000,20000);
const [startX,startZ]=stairPoint(0,northFaceZ-14.5),[doorX,doorZ]=stairPoint(0,northFaceZ);
assert.ok(walker.teleport([startX,2,startZ],[doorX,2,doorZ]));
const streetY=walker.root.position.y;
const move=key=>{
 const keys=new Set([key]),min=bounds.clone().negate();
 for(let i=0;i<173;i++)walker.update(.05,keys,camera,min,bounds);
};
move('KeyW');
assert.ok(walker.root.position.y>streetY+3,'walking up the flight must put the avatar on the landing');
move('KeyS');
assert.ok(Math.abs(walker.root.position.y-streetY)<.3,'walking back down must return the avatar to the courtyard');
// Field remains above the terrain-following campus slab (regression for occlusion).
for(const [u,v] of [[133,94],[133,80],[110,94]]){
 const ray=new T.Raycaster(new T.Vector3(-1858+u,40,156+v),new T.Vector3(0,-1,0),0,80),hits=ray.intersectObject(school.root,true);
 assert.ok(hits.length&&hits[0].point.y>westGroundHeight(-1858+u,156+v)+.19,'campus slab must not hide the field');
 const turf=hits.find(h=>h.object.material.color.getHexString()==='5b8059');assert.ok(turf,'turf must exist at field probe');
 assert.ok(!hits.some(h=>h.object.material.color.getHexString()==='a8aa8b'&&h.point.y>=turf.point.y),'base ground hides turf');
}
// Pedestrians pass the freestanding central stone on either side.
for(const offset of [-9.5,9.5]){
 const x=-1858+offset, eye=new T.Vector3(x,westGroundHeight(x,151)+1.68,151);
 const end=new T.Vector3(x,westGroundHeight(x,181)+1.68,181),direction=end.clone().sub(eye);
 const ray=new T.Raycaster(eye,direction.clone().normalize(),0,direction.length());
 assert.equal(ray.intersectObject(school.root,true).length,0,'forecourt passage blocked at '+offset);
}
let draws=0,triangles=0;school.root.traverse(o=>{if(!o.isMesh)return;draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);assert.ok(Array.from(o.geometry.attributes.position.array).every(Number.isFinite));});
assert.ok(draws<100&&triangles<500000);
school.setNight(true);school.update({position:new T.Vector3(-1858,2,156)});assert.ok(school.root.children.some(o=>o.isPointLight&&o.visible));school.setNight(false);assert.ok(school.root.children.filter(o=>o.isPointLight).every(o=>!o.visible));
school.dispose();school.dispose();assert.equal(scene.children.length,0);
console.log(JSON.stringify({buildings:buildings.length,paths:d.paths.length,gardens:d.gardens.length,facilities:d.furniture.length,fencePanels:d.fences.length,draws,triangles,trackClear:'passed',gateClear:'passed'}));
