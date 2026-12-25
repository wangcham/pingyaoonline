import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addYiyuanStationeryRow,yiyuanParkStops,yiyuanStationeryWorld as world} from '../dist/yiyuan-stationery-row.js';
import {yiyuanTables} from '../dist/yiyuan-park.js';
import {schoolStreetFixtures} from '../dist/school-street-layout.js';
import {yiyuanParkFurniture} from '../dist/school-street-life.js';
import {addPingnanFurniture} from '../dist/pingnan-street-furniture.js';
import {addCampusNeighbourhood} from '../dist/campus-neighbourhood.js';
import {campusNeighbourhoodData as data} from '../dist/campus-neighbourhood-data.js';
import {createPavementSampler} from '../dist/street-character.js';
import {createOpenLand,landPatch} from '../dist/open-land.js';
import {buildingRoadClearance,clearanceRect,clearancePolygonsOverlap as overlap} from '../dist/road-clearance.js';

test('艺苑东街南排住宅、校外车棚和小游园保留树池与道路，双球台两侧可通行',()=>{
 const prev=globalThis.document;
 const ctx=new Proxy({measureText:()=>({width:84})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const area=clearanceRect(...world(103,12),92,45,.18);
  const near=p=>p.ring&&overlap(area,p.ring);
  const scene=new T.Scene(),row=addYiyuanStationeryRow(scene);
  const {courts,park}=row.root.userData;
  const street=schoolStreetFixtures.filter(near),sidewalks=data.sidewalks.filter(near),details=data.details.filter(near);
  const lifted=street.map(yiyuanParkFurniture);
  assert.equal(lifted.filter((q,i)=>q.y>street[i].y).length,6);
  assert.equal(lifted.find(q=>q.kind==='cycle-bay'&&q.variant===19).y,.167);
  const furniture=addPingnanFurniture(scene,lifted);
  const block=addCampusNeighbourhood(scene,{sidewalks,details,lanes:[],links:[],facades:[]});
  const patch=landPatch(-24,106);
  assert.equal(patch.kind,'residential');
  const update=createOpenLand(scene);
  for(let i=0;i<9;i++)update({x:patch.x,y:1.9,z:patch.z},false);
  const occupied=[...street,...sidewalks,...details,...courts,{kind:'residential',ring:clearanceRect(patch.x,patch.z-3,17.15,9.15)}];
  for(const side of [-1,1])occupied.push({kind:'planter',ring:clearanceRect(patch.x+side*6.3,patch.z+6,4.5,3)});
  for(const [i,p] of park.entries()){
   assert.ok(buildingRoadClearance.clear(p.ring));
   for(const b of [...park.slice(i+1),...occupied])assert.ok(!overlap(p.ring,b.ring),[p.kind,p.u,p.v,b.kind].join());
  }
  for(const [key,n] of [['bench',11],['bed',10],['bins',4],['raised-bed',2],['vine-post',8],['rack-post',4],['ping-pong',2]])
   assert.equal(park.filter(q=>q.kind===key).length,n,key);
  scene.updateMatrixWorld(true);
  const sample=createPavementSampler(scene,()=>0);
  const route=(u,v,x,z)=>{
   let last=.17;
   const n=Math.ceil(Math.hypot(x-u,z-v)*6);
   for(let i=0;i<=n;i++){
    const a=u+(x-u)*i/n,b=v+(z-v)*i/n;
    const [wx,wz]=world(a,b),h=sample(wx,wz,last);
    assert.ok(h>.115&&Math.abs(h-last)<.148,[a,b,h,last].join());
    assert.ok(!sample.blocked(wx,wz,h),[a,b,'obstacle'].join());
    last=h;
   }
  };
  for(const d of [-.53,0,.53]){
   route(65.721+d,-6.716,65.721+d,28.463);
   route(63.389,19.733+d,141.854,18.616+d);
   route(92.485+d,-15.673,92.485+d,19.78);
   route(140.341+d,-3.101,140.341+d,27.811);
   route(92.163,-1.673+d,139.483,-1.673+d);
   route(95.859,3.127+d,107.407,3.127+d);
   route(115.328+d,-1.583,115.328+d,18.831);
   route(77.127+d,18.917,79.069+d,8.107);
   for(const [u,v] of yiyuanTables)for(const k of [-1,1])route(u+d,v+1.986*k,u+d,v+3.741*k);
  }
  route(123.566,8.434,136.391,8.104);
  assert.equal(yiyuanParkStops.length,20);
  for(const {eye,name} of yiyuanParkStops)assert.ok(!sample.blocked(eye[0],eye[2],.18),name);
  for(const [u,v] of yiyuanTables){
   const hit=(du,dv)=>{
    const [x,z]=world(u+du,v+dv);
    return new T.Raycaster(new T.Vector3(x,1.8,z),new T.Vector3(0,-1,0),0,1.42).intersectObject(row.root,true)[0].point.y;
   };
   assert.ok(Math.abs(hit(.454,-.721)-.95)<.006);
   assert.ok(Math.abs(hit(0,0)-1.108)<.012);
  }
  block.dispose();furniture.dispose();
 }finally{if(prev)globalThis.document=prev;else delete globalThis.document;}
});

test('平南路和艺苑街的暖光位于原挑臂灯下，日间灯罩恢复原色',()=>{
 const scene=new T.Scene(),lamps=schoolStreetFixtures.filter(p=>p.kind==='lamp').map(yiyuanParkFurniture);
 const street=addPingnanFurniture(scene,lamps);
 try{
  assert.equal(lamps.length,17);
  assert.equal(street.streetLights.length,lamps.length);
  for(const p of lamps){
   const source=new T.Vector3(p.x+Math.sin(p.angle)*1.48,p.y+5.972-.23,p.z+Math.cos(p.angle)*1.48);
   assert.ok(street.streetLights.some(other=>source.distanceTo(other)<.001));
  }
  const lenses=[];
  let supports=0;
  street.root.traverse(mesh=>{
   supports+=mesh.userData.lampSupports?.length??0;
   if(mesh.material?.userData.streetLamp)for(let i=0;i<mesh.count;i++)lenses.push(mesh.material);
  });
  assert.equal(supports,4*lamps.length);
  assert.equal(lenses.length,lamps.length);
  street.setNight(true);
  assert.ok(lenses.every(m=>m.emissiveIntensity>0));
  for(const distance of [800,470,370,2,420,500,1400]){
   street.update({position:new T.Vector3(lamps[0].x+distance,2,lamps[0].z)});
   let visible=0,parts=0;
   street.root.traverseVisible(mesh=>{
    if(mesh.material?.userData.streetLamp)visible+=mesh.count;
    if(mesh.isInstancedMesh)parts+=mesh.count;
   });
   assert.equal(visible,lamps.length);
   assert.equal(parts,6*lamps.length,'each lens retains its housing, bracket, mast and foot');
  }
  street.setNight(false);
  assert.ok(lenses.every(m=>m.emissiveIntensity===0&&m.color.getHex()===0xf5e5c7));
 }finally{street.dispose();}
});
