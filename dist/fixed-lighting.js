import * as T from 'three';

// Controllers can also be used alone (e.g. detail previews). In a complete
// city, collect their original fixture positions before the first frame.
const emitters=new WeakMap();
const eveningLights=new WeakMap(),indexedEveningLights=new WeakMap();
// Shop interiors retain their separate daytime controls. At night they
// participate in the same world-space index as street and courtyard lights.
export function registerEveningLight(light,power){
  eveningLights.set(light,{power,dayPower:light.intensity});
}
export function updateInteriorLight(light,night,near){
  const day=indexedEveningLights.get(light);
  // Keep the original point light for stand-alone detail previews. On the
  // full map its layer is disabled so travelling cannot change shader count.
  light.visible=night?!day:near;
  if(day)day.w=!night&&near?light.distance:0;
}
export function collectEveningLights(root){
  const fixtures=[];
  root.traverse(o=>{
    if(eveningLights.has(o))fixtures.push({position:o.getWorldPosition(new T.Vector3()),
      radius:o.distance,color:o.color,...eveningLights.get(o),decay:o.decay,dayLight:o});
  });
  return fixtures;
}
export function registerFixtures(lights,positions){
  lights.forEach((light,i)=>emitters.set(light,i===0?positions:[]));
}
// These positions are already world coordinates. The full city passes them
// to the street controller, while streamed campuses own their own fixtures.
const nativeStreetLights=new WeakMap();
export function registerNativeStreetLights(root,points){
  nativeStreetLights.set(root,points);
}

// Each 16 m cell indexes every lamp whose sphere reaches the cell, including
// light from neighbouring cells. The index is independent of the camera.
export function indexFixtures(fixtures){
  const rows=new Map(),colors=new Map();
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity,count=0;
  for(const {position:{x,y,z},radius,power,color,decay=2} of fixtures){
    if(!colors.has(color))colors.set(color,new T.Color(color));
    const tint=colors.get(color);
    const entry=[x,y,z,radius,tint.r*power,tint.g*power,tint.b*power,decay];
    for(let j=Math.floor((z-radius)/16);j<=Math.floor((z+radius)/16);j++){
      for(let i=Math.floor((x-radius)/16);i<=Math.floor((x+radius)/16);i++){
        const dx=Math.max(0,Math.abs(x-i*16-8)-8),dz=Math.max(0,Math.abs(z-j*16-8)-8);
        if(dx*dx+dz*dz>=radius*radius)continue;
        left=Math.min(left,i);right=Math.max(right,i);
        top=Math.min(top,j);bottom=Math.max(bottom,j);
        if(!rows.has(j))rows.set(j,new Map());
        const row=rows.get(j);
        if(!row.has(i))row.set(i,[]);
        row.get(i).push(entry);
        count++;
      }
    }
  }
  if(!rows.size)return null;
  const width=right-left+1,height=bottom-top+1;
  const cells=new Float32Array(width*height*2);
  const entries=new Float32Array(Math.ceil(count/512)*4096);
  let cursor=0;
  for(const [j,row] of rows)for(const [i,list] of row){
    const offset=((j-top)*width+i-left)*2;
    cells[offset]=cursor/4;cells[offset+1]=list.length;
    for(const item of list){entries.set(item,cursor);cursor+=8;}
  }
  return {left,top,width,height,cells,entries};
}

const declarations=`
uniform highp sampler2D streetCells;
uniform highp sampler2D streetSources;
uniform vec2 streetOrigin;
uniform bool streetNight;
#if STREET_INTERIORS > 0
uniform vec4 interiorPositions[STREET_INTERIORS];
uniform vec4 interiorColors[STREET_INTERIORS];
#endif
`;
// Native Three.js BRDF, colour and source falloff. Unlike a variable
// NUM_POINT_LIGHTS, moving between streets never recompiles these shaders.
const direct=`
#if defined( RE_Direct )
if(streetNight){
  vec3 streetWorld = cameraPosition + geometryPosition * mat3(viewMatrix);
  ivec2 cell = ivec2(floor(streetWorld.xz / 16.0) - streetOrigin);
  if(all(greaterThanEqual(cell,ivec2(0))) && all(lessThan(cell,textureSize(streetCells,0)))){
    ivec2 span = ivec2(texelFetch(streetCells,cell,0).rg);
    for(int f=0; f<span.y; ++f){
      int index = span.x + f*2;
      ivec2 uvLamp = ivec2(index % 1024,index / 1024);
      vec4 lamp = texelFetch(streetSources,uvLamp,0);
      vec3 ray = lamp.xyz - streetWorld;
      float d2 = dot(ray,ray);
      if(d2 >= lamp.w*lamp.w || d2 < 0.000001)continue;
      float d = sqrt(d2);
      directLight.direction = mat3(viewMatrix) * (ray/d);
      #ifndef USE_CLEARCOAT
        if(dot(geometryNormal,directLight.direction)<=0.0)continue;
      #endif
      vec4 source = texelFetch(streetSources,uvLamp+ivec2(1,0),0);
      directLight.color = source.rgb * getDistanceAttenuation(d,lamp.w,source.w);
      directLight.visible = true;
      RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    }
  }
}
#if STREET_INTERIORS > 0
else {
  for(int i=0; i<STREET_INTERIORS; ++i){
    vec4 lamp=interiorPositions[i];
    if(lamp.w<=0.0)continue;
    vec3 ray=mat3(viewMatrix)*(lamp.xyz-cameraPosition)-geometryPosition;
    float d2=dot(ray,ray);
    if(d2>=lamp.w*lamp.w||d2<0.000001)continue;
    float d=sqrt(d2);
    vec4 source=interiorColors[i];
    directLight.direction=ray/d;
    directLight.color=source.rgb*getDistanceAttenuation(d,lamp.w,source.w);
    directLight.visible=true;
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  }
}
#endif
#endif
`;

