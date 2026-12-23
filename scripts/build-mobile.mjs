import * as T from 'three';
import {distantTile,regions} from './distant-tiles.mjs';
import {plantVacantParcel} from '../dist/west-link-district.js';
import {createUrbanBatch} from '../dist/urban-batch.js';
import {createSurveySurfaces} from '../dist/survey-surfaces.js';
import {addWestRoadSurface} from '../dist/west-terrain.js';
import {secondSchoolSurvey} from '../dist/second-school.js';
import {schoolSites} from '../dist/school-sites-data.js';
import {thirdSchoolSurvey} from '../dist/west-sites-data.js';
import {buildCity} from '../dist/model.js';
import {createLandmarkManager} from '../dist/landmarks/LandmarkManager.js';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {addCommunityCourts} from '../dist/community-courts.js';
import {mkdirSync,writeFileSync,renameSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {tileAt,tileKey,tileSize,home} from '../dist/tile-grid.js';
import {clearanceRect} from '../dist/road-clearance.js';
const noop=()=>{};
globalThis.Path2D=class {};
const context=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),measureText:()=>({width:100})},{get:(target,key)=>target[key]??noop});
// Keep sign lettering as text without allocating thousands of raster canvases.
globalThis.document={createElement(){
  const canvas={style:{}};
  const ctx=Object.create(context);
  ctx.fillRect=(x,y)=>{if(!x&&!y&&!canvas.paint)canvas.paint=ctx.fillStyle;};
  ctx.fillText=text=>{
    if(text&&!canvas.caption){canvas.caption=String(text);canvas.ink=ctx.fillStyle;}
  };
  canvas.getContext=()=>ctx;
  return canvas;
}};
const scene=new T.Scene();
const {arterials,regionalCity,school}=await buildCity(scene);
// Regional proxies have no ground cover until the desktop camera streams
// the district. Include these parcels in the offline tile capture as well.
const verges=createUrbanBatch(scene),groundCover=createSurveySurfaces(scene);
for(const {config} of regionalCity.groups)for(const area of config.openGround){
  if(area.kind!=='soil')continue;
  groundCover.polygon(area.ring,'#60924b',.045,'grass');
  plantVacantParcel(scene,verges,area,config.roadClear,config.isOccupied,config.reserved);
}
verges.finish();groundCover.finish();
scene.traverse(o=>{if(o.userData.meadows)console.log('地块',o.userData.meadows);});
console.log('道路和绿化',arterials.stats);
addCommunityCourts(scene);
createLandmarkManager(scene).loadAll();
scene.updateMatrixWorld(true);

