import * as T from 'three';
import {segments, sample, projectOnSegment} from './geography.js';
import {roadEvidenceFor} from './road-evidence.js';
import {clearanceRect, createRoadClearance} from './road-clearance.js';
import {createStreetSurfaceMaterial} from './street-surfaces.js';
import {createUrbanBatch} from './urban-batch.js';
import {westGroundHeight} from './west-terrain.js';
import {mapData} from './map-data.js';
import {cityExtensionData} from './city-extension-data.js';

// © OpenStreetMap contributors. These two ways carry gauge=1435 and share
// the listed railway=level_crossing nodes with the two service roads.
const westCrossingTracks=[
  {way:887006576,first:[-3674.5,1350.9],last:[-3809.8,1445.9],gauge:1.435,
    crossings:[[6417460726,1352347893,[-3712.3,1395.1]],[6417460728,1352347892,[-3790.5,1432]]]},
  {way:887006577,first:[-3746.5,1410.7],last:[-3815.3,1438.1],gauge:1.435,
    crossings:[[6417460727,1352347892,[-3792.2,1428.9]]]},
].map(source=>({...source,path:[...mapData.rail,...cityExtensionData.rail].find(p=>
  p[0][0]===source.first[0]&&p[0][1]===source.first[1]&&
  p.at(-1)[0]===source.last[0]&&p.at(-1)[1]===source.last[1])}));
const westTrackLegs=westCrossingTracks.flatMap(t=>segments(t.path??[]));
const trackXs=westTrackLegs.flatMap(l=>[l.start[0],l.end[0]]),trackZs=westTrackLegs.flatMap(l=>[l.start[1],l.end[1]]);
const westBedBounds=[Math.min(...trackXs)-4,Math.min(...trackZs)-4,Math.max(...trackXs)+4,Math.max(...trackZs)+4];

// The district renderer places 3 × 1.8 m paving slabs along minor roads.
// Stop those approximate slabs before their corners would cover a track.
export function westTrackMeetsSidewalk(x,z){
  if(x<westBedBounds[0]||z<westBedBounds[1]||x>westBedBounds[2]||z>westBedBounds[3])return false;
  return westTrackLegs.some(l=>projectOnSegment([x,z],l).distance<2+Math.hypot(1.5,.9));
}

function trackSections(path){
  const lines=segments(path),normals=lines.map(({start,end,length})=>[(start[1]-end[1])/length,(end[0]-start[0])/length]);
  return path.map(([x,z],i)=>{
    const a=normals[Math.max(0,i-1)],b=normals[Math.min(i,normals.length-1)];
    const divisor=1+a[0]*b[0]+a[1]*b[1];
    return {x,z,nx:(a[0]+b[0])/divisor,nz:(a[1]+b[1])/divisor};
  });
}