export function collectFixtures(root,native=false){
  root.updateWorldMatrix(true,true);
  const fixtures=[];
  root.traverse(o=>{
    if(native&&nativeStreetLights.has(o)){
      for(const position of nativeStreetLights.get(o))fixtures.push({position,radius:24,color:new T.Color('#ffda94'),power:75});
    }
    if(!emitters.has(o))return;
    for(const p of emitters.get(o)){
      const position=new T.Vector3(p.x,p.y,p.z).applyMatrix4(o.parent.matrixWorld);
      fixtures.push({position,radius:o.distance,color:o.color,power:p.power});
    }
  });
  return fixtures;
}
export function prepareFixedLighting(root){
  const lighting=createFixtureLighting(collectFixtures(root).concat(collectEveningLights(root)));
  if(!lighting)return;
  lighting.bind(root,true);
  return lighting;
}

export function createFixtureLighting(fixtures){
  const grid=indexFixtures(fixtures);
  if(!grid)return;
  const {width,height,entries,cells,left,top}=grid;
  const texture=(array,w,h,format)=>{
    const map=new T.DataTexture(array,w,h,format,T.FloatType);
    map.needsUpdate=true;
    return map;
  };
  const uniforms={
    streetCells:{value:texture(cells,width,height,T.RGFormat)},
    streetSources:{value:texture(entries,1024,entries.length/4096,T.RGBAFormat)},
    streetOrigin:{value:new T.Vector2(left,top)},streetNight:{value:false}
  };
  const interiors=fixtures.filter(p=>p.dayLight);
  if(interiors.length){
    const positions=[],colors=[];
    for(const {dayLight:light,dayPower,position:p,decay} of interiors){
      const day=new T.Vector4(p.x,p.y,p.z,light.visible?light.distance:0);
      const tint=light.color.clone().multiplyScalar(dayPower);
      positions.push(day);colors.push(new T.Vector4(tint.r,tint.g,tint.b,decay));
      indexedEveningLights.set(light,day);
    }
    uniforms.interiorPositions={value:positions};
    uniforms.interiorColors={value:colors};
  }
  const bind=fixtureBinder(uniforms,interiors.length);
  return {bind,uniforms,count:fixtures.length,setNight(value){uniforms.streetNight.value=value;}};
}
function fixtureBinder(uniforms,interiorCount,observe){
  const prepared=new WeakSet();
  function bind(group,replacePools=false){
    group.traverse(o=>{
      if(observe&&!o.isMesh&&!o.isBone)o.addEventListener('childadded',observe);
      if(replacePools&&emitters.has(o))o.layers.disableAll();
      if(replacePools&&indexedEveningLights.has(o))o.layers.disableAll();
      if(!o.isMesh)return;
      for(const mat of Array.isArray(o.material)?o.material:[o.material]){
        if(!(mat.isMeshStandardMaterial||mat.isMeshLambertMaterial||mat.isMeshPhongMaterial)||prepared.has(mat))continue;
        prepared.add(mat);
        const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey();
        mat.onBeforeCompile=function(shader,renderer){
          compile.call(this,shader,renderer);
          // A streamed emissive material can inherit the base finish's hook.
          // Its own uniforms still belong to this scene.
          const inherited=!!shader.uniforms.streetCells;
          Object.assign(shader.uniforms,uniforms);
          if(inherited)return;
          shader.fragmentShader='#define STREET_INTERIORS '+interiorCount+'\n'+declarations+shader.fragmentShader.replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n'+direct);
        };
        const suffix=':fixed-streets:'+interiorCount;
        mat.customProgramCacheKey=()=>key.endsWith(suffix)?key:key+suffix;
        mat.needsUpdate=true;
      }
    });
  }
  return bind;
}

// Actors are assembled after the static world and can acquire riders or
// replacement outfits later. Visit new subtrees once, just before rendering.
// Multiplayer can switch maps without replacing the player or its materials.
export function trackStreetActors(scene){
  const pending=new Set(),enqueue=event=>pending.add(event.child);
  scene.addEventListener('childadded',enqueue);
  const dark=[new T.Vector4(0,0,0,0)];
  const uniforms={
    streetCells:{value:null},streetSources:{value:null},streetOrigin:{value:new T.Vector2()},
    streetNight:{value:false},interiorPositions:{value:dark},interiorColors:{value:dark}
  };
  const bind=fixtureBinder(uniforms,1,enqueue);
  let previous;
  return function updateActors(lighting,world){
    const source=lighting?.uniforms;
    if(!source){
      uniforms.streetNight.value=false;
      uniforms.interiorPositions.value=dark;
      // Older tile caches have no index. Do not retain departed peers.
      for(const child of pending)if(!child.parent)pending.delete(child);
      previous=null;
      return;
    }
    if(source!==previous){
      for(const key of ['streetCells','streetSources','streetOrigin'])uniforms[key].value=source[key].value;
      // Only the bakery counter has a separate daytime source.
      uniforms.interiorPositions.value=source.interiorPositions?.value??dark;
      uniforms.interiorColors.value=source.interiorColors?.value??dark;
      previous=source;
    }
    uniforms.streetNight.value=source.streetNight.value;
    for(const child of pending){
      if(child===world||!child.parent)continue;
      let ancestor=child.parent;
      while(ancestor&&ancestor!==scene&&!pending.has(ancestor))ancestor=ancestor.parent;
      if(ancestor===scene)bind(child);
    }
    pending.clear();
  };
}