// Store transforms in millimetres. All clients share the same city coordinates.
// No GPU, raster textures or street avatars are needed on the build machine.
const tiles=new Map();
function at(x,z){
  const key=tileKey(...tileAt(x,z));
  if(!tiles.has(key))tiles.set(key,{parts:[],ground:[],walls:[],signs:[]});
  return tiles.get(key);
}
const mm=x=>Math.round(1000*x);
const matrix=new T.Matrix4(),rgb=new T.Color(),scale=new T.Vector3();
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
const unit=new T.Matrix4(),size=new T.Vector3(),center=new T.Vector3();
function addPart(mesh,i,kind){
  if(mesh.isInstancedMesh){mesh.getMatrixAt(i,matrix);matrix.premultiply(mesh.matrixWorld);}
  else matrix.copy(mesh.matrixWorld);
  if(kind!==4)matrix.multiply(unit);
  scale.setFromMatrixScale(matrix);
  const {x:w,y:h,z:d}=scale;
  if(kind<4&&(Math.max(w,h,d)<.38||Math.max(w*h,h*d,w*d)<.077||Math.min(w,h,d)<.001))return;
  const m=matrix.elements,x=m[12],z=m[14];
  if(mesh.instanceColor)mesh.getColorAt(i,rgb);else rgb.set(0xffffff);
  if(mesh.material.color)rgb.multiply(mesh.material.color);
  const parts=at(x,z).parts;
  parts.push(kind,rgb.getHex(),mm(m[0]),mm(m[1]),mm(m[2]),mm(m[4]),mm(m[5]),mm(m[6]),
    mm(m[8]),mm(m[9]),mm(m[10]),mm(x),mm(m[13]),mm(z));
}
// Preserve the surveyed road cross sections, markings, plazas and terrain.
// Split long triangles by their centre. Neighbouring tiles overlap the view.
// Keep a compact material index beside the unchanged triangle coordinates.
// Distant regions need no UV buffers or textures.
function finishKey(material){
  const kind=material.map?.name?.match(/^校园-(.+)-原创纹理$/)?.[1];
  if(kind)return 'surface-'+kind;
  if(material.userData.streetFinish)return material.userData.streetFinish;
  const scale=material.userData.pavingMetres;
  if(scale)return scale[0]===2.56?'yard':'street';
}
function surface(mesh){
  const g=mesh.geometry,{position:p,color}=g.attributes;
  const vertex=(v,i)=>v.fromBufferAttribute(p,g.index?g.index.getX(i):i).applyMatrix4(mesh.matrixWorld);
  const count=g.index?.count??p.count;
  const road=mesh.userData.roadSurface;
  const groups=Array.isArray(mesh.material)?g.groups:[{start:0,count}];
  for(const group of groups){
    const material=group.materialIndex==null?mesh.material:mesh.material[group.materialIndex];
    if(!material?.color||!material.visible)continue;
    const finish=finishKey(material),uv=g.attributes.uv;
    const customUV=finish?.startsWith('surface-')&&uv;
    for(let i=group.start;i+2<group.start+group.count;i+=3){
      vertex(a,i);vertex(b,i+1);vertex(c,i+2);
      const x=(a.x+b.x+c.x)/3,z=(a.z+b.z+c.z)/3;
      if(!Number.isFinite(x+z)||Math.max(Math.abs(x),Math.abs(z))>14000)continue;
      const area=Math.abs((b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z));
      if(area<.025){
        if(!color)continue;
        const crossX=(b.y-a.y)*(c.z-a.z)-(b.z-a.z)*(c.y-a.y);
        const crossZ=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
        if(crossX*crossX+crossZ*crossZ<.24)continue;
      }
      rgb.copy(material.color);
      if(material.userData.meadow)rgb.set(0x609451);
      else if(road&&material.map)rgb.set(/pav|stone|brick/.test(road)?0xb5ac98:0x606669);
      else if(Array.isArray(mesh.material)&&material.map)rgb.set([0x545b60,0x817d74,0xc6b79f][group.materialIndex]??0xb2ab95);
      else if(material.map&&rgb.getHex()===0xffffff&&!color)rgb.set(0xb7ae9d);
      if(color&&material.vertexColors)rgb.multiply(centerColor.fromBufferAttribute(color,g.index?g.index.getX(i):i));
      const block=at(x,z);
      if(finish){
        const refs=((block.finishes??={})[finish]??=[]);
        refs.push(block.ground.length/10);
        if(customUV){
          const coords=((block.uv??={})[finish]??=[]);
          for(let k=i;k<i+3;k++){
            const j=g.index?g.index.getX(k):k;
            coords.push(mm(uv.getX(j)),mm(uv.getY(j)));
          }
        }
      }
      block.ground.push(rgb.getHex(),mm(a.x),mm(a.y),mm(a.z),mm(b.x),mm(b.y),mm(b.z),mm(c.x),mm(c.y),mm(c.z));
    }
  }
}
const centerColor=new T.Color();
// These original scene roots are loaded directly by the client. Do not
// draw a second baked copy. Keep all building records for server collision.
const nativeRoots=[school.root,...[secondSchoolSurvey,thirdSchoolSurvey,...schoolSites].map(survey=>{
  const group=scene.children.find(o=>o.userData.survey?.id===survey.id);
  if(!group)throw Error('缺少原校园 '+survey.name);
  return group;
}),scene.getObjectByName('下西关街至景林江米油糕绿化（位置近似）')];
// Match the road by its original geometry. It is attached directly to the
// city, including isolated drains, line markings and the textured road bed.
const roadSample=new T.Group();
addWestRoadSurface(roadSample);
const roadStart=scene.children.findIndex(m=>m.geometry?.attributes.position.array.length===roadSample.children[0].geometry.attributes.position.array.length&&
  m.geometry.attributes.position.array.every((value,i)=>value===roadSample.children[0].geometry.attributes.position.array[i]));
