import * as T from 'three';
import {moatReaches,moatSection,moatEvidence,moatRoadClear,moatPlantClear,planMoatLandscape,moatBridgeRampRun,moatBridgeDeckLift,moatBridgeLandingLift} from './moat-data.js';
import {isGateApproach} from './gate-approaches.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {createUrbanBatch} from './urban-batch.js';
import {createTreeBatch,createTreeDistanceLOD} from './vegetation.js';
import {westGroundHeight} from './west-terrain.js';
import {addSmallSouthBridge} from './small-south-bridge.js';
import {addYingxunMoatBridge,yingxunMoatBankWeight,yingxunMoatOpenApron} from './yingxun-moat-bridge.js';

export function moatTexture(kind){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d');
  c.fillStyle=kind==='water'?'#c1cec6':'#c8c5b9';c.fillRect(0,0,256,256);
  if(kind==='water'){
    for(let i=0;i<160;i++){const x=i*71%256,y=i*37%256;c.strokeStyle=i%3?'#e7eee052':'#526d6135';c.lineWidth=i%4===0?1.5:.6;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+7,y-2,x+15,y+2,x+24,y);c.stroke();}
  }else{
    for(let i=0;i<1800;i++){c.fillStyle=i%2?'#4c4f4316':'#ffffff20';c.fillRect(i*73%256,i*127%256,1,2);}
    if(kind!=='grass')for(let y=0;y<256;y+=32)for(let x=-64;x<256;x+=64){
      const left=x+(y%64?32:0),stone=(x+64)/64+y/32*4;
      c.fillStyle=['#756b5022','#ffffe629','#87908b32','#675f4835'][stone%4];c.fillRect(left+1,y+1,62,30);
      c.strokeStyle='#5a5e5366';c.lineWidth=1.4;c.strokeRect(left,y,64,32);
      c.strokeStyle='#fff6d246';c.beginPath();c.moveTo(left+2,y+2);c.lineTo(left+62,y+2);c.stroke();
    }
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4;return texture;
}

export function moatWaterMaterial(time,night){
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.13,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.moatTime=time;shader.uniforms.moatNight=night;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec2 moatPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nmoatPosition = position.xz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec2 moatPosition;\nuniform float moatTime;\nuniform float moatNight;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 current = moatPosition;
        float a = dot(current, vec2(.73, 1.85)) + moatTime * .9 + sin(current.x * .14) * 1.2;
        float b = dot(current, vec2(-1.07, 3.32)) - moatTime * 1.35;
        float c = dot(current, vec2(3.45, 6.8)) + moatTime * 1.7;
        float fine = 1.0 - smoothstep(.45, 2.6, fwidth(c));
        float broad = 1.0 - smoothstep(.5, 3.6, fwidth(a));
        float wave = sin(a) * .64 + sin(b) * .36;
        float sparkle = pow(max(0.0, wave + sin(c) * .12 * fine), 6.0) * broad;
        diffuseColor.rgb *= 1.0 + .11 * wave * broad;
        diffuseColor.rgb += mix(vec3(.085,.119,.133), vec3(.019,.031,.051), moatNight) * sparkle;
      `)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 ripple = vec3(cos(a) * .048 + cos(b) * .025, 0.0, cos(a) * .078 + cos(c) * .025 * fine);
        normal = normalize(normal + mat3(viewMatrix) * ripple * broad);
      `);
  };
  return material;
}

