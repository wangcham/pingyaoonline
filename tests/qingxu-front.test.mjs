import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createHeritageMaterials,heritagePlaques} from '../dist/landmarks/architecture.js';
import {createHeritageTemple} from '../dist/landmarks/HeritageTemples.js';
import {landmarkRecords} from '../dist/landmarks/data.js';

test('Qingxu entrance retains its axial opening, two-sided tablets and open bracket work',()=>{
  const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
  const oldDocument=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  let materials,building;
  try{
    materials=createHeritageMaterials();
    building=createHeritageTemple(materials,landmarkRecords.find(r=>r.id==='qingxu'));
  }finally{if(oldDocument)globalThis.document=oldDocument;else delete globalThis.document;}
  building.updateMatrixWorld(true);
  const cast=(from,to)=>{
    const a=new T.Vector3(...from),b=new T.Vector3(...to),length=a.distanceTo(b);
    return new T.Raycaster(a,b.sub(a).normalize(),0,length).intersectObject(building,true);
  };
  const z=52.89;
  for(const x of [-.94,-.51,0,.51,.94])for(const y of [1.42,2.12]){
    assert.equal(cast([x,y,z+2.8],[x,y,32]).length,0);
  }
  for(const side of [-1,1])for(const x of [1.15,1.76,2.29]){
    assert.equal(cast([side*x,1.7,z+2],[side*x,1.7,z-.65])[0]?.object.material,materials.wood);
  }
  for(const x of [-5.3,5.3,13.1]){
    assert.equal(cast([x,1.8,z+1.3],[x,1.8,z-.8])[0]?.object.material,materials.qingxuPlaster);
  }
  const top=cast([0,1,z+.84],[0,0,z+.84])[0];
  assert.equal(top.object.material,materials.stone);assert.ok(Math.abs(top.point.y-.20)<.002);
  for(const [name,x,y,face] of [['清虛仙跡',0,5.20,1],['古陶勝境',0,5.20,-1],['清虚观文保碑',8.32,1.83,1]]){
    const hit=cast([x,y,z+face*2],[x,y,z])[0];
    assert.equal(hit?.object.material,materials.sign,name);
    const index=heritagePlaques.indexOf(name);
    assert.equal(Math.floor(hit.uv.x*2),index%2);
    assert.equal(Math.floor((1-hit.uv.y)*Math.ceil(heritagePlaques.length/2)),Math.floor(index/2));
  }
  const slot=x=>cast([x,4.37,z+1],[x,4.37,z-.5]);
  assert.ok(slot(0).length);
  assert.equal(slot(.58).length,0,'visible opening between cloud spacers');
  for(const x of [-2.72,-1.36,0,1.36,2.72]){
    const seat=cast([x,6.17,z+.8],[x,6.17,z-.4]);
    assert.ok(seat.length,'cantilever stacks meet the lintel');
  }
  const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
  materials.qingxuPlaster.onBeforeCompile(shader);
  assert.ok(shader.vertexShader.includes('washPosition=position.xy;'));
  assert.ok(shader.fragmentShader.includes('float worn='));
});
