import * as T from 'three';
import {landscapeWalkingHeight} from './moat-terrain.js';
import {westGroundHeight} from './west-terrain.js';

export const sceneWeatherProfiles={
 clear:{fog:.00017,clouds:0,sun:1,ambient:1},
 rain:{fog:.0014,clouds:.76,sun:.52,ambient:.96,wet:true,particles:1,tint:'#8d9faf'},
 snow:{fog:.0020,clouds:.69,sun:.63,ambient:1.08,snow:true,particles:2,tint:'#cbd7df'},
 fog:{fog:.0054,clouds:.74,sun:.52,ambient:1,tint:'#ccd5d8'},
 storm:{fog:.0028,clouds:.93,sun:.36,ambient:.84,wet:true,particles:1,tint:'#62748a'},
};

function createWeatherParticles(){
 const geometry=new T.BufferGeometry();
 const count=1900,positions=new Float32Array(count*3);
 let seed=78221;
 for(let i=0;i<positions.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  positions[i]=seed/4294967296;
 }
 geometry.setAttribute('position',new T.BufferAttribute(positions,3));
 const material=new T.ShaderMaterial({
  uniforms:{clock:{value:0},cameraCenter:{value:new T.Vector3()},kind:{value:0},storm:{value:0},dark:{value:0}},
  transparent:true,depthWrite:false,
  vertexShader:`
    uniform float clock,kind,storm;
    uniform vec3 cameraCenter;
    varying float particleOpacity;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main(){
      bool frozen=kind>1.5;
      float speed=frozen?(.9+position.x*1.9):(19.0+storm*10.0+position.x*13.0);
      vec3 p=vec3(fract(position.x+clock*(frozen?.033:.018+storm*.10)),
        fract(position.y-clock*speed/38.0),
        fract(position.z+clock*(frozen?.012:.019)));
      p=(p-.5)*vec3(49.0,38.0,49.0)+cameraCenter;
      if(frozen)p.x+=sin(clock*2.3+position.y*20.0)*1.15;
      vec4 mv=modelViewMatrix*vec4(p,1.0);
      gl_Position=projectionMatrix*mv;
      #include <logdepthbuf_vertex>
      float distance=max(1.0,-mv.z);
      gl_PointSize=clamp((frozen?68.0+position.z*70.0:225.0)/distance,1.0,frozen?13.0:25.0);
      particleOpacity=(1.0-smoothstep(22.0,37.0,distance))*smoothstep(.55,2.5,distance);
    }`,
  fragmentShader:`
    uniform float kind,storm,dark;
    varying float particleOpacity;
    #include <logdepthbuf_pars_fragment>
    void main(){
      vec2 p=gl_PointCoord-.5;
      float alpha;
      if(kind>1.5){
        alpha=(1.0-smoothstep(.19,.49,length(p)))*.87;
      }else{
        float diagonal=p.x+(storm*.43+.19)*p.y;
        alpha=(1.0-smoothstep(.012,.078,abs(diagonal)))*(1.0-smoothstep(.25,.5,abs(p.y)))*.52;
      }
      gl_FragColor=vec4(mix(vec3(.86,.94,1.0),vec3(.50,.65,.82),dark*.56),alpha*particleOpacity);
      #include <logdepthbuf_fragment>
      #include <colorspace_fragment>
    }`,
 });
 const particles=new T.Points(geometry,material);
 particles.name='雨滴与雪花';particles.visible=false;particles.frustumCulled=false;particles.renderOrder=6;
 return particles;
}

function createStormBolt(){
 const points=[[3,42,-4],[-2,29,0],[1,26,0],[-3.5,17,1],[-2,13,1],[-7,2,2]],positions=[];
 for(let i=1;i<points.length;i++)positions.push(...points[i-1],...points[i]);
 positions.push(...points[1],-8,24,1,-8,24,1,-10,18,2,...points[3],2,11,1.4);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 const bolt=new T.LineSegments(geometry,new T.LineBasicMaterial({color:'#e4f0ff',depthTest:false,transparent:true}));
 bolt.name='雷暴闪电';bolt.visible=false;bolt.renderOrder=5;
 return bolt;
}

