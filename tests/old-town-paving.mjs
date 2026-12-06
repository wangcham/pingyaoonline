import assert from 'node:assert/strict';
import * as T from 'three';
import {createPavingMaterial} from '../dist/paving.js';

const street=createPavingMaterial(),yard=createPavingMaterial('yard');
assert.notEqual(street.customProgramCacheKey(),yard.customProgramCacheKey());
assert.notEqual(street.map.source,yard.map.source);
for(const [kind,mat,course,unit] of [['street',street,64,.4],['yard',yard,32,.16]]){
 const {map,bumpMap,roughnessMap}=mat;
 assert.equal(bumpMap,roughnessMap,'one packed surface texture per material');
 assert.notEqual(map,bumpMap,'height is independent of the stone colour');
 assert.equal(bumpMap.colorSpace,T.NoColorSpace);
 assert.equal(map.colorSpace,T.SRGBColorSpace);
 const {width,height,data}=map.image;
 assert.equal(mat.userData.pavingMetres[1]*course/height,unit);
 assert.equal(mat.userData.pavingMetres[0]*course*2/width,unit*2);
 for(const tex of [map,bumpMap]){
  assert(tex.generateMipmaps&&tex.minFilter===T.LinearMipmapLinearFilter);
  assert(tex.wrapS===T.RepeatWrapping&&tex.wrapT===T.RepeatWrapping);
  assert(tex.image.width===width&&tex.image.height===height);
 }
 const relief=bumpMap.image.data;
 let joints=0,faces=0,roughJoints=0,roughFaces=0;
 const seams=[];
 for(let y=0;y<height;y++){
  const cuts=[];
  for(let x=0;x<width;x++){
   const k=(y*width+x)*4;
   assert.equal(data[k+3],255,'no unpainted pixels at the repeat boundary');
   if(relief[k]<100){
    joints++;roughJoints+=relief[k+1];
    if(y%course===course/2)cuts.push(x);
   }
   if(relief[k]>200){faces++;roughFaces+=relief[k+1];}
  }
  if(y%course===course/2)seams.push(cuts);
 }
 assert(joints>width*height*.018&&faces>width*height*.6,'recessed joints and broad faces');
 assert(roughJoints/joints>roughFaces/faces+12,'wear polishes the face of each stone');
 for(let i=1;i<seams.length;i++){
  assert(seams[i].length>=6,'vertical joints survive the middle of a course');
  assert(!seams[i].some(p=>seams[i-1].includes(p)),'staggered rows');
 }
 const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
 mat.onBeforeCompile(shader);
 for(const uv of ['vMapUv','vBumpMapUv','vRoughnessMapUv'])assert(shader.vertexShader.includes(uv+'=pavingUV'));
 assert(shader.vertexShader.includes('instanceMatrix*pavingPoint'));
 assert(shader.fragmentShader.includes('pavementDust'));
 const second=createPavingMaterial(kind);
 assert.notEqual(second.map,map);
 assert.equal(second.map.source,map.source,'landmarks reuse the same generated image');
 assert.equal(second.bumpMap.source,bumpMap.source);
 map.dispose();bumpMap.dispose();mat.dispose();
 assert.equal(second.map.image.data,data);
 second.map.dispose();second.bumpMap.dispose();second.dispose();
 console.log(kind,width+'×'+height,'joint pixels',joints,'worn faces',faces);
}
