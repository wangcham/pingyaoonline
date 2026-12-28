import * as T from 'three';

// All distances are in metres. Panels stay in car space, particles are emitted
// into the car's parent space so they keep drifting when the car pulls away.
export function createCarEffects(model,vehicleOnly=false){
  const {root,halfLength,halfWidth,burstScale=1}=model;
  const flames=Math.ceil(32*burstScale);
  let burstX=0,burstZ=0;
  const panels=[],materials=new Set();
  root.traverse(o=>{
    if(!o.isMesh)return;
    if(vehicleOnly&&!o.userData.carPanel)return;
    o.userData.vehiclePart=true;
    if(o.userData.carPanel)panels.push(o.geometry);
    materials.add(o.material);
  });
  const effects=new T.Group();
  effects.name='车辆撞击效果';
  const {clamp}=T.MathUtils,random=Math.random;
  let health=100,age=Infinity,nextSmoke=0,disposed=false;
  function dent(u,v,severity){
    const side=Math.abs(u)/halfWidth>Math.abs(v)/halfLength;
    const dx=side?Math.sign(u):0,dz=side?0:Math.sign(v);
    const radius=.58+severity*.88,depth=.026+.29*severity;
    const wrecked=health===0;
    for(const geometry of panels){
      const {position:p,color:rgb}=geometry.attributes;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const distance=(x-u)**2+(z-v)**2+(.68-y)**2;
        const f=Math.max(0,1-distance/(radius*radius))**2;
        if(!f&&!wrecked)continue;
        // Continuous ripples keep adjoining pieces of each crease together.
        const ripple=Math.sin(x*18+z*12+y*13);
        const push=f*depth*(1+.19*ripple);
        const crush=wrecked?Math.max(0,y-.56)*(.25+.074*ripple):0;
        p.setXYZ(i,x-dx*push,y+push*(.18+.36*ripple)-crush,z-dz*push);
        const factor=(1-.68*f)*(wrecked?.08+.044*ripple:1);
        const ash=wrecked?.019+.008*ripple:0;
        rgb.setXYZ(i,ash+rgb.getX(i)*factor,ash+rgb.getY(i)*factor,ash+rgb.getZ(i)*factor);
      }
      p.needsUpdate=rgb.needsUpdate=true;
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
    }
    if(wrecked){
      root.userData.wrecked=true;
      for(const material of materials){
        if(material.emissive)material.emissiveIntensity=0;
        if(material.roughness!==undefined)material.roughness=.93;
        material.color.setHex(0x979591);
      }
    }
  }
  // One small radial texture gives the smoke and flash soft edges, including
  // in the offline version. No browser image or canvas APIs are required.
  // Most remote vehicles only need a saved dent. Build GPU resources on
  // the first live spark, smoke puff or wreck that will actually use them.
  let haze,noise,flash,sparks,fire;
  function smokeMap(){
    const pixels=new Uint8Array(32*32*4);
    for(let i=0;i<1024;i++){
      const r=Math.hypot(i%32-15.5,Math.floor(i/32)-15.5)/15.5;
      pixels.set([255,255,255,Math.round(255*Math.max(0,1-r*r)**2)],i*4);
    }
    haze=new T.DataTexture(pixels,32,32);
    haze.magFilter=haze.minFilter=T.LinearFilter;haze.needsUpdate=true;
  }
  function attach(o){
    o.userData.vehiclePart=true;o.visible=false;
    effects.add(o);return o;
  }
  function sprite(color,blending=T.NormalBlending){
    if(!haze)smokeMap();
    return attach(new T.Sprite(new T.SpriteMaterial({
      color,map:haze,transparent:true,blending,depthWrite:false,toneMapped:false
    })));
  }
  const smoke=[];
  function batch(geometry,count,material){
    const mesh=attach(new T.InstancedMesh(geometry,material,count));
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;mesh.count=0;
    return {mesh,particles:[],count};
  }
  function sparkBatch(){
    sparks=batch(new T.BoxGeometry(1,1,1),72,new T.MeshBasicMaterial({
      transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending
    }));
    sparks.mesh.renderOrder=4;
  }
  function flare(){
    flash=sprite(0xffd28e,T.AdditiveBlending);
    flash.renderOrder=3;
    // A small repeating noise field breaks up each flame's silhouette. Scroll
    // the two scales at different speeds as the hot centre cools to embers.
    noise=new T.DataTexture(Uint8Array.from({length:64*64},()=>random()*256),64,64,T.RedFormat);
    noise.wrapS=noise.wrapT=T.RepeatWrapping;
    noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true;
    fire=batch(new T.IcosahedronGeometry(1,2),flames,new T.ShaderMaterial({
      transparent:true,depthWrite:false,toneMapped:false,
      uniforms:{billows:{value:noise},elapsed:{value:0}},
      vertexShader:`
        #include <common>
        #include <logdepthbuf_pars_vertex>
        varying vec3 local;
        varying vec2 field;
        varying float heat;
        void main(){
          local=position;
          field=vec2(position.x+.45*position.z,position.y+.32*position.z)*.065+instanceColor.gb;
          heat=instanceColor.r;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader:`
        #include <common>
        #include <logdepthbuf_pars_fragment>
        uniform sampler2D billows;
        uniform float elapsed;
        varying vec3 local;
        varying vec2 field;
        varying float heat;
        void main(){
          #include <logdepthbuf_fragment>
          vec2 p=field-vec2(.04,.16)*elapsed;
          float n=.6*texture2D(billows,p).r+.28*texture2D(billows,3.8*p+elapsed*.09).r+
                  .12*texture2D(billows,p*11.).r;
          float core=heat+.91*(n-.5)-.27*local.y-.28;
          vec3 tint=mix(vec3(.07,.018,.009),vec3(1.,.052,.003),smoothstep(.03,.47,core));
          tint=mix(tint,vec3(1.,.58,.03),smoothstep(.42,.80,core));
          tint=mix(tint,vec3(1.,.96,.62),smoothstep(.76,1.05,core));
          float opacity=smoothstep(.16,.65,n+.23*heat-.15*local.y)*smoothstep(0.,.22,heat);
          gl_FragColor=vec4(tint,opacity);
          #include <colorspace_fragment>
        }`
    }));
  }
  const dummy=new T.Object3D(),up=new T.Vector3(0,1,0),direction=new T.Vector3(),color=new T.Color();
  function place(x,y,z){
    const p=new T.Vector3(x,y,z);
    return effects.parent===root?p:p.applyQuaternion(root.quaternion).add(root.position);
  }
  function puff(blast){
    let item=smoke.find(p=>!p.object.visible);
    if(!item){
      if(smoke.length>=24)return;
      item={object:sprite(0x3c4148)};
      smoke.push(item);
    }
    const {object}=item;
    object.position.copy(place(burstX+(random()-.5)*(blast?1.8*burstScale:.48),blast?1.35:.93,
      blast?burstZ+(random()-.5)*3*burstScale:-halfLength*.73));
    object.visible=true;object.scale.setScalar(.1);object.material.opacity=0;
    object.material.rotation=random()*Math.PI;
    object.material.color.setHex(blast?0x252328:health<19?0x454447:0x999ca0);
    item.time=0;item.life=blast?3+random()*1.9:1.5+random();
    item.size=blast?(3.2+random()*2)*burstScale:1.05+random();
    item.vx=.27+random()*.42;item.vy=blast?1.65+random()*.81:.81+random()*.53;
  }
  function emit(pool,n,point,severity){
    if(pool.particles.length+n>pool.count)pool.particles.splice(0,pool.particles.length+n-pool.count);
    for(let i=0;i<n;i++){
      const flame=pool===fire,angle=random()*Math.PI*2;
      const speed=flame?random()*4*burstScale:2+random()*(4+severity*10);
      const velocity=new T.Vector3(Math.sin(angle)*speed,1+random()*(flame?5*burstScale:3+severity*5),Math.cos(angle)*speed);
      const position=point.clone();
      if(flame)position.z+=(random()*1.6-.8)*burstScale;
      pool.particles.push({position,velocity,seed:random(),time:0,life:flame?(.55+random()*.83)*Math.sqrt(burstScale):.23+random()*.57,
        size:flame?(.4+random()*.8)*burstScale:.09+random()*.34});
    }
  }
  function impact(u,v,severity,remaining,silent=false){
    if(disposed||!health)return;
    if(!effects.parent)(root.parent||root).add(effects);
    health=clamp(remaining,0,100);severity=clamp(severity,0,1);
    dent(u,v,severity);
    if(silent)return;
    if(!sparks)sparkBatch();
    emit(sparks,Math.ceil(6+severity*20),place(u,.55,v),severity);
    if(health===0){
      flare();
      age=0;nextSmoke=0;
      if(burstScale<1){burstX=u*.8;burstZ=v*.8;}
      flash.position.copy(place(burstX,1.63,burstZ));
      emit(fire,flames,place(burstX,1,burstZ),1);
      emit(sparks,Math.ceil(60*burstScale),place(burstX,1.15,burstZ),burstScale);
      for(let i=0;i<6*burstScale;i++)puff(true);
    }
    update(0);
  }
  function animate(pool,dt){
    const {mesh,particles}=pool,flame=pool===fire;
    let visible=0;
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i],t=(p.time+=dt)/p.life;
      if(t>=1){particles.splice(i,1);continue;}
      p.velocity.y-=(flame?2.5:13)*dt;
      p.position.addScaledVector(p.velocity,dt);
      dummy.position.copy(p.position);
      if(flame){
        dummy.quaternion.identity();
        const s=p.size*(.42+Math.sin(Math.PI*t**.66))*(1-t*t);
        dummy.scale.set(s,s*1.3,s);
        color.setRGB(1-t,p.seed,p.seed*.76);
      }else{
        const w=.031*(1-t);
        dummy.scale.set(w,p.size*(1-t),w);
        dummy.quaternion.setFromUnitVectors(up,direction.copy(p.velocity).normalize());
        color.setRGB(1,.19+.72*(1-t),.02+.3*(1-t));
      }
      dummy.updateMatrix();mesh.setMatrixAt(visible,dummy.matrix);mesh.setColorAt(visible++,color);
    }
    mesh.visible=visible>0;mesh.count=visible;
    if(visible)mesh.instanceColor.needsUpdate=mesh.instanceMatrix.needsUpdate=true;
  }
  function update(dt){
    if(disposed||!effects.parent)return;
    age+=dt;
    if(age<2)fire.mesh.material.uniforms.elapsed.value=age;
    if(flash)flash.visible=age<.42;
    if(flash?.visible){
      flash.scale.setScalar((6+11*age)*burstScale);
      flash.material.opacity=(1-age/.42)**2;
    }
    if(sparks)animate(sparks,dt);
    if(fire)animate(fire,dt);
    if((health>0&&health<=40)||age<4.2){
      nextSmoke-=dt;
      if(nextSmoke<=0){
        puff(health===0);nextSmoke=health===0?.13:.12+health*.006;
      }
    }
    for(const p of smoke){
      const o=p.object;
      if(!o.visible)continue;
      const t=(p.time+=dt)/p.life;
      if(t>=1){o.visible=false;continue;}
      o.position.x+=p.vx*dt;o.position.y+=p.vy*dt;
      o.material.rotation+=dt*.39;
      o.scale.setScalar(p.size*(.21+t));
      o.material.opacity=.76*Math.sin(t*Math.PI)**.65;
    }
  }
  function dispose(){
    if(disposed)return;
    disposed=true;effects.removeFromParent();
    for(const o of effects.children){
      if(o.isInstancedMesh){o.dispose();o.geometry.dispose();}
      o.material.dispose();
    }
    haze?.dispose();noise?.dispose();
  }
  return {impact,update,dispose};
}
