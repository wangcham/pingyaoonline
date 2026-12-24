import * as T from 'three';

// One clock and a world-space lattice keep launches in sync for nearby players.
// Analytic paths also let a newly joined player see a burst already in flight.
export function festivalFireworks(root,texture,strings){
  const capacity=8192,geo=new T.BufferGeometry();
  const buffer=()=>new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  const positions=buffer(),colors=buffer();
  geo.setAttribute('position',positions);geo.setAttribute('color',colors);geo.setDrawRange(0,0);
  const sparks=new T.Points(geo,new T.PointsMaterial({map:texture,size:2.3,vertexColors:true,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  sparks.name='春节烟花';sparks.frustumCulled=false;root.add(sparks);
  const fire=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({map:texture,size:.135,vertexColors:true,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  fire.name='爆竹火星';fire.frustumCulled=false;root.add(fire);
  const embers=new T.BufferAttribute(new Float32Array(3*96),3).setUsage(T.DynamicDrawUsage);
  const emberColors=new T.BufferAttribute(new Float32Array(3*96),3).setUsage(T.DynamicDrawUsage);
  fire.geometry.setAttribute('position',embers);fire.geometry.setAttribute('color',emberColors);fire.geometry.setDrawRange(0,0);
  const palette=['#ffbd42','#ff3830','#ff67aa','#65fbd9','#a79aff'].map(hex=>new T.Color(hex));
  const rays=Array.from({length:76},(_,i)=>{
    const y=1-(i+.5)/38,r=Math.sqrt(1-y*y),a=i*2.39996;
    return new T.Vector3(r*Math.cos(a),y,r*Math.sin(a)).multiplyScalar(i%4===0?11:21+3*Math.sin(i*73));
  });
  let count=0,lastPop=-1;
  function dot(x,y,z,c,power){
    if(count>=capacity)return;
    positions.setXYZ(count,x,y,z);colors.setXYZ(count++,c.r*power,c.g*power,c.b*power);
  }
  function show(eye,ms){
    const cx=Math.round(eye.x/160),cz=Math.round(eye.z/160);
    count=0;
    for(let i=cx-2;i<=cx+2;i++)for(let j=cz-2;j<=cz+2;j++){
      const seed=Math.imul(i,73856093)^Math.imul(j,19349663);
      const phase=ms/1000+(seed&65535)*.013,cycle=Math.floor(phase/8),age=phase-cycle*8-1.25;
      if(age>2.65)continue;
      const a=seed+cycle*3.82,x=i*160+32*Math.cos(a),z=j*160+32*Math.sin(a);
      const fade=1-T.MathUtils.smoothstep(Math.hypot(eye.x-x,eye.z-z),235,305);
      if(!fade)continue;
      const height=73+19*Math.cos(a*3),color=palette[Math.abs(seed+cycle)%palette.length];
      if(age<0){
        for(let k=0;k<18;k++){
          const t=1+(age-k*.016)/1.25;
          if(t>0)dot(x+4*(t-1),24+(height-24)*t*(1.4-.4*t),z,palette[0],fade*(1-k/18)**2);
        }
        continue;
      }
      for(const [n,ray] of rays.entries()){
        for(let k=0;k<5;k++){
          const t=age-k*.037;
          if(t<0)continue;
          const radius=(1-Math.exp(-t*.82))/.82;
          const energy=fade*(1-T.MathUtils.smoothstep(1.1+.25*Math.sin(n),2.45,t))*(1-k/5)**2;
          dot(x+ray.x*radius+1.3*t,height+ray.y*radius-4.9*t*t,z+ray.z*radius,n%4?color:palette[0],energy*1.65);
        }
      }
    }
    geo.setDrawRange(0,count);positions.needsUpdate=colors.needsUpdate=true;
  }
  function crackle(eye,ms,sound){
    let n=0,nearest=Infinity;
    for(const p of strings){
      const d=(p.x-eye.x)**2+(p.z-eye.z)**2;
      if(d>45*45||n>=96)continue;
      const stage=(ms+p.phase)%12000;
      if(stage>=1350)continue;
      const pulse=Math.floor(stage/135),t=stage%135/135;
      nearest=Math.min(nearest,d);
      for(let k=0;k<12;k++){
        const a=k*2.4+pulse;
        embers.setXYZ(n,p.x+.32*t*Math.cos(a),p.y+.064*pulse+.28*t*Math.sin(a)-.12*t*t,p.z+.19*t*Math.sin(a*3));
        emberColors.setXYZ(n++,2*(1-t),(.31+.55*(k%2))*(1-t),.04);
      }
    }
    const tick=Math.floor(ms/135);
    if(nearest<32*32&&lastPop!==tick){sound?.(1-Math.sqrt(nearest)/32);lastPop=tick;}
    fire.geometry.setDrawRange(0,n);embers.needsUpdate=emberColors.needsUpdate=true;
  }
  return {setNight(night){sparks.visible=night;},update(eye,ms,sound){
    if(sparks.visible)show(eye,ms);
    crackle(eye,ms,sound);
  }};
}
