import * as T from 'three';
import {prepareResident,poseResident} from './pedestrians.js';
import {createOnlineTraffic} from './bike-traffic.js';
import {createPedestrianRig,createPedestrianView} from './street-character.js';
import {compilePlan,streetSchedule,expireReactions} from './street-plan.js';
import {pedestrianFallPose} from './street-life-rules.js';
export {streetSchedule};

export function createSharedCrowd({scene,camera,asset,roads,ground,blocked}){
  let solo,online;
  let conditions={};
  const events=new Map();
  const view=createPedestrianView(camera);
  const traffic=createOnlineTraffic({scene,roads,ground,blocked});
  const group=new T.Group();group.name='街道路人';scene.add(group);
  const active=new Map(),free=[];
  const source=asset.scene.getObjectByProperty('isSkinnedMesh',true).geometry;
  function obtain(style,role){
    let rig=free.pop();
    if(!rig){
      rig=createPedestrianRig(asset,style%6);
      // Three traverses hidden skeletons during the scene's matrix pass.
      // Only gate this avatar's render subtree. The root position, audio
      // lookup and camera test continue to run for every nearby resident.
      const refresh=rig.root.updateMatrixWorld;
      rig.root.updateMatrixWorld=function(force){
        if(this.visible)refresh.call(this,force);
      };
    }
    prepareResident(rig,source,style,role);
    return rig;
  }
  function recycle(id,rig){
    group.remove(rig.root);active.delete(id);
    free.push(rig);
  }
  function update(origin,seconds,epoch){
    traffic(origin,seconds,epoch);
    expireReactions(events,seconds);
    const schedule=online??(solo??=streetSchedule(roads));
    const candidates=schedule(origin.x,origin.z,seconds,epoch,events,conditions);
    const visible=candidates.filter(p=>{
      p.y=ground(p.x,p.z);
      return !blocked(p.x,p.y+1,p.z);
    });
    // Never trim the online cast by each viewer's distance rank.
    if(!online&&visible.length>36){visible.sort((a,b)=>a.range-b.range);visible.length=36;}
    const keep=new Set(visible.map(p=>p.id));
    for(const [id,rig] of active)if(!keep.has(id))recycle(id,rig);
    view.refresh(false);
    for(const p of visible){
      let rig=active.get(p.id);
      if(!rig){
        rig=obtain(p.style,p.role);
        active.set(p.id,rig);group.add(rig.root);
        rig.root.userData.residentId=p.id;rig.lastSample=-Infinity;
        rig.root.scale.setScalar(p.scale);
      }
      const root=rig.root;
      Object.assign(root.userData,{role:p.role,activity:p.activity,reaction:p.reaction,zone:p.zone});
      rig.fall=p.reaction==='impact'?p.progress*3.8:null;
      root.rotation.z=rig.fall===null?0:pedestrianFallPose(rig.fall);
      root.position.set(p.x,p.y,p.z);
      root.rotation.y=p.yaw;
      root.visible=view.contains(root);
      if(!root.visible)continue;
      const tick=Math.floor(seconds*15);
      if(p.range>18**2&&tick===rig.lastSample)continue;
      // A better round-trip sample may correct the clock backwards. Seek
      // the absolute gait, but never run the prop and pose fades in reverse.
      const elapsed=tick<rig.lastSample ? .4 : Math.min(.4,(tick-rig.lastSample)/15);
      rig.lastSample=tick;
      rig.overlay?.restore();
      rig.sampleAt(seconds,p.distance,p.speed,p.gesture,p.progress);
      poseResident(rig,elapsed,p.gesture,seconds,p.umbrella&&rig.fall===null);
      rig.carry?.();
    }
  }
  return {update,blocksWalk:traffic.blocksWalk,setTraffic:traffic.receive,removeTraffic:traffic.remove,receive(packet){
    if(packet.conditions)conditions=packet.conditions;
    for(const [id,event] of packet.updates)events.set(id,event);
  },setPlan(plan,reset=false){
    if(reset||!plan){
      events.clear();conditions={};
      // Reusing a resident id after reconnect does not imply continuity of
      // the room clock, fall, outfit or umbrella from the previous session.
      for(const [id,rig] of active)recycle(id,rig);
    }
    online=plan?compilePlan(plan):null;
  }};
}
