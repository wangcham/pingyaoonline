import * as T from 'three';

export function createSilkLanternShade(){
 // Ribbed silk shades have a broad shoulder and a narrow foot.
 const ribs=[[0,-.5],[.26,-.47],[.39,-.38],[.49,-.18],[.475,-.16],[.5,0],[.475,.16],[.49,.18],[.39,.38],[.26,.47],[0,.5]];
 return new T.LatheGeometry(ribs.map(([x,y])=>new T.Vector2(x,y)),10);
}

// Stable room occupancy: roughly four in five windows are lit, without flicker
// or consuming the placement RNG used by the building generators.
export function windowLightLevel(x,y,z){
  let hash=Math.imul(Math.round(x*100),73856093)^Math.imul(Math.round(y*100),19349663)^Math.imul(Math.round(z*100),83492791);
  hash=Math.imul(hash^(hash>>>16),2246822519)>>>0;
  return hash%5===0?0:[.72,.9,1.08][hash%3];
}
export function createWindowMaterial(options={},level=1){
  const material=new T.MeshStandardMaterial({roughness:.4,emissive:'#ffe1a6',emissiveIntensity:0,...options});
  material.userData.windowBrightness=level;
  return material;
}
// Regional districts and streamed village tiles share the same original
// glass, frame and room-light mask. One batch owns at most four materials.
export function createSurveyWindowBatch(){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=96;const ctx=canvas.getContext('2d');
  ctx.fillStyle='#d2d1c4';ctx.fillRect(0,0,128,96);ctx.fillStyle='#526b74';ctx.fillRect(5,5,118,86);
  ctx.fillStyle='#879b9e';ctx.fillRect(8,8,53,33);ctx.fillRect(68,8,51,33);ctx.fillStyle='#d2d1c4';ctx.fillRect(61,5,5,86);ctx.fillRect(5,41,118,4);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  // A separate light mask keeps the frames dark and the room interiors warm.
  const glow=document.createElement('canvas');glow.width=128;glow.height=96;const gc=glow.getContext('2d');
  gc.fillStyle='#000000';gc.fillRect(0,0,128,96);gc.fillStyle='#fff4d9';
  for(const [x,y,w,h] of [[5,5,56,36],[66,5,57,36],[5,45,56,46],[66,45,57,46]])gc.fillRect(x,y,w,h);
  const glowMap=new T.CanvasTexture(glow);glowMap.colorSpace=T.SRGBColorSpace;
  const materials=new Map(),geometry=new T.PlaneGeometry(1,1),transform=new T.Object3D();
  let night=false;
  function setNight(value){
    night=value;
    for(const [level,mat] of materials)mat.emissiveIntensity=value?level:0;
  }
  function add(root,windows){
    const windowGroups=new Map();
    for(const p of windows){
      const level=p.level??windowLightLevel(p.x,p.y,p.z);
      if(!windowGroups.has(level))windowGroups.set(level,[]);
      windowGroups.get(level).push(p);
    }
    for(const [level,panes] of windowGroups){
      if(!materials.has(level)){
        const mat=createWindowMaterial({map:texture,roughness:.43,metalness:.06,emissiveMap:glowMap},level);
        mat.emissiveIntensity=night?level:0;
        materials.set(level,mat);
      }
      const pane=new T.InstancedMesh(geometry,materials.get(level),panes.length);
      pane.name='街坊住宅窗灯';
      panes.forEach((p,i)=>{
        transform.position.set(p.x,p.y,p.z);
        transform.rotation.set(0,p.angle,0);
        transform.scale.set(p.w,p.h,1);
        transform.updateMatrix();
        pane.setMatrixAt(i,transform.matrix);
      });
      pane.computeBoundingSphere();pane.receiveShadow=true;root.add(pane);
    }
  }
  return {add,setNight};
}

export function setWindowNight(root,night){
  root.traverse(object=>{
    for(const material of object.material?Array.isArray(object.material)?object.material:[object.material]:[]){
      if(material.userData.windowBrightness!==undefined)material.emissiveIntensity=night?material.userData.windowBrightness:0;
    }
  });
}

// Reuse a small, fixed light pool at nearby lanterns. Windows remain instanced;
// thousands of buildings do not each add a realtime light or a shadow map.
export function createLanternLighting(root,positions){
  const lights=Array.from({length:4},()=>{
    const light=new T.PointLight('#ffc778',0,16,2);light.name='古城灯笼近景暖光';light.visible=false;root.add(light);return light;
  });
  let night=false,lastUpdate=-Infinity;
  const nearest=Array(4).fill(null),distances=new Float64Array(4);
  return {setNight(value){night=value;lastUpdate=-Infinity;for(const light of lights){light.visible=false;light.intensity=0;}},update(camera,now){
    if(!night||now-lastUpdate<200)return;lastUpdate=now;
    nearest.fill(null);distances.fill(900);
    for(const p of positions){const distance=camera.position.distanceToSquared(p);if(distance>=distances[3])continue;
      let slot=3;while(slot>0&&distance<distances[slot-1]){distances[slot]=distances[slot-1];nearest[slot]=nearest[slot-1];slot--;}
      distances[slot]=distance;nearest[slot]=p;
    }
    lights.forEach((light,i)=>{const found=nearest[i];light.visible=!!found;light.intensity=found?32:0;if(found)light.position.copy(found);});
  }};
}
