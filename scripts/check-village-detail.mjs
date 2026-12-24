// Read back the complete mobile build. Check each recovered base, tree trunk,
// shrub and crown against the deterministic source and the actual tile walls.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Group,Matrix4,Vector3,Color} from 'three';
import {tileAt,tileKey,regionAt,regionKey} from '../dist/tile-grid.js';
import {exportMeadowClumps,exportSouthPlots,exportVillageDetail,villageDetailAt,villageRoadFace} from './village-detail.mjs';
import {westGroundHeight} from '../dist/west-terrain.js';
import {createFringeBoundary} from '../dist/fringe-detail.js';
import {regionalReserved,regionalOpenGround,regionalSurfaceOwner,regionalFrameContains,regionalAlleys,regionalInRoof,regionalRoadClear} from '../dist/regional-survey.js';
import {surveyTrackLayers,drawSurveyedAlleys} from '../dist/west-link-district.js';
import {makeGrid,pointInRing} from '../dist/geography.js';
import {mapData} from '../dist/map-data.js';
import {schoolSiteIntersects} from '../dist/school-sites-data.js';
import {civicSiteIntersects} from '../dist/civic-sites-data.js';
import {isMoatCorridor} from '../dist/moat-data.js';
import {clearancePolygonsOverlap,clearanceRect} from '../dist/road-clearance.js';

