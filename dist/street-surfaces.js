import * as T from 'three';
import {createPavingMaterial} from './paving.js';

// Geometry is in metres. These dimensions describe the illustrative surface
// finish only. An OSM surface tag identifies a material, not individual stones.
const streetFinishProfiles = {
  'road-asphalt': {name:'沥青路面', rgb:[111,114,115], metres:1.28, grain:.014, relief:.0027, roughness:.88},
  'road-cycle': {name:'磨旧的灰青沥青骑行道', rgb:[78,97,98], metres:1.28, grain:.016, relief:.003, roughness:.92},
  'road-lane': {name:'灰色支路路面', rgb:[132,131,124], metres:1.28, grain:.017, relief:.003, roughness:.93},
  'road-concrete': {name:'混凝土路面', rgb:[155,153,145], metres:1.28, grain:.009, relief:.0018, roughness:.90},
  'road-pavers': {name:'错缝步道砖', rgb:[148,144,132], metres:1.60, unit:[.20,.10], relief:.005, roughness:.92},
  'road-setts': {name:'小块石铺路', rgb:[144,142,136], metres:1.60, unit:[.16,.10], relief:.010, roughness:.94},
  'road-kerb': {name:'分节缘石', rgb:[181,177,163], metres:1.60, unit:[.80,1.60], relief:.006, roughness:.93},
  'road-gravel': {name:'砂砾路面', rgb:[148,144,130], metres:1.28, grain:.038, relief:.008, roughness:.98},
  'road-compacted': {name:'压实碎石路面', rgb:[150,146,132], metres:1.28, grain:.018, relief:.004, roughness:.97},
  'road-earth': {name:'压实土径', rgb:[154,143,119], metres:1.28, grain:.015, relief:.0035, roughness:.98},
};

const taggedStreetFinishes = new Map([
  ['asphalt','road-asphalt'], ['concrete','road-concrete'], ['concrete:plates','road-concrete'],
  ['concrete:lanes','road-concrete'], ['paving_stones','road-pavers'], ['sett','road-setts'],
  ['cobblestone','road-setts'], ['unhewn_cobblestone','road-setts'], ['gravel','road-gravel'],
  ['pebblestone','road-gravel'], ['fine_gravel','road-compacted'], ['compacted','road-compacted'],
  ['earth','road-earth'], ['dirt','road-earth'], ['ground','road-earth'], ['unpaved','road-earth'],
]);
const urbanWalkTypes = new Set(['footway','pedestrian','steps']);
const minorVehicleTypes = new Set(['residential','service','living_street','unclassified']);

export function streetSurfaceKey(type, inside, surface) {
  const tag = surface?.trim().toLowerCase();
  if (taggedStreetFinishes.has(tag)) return taggedStreetFinishes.get(tag);
  if (inside) return 'ancient-paving';
  if (urbanWalkTypes.has(type)) return 'road-pavers';
  if ((type === 'path' || type === 'track') && tag !== 'paved') return 'road-earth';
  return minorVehicleTypes.has(type) ? 'road-lane' : 'road-asphalt';
}

