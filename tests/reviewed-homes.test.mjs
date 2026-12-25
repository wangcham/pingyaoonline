import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {tileAt,tileKey,streetRange,flightRange} from '../dist/tile-grid.js';
import {buildLandTile,createOpenLand,landPatch} from '../dist/open-land.js';
import {spawnPoint} from '../dist/profiles.js';
import {neighbourhoodCorners} from '../dist/neighbourhood-corners.js';
import {setWindowNight} from '../dist/building-lighting.js';
import {exportReviewedHomes,reviewedHomes,verifyPlot} from '../scripts/reviewed-homes.mjs';
import {distantTile} from '../scripts/distant-tiles.mjs';
import {streamCity} from '../dist/mobile-tiles.js';

function emptyBlocks(){
  return new Map(reviewedHomes.map(([x,z])=>[tileKey(...tileAt(x,z)),{ground:[],parts:[],walls:[],signs:[]}]));
}

test('a real hole in a large atlas polygon excludes the whole residential lot',()=>{
  assert.throws(()=>verifyPlot(324,2076,6370,'17074',new Map()),/against interior ring/);
  assert.throws(()=>verifyPlot(2460,132,497,'7113',new Map()),/against interior ring/);
  assert.throws(()=>verifyPlot(1740,1260,794,'8403',new Map(),4),/against outer edge/);
  assert.throws(()=>verifyPlot(-1020,-1356,2003,'11352',new Map()),/against outer edge/);
  assert.throws(()=>verifyPlot(1236,1356,863,'8759',new Map()),/against outer edge/);
  assert.throws(()=>verifyPlot(1284,1332,863,'8759',new Map()),/against outer edge/);
  // The east edge of the plot at X=-612 is 2.4 m from the passage.
  // A one metre shift would leave the lot clear but consume its buffer.
  assert.throws(()=>verifyPlot(-611,-924,1913,'11808',new Map(),3),/against interior ring/);
});

test('northern parcel matches the roof slab and a separate occupied east parcel stays excluded',()=>{
  const tiles=emptyBlocks();
  assert.ok(verifyPlot(-900,-852,2056,'11943',tiles));
  assert.throws(()=>verifyPlot(-900,-852,2056,'11943',tiles,3),/changed residential source/);
  const occupied={ground:[],parts:[],walls:[[[[875,-182],[877,-182],[877,-179],[875,-179]]]],signs:[]};
  tiles.set(tileKey(...tileAt(876,-180)),occupied);
  assert.throws(()=>verifyPlot(876,-180,1232,'6901',tiles),/against wall/);
  assert.ok(!reviewedHomes.some(([x,z])=>x===876&&z===-180));
  // The satellite view shows an open work yard here. Preserve the original
  // scene but do not extend this procedural house to the streamed map.
  assert.ok(!reviewedHomes.some(([x,z])=>x===1644&&z===492));
  assert.equal(landPatch(68,20).kind,'residential');
});

test('reviewed streamed homes preserve original transforms, colours, rooms and yards at both distances',()=>{
  const tiles=emptyBlocks();
  exportReviewedHomes(tiles);
  for(const [x,z] of reviewedHomes){
    const tile=tiles.get(tileKey(...tileAt(x,z)));
    const model=buildLandTile(Math.floor(x/192),Math.floor(z/192),p=>p.x===x&&p.z===z);
    const original=model.children[0];
    assert.deepEqual(tile.walls,[]);
    assert.equal(tile.trees.length,5*original.userData.seasonTrees.length);
    assert.equal(Object.keys(tile.homes).length,original.children.length);
    for(const mesh of original.children){
      const level=mesh.material.userData.windowBrightness;
      const kind=level!==undefined?'window'+level:mesh.userData.seasonFoliage?'foliage':
        mesh.geometry.type==='CylinderGeometry'?'stem':mesh.geometry.type==='ExtrudeGeometry'?'roof':'box';
      assert.deepEqual(tile.homes[kind].matrices,[...mesh.instanceMatrix.array]);
      assert.deepEqual(tile.homes[kind].colors,[...mesh.instanceColor.array]);
    }
    assert.deepEqual(distantTile(tile).homes,tile.homes);
  }
});

test('reject new occupancy even if a wall belongs to an adjacent block',()=>{
  const tiles=emptyBlocks(),[x,z]=reviewedHomes[0],[i,j]=tileAt(x,z);
  const wall=[[x,z],[x+1,z],[x+1,z+1],[x,z+1]];
  tiles.set(tileKey(i+1,j),{walls:[[wall]],signs:[],parts:[],ground:[]});
  assert.throws(()=>exportReviewedHomes(tiles),/against wall/);
});

test('a neighbouring tree crown keeps the parcel clear even when the trunk is outside',()=>{
  const tiles=emptyBlocks(),[x,z]=reviewedHomes[0],[i,j]=tileAt(x,z);
  tiles.set(tileKey(i+1,j),{walls:[],signs:[],parts:[],ground:[],trees:[(x+13)*1000,0,z*1000,8000,2100]});
  assert.throws(()=>exportReviewedHomes(tiles),/against tree/);
});