const data=name=>readFileSync(new URL('../.mobile-cache/'+name,import.meta.url));
const block=key=>JSON.parse(gunzipSync(data(key+'.gz')));
const walls=[],scene=new Group(),expected=new Map();
const panes=new Set(),levels=new Set();
const inside=createFringeBoundary(),paving=new Set();
const trackArea=new Map();
const roadside=new Set(),southTrees=new Set(),trunks=new Set();
const courtBases=new Set(),seats=new Set();
const park=mapData.areas.find(([kind,r])=>kind==='park'&&pointInRing(299.548,-1142.938,r))[1];
const parkTrees=new Set(),parkTrunks=new Set();
const treeSources=makeGrid(16000);
const sidewalks=[],alleyGrid=makeGrid(16);
let alleyFaces=0,laneFaces=0,texturedAlleys=0;
function alleyFinish(tile){
  return (tile.finishes?.['survey-alley']??[]).map(i=>tile.ground.slice(i*10,i*10+10));
}
function trackFaces(tile){
  return (tile.finishes?.['village-track']??[]).map(i=>tile.ground.slice(i*10,i*10+10));
}
function fieldFaces(tile){
  return (tile.finishes?.['survey-field']??[]).map(i=>tile.ground.slice(i*10,i*10+10));
}
for(const k of JSON.parse(data('index.json'))){
  const tile=block(k),windows=tile.panes??[];
  for(let i=0;i<(tile.trees?.length??0);i+=5){
    const [x,y,z,height,crown]=tile.trees.slice(i,i+5);
    const reach=(crown+3780)/2;
    treeSources.add({x,z,crown},x-reach,z-reach,x+reach,z+reach);
    if(height===6100&&crown===5500&&y===80&&pointInRing(x/1000,z/1000,park)){
      const id=[x,z].join(','),ring=clearanceRect(x/1000,z/1000,6.5,6.5);
      assert.ok(!parkTrees.has(id),'duplicate park tree '+id);
      assert.ok(ring.every(([u,v])=>inside(u,v)&&pointInRing(u,v,park)),'park edge '+id);
      assert.ok(!mapData.areas.some(([,q])=>q!==park&&clearancePolygonsOverlap(q,ring)),'park tree obstacle '+id);
      parkTrees.add(id);
    }
    if(height!==6800||crown!==4600||y!==160)continue;
    const u=x/1000,v=z/1000,frame=regionalSurfaceOwner(u,v);
    if(frame!=='south-seam'&&!villageDetailAt(frame,u,v))continue;
    if(!regionalFrameContains(frame,u,v)||!inside(u,v)||regionalReserved(u,v,35))continue;
    const id=[x,z].join(',');
    if(frame==='south-seam'){
      const ring=clearanceRect(u,v,5.6,5.6);
      assert.ok(ring.every(([a,b])=>inside(a,b)&&!regionalReserved(a,b,34)&&!isMoatCorridor(a,b,40)));
      assert.ok(!schoolSiteIntersects(ring)&&!civicSiteIntersects(ring));
      assert.ok(!mapData.areas.some(([,q])=>clearancePolygonsOverlap(q,ring)),'south tree obstacle '+id);
      southTrees.add(id);
    }
    assert.ok(!roadside.has(id),'duplicate row tree '+id);
    roadside.add(id);
  }
  // The source nine-sided cylinder's bounding box centre is offset
  // 7 mm along Z. A seasonal leaf emitter alone isn't a visible trunk.
  for(let i=0;i<tile.parts.length;i+=14){
    const p=tile.parts;
    if(p[i]===0&&p[i+2]===21000&&p[i+10]===21000)courtBases.add(p[i+11]+','+p[i+13]);
    if(p[i]===0&&p[i+2]===540&&p[i+10]===2200&&p[i+6]===120)seats.add(p[i+11]+','+p[i+13]);
    if(p[i]===2&&p[i+2]===462&&p[i+6]===884&&p[i+12]===602)
      trunks.add([p[i+11],p[i+13]-7].join(','));
    if(p[i]===2&&p[i+2]===451&&p[i+6]===793&&Math.abs(p[i+12]-476.5)<=.5)
      parkTrunks.add([p[i+11],p[i+13]-7].join(','));
  }
  // Check across tile edges too. Use the actual clipped alley triangles,
  // including lanes that were shortened where they approach a roadway.
  for(let n=0;n<tile.ground.length;n+=10){
    if(tile.ground[n]!==0x94968b||tile.ground[n+2]!==170)continue;
    const ring=[1,4,7].map(i=>[tile.ground[n+i]/1000,tile.ground[n+i+2]/1000]);
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    alleyGrid.add(ring,Math.min(...xs)-4,Math.min(...zs)-4,Math.max(...xs)+4,Math.max(...zs)+4);
    alleyFaces++;
  }
  const track=trackFaces(tile),asphalt=alleyFinish(tile);
  for(const [tint,...v] of asphalt){
    assert.equal(tint,0x94968b,'unexpected alley colour '+k);
    for(let i=0;i<9;i+=3){
      const x=v[i]/1000,z=v[i+2]/1000;
      assert.ok(Math.abs(v[i+1]/1000-westGroundHeight(x,z)-.17)<.001,'alley height '+k);
    }
  }
  texturedAlleys+=asphalt.length;
  const lanes=(tile.finishes?.['road-lane']??[]).map(n=>tile.ground.slice(n*10,n*10+10)).filter(g=>{
    const [,x,,z,u,,v,a,,b]=g;
    return Math.abs((u-x)*(b-z)-(a-x)*(v-z))>=1500000&&villageRoadFace(g,0,inside);
  });
  const field=fieldFaces(tile);
  if(track.length||lanes.length||field.length||asphalt.length){
    const [i,j]=k.split('_').map(Number),far=block(regionKey(regionAt(i),regionAt(j)));
    assert.deepEqual(alleyFinish(far[k]),asphalt,'alley mismatch at '+k);
    assert.deepEqual(fieldFaces(far[k]),field,'field mismatch at '+k);
    assert.deepEqual(trackFaces(far[k]),track,'track mismatch at '+k);
    const farLanes=(far[k].finishes?.['road-lane']??[]).map(n=>far[k].ground.slice(n*10,n*10+10));
    assert.deepEqual(farLanes,lanes,'village road mismatch at '+k);
    laneFaces+=lanes.length;
    for(const [color,x,y,z,u,h,v,a,b,c] of track){
      assert.equal(y,h);assert.equal(y,b);
      const key=color+','+y;
      const area=Math.abs((u-x)*(c-z)-(a-x)*(v-z))/2e6;
      trackArea.set(key,(trackArea.get(key)??0)+area);
    }
  }
  for(const i of tile.finishes?.['village-paving']??[]){
    const [tint,...vertices]=tile.ground.slice(i*10,i*10+10);
    assert.ok([0xb1ae9f,0xaaa696,0xb3af9f,0xb5b09e].includes(tint),'unexpected paving colour in '+k);
    const walk=tint===0xb5b09e,lift=walk?.145:tint===0xb1ae9f?.082:.085,signature=vertices.join(',');
    if(walk){
      const [x,,z,u,,v,a,,b]=vertices;
      assert.ok(Math.abs(Math.abs((u-x)*(b-z)-(a-x)*(v-z))/1e6-5.4)<.01,'sidewalk dimensions '+k);
      sidewalks.push([[x/1000,z/1000],[u/1000,v/1000],[a/1000,b/1000]]);
    }
    assert.ok(!paving.has(signature),'duplicate village paving in '+k);
    paving.add(signature);
    for(let j=0;j<9;j+=3){
      const x=vertices[j]/1000,y=vertices[j+1]/1000,z=vertices[j+2]/1000;
      assert.ok(inside(x,z)&&!regionalReserved(x,z,29),'protected site '+k);
      assert.ok(Math.abs(y-westGroundHeight(x,z)-lift)<.001,'paving elevation '+k);
    }
  }
  walls.push(...tile.walls);
  assert.equal(windows.length%7,0);
  for(let i=0;i<windows.length;i+=7){
    const [x,y,z,w,h,a,level]=windows.slice(i,i+7);
    assert.ok([x,y,z,w,h,a,level].every(Number.isInteger)&&w>0&&h>0);
    const key=[x,y,z,a].join(',');
    assert.ok(!panes.has(key),'duplicate window '+key);
    panes.add(key);levels.add(level);
  }
}
const trackSite=regionalOpenGround.find(p=>p.id==='regional-open-14');
assert.ok(roadside.has('-855195,-1649146'),'missing north crossing tree');
assert.ok(southTrees.has('996909,760946')&&southTrees.has('339959,1291878'),'missing southern street trees');
assert.ok(!southTrees.has('849518,332936'),'tree over existing avenue paving');
assert.ok(parkTrees.has('331150,-1148788'),'missing park tree');
for(const [sites,stems] of [[roadside,trunks],[parkTrees,parkTrunks]])for(const id of sites){
  const [x,z]=id.split(',').map(Number);
  // Matrix and source coordinates are independently rounded to millimetres.
  const offsets=[-1,0,1];
  assert.ok(offsets.some(dx=>offsets.some(dz=>stems.has([x+dx,z+dz].join(',')))),'missing trunk '+id);
}
assert.equal(trackArea.size,3);
for(const [ring,tint,y] of surveyTrackLayers(trackSite)){
  const colour=Number.parseInt(tint.slice(1),16);
  const area=Math.abs(ring.reduce((sum,[x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length];
    return sum+x*v-u*z;
  },0))/2;
  assert.ok(Math.abs(trackArea.get(colour+','+Math.round(y*1000))-area)<.5,'track coverage '+tint);
}
assert.deepEqual(levels,new Set([0,72,90,108]));
assert.ok(paving.size>0&&paving.size%2===0);
assert.ok(sidewalks.length>0&&sidewalks.length%2===0);
assert.ok(alleyFaces>0);
const parkWalk=sidewalks.filter(r=>clearancePolygonsOverlap(park,r));
assert.ok(parkWalk.length>0&&parkWalk.length%2===0,'missing park walk');
for(const ring of parkWalk){
  assert.ok(ring.every(([x,z])=>pointInRing(x,z,park)),'park edge '+ring[0]);
  assert.ok(!mapData.areas.some(([,q])=>q!==park&&clearancePolygonsOverlap(q,ring)),'park obstacle '+ring[0]);
}
for(const id of parkTrees){
  const [x,z]=id.split(',').map(n=>Number(n)/1000),foot=clearanceRect(x,z,1.4,1.4);
  assert.ok(!parkWalk.some(q=>clearancePolygonsOverlap(q,foot)),'tree on park walk '+id);
}
console.log('North park sidewalk strips',parkWalk.length/2,'trees',parkTrees.size);
const southWalk=sidewalks.filter(ring=>regionalSurfaceOwner(
  (ring[0][0]+ring[1][0]+ring[2][0])/3,(ring[0][1]+ring[1][1]+ring[2][1])/3)==='south-seam');
