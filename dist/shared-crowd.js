import * as T from 'three';
import {dressResident} from './pedestrians.js';
import {createOnlineTraffic} from './bike-traffic.js';
import {createPedestrianRig,createPedestrianView} from './street-character.js';
import {compilePlan,streetSchedule} from './street-plan.js';
export {streetSchedule};

export function createSharedCrowd({scene,camera,asset,roads,ground,blocked}){
  let solo,online;
  const view=createPedestrianView(camera);
  const traffic=createOnlineTraffic({scene,roads,ground,blocked});
  const group=new T.Group();group.name='街道路人';scene.add(group);
  const active=new Map(),free=new Map();
  function obtain(style){
    const rig=free.get(style)?.pop();
    if(rig)return rig;
    const fresh=createPedestrianRig(asset,style%6);
    dressResident(fresh,style);
    fresh.fall=null;fresh.style=style;
    return fresh;
  }
  function recycle(id,rig){
    group.remove(rig.root);active.delete(id);
    if(!free.has(rig.style))free.set(rig.style,[]);
    free.get(rig.style).push(rig);
  }
  function update(origin,seconds,epoch){
    traffic(origin,seconds);
    const schedule=online??(solo??=streetSchedule(roads));
    const candidates=schedule(origin.x,origin.z,seconds,epoch);
    const visible=candidates.filter(p=>!blocked(p.x,ground(p.x,p.z)+1,p.z));
    // Never trim the online cast by each viewer's distance rank.
    if(!online&&visible.length>36){visible.sort((a,b)=>a.range-b.range);visible.length=36;}
    const keep=new Set(visible.map(p=>p.id));
    for(const [id,rig] of active)if(!keep.has(id))recycle(id,rig);
    view.refresh(false);
    for(const p of visible){
      let rig=active.get(p.id);
      if(!rig){
        rig=obtain(p.style);
        active.set(p.id,rig);group.add(rig.root);
        rig.root.userData.residentId=p.id;rig.lastSample=-Infinity;
        rig.root.scale.setScalar(p.scale);
      }
      const root=rig.root;
      root.position.set(p.x,ground(p.x,p.z),p.z);
      root.rotation.y=p.yaw;
      root.visible=view.contains(root);
      if(!root.visible)continue;
      const tick=Math.floor(seconds*15);
      if(p.range>18**2&&tick===rig.lastSample)continue;
      rig.lastSample=tick;
      rig.sampleAt(seconds,p.distance,p.speed,p.gesture,p.progress);
      rig.carry?.();
    }
  }
  return {update,setPlan(plan){online=plan?compilePlan(plan):null;}};
}
