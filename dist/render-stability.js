import * as T from 'three';

// Start linking the shared building and lighting programs while the CPU is
// still preparing street traffic, hit testing and the avatar. Never reparent
// a live mesh or allocate a second copy of its geometry or instance data.
export function warmStreetPrograms(renderer,scene,camera){
  if(!renderer.compile||!renderer.extensions?.has('KHR_parallel_shader_compile'))return 0;
  const samples=new T.Group(),seen=new Set();
  scene.traverseVisible(object=>{
    if(!object.isMesh||object.isSkinnedMesh||object.morphTargetInfluences)return;
    const {material,geometry}=object;
    if(!material?.visible||Array.isArray(material))return;
    if(!material.isMeshStandardMaterial&&!material.isMeshLambertMaterial&&!material.isMeshPhongMaterial)return;
    const key=[material.type,material.customProgramCacheKey(),material.side,material.vertexColors,
      !!geometry.attributes.color,!!object.isInstancedMesh,!!object.instanceColor,material.flatShading,
      !!material.map,!!material.emissiveMap,!!material.bumpMap,!!material.normalMap,
      !!material.alphaTest,material.fog,material.transparent,material.forceSinglePass].join('|');
    if(seen.has(key))return;
    seen.add(key);
    const sample=object.isInstancedMesh?new T.InstancedMesh(geometry,material,0):new T.Mesh(geometry,material);
    if(object.instanceColor)sample.instanceColor=object.instanceColor;
    samples.add(sample);
  });
  if(samples.children.length)renderer.compile(samples,camera,scene);
  return samples.children.length;
}

// r180 calls this option "reversedDepthBuffer". Never enable both depth modes.
export function stableDepthOptions(context) {
  // Reversing a 24-bit integer buffer alone does not give floating-point precision.
  const reversed=Boolean(context?.getExtension('EXT_clip_control'))
    && context.getParameter(context.DEPTH_BITS)>=32;
  return {reversedDepthBuffer:reversed,logarithmicDepthBuffer:!reversed};
}

export function stableDetailVisibility(visible,distance,enter,leave) {
  return visible?distance<leave:distance<enter;
}

// Keep original illuminated geometry in the normal camera frustum all
// night. Track the daylight distance state separately so a stationary
// sunrise restores the same detail even inside the hysteresis band.
export function createLitDetailVisibility(meshes,enter,leave){
  const center=new T.Vector3();
  const entries=meshes.map(mesh=>({mesh,near:mesh.visible,lit:false}));
  const emits=mat=>mat?.emissiveIntensity>0&&mat.emissive&&
    (mat.emissive.r>0||mat.emissive.g>0||mat.emissive.b>0);
  function syncLights(night){
    for(const item of entries){
      const {mesh}=item,m=mesh.material;
      item.lit=!!(night&&(Array.isArray(m)?m.some(emits):emits(m)));
      mesh.visible=item.near||item.lit;
    }
  }
  function update(camera){
    let changed=false;
    for(const item of entries){
      const {mesh}=item;
      const sphere=mesh.isInstancedMesh?mesh.boundingSphere:mesh.geometry.boundingSphere;
      center.copy(sphere.center).applyMatrix4(mesh.matrixWorld);
      item.near=stableDetailVisibility(item.near,camera.position.distanceTo(center)-sphere.radius,enter,leave);
      const visible=item.near||item.lit;
      if(mesh.visible!==visible){mesh.visible=visible;changed=true;}
    }
    return changed;
  }
  return {syncLights,update};
}

export function adaptiveRenderScale(maximum,onChange,{minimumRatio=.7}={}){
  const minimum=Math.min(minimumRatio,maximum);
  let ratio=maximum,slow=0,fast=0;
  return milliseconds=>{
    if(milliseconds<=0||milliseconds>=1000){slow=0;fast=0;return;}
    slow=milliseconds>26?slow+1:Math.max(0,slow-1);
    fast=milliseconds<18?fast+1:0;
    const next=slow>=12?Math.max(minimum,ratio-.15):fast>=100?Math.min(maximum,ratio+.10):ratio;
    if(next===ratio)return;
    ratio=next;slow=0;fast=0;onChange(ratio);
  };
}

// Under sustained GPU load, spend the distance budget on street level.
// Interpolate inverse depth so haze changes smoothly, with full range aloft.
export function adaptiveStreetRange(camera,sky,fog){
  const full=camera.far,minimum=1350;
  let slow=0,fast=0,pressure=0;
  return (ms,baseFog,active=true)=>{
    const altitude=Math.max(0,Math.min(1,(camera.position.y-15)/135));
    if(!active){
      pressure=slow=fast=0;
    }else if(ms<=0||ms>=1000||altitude===1){
      slow=fast=0;
    }else{
      slow=ms>32?Math.min(slow+1,24):Math.max(0,slow-2);
      fast=ms<21?Math.min(fast+1,90):0;
      if(slow===24)pressure=Math.min(1,pressure+1/48);
      if(fast===90)pressure=Math.max(0,pressure-1/150);
    }
    const strength=pressure*(1-altitude*altitude*(3-2*altitude));
    const far=strength===0?full:1/(1/full+strength*(1/minimum-1/full));
    // Match the background before the clip plane; never thin natural fog.
    fog.density=Math.max(baseFog,1.9/far);
    if(camera.far===far)return;
    camera.far=far;
    camera.updateProjectionMatrix();
    sky.scale.setScalar(far/full);
  };
}
