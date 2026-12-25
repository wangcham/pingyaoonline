import * as T from 'three';
import {createWindowMaterial,createPackedWindowMaterial,windowLightLevel} from './building-lighting.js';

// Both clients use the same extruded eaves, ridge and local rotation.
export function createCourtyardRoof(){
  const shape=new T.Shape();
  shape.moveTo(-.5,0);shape.lineTo(-.4,.08);shape.lineTo(0,1);shape.lineTo(.4,.08);shape.lineTo(.5,0);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false});
  geo.translate(0,0,-.5);geo.rotateY(Math.PI/2);
  return geo;
}

// Shared geometries and instanced colors keep thousands of courtyards inexpensive.
export function createUrbanBatch(scene,{paving=null,ground=()=>0,chunkSize=0,shapes={},packWindows=false,boxSplit=null,partGroup=null}={}) {
  // Only construct the geometries actually used by this block. Keep
  // ownership local so streaming a block out can still dispose its resources.
  const geometries=new Map();
  function geometry(kind){
    if(geometries.has(kind))return geometries.get(kind);
    let geo;
    if(kind==='box')geo=new T.BoxGeometry(1,1,1);
    else if(kind==='globe')geo=new T.IcosahedronGeometry(.5,1);
    else if(kind==='stem')geo=new T.CylinderGeometry(.42,.5,1,7);
    else if(kind==='roof')geo=createCourtyardRoof();
    else geo=shapes[kind];
    geometries.set(kind,geo);return geo;
  }
  const batches=new Map();
  let parking=null;
  function part(kind,color,x,y,z,w,h,d,angle=0,pitch=0,roll=0){
    const base=kind==='window'&&!packWindows?'window'+windowLightLevel(x,y,z):kind;
    const key=chunkSize?`${base}:${Math.floor(x/chunkSize)}:${Math.floor(z/chunkSize)}`:
      boxSplit&&kind==='box'?'box:'+boxSplit(x,z):partGroup?base+':'+partGroup(kind,x,z):base;
    if(!batches.has(key))batches.set(key,[]);
    const item={color,x,y,z,w,h,d,angle};
    if(parking)item.parking=parking;
    if(pitch||roll){item.pitch=pitch;item.roll=roll;}
    batches.get(key).push(item);
    return item;
  }
  const box=(...args)=>part('box',...args);
  function lampFitting(...args){part(...args).lampFitting=true;}
  return {part,box,lampFitting,trackBike(slot){parking=slot;},window:(...args)=>part('window',...args),finish(){
    const root=new T.Group(),transform=new T.Object3D(),color=new T.Color();root.name='街区实例化建筑';
    const materialCache=new Map(),palette=new Map();
    for(const [key,items] of batches){
      const kind=key.split(':')[0];
      if(kind==='window'&&!materialCache.has(kind))materialCache.set(kind,createPackedWindowMaterial({color:'#ffffff'}));
      if(!materialCache.has(kind))materialCache.set(kind,kind==='lampHead'?createWindowMaterial({emissive:'#ffe2ac',roughness:.9},2):kind==='lantern'?createWindowMaterial({color:'#ffffff',emissive:'#ff982f'},1.5):kind.startsWith('window')?createWindowMaterial({color:'#ffffff'},Number(kind.slice(6))):kind==='paving'?paving:new T.MeshStandardMaterial({color:'#ffffff',roughness:kind==='roof'?.94:.9}));
      const mat=materialCache.get(kind);
      if(kind==='lampHead')mat.userData.streetLamp=true;
      const mesh=new T.InstancedMesh(geometry(kind==='lantern'||kind==='foliage'?'globe':kind==='paving'||kind==='lampHead'||kind.startsWith('window')?'box':kind),mat,items.length);
      if(kind==='window'){
        const levels=Float32Array.from(items,p=>windowLightLevel(p.x,p.y,p.z));
        mesh.geometry=mesh.geometry.clone();
        mesh.geometry.setAttribute('roomLevel',new T.InstancedBufferAttribute(levels,1));
      }
      if(kind==='foliage')mesh.userData.seasonFoliage=true;
      if(kind==='lantern')mesh.userData.lantern=true;
      items.forEach((p,i)=>{
        if(p.lampFitting)(mesh.userData.lampSupports??=[]).push(i);
        p.parking?.bind(mesh,i);
        transform.position.set(p.x,p.y+ground(p.x,p.z),p.z);transform.scale.set(p.w,p.h,p.d);transform.rotation.set(p.pitch??0,p.angle,p.roll??0,'YXZ');transform.updateMatrix();
        mesh.setMatrixAt(i,transform.matrix);
        if(typeof p.color==='string'){
          if(!palette.has(p.color))palette.set(p.color,new T.Color(p.color));
          mesh.setColorAt(i,palette.get(p.color));
        }else mesh.setColorAt(i,color.set(p.color));
      });
      if(chunkSize)mesh.userData.chunkId=key.split(':').slice(1).join(':');
      mesh.castShadow=kind!=='paving';mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh);
    }
    scene.add(root);return root;
  }};
}
