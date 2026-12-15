import * as T from 'three';
import {fieldMaterial} from './open-land.js';
import {moatGroundOffset,isMoatCorridor,moatBridgeSurface,moatBridgeLandingLift} from './moat-data.js';
import {westGroundHeight} from './west-terrain.js';
import {gateApproaches,isGateApproach} from './gate-approaches.js';
import {yingxunCourt,inYingxunEastCourt,yingxunEastCourtLevel} from './yingxun-layout.js';
import {addYingxunGateSquare,inYingxunSquare} from './yingxun-square.js';
import {mapData} from './map-data.js';
import {pointInRing,segments,sample} from './geography.js';
import {createPavingMaterial} from './paving.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {huijiBedOffset,huijiWalkHeight} from './huiji-bridge.js';
import {pingyaoInterchangeHeight} from './pingyao-interchange.js';
import {liugenUnderpassHeight,liugenGroundPieces} from './liugen-underpass.js';
import {gongjiCourt,insideGongjiCourt} from './gongji-layout.js';
import {insideFengyiApron,fengyiApronWing} from './fengyi-layout.js';

export const moatTerrainGroundHeight=(x,z)=>westGroundHeight(x,z)+moatGroundOffset(x,z)+huijiBedOffset(x,z);
export function landscapeWalkingHeight(x,z,feetY){
 if(inYingxunEastCourt(x,z))return westGroundHeight(x,z)+yingxunEastCourtLevel;
 const underpass=liugenUnderpassHeight(x,z,feetY);
 if(underpass!==undefined)return underpass;
 const ramp=pingyaoInterchangeHeight(x,z,feetY);
 if(ramp!==undefined)return ramp;
 const huiji=huijiWalkHeight(x,z);
 if(huiji!==undefined)return huiji;
 const bridge=moatBridgeSurface(x,z);
 if(bridge)return westGroundHeight(x,z)+bridge.lift;
 if(isGateApproach(x,z)||pointInRing(x,z,yingxunCourt)||inYingxunSquare(x,z)||insideGongjiCourt(x,z)||insideFengyiApron(x,z))return westGroundHeight(x,z)+moatBridgeLandingLift;
 return moatTerrainGroundHeight(x,z);
}
export function addGateApproachPaving(scene){
 const root=new T.Group();root.name='城门连续通道路面';scene.add(root);
 addYingxunGateSquare(root);
 const paving=createSurveySurfaces(root,{ground:westGroundHeight,tileScale:()=>3.2});
 paving.polygon(gongjiCourt,'#b7b1a2',moatBridgeLandingLift-.005,'paving');
 for(const {name,points,bridge,width,deckSegment} of gateApproaches){
  const path=segments(points),normals=path.map(line=>[-(line.end[1]-line.start[1])/line.length,(line.end[0]-line.start[0])/line.length]);
  const joins=points.map((_,i)=>{
   if(i>=deckSegment-1)return normals[deckSegment];
   if(name==='凤仪门'&&i===1)return normals[i];
   const a=normals[Math.max(0,i-1)],b=normals[Math.min(i,normals.length-1)],sum=[a[0]+b[0],a[1]+b[1]],dot=sum[0]*b[0]+sum[1]*b[1];
   return dot<.6?b:sum.map(v=>v/dot);
  });
  const widthAt=i=>i>=deckSegment-1?bridge.width:width;
  for(const [i,line] of path.entries()){
   if(Math.abs(i-deckSegment)<=1)continue;
   if(name==='拱极门'&&insideGongjiCourt(...sample(line,.5)))continue;
   if(name==='迎薰门'&&i>=2&&i<=5)continue;
   const steps=Math.ceil(line.length/2);
   function edge(t,side){
    const p=sample(line,t),span=(widthAt(i)*(1-t)+widthAt(i+1)*t)/2;
    return p.map((v,j)=>v+(joins[i][j]*(1-t)+joins[i+1][j]*t)*side*span);
   }
   if(name==='凤仪门'&&i===0){
    for(const side of [-1,1])paving.polygon(fengyiApronWing(edge(0,side),edge(1,side),sample(line,.5)),'#bab8ad',moatBridgeLandingLift,'paving');
   }
   for(let j=0;j<steps;j++){
    const a=j/steps,b=(j+1)/steps;
    let color=name==='小南门'?'#c2bdac':'#b7b1a2';
    if(name==='凤仪门'&&i<2){
     const shade=i===0?150:Math.round(137-60*Math.sin(Math.PI*(a+b)/2));
     color=new T.Color('rgb('+shade+','+(shade-1)+','+(shade-7)+')');
    }
    paving.polygon([edge(a,-1),edge(b,-1),edge(b,1),edge(a,1)],color,moatBridgeLandingLift,'paving');
   }
  }
 }
 const {meshes}=paving.finish();for(const mesh of meshes)mesh.name='城门石板与桥头接缝';
 return root;
}
export function addMoatTerrain(scene){
 const root=new T.Group();root.name='护城河下切地形与县城地面';scene.add(root);
 const material=fieldMaterial();
 const oldTownMaterial=createPavingMaterial('yard');oldTownMaterial.vertexColors=true;
 const bankColor=new T.Color('#a29374'),landColor=new T.Color('#ffffff'),yardColor=new T.Color('#aaa99e');
 const siltColor=new T.Color('#baaa91'),siltBlend=new T.Color();
 const tiles=new Map(),tileSize=256;
 function patch(x,z,w,d,tile,inside=false){
  if(!tiles.has(tile))tiles.set(tile,{positions:[],colors:[],inside});
  const {positions,colors}=tiles.get(tile);
  const q=[[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
  for(const piece of liugenGroundPieces(q))for(let j=1;j<piece.length-1;j++)for(const i of [0,j+1,j]){
   const [px,pz]=piece[i],river=huijiBedOffset(px,pz),offset=moatGroundOffset(px,pz)+river,y=westGroundHeight(px,pz)+offset-.13;
   let color=offset<-.5?bankColor:inside?yardColor:landColor;
   if(river<0){
    const silt=Math.min(1,-river/4),shade=.036*Math.sin(px*.23+pz*.09)+.019*Math.sin(pz*.38-px*.13);
    color=siltBlend.lerpColors(landColor,siltColor,silt).multiplyScalar(1+shade*silt);
   }
   positions.push(px,y,pz);colors.push(color.r,color.g,color.b);
  }
 }
 // A real depression replaces the former solid box at y=-0.1. Coarse land
 // cells are refined to 1 m only near the river, avoiding a full-county DEM mesh.
 const bounds=[-1408,-960,768,1184],step=16;
 for(let z=bounds[1];z<bounds[3];z+=step)for(let x=bounds[0];x<bounds[2];x+=step){
  const dense=isMoatCorridor(x+8,z+8,4),s=dense?1:x>505&&x<767&&z>-703&&z< -449?2:step;
  const inside=pointInRing(x+8,z+8,mapData.wall),tile=`${Math.floor(x/tileSize)}:${Math.floor(z/tileSize)}:${inside}`;
  for(let dz=0;dz<step;dz+=s)for(let dx=0;dx<step;dx+=s)patch(x+dx,z+dz,s,s,tile,inside);
 }
 patch(-15000,-15000,30000,15000+bounds[1],'outer-north');
 // At walking height one 30 km triangle can occlude the roadside at grazing
 // angles despite the 13 cm separation. Subdivide only the urban portion,
 // retaining the single terrain batch, original boundary and elevation.
 const southEnd=4256;
 for(let z=bounds[3];z<southEnd;z+=128)
   for(let x=-3072;x<3072;x+=128)patch(x,z,128,128,'outer-south');
 for(const x of [-15000,3072])patch(x,bounds[3],11928,southEnd-bounds[3],'outer-south');
 patch(-15000,southEnd,30000,15000-southEnd,'outer-south');
 patch(-15000,bounds[1],15000+bounds[0],bounds[3]-bounds[1],'outer-west');patch(bounds[2],bounds[1],15000-bounds[2],bounds[3]-bounds[1],'outer-east');
 for(const {positions,colors,inside} of tiles.values()){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  const uv=new Float32Array(positions.length/3*2);
  for(let i=0;i<positions.length;i+=3){uv[i/3*2]=positions[i]/320;uv[i/3*2+1]=positions[i+2]/320;}
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const mesh=new T.Mesh(g,inside?oldTownMaterial:material);mesh.receiveShadow=true;root.add(mesh);
 }
 return root;
}
