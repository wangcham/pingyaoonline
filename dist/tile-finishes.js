import * as T from 'three';
import {schoolTexture} from './school-appearance.js';
import {createStreetSurfaceMaterial} from './street-surfaces.js';
import {createPavingMaterial} from './paving.js';

const materials=new Map();
function sharedFinish(key){
  if(!materials.has(key)){
    const mat=key.startsWith('surface-')?
      new T.MeshLambertMaterial({vertexColors:true,map:schoolTexture(key.slice(8)),side:T.DoubleSide}):
      key==='street'||key==='yard'?createPavingMaterial(key):createStreetSurfaceMaterial(key);
    materials.set(key,mat);
  }
  return materials.get(key);
}

// Keep one shared material per surface. Reindex near triangles for batching
// without changing their positions, winding, authored UVs or base tint.
export function applyFinishes(geo,base,finishes,uv){
  if(!finishes)return base;
  const count=geo.attributes.position.count,used=new Uint8Array(count/3);
  const coords=new Float32Array(count*2),indices=[],list=[];
  for(const [key,faces] of Object.entries(finishes)){
    const start=indices.length,source=uv?.[key];
    for(let i=0;i<faces.length;i++){
      const face=faces[i],offset=face*3;
      used[face]=1;
      indices.push(offset,offset+1,offset+2);
      if(source)for(let j=0;j<6;j++)coords[offset*2+j]=source[i*6+j]/1000;
    }
    geo.addGroup(start,indices.length-start,list.length);
    list.push(sharedFinish(key));
  }
  const start=indices.length;
  for(let i=0;i<used.length;i++)if(!used[i])indices.push(3*i,3*i+1,3*i+2);
  if(indices.length>start){
    geo.addGroup(start,indices.length-start,list.length);
    list.push(base);
  }
  geo.setIndex(indices);geo.setAttribute('uv',new T.BufferAttribute(coords,2));
  return list;
}