function streetFinishTextures(profile, key) {
  const size = 256;
  const albedo = new Uint8ClampedArray(size * size * 4);
  const relief = new Uint8ClampedArray(albedo.length);
  let state = 28651;
  function random() {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  // All fields wrap at the edges. Mipmaps then converge to the mean colour
  // instead of making cracks, aggregate or mortar shimmer in the distance.
  function field(count) {
    const grid = Float32Array.from({length:count * count}, () => random() * 2 - 1);
    return (x,y) => {
      const u = x * count / size, v = y * count / size;
      const a = Math.floor(u), b = Math.floor(v);
      const nextA = (a+1) % count, nextB = (b+1) % count;
      const t = u-a, s = v-b;
      const lo = grid[b*count+a] * (1-t) + grid[b*count+nextA] * t;
      const hi = grid[nextB*count+a] * (1-t) + grid[nextB*count+nextA] * t;
      return lo * (1-s) + hi * s;
    };
  }
  const clamp = v => Math.max(0,Math.min(1,v));
  const grain = field(Math.min(size,Math.round(profile.metres / (profile.grain || .014))));
  const stone = field(32), patina = field(5);
  const pavers = profile.unit;
  const rows = pavers && Math.round(profile.metres / pavers[1]);
  const cols = pavers && Math.round(profile.metres / pavers[0]);
  const units = pavers && Float32Array.from({length:rows * cols}, () => random()-.5);
  for (let y=0; y<size; y++) {
    for (let x=0; x<size; x++) {
      const index = (y*size+x)*4;
      const g = grain(x,y), s = stone(x,y), wash = patina(x,y), speck = random()-.5;
      let shade, height, rough;
      if (pavers) {
        const row = Math.floor(y*rows/size);
        const u = (x+.5)*cols/size + (row%2)*.5, v = (y+.5)*rows/size;
        const ux = u - Math.floor(u), vy = v - row;
        const distance = Math.min(Math.min(ux,1-ux)*pavers[0],Math.min(vy,1-vy)*pavers[1]);
        const irregular = key === 'road-setts';
        const edge = clamp((distance - .0015 + s*(irregular?.007:.0015)) / (irregular?.011:.004));
        const face = units[row*cols + Math.floor(u)%cols] * (irregular?29:16);
        shade = -32*(1-edge) + edge*(face+s*5) + g*5 + speck*9 + wash*5;
        height = 57+edge*145+s*(irregular?24:6)+g*7;
        rough = .98 - edge*.12 + g*.035;
      } else {
        const gravel = key === 'road-gravel';
        const bound = key === 'road-asphalt' || key === 'road-lane' || key === 'road-cycle';
        const fleck = clamp((g+(gravel?.12:0))*2.2);
        shade = g*(gravel?32:bound?20:10) + fleck*8 + s*5 + wash*6 + speck*(bound?13:9);
        height = 109+g*(gravel?104:62)+fleck*18+s*12;
        rough = .96-fleck*(bound?.24:.13);
        if (key === 'road-concrete') {
          // Shallow broom texture at a walking scale.
          const brushing = Math.sin(y*2*Math.PI*54/size + s*.92);
          shade += brushing*2.4;
          height += brushing*14;
        }
      }
      for (let c=0;c<3;c++) albedo[index+c] = profile.rgb[c]+shade;
      albedo[index+3] = relief[index+3] = 255;
      // Three reads red for bump, green for roughness. Blue is sampled at
      // a lower frequency as an independent field for long streets.
      relief[index] = height;
      relief[index+1] = clamp(rough)*255;
      relief[index+2] = 128+wash*126;
    }
  }
  function texture(data,colorSpace) {
    const tex = new T.DataTexture(new Uint8Array(data.buffer),size,size);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.generateMipmaps = true;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.magFilter = T.LinearFilter;
    tex.colorSpace = colorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }
  return [texture(albedo,T.SRGBColorSpace),texture(relief,T.NoColorSpace)];
}

const streetFinishSources = new Map();

export function createStreetSurfaceMaterial(key, {roadAligned=false}={}) {
  if (key === 'ancient-paving') return createPavingMaterial();
  const profile = streetFinishProfiles[key];
  if (!profile) throw new Error('Unknown street surface '+key);
  if (!streetFinishSources.has(key)) streetFinishSources.set(key,streetFinishTextures(profile,key));
  const [map,bumpMap] = streetFinishSources.get(key).map(source => source.clone());
  const material = new T.MeshStandardMaterial({
    map,bumpMap,roughnessMap:bumpMap,bumpScale:profile.relief,roughness:profile.roughness,side:T.DoubleSide,
  });
  material.name = profile.name;
  material.userData.streetFinish = key;
  material.userData.repeatMetres = profile.metres;
  material.userData.weatherPermeable = ['road-gravel','road-earth','road-compacted'].includes(key);
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 roadSurfacePoint=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        roadSurfacePoint=instanceMatrix*roadSurfacePoint;
      #endif
      vec2 roadSurfaceUV=${roadAligned?'uv':'(modelMatrix*roadSurfacePoint).xz'}/${profile.metres.toFixed(2)};
      #ifdef USE_MAP
        vMapUv=roadSurfaceUV;
      #endif
      #ifdef USE_BUMPMAP
        vBumpMapUv=roadSurfaceUV;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv=roadSurfaceUV;
      #endif
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      #if defined(USE_MAP) && defined(USE_BUMPMAP)
        float roadPatina=texture2D(bumpMap,mat2(.071,.038,-.046,.052)*vMapUv).b-.5;
        diffuseColor.rgb*=1.+roadPatina*vec3(.21,.19,.16);
      #endif
    `);
  };
  material.customProgramCacheKey = () => 'pingyao-road-finish-'+profile.metres+'-'+roadAligned;
  return material;
}
