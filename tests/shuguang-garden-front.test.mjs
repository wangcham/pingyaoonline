import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {campusNeighbourhoodData as data} from '../dist/campus-neighbourhood-data.js';
import {addCampusNeighbourhood,campusNeighbourhoodStops as stops} from '../dist/campus-neighbourhood.js';
import {shuguangGardenWorld as world,shuguangGardenStreet as street,shuguangGardenView as gate,shuguangGardenShops as shops,shuguangGardenShopStops} from '../dist/shuguang-garden-front.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';
import {landscapeWalkingHeight} from '../dist/moat-terrain.js';
import {cityRegionAt} from '../dist/city-plan-data.js';

test('曙光花园北门以两套屋檐定位，实名五门和石墙可从同一街面访问，旧西巷绕至实际楼端',()=>{
 const prior=globalThis.document,noop=()=>{},ctx=new Proxy({measureText:()=>({width:110})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),scope={...data,places:data.places.filter(p=>p.id==='B0FFFEV70N'),facades:[],links:data.links.filter(q=>q.hostId==='south-shuguang-138'),
   lanes:data.lanes.filter(p=>Math.abs(p.x+340)<20&&Math.abs(p.z-1680)<100),details:data.details.filter(p=>Math.abs(p.x+261)<5&&Math.abs(p.z-1618)<7),
   sidewalks:data.sidewalks.filter(p=>p.road==='曙光街'&&Math.abs(p.x+270)<120&&Math.abs(p.z-1618)<32)};
  const campus=addCampusNeighbourhood(scene,scope),rendered=campus.root.userData,garden=scene.getObjectByName('曙光花园北门与西侧连续铺面');assert.ok(garden);
  assert.equal(stops.find(q=>q.id==='neighbourhood-poi-B0FFFEV70N').eye,gate.eye);
  assert.equal(stops.find(q=>q.id===street.id),street);
  assert.equal(cityRegionAt(...world(2.66,.39)),'E02');assert.deepEqual(shops.map(p=>p.label),['生熟肉特产店','法律服务所','张氏修脚堂','博视明眼镜','二强水暖']);
  for(const q of shuguangGardenShopStops)assert.equal(stops.find(p=>p.id===q.id),q);
  const records=collectBuildingRecords(garden),host=records.find(p=>p.name.endsWith('临街商住楼'));
  assert.equal(host.holes.length,5);assert.ok(rendered.lanes.some((p,i)=>Math.abs(p.x-scope.lanes[i].x)>7));
  assert.ok(scope.lanes.some(q=>overlaps(host.ring,q.ring)));
  for(const p of [...rendered.lanes,...rendered.links,...rendered.sidewalks,...rendered.details])for(const b of records)assert.ok(!overlaps(p.ring,b.ring),p.kind+' crosses '+b.id);
  assert.equal(scope.links.length,1);assert.equal(rendered.links.length,2);
  assert.deepEqual(rendered.links[0].a,scope.links[0].a);assert.deepEqual(rendered.links[0].b,rendered.links[1].a);
  assert.ok(scope.details.some(q=>q.kind==='cycle-rack'));assert.ok(!rendered.details.some(q=>q.kind==='cycle-rack'));
  scene.updateMatrixWorld(true);const meshes=[];scene.traverseVisible(m=>{if(m.isMesh)meshes.push(m);});
  const marker=garden.getObjectByName('曙光花园石刻及沿街门牌'),cam=new T.PerspectiveCamera(56,1.6,.1,9000);
  cam.position.set(...street.eye);cam.lookAt(...street.target);cam.updateMatrixWorld();
  const pt=(u,y,v)=>{const [x,z]=world(u,v);return new T.Vector3(x,y,z);};
  const ray=(from,to)=>{const d=to.clone().sub(from);return new T.Raycaster(from,d.clone().normalize(),.001,d.length()+.012).intersectObjects(meshes,false)[0];};
  for(const p of marker.userData.panels){
   const target=pt(p.u,p.y,p.v),projected=target.clone().project(cam);
   assert.equal(ray(cam.position,target)?.object,marker,p.id);
   assert.ok(Math.abs(projected.x)<.91&&Math.abs(projected.y)<.91,p.id);
  }
  const icon=marker.userData.panels.find(p=>p.id==='gate');assert.equal(ray(new T.Vector3(...gate.eye),pt(icon.u,icon.y,icon.v))?.object,marker);
  const hard=createAvatarClearance(records.map(p=>[p.ring,p.height,p.holes,p.holeHeights]),landscapeWalkingHeight),pave=createPavementSampler(scene,landscapeWalkingHeight);
  const walk=(u0,v0,u1,v1,n)=>{
   let feet=.167;const heights=new Set();
   for(let i=0;i<=n;i++){
    const u=u0+(u1-u0)*i/n,v=v0+(v1-v0)*i/n,[x,z]=world(u,v),next=pave(x,z,feet);
    assert.ok(next>.15&&Math.abs(next-feet)<.18,'paving '+[u,v]);assert.equal(pave.blocked(x,z,feet),false,'obstacle '+[u,v]);
    for(const [dx,dz] of [[0,0],[.27,0],[-.27,0],[0,.27],[0,-.27]])assert.equal(hard(x+dx,next+1,z+dz),false,'fixture '+[u,v]);
    feet=next;heights.add(+next.toFixed(3));
   }return heights;
  };
  for(const p of shops)for(const off of [-.15,0,.15]){
   const closed=['optics','office'].includes(p.kind),u=p.u+(p.kind==='plumbing'?-.24:0)+off;
   const heights=walk(u,-9.30,u,closed?-2.20:-.96,70);
   for(const h of [.362,.488,.614,.654])assert.ok(heights.has(h),'missing tread '+p.label+' '+h);
   const [x,z]=world(u,-1.75);assert.equal(hard(x,1.61,z),closed);
   assert.equal(hard(x,5.23,z),true,'upper floor over the storefront');
  }
  for(const u of [-2.85,-2.1,-1.4])walk(u,-7.4,u,20,141);
  for(const v of [-8.4,-5.7])walk(-87.5,v,-5.75,v,402);
  assert.ok(hard(...pt(2.66,1.4,.39).toArray()));campus.setNight(true);assert.ok(marker.material.emissiveIntensity>.5);
  campus.setNight(false);assert.equal(marker.material.emissiveIntensity,0);
  campus.dispose();assert.equal(scene.children.length,0);
 }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