test('multi-storey transfers require the reviewed floor count and matching atlas height',()=>{
  const tiles=emptyBlocks();
  for(const [x,z,index,id,floors] of reviewedHomes.filter(r=>r[4]>2)){
    assert.throws(()=>verifyPlot(x,z,index,id,tiles),/changed residential source/);
    assert.equal(verifyPlot(x,z,index,id,tiles,floors),tiles.get(tileKey(...tileAt(x,z))));
  }
});

test('the verified village yard retains its pitched roof and cannot be exported as a flat two-storey home',async t=>{
  const x=-4020,z=6300,tiles=emptyBlocks();
  assert.throws(()=>verifyPlot(x,z,4995,'22937',tiles,2),/changed residential source/);
  assert.throws(()=>verifyPlot(-180,3852,6597,'20001',tiles,1),/changed residential source/);
  exportReviewedHomes(tiles);
  const data=tiles.get(tileKey(...tileAt(x,z))),scene=new T.Scene();
  const city=streamCity(scene,()=>{});
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>data}));
  await city.load(0,0);
  const roof=scene.getObjectByName('原版住宅 · roof');
  const original=buildLandTile(Math.floor(x/192),Math.floor(z/192),p=>p.x===x&&p.z===z);
  const source=original.children[0].children.find(m=>m.geometry.type==='ExtrudeGeometry');
  assert.equal(roof.material.roughness,source.material.roughness);
  assert.deepEqual(roof.instanceMatrix.array,source.instanceMatrix.array);
  for(const attr of ['position','normal','uv'])
    assert.deepEqual(roof.geometry.attributes[attr].array,source.geometry.attributes[attr].array);
});

function lights(root,x,z,night){
  const result=[];
  root.traverseVisible(mesh=>{
    const level=mesh.material?.userData?.windowBrightness;
    if(level===undefined)return;
    if(night!==undefined)assert.equal(mesh.material.emissiveIntensity,night?level:0);
    const m=mesh.instanceMatrix.array,c=mesh.instanceColor.array;
    for(let i=0;i<mesh.count;i++){
      const a=i*16;
      if(Math.abs(m[a+12]-x)>=12||Math.abs(m[a+14]-z)>=12)continue;
      const brightness=mesh.geometry.attributes.roomLevel?.getX(i)??Math.fround(level);
      result.push([brightness,...m.slice(a,a+16),...c.slice(i*3,i*3+3)]);
    }
  });
  return result.sort();
}

test('packed distant rooms preserve the original roof, walls, yards, trees and all four brightness levels',()=>{
  for(const [x,z] of [[996,-1332],[468,4908]]){
    const source=packWindows=>buildLandTile(Math.floor(x/192),Math.floor(z/192),
      p=>p.x===x&&p.z===z,null,undefined,{packWindows}).children[0];
    const near=source(false),far=source(true);
    const windows=far.children.filter(o=>o.geometry.attributes.roomLevel);
    assert.equal(windows.length,1);
    assert.deepEqual(lights(far,x,z),lights(near,x,z));
    const structure=g=>g.children.filter(o=>o.material.userData.windowBrightness===undefined)
      .map(m=>[m.geometry.type,m.geometry.attributes.position.array,m.instanceMatrix.array,m.instanceColor.array]);
    assert.deepEqual(structure(far),structure(near));
    assert.deepEqual(far.userData.seasonTrees,near.userData.seasonTrees);
    if(x===996)assert.equal(new Set(windows[0].geometry.attributes.roomLevel.array).size,4);
  }
});

test('original city preserves each room and lantern through unloading, approach, dawn and dusk',()=>{
  const scene=new T.Scene(),update=createOpenLand(scene),far={x:-3200,y:2,z:3500};
  for(const [x,z] of [...reviewedHomes,...neighbourhoodCorners.map(p=>[p.x,p.z])]){
    const original=buildLandTile(Math.floor(x/192),Math.floor(z/192),p=>p.x===x&&p.z===z);
    const expected=lights(original,x,z);
    assert.ok(expected.length,[x,z].join());
    update(far,true);
    assert.deepEqual(lights(scene,x,z,true),expected);
    update({x,z,y:2},true);
    assert.deepEqual(lights(scene,x,z,true),expected);
    update(far,true);
    assert.deepEqual(lights(scene,x,z,true),expected);
    // model.setNight updates every attached group before streaming runs.
    setWindowNight(scene,false);
    update(far,false);
    assert.deepEqual(lights(scene,x,z,false),[]);
    setWindowNight(scene,true);
    update(far,true);
    assert.deepEqual(lights(scene,x,z,true),expected);
  }
});