function weatherShader(shader,uniforms,kind){
 Object.assign(shader.uniforms,uniforms);
 shader.vertexShader=shader.vertexShader
  .replace('#include <common>','#include <common>\nvarying vec3 weatherWorld;')
  .replace('#include <project_vertex>',`#include <project_vertex>
    vec4 weatherPoint=vec4(transformed,1.0);
    #ifdef USE_INSTANCING
      weatherPoint=instanceMatrix*weatherPoint;
    #endif
    weatherWorld=(modelMatrix*weatherPoint).xyz;`);
 shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 weatherWorld;
   uniform float weatherPlane,weatherReady,weatherClock;
   uniform sampler2D weatherReflection;
   uniform mat4 weatherProjection;
   float weatherNoise(vec2 p){
     return sin(p.x*.72+sin(p.y*.82)*1.7)*.48+sin(p.y*.44-p.x*.32)*.52;
   }`);
 const coat=kind==='snow'?`
   float weatherSnowEdge=weatherNoise(weatherWorld.xz*1.65)*.105;
   float weatherCover=smoothstep(.34+weatherSnowEdge,.70+weatherSnowEdge,weatherUp);
   float weatherGrain=weatherNoise(weatherWorld.xz*8.0)*.021;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.90,.96)+weatherGrain,weatherCover*.95);
   roughnessFactor=mix(roughnessFactor,.92,weatherCover);
 `:`
   float nearSurface=1.0-smoothstep(.7,2.4,abs(weatherWorld.y-weatherPlane));
   float horizontal=smoothstep(.68,.95,weatherUp)*nearSurface;
   float puddle=smoothstep(-.48,.29,weatherNoise(weatherWorld.xz*.41))*horizontal;
   diffuseColor.rgb*=1.0-horizontal*.32;
   roughnessFactor=mix(roughnessFactor,.23,horizontal*.77);
   if(weatherReady>.5&&puddle>.02){
     vec4 reflected=weatherProjection*vec4(weatherWorld.x,weatherPlane,weatherWorld.z,1.0);
     vec2 uv=reflected.xy/max(reflected.w,.001)*.5+.5;
     vec2 ripple=vec2(sin(weatherWorld.x*4.3+weatherClock*6.0),cos(weatherWorld.z*5.1+weatherClock*7.0))*.0017;
     vec2 edge=smoothstep(vec2(0),vec2(.026),uv)*smoothstep(vec2(0),vec2(.026),1.0-uv);
     float grazing=1.0-abs(dot(normal,normalize(vViewPosition)));
     if(reflected.w>0.0)diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(weatherReflection,uv+ripple).rgb,
       puddle*edge.x*edge.y*(.53+grazing*.35));
   }
 `;
 shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   float weatherUp=dot(normal,mat3(viewMatrix)*vec3(0.0,1.0,0.0));
   ${coat}`);
}

