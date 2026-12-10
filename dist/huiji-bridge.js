import * as T from 'three';
import {mapData} from './map-data.js';
import {segments,projectOnSegment} from './geography.js';
import {createHuijiDeckMaterial} from './huiji-deck-material.js';
import {createUrbanBatch} from './urban-batch.js';
import {createCommerceMaterials} from './local-commerce-materials.js';

// Local plane in metres. The mapped bridge ends (OSM 240517140) are distinct
// from the estimated ends of the short approaches included in the published 80 m.
const huijiRoad=mapData.roads.find(r=>r[2]==='惠济桥'),[huijiSouth,huijiNorth]=huijiRoad[3];
const huijiAxis=segments(huijiRoad[3])[0],huijiHalf=huijiAxis.length/2;
const huijiDX=(huijiNorth[0]-huijiSouth[0])/huijiAxis.length,huijiDZ=(huijiNorth[1]-huijiSouth[1])/huijiAxis.length;
const huijiCX=(huijiSouth[0]+huijiNorth[0])/2,huijiCZ=(huijiSouth[1]+huijiNorth[1])/2;
const huijiEnds=[huijiSouth,huijiNorth].map((p,i)=>{
  const other=mapData.roads.find(r=>r!==huijiRoad&&r[3].some(q=>q[0]===p[0]&&q[1]===p[1]));
  const path=other[3],q=path[0][0]===p[0]&&path[0][1]===p[1]?path[1]:path.at(-2);
  const d=Math.hypot(q[0]-p[0],q[1]-p[1]),dx=(q[0]-p[0])/d,dz=(q[1]-p[1])/d;
  return {p,other,dx,dz,side:2*i-1,join:[p[0]+dx*(40-huijiHalf),p[1]+dz*(40-huijiHalf)]};
});
const huijiRiver=mapData.water.find(([,p])=>segments(p).some(l=>projectOnSegment([huijiCX,huijiCZ],l).distance<10));
const huijiRiverLines=segments(huijiRiver[1]).filter(l=>projectOnSegment([huijiCX,huijiCZ],l).distance<120);
export const huijiBridgeDimensions={width:7.4,totalLength:80,bodyLength:huijiAxis.length,arches:9};
const huijiSmooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};

export function huijiBridgePoint(u,v=0){
  if(Math.abs(u)<=huijiHalf)return [huijiCX+u*huijiDX-v*huijiDZ,huijiCZ+u*huijiDZ+v*huijiDX];
  const e=huijiEnds[Number(u>0)],d=Math.abs(u)-huijiHalf,t=Math.min(1,d/(40-huijiHalf));
  return [e.p[0]+d*e.dx-v*((1-t)*huijiDZ+t*e.side*e.dz),e.p[1]+d*e.dz+v*((1-t)*huijiDX+t*e.side*e.dx)];
}
function huijiDeck(u){
  const a=Math.abs(u);
  return a<=huijiHalf?.28+.72*(1-(a/huijiHalf)**2):.28+(.1075-.28)*(a-huijiHalf)/(40-huijiHalf);
}
export function huijiWalkHeight(x,z){
  if(Math.abs(x-huijiCX)>23||Math.abs(z-huijiCZ)>43)return undefined;
  const ax=x-huijiCX,az=z-huijiCZ,u=ax*huijiDX+az*huijiDZ,v=az*huijiDX-ax*huijiDZ;
  if(Math.abs(u)<=huijiHalf&&Math.abs(v)<=3.7)return huijiDeck(u);
  for(const e of huijiEnds){
    const a=x-e.p[0],b=z-e.p[1],d=a*e.dx+b*e.dz;
    if(d>=-.0001&&d<=40-huijiHalf+.0001&&Math.abs(b*e.dx-a*e.dz)<=3.7)return huijiDeck(e.side*(huijiHalf+d));
  }
}
// Only the reach beneath and beside the bridge is reconstructed. The channel
// alignment follows OSM 421657143. Bed profile and water level are estimates.
export function huijiBedOffset(x,z){
  const ax=x-huijiCX,az=z-huijiCZ;
  if(Math.abs(ax)>119||Math.abs(az)>100)return 0;
  const u=ax*huijiDX+az*huijiDZ,v=Math.abs(az*huijiDX-ax*huijiDZ);
  if(v>=104)return 0;
  const blend=huijiSmooth((v-12)/24);
  const riverDistance=blend?Math.min(...huijiRiverLines.map(l=>projectOnSegment([x,z],l).distance)):0;
  const cross=Math.abs(u)*(1-blend)+riverDistance*blend;
  return -5.87*huijiSmooth((36.8-cross)/9)*huijiSmooth((104-v)/52);
}
export function huijiRoadRun(road,line){
  if(road===huijiRoad)return null;
  for(const e of huijiEnds){
    if(road!==e.other)continue;
    if(line.start[0]===e.p[0]&&line.start[1]===e.p[1])return {...line,start:e.join,length:line.length-(40-huijiHalf)};
    if(line.end[0]===e.p[0]&&line.end[1]===e.p[1])return {...line,end:e.join,length:line.length-(40-huijiHalf)};
  }
  return line;
}
export function huijiOwnsWater(points,line){
  return huijiRiver[1]===points&&huijiRiverLines.some(l=>l.start===line.start);
}

