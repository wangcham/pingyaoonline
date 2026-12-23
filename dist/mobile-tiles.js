import {nearbyScenes} from './nearby-scenes.js';
import {applyFinishes} from './tile-finishes.js';
import {meadowGeometry} from './meadow.js';
import {arterialPhase,signalColors} from './signal-cycle.js';
import * as T from 'three';
import {tileAt,tileSize,tileKey,home,regionAt,regionKey,regionSize,streetRange} from './tile-grid.js';
import {createAvatarClearance} from './street-character.js';
import {westGroundHeight,westRoadSurfaceHeight} from './west-terrain.js';

const material=new T.MeshLambertMaterial();
const paving=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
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
function buildTile({ground,parts,walls,signs=[],finishes,uv},distant=false){
  const group=new T.Group(),batches=new Map();
  for(let i=0;i<signs.length;i+=64)group.add(signsMesh(signs.slice(i,i+64)));
  for(let i=0;i<parts.length;i+=14){
    let length=0;
    for(let k=i+2;k<i+11;k++)length=Math.max(length,Math.abs(parts[k]));
    const large=distant||length>2350;
    const key=parts[i]+(large||parts[i]>=5?0:16);
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push(i);
  }
  for(const [key,offsets] of batches){
    const kind=key%16;
    const mesh=new T.InstancedMesh(kind>=5?lens:shapes[kind],kind>=5?lampMaterials[kind-5]:kind===4?bladeMaterial:material,offsets.length);
    mesh.userData.detail=key>=16;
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
    geo.setAttribute('position',new T.BufferAttribute(positions,3));
    geo.setAttribute('color',new T.BufferAttribute(colors,3,true));
    geo.computeVertexNormals();
    const surface=new T.Mesh(geo,applyFinishes(geo,paving,finishes,uv));
    surface.receiveShadow=!distant;group.add(surface);
  }
  return {group,walls,blocked:distant?null:createAvatarClearance(walls,westGroundHeight),dispose(){
    group.removeFromParent();
    for(const child of group.children){
      if(child.isInstancedMesh)child.dispose();
      else child.geometry.dispose();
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
      const response=await fetch('/tiles/'+key+'?v=3');
      if(!response.ok)throw new Error('街区加载失败');
      const data=await response.json();
      if(far){
        if(distance(i,j,lastX,lastZ,regionWidth)>range+tileSize)return;
        enqueueRegion(key,i,j,data);
      }else{
        const d=distance(i,j,lastX,lastZ);
        if(key!=='0_0'&&d>retain)return;
        const tile=buildTile(data);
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
      const tile=buildTile(block.data,true);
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
  return {load,revealHome,blocked,mapFeatures,update,ground,pavement,preview:nearby.update};
}
