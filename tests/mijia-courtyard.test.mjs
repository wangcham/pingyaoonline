import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {mijiaOrigin,mijiaWorld,mijiaParcel} from '../dist/mijia-courtyard.js';
import {addOldTownStreetDetails} from '../dist/old-town-streets.js';
import {oldTownFrontages,oldTownDetailIntersects} from '../dist/old-town-streets-data.js';
import {createOldTownLayout} from '../dist/old-town-layout.js';
import {cityRegionAt} from '../dist/city-plan-data.js';
import {clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {createAvatarClearance,createPavementSampler} from '../dist/street-character.js';
import {collectBuildingRecords} from '../dist/building-heights.js';

test('No. 12 Mijia Lane preserves its street connection, open hall, restored screens and walkable terrace',()=>{
 const oldDocument=globalThis.document,noop=()=>{},ctx=new Proxy({measureText:()=>({width:80})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const scene=new T.Scene();let town;
 try{town=addOldTownStreetDetails(scene,{frontages:[],routes:[]});}
 finally{if(oldDocument)globalThis.document=oldDocument;else delete globalThis.document;}
 const court=town.root.getObjectByName('米家巷12号 · 修缮院落');assert.ok(court);scene.updateMatrixWorld(true);
 assert.equal(cityRegionAt(...mijiaOrigin),'A04');
 assert.equal(oldTownDetailIntersects(mijiaParcel),true);
 assert.equal(oldTownFrontages.some(p=>clearancePolygonsOverlap(p.ring,mijiaParcel)),false);
 const west=oldTownFrontages.find(p=>p.generationAnchor?.[0]<-82&&p.street==='米家巷');
 assert.equal(west.entranceType,'courtyard');assert.ok(west.w>9.8&&west.w<10.1);
 assert.equal(createOldTownLayout().some(p=>clearancePolygonsOverlap(clearanceRect(...p.world,p.w,p.d,p.angle),mijiaParcel)),false);
 const buildings=collectBuildingRecords(court).map(({x,z,w,d,angle,height})=>[clearanceRect(x,z,w,d,angle),height]);
 const solid=createAvatarClearance(buildings,()=>0),paving=createPavementSampler(court,()=>0);
 const at=(u,y,v)=>new T.Vector3(...mijiaWorld(u,y,v));
 const ray=(a,b)=>{
  const origin=at(...a),end=at(...b);
  return new T.Raycaster(origin,end.clone().sub(origin).normalize(),.001,end.distanceTo(origin)-.001).intersectObject(court,true);
 };
 let feet=.145;const risers=new Set(),path=[[7.24,2.35],[7.24,9.91],[1.62,9.91],[1.62,31.8]];
 for(let i=1;i<path.length;i++){
  const [u,v]=path[i-1],[uu,vv]=path[i],n=Math.ceil(Math.hypot(uu-u,vv-v)/.11);
  for(const d of [-.25,0,.25]){
   const x=u===uu?d:0,z=v===vv?d:0;
   assert.equal(ray([u+x,1.80,v+z],[uu+x,1.80,vv+z]).length,0,'walkway has a clear eye-height sweep');
  }
  for(let j=0;j<=n;j++){
   const p=at(u+(uu-u)*j/n,0,v+(vv-v)*j/n),next=paving(p.x,p.z,feet);
   assert.equal(solid(p.x,next+1.65,p.z),false);
   assert.equal(paving.blocked(p.x,p.z,feet),false,'walkable at '+p.toArray().join(','));
   assert.ok(Math.abs(next-feet)<.155);
   risers.add(Number(next.toFixed(3)));feet=next;
  }
 }
 assert.deepEqual([...risers].sort((a,b)=>a-b),[.145,.292,.439,.586]);
 for(const [u,v] of [[-4,6.63],[-4.5,15],[7.25,15],[.10,20.58],[-3.2,25],[4.6,25]]){
  const p=at(u,1.65,v);assert.equal(solid(p.x,p.y,p.z),true,'confirmed solid structure');
 }
 assert.equal(ray([1.62,.85,14],[1.62,8,14]).length,0,'open yard');
 for(const u of [-1.22,4.46]){
  const hit=ray([u+.16,1.88,21.3],[u+.16,1.88,22.07])[0];
  assert.equal(hit.object.material.map.image.width,1024);
  assert.ok(hit.uv.x>0&&hit.uv.x<.5);
  assert.equal(hit.object.material.emissive.getHex(),0);
 }
 const wing=ray([0,1.89,12.35],[-2.25,1.89,12.35])[0];
 assert.ok(wing.uv.x>.5&&wing.uv.x<1,'wing lattice uses its own atlas panel');
 const clearThrough=ray([1.62,2.20,21.25],[1.62,2.20,29.55]);assert.equal(clearThrough.length,0);
 const frontRoof=ray([0,8,6.63],[0,3.5,6.63])[0],hallRidge=ray([.2,8,24.88],[.2,4.0,24.88])[0];
 assert.ok(frontRoof.point.y>4.45&&frontRoof.point.y<4.73);
 assert.ok(hallRidge.point.y>5.45&&hallRidge.point.y<5.73);
 const camera=new T.PerspectiveCamera();camera.position.set(5000,50,5000);town.update(camera);
 assert.equal(court.userData.detail.visible,false);
 camera.position.copy(at(1.62,1.65,12));town.update(camera);assert.equal(court.userData.detail.visible,true);
 town.dispose();
});