export function addMoatLandscape(scene){
  const root=new T.Group();root.name='古城四面护城河与河岸绿化';scene.add(root);
  const ground=westGroundHeight,plan=planMoatLandscape();
  const surfaces=createSurveySurfaces(root,{ground,textureFactory:moatTexture,tileScale:()=>2});
  const bank=createUrbanBatch(root,{ground,chunkSize:240}),detail=new T.Group();detail.name='河岸近景设施';root.add(detail);
  const chunkSize=240;
  const furniture=createUrbanBatch(detail,{ground,chunkSize}),trees=createTreeBatch(root,{ground,leafDensity:16,park:true,chunkSize});
  const points=[],widths=[];
  for(const reach of moatReaches)for(const [i,p]of reach.points.entries()){
    if(i===0&&points.length)continue;points.push(p);widths.push(reach.width);
  }
  if(Math.hypot(points[0][0]-points.at(-1)[0],points[0][1]-points.at(-1)[1])<.01){points.pop();widths.pop();}
  const joins=points.map((p,i)=>{
    const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];
    const al=Math.hypot(p[0]-a[0],p[1]-a[1]),bl=Math.hypot(b[0]-p[0],b[1]-p[1]);
    const na=[-(p[1]-a[1])/al,(p[0]-a[0])/al],nb=[-(b[1]-p[1])/bl,(b[0]-p[0])/bl];
    const len=Math.hypot(na[0]+nb[0],na[1]+nb[1]),n=len>.01?[(na[0]+nb[0])/len,(na[1]+nb[1])/len]:nb;
    const miter=Math.min(2,1/Math.max(.1,n[0]*nb[0]+n[1]*nb[1]));return n.map(v=>v*miter);
  });
  const slopePositions=[],slopeUV=[],slopeColors=[],waterPositions=[],waterColors=[];
  const wetStone=new T.Color('#676c53'),dampStone=new T.Color('#968c72'),dryStone=new T.Color('#c9bea6');
  const yingxunBankShades=['#797f7c','#8c928d','#9da39c','#c0beb2'].map(v=>new T.Color(v));
  const shallowWater=new T.Color('#738977'),deepWater=new T.Color('#486e66');
  function surfaceQuad(points,colors,positions,tints,uv){
    for(const i of [0,1,2,0,2,3]){
      const p=points[i],color=colors[i];positions.push(...p);tints.push(color.r,color.g,color.b);
      if(uv)uv.push(p[0]/2,(p[1]+p[2])/2);
    }
  }
  let bankSections=0,railSpans=0;
  for(let i=0;i<points.length;i++){
    const j=(i+1)%points.length,a=points[i],b=points[j],length=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.ceil(length/4),half=widths[i]/2;
    const blendAt=t=>yingxunMoatBankWeight(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);
    const at=(t,offset)=>{
      const shift=offset+Math.max(-1,Math.min(1,offset/half))*.52*blendAt(t);
      return [a[0]+(b[0]-a[0])*t+(joins[i][0]*(1-t)+joins[j][0]*t)*shift,a[1]+(b[1]-a[1])*t+(joins[i][1]*(1-t)+joins[j][1]*t)*shift];
    };
    const strip=(lo,hi,t0,t1,color,y,kind)=>surfaces.polygon([at(t0,lo),at(t1,lo),at(t1,hi),at(t0,hi)],color,y,kind);
    for(let k=0;k<steps;k++){
      const t0=k/steps,t1=(k+1)/steps,mid=(t0+t1)/2;
      const waterPoint=(t,off)=>{const q=at(t,off);return [q[0],ground(...q)+moatSection.waterLevel,q[1]];};
      const shore=Math.min(1.45,half*.4);
      const bands=[[-half,shallowWater],[-half+shore,deepWater],[half-shore,deepWater],[half,shallowWater]];
      for(let b=0;b<bands.length-1;b++){
        const [lo,near]=bands[b],[hi,far]=bands[b+1];
        surfaceQuad([waterPoint(t0,lo),waterPoint(t1,lo),waterPoint(t1,hi),waterPoint(t0,hi)],[near,near,far,far],waterPositions,waterColors);
      }
      for(const side of [-1,1]){
        const weight=blendAt(mid),coping=t=>at(t,side*(half+3.5-3.32*blendAt(t)));
        const p=coping(mid);
        const crossing=isGateApproach(...p,1.35)||!moatRoadClear(...p,1.4)||plan.bridges.some(q=>Math.hypot(q.x-p[0],q.z-p[1])<q.width/2+1.2);
        if(!crossing){
          const u=coping(t0),v=coping(t1),yaw=-Math.atan2(v[1]-u[1],v[0]-u[0]),len=Math.hypot(v[0]-u[0],v[1]-u[1]);
          bank.box('#727b68',(u[0]+v[0])/2,.22-.13*weight,(u[1]+v[1])/2,len+.025,.34-.13*weight,.58-.15*weight,yaw);
          bank.box('#b1b2a0',(u[0]+v[0])/2,.43-.22*weight,(u[1]+v[1])/2,len+.04,.12,.72-.21*weight,yaw);bankSections++;
          // Keep the low stone cap. Railings stop before the mapped bridge approaches.
          if(len>.18&&[u,v].every(q=>!isGateApproach(...q,1.35)&&moatRoadClear(...q,1.4))){
            const top=1.25-.22*weight,panels=Math.ceil(len/2.25);
            for(const y of [top-.43,top])furniture.box('#46534d',(u[0]+v[0])/2,y,(u[1]+v[1])/2,len+.015,.075,.085,yaw);
            for(let n=0;n<=panels;n++){
              const x=u[0]+(v[0]-u[0])*n/panels,z=u[1]+(v[1]-u[1])*n/panels;
              furniture.box('#515b54',x,top-.35,z,.105,.84,.105,yaw);
              furniture.box('#b3ab92',x,top+.085,z,.15,.07,.15,yaw);
            }
            railSpans+=panels;
          }
          bank.box('#59695c',(u[0]+v[0])/2,.09,(u[1]+v[1])/2,len,.06,.61,yaw);
          for(const t of [.2,.55,.9]){const q=[u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t];furniture.box('#7b8272',q[0],.497-.22*weight,q[1],.022,.012,.7-.21*weight,yaw);}
        }
        // Waterline, sloping stone revetment and the upper path occupy
        // different elevations, including below road bridges.
        const xyz=(t,off,y)=>{
          const w=blendAt(t),inner=off===3.8?3.8:off*.035;
          const q=at(t,side*(half+off+(inner-off)*w));
          return [q[0],ground(...q)+y,q[1]];
        };
        const levels=[[0,moatSection.waterLevel-.22,wetStone],[.85,moatSection.waterLevel*.76,dampStone],[3.15,-.03,dryStone],[3.8,.10,dryStone]];
        if(weight)levels.forEach((level,index)=>{level[2]=level[2].clone().lerp(yingxunBankShades[index],weight);});
        for(let b=0;b<levels.length-1;b++){
          const [lo,y,near]=levels[b],[hi,top,far]=levels[b+1];
          surfaceQuad([xyz(t0,lo,y),xyz(t1,lo,y),xyz(t1,hi,top),xyz(t0,hi,top)],[near,near,far,far],slopePositions,slopeColors,slopeUV);
        }
        const walk=at(mid,side*(half+5));
        if(!yingxunMoatOpenApron(...walk)&&!isGateApproach(...walk,2)&&moatRoadClear(...walk,.2)&&moatPlantClear(...at(mid,side*(half+7.4)),.1)){
          strip(side*(half+3.8),side*(half+6.2),t0,t1,'#b6b6a4',.08,'paving');
          const grass=at(mid,side*(half+8));
          if(moatPlantClear(...grass,.8))strip(side*(half+6.35),side*(half+9.6),t0,t1,k%3?'#7c8962':'#87926a',.062,'grass');
        }
        if(!crossing&&weight<.5&&k%9===3){
          const p=at(mid,side*(half-.2));
          for(let reed=0;reed<7;reed++){
            const x=p[0]+Math.sin(reed*2.4)*.34,z=p[1]+Math.cos(reed*2.4)*.34,height=.34+(reed%4)*.14;
            furniture.box(reed%2?'#687343':'#97905a',x,moatSection.waterLevel+height/2,z,.025,height,.025);
            if(reed%3===0)furniture.box('#695237',x,moatSection.waterLevel+height,z,.049,.13,.049);
          }
        }
      }
    }
  }
  const slopeGeo=new T.BufferGeometry();slopeGeo.setAttribute('position',new T.Float32BufferAttribute(slopePositions,3));slopeGeo.setAttribute('uv',new T.Float32BufferAttribute(slopeUV,2));slopeGeo.setAttribute('color',new T.Float32BufferAttribute(slopeColors,3));slopeGeo.computeVertexNormals();
  const slopeMap=moatTexture('stone'),slopeMesh=new T.Mesh(slopeGeo,new T.MeshStandardMaterial({vertexColors:true,map:slopeMap,bumpMap:slopeMap,bumpScale:.04,roughness:.9,side:T.DoubleSide}));slopeMesh.name='护城河下沉石岸坡';slopeMesh.receiveShadow=true;root.add(slopeMesh);
  const waterGeo=new T.BufferGeometry();waterGeo.setAttribute('position',new T.Float32BufferAttribute(waterPositions,3));waterGeo.setAttribute('color',new T.Float32BufferAttribute(waterColors,3));waterGeo.computeVertexNormals();
  const waterTime={value:0},waterNight={value:0},water=new T.Mesh(waterGeo,moatWaterMaterial(waterTime,waterNight));water.name='连续护城河水面';water.receiveShadow=true;root.add(water);
  const lenses=[];
  for(const b of plan.bridges){
    if(b.yingxun){addYingxunMoatBridge(root,ground,slopeMap);continue;}
    const yaw=-Math.atan2(b.dz,b.dx),nx=-b.dz,nz=b.dx;
    const p=(along,side)=>[b.x+b.dx*along+nx*side,b.z+b.dz*along+nz*side];
    // Clear deck with rails on the sides only, no posts across the approaches.
    if(b.smallSouth)addSmallSouthBridge(root,b);
    else bank.box('#a7a897',b.x,moatBridgeDeckLift-.09,b.z,b.length,.18,b.width,yaw);
    for(const side of b.culvert||b.smallSouth?[]:[-1,1]){
      const rail=p(0,side*(b.width/2+.12));
      bank.box('#b2b29e',rail[0],.38,rail[1],b.length,.23,.34,yaw);
      furniture.box('#bfc0aa',rail[0],1.22,rail[1],b.length,.14,.24,yaw);
      furniture.box('#969d8a',rail[0],.68,rail[1],b.length,.13,.20,yaw);
      const count=Math.ceil(b.length/2.3);
      for(let i=0;i<=count;i++){
        const q=p(-b.length/2+b.length*i/count,side*(b.width/2+.12));
        furniture.box('#b3b5a3',q[0],.78,q[1],.28,1.12,.28,yaw);
        furniture.box('#d0ceb8',q[0],1.38,q[1],.36,.16,.36,yaw);
        if(i<count){const q2=p(-b.length/2+b.length*(i+.5)/count,side*(b.width/2+.12));furniture.box('#a5aa97',q2[0],.94,q2[1],.12,.42,.12,yaw);}
      }
    }
    for(const side of [-1,1]){
      const a=p(side*b.length/2,-b.width/2),c=p(side*(b.length/2+moatBridgeRampRun),-b.width/2),d=p(side*(b.length/2+moatBridgeRampRun),b.width/2),e=p(side*b.length/2,b.width/2);
      const g=new T.BufferGeometry(),corners=[a,c,d,e];g.setAttribute('position',new T.Float32BufferAttribute(corners.flatMap((q,i)=>[q[0],ground(...q)+(i===0||i===3?moatBridgeDeckLift:moatBridgeLandingLift),q[1]]),3));g.setIndex(side===1?[0,2,1,0,3,2]:[0,1,2,0,2,3]);g.computeVertexNormals();const ramp=new T.Mesh(g,new T.MeshStandardMaterial({color:'#a7a897',roughness:.95,side:T.DoubleSide}));ramp.receiveShadow=true;root.add(ramp);
    }
  }
  for(const p of plan.trees)trees.tree({...p,form:p.seed%4===1?'willow':'broadleaf'},p.seed);
  for(const p of plan.shrubs)trees.shrub(p.x,p.z,p.width,p.height,.08);
  for(const {x,z,angle,dx,dz} of plan.furniture){
    if(isGateApproach(x,z,3.4))continue;
    const local=(u,v)=>[x+dx*u-dz*v,z+dz*u+dx*v];
    for(let n=0;n<5;n++){const q=local(0,-.26+n*.13);furniture.box('#8f7959',q[0],.51,q[1],2.1,.09,.1,angle);}
    for(const side of [-1,1]){const q=local(side*.78,0);furniture.box('#596357',q[0],.26,q[1],.1,.5,.52,angle);}
    const back=local(0,.3);for(const y of [.83,1.02])furniture.box('#8f7959',back[0],y,back[1],2.1,.14,.08,angle);
    const lamp=local(3.1,0);furniture.box('#525e51',lamp[0],.72,lamp[1],.14,1.42,.14);furniture.box('#687160',lamp[0],1.5,lamp[1],.38,.12,.38);
    lenses.push([lamp[0],ground(...lamp)+1.36,lamp[1]]);
    const bin=local(-2.6,.18);furniture.box('#596b59',bin[0],.48,bin[1],.5,.85,.5,angle);furniture.box('#a7aa95',bin[0],.94,bin[1],.56,.08,.56,angle);
  }
  // The planted strips share this batch with the walkway. Keep the
  // original two turf shades per vertex and tag only the grass material.
  for(const mesh of surfaces.finish().meshes){
    if(mesh.name==='卫星判读地表-grass')mesh.material.userData.moatTurf=true;
  }
  bank.finish();furniture.finish();
  const updateTrees=createTreeDistanceLOD(root,trees.finish(),plan.trees,ground,chunkSize,p=>p.seed);
  const lightMaterial=new T.MeshStandardMaterial({color:'#e8d9b0',emissive:'#ffce83',emissiveIntensity:0}),lightMesh=new T.InstancedMesh(new T.BoxGeometry(.22,.17,.22),lightMaterial,lenses.length),matrix=new T.Matrix4();
  lenses.forEach((p,i)=>{matrix.makeTranslation(...p);lightMesh.setMatrixAt(i,matrix);});lightMesh.name='沿河低位灯';detail.add(lightMesh);
  root.userData={...moatEvidence,trees:plan.trees.length,shrubs:plan.shrubs.length,benches:plan.furniture.length,bridges:plan.bridges,bankSections,railSpans,section:moatSection};
  let released=false;
  return {root,setNight(v){lightMaterial.emissiveIntensity=v?1.6:0;waterNight.value=Number(v);},update(camera,now=0){
    waterTime.value=now*.001;
    const visible=camera.position.y<(detail.visible?180:150);
    const changed=visible!==detail.visible;detail.visible=visible;
    return updateTrees(camera.position)||changed;
  },dispose(){
    if(released)return;released=true;root.removeFromParent();const geometries=new Set(),materials=new Set(),textures=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){materials.add(m);if(m.map)textures.add(m.map);}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());root.clear();
  }};
}
