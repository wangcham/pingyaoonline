import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {addSouthLandmarks} from '../dist/south-landmarks.js';
import {siteToWorld} from '../dist/west-sites-data.js';
import {createPavementSampler} from '../dist/street-character.js';
import {westGroundHeight} from '../dist/west-terrain.js';

test('Kangming street entrance has connected treads, glass canopy, door-side chart and five top-window caps',()=>{
  const original=globalThis.document;
  const context=new Proxy({},{get:()=>()=>{}});
  globalThis.document={createElement:()=>({getContext:()=>context})};
  const scene=new T.Scene();
  try{
    const sites=addSouthLandmarks(scene);
    const root=sites.find(s=>s.root.userData.survey.id==='eye-hospital').root;
    const location=root.userData.survey,main=root.userData.heightRecords[0];
    const frontage=root.userData.kangmingFront;
    assert.equal(main.floors,5);
    assert.equal(frontage.width,30);
    const stairs=root.getObjectByName('康明眼科 · 门前踏步与平台');
    const canopy=root.getObjectByName('康明眼科 · 玻璃雨棚');
    const chart=root.getObjectByName('康明眼科 · 门侧视标');
    assert.ok(chart.position.x>frontage.entrance[0] && canopy.material.transparent);
    const caps=root.getObjectByName('康明眼科 · 顶层红色三角窗楣');
    assert.equal(caps.geometry.attributes.position.count,15);
    const sampler=createPavementSampler(scene,westGroundHeight);
    scene.updateMatrixWorld(true);
    const front=frontage.entrance[1]-.55,door=frontage.entrance[0];
    let lastY;
    for(const [v,height] of [[3.3,null],[2.63,.18],[2.25,.33],[1.88,.48],[1.5,.63],[.82,.63]]){
      const [x,z]=siteToWorld(location,door,front+v);
      const y=sampler(x,z,lastY);
      if(height!==null){
        const hits=new T.Raycaster(new T.Vector3(x,main.base+2,z),new T.Vector3(0,-1,0)).intersectObject(stairs);
        assert.ok(hits.length && Math.abs(hits[0].point.y-main.base-height)<.002);
        assert.ok(Math.abs(y-main.base-height)<.012,'ordinary walking follows each rendered step');
      }
      if(lastY!==undefined)assert.ok(y-lastY>=-.001 && y-lastY<.26);
      lastY=y;
    }
    for(const s of sites)s.dispose();
  }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
