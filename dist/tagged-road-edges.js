import * as T from 'three';
import {citySurfaceRoads} from './city-extension.js';
import {cityExtensionData} from './city-extension-data.js';
import {mapData} from './map-data.js';
import {roadEvidenceFor} from './road-evidence.js';
import {cityPlanScope} from './city-plan-data.js';
import {isRegionalSurveyArea,regionalReserved,regionalAlleys,regionalOpenGround} from './regional-survey.js';
import {isMoatCorridor} from './moat-data.js';
import {makeGrid,pointInRing,segments} from './geography.js';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {createStreetSurfaceMaterial} from './street-surfaces.js';
import {westGroundHeight} from './west-terrain.js';

function roadEdgeSides(tags) {
  return ['left','right'].flatMap(name=>{
    const walk=(tags['sidewalk:'+name]??tags['sidewalk:both'])==='yes';
    const track=(tags['cycleway:'+name]??tags['cycleway:both'])==='track';
    return walk||track?[{name,sign:name==='right'?1:-1,walk,track}]:[];
  });
}

// OSM supplies the side and facility type. Widths and heights below are
// illustrative dimensions. Use the original ordered way even when one-way.
const roadEdgeSeparator=.35, roadEdgeTrackWidth=2.2, roadEdgeWalkWidth=1.6;
function roadEdgeOffsets(width,side) {
  const inner=width/2;
  const trackStart=inner+roadEdgeSeparator;
  const walkStart=side.track?trackStart+roadEdgeTrackWidth:inner;
  return {inner,trackStart,walkStart,outer:walkStart+(side.walk?roadEdgeWalkWidth:0)};
}

export function planTaggedRoadEdges(extraRings=[]) {
  const targets=citySurfaceRoads.filter(road=>road[2]==='东南线'&&roadEdgeSides(roadEvidenceFor(road)).length);
  const targetBounds=targets.flatMap(r=>r[3]);
  if(!targetBounds.length)return [];
  const xs=targetBounds.map(p=>p[0]),zs=targetBounds.map(p=>p[1]);
  const box=[Math.min(...xs)-15,Math.min(...zs)-15,Math.max(...xs)+15,Math.max(...zs)+15];
  const occupied=makeGrid(64);
  function reserve(ring,owner=null) {
    if(!ring?.length)return;
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    const x0=Math.min(...xs),z0=Math.min(...zs),x1=Math.max(...xs),z1=Math.max(...zs);
    if(x1<box[0]||z1<box[1]||x0>box[2]||z0>box[3])return;
    // A candidate is at most 6m long and 4.2m wide. Expanding the grid
    // insertion lets a single centre query include every possible overlap.
    occupied.add({ring,owner},x0-8,z0-8,x1+8,z1+8);
  }
  function reserveLine(points,width,owner=null){
    for(const {start:a,end:b,length} of segments(points)){
      reserve(clearanceRect((a[0]+b[0])/2,(a[1]+b[1])/2,length+.8,width+.8,-Math.atan2(b[1]-a[1],b[0]-a[0])),owner);
    }
  }
  for(const r of citySurfaceRoads)reserveLine(r[3],r[1],r);
  for(const r of regionalAlleys)reserveLine(r.points,r.width);
  for(const [width,points] of [...mapData.water,...cityExtensionData.water])reserveLine(points,width);
  for(const points of [...mapData.rail,...cityExtensionData.rail])reserveLine(points,7);
  for(const [,ring] of mapData.areas)reserve(ring);
  for(const [,,ring] of mapData.buildings)reserve(ring);
  for(const {ring} of regionalOpenGround)reserve(ring);
  for(const ring of extraRings)reserve(ring);

  const accepted=[];
  for(const road of targets){
    const tags=roadEvidenceFor(road),lines=segments(road[3]);
    // Normal bisectors keep a continuous outside edge at mapped bends.
    const normals=lines.map(({start:a,end:b,length})=>[(a[1]-b[1])/length,(b[0]-a[0])/length]);
    const bisectors=[normals[0]];
    for(let i=1;i<normals.length;i++){
      const a=normals[i-1],b=normals[i],scale=1/Math.max(.5,1+a[0]*b[0]+a[1]*b[1]);
      bisectors.push([(a[0]+b[0])*scale,(a[1]+b[1])*scale]);
    }
    bisectors.push(normals.at(-1));
    for(const side of roadEdgeSides(tags)){
      const {inner,outer}=roadEdgeOffsets(road[1],side);
      let station=0,run=[];
      function finishRun(){
        if(run.length>1&&run.at(-1).station-run[0].station>=12){
          const record={way:tags.id,side,width:road[1],samples:run};
          accepted.push(record);
          // The ends of a divided road may fan into the same edge. The
          // earlier continuous facility owns this space once.
          for(let j=1;j<run.length;j++)reserve([run[j-1].point(inner),run[j].point(inner),run[j].point(outer),run[j-1].point(outer)],road);
        }
        run=[];
      }
      for(const [index,line] of lines.entries()){
        const {start:a,end:b,length}=line,count=Math.ceil(length/6);
        function crossSection(t){
          const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
          const left=bisectors[index],right=bisectors[index+1];
          const nx=(left[0]+(right[0]-left[0])*t)*side.sign;
          const nz=(left[1]+(right[1]-left[1])*t)*side.sign;
          return {station:station+length*t,point:offset=>[x+nx*offset,z+nz*offset]};
        }
        let first=crossSection(0);
        for(let i=1;i<=count;i++){
          const next=crossSection(i/count);
          const ring=[first.point(inner),next.point(inner),next.point(outer),first.point(outer)];
          const x=(ring[0][0]+ring[2][0])/2,z=(ring[0][1]+ring[2][1])/2;
          // Large dedicated scenes own their street edges and vegetation.
          // Sample with padding covering this entire short strip.
          const valid=ring.every(p=>pointInRing(...p,cityPlanScope.boundary))&&
            !regionalReserved(x,z,5)&&!isRegionalSurveyArea(x,z,5)&&!isMoatCorridor(x,z,5)&&
            !occupied.at(x,z).some(o=>o.owner!==road&&clearancePolygonsOverlap(ring,o.ring));
          if(valid){if(!run.length)run.push(first);run.push(next);}
          else finishRun();
          first=next;
        }
        station+=length;
      }
      finishRun();
    }
  }
  return accepted;
}

