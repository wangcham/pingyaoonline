import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addReviewedGaps} from '../dist/atlas-footprints.js';
import {regions} from './distant-tiles.mjs';
import {reviewedHomes,exportReviewedHomes} from './reviewed-homes.mjs';
import {tileAt,tileKey} from '../dist/tile-grid.js';
import {createOldTownLayout} from '../dist/old-town-layout.js';
import {planMoatLandscape} from '../dist/moat-data.js';
import {isGateApproach} from '../dist/gate-approaches.js';
import {westNeighbourBlocks} from '../dist/west-neighbourhood-data.js';
import {liugenGardenPoint} from '../dist/liugen-garden.js';

const read=file=>readFileSync(new URL('../.mobile-cache/'+file,import.meta.url));
const near=JSON.parse(read('index.json')),far=JSON.parse(read('far-v6.json'));
const groups=regions(near);
const fixtureTable={lamps:[],lanterns:[]};
// Matching near and far blocks can both be stale. Reconstruct the reviewed
// batches from the original model too, and require every expected tile.
const expectedHomes=new Map(reviewedHomes.map(([x,z])=>[
  tileKey(...tileAt(x,z)),{ground:[],parts:[],signs:[],walls:[]}
]));
exportReviewedHomes(expectedHomes);

// Two generations of cache can agree on an incomplete building. Compare
// each one directly with the surveyed roof, walls and original pigments.
function reviewedSurfaces(){
  const root=addReviewedGaps(new T.Scene()),byTile=new Map();
  function block(i,j){
    const key=tileKey(i,j);
    if(!byTile.has(key))byTile.set(key,{faces:new Set(),records:[]});
    return byTile.get(key);
  }
  for(const record of root.userData.heightRecords){
    const xs=record.ring.map(p=>p[0]),zs=record.ring.map(p=>p[1]);
    const [left,top]=tileAt(Math.min(...xs),Math.min(...zs));
    const [right,bottom]=tileAt(Math.max(...xs),Math.max(...zs));
    for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++)block(i,j).records.push(record);
  }
  for(const mesh of root.children){
    const {index,attributes:{position,color}}=mesh.geometry;
    for(let i=0;i<index.count;i+=3){
      const points=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(position,index.getX(i+k)));
      const [a,b,c]=points,rgb=new T.Color().fromBufferAttribute(color,index.getX(i)).getHex();
      const key=tileAt((a.x+b.x+c.x)/3,(a.z+b.z+c.z)/3);
      const vertices=points.flatMap(p=>p.toArray().map(v=>Math.round(v*1000)));
      block(...key).faces.add([rgb,...vertices].join(','));
    }
  }
  return byTile;
}
// Compare geometry and linear emission in source order. Matching totals
// alone cannot catch an index that accidentally lights a different window.
function compareLights(key,nearTile,farTile){
  for(const [list,geometry,stride] of [['glow','parts',14],['litFaces','ground',10]]){
    const a=nearTile[list]??[],b=farTile[list]??[];
    assert.equal(a.length,b.length,key+' '+list);
    for(let i=0;i<a.length;i+=2){
      assert.equal(a[i+1],b[i+1],key+' '+list+' emission');
      for(let j=0;j<stride;j++){
        if(nearTile[geometry][a[i]*stride+j]!==farTile[geometry][b[i]*stride+j])
          assert.fail(key+' '+list+' transform mismatch at '+i/2);
      }
    }
  }
  for(const field of ['panes','lanterns','plazaLanterns','homes'])
    assert.deepEqual(nearTile[field]??[],farTile[field]??[],key+' '+field);
}
const [gardenX,gardenZ]=liugenGardenPoint(0,0).map(x=>x*1000);
const gardenRadius=(x,z)=>Math.hypot(x-gardenX,z-gardenZ);
const gardenLoop=westNeighbourBlocks.find(b=>b.id==='C04-09').lanes.find(l=>l.frame==='garden'&&l.points.length===49);
const perimeter=gardenLoop.points.slice(0,-1).map(([x,z])=>{
  const dx=1000*x-gardenX,dz=1000*z-gardenZ,k=1+2040/Math.hypot(dx,dz);
  return [gardenX+dx*k,gardenZ+dz*k];
});
// Compare lights with the original fixtures, including the openings kept
// clear for gate traffic. An unrelated window nearby is not a match.
const pathLights=new Map();
for(const {x,z,dx,dz} of planMoatLandscape().furniture){
  if(isGateApproach(x,z,3.4))continue;
  const u=x+3.1*dx,v=z+3.1*dz,key=tileKey(...tileAt(u,v));
  if(!pathLights.has(key))pathLights.set(key,[]);
  pathLights.get(key).push([u*1000,v*1000]);
}
assert.deepEqual(new Set(groups.keys()),new Set(far));
function inspect(distant){
  const reviewed=reviewedSurfaces();
  const result={blocks:0,lightBlocks:0,litParts:0,litFaces:0,lampHeads:0,trafficHeads:0,pathLights:0,lanterns:0,courtyardLanterns:0,plazaLanterns:0,meadowFaces:0,roadFaces:0,bankGrass:0,parkGrass:0,regionalGrass:0,streetSlabs:0,yardSlabs:0,marketFaces:0,marketCovers:0,fieldFaces:0,treeSources:0,leafParts:0,footprints:0};
  const fixtureFaces=new Map([0xe5d4a0,0xe4cc93,0xf6dda3,0xefd698,0xead5a3].map(tint=>[tint,{top:0,side:0}]));
  let crowns=0,lawns=0,groveTrees=0,groveLeaves=0;
  let gardenFaces=0,gardenLamps=0,gardenStrips=0;
  const gardenEdge=new Set();
  const residentialGrass=new Map([[0x788266,0],[0x738363,0]]);
  function check({ground,parts,glow=[],litFaces=[],lamps=[],lanterns=[],lanternParts=[],plazaLanterns=[],leaves=[],fineCrowns=[],groveParts=[],walls=[],meadowFaces=[],roadFaces=[],trees=[],finishes,uv,streetSlabs=[],yardSlabs=[],vergeColors=[]},key){
    if(reviewed.has(key)){
      const {faces,records}=reviewed.get(key),seen=new Set();
      for(let i=0;i<ground.length;i+=10){
        const face=ground.slice(i,i+10).join(',');
        if(!faces.has(face))continue;
        assert.ok(!seen.has(face),key+' duplicate infill triangle');
        seen.add(face);
      }
      assert.deepEqual(seen,faces,key+' surveyed roof and walls');
      if(!distant)for(const {id,ring,height} of records){
        const matches=walls.filter(([outline])=>JSON.stringify(outline)===JSON.stringify(ring));
        assert.equal(matches.length,1,key+' '+id+' footprint');
        assert.equal(matches[0][1],height,key+' '+id+' height');
      }
      reviewed.delete(key);
    }
    result.blocks++;
    assert.equal(parts.length%14,0,key);assert.equal(ground.length%10,0,key);
    function validate(refs,limit,stride){
      assert.equal(refs.length%stride,0,key);
      let prev=-1;
      for(let i=0;i<refs.length;i+=stride){
        const index=refs[i];
        assert.ok(Number.isInteger(index)&&index>prev&&index<limit,key);
        if(stride===2)assert.ok(refs[i+1]>0&&refs[i+1]<=0xffffff,key);
        prev=index;
      }
    }
    const blades=finishes?.['verge-grass']??[],soil=finishes?.['road-verge']??[];
    validate(blades,ground.length/10,1);validate(soil,ground.length/10,1);
    validate(vergeColors,ground.length/10,4);
    const verges=new Set([...blades,...soil]);
    assert.equal(verges.size,vergeColors.length/4,key);
    for(let i=0;i<vergeColors.length;i+=4){
      assert.ok(verges.has(vergeColors[i]),key+' verge colour on unrelated ground');
      for(let j=1;j<=3;j++)assert.ok(Number.isInteger(vergeColors[i+j])&&vergeColors[i+j]>=0&&vergeColors[i+j]<=0xffffff,key);
    }
    result.vergeBlades=(result.vergeBlades??0)+blades.length;
    result.vergeSoil=(result.vergeSoil??0)+soil.length;
    for(const refs of [streetSlabs,yardSlabs]){
      validate(refs,parts.length/14,1);
      for(const i of refs)assert.equal(parts[i*14],0,key+' expected original paving box');
    }
    assert.equal(new Set([...streetSlabs,...yardSlabs]).size,streetSlabs.length+yardSlabs.length,key);
    result.streetSlabs+=streetSlabs.length;result.yardSlabs+=yardSlabs.length;
    for(const name of ['market-stone','market-cover']){
      const refs=finishes?.[name];
      if(!refs)continue;
      validate(refs,ground.length/10,1);
      assert.equal(uv[name].length,refs.length*6,key+' missing market paving coordinates');
      assert.ok(uv[name].every(Number.isFinite),key);
      result[name==='market-stone'?'marketFaces':'marketCovers']+=refs.length;
    }
    const fields=finishes?.['survey-field']??[];
    validate(fields,ground.length/10,1);
    result.fieldFaces+=fields.length;
    const cover=finishes?.['regional-green']??[];
    validate(cover,ground.length/10,1);
    result.regionalGrass+=cover.length;
    for(const i of cover){
      if(ground[i*10]===0x758c54){
        // Original Liugen Garden loop, 48 perimeter vertices in both LODs.
        for(const k of [1,4,7]){
          const x=ground[i*10+k],z=ground[i*10+k+2];
          assert.ok(perimeter.some(([u,v])=>Math.hypot(x-u,z-v)<2),key+' unexpected garden perimeter');
          gardenEdge.add(x+','+z);
        }
        gardenFaces++;
      }else if(residentialGrass.has(ground[i*10])){
        const tone=ground[i*10];
        residentialGrass.set(tone,residentialGrass.get(tone)+1);
      }else assert.equal(ground[i*10],0x788768,key+' unexpected park cover colour');
    }
    const parks=finishes?.['park-turf']??[];
    validate(parks,ground.length/10,1);
    result.parkGrass+=parks.length;
    for(const i of parks){
      const tone=ground[i*10];
      assert.ok([0x829468,0x7b8d59,0x8a995f].includes(tone),key+' unexpected park grass colour');
      if(tone===0x8a995f)lawns++;
    }
    validate(fineCrowns,parts.length/14,1);
    validate(groveParts,parts.length/14,1);
    for(const i of groveParts){
      const kind=parts[i*14];
      assert.ok(kind===1||kind===2,key+' unexpected grove geometry');
      assert.equal(leaves.includes(i),kind===1,key+' misclassified grove part');
      if(kind===1)groveLeaves++;
      else groveTrees++;
    }
    for(const i of fineCrowns){
      assert.ok(leaves.includes(i)&&parts[i*14]===1,key+' missing seasonal crown');
      assert.ok([0x63804d,0x789052].includes(parts[i*14+1]),key+' changed crown colour');
      crowns++;
    }
    const banks=finishes?.['moat-turf']??[];
    validate(banks,ground.length/10,1);
    result.bankGrass+=banks.length;
    for(const i of banks)assert.ok([0x7c8962,0x87926a].includes(ground[i*10]),key+' unexpected river turf colour');
    assert.equal(trees.length%5,0,key);
    assert.ok(trees.every(Number.isFinite),key);
    for(let i=0;i<trees.length;i+=5)assert.ok(trees[i+3]>0&&trees[i+4]>0,key);
    result.treeSources+=trees.length/5;
    validate(meadowFaces,ground.length/10,1);
    result.meadowFaces+=meadowFaces.length;
    validate(roadFaces,ground.length/10,1);
    if(roadFaces.length){
      const other=new Set([...meadowFaces,...Object.values(finishes??{}).flat()]);
      for(const i of roadFaces)assert.ok(!other.has(i),key+' road snow overlaps another surface');
    }
    result.roadFaces+=roadFaces.length;
    if(meadowFaces.length){
      const textured=new Set(Object.values(finishes??{}).flat());
      for(const i of meadowFaces){
        assert.equal(ground[i*10],0x609451,key);
        assert.ok(!textured.has(i),key+' grass overlaps a different ground finish');
      }
    }
    validate(glow,parts.length/14,2);validate(litFaces,ground.length/10,2);validate(leaves,parts.length/14,1);
    assert.equal(lamps.length%3,0,key);assert.ok(lamps.every(Number.isFinite),key);
    if(!distant){
      for(let n=0;n<glow.length;n+=2){
        const j=glow[n]*14,tint=parts[j+1];
        if(tint!==0xf5dfa7&&tint!==0xeed1a0)continue;
        const x=parts[j+11],z=parts[j+13];
        if(gardenRadius(x,z)>30000)continue;
        if(tint===0xeed1a0){gardenStrips++;continue;}
        assert.ok(lamps.some((v,i)=>i%3===0&&v===x&&lamps[i+2]===z),key+' missing garden light');
        gardenLamps++;
      }
    }
    // Each point source is 23 cm below its original fixture. A lit window
    // elsewhere in the same block must not hide a dark street lamp.
    for(let i=0;i<lamps.length;i+=3){
      let matched=0;
      for(let n=0;n<glow.length;n+=2){
        const j=glow[n]*14;
        if(parts[j+11]===lamps[i]&&parts[j+13]===lamps[i+2]&&
           Math.abs(parts[j+12]-230-lamps[i+1])<=1)matched++;
      }
      assert.equal(matched,1,key+' expected one switched street lamp at '+lamps.slice(i,i+3));
    }
    assert.equal(lanterns.length%3,0,key);assert.ok(lanterns.every(Number.isFinite),key);
    validate(lanternParts,parts.length/14,1);
    if(lanternParts.length||lanterns.length){
      const lit=new Set();
      for(let i=0;i<glow.length;i+=2)lit.add(glow[i]);
      let pos=0;
      for(const index of lanternParts){
        const j=index*14;
        if(parts[j]===2){
          assert.ok(!lit.has(index),key+' brass fittings must not emit light');
          continue;
        }
        assert.ok(lit.has(index),key+' dark lantern');
        if(parts[j]===1){
          assert.equal(parts[j+1],0xb3412c,key+' wrong courtyard lantern colour');
          assert.deepEqual(parts.slice(j+2,j+11),[480,0,0,0,650,0,0,0,480],key);
          assert.equal(parts[j+12],2200,key);
          result.courtyardLanterns++;
        }else{
          assert.equal(parts[j],0,key);
          assert.ok([0xe1b64a,0xc33722].includes(parts[j+1]),key+' wrong silk colour');
          assert.equal(parts[j+6],710,key);
          for(const k of [2,8])assert.ok(Math.abs(Math.hypot(parts[j+k],parts[j+k+2])-530)<1,key+' wrong shade radius');
        }
        assert.deepEqual(parts.slice(j+11,j+14),lanterns.slice(pos,pos+3),key+' detached light');
        pos+=3;
      }
      assert.equal(pos,lanterns.length,key+' missing lantern shade');
    }
    result.lanterns+=lanterns.length/3;
    assert.equal(plazaLanterns.length%16,0,key);
    for(let i=0;i<plazaLanterns.length;i+=16){
      const m=plazaLanterns.slice(i,i+16);
      assert.ok(m.every(Number.isFinite));
      assert.equal(tileKey(...tileAt(m[12],m[14])),key);
      assert.ok(Math.abs(Math.hypot(m[0],m[2])-.529)<.001&&Math.abs(m[5]-3.006)<.001);
      assert.ok(Math.abs(m[13]-3.137)<.001&&m[15]===1);
      result.plazaLanterns++;
    }
    // These original shop and theatre lights have two top triangles and
    // eight vertical ones. A surviving top alone is invisible from the street.
    if(!distant)for(let n=0;n<litFaces.length;n+=2){
      const i=litFaces[n]*10,fixture=fixtureFaces.get(ground[i]);
      if(!fixture)continue;
      if(ground[i+2]===ground[i+5]&&ground[i+2]===ground[i+8])fixture.top++;
      else fixture.side++;
    }
    for(let i=0;i<glow.length;i+=2)assert.ok(parts[glow[i]*14]<4,'signal lights must stay independent');
    // Each red/amber/green triplet belongs to a single direction and
    // retains its surveyed head position even when a block loads at night.
    for(let j=0;j<parts.length;j+=14){
      const kind=parts[j];
      if(kind<5)continue;
      assert.ok(!distant&&(kind===5||kind===8),key+' unexpected signal group');
      for(const k of [1,2]){
        const offset=j+14*k;
        assert.equal(parts[offset],kind+k,key+' missing signal lens');
        assert.equal(parts[offset+11],parts[j+11]);
        assert.equal(parts[offset+13],parts[j+13]);
        assert.ok(Math.abs(parts[j+12]-parts[offset+12]-510*k)<=1);
      }
      result.trafficHeads++;
      j+=28;
    }
    if(!distant)for(const [x,z] of pathLights.get(key)??[]){
      let count=0;
      for(let i=0;i<glow.length;i+=2){
        const j=glow[i]*14;
        if(Math.hypot(parts[j+11]-x,parts[j+13]-z)>2)continue;
        if(parts[j+2]===220&&parts[j+6]===170&&parts[j+10]===220)count++;
      }
      assert.equal(count,1,key+' expected one switched river lamp at '+[x,z]);
      let caps=0;
      for(let j=0;j<parts.length;j+=14){
        if(parts[j+2]!==380||parts[j+6]!==120||parts[j+10]!==380)continue;
        if(Math.hypot(parts[j+11]-x,parts[j+13]-z)<=2)caps++;
      }
      assert.equal(caps,1,key+' expected the original lamp cap at '+[x,z]);
      result.pathLights++;
    }
    if(glow.length||litFaces.length)result.lightBlocks++;
    result.litParts+=glow.length/2;result.litFaces+=litFaces.length/2;
    result.lampHeads+=lamps.length/3;result.leafParts+=leaves.length;result.footprints+=walls.length;
    if(key==='0_0'&&!distant)assert.ok(lamps.length&&glow.length,'spawn street lighting');
  }
  for(const key of distant?far:near){
    const data=JSON.parse(gunzipSync(read(key+'.gz')));
    if(!distant){
      check(data,key);
      // JSON serialisation normalises signed zero in the transforms.
      const expected=expectedHomes.get(key)?.homes;
      assert.deepEqual(data.homes,expected&&JSON.parse(JSON.stringify(expected)),key+' residential instances');
      expectedHomes.delete(key);
      for(const kind of ['lamps','lanterns'])if(data[kind])fixtureTable[kind].push(...data[kind]);
    }
    else{
      assert.deepEqual(new Set(Object.keys(data)),new Set(groups.get(key)),key);
      for(const [id,tile] of Object.entries(data)){
        check(tile,id);
        compareLights(id,JSON.parse(gunzipSync(read(id+'.gz'))),tile);
      }
    }
  }
  if(!distant){
    assert.equal(expectedHomes.size,0,'missing reviewed residential block');
    const spawn=JSON.parse(gunzipSync(read('0_0.gz')));
    const {native,evening,...streamed}=spawn.fixtures;
    assert.ok(evening.length%7===0&&evening.every(Number.isFinite));
    assert.deepEqual(evening.slice(3,7),[0xffd59c,22,5.78,1.72],'pastry counter light');
    assert.deepEqual(streamed,fixtureTable,'all lamp and lantern positions must be ready in the entry tile');
    assert.ok(native.length>0&&native.length%6===0&&native.every(Number.isFinite));
    const nativeTypes=new Set();
    for(let i=0;i<native.length;i+=6){
      assert.ok(native[i+4]>0&&native[i+5]>0);
      nativeTypes.add(native[i+3]);
    }
    assert.ok(nativeTypes.has(0xffda9d)&&nativeTypes.has(0xffda94),'campus lights and station masts');
  }
  assert.equal(reviewed.size,0,'missing infill block');
  assert.equal(result.blocks,near.length);
  assert.equal(gardenEdge.size,48,'Liugen Garden perimeter');
  assert.equal(gardenFaces,46,'Liugen Garden ground');
  assert.equal(residentialGrass.get(0x788266),2938*2,'western residential planting strips');
  assert.equal(residentialGrass.get(0x738363),2934*2,'western planted courts');
  if(!distant){
    assert.equal(gardenLamps,10,'Liugen Garden lights');
    assert.equal(gardenStrips,4,'Liugen Garden pergolas');
  }
  assert.equal(lawns,8,'four Shuncheng lawn rectangles');
  assert.equal(crowns,16,'four full-detail tree crowns per lawn');
  assert.equal(groveTrees,5,'Shuncheng roadside trunks');
  assert.equal(groveLeaves,24,'Shuncheng roadside crowns and bushes');
  assert.equal(result.plazaLanterns,16,'four original lantern posts with four panels each');
  assert.ok(result.fieldFaces&&result.bankGrass&&result.parkGrass&&result.regionalGrass&&result.meadowFaces&&result.leafParts&&result.lightBlocks);
  assert.ok(result.streetSlabs&&result.yardSlabs&&result.marketFaces);
  if(!distant){
    for(const [tint,{top,side}] of fixtureFaces){
      assert.ok(top>0&&top%2===0,'missing lamp lens '+tint.toString(16));
      assert.equal(side,top*4,'missing lamp sides '+tint.toString(16));
    }
    assert.equal(result.marketCovers,6,'three utility covers south of the market tower');
    assert.equal(result.courtyardLanterns,4*createOldTownLayout().filter(p=>!p.compact).length,'four original lamps per full-size court');
    assert.ok(result.lanterns>result.courtyardLanterns&&result.lampHeads>0&&result.treeSources>0);
    assert.ok(result.pathLights>0&&result.trafficHeads>0);
    assert.equal(result.pathLights,[...pathLights.values()].flat().length);
  }
  else {assert.equal(result.treeSources,0);assert.ok(result.roadFaces>0);}
  return result;
}
console.log({regions:far.length,near:inspect(false),far:inspect(true)});
