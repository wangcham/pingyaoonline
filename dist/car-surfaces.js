import * as T from 'three';

// Clear polycarbonate over the optical modules. Only the reflected sky and
// grazing edges gain opacity, so the recessed lenses stay visible head-on.
function sedanHeadlampCover(head){
  const cover=new T.MeshStandardMaterial({
    color:0xe5eef5,vertexColors:true,roughness:.10,metalness:.14,
    transparent:true,opacity:.075,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  });
  // Extents come from the actual four crystal exit faces. The two lamps are
  // mirrored and can share a single cover material and render batch.
  const guides=Array.from({length:4},()=>new T.Vector4());
  cover.userData.guides=guides;
  cover.onBeforeCompile=shader=>{
    shader.uniforms.guideBounds={value:guides};
    shader.uniforms.guideOutput={get value(){return head.emissiveIntensity;}};
    shader.vertexShader='varying vec2 vCoverPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vCoverPoint = vec2(abs(position.x), position.y);
    `);
    shader.fragmentShader='varying vec2 vCoverPoint;\nuniform vec4 guideBounds[4];\nuniform float guideOutput;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 viewDir = normalize(vViewPosition);
      vec3 reflected = inverseTransformDirection(reflect(-viewDir, normal), viewMatrix);
      float grazing = pow(1.0 - abs(dot(normal, viewDir)), 3.0);
      float skyEdge = smoothstep(0.04, 0.72, reflected.y);
      float strip = (reflected.y - 0.54 - 0.065 * reflected.x) / 0.17;
      float skyReflection = exp(-strip * strip);
      float daylight = clamp(dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse,
                                 vec3(0.21, 0.72, 0.07)) * 1.7, 0.0, 1.0);
      vec3 environment = mix(vec3(0.10, 0.14, 0.18), vec3(0.65, 0.80, 0.97), skyEdge);
      outgoingLight = reflectedLight.directSpecular
        + daylight * (environment + skyReflection * vec3(0.58, 0.64, 0.70));
      diffuseColor.a += grazing * 0.27 + daylight * (0.075 * skyEdge + 0.20 * skyReflection);
      float scatter = 0.0;
      for (int i = 0; i < 4; ++i) {
        vec4 guide = guideBounds[i];
        vec2 d = max(abs(vCoverPoint - guide.xy) - guide.zw * vec2(0.90, 0.68), 0.0);
        vec2 radius = max(guide.zw * vec2(0.35, 1.65), vec2(0.001));
        vec2 offset = d / radius;
        scatter = max(scatter, exp(-1.4 * dot(offset, offset)));
      }
      scatter *= clamp(guideOutput * 0.31, 0.0, 1.0);
      outgoingLight += vec3(0.69, 0.83, 1.0) * scatter;
      diffuseColor.a += 0.15 * scatter;
      #include <opaque_fragment>
    `);
  };
  return cover;
}

