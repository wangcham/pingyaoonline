import * as T from 'three';
import {weatherQuality,weatherParticleCount} from './weather-quality.js';
import {landscapeWalkingHeight} from './moat-terrain.js';
import {westGroundHeight} from './west-terrain.js';

export const sceneWeatherProfiles={
 cloudy:{fog:.00017,clouds:.72,tint:'#8995a4',ambient:1.08,sun:.52},
 clear:{fog:.00017,clouds:0,sun:1,ambient:1},
 rain:{fog:.0014,clouds:.76,sun:.25,ambient:1.02,wet:true,particles:1,tint:'#8d9faf'},
 snow:{fog:.0020,clouds:.69,sun:.63,ambient:1.08,snow:true,particles:2,tint:'#cbd7df'},
 fog:{fog:.0054,clouds:.74,sun:.52,ambient:1,tint:'#ccd5d8'},
 storm:{fog:.0028,clouds:.93,sun:.18,ambient:.88,wet:true,particles:1,tint:'#62748a'},
};

function createWeatherParticles(){
 const geometry=new T.BufferGeometry(),count=3200,positions=new Float32Array(count*3);
 let seed=78221;
 for(let i=0;i<positions.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;positions[i]=seed/4294967296;
 }
 geometry.setAttribute('position',new T.BufferAttribute(positions,3));geometry.setDrawRange(0,0);
 const material=new T.ShaderMaterial({
  uniforms:{clock:{value:0},cameraCenter:{value:new T.Vector3()},groundHeight:{value:0},viewportHeight:{value:720},kind:{value:0},storm:{value:0},dark:{value:0}},
  transparent:true,depthWrite:false,
  vertexShader:`
    uniform float clock,kind,storm,groundHeight,viewportHeight;
    uniform vec3 cameraCenter;
    varying float particleOpacity,spriteSize,flakeAngle;
    varying vec2 rainDirection;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main(){
      bool frozen=kind>1.5;
      float speed=frozen?(.55+position.x*1.05):(17.0+storm*9.0+position.x*12.0);
      vec3 velocity=vec3(frozen?.65:2.4+storm*5.5,-speed,frozen?.22:.8);
      vec3 volume=vec3(42.0,30.0,42.0),center=cameraCenter+vec3(0.0,7.0,0.0);
      // World-anchored recycling keeps flakes falling in place as the viewer walks.
      vec3 motion=velocity*clock;
      if(frozen)motion+=vec3(sin(clock*.85+position.y*31.0)*.8,0.0,cos(clock*.6+position.x*29.0)*.55);
      vec3 p=mod(position*volume+motion-center+volume*.5,volume)-volume*.5+center;
      vec4 mv=modelViewMatrix*vec4(p,1.0);
      gl_Position=projectionMatrix*mv;
      #include <logdepthbuf_vertex>
      float distance=max(1.0,-mv.z),focal=viewportHeight*projectionMatrix[1][1]*.5;
      float diameter=frozen?(.065+position.z*.12):(.25+position.z*.25+storm*.14);
      spriteSize=clamp(diameter*focal/distance,1.4,frozen?19.0:38.0);
      gl_PointSize=spriteSize;
      vec2 fall=(viewMatrix*vec4(velocity,0.0)).xy;
      rainDirection=length(fall)>.01?normalize(fall):vec2(0.0,-1.0);
      flakeAngle=position.y*31.4+clock*(position.z-.5)*1.5;
      particleOpacity=(1.0-smoothstep(17.0,29.0,distance))*smoothstep(.7,2.0,distance)
        *smoothstep(groundHeight+.04,groundHeight+.45,p.y);
    }`,
  fragmentShader:`
    uniform float kind,storm,dark;
    varying float particleOpacity,spriteSize,flakeAngle;
    varying vec2 rainDirection;
    #include <logdepthbuf_pars_fragment>
    float segmentDistance(vec2 p,vec2 a,vec2 b){
      vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.0,1.0));
    }
    void main(){
      if(particleOpacity<=.001)discard;
      vec2 p=vec2(gl_PointCoord.x-.5,.5-gl_PointCoord.y);
      float alpha;
      if(kind>1.5){
        float radius=length(p),soft=1.0-smoothstep(.12,.48,radius);
        if(spriteSize>4.0){
          // Six branched arms for nearby flakes; distant flakes remain soft specks.
          float angle=abs(mod(atan(p.y,p.x)+flakeAngle+.523599,1.047198)-.523599);
          vec2 folded=vec2(sin(angle),cos(angle))*radius;
          float shape=min(segmentDistance(folded,vec2(0),vec2(0,.44)),
            min(segmentDistance(folded,vec2(0,.16),vec2(.105,.28)),segmentDistance(folded,vec2(0,.28),vec2(.085,.39))));
          float flake=1.0-smoothstep(.018,.018+.8/spriteSize,shape);
          alpha=mix(soft,flake,smoothstep(4.0,9.0,spriteSize))*.94;
        }else alpha=soft*.94;
      }else{
        float along=dot(p,rainDirection),across=abs(dot(p,vec2(-rainDirection.y,rainDirection.x)));
        float width=.45/spriteSize;
        alpha=(1.0-smoothstep(width,width+1.0/spriteSize,across))
          *(1.0-smoothstep(.28,.49,abs(along)))*(.58+storm*.12);
      }
      alpha*=particleOpacity;if(alpha<.015)discard;
      vec3 color=kind>1.5?mix(vec3(.98,.99,1.0),vec3(.74,.83,.97),dark*.45)
        :mix(vec3(.72,.86,.97),vec3(.62,.77,.94),dark*.45);
      gl_FragColor=vec4(color,alpha);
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

function weatherShader(shader,uniforms,kind,permeable=false,street=false){
 // Some brick materials delegate to another weather-coated material.
 if(shader.uniforms.weatherClock)return;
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
   }
   float weatherPuddleMask(vec2 p){
     // Warp multiple scales so patches have irregular shores, not tiled circles.
     vec2 q=p*.93+vec2(weatherNoise(p*.37),weatherNoise(p.yx*.29))*.65;
     float basin=weatherNoise(q)*.8+weatherNoise(p*3.1)*.2;
     return smoothstep(.46,.66,basin);
   }
   vec2 weatherWaterSlope(vec2 p,float time){
     // Slow wind-driven ripples, plus independently seeded expanding rain rings.
     vec2 slope=vec2(cos(dot(p,vec2(2.7,1.3))-time*1.1),
       sin(dot(p,vec2(-1.6,3.1))+time*.83))*.018;
     vec2 grid=p*1.45,base=floor(grid-.5);
     for(int y=0;y<2;y++)for(int x=0;x<2;x++){
       vec2 cell=base+vec2(float(x),float(y));
       float seed=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
       vec2 delta=grid-(cell+.5+vec2(sin(seed*63.0),cos(seed*49.0))*.14);
       float distance=length(delta),age=fract(time*.86+seed);
       float ring=distance-age*.44;
       float envelope=exp(-abs(ring)*42.0)*(1.0-age)*(1.0-age)*smoothstep(0.0,.08,age);
       slope+=delta/max(distance,.015)*cos(ring*85.0)*envelope*.13;
     }
     return slope;
   }`);
 const coat=kind==='snow'?`
   if(weatherUp>.23){
   float weatherSnowEdge=weatherNoise(weatherWorld.xz*1.65)*.105;
   float weatherCover=smoothstep(.34+weatherSnowEdge,.70+weatherSnowEdge,weatherUp);
   // Traffic and clearing break up the snow on mapped roads. Keep the
   // original asphalt, paving and crossings legible against the snowy verge.
   ${street?'weatherCover*=.21+.105*weatherNoise(weatherWorld.xz*.54)+.04*weatherNoise(weatherWorld.xz*3.0);':''}
   float weatherGrain=weatherNoise(weatherWorld.xz*8.0)*.021;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.90,.96)+weatherGrain,weatherCover*.95);
   roughnessFactor=mix(roughnessFactor,.92,weatherCover);
   }
 `:`
   float weatherPuddle=0.0;
   vec2 weatherRipple=vec2(0.0);
   if(weatherUp>.8&&abs(weatherWorld.y-weatherPlane)<.9){
   float nearSurface=1.0-smoothstep(.35,.9,abs(weatherWorld.y-weatherPlane));
   float horizontal=smoothstep(.8,.98,weatherUp)*nearSurface;
   // Only isolated low patches collect water; most paving stays wet but legible.
   weatherPuddle=weatherPuddleMask(weatherWorld.xz)*horizontal*${permeable?'0.0':'1.0'};
   diffuseColor.rgb*=1.0-horizontal*.12-weatherPuddle*.08;
   roughnessFactor=mix(roughnessFactor,.62,horizontal*.55);
   roughnessFactor=mix(roughnessFactor,.16,weatherPuddle);
   if(weatherPuddle>.01){
     float detail=1.0-smoothstep(18.0,55.0,length(vViewPosition));
     weatherRipple=weatherWaterSlope(weatherWorld.xz,weatherClock)*detail;
     normal=normalize(normal+mat3(viewMatrix)*vec3(weatherRipple.x,0.0,weatherRipple.y)*weatherPuddle);
   }
   }
 `;
 shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   float weatherUp=dot(normal,mat3(viewMatrix)*vec3(0.0,1.0,0.0));
   ${coat}`);
 if(kind==='wet')shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   // Compose reflected radiance after lighting, rather than lighting it twice.
   if(weatherReady>.5&&weatherPuddle>.02){
     vec4 reflected=weatherProjection*vec4(weatherWorld.x,weatherPlane,weatherWorld.z,1.0);
     vec2 uv=reflected.xy/max(reflected.w,.001)*.5+.5;
     vec2 edge=smoothstep(vec2(0),vec2(.026),uv)*smoothstep(vec2(0),vec2(.026),1.0-uv);
     float grazing=1.0-clamp(abs(dot(normal,normalize(vViewPosition))),0.0,1.0);
     float fresnel=.055+.72*pow(grazing,3.0);
     if(reflected.w>0.0)outgoingLight=mix(outgoingLight,texture2D(weatherReflection,clamp(uv+weatherRipple*.035,vec2(.001),vec2(.999))).rgb,
       weatherPuddle*edge.x*edge.y*fresnel);
   }
   #include <opaque_fragment>`);
}

