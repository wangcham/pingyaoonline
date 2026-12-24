import {nearbyScenes} from './nearby-scenes.js';
import {createPlazaLanternMaterial} from './theater-plaza.js';
import {applyFinishes,sharedFinish} from './tile-finishes.js';
import {meadowGeometry} from './meadow.js';
import {createSurveyWindowBatch,createSilkLanternShade} from './building-lighting.js';
import {arterialPhase,signalColors} from './signal-cycle.js';
import * as T from 'three';
import {tileAt,tileSize,tileKey,home,regionAt,regionKey,regionSize,streetRange} from './tile-grid.js';
import {createAvatarClearance} from './street-character.js';
import {westGroundHeight,westRoadSurfaceHeight} from './west-terrain.js';

const material=new T.MeshLambertMaterial();
// Sparse source indices are expanded once per resident batch. The night
// uniform can switch every live window without rebuilding tiles or materials.
function tileLighting(){
  const dark={value:0},cache=new WeakMap();
  function lit(source){
    if(cache.has(source))return cache.get(source);
    const mat=source.clone(),key=source.customProgramCacheKey();
    mat.onBeforeCompile=(shader,renderer)=>{
      source.onBeforeCompile.call(mat,shader,renderer);
      shader.uniforms.tileNight=dark;
      shader.vertexShader='attribute vec3 nightColor; varying vec3 tileGlow;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntileGlow=nightColor;');
      shader.fragmentShader='uniform float tileNight; varying vec3 tileGlow;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=tileGlow*tileNight;');
    };
    mat.customProgramCacheKey=()=>key+':tile-glow';
    cache.set(source,mat);return mat;
  }
  return {lit,dark};
}
function unpack(target,index,c){
  target.setXYZ(index,(c>>16)/100,((c>>8)&255)/100,(c&255)/100);
}
const paving=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
// Distant terrain, road paint and walls share a colour batch. Tint only
// retained meadow and street triangles, without splitting the draw call.
const distantGround=paving.clone();
distantGround.userData.tileSnow={value:0};
distantGround.onBeforeCompile=function(shader){
  shader.uniforms.tileSnow=this.userData.tileSnow;
  shader.vertexShader='attribute float snowCover; uniform float tileSnow;\n'+shader.vertexShader.replace(
    '#include <color_vertex>',`#include <color_vertex>
    vColor.rgb=mix(vColor.rgb,vec3(.83,.90,.96),snowCover*tileSnow);`);
};
distantGround.customProgramCacheKey=()=> 'distant-ground-snow';
const roof=new T.CylinderGeometry(0,.707,1,4).rotateY(Math.PI/4);
const bladeMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const lens=new T.SphereGeometry(.5,8,5),lampMaterials=Array.from({length:6},()=>new T.MeshBasicMaterial());
const shapes=[new T.BoxGeometry(),new T.IcosahedronGeometry(.5,0),new T.CylinderGeometry(.45,.5,1,6),roof,meadowGeometry()];
const color=new T.Color(),matrix=new T.Matrix4();

