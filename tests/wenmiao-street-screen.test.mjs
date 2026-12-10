import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {mapData} from '../dist/map-data.js';
import {roadEvidenceFor} from '../dist/road-evidence.js';
import {pointInRing} from '../dist/geography.js';
import {landmarkRecords} from '../dist/landmarks/data.js';
import {createHeritageMaterials} from '../dist/landmarks/architecture.js';
import {createWenmiaoStreetScreen,wenmiaoScreenWorld,wenmiaoScreenBlocks} from '../dist/landmarks/WenmiaoStreetScreen.js';
import {createPavementSampler} from '../dist/street-character.js';

test('Wenmiao street front retains the photographed grille and the two surveyed routes around it',()=>{
 const prior=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 let screen,materials;
 try{materials=createHeritageMaterials();screen=createWenmiaoStreetScreen(materials);}
 finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
 const scene=new T.Scene();scene.add(screen);scene.updateMatrixWorld(true);
 const [cx,,cz]=wenmiaoScreenWorld(0,0,0),temple=landmarkRecords.find(r=>r.id==='temple');
 assert.equal(pointInRing(cx,cz,temple.ring),false,'the screen stands across the street');
 const ray=(start,end)=>{
  const p=new T.Vector3(...start),q=new T.Vector3(...end);
  return new T.Raycaster(p,q.clone().sub(p).normalize(),.002,p.distanceTo(q)-.002).intersectObject(screen,true);
 };
 const front=(u,y)=>ray(wenmiaoScreenWorld(u,y,-3),wenmiaoScreenWorld(u,y,3));
 assert.equal(front(.10,2.25)[0].object.material,materials.wood,'wooden grille spans the opening');
 assert.equal(front(0,2.25).length,0,'one can see through the spaces between vertical bars');
 assert.equal(front(0,2.7)[0].object.material,materials.wood,'grille crosspiece');
 assert.equal(front(1.02,3.4)[0].object.material.name,'文庙影壁 · 素面灰砖','round opening has masonry at the upper corners of the square frame');
 const panel=front(-3.44,2.40)[0],other=front(3.44,2.40)[0];
 assert.equal(panel.object.material,other.object.material);assert.ok(panel.uv.x<.5&&other.uv.x>.5,'separate weather patterns');
 const mat=panel.object.material;
 assert.equal(mat.emissive.getHex(),0);assert.ok(mat.map.isDataTexture&&mat.bumpMap.isDataTexture);
 const tex=mat.map.image;const value=(i,j)=>tex.data[4*(j*tex.width+i)];
 const rowMean=j=>Array.from({length:tex.width},(_,i)=>value(i,j)).reduce((a,b)=>a+b,0)/tex.width;
 assert.ok(rowMean(200)>rowMean(24)+25,'the inset stone darkens near the plinth');
 assert.ok(wenmiaoScreenBlocks(...wenmiaoScreenWorld(0,1.78,0)),'screen and fixed grille stop the character');
 assert.equal(front(7.05,2.055).length,0,'low return has real leaf-shaped perforations');
 assert.ok(front(6.98,1.985).length>0,'the web between cutouts remains solid');
 for(const u of [-12.17,-8.23,8.23,12.17])assert.ok(wenmiaoScreenBlocks(...wenmiaoScreenWorld(u,1.75,0)));
 const pavement=createPavementSampler(scene,()=>.17);
 const roads=mapData.roads.filter(r=>[240521715,240521716].includes(roadEvidenceFor(r).id));
 assert.equal(roads.length,2);
 const paths=roads.map(road=>road[3].slice(-2));
 let samples=0;
 for(const [a,b] of paths){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  for(const off of [-.65,0,.65]){
   const offsetX=off*dz/l,offsetZ=-off*dx/l;
   assert.equal(ray([a[0]+offsetX,1.78,a[1]+offsetZ],[b[0]+offsetX,1.78,b[1]+offsetZ]).length,0);
   for(let j=0;j<=80;j++){
    const x=a[0]+dx*j/80+offsetX,z=a[1]+dz*j/80+offsetZ;
    assert.equal(wenmiaoScreenBlocks(x,1.78,z),false);
    assert.equal(pavement.blocked(x,z,.17),false);samples++;
   }
  }
 }
 assert.equal(samples,486);
});