export function createCityWeather(scene,renderer,camera){
 const root=new T.Group();root.name='天气效果';scene.add(root);
 const particles=createWeatherParticles(),bolt=createStormBolt();root.add(particles,bolt);
 const weatherUniforms={
  weatherPlane:{value:0},weatherReady:{value:0},weatherClock:{value:0},
  weatherReflection:{value:null},weatherProjection:{value:new T.Matrix4()},
 };
 // The distant base and its illuminated variant can both be unloaded during a weather change.
 const snowUniforms=new Set();
 const materials=new WeakMap(),mirror=new T.PerspectiveCamera(),viewDir=new T.Vector3();
 const lookTarget=new T.Vector3(),plane=new T.Plane(new T.Vector3(0,1,0)),clip=new T.Vector4(),q=new T.Vector4();
 let profile=sceneWeatherProfiles.clear,mode='clear',target,activeCoat='',lastReflection=-Infinity,reflectionDirty=true;
 let budget=weatherQuality(),particleClock=0,lastParticleFrame=null;
 let scaleLimit=1,level=2,slow=0,fast=0;
 // The map can already be at its minimum pixel ratio. Scale only effects here.
 function adaptEffects(ms){
  if(ms<=0||ms>500){slow=fast=0;return;}
  slow=ms>28?slow+1:Math.max(0,slow-1);
  fast=ms<20?fast+1:0;
  if(slow>=12&&level>0){level--;slow=fast=0;applyBudget();}
  else if(fast>=120&&level<2){level++;slow=fast=0;applyBudget();}
 }
 const reflectionPosition=new T.Vector3(Infinity,Infinity,Infinity),reflectionRotation=new T.Quaternion();
 let reflectionAspect=0,reflectionFov=0;
 function refresh(force=false){
  if(!activeCoat&&!force)return;
  const visited=new Set();let changed=false;
  scene.traverse(o=>{
   if(!o.isMesh||o.name==='连续护城河水面'||o.name.includes('水面'))return;
   for(const mat of Array.isArray(o.material)?o.material:[o.material]){
    if(mat?.userData.tileSnow){
     snowUniforms.add(mat.userData.tileSnow);
     mat.userData.tileSnow.value=Number(activeCoat==='snow');
     continue;
    }
    if(!mat?.isMeshStandardMaterial||mat.transparent||mat.userData.playerSkin||mat.userData.windowBrightness!==undefined||visited.has(mat))continue;
    visited.add(mat);
    if(!materials.has(mat)){
     if(!activeCoat)continue;
     materials.set(mat,{compile:mat.onBeforeCompile,key:mat.customProgramCacheKey,keyValue:mat.customProgramCacheKey(),coat:''});
    }
    const saved=materials.get(mat);
    // Leave the original centre and lane paint visible, as in the streamed scene.
    const mark=o.userData.roadSurface;
    const coat=activeCoat==='snow'&&(mark==='center-paint'||mark==='lane-paint')?'':activeCoat;
    if(saved.coat===coat)continue;
    saved.coat=coat;changed=true;
    const permeable=mat.userData.weatherPermeable===true;
    const street=coat==='snow'&&!!mat.userData.streetFinish;
    mat.onBeforeCompile=coat?function(shader,renderer){saved.compile.call(this,shader,renderer);weatherShader(shader,weatherUniforms,coat,permeable,street);}:saved.compile;
    mat.customProgramCacheKey=coat?()=>`${saved.keyValue}:pingyao-weather:${coat}:${permeable}:${street}`:saved.key;
    mat.needsUpdate=true;
   }
  });
  if(changed)invalidate();
 }
 function invalidate(){reflectionDirty=true;}
 function setQuality(scale){scaleLimit=scale;applyBudget();}
 function applyBudget(){
  const next=weatherQuality(Math.min(scaleLimit,level===2?1:level===1?.85:.7));if(next.level===budget.level)return;budget=next;
  particles.geometry.setDrawRange(0,weatherParticleCount(mode,budget));
  root.userData.quality=budget.level;root.userData.particleCount=particles.geometry.drawRange.count;
  weatherUniforms.weatherReady.value=0;invalidate();
 }
 function setMode(value){
  if(!Object.hasOwn(sceneWeatherProfiles,value)||value===mode)return;
  mode=value;profile=sceneWeatherProfiles[value];root.userData.mode=value;
  activeCoat=profile.snow?'snow':profile.wet?'wet':'';
  for(const uniform of snowUniforms)uniform.value=Number(activeCoat==='snow');
  weatherUniforms.weatherReady.value=0;
  particles.material.uniforms.kind.value=profile.particles??0;
  particles.material.uniforms.storm.value=mode==='storm'?1:0;
  particles.geometry.setDrawRange(0,weatherParticleCount(mode,budget));
  particles.visible=Boolean(profile.particles);
  root.userData.particleCount=particles.geometry.drawRange.count;
  refresh(true);invalidate();
 }
 function reflectWeather(now,ground){
  weatherUniforms.weatherPlane.value=ground;
  if(!budget.reflectionSize||!renderer.getRenderTarget||camera.position.y-ground>24||camera.position.y-ground<.35){weatherUniforms.weatherReady.value=0;reflectionDirty=true;return;}
  const moved=camera.position.distanceToSquared(reflectionPosition)>.0225
    ||Math.abs(camera.quaternion.dot(reflectionRotation))<.99998
    ||camera.aspect!==reflectionAspect||camera.fov!==reflectionFov;
  if(!reflectionDirty&&(!moved||now-lastReflection<budget.reflectionInterval))return;
  lastReflection=now;
  // Bound the longest side even in portrait orientation.
  const width=Math.max(96,Math.round(budget.reflectionSize*Math.min(1,camera.aspect)));
  const height=Math.max(96,Math.round(budget.reflectionSize/Math.max(1,camera.aspect)));
  target??=new T.WebGLRenderTarget(width,height,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  if(target.width!==width||target.height!==height)target.setSize(width,height);
  weatherUniforms.weatherPlane.value=ground;
  camera.updateMatrixWorld();
  camera.getWorldDirection(viewDir);lookTarget.copy(camera.position).add(viewDir);
  mirror.position.copy(camera.position);mirror.position.y=2*ground-camera.position.y;
  lookTarget.y=2*ground-lookTarget.y;
  mirror.up.copy(camera.up).applyQuaternion(camera.quaternion);mirror.up.y*=-1;
  mirror.lookAt(lookTarget);
  mirror.near=camera.near;mirror.far=130;mirror.fov=camera.fov;mirror.aspect=camera.aspect;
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
  const previous=renderer.getRenderTarget(),shadowUpdate=renderer.shadowMap.needsUpdate,visible=root.visible;
  root.visible=false;weatherUniforms.weatherReady.value=0;
  weatherUniforms.weatherReflection.value=null;
  renderer.shadowMap.needsUpdate=false;
  try{
   renderer.setRenderTarget(target);renderer.render(scene,mirror);
  }finally{
   renderer.setRenderTarget(previous);
   renderer.shadowMap.needsUpdate=shadowUpdate;
   root.visible=visible;
   weatherUniforms.weatherReflection.value=target.texture;
  }
  weatherUniforms.weatherReady.value=1;reflectionDirty=false;
  reflectionPosition.copy(camera.position);reflectionRotation.copy(camera.quaternion);
  reflectionAspect=camera.aspect;reflectionFov=camera.fov;root.userData.reflectionPasses++;
 }
 function flash(now){
   if(mode!=='storm')return 0;
   const time=now%9250;
   return time>=5150&&time<5510?Math.max(0,1-Math.abs(time-5240)/95)*2.2+Math.max(0,1-Math.abs(time-5440)/75)*1.1:0;
 }
 Object.assign(root.userData,{mode,quality:budget.level,particleCount:0,reflectionPasses:0});
 return {root,setMode,setQuality,refresh,invalidate,flash,get profile(){return profile;},
  update(now,night){
   if(profile.particles&&lastParticleFrame!==null)adaptEffects(now-lastParticleFrame);
   const dt=lastParticleFrame===null?0:Math.min(.05,Math.max(0,(now-lastParticleFrame)*.001));lastParticleFrame=now;
   if(!profile.particles){particles.visible=false;bolt.visible=false;return;}
   particleClock+=dt;
   const ground=landscapeWalkingHeight(camera.position.x,camera.position.z);
   particles.visible=Boolean(profile.particles)&&camera.position.y-ground<150;
   if(particles.visible){
    const uniforms=particles.material.uniforms;
    uniforms.clock.value=particleClock;uniforms.groundHeight.value=ground;uniforms.viewportHeight.value=renderer.domElement?.height||720;uniforms.cameraCenter.value.copy(camera.position);uniforms.dark.value=Number(night);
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
    weatherUniforms.weatherClock.value=particleClock;
    // Reflect at street level so a recessed moat bank cannot move nearby paving
    // outside the wet surface band.
    reflectWeather(now,westGroundHeight(camera.position.x,camera.position.z)+.18);
   }
  },
 };
}
