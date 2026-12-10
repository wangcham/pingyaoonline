import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {mapData} from '../dist/map-data.js';
import {segments} from '../dist/geography.js';
import {addHuijiBridge,addHuijiStream,huijiBedOffset,huijiBridgeDimensions,huijiBridgePoint,huijiRoadRun,huijiOwnsWater} from '../dist/huiji-bridge.js';
import {addMoatTerrain,landscapeWalkingHeight} from '../dist/moat-terrain.js';
import {createPavementSampler} from '../dist/street-character.js';
import {buildCityRoadSurfaces} from '../dist/road-surfaces.js';
import {addRegionalDistricts} from '../dist/regional-districts.js';

test('Huiji Bridge meets both approach roads, crosses the stream on nine open barrels and carries a pedestrian',()=>{
  const oldDocument=globalThis.document,noop=()=>{},ctx=new Proxy({},{get:()=>noop});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  const scene=new T.Scene();
  let bridge;
  try{bridge=addHuijiBridge(scene);}
  finally{if(oldDocument)globalThis.document=oldDocument;else delete globalThis.document;}
  const terrain=addMoatTerrain(scene),river=addHuijiStream(scene);
  const source=mapData.roads.find(r=>r[2]==='惠济桥');
  assert.deepEqual(huijiBridgePoint(-huijiBridgeDimensions.bodyLength/2).map(v=>+v.toFixed(1)),source[3][0]);
  assert.deepEqual(huijiBridgePoint(huijiBridgeDimensions.bodyLength/2).map(v=>+v.toFixed(1)),source[3][1]);
  assert.equal(huijiRoadRun(source,segments(source[3])[0]),null);
  const nodes=new Set(source[3].map(p=>p.join(',')));
  const approachRoads=mapData.roads.filter(r=>r!==source&&r[3].some(p=>nodes.has(p.join(','))));
  assert.equal(approachRoads.length,2);
  const runs=approachRoads.flatMap(r=>segments(r[3]).map(l=>huijiRoadRun(r,l)).map(l=>({
    a:l.start,b:l.end,width:7,surface:'road-asphalt',markings:[],gaps:[],chainage:0
  })));
  const roads=buildCityRoadSurfaces(scene,runs,{ground:()=>0,materialFor:()=>new T.MeshStandardMaterial()});
  scene.updateMatrixWorld(true);
  const down=(target,p)=>new T.Raycaster(new T.Vector3(p[0],3,p[1]),new T.Vector3(0,-1,0),0,18).intersectObject(target,true);
  const deck=bridge.getObjectByName('惠济桥 · 弧形条石桥面与引桥');
  const sampler=createPavementSampler(scene,landscapeWalkingHeight);
  assert.equal(huijiBridgeDimensions.width,7.4);
  assert.ok(Math.abs(huijiBridgeDimensions.bodyLength-74.12320824)<1e-6);
  for(const side of [-1,1]){
    assert.ok(down(deck,huijiBridgePoint(0,side*3.69)).length);
    assert.equal(down(deck,huijiBridgePoint(0,side*3.71)).length,0);
    assert.ok(down(roads,huijiBridgePoint(side*40.03)).length);
    assert.equal(down(roads,huijiBridgePoint(side*39.97)).length,0);
    assert.ok(Math.abs(down(deck,huijiBridgePoint(side*39.97))[0].point.y-.1075)<.003);
    assert.equal(down(deck,huijiBridgePoint(side*40.03)).length,0);
    assert.ok(sampler.blocked(...huijiBridgePoint(0,side*3.5)),'stone parapet blocks a side exit');
  }
  let lastY;
  for(let u=-40.5;u<=40.5;u+=.5){
    const p=huijiBridgePoint(u),y=sampler(...p,lastY);
    assert.ok(Math.abs(y-(Math.abs(u)<40?down(deck,p)[0].point.y:.1075))<.018,'normal player follows the rendered crown and both end joints');
    assert.equal(sampler.blocked(...p,y),false,'uninterrupted walking axis');
    if(lastY!==undefined)assert.ok(Math.abs(y-lastY)<.04,`approach step at ${u}: ${lastY} to ${y}`);
    lastY=y;
  }
  const lateral=(u,y)=>{
    const a=huijiBridgePoint(u,-6),b=huijiBridgePoint(u,6),dir=new T.Vector3(b[0]-a[0],0,b[1]-a[1]).normalize();
    return new T.Raycaster(new T.Vector3(a[0],y,a[1]),dir,0,12).intersectObject(bridge,true);
  };
  for(let bay=-4;bay<=4;bay++){
    const u=7.55*bay;
    assert.ok(down(terrain,huijiBridgePoint(u))[0].point.y< -4,'channel cut into rendered ground, including both end bays');
    assert.equal(lateral(u,-2.4).length,0,'unobstructed real opening');
    assert.ok(lateral(u,landscapeWalkingHeight(...huijiBridgePoint(u))-.35).length,'spandrel above the arch crown');
    if(bay<4)assert.ok(lateral(u+7.55/2,-2.4).length,'solid intermediate pier');
  }
  assert.ok(lateral(35,-1).length&&lateral(-35,-1).length,'solid abutments at both ends');
  const waterway=mapData.water.find(([,p])=>segments(p).some(l=>huijiOwnsWater(p,l)));
  const pass=segments(waterway[1]).find(l=>l.start[0]===677.7),p=pass.start.map((v,j)=>v+(pass.end[j]-v)*.58);
  const waterY=down(river,p)[0].point.y,bedY=down(terrain,p)[0].point.y;
  assert.ok(waterY>bedY&&waterY-bedY<.25&&waterY< -5.5);
  const sedimentRed=[];
  for(const mesh of terrain.children){
    const {position,color}=mesh.geometry.attributes;
    for(let i=0;i<position.count;i++){
      if(Math.abs(position.getX(i)-645.65)<10&&Math.abs(position.getZ(i)+576.7)<10&&position.getY(i)< -5.9)sedimentRed.push(color.getX(i));
    }
  }
  const range=Math.max(...sedimentRed)-Math.min(...sedimentRed);
  assert.ok(range>.005&&range<.06,'flat exposed bed has subtle sediment tone variation');
  assert.equal(bridge.userData.panelsPerSide,50);
});

