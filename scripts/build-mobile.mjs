import * as T from 'three';
import {distantTile,regions} from './distant-tiles.mjs';
import {exportReviewedHomes} from './reviewed-homes.mjs';
import {drawSurveyedAlleys} from '../dist/west-link-district.js';
import {createFringeBoundary} from '../dist/fringe-detail.js';
import {exportSouthAlleys,exportSouthPlots,exportVillageDetail,exportVillageFacades,exportVillagePaving,exportVillageSidewalks,
  exportVillageTracks,exportVillageTrees,packVillageWindows,villageFrames,mobileWalls,villageRoadFace} from './village-detail.mjs';
import {splitVillageMeadow} from './village-meadow.mjs';
import {exportShunchengGroves} from './shuncheng-groves.mjs';
import {createSurveySurfaces} from '../dist/survey-surfaces.js';
import {addWestRoadSurface} from '../dist/west-terrain.js';
import {secondSchoolSurvey} from '../dist/second-school.js';
import {schoolSites} from '../dist/school-sites-data.js';
import {thirdSchoolSurvey} from '../dist/west-sites-data.js';
import {buildCity} from '../dist/model.js';
import {collectFixtures,collectEveningLights} from '../dist/fixed-lighting.js';
import {createLandmarkManager} from '../dist/landmarks/LandmarkManager.js';
import {addCommunityCourts} from '../dist/community-courts.js';
import {mkdirSync,writeFileSync,renameSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {tileAt,tileKey,tileSize,home} from '../dist/tile-grid.js';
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
const {arterials,regionalCity,school,yingxunPark,setNight}=await buildCity(scene);
// Regional proxies have no ground cover until the desktop camera streams
// the district. Include these parcels in the offline tile capture as well.
const groundCover=createSurveySurfaces(scene);
// Fields can be wider than a streaming region. Split only their triangles
// so the original outline is still visible when the centre tile unloads.
const fields=createSurveySurfaces(scene,{maxEdge:96});
for(const {config} of regionalCity.groups)for(const area of config.openGround){
  if(area.kind==='field')for(const ring of area.cover??[area.ring])fields.polygon(ring,'#719452',.045,'field');
  if(area.kind==='soil'||area.kind==='green'){
    const kind=area.kind==='green'&&area.cover?'regional-green':area.kind;
    for(const ring of area.cover??[area.ring])groundCover.polygon(ring,area.color,.045,kind);
  }
}
const insideFringe=createFringeBoundary();
const alleySurfaces=createSurveySurfaces(scene);
let laneMetres=0;
for(const {config} of regionalCity.groups){
  const alleys=config.alleys.filter(a=>villageFrames.has(a.frame));
  const steps=drawSurveyedAlleys({...config,alleys},alleySurfaces,config.isOccupied,insideFringe);
  let result;
  do{result=steps.next();}while(!result.done);
  for(const {a,b} of result.value)laneMetres+=Math.hypot(b[0]-a[0],b[1]-a[1]);
}
console.log('影像判读村巷',Math.round(laneMetres),'米');
groundCover.finish();fields.finish();
console.log('道路和绿化',arterials.stats);
addCommunityCourts(scene);
const landmarks=createLandmarkManager(scene);
landmarks.loadAll();
const walls=mobileWalls(scene);
console.log('南城原版巷道',Math.round(exportSouthAlleys(regionalCity.groups,walls,insideFringe,alleySurfaces)),'米');
for(const m of alleySurfaces.finish().meshes)m.material.userData.surveyAlley=true;
const tracks=createSurveySurfaces(scene,{maxEdge:72});
console.log('复用原版运动场',exportVillageTracks(regionalCity.groups,walls,insideFringe,tracks));
for(const m of tracks.finish().meshes)m.material.userData.villageTrack=true;
const facades=exportVillageFacades(scene,regionalCity.groups,insideFringe);
const villagePaving=createSurveySurfaces(scene);
console.log('原版村居铺装',exportVillagePaving(regionalCity.groups,facades.roofs,walls,insideFringe,villagePaving));
for(const m of villagePaving.finish().meshes)m.material.userData.villagePaving=true;
console.log('复用原版影像街坊门窗',facades.roofs.length,'栋',facades.windows.length,'扇窗');
const {courts,groves,fieldTrees}=exportVillageDetail(scene,walls);
exportShunchengGroves(scene);
console.log('复用原版村边小广场',courts.length,'处，树丛',groves.length,'片，田边单树',fieldTrees.length,'棵');
// Record only actual switched emitters. Keep the original daylight data,
// including the colours of shop windows that also change tint at night.
const tones=new Map(),emission=new Map();
scene.traverse(o=>{
  if(o.material?.emissive)tones.set(o.material,o.material.color.getHex());
});
setNight(true,landmarks);
for(const m of tones.keys()){
  if(m.emissiveIntensity>0&&m.emissive.getHex()&&!m.emissiveMap?.image?.caption){
    emission.set(m,m.emissive.clone().multiplyScalar(m.emissiveIntensity));
  }
}
setNight(false,landmarks);
for(const [m,color] of tones){
  if(m.color.getHex()!==color)m.color.setHex(color);
  if(m.emissiveIntensity>0&&m.emissive.getHex())emission.delete(m);
}
// Linear RGB in hundredths. Keys are indices into the unchanged geometry.
function recordGlow(block,key,index,material){
  const c=emission.get(material);
  if(!c)return;
  const packed=(Math.min(255,Math.round(c.r*100))<<16)|(Math.min(255,Math.round(c.g*100))<<8)|Math.min(255,Math.round(c.b*100));
  if(packed)(block[key]??=[]).push(index,packed);
}
scene.updateMatrixWorld(true);

// Store transforms in millimetres. All clients share the same city coordinates.
// No GPU, raster textures or street avatars are needed on the build machine.
const tiles=new Map();
function at(x,z){
  const key=tileKey(...tileAt(x,z));
  if(!tiles.has(key))tiles.set(key,{parts:[],ground:[],walls:[],signs:[]});
  return tiles.get(key);
}
packVillageWindows(facades.windows,at);
const mm=x=>Math.round(1000*x);
const matrix=new T.Matrix4(),rgb=new T.Color(),scale=new T.Vector3();
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
const unit=new T.Matrix4(),size=new T.Vector3(),center=new T.Vector3();
// The streamed tree uses one colour per instance. Its source stores
// leaf and bark pigments per vertex and only a pale tint per instance.
const treePigments=new WeakMap();
function treePigment(mesh){
  if(!mesh.material.vertexColors||!(mesh.name==='渐细树干与分枝'||mesh.name==='不透明几何叶簇'))return;
  const attr=mesh.geometry.attributes.color;
  if(!attr?.count)return;
  if(!treePigments.has(attr)){
    const sum=new T.Color(0,0,0),sample=new T.Color();
    for(let j=0;j<attr.count;j++)sum.add(sample.fromBufferAttribute(attr,j));
    treePigments.set(attr,sum.multiplyScalar(1/attr.count));
  }
  return treePigments.get(attr);
}
function addPart(mesh,i,kind,pigment){
  if(mesh.isInstancedMesh){mesh.getMatrixAt(i,matrix);matrix.premultiply(mesh.matrixWorld);}
  else matrix.copy(mesh.matrixWorld);
  // These meshes use the original geometry on the client, not its bounding box.
  const fitting=mesh.userData.lampSupportSet?.has(i);
  const lantern=mesh.parent?.name==='古城发光灯笼'||(mesh.userData.lantern&&mesh.parent?.userData.courtyardCount>0);
  const shaped=lantern||(fitting&&kind===2);
  if(kind!==4&&!shaped)matrix.multiply(unit);
  scale.setFromMatrixScale(matrix);
  const {x:w,y:h,z:d}=scale;
  // The river path lamps have 22 cm lenses. Keep their original emitters
  // alongside the existing posts even though they are smaller than trim.
  // A nominal 380 mm cap rounds just below the size limit in float32.
  const cap=mesh.parent?.parent?.name==='河岸近景设施'&&mm(w)===380&&mm(h)===120&&mm(d)===380;
  if(kind<4&&!cap&&!mesh.material.userData.fixtureLens&&!fitting&&mesh.name!=='沿河低位灯'&&(Math.max(w,h,d)<.38||Math.max(w*h,h*d,w*d)<.077||Math.min(w,h,d)<.001))return;
  const m=matrix.elements,x=m[12],z=m[14];
  if(mesh.instanceColor)mesh.getColorAt(i,rgb);else rgb.set(0xffffff);
  if(mesh.material.color)rgb.multiply(mesh.material.color);
  if(pigment)rgb.multiply(pigment);
  const block=at(x,z),parts=block.parts;
  const paving=mesh.material.userData.pavingMetres;
  if(kind===0&&paving)(block[paving[0]===2.56?'yardSlabs':'streetSlabs']??=[]).push(parts.length/14);
  if(mesh.userData.seasonFoliage)(block.leaves??=[]).push(parts.length/14);
  if(mesh.userData.grovePart)(block.groveParts??=[]).push(parts.length/14);
  if(kind<4)recordGlow(block,'glow',parts.length/14,mesh.material);
  if(mesh.name==='路灯灯头'||mesh.material.userData.streetLamp||mesh.userData.streetLampIndices?.includes(i))
    (block.lamps??=[]).push(mm(x),mm(m[13]-.23),mm(z));
  if(shaped)(block.lanternParts??=[]).push(parts.length/14);
  if(lantern)
    (block.lanterns??=[]).push(mm(x),mm(m[13]),mm(z));
  parts.push(kind,rgb.getHex(),mm(m[0]),mm(m[1]),mm(m[2]),mm(m[4]),mm(m[5]),mm(m[6]),
    mm(m[8]),mm(m[9]),mm(m[10]),mm(x),mm(m[13]),mm(z));
}
// Preserve the surveyed road cross sections, markings, plazas and terrain.
// Split long triangles by their centre. Neighbouring tiles overlap the view.
// Keep a compact material index beside the unchanged triangle coordinates.
// Keep the original finish tags. Only mapped surfaces with custom UVs need extra coordinates.
function finishKey(material){
  if(material.userData.surveyAlley)return 'survey-alley';
  if(material.userData.villageTrack)return 'village-track';
  if(material.userData.marketPaving)return material.userData.marketPaving;
  if(material.userData.villagePaving)return 'village-paving';
  if(material.userData.surveyField)return 'survey-field';
  if(material.userData.moatTurf)return 'moat-turf';
  if(material.userData.regionalTurf)return 'regional-green';
  if(material.userData.parkPond)return 'parkPond';
  const kind=material.map?.name?.match(/^校园-(.+)-原创纹理$/)?.[1];
  if(kind)return 'surface-'+kind;
  if(material.userData.streetFinish)return material.userData.streetFinish;
  const scale=material.userData.pavingMetres;
  if(scale)return scale[0]===2.56?'yard':'street';
}
function meadowFace(x,z,a,b,c){
  const block=at(x,z);
  (block.meadowFaces??=[]).push(block.ground.length/10);
  block.ground.push(rgb.getHex(),mm(a.x),mm(a.y),mm(a.z),mm(b.x),mm(b.y),mm(b.z),mm(c.x),mm(c.y),mm(c.z));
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
    const verge=mesh.userData.vergeFinish;
    const finish=verge??(mesh.userData.parkTurf?'park-turf':finishKey(material)),uv=g.attributes.uv;
    const customUV=(finish?.startsWith('surface-')||material.userData.marketPaving)&&uv;
    for(let i=group.start;i+2<group.start+group.count;i+=3){
      vertex(a,i);vertex(b,i+1);vertex(c,i+2);
      const x=(a.x+b.x+c.x)/3,z=(a.z+b.z+c.z)/3;
      if(!Number.isFinite(x+z)||Math.max(Math.abs(x),Math.abs(z))>14000)continue;
      const area=Math.abs((b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z));
      if(area<.025&&!material.userData.fixtureLens&&!verge){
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
      // Tag the field's neutral land vertices only. Bank and silt tints,
      // road finishes and unrelated green surfaces retain their own colour.
      const meadow=material.userData.meadow&&color&&material.vertexColors&&centerColor.r===1&&centerColor.g===1&&centerColor.b===1;
      if(meadow&&!finish&&!emission.has(material)&&area>tileSize*tileSize*4&&
        [i+1,i+2].every(k=>{
          const j=g.index?g.index.getX(k):k;
          return color.getX(j)===1&&color.getY(j)===1&&color.getZ(j)===1;
        })&&splitVillageMeadow(a,b,c,insideFringe,meadowFace))continue;
      const block=at(x,z);
      // The soil texture is multiplied by vertex colours up to 2. Preserve
      // the gradient from paving to grass, and the lighter tips of each blade.
      if(verge){
        const tones=(block.vergeColors??=[]);
        tones.push(block.ground.length/10);
        for(let k=i;k<i+3;k++){
          centerColor.fromBufferAttribute(color,g.index?g.index.getX(k):k);
          if(verge==='road-verge')centerColor.multiplyScalar(.5);
          tones.push(centerColor.getHex());
        }
      }
      if(meadow)(block.meadowFaces??=[]).push(block.ground.length/10);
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
      recordGlow(block,'litFaces',block.ground.length/10,material);
      block.ground.push(rgb.getHex(),mm(a.x),mm(a.y),mm(a.z),mm(b.x),mm(b.y),mm(b.z),mm(c.x),mm(c.y),mm(c.z));
    }
  }
}
const centerColor=new T.Color();
// These original scene roots are loaded directly by the client. Do not
// draw a second baked copy. Keep all building records for server collision.
const nativeRoots=[school.root,yingxunPark,scene.getObjectByName('古城站 · 临广场实拍立面'),
  scene.getObjectByName('上西关街 · 顺城路转盘'),
  scene.getObjectByName('中都东街 · 冠云平遥牛肉集团厂门'),
  scene.getObjectByName('全季酒店（平遥古城北门酒店）'),
  scene.getObjectByName('平遥古城站双梯、坡道与中央草坡'),
  scene.getObjectByName('平遥站 · 原站名字牌及支脚'),...Array.from(landmarks.entries.values(),entry=>entry.object),
  ...[secondSchoolSurvey,thirdSchoolSurvey,...schoolSites].map(survey=>{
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
function bakeMesh(mesh){
  if(mesh.userData.lampSupports)mesh.userData.lampSupportSet=new Set(mesh.userData.lampSupports);
  // Use the surveyed trunk, not every leaf clump or shrub, as the autumn
  // particle source. Native campuses and landmark roots are already excluded.
  for(const tree of mesh.userData.treePositions??mesh.userData.seasonTrees??[]){
    a.set(tree.x,tree.y??0,tree.z).applyMatrix4(mesh.matrixWorld);
    if(!Number.isFinite(a.x+a.y+a.z+tree.height+tree.crown)||tree.height<=0||tree.crown<=0)continue;
    (at(a.x,a.z).trees??=[]).push(mm(a.x),mm(a.y),mm(a.z),mm(tree.height),mm(tree.crown));
  }
  if(!mesh.isMesh||mesh.material.visible===false)return;
  if(mesh.name==='校园周边店铺 · 实名门头')return;
  const g=mesh.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  g.boundingBox.getSize(size);g.boundingBox.getCenter(center);
  // Paper lattice is a zero-depth plane. Preserve its exact matrix and
  // the original texture painter instead of treating it as a solid box.
  if(mesh.isInstancedMesh&&mesh.material.userData.plazaLantern){
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);matrix.premultiply(mesh.matrixWorld);
      const m=matrix.elements;
      (at(m[12],m[14]).plazaLanterns??=[]).push(...m);
    }
    return;
  }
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
  const parkSurface=mesh.userData.parkLawn||mesh.material.userData?.parkPond;
  if(!mesh.isInstancedMesh&&(parkSurface||mesh.userData.roadSurface||g.type==='BufferGeometry'||g.type==='PlaneGeometry')){
    if(g.attributes.position&&(mesh.material.userData?.fixtureLens||Math.max(size.x,size.z)>1))surface(mesh);
    return;
  }
  // The four Shuncheng lawns use individual, subdivided crowns. Keep their
  // full geometry without increasing the detail of the city's other trees.
  if(!mesh.isInstancedMesh&&mesh.userData.seasonFoliage&&g.type==='IcosahedronGeometry'&&g.parameters.detail===1){
    const block=at(mesh.matrixWorld.elements[12],mesh.matrixWorld.elements[14]);
    const index=block.parts.length/14;
    unit.makeScale(2*g.parameters.radius,2*g.parameters.radius,2*g.parameters.radius);
    addPart(mesh,0,1);
    if(block.parts.length>index*14)(block.fineCrowns??=[]).push(index);
    return;
  }
  if(!mesh.isInstancedMesh&&g.type!=='BoxGeometry'&&g.type!=='CylinderGeometry')return;
  const kind=mesh.userData.meadowClumps?4:mesh.userData.signalAxis!==undefined?5+3*mesh.userData.signalAxis:/Icosahedron|Sphere/.test(g.type)||mesh.userData.seasonFoliage?1:
    g.type==='CylinderGeometry'?2:g.type==='ExtrudeGeometry'?3:0;
  // Retain the original unit-radius proportions of the seven-sided trunks.
  if(mesh.userData.grovePart)unit.identity();
  else unit.makeScale(size.x,size.y,size.z).setPosition(center);
  const pigment=treePigment(mesh);
  for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++)addPart(mesh,i,kind>=5?kind+i%3:kind,pigment);
}
scene.traverseVisible(bakeMesh);
for(const root of nativeRoots)root.visible=true;
const sidewalks=createSurveySurfaces(new T.Group());
console.log('原版村庄人行道',exportVillageSidewalks(regionalCity.groups,walls,insideFringe,sidewalks,tiles.values()));
for(const m of sidewalks.finish().meshes){
  m.material.userData.villagePaving=true;
  surface(m);
}
const rows=exportVillageTrees(new T.Group(),regionalCity.groups,walls,insideFringe,tiles.values());
rows.updateMatrixWorld(true);
rows.traverseVisible(bakeMesh);
console.log('原版村庄行道树',rows.userData.treeCount);
const southPlots=new T.Group();
const plots=exportSouthPlots(southPlots,walls,insideFringe,tiles.values());
southPlots.updateMatrixWorld(true);
southPlots.traverseVisible(bakeMesh);
console.log('南城原版小广场',plots.court.length,'片，树林',plots.grove.length,'片');
for(const record of walls){
  const [ring]=record;
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  const [left,top]=tileAt(Math.min(...xs),Math.min(...zs)),[right,bottom]=tileAt(Math.max(...xs),Math.max(...zs));
  for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++)at(home[0]+i*tileSize,home[1]+j*tileSize).walls.push(record);
}
const out=new URL('../.mobile-cache/',import.meta.url);
mkdirSync(out,{recursive:true});
// On Windows a preview reader or sync client can briefly lock a tile.
// Keep the previous tile readable until its complete replacement is ready.
function publishTile(key,payload){
  const tmp=new URL(key+'.gz.'+process.pid+'.tmp',out);
  writeFileSync(tmp,payload);
  for(let i=0;;i++){
    try{return renameSync(tmp,new URL(key+'.gz',out));}
    catch(error){
      if(i===6||!['EBUSY','EPERM','EACCES'].includes(error.code))throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,40*2**i);
    }
  }
}
// The entry tile is loaded before play and retained for the whole session.
// A city-wide list keeps lights across block edges and LOD changes identical.
const fixtures={lamps:[],lanterns:[],native:[],evening:[]};
for(const {position:p,color,power,radius,decay} of collectEveningLights(scene)){
  fixtures.evening.push(mm(p.x),mm(p.y),mm(p.z),color.getHex(),power,radius,decay);
}
// The client loads these same landmarks separately. Capture just the lights
// at their original positions so surrounding ground can be lit from frame one.
for(const root of nativeRoots){
  for(const {position:p,color,power,radius} of collectFixtures(root,true)){
    fixtures.native.push(mm(p.x),mm(p.y),mm(p.z),color.getHex(),power,radius);
  }
}
for(const block of tiles.values()){
  if(block.lamps)fixtures.lamps.push(...block.lamps);
  if(block.lanterns)fixtures.lanterns.push(...block.lanterns);
}
exportReviewedHomes(tiles);
tiles.get('0_0').fixtures=fixtures;
let bytes=0;
for(const [key,data] of tiles){
  const payload=gzipSync(JSON.stringify(data),{level:4});
  publishTile(key,payload);
  bytes+=payload.length;
  if(key==='0_0')console.log('Spawn:',payload.length,'bytes',data.parts.length/14,'objects',data.ground.length/10,'triangles',data.signs.length,'signs');
}
const far=regions(tiles.keys());
const keepLane=(ground,i)=>villageRoadFace(ground,i,insideFringe);
for(const [key,keys] of far){
  const blocks=Object.fromEntries(keys.map(k=>[k,distantTile(tiles.get(k),keepLane)]));
  const payload=gzipSync(JSON.stringify(blocks),{level:4});
  publishTile(key,payload);
}
writeFileSync(new URL('far-v6.json',out),JSON.stringify([...far.keys()]));
console.log(far.size,'distant regions');
writeFileSync(new URL('index.json',out),JSON.stringify([...tiles.keys()]));
console.log(tiles.size,'tiles,',Math.round(bytes/1024/1024),'MB');
