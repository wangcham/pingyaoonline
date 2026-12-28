import * as T from 'three';
import {createCarEffects} from './car-effects.js';
import {vehicleById} from './fleet.js';

// Follow the same curved surface that was used to build each windscreen.
function blades(root,point){
  const geometry=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(2*8*6),3);
  geometry.setAttribute('position',positions.setUsage(T.DynamicDrawUsage));
  const lines=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0x181a1e}));
  lines.name='前窗雨刮';lines.frustumCulled=false;lines.userData.vehiclePart=true;root.add(lines);
  return {
    draw(seconds,rate){
      lines.visible=rate>0;
      if(!lines.visible)return;
      const a=.05+1.43*(.5-.5*Math.cos(seconds*rate*9));
      let i=0;
      for(const pivot of [-.82,.04])for(let j=0;j<8;j++)for(const tip of [0,1]){
        const t=(j+tip)/8;
        const [x,y,z]=point(pivot+.79*t*Math.cos(a),.05+.84*t*Math.sin(a));
        positions.setXYZ(i++,x,y+.014,z-.012);
      }
      positions.needsUpdate=true;
    },
    dispose(){lines.removeFromParent();lines.material.dispose();geometry.dispose();}
  };
}
const lampLevels={
  '日行灯导光片':[3.2,1.6],'近光投射透镜':[0,6],'尾部灯带':[.31,1.53,3.8],
  '骑行前灯':[.34,3.1],'骑行尾灯':[.25,1.4,3.6]
};
const combinedHeadlights=[3.2,5.2];
// Online models and peer clones share cached geometry. Only detach panels on
// the first impact, then restore the pristine template on free re-summon.
export function roadFeedback(model,id,remote=false){
  const {root,screenPoint}=model,spec=vehicleById.get(id);
  const lamps=[],owned=[];
  let effects,health=100,wipers,effectTime;
  function isolate(mesh,key){
    const source=mesh[key],copy=source.clone();
    if(key==='material')copy.onBeforeCompile=source.onBeforeCompile;
    mesh[key]=copy;
    owned.push(()=>{mesh[key]=source;copy.dispose();});
  }
  root.traverse(m=>{
    // Only the sedan has a separate low beam. Other front optics also
    // serve as running lights, so they need more output when lights turn on.
    const levels=id!=='sedan'&&m.material?.name==='日行灯导光片'?combinedHeadlights:lampLevels[m.material?.name];
    if(!levels)return;
    if(remote)isolate(m,'material');
    lamps.push([m,levels]);
  });
  function restore(){
    effects?.dispose();effects=null;effectTime=undefined;
    while(owned.length)owned.pop()();
    root.userData.wrecked=false;
  }
  return {
    update(dt,state,climate,seconds){
      const value=state?.health??100;
      if(value>health){
        restore();
        if(remote)for(const [m] of lamps)isolate(m,'material');
      }
      if(value<health){
        if(!effects){
          root.traverse(m=>{
            if(!m.userData.carPanel)return;
            isolate(m,'geometry');isolate(m,'material');
          });
          // Localize the flash on the damaged end, keeping the road in sight.
          const burstScale=T.MathUtils.clamp(spec.width*.5,.2,.38);
          effects=createCarEffects({root,halfWidth:spec.width,halfLength:spec.front,burstScale},true);
        }
        const hit=state.impact;
        const silent=!Number.isFinite(hit?.at)||seconds*1000-hit.at>750;
        effectTime=silent?seconds:Math.min(seconds,hit.at/1000);
        effects.impact((hit?.side??0)*spec.width*.86,(hit?.end??-1)*spec.front,
          Math.min(1,Math.sqrt((health-value)/70)),value,silent);
      }
      health=value;
      for(const [m,levels] of lamps)m.material.emissiveIntensity=!health?0:
        state?.braking&&levels[2]?levels[2]:levels[Number(!!climate.lights)];
      if(screenPoint&&climate.wipers&&!wipers)wipers=blades(root,screenPoint);
      wipers?.draw(seconds,health?climate.wipers:0);
      if(effects){
        // Render dt is capped, so it can stretch a brief flash over several
        // seconds on a slow device. Age the effect on the shared room clock.
        const elapsed=seconds-effectTime;
        effects.update(Number.isFinite(elapsed)?Math.max(0,elapsed):dt);
        effectTime=seconds;
      }
    },
    dispose(){restore();wipers?.dispose();}
  };
}