for(const q of southWalk){
  assert.ok(!schoolSiteIntersects(q)&&!civicSiteIntersects(q)&&q.every(([x,z])=>!isMoatCorridor(x,z,40)));
  assert.ok(!mapData.areas.some(([,r])=>clearancePolygonsOverlap(q,r)),'south sidewalk obstacle '+q[0]);
}
for(const [x,z] of [[513.04,1048.85],[505.008,1049.90]]){
  assert.ok(southWalk.some(q=>pointInRing(x,z,q)),'missing southern sidewalk at '+[x,z]);
}
assert.ok(!southWalk.some(q=>pointInRing(849.518,332.936,q)),'paving over existing avenue');
for(const id of southTrees){
  const [x,z]=id.split(',').map(Number),foot=clearanceRect(x/1000,z/1000,1.4,1.4);
  assert.ok(!southWalk.some(q=>clearancePolygonsOverlap(q,foot)),'tree on south sidewalk '+id);
  for(const other of treeSources.at(x,z)){
    if(other.x===x&&other.z===z)continue;
    assert.ok(Math.hypot(other.x-x,other.z-z)>=(4600+other.crown)/2+999,'crowns overlap '+id);
  }
}
console.log('South sidewalk triangles',southWalk.length,'trees',southTrees.size);
for(const ring of sidewalks){
  assert.ok(!alleyGrid.at(...ring[0]).some(q=>clearancePolygonsOverlap(q,ring)),'alley overlap '+ring[0]);
}
assert.ok(laneFaces>0);
// At each original south-seam strip, sample both halves away from the
// triangle diagonal. An omitted or twice-exported face fails this check.
const south='south-seam',source={
  contains:(x,z)=>regionalFrameContains(south,x,z)&&regionalSurfaceOwner(x,z)===south,
  reserved:regionalReserved,roadClear:regionalRoadClear,isOccupied:regionalInRoof,
  openGround:regionalOpenGround.filter(a=>a.frame===south),alleys:regionalAlleys.filter(a=>a.frame===south)
};
let southSegments=0;
function checkStrip(a,b,w){
  const dx=b[0]-a[0],dz=b[1]-a[1],k=.3*w/Math.hypot(dx,dz);
  for(const side of [-1,1]){
    const x=a[0]+dx*.5-side*k*dz,z=a[1]+dz*.5+side*k*dx;
    assert.equal(alleyGrid.at(x,z).filter(q=>pointInRing(x,z,q)).length,1,'south alley coverage at '+[x,z]);
  }
  southSegments++;
}
for(const _ of drawSurveyedAlleys(source,{strip:checkStrip},regionalInRoof,inside)){}
assert.equal(southSegments,1662);
assert.ok(texturedAlleys>2*southSegments);
console.log('South alley strips',southSegments,'total asphalt triangles',texturedAlleys);
// The mobile obstacles may disqualify an entire source parcel. For each
// surviving parcel require every actual bench and tree, across tile edges.
const available=exportSouthPlots(new Group(),walls,inside,[]);
function hasTree(x,z){
  return treeSources.at(x,z).filter(t=>t.x===x&&t.z===z&&t.crown===3780).length===1;
}
const plazas=available.court.filter(([x,z])=>courtBases.has([x*1000,z*1000].join(',')));
const woods=available.grove.filter(([x,z])=>hasTree(x*1000,z*1000));
for(const [x,z] of plazas){
  for(const s of [-1,1]){
    for(const v of [-4,4])assert.ok(seats.has([(x+4*s)*1000,(z+v)*1000].join(',')),'bench missing '+[x,z]);
    for(const v of [-6,0,6])assert.ok(hasTree((x+7*s)*1000,(z+v)*1000),'shade tree missing '+[x,z]);
  }
}
for(const [x,z] of [...plazas,...woods]){
  const cell=clearanceRect(x,z,23,23);
  assert.ok(!southWalk.some(r=>clearancePolygonsOverlap(r,cell)),'south plot over footway '+[x,z]);
}
assert.ok(plazas.some(([x,z])=>x===972&&z===708)&&plazas.some(([x,z])=>x===348&&z===1044));
assert.ok(woods.some(([x,z])=>x===780&&z===756)&&woods.some(([x,z])=>x===348&&z===1020));
console.log('South courts',plazas.length,'groves',woods.length);
const {courts,groves,fieldTrees,bankTrees,bankGrass}=exportVillageDetail(scene,walls);
const groveGrass=exportMeadowClumps(scene,woods);
console.log('Grass clumps in southern groves',groveGrass,'along river',bankGrass);
assert.ok(fieldTrees.some(([x,z])=>x===804&&z===-804),'north gate field tree');
assert.ok(bankTrees.some(([x,z])=>x===1116&&z===-180),'bridge tree');
for(const [u,v] of [...fieldTrees,...bankTrees]){
  const x=u*1000,z=v*1000;
  const close=treeSources.at(x,z).filter(p=>Math.hypot(p.x-x,p.z-z)<(p.crown+3780)/2);
  assert.deepEqual(close,[{x,z,crown:3780}],'missing or overlapping seasonal tree near '+[u,v]);
}
assert.ok(courts.length&&groves.length);
const origin=new Vector3(),p=new Vector3(),matrix=new Matrix4(),color=new Color();
const mm=n=>Math.round(n*1000);
let trees=0,foliage=0,bases=0,grass=0;
scene.traverse(m=>{
  if(!m.isInstancedMesh)return;
  const stem=m.geometry.type==='CylinderGeometry',leaf=m.userData.seasonFoliage,clump=m.userData.meadowClumps;
  m.geometry.computeBoundingBox();
  m.geometry.boundingBox.getCenter(origin);
  for(let i=0;i<m.count;i++){
    m.getMatrixAt(i,matrix);
    if(clump)grass++;
    else if(stem)trees++;
    else if(leaf)foliage++;
    else if(matrix.elements[0]===21&&matrix.elements[10]===21)bases++;
    else continue;
    const key=tileKey(...tileAt(matrix.elements[12],matrix.elements[14]));
    p.copy(origin).applyMatrix4(matrix);
    m.getColorAt(i,color);
    const part=clump?[4,color.getHex(),...[0,1,2,4,5,6,8,9,10,12,13,14].map(i=>mm(matrix.elements[i]))].join(','):
      [stem?2:leaf?1:0,color.getHex(),mm(p.x),mm(p.y),mm(p.z)].join(',');
    if(!expected.has(key))expected.set(key,new Set());
    const set=expected.get(key);
    assert.ok(!set.has(part),'duplicate source '+part);
    set.add(part);
  }
});
assert.equal(bases,courts.length);
assert.ok(groveGrass>0&&bankGrass>0&&grass===bankGrass+groveGrass);
for(const [key,remaining] of expected){
  const {parts}=block(key);
  for(let i=0;i<parts.length;i+=14){
    remaining.delete(parts[i]===4?parts.slice(i,i+14).join(','):
      [parts[i],parts[i+1],parts[i+11],parts[i+12],parts[i+13]].join(','));
  }
  assert.equal(remaining.size,0,'missing in '+key+' '+[...remaining].slice(0,2).join(' / '));
}
console.log({tiles:expected.size,courts:bases,groves:groves.length,fieldTrees:fieldTrees.length,bankTrees:bankTrees.length,bankGrass,trees,foliage,roadside:roadside.size,windows:panes.size,paving:(paving.size-sidewalks.length)/2,sidewalks:sidewalks.length/2,laneFaces,alleyFaces});