export function addHuijiBridge(scene){
  const root=new T.Group();root.name='平遥惠济桥';scene.add(root);
  const stone=createCommerceMaterials(root);
  const head=new T.LatheGeometry([[.11,0],[.13,.045],[.105,.105],[.061,.16],[0,.215]].map(([r,h])=>new T.Vector2(r,h)),10);
  const rail=createUrbanBatch(root,{shapes:{huijiFinial:head}});
  const halfW=3.7,bottom=-6.24,pitch=7.55,ring=.38;
  const deckAt=(u,v,y=huijiDeck(u))=>{const [x,z]=huijiBridgePoint(u,v);return [x,y,z];};
  const face=(tint,verts,uv)=>stone.quad('stone',tint,verts.map(([u,y,v])=>deckAt(u,v,y)),uv);
  const bays=[4.2,4.4,4.6,4.75,4.9,4.75,4.6,4.4,4.2].map((w,i)=>{
    const u=(i-4)*pitch,r=w/2;
    return {u,r,spring:huijiDeck(u)-.82-r};
  });
  // Nine real openings: the barrel closes the soffit and the vertical jambs;
  // the face rings and the masonry above meet along the same polygonal curve.
  let previous=-huijiHalf;
  const wall=(lo,hi,lowerA,lowerB,upperA,upperB,tint='#a58e83')=>{
    for(const side of [-1,1]){
      const points=[[lo,lowerA,side*halfW],[hi,lowerB,side*halfW],[hi,upperB,side*halfW],[lo,upperA,side*halfW]];
      face(tint,points,points.map(([u,y])=>[u/1.6,y/1.6]));
    }
  };
  for(const {u,r,spring} of bays){
    const left=u-r-ring,right=u+r+ring;
    wall(previous,left,bottom,bottom,huijiDeck(previous),huijiDeck(left));
    for(const sign of [-1,1]){
      const jamb=u+sign*r,outer=jamb+sign*ring;
      wall(Math.min(jamb,outer),Math.max(jamb,outer),bottom,bottom,spring,spring,'#a49780');
      face('#988c78',[[jamb,bottom,-halfW],[jamb,bottom,halfW],[jamb,spring,halfW],[jamb,spring,-halfW]]);
    }
    for(let i=0;i<19;i++){
      const a=Math.PI-i*Math.PI/19,b=Math.PI-(i+1)*Math.PI/19;
      const arch=(angle,rad)=>[u+rad*Math.cos(angle),spring+rad*Math.sin(angle)];
      const ia=arch(a,r),ib=arch(b,r),oa=arch(a,r+ring),ob=arch(b,r+ring);
      face('#988c78',[[...ia,-halfW],[...ib,-halfW],[...ib,halfW],[...ia,halfW]]);
      for(const side of [-1,1])face(['#d5c5a9','#c8b79c','#dfcfb0','#c5b79f'][i%4],
        [[...ia,side*halfW],[...ib,side*halfW],[...ob,side*halfW],[...oa,side*halfW]]);
      wall(oa[0],ob[0],oa[1],ob[1],huijiDeck(oa[0]),huijiDeck(ob[0]));
    }
    // The historic photographs show projections at the crown. Their carved
    // subjects and changing condition are not resolved in this approximation.
    if(Math.abs(u)<=2*pitch)for(const side of [-1,1]){
      const [x,z]=huijiBridgePoint(u,side*(halfW+.115));
      stone.box('stone','#bbae97',x,huijiDeck(u)-.24,z,.29,.23,.31,-Math.atan2(huijiDZ,huijiDX));
    }
    previous=right;
  }
  wall(previous,huijiHalf,bottom,bottom,huijiDeck(previous),huijiDeck(huijiHalf));
  for(const s of [-1,1])for(const edge of [-1,1]){
    face('#b3a68c',[[s*huijiHalf,-.35,edge*halfW],[s*40,-.35,edge*3.5],[s*40,huijiDeck(s*40),edge*3.5],[s*huijiHalf,huijiDeck(s*huijiHalf),edge*halfW]]);
  }
  // Low pointed cutwaters protect both faces of the intermediate piers.
  for(let i=0;i<8;i++)for(const side of [-1,1]){
    const u=(i-3.5)*pitch,a=u-.83,b=u+.83,v=side*halfW,nose=side*(halfW+1.22),top=-2.65;
    face('#a6987d',[[a,bottom,v],[u,bottom,nose],[u,top-.48,nose],[a,top,v]]);
    face('#ad9f85',[[u,bottom,nose],[b,bottom,v],[b,top,v],[u,top-.48,nose]]);
    face('#b7a98e',[[a,top,v],[u,top-.48,nose],[b,top,v],[u,top,v]]);
  }
  // Crown and approach pieces use the measured centreline and shared end
  // vertices. The 7.4 m parapet envelope tapers to the 7 m approach roads.
  const ramp=Array.from({length:6},(_,i)=>huijiHalf+(40-huijiHalf)*(i+1)/6);
  const stations=[...ramp.toReversed().map(u=>-u),...Array.from({length:75},(_,i)=>-huijiHalf+2*huijiHalf*i/74),...ramp];
  const pos=[],uv=[],indices=[];
  for(const [i,u] of stations.entries()){
    const halfWidth=halfW-.2*Math.max(0,Math.abs(u)-huijiHalf)/(40-huijiHalf);
    for(const v of [-halfWidth,halfWidth]){const p=deckAt(u,v);pos.push(...p);uv.push(v/10.4,u/5.6);}
    if(i){const k=i*2;indices.push(k-2,k-1,k,k,k-1,k+1);}
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(indices);geom.computeVertexNormals();
  const paving=createHuijiDeckMaterial();
  const deck=new T.Mesh(geom,paving);deck.name='惠济桥 · 弧形条石桥面与引桥';deck.receiveShadow=true;root.add(deck);
  const yaw=-Math.atan2(huijiDZ,huijiDX),panels=50;
  for(const side of [-1,1])for(let i=0;i<=panels;i++){
    const u=-huijiHalf+huijiAxis.length*i/panels,v=side*(halfW-.18),y=huijiDeck(u);
    const [x,z]=huijiBridgePoint(u,v);
    rail.box('#bdb09a',x,y+.52,z,.32,1.04,.30,yaw);
    rail.box('#c9bca6',x,y+1.06,z,.35,.08,.34,yaw);
    rail.part('huijiFinial','#bfb29b',x,y+1.10,z,1,1,1,yaw);
    if(i===panels)continue;
    const end=u+huijiAxis.length/panels;
    const a=u+.16,b=end-.16,dy=huijiDeck(b)-huijiDeck(a),mid=(a+b)/2,[mx,mz]=huijiBridgePoint(mid,v);
    for(const [lo,hi,depth,tint] of [[.04,.16,.21,'#bfb29e'],[.16,.80,.17,'#b7ab96'],[.80,.91,.22,'#c5b7a0']]){
      rail.part('box',tint,mx,(huijiDeck(a)+huijiDeck(b)+lo+hi)/2,mz,Math.hypot(b-a,dy),hi-lo,depth,yaw,0,Math.atan2(dy,b-a));
    }
    // Plain incised panel borders are legible in the 07:50:55 deck view.
    // Per-panel figures, text and individual finial identities are unmeasured.
    const left=a+.07,right=b-.07;
    for(const sign of [-1,1])for(const [l,r,low,high] of [
      [left,right,.22,.24],[left,right,.72,.74],[left,left+.02,.24,.72],[right-.02,right,.24,.72],
    ]){
      const edge=v+sign*.089;
      face('#948877',[[l,huijiDeck(l)+low,edge],[r,huijiDeck(r)+low,edge],[r,huijiDeck(r)+high,edge],[l,huijiDeck(l)+high,edge]]);
    }
  }
  stone.finish();rail.finish();root.userData={...huijiBridgeDimensions,panelsPerSide:panels,estimated:true};return root;
}

// Give the existing mapped stream its own riverbed elevation along the local
// reach; a generic water prism at street level would cut through all the arches.
export function addHuijiStream(scene){
  const half=huijiRiver[0]/2,positions=[],indices=[];
  const normals=huijiRiverLines.map(l=>[-(l.end[1]-l.start[1])/l.length,(l.end[0]-l.start[0])/l.length]);
  const join=i=>{
    if(!normals[i-1]||!normals[i])return normals[i]??normals[i-1];
    const a=normals[i-1],b=normals[i],x=a[0]+b[0],z=a[1]+b[1],dot=x*b[0]+z*b[1];return [x/dot,z/dot];
  };
  for(const [i,l] of huijiRiverLines.entries()){
    const n=join(i),m=join(i+1),steps=Math.ceil(l.length/2);
    for(let j=Number(i>0);j<=steps;j++){
      const t=j/steps,x=l.start[0]*(1-t)+l.end[0]*t,z=l.start[1]*(1-t)+l.end[1]*t;
      for(const s of [-1,1]){const px=x+s*half*(n[0]*(1-t)+m[0]*t),pz=z+s*half*(n[1]*(1-t)+m[1]*t);positions.push(px,.0555+huijiBedOffset(px,pz),pz);}
      const k=positions.length/3-2;if(k)indices.push(k-2,k-1,k,k,k-1,k+1);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
  const water=new T.Mesh(g,new T.MeshStandardMaterial({color:'#679c9b',roughness:.48,side:T.DoubleSide}));
  water.name='惠济河 · 桥下水带';water.receiveShadow=true;scene.add(water);return water;
}