// Share one small texture per block instead of one draw call per shopfront.
function signsMesh(signs){
  const canvas=document.createElement('canvas');
  const columns=Math.min(4,signs.length),rows=Math.ceil(signs.length/columns);
  canvas.width=256*columns;canvas.height=64*rows;
  const ctx=canvas.getContext('2d'),positions=[],uv=[],indices=[];
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 39px system-ui';
  signs.forEach(([text,bg,ink,...corners],index)=>{
    const col=index%columns,row=Math.floor(index/columns),x=col*256,y=row*64;
    ctx.fillStyle=typeof bg==='string'?bg:'#304848';ctx.fillRect(x,y,256,64);
    ctx.fillStyle=typeof ink==='string'?ink:'#fff3c8';ctx.fillText(text,x+128,y+34,234);
    positions.push(...corners.map(v=>v/1000));
    for(const k of [0,1,2,3])uv.push((x+(k%2?254:2))/canvas.width,1-(y+(k<2?2:62))/canvas.height);
    const i=index*4;indices.push(i,i+2,i+1,i+2,i+3,i+1);
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map}));
  mesh.userData.detail=true;
  return mesh;
}
const fineCrown=new T.IcosahedronGeometry(.5,1),groveStem=new T.CylinderGeometry(.42,.5,1,7);
// Same original shade, courtyard globe and brass fitting as the non-streamed city.
const lanternShapes=[createSilkLanternShade(),fineCrown,groveStem];
function buildTile({ground,parts,walls,signs=[],finishes,uv,glow=[],litFaces=[],leaves=[],fineCrowns,groveParts,meadowFaces=[],roadFaces=[],trees=[],lamps=[],lanterns=[],lanternParts=[],plazaLanterns=[],panes=[],streetSlabs=[],yardSlabs=[],vergeColors=[]},lighting,distant=false){
  const group=new T.Group(),batches=new Map(),foliage=new Set(leaves),colorsByPart=new Map();
  if(!distant&&plazaLanterns.length){
    const mat=lighting.plaza??=createPlazaLanternMaterial();
    mat.emissiveIntensity=lighting.dark.value*mat.userData.plazaLantern;
    const panels=new T.InstancedMesh(lighting.plane??=new T.PlaneGeometry(),mat,plazaLanterns.length/16);
    panels.name='南广场格栅灯柱';panels.receiveShadow=true;
    panels.instanceMatrix.array.set(plazaLanterns);
    group.add(panels);
  }
  if(!distant&&panes.length){
    const windows=[];
    for(let i=0;i<panes.length;i+=7)windows.push({
      x:panes[i]/1000,y:panes[i+1]/1000,z:panes[i+2]/1000,
      w:panes[i+3]/1000,h:panes[i+4]/1000,angle:panes[i+5]/1e6,level:panes[i+6]/100
    });
    lighting.glass??=createSurveyWindowBatch();
    lighting.glass.setNight(!!lighting.dark.value);
    lighting.glass.add(group,windows);
  }
  if(!distant&&trees.length){
    const positions=group.userData.treePositions=[];
    for(let i=0;i<trees.length;i+=5)positions.push({
      x:trees[i]/1000,y:trees[i+1]/1000,z:trees[i+2]/1000,height:trees[i+3]/1000,crown:trees[i+4]/1000
    });
  }
  // Original street and yard materials receive the same winter snow and rain as their neighbours.
  const slabs=new Map(),shaped=new Set(lanternParts);
  for(const i of streetSlabs)slabs.set(i,64);
  for(const i of yardSlabs)slabs.set(i,128);
  for(let i=0;i<glow.length;i+=2)colorsByPart.set(glow[i]*14,glow[i+1]);
  for(let i=0;i<signs.length;i+=64)group.add(signsMesh(signs.slice(i,i+64)));
  for(let i=0;i<parts.length;i+=14){
    let length=0;
    for(let k=i+2;k<i+11;k++)length=Math.max(length,Math.abs(parts[k]));
    const large=distant||length>2350;
    const fine=fineCrowns?.includes(i/14)||groveParts?.includes(i/14);
    const key=parts[i]+(slabs.get(i/14)??0)+(foliage.has(i/14)?32:0)+(large||fine||parts[i]>=5?0:16)+(fine?256:0)+(shaped.has(i/14)?512:0);
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push(i);
  }
  for(const [key,offsets] of batches){
    const kind=key%16;
    const geometry=key&512?lanternShapes[kind]:key&256?(kind===2?groveStem:fineCrown):kind>=5?lens:shapes[kind];
    const mesh=new T.InstancedMesh(geometry,kind>=5?lampMaterials[kind-5]:kind===4?bladeMaterial:material,offsets.length);
    if(key&192)mesh.material=sharedFinish(key&64?'street':'yard');
    mesh.userData.detail=!!(key&16);
    if(key&32)mesh.userData.seasonFoliage=true;
    if(kind===4)mesh.userData.meadowClumps=true;
    if(offsets.some(i=>colorsByPart.has(i))){
      const lights=new T.InstancedBufferAttribute(new Float32Array(offsets.length*3),3);
      offsets.forEach((i,j)=>{if(colorsByPart.has(i))unpack(lights,j,colorsByPart.get(i));});
      mesh.geometry=mesh.geometry.clone();
      mesh.geometry.setAttribute('nightColor',lights);
      mesh.material=lighting.lit(mesh.material);
    }
    offsets.forEach((i,j)=>{
      let k=i+2;
      for(let col=0;col<4;col++)for(let row=0;row<3;row++)matrix.elements[col*4+row]=parts[k++]/1000;
      mesh.setMatrixAt(j,matrix);
      if(kind<5)mesh.setColorAt(j,color.setHex(parts[i+1]));
    });
    mesh.castShadow=mesh.receiveShadow=!distant&&kind<4;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  if(ground.length){
    const geo=new T.BufferGeometry(),positions=new Float32Array(ground.length/10*9),colors=new Uint8Array(positions.length);
    for(let i=0,j=0;i<ground.length;i+=10){
      color.setHex(ground[i]);
      for(let k=1;k<=9;k+=3){
        positions[j]=ground[i+k]/1000;positions[j+1]=ground[i+k+1]/1000;positions[j+2]=ground[i+k+2]/1000;
        colors[j]=Math.round(color.r*255);colors[j+1]=Math.round(color.g*255);colors[j+2]=Math.round(color.b*255);
        j+=3;
      }
    }
    for(let i=0;i<vergeColors.length;i+=4){
      for(let k=0;k<3;k++){
        color.setHex(vergeColors[i+1+k]);
        const j=vergeColors[i]*9+k*3;
        colors[j]=Math.round(color.r*255);colors[j+1]=Math.round(color.g*255);colors[j+2]=Math.round(color.b*255);
      }
    }
    geo.setAttribute('position',new T.BufferAttribute(positions,3));
    geo.setAttribute('color',new T.BufferAttribute(colors,3,true));
    geo.computeVertexNormals();
    const texturedGrass=!distant&&meadowFaces.length&&typeof document!=='undefined';
    const snow=distant&&(roadFaces.length||meadowFaces.length);
    if(snow){
      const coverage=new Uint8Array(positions.length/3);
      for(const face of roadFaces)coverage.fill(51,face*3,face*3+3);
      for(const face of meadowFaces)coverage.fill(242,face*3,face*3+3);
      geo.setAttribute('snowCover',new T.BufferAttribute(coverage,1,true));
    }
    let mats=applyFinishes(geo,snow?distantGround:paving,texturedGrass?{...finishes,meadow:meadowFaces}:finishes,uv);
    if(litFaces.length){
      const lights=new T.BufferAttribute(new Float32Array(positions.length),3);
      for(let i=0;i<litFaces.length;i+=2)for(let j=0;j<3;j++)unpack(lights,litFaces[i]*3+j,litFaces[i+1]);
      geo.setAttribute('nightColor',lights);
      mats=Array.isArray(mats)?mats.map(lighting.lit):lighting.lit(mats);
    }
    const surface=new T.Mesh(geo,mats);
    if(meadowFaces.length&&!texturedGrass)surface.userData.meadowFaces=meadowFaces;
    surface.receiveShadow=!distant;group.add(surface);
  }
  const sources=[];
  for(let i=0;i<lamps.length;i+=3)sources.push(new T.Vector3().fromArray(lamps,i).multiplyScalar(.001));
  for(let i=0;i<lanterns.length;i+=3){
    const p=new T.Vector3().fromArray(lanterns,i).multiplyScalar(.001);
    p.lantern=true;sources.push(p);
  }
  return {group,walls,sources,blocked:distant?null:createAvatarClearance(walls,westGroundHeight),dispose(){
    group.removeFromParent();
    for(const child of group.children){
      if(child.isInstancedMesh)child.dispose();
      if(!child.isInstancedMesh||child.geometry.attributes.nightColor)child.geometry.dispose();
      if(child.userData.detail&&child.material.map){child.material.map.dispose();child.material.dispose();}
    }
  }};
}

// A region is streamed once. Build its individual blocks incrementally so
// that rotation and travel do not require rebuilding the entire view.
function distance(i,j,x,z,size=tileSize){
  return Math.hypot(Math.max(0,Math.abs(home[0]+i*size-x)-size/2),
    Math.max(0,Math.abs(home[1]+j*size-z)-size/2));
}
const regionWidth=regionSize*tileSize;
const nearRadius=95,preload=125,retain=160;
export function streamCity(scene,warning){
  const lighting=tileLighting();
  const lights=Array.from({length:4},()=>{
    const light=new T.PointLight('#ffda94',0,24,2);
    light.visible=false;light.name='街灯近景暖光';scene.add(light);return light;
  });
  let nextLight=0;
  function setNight(value){
    if(lighting.dark.value===Number(value))return;
    lighting.dark.value=Number(value);nextLight=0;
    lighting.glass?.setNight(value);
    if(lighting.plaza)lighting.plaza.emissiveIntensity=lighting.dark.value*lighting.plaza.userData.plazaLantern;
    nearby.setNight(value);
    for(const light of lights)light.visible=false;
  }
  function updateLights(eye,now){
    if(!lighting.dark.value||now<nextLight)return;
    nextLight=now+200;
    const close=nearby.mastLights.filter(p=>eye.distanceToSquared(p)<55*55);
    for(const {sources,group} of tiles.values())if(group.visible){
      for(const p of sources)if(eye.distanceToSquared(p)<55*55)close.push(p);
    }
    close.sort((a,b)=>eye.distanceToSquared(a)-eye.distanceToSquared(b));
    lights.forEach((light,i)=>{
      const p=close[i];light.visible=!!p;
      if(p){
        light.position.copy(p);light.color.set(p.lantern?'#ffc778':'#ffda94');
        light.distance=p.lantern?16:24;
        light.intensity=(p.lantern?32:75)*(1-T.MathUtils.smoothstep(eye.distanceTo(p),32,55));
      }
    });
  }
  const tiles=new Map(),regions=new Map(),pending=new Set(),retry=new Map();
  const distant=new Map(),building=new Map();
  let queue=[],lastX=Infinity,lastZ=Infinity,range=streetRange;
  const keyAt=(x,z)=>tileKey(...tileAt(x,z));
  function blocked(x,y,z){
    const tile=tiles.get(keyAt(x,z));
    return !tile||tile.blocked(x,y,z);
  }
  function visibility(key,d){
    const near=tiles.get(key),far=distant.get(key);
    if(near){
      near.group.visible=d<nearRadius||(!far&&d<retain);
      for(const child of near.group.children)if(child.userData.detail)child.visible=d<55;
    }
    if(far)far.group.visible=d<range+32&&!near?.group.visible;
  }
  function enqueueRegion(key,i,j,blocks){
    const keys=Object.keys(blocks);
    regions.set(key,{i,j,keys});
    for(const k of keys){
      const [a,b]=k.split('_').map(Number);
      building.set(k,{i:a,j:b,data:blocks[k]});
    }
  }
  async function load(i,j,far=false){
    const key=far?regionKey(i,j):tileKey(i,j);
    pending.add(key);
    try{
      // Match far-v6 so cached blocks cannot duplicate the live landmark models.
      const response=await fetch('/tiles/'+key+'?v=6.15');
      if(!response.ok)throw new Error('街区加载失败');
      const data=await response.json();
      if(far){
        if(distance(i,j,lastX,lastZ,regionWidth)>range+tileSize)return;
        enqueueRegion(key,i,j,data);
      }else{
        const d=distance(i,j,lastX,lastZ);
        if(key!=='0_0'&&d>retain)return;
        const tile=buildTile(data,lighting);
        tiles.set(key,{...tile,i,j});scene.add(tile.group);
        visibility(key,key==='0_0'&&!Number.isFinite(d)?0:d);
      }
      retry.delete(key);
      if(!retry.size)warning('');
    }finally{pending.delete(key);}
  }
  function refine(){
    const start=performance.now();
    for(let n=0;n<6&&building.size;n++){
      let best=Infinity,key;
      for(const [k,{i,j}] of building){
        const d=distance(i,j,lastX,lastZ);
        if(d<best){best=d;key=k;}
      }
      if(best>range+48)break;
      const block=building.get(key);
      building.delete(key);
      const tile=buildTile(block.data,lighting,true);
      tile.group.name='远景 '+key;
      distant.set(key,tile);scene.add(tile.group);visibility(key,best);
      if(performance.now()-start>3)break;
    }
  }
  function update(position,now,far,camera,streetNow=now){
    const {x,z}=position;
    nearby.update(position,now,far,camera);
    lampMaterials.forEach((m,i)=>m.color.setHex(arterialPhase(streetNow/1000,Math.floor(i/3))===i%3?signalColors[i%3]:signalColors[3]));
    if(range!==far||Math.hypot(x-lastX,z-lastZ)>4||[...retry.values()].some(t=>t<=now)){
      lastX=x;lastZ=z;range=far;
      for(const [key,t] of retry)if(t<=now)retry.delete(key);
      for(const [key,region] of regions){
        if(distance(region.i,region.j,x,z,regionWidth)<=range+tileSize)continue;
        for(const k of region.keys){
          building.delete(k);distant.get(k)?.dispose();distant.delete(k);
        }
        regions.delete(key);
      }
      for(const [key,tile] of tiles){
        const d=distance(tile.i,tile.j,x,z);
        if(d>retain&&key!=='0_0'){tile.dispose();tiles.delete(key);continue;}
        visibility(key,d);
      }
      for(const key of distant.keys()){
        const [i,j]=key.split('_').map(Number);
        visibility(key,distance(i,j,x,z));
      }
      const [a,b]=tileAt(x,z);queue=[];
      function collect(cx,cz,radius,size,far,loaded){
        const span=Math.ceil(radius/size);
        for(let i=cx-span;i<=cx+span;i++)for(let j=cz-span;j<=cz+span;j++){
          const key=far?regionKey(i,j):tileKey(i,j),d=distance(i,j,x,z,size);
          if(d<=radius&&!loaded.has(key)&&!pending.has(key)&&!retry.has(key))
            queue.push({i,j,d:d+(far?30:0),key,far});
        }
      }
      collect(a,b,preload,tileSize,false,tiles);
      collect(regionAt(a),regionAt(b),range+48,regionWidth,true,regions);
      queue.sort((u,v)=>u.d-v.d);
    }
    while(pending.size<4&&queue.length){
      const {i,j,key,far}=queue.shift();
      load(i,j,far).catch(()=>{retry.set(key,performance.now()+3000);warning('正在重连街区…');});
    }
    refine();
    updateLights(camera?.position??position,now);
  }
  const ground=(x,z)=>x>-2160&&x< -1180&&z>40&&z<215?westRoadSurfaceHeight(x,z):westGroundHeight(x,z)+.08;
  const nearby=nearbyScenes(scene,ground);
  const {pavement}=nearby;
  // A footprint crossing a tile edge is present in both payloads. Only read
  // resident tiles, so opening a map never requests or retains extra blocks.
  function mapFeatures({x,z},scale,draw,trees){
    const seen=new Set(),range=114/scale;
    for(const {i,j,walls,group} of tiles.values()){
      if(distance(i,j,x,z)>range)continue;
      for(const mesh of group.children)if(mesh.geometry===shapes[1])trees(mesh);
      for(const [ring] of walls){
        const key=ring.join(',');
        if(!seen.has(key)){seen.add(key);draw(ring);}
      }
    }
  }
  function revealHome(){
    lastX=lastZ=Infinity;queue=[];visibility('0_0',0);
  }
  return {setNight,load,revealHome,blocked,mapFeatures,update,ground,pavement,preview:nearby.update};
}
