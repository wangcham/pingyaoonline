import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createHeritageMaterials,heritagePlaques} from '../dist/landmarks/architecture.js';
import {createRishengchang} from '../dist/landmarks/Rishengchang.js';

test('Rishengchang street entrance has continuous stone steps, open passage and readable street-facing signs',()=>{
  const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
  const oldDocument=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  let materials,building;
  try{materials=createHeritageMaterials();building=createRishengchang(materials);}
  finally{if(oldDocument)globalThis.document=oldDocument;else delete globalThis.document;}
  building.updateMatrixWorld(true);
  const cast=(from,to)=>{
    const a=new T.Vector3(...from),b=new T.Vector3(...to),length=a.distanceTo(b);
    return new T.Raycaster(a,b.sub(a).normalize(),0,length).intersectObject(building,true);
  };
  // Each of the five bays shares the same three stone courses; joints of
  // successive rows do not line up. Sample clear of the protection marker.
  for(const x of [-12.2,-6.4,-2.8,.6,4.75]){
    for(const [z,top] of [[-32.83,.18],[-32.40,.27],[-31.97,.36]]){
      const hit=cast([x,1,z],[x,-.1,z])[0];
      assert.ok(hit?.object.material===materials.stone,'stone tread at '+[x,z]+'; hit '+hit?.point.y);
      assert.ok(Math.abs(hit.point.y-top)<.001,'step at '+[x,z]+' measured '+hit.point.y);
    }
  }
  assert.equal(cast([4.9,1,-32.4],[4.9,-.1,-32.4])[0].object.material,materials.earth);
  for(const dx of [-1.0,-.56,0,.56,1.0])for(const y of [1.35,2.2]){
    assert.equal(cast([-3+dx,y,-33.2],[-3+dx,y,-23.5]).length,0);
  }
  function checkSign(text,x,y){
    const hit=cast([x,y,-34],[x,y,-30.9])[0];
    assert.equal(hit?.object.material,materials.sign,text+' faces the street');
    const index=heritagePlaques.indexOf(text),rows=Math.ceil(heritagePlaques.length/2);
    assert.equal(Math.floor(hit.uv.x*2),index%2);
    assert.equal(Math.floor((1-hit.uv.y)*rows),Math.floor(index/2));
  }
  checkSign('日昇昌記',-3,4.71);
  checkSign('中國票號博物館',-4.9,1.99);
  checkSign('日昇昌舊址',-10.6,1.76);
  const museumTop=cast([-4.9,2.8,-34],[-4.9,2.8,-30.9])[0].uv;
  const museumBottom=cast([-4.9,1.15,-34],[-4.9,1.15,-30.9])[0].uv;
  assert.ok(museumBottom.x-museumTop.x>.30,'seven letters use the long atlas axis');
  assert.ok(Math.abs(museumBottom.y-museumTop.y)<1e-6);
  const faceZ=frontX=>cast([frontX,3.9,-33],[frontX,3.9,-31.2])[0]?.point.z;
  for(const i of [0,1,2,3]){
    const centre=-3+(i-1.5)*.86;
    assert.ok(faceZ(centre-.37)<-31.74);
    assert.ok(faceZ(centre)>-31.60,'openwork reveals the recessed backing');
  }
  const lowDepth=x=>cast([x,3.46,-33],[x,3.46,-31.2])[0].point.z;
  for(const dx of [-.225,0,.225])assert.ok(lowDepth(-3+dx)<-31.82,'standing outlines project in relief');
  for(const dx of [-.12,.12])assert.ok(lowDepth(-3+dx)>-31.60,'negative space between silhouettes');
});
