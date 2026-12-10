import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addSchoolSite} from '../dist/school-sites.js';
import {schoolSites} from '../dist/school-sites-data.js';

test('Hecheng public frontage matches the photographed name wall, stone courses and side return',()=>{
 const noop=()=>{},ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const survey=schoolSites.find(p=>p.id==='hecheng');
 const site=addSchoolSite(new T.Scene(),survey),root=site.root,detail=root.getObjectByName('校园近景建筑细部');
 const label=detail.getObjectByName('和诚中学 · 金色题字'),stone=detail.getObjectByName('和诚中学 · 错缝灰石基座');
 assert.ok(label.material.transparent&&label.material.alphaTest>0);
 assert.equal(label.material.emissive.getHex(),0);
 assert.ok(Math.abs(stone.geometry.parameters.width-5.7)<1e-6);
 assert.equal(stone.geometry.parameters.height,.8);
 const wall=root.userData.campusRefinement.features.find(p=>p.kind==='hecheng-red-stone-name-wall');
 assert.ok(Math.abs(wall.width/wall.height-268/126)<.02,'front elevation aspect');
 assert.ok(Math.abs(wall.plinth/wall.height-38/126)<.015,'stone base share');
 root.updateMatrixWorld(true);
 const pos=(x,y,z)=>root.localToWorld(new T.Vector3(survey.gate[0]+x,y,survey.gate[1]+z));
 const hits=(x,y,z,dx,dz,range,object=detail)=>{
  const origin=pos(x,y,z),direction=pos(x+dx,y,z+dz).sub(origin).normalize();
  return new T.Raycaster(origin,direction,0,range).intersectObject(object,true);
 };
 assert.ok(hits(-11.4,.65,1.5,0,-1,1.3,stone).length);
 assert.ok(hits(-11.4,1.75,1.5,0,-1,1.3,label).length);
 assert.equal(hits(-7.9,2.43,-.15,-1,0,1.65).length,0,'the red end has a recess');
 assert.ok(hits(-7.9,2.76,-.15,-1,0,1.65).length,'upper return spans the end');
 assert.ok(hits(-16.25,1.38,1.1,0,-1,2).length,'white masonry adjoins the red wall');
 const throughBars=[];
 for(let i=0;i<80;i++)throughBars.push(hits(-8.1+i*.022,1.35,.55,0,-1,1).length>0);
 assert.ok(throughBars.includes(true)&&throughBars.includes(false),'individual bars and gaps');
 for(const x of [-4,0,4])assert.equal(hits(x,1.5,1.65,0,-1,3.4).length,0);
});