export function addTaggedRoadEdges(scene,extraRings) {
  const group=new T.Group(),buffers=new Map(),materials=new Map();
  group.name='东南线 · 地图标注的慢行道路';
  const runs=planTaggedRoadEdges(extraRings);
  const metres={walk:0,track:0};
  for(const {side,width,samples} of runs){
    const {inner,trackStart,walkStart,outer}=roadEdgeOffsets(width,side);
    const distance=samples.at(-1).station-samples[0].station;
    if(side.walk)metres.walk+=distance;
    if(side.track)metres.track+=distance;
    for(let i=1;i<samples.length;i++){
      const a=samples[i-1],b=samples[i];
      function strip(kind,start,end,y0,y1=y0) {
        const pts=[a.point(start),b.point(start),b.point(end),a.point(end)];
        const key=kind+':'+Math.floor(pts[0][0]/512)+','+Math.floor(pts[0][1]/512);
        if(!buffers.has(key))buffers.set(key,{kind,positions:[],uv:[],indices:[]});
        const batch=buffers.get(key),base=batch.positions.length/3;
        pts.forEach(([x,z],j)=>{
          batch.positions.push(x,westGroundHeight(x,z)+(j<2?y0:y1),z);
          batch.uv.push(j===0||j===3?a.station:b.station,.5+(j<2?start:end)-inner);
        });
        const indices=side.sign>0?[0,2,1,0,3,2]:[0,1,2,0,2,3];
        for(const j of indices)batch.indices.push(base+j);
      }
      if(side.track){
        strip('road-kerb',inner,inner,.1075,.19);
        strip('road-kerb',inner,trackStart,.19);
        strip('road-kerb',trackStart,trackStart,.19,.125);
        strip('road-cycle',trackStart,walkStart,.125);
      }
      if(side.walk){
        strip('road-kerb',walkStart,walkStart,side.track?.125:.1075,.255);
        strip('road-kerb',walkStart,walkStart+.16,.255);
        strip('road-pavers',walkStart+.16,outer,.255);
        strip('road-kerb',outer,outer,.255,.012);
      }
    }
  }
  for(const {kind,positions,uv,indices} of buffers.values()){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    if(!materials.has(kind))materials.set(kind,createStreetSurfaceMaterial(kind,{roadAligned:true}));
    const mesh=new T.Mesh(geometry,materials.get(kind));
    mesh.name=kind==='road-pavers'?'东南线人行道':kind==='road-cycle'?'东南线独立自行车道':'东南线慢行道缘石';
    mesh.receiveShadow=true;group.add(mesh);
  }
  group.userData.metres=metres;
  group.userData.runs=runs.map(({way,side,samples})=>({way,side:side.name,walk:side.walk,track:side.track,
    from:samples[0].station,to:samples.at(-1).station}));
  scene.add(group);
  return group;
}
