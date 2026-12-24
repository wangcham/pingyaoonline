import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {addNorthGateHotel,northGateHotelSite as site,northGateHotelOccupies} from '../dist/north-gate-hotel.js';
import {createRoadClearance} from '../dist/road-clearance.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {geographicToLocal} from '../dist/landmarks/coordinates.js';
import {streamCity} from '../dist/mobile-tiles.js';
import {setWindowNight} from '../dist/building-lighting.js';

test('North Gate JI Hotel faces the street, with four window rows and a recessed entrance reached by three risers',()=>{
 const words=[],ctx=new Proxy({fillText:text=>words.push(text)},{get:(o,k)=>o[k]??(()=>{})});
 const prior=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const scene=new T.Scene();
 let root;
 try{root=addNorthGateHotel(scene);}finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
 root.updateMatrixWorld(true);
 const town=geographicToLocal([112.183954,37.215692],'GCJ-02');
 assert.ok(Math.hypot(site.entrance[0]-town[0],site.entrance[1]-town[1])<2.5);
 const roads=createRoadClearance(citySurfaceRoads);
 assert.ok(roads.clear(site.ring)&&roads.clear(site.apron));
 assert.ok(northGateHotelOccupies(...site.entrance)&&!northGateHotelOccupies(-343.43,-1208.78));
 const hit=(a,b)=>{
  const p=root.localToWorld(new T.Vector3(...a)),q=root.localToWorld(new T.Vector3(...b));
  return new T.Raycaster(p,q.clone().sub(p).normalize(),0,p.distanceTo(q)).intersectObject(root,true);
 };
 const levels=[];
 for(const u of [-20,-14.92,-9.84,-4.76,.32,5.40,10.48])for(const side of [-1,1])for(let floor=0;floor<4;floor++){
  const x=u+side*1.092-.18,y=4.36+2.84*floor+1.97;
  const seen=hit([x,y,2],[x,y,-.7])[0];
  assert.ok(seen?.object.material.userData.windowBrightness!==undefined,'window strip '+[x,y]);
  levels.push(seen.object.material);
 }
 assert.equal(levels.length,56);
 assert.ok(new Set(levels.map(m=>m.userData.windowBrightness)).size>=3);
 for(const [v,top] of [[2.55,.124],[2.10,.225],[1.58,.397],[1.14,.569],[.65,.572]]){
  const first=hit([0,1,v],[0,-.1,v])[0];
  assert.ok(first&&Math.abs(first.point.y-top)<.009,'entrance step '+v);
 }
 assert.equal(hit([.39,1.78,2],[.39,1.78,-2.1])[0]?.object.name,'全季酒店 · 门厅和两侧玻璃');
 const through=hit([.39,1.78,-.56],[.39,1.78,-2.60])[0];
 assert.ok(through&&through.distance>1.65,'lobby depth');
 const counter=hit([.39,1.25,-.56],[.39,1.25,-2.60])[0];
 assert.ok(counter&&counter.distance>.6&&counter.distance<1.1,'reception counter behind the glass');
 for(const u of [-10,0,7]){
  assert.equal(hit([u,2.35,-.57],[u,2.35,-2.6])[0]?.object.name,'全季酒店 · 门厅内侧墙面');
 }
 assert.equal(words.join(''),'全季酒店HJ I  H O T E L');
 assert.equal(hit([0,3.90,1.6],[0,3.90,.2])[0]?.object.name,'全季酒店 · 中文门牌');
 assert.equal(hit([0,3.07,1.6],[0,3.07,-.2])[0]?.object.name,'JI HOTEL · 门楣');
 setWindowNight(scene,true);
 for(const m of levels)assert.equal(m.emissiveIntensity,m.userData.windowBrightness);
 assert.ok(root.getObjectByName('全季酒店 · 中文门牌').material.emissiveIntensity>0);
 setWindowNight(scene,false);
 assert.equal(root.getObjectByName('全季酒店 · 中文门牌').material.emissiveIntensity,0);
 assert.equal(root.userData.heightRecords[0].floors,5);
});

test('north gate hotel keeps its illuminated lobby, signs and 56 window panes when streamed at night',t=>{
 const prior=globalThis.document,words=[],ctx=new Proxy({fillText:text=>words.push(text)},{get:(o,k)=>o[k]??(()=>{})});
 t.after(()=>{if(prior)globalThis.document=prior;else delete globalThis.document;});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const scene=new T.Scene(),city=streamCity(scene,()=>{}),camera=new T.PerspectiveCamera();
 const visit=(x,z)=>{
  camera.position.set(x,2,z);
  city.preview(camera.position,0,105,camera);
 };
 city.setNight(true);visit(...site.entrance);
 const root=scene.getObjectByName(site.name);
 assert.ok(root.visible);
 assert.ok(words.join('').includes('全季酒店HJ I  H O T E L'));
 const signs=['全季酒店 · 中文门牌','JI HOTEL · 门楣'].map(name=>root.getObjectByName(name).material);
 assert.ok(signs.every(m=>m.emissiveIntensity>0&&m.emissiveMap===m.map));
 const lobby=root.children.filter(m=>m.name==='全季酒店 · 门厅内侧墙面');
 assert.equal(lobby.length,3);
 assert.ok(root.getObjectByName('全季酒店 · 门厅和两侧玻璃').material.transparent);
 const panes=[];
 root.traverse(o=>{if(o.isInstancedMesh&&o.material.userData.windowBrightness!==undefined)panes.push(o);});
 const count=items=>items.reduce((sum,m)=>sum+m.count,0);
 assert.equal(count(panes),56);
 const lit=count(panes.filter(m=>m.material.emissiveIntensity>0));
 assert.ok(lit>0&&lit<56);
 visit(-4200,-4200);assert.ok(!root.visible);
 city.setNight(false);visit(...site.entrance);
 assert.ok(root.visible&&signs.every(m=>m.emissiveIntensity===0));
 assert.ok(panes.every(m=>m.material.emissiveIntensity===0));
 assert.ok(lobby.every(m=>m.material.emissiveIntensity===.43));
 city.setNight(true);
 assert.equal(count(panes.filter(m=>m.material.emissiveIntensity>0)),lit);
 assert.equal(scene.children.filter(m=>m.name===site.name).length,1);
});
