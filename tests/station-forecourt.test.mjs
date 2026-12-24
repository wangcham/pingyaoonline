import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addShuncheng,isShunchengParcel,railStationParkingRing,stationStreetIntersects} from '../dist/shuncheng.js';
import {setWindowNight} from '../dist/building-lighting.js';
import {buildCityRoadSurfaces} from '../dist/road-surfaces.js';
import {mapData} from '../dist/map-data.js';
import {createRingQuery,segments} from '../dist/geography.js';

test('the conventional Pingyao station forecourt meets the public road and the station steps',()=>{
  const scene=new T.Scene();
  const descents={'平':98,'遥':102,'站':94};
  const ctx=new Proxy({measureText:s=>({width:800,actualBoundingBoxDescent:descents[s]})},{get:(o,k)=>o[k]??(()=>{})});
  const oldDocument=globalThis.document;
  const boards=[];
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  const surface=new T.MeshStandardMaterial(),stationBoxes=[],heads=[];
  function box(parent,color,x,y,z,w,h,d){
    if(parent===scene&&w===.36&&h===.14&&d===.26){
      const head=new T.Mesh(new T.BoxGeometry(),surface);
      head.position.set(x,y,z);parent.add(head);heads.push(head);
      return head;
    }
    if(parent.name!=='平遥站')return;
    const part=new T.Mesh(new T.BoxGeometry(),surface);
    parent.add(part);stationBoxes.push(part);
    return part;
  }
  let sources;
  try{sources=addShuncheng(scene,box,(parent,word)=>boards.push([parent.name,word]));}
  finally{if(oldDocument)globalThis.document=oldDocument;else delete globalThis.document;}

  const parcel=scene.getObjectByName('停车场 · OSM 1444979901');
  const apron=scene.getObjectByName('站房台阶外铺地');
  const corners=[[-1713.87694,-267.96950],[-1687.57890,-239.07083],[-1738.21549,-200.81015],[-1760.60340,-226.68092]];
  for(const [i,[x,z]] of corners.entries()){
    const vertices=parcel.geometry.attributes.position;
    assert.ok(Math.hypot(vertices.getX(i)-x,vertices.getZ(i)-z)<.0002);
  }
  const area=railStationParkingRing.reduce((s,[x,z],i,r)=>s+x*r[(i+1)%r.length][1]-z*r[(i+1)%r.length][0],0)/2;
  assert.ok(Math.abs(area-2301.36)<.01);
  for(const mesh of [parcel,apron])for(let i=0;i<4;i++)assert.ok(mesh.geometry.attributes.normal.getY(i)>.99);
  const [p0,p1,p2,p3]=railStationParkingRing;
  const middle=(a,b,t=.5)=>a.map((n,i)=>n+(b[i]-n)*t);
  const query=createRingQuery(railStationParkingRing);
  const neighbours=mapData.roads.filter(r=>r[2]==='东南线').flatMap(([,width,,path])=>
    segments(path).filter(({start:[x,z]})=>Math.abs(x+1720)<110&&Math.abs(z+220)<100)
      .map(({start:a,end:b})=>({a,b,width,surface:'road-asphalt',markings:[],gaps:[],chainage:0})));
  const road=buildCityRoadSurfaces(scene,neighbours,{ground:()=>0,materialFor:()=>new T.MeshStandardMaterial()});
  scene.updateMatrixWorld(true);
  const hits=(meshes,[x,z])=>new T.Raycaster(new T.Vector3(x,6,z),new T.Vector3(0,-1,0)).intersectObjects(meshes);
  for(const t of [.1,.35,.5,.75,.9]){
    const roadEdge=middle(p1,p2,t),facingSteps=middle(p0,p3,t);
    const streetHits=hits([parcel,...road.children],middle(roadEdge,facingSteps,.005));
    assert.ok(streetHits.some(h=>h.object===parcel));
    assert.equal(streetHits[0].object.userData.roadSurface,'road-asphalt');
    assert.equal(hits([parcel,...road.children],middle(roadEdge,facingSteps,.15))[0].object,parcel);
    assert.equal(hits([apron,parcel],middle(facingSteps,roadEdge,-.025))[0].object,apron);
    assert.equal(hits([apron,parcel],middle(facingSteps,roadEdge,.025))[0].object,parcel);
  }
  const [x,z]=middle(p0,p2);
  assert.ok(isShunchengParcel(x,z,0));
  assert.ok(stationStreetIntersects([[x-1,z-1],[x+1,z-1],[x+1,z+1],[x-1,z+1]]));
  const cars=scene.getObjectByName('实拍参考 · 站前静态车辆');
  const wheelMesh=cars.children.find(m=>m.geometry.type==='CylinderGeometry');
  let tyres=0;
  for(let i=0;i<wheelMesh.count;i++){
    const matrix=new T.Matrix4();wheelMesh.getMatrixAt(i,matrix);
    if(new T.Vector3().setFromMatrixScale(matrix).z<.60)continue;
    tyres++;
    const wheel=new T.Vector3().setFromMatrixPosition(matrix);
    assert.ok(query.contains(wheel.x,wheel.z));
    assert.ok(Math.abs(wheel.y-.335-parcel.geometry.attributes.position.getY(0))<.01);
  }
  assert.equal(tyres,20);
  const label=scene.getObjectByName('平遥站 · 屋顶独立红字');
  assert.ok(label.material.alphaTest>0&&label.position.y-label.geometry.parameters.height/2>10.5);
  const emitters=stationBoxes.filter(m=>m.material.userData.windowBrightness!==undefined);
  assert.equal(emitters.length,6,'only two existing trims and four entrance panes light up');
  const original=label.material.color.getHex();
  assert.equal(heads.length,161);
  assert.equal(sources.length,heads.length);
  for(const [i,head] of heads.entries()){
    const {material,position}=head;
    assert.ok(material.userData.streetLamp&&material.userData.fixtureLens);
    assert.equal(material.color.getHex(),0xe3dbbf);
    assert.deepEqual(sources[i].toArray(),[position.x,position.y-.23,position.z]);
  }
  setWindowNight(scene,true);
  assert.ok(heads.every(head=>head.material.emissiveIntensity>0));
  assert.ok(emitters.every(m=>m.material.emissiveIntensity>0));
  assert.ok(label.material.emissiveIntensity>0&&label.material.emissiveMap===label.material.map);
  assert.equal(surface.emissive.getHex(),0,'shared wall paint stays unlit');
  setWindowNight(scene,false);
  assert.equal(label.material.color.getHex(),original);
  assert.ok([label,...emitters,...heads].every(m=>m.material.emissiveIntensity===0));
  const mounts=scene.getObjectByName('平遥站 · 屋顶字支脚').children[0];
  const roofTop=10.5+.22+.24,posted=new Set();
  for(let i=0;i<mounts.count;i++){
    const matrix=new T.Matrix4();mounts.getMatrixAt(i,matrix);
    const p=new T.Vector3().setFromMatrixPosition(matrix),size=new T.Vector3().setFromMatrixScale(matrix);
    if(size.y<.10)continue;
    const charIndex=Math.round(p.x/(label.geometry.parameters.width*.4))+1,letter=['平','遥','站'][charIndex];
    const inkY=label.position.y+(128-135-descents[letter])*3.2/256;
    assert.ok(p.y-size.y/2<roofTop&&p.y+size.y/2>inkY,'each post meets roof and ink');
    assert.ok(inkY-roofTop<.17);
    posted.add(letter);
  }
  assert.equal(posted.size,3);
  assert.deepEqual(boards.filter(([name])=>name==='平遥站').map(([,word])=>word),['进站口']);
});
