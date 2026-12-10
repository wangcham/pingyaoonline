import * as T from 'three';
import {mapData} from './map-data.js';
import {roadEvidenceFor} from './road-evidence.js';
import {pointInRing,segments} from './geography.js';

// In this southwest block Nan Jie is the short residential lane. The 2019
// field survey splits it at the two entrances to a building passage.
const southwestLaneWays=new Set([751432145,751432144,180972557]);
export const southwestLaneRoads=mapData.roads.filter(r=>southwestLaneWays.has(roadEvidenceFor(r).id));
const southwestTunnel=southwestLaneRoads.find(r=>roadEvidenceFor(r).tunnel==='building_passage');
export const southwestMouths=southwestTunnel[3];
const southwestSegmentIds=new Map(southwestLaneRoads.flatMap(road=>segments(road[3]).map(({start,end})=>[[start,end].join('/'),roadEvidenceFor(road).id])));
export function southwestLaneWidth(id){
 return id===751432144?3.0:southwestLaneWays.has(id)?3.5:undefined;
}
export function southwestSegmentId(a,b){return southwestSegmentIds.get([a,b].join('/'));}
export const southwestPassageBuilding=mapData.buildings.find(([,,ring])=>
 southwestMouths.every(([mx,mz])=>ring.some(([x,z])=>x===mx&&z===mz)));
const southwestRing=southwestPassageBuilding[2],southwestTop=southwestPassageBuilding[1]+.035;
const [southwestWestMouth,southwestEastMouth]=southwestMouths;
const southwestDX=southwestEastMouth[0]-southwestWestMouth[0],southwestDZ=southwestEastMouth[1]-southwestWestMouth[1];
const southwestLength=Math.hypot(southwestDX,southwestDZ);
const southwestNormal=[-southwestDZ/southwestLength,southwestDX/southwestLength];
const southwestHalf=southwestLaneWidth(751432144)/2,southwestSoffit=3.32;
const southwestAcross=([x,z])=>(x-southwestWestMouth[0])*southwestNormal[0]+(z-southwestWestMouth[1])*southwestNormal[1];

// Clip the two side supports directly to the six mapped vertices. The
// aperture axis joins the survey nodes; the free width and headroom are
// estimates. There is no verified street photograph of the superstructure.
function southwestPier(side){
 const clipped=[];
 for(let i=0;i<southwestRing.length;i++){
  const a=southwestRing[i],b=southwestRing[(i+1)%southwestRing.length];
  const da=side*southwestAcross(a)-southwestHalf,db=side*southwestAcross(b)-southwestHalf;
  if(da>=0)clipped.push(a);
  if((da>=0)!==(db>=0)){
   const t=da/(da-db);clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
  }
 }
 return clipped;
}
export function southwestPassageBlocks(x,y,z){
 if(y<.035||y>southwestTop||Math.abs(x-southwestWestMouth[0])>8||Math.abs(z-southwestWestMouth[1])>8)return false;
 return pointInRing(x,z,southwestRing)&&(Math.abs(southwestAcross([x,z]))>=southwestHalf||y>=southwestSoffit);
}
export function addSouthwestPassage(scene){
 const xyz=[],normals=[],shades=[];
 function mass(ring,base,top){
  const outline=new T.Shape(ring.map(([x,z])=>new T.Vector2(x-southwestWestMouth[0],southwestWestMouth[1]-z)));
  const g=new T.ExtrudeGeometry(outline,{depth:top-base,bevelEnabled:false});g.rotateX(-Math.PI/2);
  const p=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=base+p.getY(i),z=p.getZ(i);
   xyz.push(x,y,z);normals.push(n.getX(i),n.getY(i),n.getZ(i));
   // The simple soffit and inward side faces receive less indirect light.
   // Keep the prior unadorned upper volume until its elevation can be seen.
   const inside=Math.abs(Math.abs(southwestAcross([x+southwestWestMouth[0],z+southwestWestMouth[1]]))-southwestHalf)<.002&&
    Math.abs(n.getX(i)*southwestNormal[0]+n.getZ(i)*southwestNormal[1])>.99;
   const shade=n.getY(i)<-.9?.64:inside?.78:1;shades.push(shade,shade,shade);
  }
  g.dispose();
 }
 for(const side of [-1,1])mass(southwestPier(side),.035,southwestSoffit);
 mass(southwestRing,southwestSoffit,southwestTop);
 const g=new T.BufferGeometry();
 for(const [name,values] of [['position',xyz],['normal',normals],['color',shades]])g.setAttribute(name,new T.Float32BufferAttribute(values,3));
 g.computeBoundingSphere();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color:'#948b7b',roughness:.94,vertexColors:true}));
 m.name='西南居民巷 · 南街穿楼通道';m.userData.hasDetailedCollider=true;
 m.position.set(southwestWestMouth[0],0,southwestWestMouth[1]);m.castShadow=m.receiveShadow=true;
 scene.add(m);return m;
}
