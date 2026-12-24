import * as T from 'three';
import {meadowTexture} from './meadow.js';
import {moatTexture} from './moat.js';
import {surveySurfaceMaterial} from './survey-surfaces.js';
import {schoolTexture} from './school-appearance.js';
import {createStreetSurfaceMaterial} from './street-surfaces.js';
import {marketChiselledStone,marketCoverMaterial} from './market-tower-road.js';
import {createPavingMaterial} from './paving.js';
import {westGroundHeight} from './west-terrain.js';

const materials=new Map();
function tileGrass(){
  // The original texture already contains the summer colour. Ignore the
  // flat colour used for distant tiles and tint this material once.
  const mat=new T.MeshStandardMaterial({map:meadowTexture(),side:T.DoubleSide,roughness:1});
  mat.userData.weatherPermeable=true;
  mat.userData.tileMeadow=true;
  return mat;
}
export function sharedFinish(key){
  if(!materials.has(key)){
    if(key==='road-verge'){
      const soil=createStreetSurfaceMaterial('road-earth');
      soil.vertexColors=true;soil.color.setRGB(2,2,2);
      materials.set(key,soil);
      return soil;
    }
    if(key==='verge-grass'){
      const blades=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1});
      blades.userData.tileParkTurf=true;
      materials.set(key,blades);
      return blades;
    }
    if(key==='track-lane'||key==='track-infield'){
      const mat=sharedFinish('village-track').clone();
      mat.polygonOffset=true;
      mat.polygonOffsetUnits=key==='track-lane'?-3:-6;
      materials.set(key,mat);
      return mat;
    }
    const mat=key==='market-stone'?marketChiselledStone():
      key==='market-cover'?marketCoverMaterial():
      key==='survey-alley'?surveySurfaceMaterial('asphalt'):
      key==='village-track'?surveySurfaceMaterial('ground'):
      key==='village-paving'?surveySurfaceMaterial('paving'):
      key==='regional-green'?surveySurfaceMaterial('regional-green'):
      key==='park-turf'?new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}):
      key==='moat-turf'?surveySurfaceMaterial('grass',moatTexture):
      key==='meadow'?tileGrass():key==='survey-field'?surveySurfaceMaterial('field'):key==='parkPond'?
      new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-.25,polygonOffsetUnits:-2}):
      key.startsWith('surface-')?
      new T.MeshLambertMaterial({vertexColors:true,map:schoolTexture(key.slice(8)),side:T.DoubleSide}):
      key==='street'||key==='yard'?createPavingMaterial(key):createStreetSurfaceMaterial(key);
    if(key==='moat-turf')mat.userData.moatTurf=true;
    if(key==='park-turf')mat.userData.tileParkTurf=true;
    if(key==='village-paving')mat.userData.villagePaving=true;
    if(key==='survey-alley')mat.userData.surveyAlley=true;
    if(key==='village-track')mat.userData.villageTrack=true;
    materials.set(key,mat);
  }
  return materials.get(key);
}

// The original ground spans many tiles. Where a triangle's centre falls
// outside the loaded range, keep its meadow pattern continuous in world UVs.
// Do not share depth flags with the visible surface or cover a road or yard.
export function createMeadowUnderlay(){
  const geometry=new T.PlaneGeometry(30000,24000);
  const {position,uv}=geometry.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/320,-position.getY(i)/320);
  const material=sharedFinish('meadow').clone();
  material.depthTest=false;
  material.depthWrite=false;
  material.side=T.FrontSide;
  const base=new T.Mesh(geometry,material);
  base.renderOrder=-90;
  base.rotation.x=-Math.PI/2;
  base.position.y=-.04;
  return base;
}

// Keep one shared material per surface. Reindex near triangles for batching
// without changing their positions, winding, authored UVs or base tint.
export function applyFinishes(geo,base,finishes,uv){
  if(!finishes)return base;
  // The surveyed track has three surfaces just 15 mm apart. At distance
  // they share depth buffer values. Bias only their draw calls, retaining
  // the authored elevations and the same texture across tile boundaries.
  if(finishes['village-track']){
    const pos=geo.attributes.position,layers={};
    for(const face of finishes['village-track']){
      const i=face*3;
      const lift=Math.round(1000*(pos.getY(i)-westGroundHeight(pos.getX(i),pos.getZ(i))));
      const key=lift===75?'track-infield':lift===60?'track-lane':'village-track';
      (layers[key]??=[]).push(face);
    }
    finishes={...finishes};
    delete finishes['village-track'];
    Object.assign(finishes,layers);
  }
  const count=geo.attributes.position.count,used=new Uint8Array(count/3);
  const coords=new Float32Array(count*2),indices=[],list=[];
  for(const [key,faces] of Object.entries(finishes)){
    const start=indices.length,source=uv?.[key];
    const mat=sharedFinish(key);
    for(let i=0;i<faces.length;i++){
      const face=faces[i],offset=face*3;
      used[face]=1;
      indices.push(offset,offset+1,offset+2);
      if(source)for(let j=0;j<6;j++)coords[offset*2+j]=source[i*6+j]/1000;
      else if(key==='survey-field'||key==='survey-alley'||key==='meadow'||key==='moat-turf'||key==='regional-green'||key==='village-paving'||mat.userData.villageTrack){
        const scale=key==='meadow'?320:key==='moat-turf'?2:key==='village-paving'?2.4:5;
        for(let j=offset;j<offset+3;j++){
          coords[j*2]=geo.attributes.position.getX(j)/scale;
          coords[j*2+1]=geo.attributes.position.getZ(j)/scale;
        }
      }
    }
    geo.addGroup(start,indices.length-start,list.length);
    list.push(mat);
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