test('preheated original residences stay complete across the detailed block edge without duplicating the reviewed neighbour',()=>{
  const scene=new T.Scene(),update=createOpenLand(scene);
  const near={x:1572,y:2,z:-108},far={...near,z:592},flight={...near,z:900};
  const sites=[[1572,-108],[1548,-108]];
  const expected=sites.map(([x,z])=>{
    const source=buildLandTile(8,-1,p=>p.x===x&&p.z===z);
    return lights(source,x,z);
  });
  assert.deepEqual(expected.map(a=>a.length),[24,36]);
  const check=()=>sites.forEach(([x,z],i)=>assert.deepEqual(lights(scene,x,z,true),expected[i]));
  for(let i=0;i<115;i++)update(far,false,720);
  assert.deepEqual(lights(scene,near.x,near.z,false),[]);
  update(far,true,720);
  check();
  for(const position of [near,far,near,far]){
    update(position,true,720);
    check();
  }
  for(let i=0;i<205;i++)update(flight,true,1120);
  check();
  update(flight,false,1120);
  assert.deepEqual(lights(scene,near.x,near.z,false),[]);
  update(flight,true,1120);
  check();
  update({x:-3700,y:2,z:5400},true,720);
  assert.deepEqual(lights(scene,near.x,near.z,true),[]);
});

test('flight-only houses are prepared off scene and ready on the very first frame of takeoff',()=>{
  const scene=new T.Scene(),eye={x:1572,y:2,z:1000};
  const source=buildLandTile(8,-1,p=>p.x===1572&&p.z===-108);
  const expected=lights(source,1572,-108);
  let prepared=0;
  const lighting={bind(group){
    if(lights(group,1572,-108).length)prepared++;
  }};
  const update=createOpenLand(scene,undefined,lighting,flightRange);
  for(let i=0;i<240;i++)update(eye,false,streetRange);
  assert.equal(prepared,1);
  for(let i=0;i<2;i++){
    update(eye,true,streetRange);
    assert.deepEqual(lights(scene,1572,-108,true),[]);
    update(eye,true,flightRange);
    assert.deepEqual(lights(scene,1572,-108,true),expected);
  }
  assert.equal(prepared,1);
});

test('aerial entry retains the eight neighbours outside the single detailed tile',()=>{
  const scene=new T.Scene(),update=createOpenLand(scene);
  const eye={x:768,y:1590,z:-334};
  let slices=0;
  while(!update.prepare(eye,false,1350))assert.ok(++slices<250);
  const x=588,z=-564;
  const expected=lights(buildLandTile(3,-3,p=>p.x===x&&p.z===z),x,z);
  assert.equal(expected.length,60);
  assert.deepEqual(lights(scene,x,z,false),[]);
  update(eye,true,1350);
  assert.deepEqual(lights(scene,x,z,true),expected);
  const cached=[];
  scene.getObjectByName('街角与住宅夜景').traverse(o=>{
    if(o.material?.userData.windowBrightness>0)cached.push(o.material);
  });
  assert.ok(cached.length>0);
  eye.y=2;
  while(!update.prepare(eye,true,1350))assert.ok(++slices<500);
  assert.deepEqual(lights(scene,x,z,true),expected);
  setWindowNight(scene,false);
  update(eye,false,1350);
  assert.ok(cached.every(m=>m.emissiveIntensity===0),'replaced night blocks also switch off');
});

test('cold entry and a distant saved position have every residential window before the first draw',()=>{
  const scene=new T.Scene(),update=createOpenLand(scene,undefined,null,flightRange);
  for(const [x,z] of [spawnPoint(1),[1572,-108]]){
    const pos={x,y:2,z};
    let passes=0;
    while(!update.prepare(pos,true,streetRange))assert.ok(++passes<250);
    assert.equal(update(pos,true,streetRange),false);
    assert.equal(update.prepare(pos,true,streetRange),true);
    const count=new Map();
    scene.traverseVisible(o=>{
      if(!o.isInstancedMesh||o.userData.lantern||o.material.userData.windowBrightness===undefined)return;
      assert.equal(o.material.emissiveIntensity,o.material.userData.windowBrightness);
      const a=o.instanceMatrix.array;
      for(let k=0;k<a.length;k+=16){
        const id=[Math.floor(a[k+12]/24),Math.floor(a[k+14]/24)].join();
        count.set(id,(count.get(id)??0)+1);
      }
    });
    let checked=0;
    for(let i=Math.floor((x-streetRange)/24);i<=(x+streetRange)/24;i++){
      for(let j=Math.floor((z-streetRange)/24);j<=(z+streetRange)/24;j++){
        const p=landPatch(i,j);
        if(!p||!['residential','yard'].includes(p.kind)||Math.hypot(p.x-x,p.z-z)>streetRange)continue;
        const floors=p.kind==='yard'?1:2+Math.floor(p.rand()*5);
        assert.equal(count.get([i,j].join()),12*floors,[p.x,p.z].join());
        checked++;
      }
    }
    assert.ok(checked>200);
  }
});
