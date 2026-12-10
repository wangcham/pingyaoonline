import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {addYingxunGateSquare,inYingxunSquare,yingxunPlantBedBlocks,yingxunVisitorSigns} from '../dist/yingxun-square.js';
import {gateApproaches} from '../dist/gate-approaches.js';
import {createPavementSampler} from '../dist/street-character.js';
import {clearanceRect} from '../dist/road-clearance.js';

test('迎薰门右侧石碑和旅游板可见、可碰撞且避让桥至门洞的步行线',t=>{
 const original=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document;});
 const scene=new T.Scene(),square=addYingxunGateSquare(scene);scene.updateMatrixWorld(true);
 const faces=square.getObjectByName('迎薰门 · 遗产碑和导览板正面');
 assert.equal(faces.geometry.index.count,24);
 const approach=gateApproaches.find(p=>p.name==='迎薰门');
 const [a,b]=approach.points.slice(approach.deckSegment-2,approach.deckSegment);
 const pavement=createPavementSampler(scene,()=>0);
 const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
 for(const s of yingxunVisitorSigns){
  const [nx,nz]=[Math.sin(s.angle),Math.cos(s.angle)];
  const ray=new T.Raycaster(new T.Vector3(s.x+nx*2,1.55,s.z+nz*2),new T.Vector3(-nx,0,-nz),0,2.5);
  assert.ok(ray.intersectObject(faces).length>0,s.id+' information faces pedestrian side');
  assert.ok(yingxunPlantBedBlocks(s.x,1.3,s.z),s.id+' footprint has player collision');
  for(const [x,z] of clearanceRect(s.x,s.z,s.width,s.depth,s.angle)){
   assert.ok(inYingxunSquare(x,z),s.id+' base lies on the square');
   const distance=Math.abs((x-a[0])*dz-(z-a[1])*dx)/len;
   assert.ok(distance>approach.width/2+.28,s.id+' preserves the complete rendered pedestrian approach');
  }
 }
 for(const off of [-1.5,-.84,0,.84,1.5])for(let i=2;i<=144;i++){
  const x=a[0]+dx*i/144-dz*off/len,z=a[1]+dz*i/144+dx*off/len,h=pavement(x,z);
  assert.equal(yingxunPlantBedBlocks(x,h+1.63,z)||pavement.blocked(x,z,h),false,'offset '+off+' at '+x+','+z+' floor '+h);
 }
});