export function createSedanHeadlamps(){
  const shared={vertexColors:true,side:T.DoubleSide};
  const head=new T.MeshStandardMaterial({...shared,color:0xf1f8ff,emissive:0xf1f8ff,roughness:.22});
  const lowBeam=new T.MeshStandardMaterial({...shared,color:0x516071,emissive:0xf7faff,roughness:.15,metalness:.32});
  const lampCover=sedanHeadlampCover(head);
  head.name='日行灯导光片';
  lowBeam.name='近光投射透镜';
  lampCover.name='前灯透明外罩';

  // Moulded ridges on the guides resolve in a close-up and average out at
  // driving distance. Use car-local coordinates so the pattern cannot slide.
  head.onBeforeCompile=shader=>{
    const varying='varying float vGuideFlute;';
    shader.vertexShader=varying+'\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vGuideFlute = (abs(position.x) + 0.16 * position.y) / 0.0022;
    `);
    shader.fragmentShader=varying+'\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float detailFade = 1.0 - smoothstep(0.25, 0.75, fwidth(vGuideFlute));
      float fluting = 0.83 + 0.17 * detailFade * cos(6.2831853 * vGuideFlute);
      totalEmissiveRadiance *= vColor.rgb * fluting;
    `);
  };
  lowBeam.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance *= vColor.rgb;
      `)
      .replace('#include <opaque_fragment>',`
        vec3 viewDir = normalize(vViewPosition);
        vec3 reflected = inverseTransformDirection(reflect(-viewDir, normal), viewMatrix);
        float band = exp(-12.0 * abs(reflected.y - 0.47 - 0.08 * reflected.x));
        float rim = pow(1.0 - abs(dot(normal, viewDir)), 2.0);
        float ambient = clamp(dot(reflectedLight.indirectDiffuse + reflectedLight.directDiffuse,
                                  vec3(0.21, 0.72, 0.07)) * 22.0, 0.0, 1.0);
        outgoingLight += ambient * vec3(0.35, 0.48, 0.61) * (0.86 * band + 0.3 * rim);
        #include <opaque_fragment>
      `);
  };
  return {head,lowBeam,lampCover};
}

export function carFinish(body,glass){
  // A soft horizon reflection gives both the convex fenders and curved glazing
  // a readable shape without an extra environment capture on every frame.
  const clearcoat=body.userData.clearcoat;
  const windshield=glass.clone();
  windshield.transparent=true;
  windshield.opacity=.79;
  for(const material of [body,glass,windshield]){
    const pane=material!==body;
    material.roughness=pane?.17:.27;
    material.metalness=pane?.12:.21;
    material.customProgramCacheKey=()=>(pane?'car-glass':'car-paint')+(clearcoat?'-clear':'');
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 viewDir = normalize(vViewPosition);
        vec3 carReflection = inverseTransformDirection(reflect(-viewDir, normal), viewMatrix);
        float rim = pow(1.0 - abs(dot(normal, viewDir)), 3.0);
        float sky = smoothstep(-0.08, 0.42, carReflection.y);
        float horizon = exp(-10.0 * abs(carReflection.y - 0.16));
        float brightness = clamp(length(outgoingLight) * ${pane?'5.4':'2.25'}, 0.04, 1.0);
        vec3 sheen = mix(vec3(0.045,0.052,0.055),vec3(0.47,0.67,0.87),sky);
        outgoingLight *= ${pane?'0.82 + 0.20 * sky':'1.68 - 0.94 * sky'};
        outgoingLight += brightness * (sheen * (${pane?'0.37':'0.15'} + 0.68 * rim)
          + horizon * vec3(0.21,0.25,0.27));
        ${pane&&clearcoat?`
        // The low skyline bends across the curved windscreen as the camera orbits.
        float skyline = 0.030 * sin(5.0 * carReflection.x + 2.1 * carReflection.z)
          + 0.012 * sin(13.0 * carReflection.z - 3.0 * carReflection.x);
        float band = carReflection.y - skyline;
        outgoingLight *= 0.88 + 0.12 * smoothstep(-0.05, 0.05, band);
        outgoingLight += brightness * vec3(0.06,0.08,0.10) * exp(-14.0 * abs(band - 0.06));
        `:''}
        ${clearcoat?`
        // Broad skylight and a pair of narrower reflected horizon lines
        // bring out the wings, rocker creases and the glass curvature.
        float street = exp(-abs(carReflection.y + 0.127) * 11.0);
        float strip = exp(-abs(carReflection.y - 0.32) * 24.0);
        float softbox = pow(max(0.0, dot(carReflection, normalize(vec3(0.29,0.86,-0.44)))), 9.0);
        float glint = pow(max(0.0, dot(carReflection, normalize(vec3(-0.88,0.27,0.29)))), 54.0);
        outgoingLight *= 0.94 - 0.23 * street;
        outgoingLight += brightness * vec3(0.93,0.975,1.0) *
          (0.047 * strip + 0.105 * softbox + 0.118 * glint + 0.032 * rim);
        `:''}
        #include <opaque_fragment>
      `);
    };
  }
  return windshield;
}

// Cubic Hermite interpolation keeps the longitudinal highlights continuous.
export function carProfile(keys){
  const {clamp,lerp}=T.MathUtils;
  const slope=keys.map((p,i)=>{
    const a=keys[Math.max(0,i-1)],b=keys[Math.min(i+1,keys.length-1)];
    return (b[1]-a[1])/(b[0]-a[0]);
  });
  return z=>{
    let i=0;
    while(i<keys.length-2&&z>keys[i+1][0])i++;
    const [start,y0]=keys[i],[finish,y1]=keys[i+1],span=finish-start;
    const t=clamp((z-start)/span,0,1);
    return lerp(y0,y1,t*t*(3-2*t))+span*t*(1-t)*((1-t)*slope[i]-t*slope[i+1]);
  };
}
export function carBadge(root,text,x,y,z,w,h,front=false,background=null,color='#e8edf2'){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=Math.round(512*h/w);
  const ctx=canvas.getContext('2d');
  if(background){ctx.fillStyle=background;ctx.fillRect(0,0,canvas.width,canvas.height);}
  ctx.font='bold '+Math.round(canvas.height*.86)+'px Arial, sans-serif';
  ctx.fillStyle=color;
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(text,256,canvas.height*.53,484);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);
  mesh.rotation.y=front?Math.PI:0;
  mesh.position.set(x,y,z);
  root.add(mesh);
}

export function carScreen(group,x,y,z,w,h,resolution){
  const canvas=document.createElement('canvas');
  canvas.width=resolution;
  canvas.height=Math.round(resolution*h/w);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map,toneMapped:false});
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);
  mesh.position.set(x,y,z);
  group.add(mesh);
  return {ctx:canvas.getContext('2d'),map};
}