test('streamed northern district leaves the bridge free of generic sidewalks, lights and riverbed planting',()=>{
  const oldDocument=globalThis.document,noop=()=>{};
  const ctx=new Proxy({measureText:()=>({width:100}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  try{
    const districts=addRegionalDistricts(new T.Scene(),{progressive:true});
    const group=districts.groups.find(g=>g.config.contains(...huijiBridgePoint(0)));
    const camera={position:new T.Vector3(group.center[0],2,group.center[1])};
    for(let i=0;i<3000&&group.state!=='ready'&&group.state!=='failed';i++)districts.update(camera,i*16);
    assert.equal(group.state,'ready');
    const detail=group.detail.root,data=detail.userData;
    assert.ok(data.curbSamples.every(([x,z])=>huijiBedOffset(x,z)>=-.1));
    assert.ok(data.planting.every(({x,z})=>huijiBedOffset(x,z)>=-.1));
    const matrix=new T.Matrix4(),position=new T.Vector3();
    function positions(mesh){
      const points=[];
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);position.setFromMatrixPosition(matrix);
        if(Math.hypot(position.x-645.65,position.z+576.7)<120)points.push([position.x,position.z]);
      }
      return points;
    }
    const emitter=detail.children.find(o=>o.isInstancedMesh&&o.material.emissive?.getHex()===0xf7dba1);
    const matches=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.02;
    const lamps=positions(emitter);
    const bankLights=[[657.885,-691.405],[647.974,-690.072],[656.226,-629.149],[638.409,-484.036],[628.508,-482.636]];
    assert.equal(lamps.length,bankLights.length);
    assert.ok(bankLights.every(expected=>lamps.some(actual=>matches(actual,expected))));
    const farTrees=positions(group.far),bankTrees=[[648.237,-661.856],[637.934,-529.786],[623.363,-494.029]];
    assert.equal(farTrees.length,bankTrees.length);
    assert.ok(bankTrees.every(expected=>farTrees.some(actual=>matches(actual,expected))));
  }finally{if(oldDocument)globalThis.document=oldDocument;else delete globalThis.document;}
});
