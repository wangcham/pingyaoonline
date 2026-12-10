import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {yonganWorld,yonganLocal,yonganZebras,yonganSidewalkPlan,addYonganCrossing} from '../dist/yongan-crossing.js';
import {campusNeighbourhoodData} from '../dist/campus-neighbourhood-data.js';
import {createPavementSampler} from '../dist/street-character.js';
import {xiguanBuildings} from '../dist/xiguan-corridor-layout.js';

test('永安路四处人行横道两端连续、无路缘石阻挡，保留调查边缘的人行道',()=>{
 const old=globalThis.document,ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene();addYonganCrossing(scene);scene.updateMatrixWorld(true);
  const pavement=createPavementSampler(scene,()=>-.13);
  for(const cr of yonganZebras){
   const half=(cr.sideways?cr.w:cr.d)/2;
   for(let t=-half-1;t<=half+1;t+=.25){
    const [x,z]=yonganWorld(cr.u+(cr.sideways?t:0),cr.v+(cr.sideways?0:t));
    const feet=pavement(x,z);
    assert.ok(feet>=.2&&feet<.245,cr.id+' ground at '+t+': '+feet);
    assert.ok(!pavement.blocked(x,z,feet)&&!pavement.occluded(x,feet+1.65,z));
   }
  }
  const parts=campusNeighbourhoodData.sidewalks.map(p=>({p,kept:yonganSidewalkPlan(p)}));
  assert.equal(parts.filter(({kept})=>!kept.length).length,38);
  const clipped=parts.filter(({p,kept})=>kept.length&&kept[0]!==p);
  assert.equal(clipped.length,12);
  for(const {p,kept} of clipped)for(const part of kept){
   assert.equal(part.d,p.d);assert.ok(part.w>0&&part.w<p.w);
   const [u,v]=yonganLocal(part.x,part.z);
   const [x,z]=yonganWorld(u,v);assert.ok(Math.hypot(x-part.x,z-part.z)<1e-8);
  }
  for(const n of [93,94,95,96,97])assert.ok(!xiguanBuildings.some(p=>p.id==='xiguan-edge-'+n));
 }finally{if(old)globalThis.document=old;else delete globalThis.document;}
});