export function addWestRailCrossings(scene,roads){
  const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
  const root=new T.Group();root.name='西城新区 · 三处地图平交道口';
  const roadIds=new Set(westCrossingTracks.flatMap(t=>t.crossings.map(c=>c[1])));
  const access=roads.filter(r=>roadIds.has(roadEvidenceFor(r).id));
  const clearance=createRoadClearance(access),covered=new Set(),priorTrack=[],report=[];
  const ties=createUrbanBatch(root,{ground:westGroundHeight});
  const ballast=[],steel=[],darkSteel=[],grooves=[];
  const at=({x,z,nx,nz},offset,h)=>[x+nx*offset,westGroundHeight(x+nx*offset,z+nz*offset)+h,z+nz*offset];
  function quad(buffer,p,q,r,s){
    const normalY=(q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2]);
    if(normalY<0)buffer.push(...p,...r,...q,...q,...r,...s);
    else buffer.push(...p,...q,...r,...q,...s,...r);
  }
  function ribbon(buffer,a,b,u,y,v,h){
    quad(buffer,at(a,u,y),at(a,v,h),at(b,u,y),at(b,v,h));
  }
  for(const source of westCrossingTracks){
    const path=source.path;
    if(!path)continue;
    const crossings=source.crossings.map(([id,way,point])=>{
      const road=access.find(r=>roadEvidenceFor(r).id===way);
      const roadIndex=road?.[3].findIndex(q=>same(q,point)),railIndex=path.findIndex(q=>same(q,point));
      if(!(roadIndex>0&&roadIndex<road[3].length-1&&railIndex>0&&railIndex<path.length-1))return null;
      return {id,road,roadIndex,railIndex,point};
    });
    if(crossings.some(c=>!c))continue;
    covered.add(path);
    const frames=trackSections(path),lines=segments(path),inner=source.gauge/2,head=.069;
    let nextTie=.32,chainage=0,tieCount=0;
    for(const [i,line] of lines.entries()){
      const a=frames[i],b=frames[i+1];
      ribbon(ballast,a,b,-2,.019,-1.48,.057);
      ribbon(ballast,a,b,-1.48,.057,1.48,.057);
      ribbon(ballast,a,b,1.48,.057,2,.019);
      for(const side of [-1,1]){
        const axis=side*(inner+head/2);
        // The source gauge is measured between the inner faces of the heads.
        // Profile, shoulder widths and tie spacing are illustrative.
        ribbon(darkSteel,a,b,axis-.067,.088,axis+.067,.088);
        ribbon(darkSteel,a,b,axis-head/2,.089,axis-head/2,.126);
        ribbon(darkSteel,a,b,axis+head/2,.126,axis+head/2,.089);
        ribbon(steel,a,b,axis-head/2,.126,axis+head/2,.126);
      }
      const yaw=-Math.atan2(line.end[1]-line.start[1],line.end[0]-line.start[0]);
      for(;nextTie<chainage+line.length;nextTie+=.64){
        const [x,z]=sample(line,(nextTie-chainage)/line.length);
        const footprint=clearanceRect(x,z,.22,2.42,yaw,.08);
        if(!clearance.clear(footprint)||priorTrack.some(s=>projectOnSegment([x,z],s).distance<2.5))continue;
        ties.box('#847f72',x,.068,z,.22,.035,2.42,yaw);tieCount++;
      }
      chainage+=line.length;
    }
    for(const {road,roadIndex,railIndex} of crossings){
      const r=road[3],half=road[1]/2,dx=r[roadIndex+1][0]-r[roadIndex-1][0],dz=r[roadIndex+1][1]-r[roadIndex-1][1];
      const len=Math.hypot(dx,dz),rx=-dz/len,rz=dx/len;
      const a=frames[railIndex];
      // Dark flangeways run only across the roadway, to its estimated edge.
      for(const b of [frames[railIndex-1],frames[railIndex+1]])for(const side of [-1,1]){
        const outer=side*inner,inside=side*(inner-.051);
        const along=(b.x-a.x)*rx+(b.z-a.z)*rz;
        const edge=offset=>{
          const start=(a.nx*rx+a.nz*rz)*offset;
          const delta=along+((b.nx-a.nx)*rx+(b.nz-a.nz)*rz)*offset;
          const t=Math.min(1,Math.max(0,(Math.sign(along)*half-start)/delta));
          const p=at(a,offset,.115),q=at(b,offset,.115);
          return p.map((v,j)=>v+t*(q[j]-v));
        };
        quad(grooves,at(a,inside,.115),at(a,outer,.115),edge(inside),edge(outer));
      }
    }
    priorTrack.push(...lines);
    report.push({way:source.way,gauge:source.gauge,metres:chainage,ties:tieCount,crossings:crossings.map(c=>c.id)});
  }
  function mesh(name,vertices,mat){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.computeVertexNormals();
    const m=new T.Mesh(g,mat);m.name=name;m.receiveShadow=true;root.add(m);
  }
  if(!covered.size)return covered;
  const finish=createStreetSurfaceMaterial('road-gravel');finish.color.set('#999080');
  mesh('道口 · 轨床',ballast,finish);
  const metal=(color,roughness)=>new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide});
  mesh('道口 · 轨头',steel,metal('#a79e91',.51));
  mesh('道口 · 钢轨侧面',darkSteel,metal('#695547',.84));
  mesh('道口 · 轮缘槽',grooves,metal('#443f38',.96));
  ties.finish().name='道口 · 路外轨枕';
  root.userData.tracks=report;scene.add(root);
  return covered;
}