if(roadStart<0)throw Error('缺少下西关街原路面');
for(const [i,source] of roadSample.children.entries()){
  const original=scene.children[roadStart+i],a=original.geometry?.attributes.position.array,b=source.geometry.attributes.position.array;
  if(a?.length!==b.length||!a.every((v,k)=>v===b[k])||!original.position.equals(source.position))throw Error('下西关街路面不一致');
  nativeRoots.push(original);
}
for(const root of nativeRoots)root.visible=false;
scene.traverseVisible(mesh=>{
  if(!mesh.isMesh||mesh.material.visible===false)return;
  if(mesh.name==='校园周边店铺 · 实名门头')return;
  const g=mesh.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  g.boundingBox.getSize(size);g.boundingBox.getCenter(center);
  const image=mesh.material.map?.image;
  if(g.type==='PlaneGeometry'&&image?.caption&&size.x>.85&&size.y>.26){
    for(let index=0;index<(mesh.isInstancedMesh?mesh.count:1);index++){
      if(mesh.isInstancedMesh){mesh.getMatrixAt(index,matrix);matrix.premultiply(mesh.matrixWorld);}
      else matrix.copy(mesh.matrixWorld);
      const m=matrix.elements;
      const sign=[image.caption,image.paint,image.ink];
      for(let k=0;k<4;k++){
        const point=new T.Vector3().fromBufferAttribute(g.attributes.position,k).applyMatrix4(matrix);
        sign.push(mm(point.x+m[8]*.012),mm(point.y+m[9]*.012),mm(point.z+m[10]*.012));
      }
      at(m[12],m[14]).signs.push(sign);
    }
    return;
  }
  if(!mesh.isInstancedMesh&&(mesh.userData.roadSurface||g.type==='BufferGeometry'||g.type==='PlaneGeometry')){
    if(g.attributes.position&&Math.max(size.x,size.z)>1)surface(mesh);
    return;
  }
  if(!mesh.isInstancedMesh&&g.type!=='BoxGeometry'&&g.type!=='CylinderGeometry')return;
  const kind=mesh.userData.meadowClumps?4:mesh.userData.signalAxis!==undefined?5+3*mesh.userData.signalAxis:/Icosahedron|Sphere/.test(g.type)||mesh.userData.seasonFoliage?1:
    g.type==='CylinderGeometry'?2:g.type==='ExtrudeGeometry'?3:0;
  unit.makeScale(size.x,size.y,size.z).setPosition(center);
  for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++)addPart(mesh,i,kind>=5?kind+i%3:kind);
});
for(const root of nativeRoots)root.visible=true;
for(const r of collectBuildingRecords(scene)){
  const {x,z,w,d,angle=0,height}=r;
  const ring=r.ring??r.footprint??([x,z,w,d].every(Number.isFinite)?clearanceRect(x,z,w,d,angle):null);
  if(!ring?.length||!(height>.4))continue;
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  const [left,top]=tileAt(Math.min(...xs),Math.min(...zs)),[right,bottom]=tileAt(Math.max(...xs),Math.max(...zs));
  const record=[ring,height,r.holes??[],r.holeHeights??[]];
  for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++)at(home[0]+i*tileSize,home[1]+j*tileSize).walls.push(record);
}
const out=new URL('../.mobile-cache/',import.meta.url);
mkdirSync(out,{recursive:true});
let bytes=0;
for(const [key,data] of tiles){
  const payload=gzipSync(JSON.stringify(data),{level:4});
  writeFileSync(new URL(key+'.gz.tmp',out),payload);
  renameSync(new URL(key+'.gz.tmp',out),new URL(key+'.gz',out));
  bytes+=payload.length;
  if(key==='0_0')console.log('Spawn:',payload.length,'bytes',data.parts.length/14,'objects',data.ground.length/10,'triangles',data.signs.length,'signs');
}
const far=regions(tiles.keys());
for(const [key,keys] of far){
  const blocks=Object.fromEntries(keys.map(k=>[k,distantTile(tiles.get(k))]));
  const payload=gzipSync(JSON.stringify(blocks),{level:4});
  writeFileSync(new URL(key+'.gz.tmp',out),payload);
  renameSync(new URL(key+'.gz.tmp',out),new URL(key+'.gz',out));
}
writeFileSync(new URL('far-v3.json',out),JSON.stringify([...far.keys()]));
console.log(far.size,'distant regions');
writeFileSync(new URL('index.json',out),JSON.stringify([...tiles.keys()]));
console.log(tiles.size,'tiles,',Math.round(bytes/1024/1024),'MB');
