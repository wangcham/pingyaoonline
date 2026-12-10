import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createArchitecture,createHeritageMaterials} from '../dist/landmarks/architecture.js';
import {addYingxunTower} from '../dist/landmarks/YingxunTower.js';

test('south gate has five unequal bays, four recessed lattice lights, three eaves and a south-facing inked plaque',()=>{
 const prior=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 let m;
 try{m=createHeritageMaterials();}finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
 const a=createArchitecture({...m,brick:m.wallBrick,stone:m.wallCap,wood:m.gatePolychrome,red:m.gatePolychrome,paint:m.gatePaint,tile:m.gateTile});
 const p={x:-69.6,z:629.05,angle:.291,deckY:10.70},c=Math.cos(p.angle),s=Math.sin(p.angle);
 addYingxunTower(a,p);
 const root=a.finish();root.updateMatrixWorld(true);
 const at=([u,y,v])=>new T.Vector3(p.x+c*u+s*v,p.deckY+y,p.z-s*u+c*v);
 const ray=(start,end)=>{
  const a=at(start),b=at(end);return new T.Raycaster(a,b.clone().sub(a).normalize(),0,b.distanceTo(a)).intersectObject(root,true);
 };
 for(const u of [-.87,0,.87])for(const y of [.75,1.66,2.78]){
  assert.equal(ray([u,y,6.9],[u,y,-6.9]).length,0,'open doorway through the complete enclosed room');
 }
 for(const sign of [-1,1]){
  const x=3.33,v=sign*2.90;
  for(const u of [-x,x]){
   const grille=ray([u,9.33,v+sign*.65],[u,9.33,v-sign*.5])[0];
   assert.equal(grille.object.material,m.gatePolychrome,'central wooden bar inside circular masonry opening');
   const recess=ray([u+.086,9.44,v+sign*.65],[u+.086,9.44,v-sign*.5])[0];
   assert.equal(recess.object.material,m.dark,'shade behind the open grille');
   const plaster=ray([u+.82,9.33,v+sign*.65],[u+.82,9.33,v-sign*.5])[0];
   assert.equal(plaster.object.material,m.plaster,'solid white plaster beyond circular reveal');
  }
  for(const u of [-6.965,-5.084,-2.103,2.103,5.084,6.965]){
   assert.equal(ray([u,2,sign*5.8],[u,2,sign*4.63])[0]?.object.material,m.gatePolychrome,'six external columns along each broad face');
  }
 }
 for(const [v,lower,upper] of [[6.62,4.91,5.20],[5.34,11.14,11.45],[4.40,13.28,13.59]]){
  const hit=ray([0,17,v],[0,0,v])[0];assert.ok(hit&&hit.point.y>p.deckY+lower&&hit.point.y<p.deckY+upper);
 }
 const board=ray([0,10.09,5],[0,10.09,4.35])[0];
 assert.equal(board.object.material,m.gatePolychrome,'plaque immediately outside the south gallery');
 assert.ok(ray([0,10.09,-5],[0,10.09,-4.35]).length===0,'no modern south plaque duplicated on the documented north elevation');
 const ink=new T.Color('#c6a352'),blue=new T.Color('#253c79'),plaqueGeometry=board.object.geometry,colors=plaqueGeometry.attributes.color;
 let goldVertices=0,blueVertices=0,meshCount=0,triangles=0;
 for(let i=0;i<colors.count;i++){
  if(Math.abs(colors.getX(i)-ink.r)<1e-5&&Math.abs(colors.getY(i)-ink.g)<1e-5)goldVertices++;
  if(Math.abs(colors.getZ(i)-blue.b)<1e-5&&Math.abs(colors.getY(i)-blue.g)<1e-5)blueVertices++;
 }
 assert.equal(goldVertices,311*6,'311 sampled stroke spans are present on the south plaque');
 assert.ok(blueVertices>=36,'blue board shares the standard timber batch');
 const position=plaqueGeometry.attributes.position,dir=new T.Vector3(s,0,c),samples=new Map();
 for(let i=0;i<colors.count;i+=3){
  if(Math.abs(colors.getX(i)-ink.r)>1e-5||Math.abs(colors.getY(i)-ink.g)>1e-5)continue;
  const pt=new T.Vector3().fromBufferAttribute(position,i);
  pt.add(new T.Vector3().fromBufferAttribute(position,i+1)).add(new T.Vector3().fromBufferAttribute(position,i+2)).divideScalar(3);
  const u=(pt.x-p.x)*c-(pt.z-p.z)*s;
  samples.set(Math.floor((u+1.40)/.70)+':'+Math.floor((pt.y-p.deckY-9.60)/.13),pt);
 }
 assert.ok(samples.size>=12);
 for(const target of samples.values()){
  const origin=target.clone().addScaledVector(dir,1),hits=new T.Raycaster(origin,dir.clone().negate(),0,1.02).intersectObject(root,true);
  assert.ok(hits.length&&Math.abs(hits[0].distance-1)<.004,'no projecting beam cuts across the photographed gilded strokes');
 }
 root.traverse(o=>{if(o.isMesh){meshCount++;triangles+=o.geometry.attributes.position.count/3;}});
 const bounds=new T.Box3().setFromObject(root);
 assert.ok(Math.abs(bounds.min.y-p.deckY)<.01&&Math.abs(bounds.max.y-p.deckY-16.14)<.14);
 assert.ok(meshCount<=10);
 console.log(JSON.stringify({triangles,meshCount,goldVertices,blueVertices,inkSightlines:samples.size,top:+(bounds.max.y-p.deckY).toFixed(2)}));
});
