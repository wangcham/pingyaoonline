import {atDealerWall} from './fleet.js';
import {meadowGeometry} from './meadow.js';
import {arterialPhase,signalColors} from './signal-cycle.js';
import * as T from 'three';
import {tileAt,tileSize,tileKey,home} from './tile-grid.js';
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
function buildTile({ground,parts,walls,signs=[]}){
  const group=new T.Group(),batches=new Map();
  for(let i=0;i<signs.length;i+=64)group.add(signsMesh(signs.slice(i,i+64)));
  for(let i=0;i<parts.length;i+=14){
    let length=0;
    for(let k=i+2;k<i+11;k++)length=Math.max(length,Math.abs(parts[k]));
    const large=length>2350;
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
    group.add(new T.Mesh(geo,paving));
  }
  return {group,blocked:createAvatarClearance(walls,westGroundHeight),dispose(){
    group.removeFromParent();
    for(const child of group.children){
      if(child.isInstancedMesh)child.dispose();
      else child.geometry.dispose();
      if(child.material.map){child.material.map.dispose();child.material.dispose();}
    }
  }};
}

export function streamCity(scene,warning){
  const tiles=new Map(),pending=new Set(),retry=new Map();
  let queue=[],lastX=Infinity,lastZ=Infinity;
  const keyAt=(x,z)=>tileKey(...tileAt(x,z));
  function blocked(x,y,z){
    const tile=tiles.get(keyAt(x,z));
    return !tile||atDealerWall(x,z)||tile.blocked(x,y,z);
  }
  async function load(i,j){
    const key=tileKey(i,j);
    pending.add(key);
    try{
      const response=await fetch('/tiles/'+key);
      if(!response.ok)throw new Error('街区加载失败');
      const data=await response.json();
      if(Number.isFinite(lastX)&&distance(i,j,lastX,lastZ)>110)return;
      const tile=buildTile(data);
      tiles.set(key,{...tile,i,j});
      if(Number.isFinite(lastX))visibility(tile,distance(i,j,lastX,lastZ));
      scene.add(tile.group);
      retry.delete(key);
      if(!retry.size)warning('');
    }finally{pending.delete(key);}
  }
  function distance(i,j,x,z){
    return Math.hypot(Math.max(0,Math.abs(home[0]+i*tileSize-x)-tileSize/2),
      Math.max(0,Math.abs(home[1]+j*tileSize-z)-tileSize/2));
  }
  function visibility(tile,d){
    tile.group.visible=d<range;
    for(const child of tile.group.children)if(child.userData.detail)child.visible=d<range*.48;
  }
  let range=70;
  function update({x,z},now,far){
    lampMaterials.forEach((m,i)=>m.color.setHex(arterialPhase(now/1000,Math.floor(i/3))===i%3?signalColors[i%3]:signalColors[3]));
    if(Math.abs(range-far)>2){lastX=Infinity;range=far;}
    if(Math.hypot(x-lastX,z-lastZ)>3||[...retry.values()].some(t=>t<=now)){
      lastX=x;lastZ=z;
      for(const [key,t] of retry)if(t<=now)retry.delete(key);
      for(const [key,tile] of tiles){
        const d=distance(tile.i,tile.j,x,z);
        // Keep just the starting block hidden for instant returns and reconnects.
        if(d>110&&key!=='0_0'){tile.dispose();tiles.delete(key);continue;}
        visibility(tile,d);
      }
      const [a,b]=tileAt(x,z);queue=[];
      for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
        const key=tileKey(i,j),d=distance(i,j,x,z);
        if(d<=Math.max(59,range)&&!tiles.has(key)&&!pending.has(key)&&!retry.has(key))queue.push({i,j,d,key});
      }
      queue.sort((u,v)=>u.d-v.d);
    }
    if(!pending.size&&queue.length){
      const {i,j,key}=queue.shift();
      load(i,j).catch(()=>{retry.set(key,performance.now()+3000);warning('正在重连街区…');});
    }
  }
  const ground=(x,z)=>x>-2160&&x< -1180&&z>40&&z<215?westRoadSurfaceHeight(x,z):westGroundHeight(x,z)+.08;
  const pavement=Object.assign(ground,{prepare(){},covers:()=>true,blocked:()=>false});
  function revealHome(){
    visibility(tiles.get('0_0'),0);lastX=lastZ=Infinity;queue=[];
  }
  return {load,revealHome,blocked,update,ground,pavement};
}