export function createCityWeather(scene,renderer,camera){
 const root=new T.Group();root.name='天气效果';scene.add(root);
 const particles=createWeatherParticles(),bolt=createStormBolt();root.add(particles,bolt);
 const weatherUniforms={
  weatherPlane:{value:0},weatherReady:{value:0},weatherClock:{value:0},
  weatherReflection:{value:null},weatherProjection:{value:new T.Matrix4()},
 };
 const materials=new WeakMap(),mirror=new T.PerspectiveCamera(),viewDir=new T.Vector3();
 const lookTarget=new T.Vector3(),plane=new T.Plane(new T.Vector3(0,1,0)),clip=new T.Vector4(),q=new T.Vector4();
 let profile=sceneWeatherProfiles.clear,mode='clear',target,activeCoat='',lastReflection=-Infinity,reflectionKey='';
 function refresh(force=false){
  if(!activeCoat&&!force)return;
  scene.traverse(o=>{
   if(!o.isMesh||o.name==='连续护城河水面'||o.name.includes('水面'))return;
   for(const mat of Array.isArray(o.material)?o.material:[o.material]){
    if(!mat?.isMeshStandardMaterial||mat.transparent)continue;
    if(!materials.has(mat)){
     if(!activeCoat)continue;
     materials.set(mat,{compile:mat.onBeforeCompile,key:mat.customProgramCacheKey,keyValue:mat.customProgramCacheKey(),coat:''});
    }
    const saved=materials.get(mat);
    if(saved.coat===activeCoat)continue;
    saved.coat=activeCoat;
    const coat=activeCoat;
    mat.onBeforeCompile=coat?function(shader,renderer){saved.compile.call(this,shader,renderer);weatherShader(shader,weatherUniforms,coat);}:saved.compile;
    mat.customProgramCacheKey=coat?()=>`${saved.keyValue}:pingyao-weather:${coat}`:saved.key;
    mat.needsUpdate=true;
   }
  });
 }
 function invalidate(){reflectionKey='';}
 function setMode(value){
  if(!Object.hasOwn(sceneWeatherProfiles,value)||value===mode)return;
  mode=value;profile=sceneWeatherProfiles[value];root.userData.mode=value;
  activeCoat=profile.snow?'snow':profile.wet?'wet':'';
  weatherUniforms.weatherReady.value=0;
  particles.material.uniforms.kind.value=profile.particles??0;
  particles.material.uniforms.storm.value=mode==='storm'?1:0;
  refresh(true);invalidate();
 }
 function reflectWeather(now,ground){
  if(!renderer.getRenderTarget||camera.position.y-ground>34||camera.position.y-ground<.35){weatherUniforms.weatherReady.value=0;return;}
  const key=camera.position.toArray().map(n=>n.toFixed(1)).join(',')+'|'+camera.quaternion.toArray().map(n=>n.toFixed(3)).join(',');
  if(key===reflectionKey||now-lastReflection<145)return;
  lastReflection=now;reflectionKey=key;
  target??=new T.WebGLRenderTarget(320,185,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  weatherUniforms.weatherPlane.value=ground;
  camera.updateMatrixWorld();
  camera.getWorldDirection(viewDir);lookTarget.copy(camera.position).add(viewDir);
  mirror.position.copy(camera.position);mirror.position.y=2*ground-camera.position.y;
  lookTarget.y=2*ground-lookTarget.y;
  mirror.up.copy(camera.up).applyQuaternion(camera.quaternion);mirror.up.y*=-1;
  mirror.lookAt(lookTarget);
  mirror.near=camera.near;mirror.far=190;mirror.fov=camera.fov;mirror.aspect=camera.aspect;
  mirror.updateProjectionMatrix();mirror.updateMatrixWorld();
  weatherUniforms.weatherProjection.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
  plane.set(new T.Vector3(0,1,0),-ground+.04).applyMatrix4(mirror.matrixWorldInverse);
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  const projection=mirror.projectionMatrix.elements;
  q.set((Math.sign(clip.x)+projection[8])/projection[0],(Math.sign(clip.y)+projection[9])/projection[5],-1,(1+projection[10])/projection[14]);
  const denominator=clip.dot(q);
  if(Math.abs(denominator)<1e-5){weatherUniforms.weatherReady.value=0;return;}
  clip.multiplyScalar(2/denominator);
  projection[2]=clip.x;projection[6]=clip.y;projection[10]=clip.z+1;projection[14]=clip.w;
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
  const previous=renderer.getRenderTarget(),shadowUpdate=renderer.shadowMap.needsUpdate,visible=particles.visible,boltVisible=bolt.visible;
  particles.visible=false;bolt.visible=false;weatherUniforms.weatherReady.value=0;
  weatherUniforms.weatherReflection.value=null;
  renderer.shadowMap.needsUpdate=false;
  try{
   renderer.setRenderTarget(target);renderer.render(scene,mirror);
  }finally{
   renderer.setRenderTarget(previous);
   renderer.shadowMap.needsUpdate=shadowUpdate;
   particles.visible=visible;bolt.visible=boltVisible;
   weatherUniforms.weatherReflection.value=target.texture;
  }
  weatherUniforms.weatherReady.value=1;
 }
 function flash(now){
   if(mode!=='storm')return 0;
   const time=now%9250;
   return time>=5150&&time<5510?Math.max(0,1-Math.abs(time-5240)/95)*2.2+Math.max(0,1-Math.abs(time-5440)/75)*1.1:0;
 }
 root.userData.mode=mode;
 return {root,setMode,refresh,invalidate,flash,get profile(){return profile;},
  update(now,night){
   const ground=landscapeWalkingHeight(camera.position.x,camera.position.z);
   particles.visible=Boolean(profile.particles)&&camera.position.y-ground<150;
   if(particles.visible){
    const uniforms=particles.material.uniforms;
    uniforms.clock.value=now*.001;uniforms.cameraCenter.value.copy(camera.position);uniforms.dark.value=Number(night);
   }
   const pulse=flash(now);bolt.visible=pulse>.1&&camera.position.y-ground<100;
   if(bolt.visible){
    camera.getWorldDirection(viewDir);viewDir.y=0;viewDir.normalize();
    bolt.position.copy(camera.position).addScaledVector(viewDir,115);
    bolt.position.y=Math.max(ground,camera.position.y-6);
    bolt.rotation.y=Math.atan2(-viewDir.x,-viewDir.z);
    bolt.material.opacity=Math.min(1,pulse);
   }
   if(profile.wet){
    weatherUniforms.weatherClock.value=now*.001;
    // Reflect at street level so a recessed moat bank cannot move nearby paving
    // outside the wet surface band.
    reflectWeather(now,westGroundHeight(camera.position.x,camera.position.z)+.18);
   }
  },
 };
}
