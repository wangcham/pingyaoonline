import * as T from 'three';

// Representative daylight for the scene. Minutes refer to the selected clock.
const daylightKeys=[
 [0,'#132439','#081225','#a8c5ff',.38,1.02,37],
 [270,'#17283f','#0b182d','#a4baf0',.35,1.02,28],
 [315,'#414968','#1d3052','#cab1b6',.46,.96,12],
 [360,'#e4ab9a','#6381a8','#ffab73',1.45,1.63,3],
 [480,'#d3e7f9','#569ae0','#ffe5b6',2.7,2.05,25],
 [720,'#cae9ff','#4596e5','#fff8ed',3.05,1.85,60],
 [900,'#c5e1f9','#4a91d8','#fff0cb',2.95,1.82,36],
 [1020,'#f4bd93','#678ab5','#ffc284',2.55,1.75,15],
 [1080,'#f49b77','#68698f','#ff9d64',2.1,1.40,6],
 [1110,'#dc907a','#666889','#ff9460',1.45,1.30,2],
 [1155,'#434768','#182845','#acb9e6',.45,1.08,12],
 [1230,'#182a43','#0a152b','#a5bcf5',.40,1.04,29],
 [1440,'#132439','#081225','#a8c5ff',.38,1.02,37],
];

export function sceneClock(minutes){
  minutes=T.MathUtils.clamp(minutes,daylightKeys[0][0],daylightKeys.at(-1)[0]);
  const i=Math.max(1,daylightKeys.findIndex(row=>row[0]>=minutes)),a=daylightKeys[i-1],b=daylightKeys[i];
  const linear=(minutes-a[0])/(b[0]-a[0]),t=linear*linear*(3-2*linear),mix=(x,y)=>x+(y-x)*t;
  const color=k=>new T.Color(a[k]).lerp(new T.Color(b[k]),t);
  // A continuous representative solar orbit, including below the horizon.
  // Keep the moon separate: reusing the sun as a moon caused 125-degree jumps.
  const phase=(minutes-735)*Math.PI/720;
  const altitude=Math.asin(.78*Math.cos(phase)+.08);
  const night=minutes<315||minutes>=1140;
  const azimuth=T.MathUtils.degToRad(90+(minutes-360)*.25);
  const direction=new T.Vector3(Math.sin(azimuth)*Math.cos(altitude),Math.sin(altitude),-Math.cos(azimuth)*Math.cos(altitude));
  const clock=`${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
  const period=night?(minutes<360?'凌晨':'夜晚'):minutes>=1005?'夕阳':minutes<450?'晨光':'日间';
  const daylight=T.MathUtils.smoothstep(direction.y,-.035,.13);
  const nightBlend=1-T.MathUtils.smoothstep(direction.y,-.12,.06);
  const moonDirection=direction.clone().negate();
  return {minutes,direction,moonDirection,nightBlend,clock,period,night,horizon:color(1),zenith:color(2),sunColor:color(3),sunIntensity:mix(a[4],b[4])*daylight,moonIntensity:.32*nightBlend,ambient:mix(a[5],b[5])};
}

export function createDaySky() {
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      zenith: {value: new T.Color('#4596e5')},
      horizon: {value: new T.Color('#cae9ff')},
      cloudLight: {value: new T.Color('#fffefb')},
      cloudShade: {value: new T.Color('#c7d9eb')},
      solarDirection: {value: new T.Vector3(0,1,0)},
      lunarDirection: {value: new T.Vector3(0,-1,0)},
      solarColor: {value: new T.Color('#fff5dc')},
      solarGlow: {value: 1},
      skyNight: {value: 0},
      cloudCover: {value: 0},
    },
    vertexShader: `
      varying vec3 skyDirection;
      void main() {
        skyDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 skyDirection;
      uniform vec3 zenith;
      uniform vec3 horizon;
      uniform vec3 cloudLight;
      uniform vec3 cloudShade;
      uniform vec3 solarDirection;
      uniform vec3 lunarDirection;
      uniform vec3 solarColor;
      uniform float solarGlow;
      uniform float skyNight;
      uniform float cloudCover;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 cell = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(cell), hash(cell + vec2(1.0, 0.0)), u.x),
          mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), u.x), u.y);
      }

      float cloudNoise(vec2 p) {
        return noise(p) * 0.60 + noise(p * 2.1) * 0.25
          + noise(p * 4.4) * 0.10 + noise(p * 8.6) * 0.05;
      }

      void main() {
        vec3 direction = normalize(skyDirection);
        float height = max(0.0, direction.y);
        vec3 color = mix(horizon, zenith, smoothstep(0.0, 0.58, height));
        // Project a cloud layer above the viewer; flatten its pattern near the horizon.
        vec2 cloudUV = direction.xz * 2.05 / (height + 0.28) + vec2(1.7, -5.6);
        float density = cloudNoise(cloudUV);
        float outline = smoothstep(0.51 - cloudCover * .23, 0.65 - cloudCover * .13, density) * smoothstep(0.015, 0.11, height);
        vec3 white = mix(cloudShade, cloudLight, smoothstep(0.53, 0.74, density));
        float sunAngle = max(0.0, dot(direction, solarDirection));
        float glow = (pow(sunAngle, 18.0) * 0.15 + smoothstep(0.99975, 0.99991, sunAngle) * 1.2) * solarGlow;
        vec2 stars = direction.xz / max(.15,height + .28) * 240.0;
        float star = step(.994,hash(floor(stars))) * (1.0-smoothstep(.035,.16,length(fract(stars)-.5)));
        float moon = smoothstep(.99978,.99990,max(0.0,dot(direction,lunarDirection)));
        color += (star * .7 + moon * .9) * skyNight * (1.0-cloudCover) * smoothstep(.04,.16,height);
        gl_FragColor = vec4(mix(color, white, outline) + solarColor * glow, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const sky = new T.Mesh(new T.SphereGeometry(12500, 32, 16), material);
  sky.renderOrder = -100;
  sky.name = 'sky';
  sky.frustumCulled = false;
  return sky;
}
