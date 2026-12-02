import * as T from 'three';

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
