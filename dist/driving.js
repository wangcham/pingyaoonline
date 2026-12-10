import * as T from 'three';
import {createCarModel} from './car-models.js';
import {createCarEffects} from './car-effects.js';
import {segments,projectOnSegment,sample} from './geography.js';

export const vehicleCatalog=[
  {id:'su7',name:'小米 SU7',aliases:['xiaomisu7'],accel:7.2,limit:52},
  {id:'yu7',name:'小米 YU7',aliases:['xiaomiyu7'],accel:6.4,limit:48},
  {id:'i6',name:'理想 i6',aliases:['lixiangi6','lii6'],accel:5.8,limit:45},
  {id:'l9',name:'理想 L9',aliases:['lixiangl9','lil9'],accel:5.1,limit:43},
  {id:'model3',name:'特斯拉 Model 3',aliases:['teslamodel3','特斯拉3','毛豆3','m3'],accel:6.7,limit:50},
  {id:'modely',name:'特斯拉 Model Y',aliases:['teslamodely','特斯拉y','毛豆y','my'],accel:6,limit:47},
  {id:'330i',name:'宝马三系',aliases:['宝马3系','宝马','3系','三系','bmw3','bmw3series','bmw3系','bmw三系','宝马330i','宝马325i','325i'],accel:5.5,limit:49},
];
export function findVehicle(value){
  const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[\s._-]/g,'');
  const key=clean(value);
  return vehicleCatalog.find(v=>[v.id,v.name,...v.aliases].some(alias=>clean(alias)===key));
}

// The car's local forward axis is -Z. Positive heading and steering turn left.
export function createDriving({scene,camera,roads,pavement,ground,blocked,min,max,belowGradeRoad=()=>false}){
  const lanes=roads.filter(([type,width])=>width>=3.5&&!['footway','steps','cycleway','pedestrian','path'].includes(type))
    .flatMap(road=>segments(road[3]).map(line=>({line,width:road[1],spawnOnCenter:road.spawnOnCenter})));
  const {clamp,damp}=T.MathUtils;
  let model,spec,heading=0,speed=0,steer=0,driving=false,cockpit=false;
  let orbit=0,tilt=0,lookTime=0,followDistance=8,lastNight;
  let effects,health=100,shake=0,impact=null,lastHit=null;
  const aim=new T.Vector3(),boom=new T.Vector3();
  const position=()=>model.root.position;
  function relative(x,z){
    const p=position(),dx=x-p.x,dz=z-p.z,c=Math.cos(heading),s=Math.sin(heading);
    return [dx*c-dz*s,dx*s+dz*c];
  }
  function contains(x,y,z){
    if(!model||Math.abs(position().y+.9-y)>1.1)return false;
    const [u,v]=relative(x,z);
    return Math.abs(u)<model.halfWidth+.05&&Math.abs(v)<model.halfLength+.05;
  }
  function nearby(p){
    if(!model||Math.abs(position().y-p.y)>3.5)return false;
    return Math.hypot(position().x-p.x,position().z-p.z)<8;
  }
  // Clip each nearby obstacle edge against the moving car in its own frame.
  // The component along the obstacle normal determines impact severity.
  function edgeContact(edge,x,z,c,s,w,l){
    const {ax,az,bx,bz}=edge;
    const u=(ax-x)*c-(az-z)*s,v=(ax-x)*s+(az-z)*c;
    const du=(bx-ax)*c-(bz-az)*s,dv=(bx-ax)*s+(bz-az)*c;
    let lo=0,hi=1;
    if(Math.abs(du)<1e-8){
      if(Math.abs(u)>w)return null;
    }else{
      const a=(-w-u)/du,b=(w-u)/du;
      lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    }
    if(lo>hi)return null;
    if(Math.abs(dv)<1e-8){
      if(Math.abs(v)>l)return null;
    }else{
      const a=(-l-v)/dv,b=(l-v)/dv;
      lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    }
    if(lo>hi)return null;
    const t=(lo+hi)*.5;
    return {u:u+t*du,v:v+t*dv,normal:Math.abs(du)/Math.max(1e-8,Math.hypot(du,dv))};
  }
  function contact(x,z,angle,shape=model,fromY=model?.root.position.y){
    const c=Math.cos(angle),s=Math.sin(angle),y=ground(x,z,fromY);
    const w=shape.halfWidth,l=shape.halfLength;
    // Invisible world limits arrest movement without inflicting damage.
    if(x<min.x+3||x>max.x-3||z<min.z+3||z>max.z-3||y< -1&&!belowGradeRoad(x,z,y))return {boundary:true};
    let hit=null;
    if(pavement.carEdges)for(const edge of pavement.carEdges(x,z,y)){
      const h=edgeContact(edge,x,z,c,s,w,l);
      if(h&&(!hit||h.normal>hit.normal))hit=h;
    }
    if(hit)return hit;
    // Retain footprint, low fixture and terrain checks where there is no
    // visible wall at bumper height (e.g. the edge of a bridge).
    for(const v of [-l,l,-l*.5,l*.5,0]){
      for(const u of [0,-w,w]){
        const px=x+c*u+s*v,pz=z-s*u+c*v;
        if(blocked(px,y+.8,pz)||Math.abs(ground(px,pz,y)-y)>.74||pavement.blocked?.(px,pz,y,0)){
          return {u,v,normal:Math.abs(v)===l?1:.35};
        }
      }
    }
    return null;
  }
  function findSpace(p,yaw,shape){
    const clear=(x,z,a)=>!contact(x,z,a,shape,p.y);
    if(driving&&clear(p.x,p.z,heading))return [p.x,p.z,heading];
    const close=[];
    for(const {line,width,spawnOnCenter} of lanes){
      const hit=projectOnSegment([p.x,p.z],line);
      if(hit.distance>65)continue;
      const [x,z]=sample(line,hit.t);
      let angle=Math.atan2(line.start[0]-line.end[0],line.start[1]-line.end[1]);
      if(Math.cos(angle-yaw)<0)angle+=Math.PI;
      close.push({x,z,angle,width,spawnOnCenter,d:hit.distance});
    }
    close.sort((a,b)=>a.d-b.d);
    for(const {x,z,angle,width,spawnOnCenter} of close.slice(0,8)){
      const c=Math.cos(angle),s=Math.sin(angle),lane=Math.min(2.6,width*.24);
      for(const along of [0,4.5,-4.5,9,-9]){
        for(const side of (spawnOnCenter?[0]:[lane,-lane,0])){
          const cx=x+side*c-along*s,cz=z-side*s-along*c;
          if(Math.hypot(cx-p.x,cz-p.z)<3.4||!clear(cx,cz,angle))continue;
          return [cx,cz,angle];
        }
      }
    }
    // Isolated squares and courtyards can be well outside the mapped roads.
    for(const distance of [5,9,14])for(let i=0;i<8;i++){
      const a=yaw+i*Math.PI/4,x=p.x-distance*Math.sin(a),z=p.z-distance*Math.cos(a);
      if(clear(x,z,a))return [x,z,a];
    }
  }
  function align(){
    const p=position(),dx=Math.sin(heading)*1.5,dz=Math.cos(heading)*1.5;
    const front=pavement(p.x-dx,p.z-dz,p.y),rear=pavement(p.x+dx,p.z+dz,p.y);
    p.y=(front+rear)*.5+.01;
    model.root.rotation.set(Math.atan2(front-rear,3),heading,0,'YXZ');
  }
  function disposeCar(car){
    car.root.removeFromParent();
    const resources=new Set();
    car.root.traverse(o=>{
      if(o.geometry)resources.add(o.geometry);
      if(o.material)for(const m of [o.material].flat()){
        resources.add(m);
        if(m.map)resources.add(m.map);
      }
    });
    for(const resource of resources)resource.dispose();
  }
  function spawn(choice,origin,yaw,night){
    const next=createCarModel(choice.id);
    const from=driving?position():origin,fromY=from.y,spot=findSpace(from,yaw,next);
    if(!spot){disposeCar(next);return false;}
    if(model){
      effects.dispose();
      disposeCar(model);
    }
    spec=choice;
    model=next;
    model.root.name='玩家车辆 · '+spec.name;
    model.root.traverse(o=>{if(o.isMesh)o.userData.vehiclePart=true;});
    scene.add(model.root);
    heading=spot[2];
    position().set(spot[0],ground(spot[0],spot[1],fromY),spot[1]);
    align();
    speed=steer=orbit=tilt=lookTime=0;
    health=100;impact=null;shake=0;lastHit=null;
    effects=createCarEffects(model);
    model.setCockpit(cockpit);
    model.update(0,0,false,0,night);
    lastNight=night;
    return true;
  }
  function beside(teleport){
    const p=position(),s=Math.sin(heading),c=Math.cos(heading);
    for(const [u,v] of [[-2,0],[2,0],[-2,1.6],[2,1.6],[0,3.7],[0,-3.7]]){
      const x=p.x+c*u+s*v,z=p.z-s*u+c*v;
      if(teleport([x,p.y,z],[p.x-s,p.y,p.z-c],true))return true;
    }
    return false;
  }
  function setView(first){
    cockpit=first;
    orbit=tilt=lookTime=0;
    model.setCockpit(first);
  }
  function park(){
    speed=steer=shake=0;
    driving=false;
    setView(false);
    if(health)model.update(0,0,false,0,lastNight);
  }
  function turn(dx,dy){
    orbit-=dx*.003;
    if(cockpit)orbit=clamp(orbit,-1.42,1.42);
    tilt=clamp(tilt+dy*.003,-.24,cockpit?.36:.95);
    lookTime=1.1;
  }
  function collide(hit){
    const velocity=speed;
    speed=0;
    align();
    if(hit.boundary)return;
    const force=Math.abs(velocity)*(.18+.82*hit.normal);
    // Ignore parking taps and sustained throttle against the same wall.
    // Full-on impacts around 100 km/h exhaust an undamaged car in one hit.
    if(force<=2.6||lastHit)return;
    lastHit=position().clone();
    const loss=Math.min(health,Math.max(1,Math.round((force-2.6)**2*.16)));
    health-=loss;
    const severity=Math.min(1,force/28);
    shake=.025+.24*severity;
    if(!health){
      steer=0;
      setView(false);
      followDistance=8;
    }else{
      // Back off along the last safe path without pushing through anything
      // behind the bumper. A held movement key alone cannot drain health.
      const p=position(),amount=Math.sign(velocity)*Math.min(.21,force*.014);
      const x=p.x+amount*Math.sin(heading),z=p.z+amount*Math.cos(heading);
      if(!contact(x,z,heading)){p.x=x;p.z=z;align();}
    }
    effects.impact(hit.u,hit.v,severity,health);
    impact={loss,health};
  }
  function move(dt,keys){
    const throttle=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
    const wheel=Number(keys.has('KeyA'))-Number(keys.has('KeyD'));
    const braking=keys.has('Space')||throttle*speed<0;
    const magnitude=Math.abs(speed);
    steer=damp(steer,wheel*.55/(1+.008*magnitude*magnitude),9,dt);
    if(braking||!throttle){
      const decel=keys.has('Space')?14:braking?10:1.35+.035*magnitude;
      speed=Math.sign(speed)*Math.max(0,magnitude-decel*dt);
    }else{
      speed=clamp(speed+throttle*(throttle>0?spec.accel:4)*dt,-10,spec.limit);
    }
    if(!speed)return braking;
    // A swept rectangle is sampled in small increments, including slow frames.
    const steps=Math.ceil(Math.abs(speed)*dt/.22),distance=speed*dt/steps;
    for(let i=0;i<steps;i++){
      const angle=heading+distance*Math.tan(steer)/(spec.id==='l9'?3.1:2.9);
      const p=position(),x=p.x-distance*Math.sin(angle),z=p.z-distance*Math.cos(angle);
      const hit=contact(x,z,angle);
      if(hit){collide(hit);return true;}
      p.x=x;p.z=z;heading=angle;
      if(lastHit&&p.distanceToSquared(lastHit)>.64)lastHit=null;
    }
    align();
    return braking;
  }
  function follow(dt){
    const p=position();
    lookTime-=dt;
    if(lookTime<=0&&Math.abs(speed)>.5){
      orbit=damp(Math.atan2(Math.sin(orbit),Math.cos(orbit)),0,4,dt);
      tilt=damp(tilt,0,4,dt);
    }
    const angle=heading+orbit;
    if(cockpit){
      camera.position.copy(model.eye).applyQuaternion(model.root.quaternion).add(p);
      camera.rotation.set(model.root.rotation.x-.105-tilt,angle,0,'YXZ');
      return;
    }
    aim.copy(p);aim.y+=1.12;
    const elevation=(health?.30:.42)+tilt,radius=health?8+Math.abs(speed)*.045:10;
    boom.set(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation));
    let distance=radius;
    for(let i=1;i<=24;i++){
      const d=radius*i/24;
      if(blocked(aim.x+boom.x*d,aim.y+boom.y*d,aim.z+boom.z*d)){distance=Math.max(1,d-.42);break;}
    }
    followDistance=Math.min(distance,damp(followDistance,distance,6,dt));
    camera.position.copy(aim).addScaledVector(boom,followDistance);
    camera.position.y=Math.max(camera.position.y,ground(camera.position.x,camera.position.z,p.y)+.65);
    camera.lookAt(aim);
  }
  function update(dt,keys,night){
    if(!model)return;
    impact=null;
    if(driving){
      const braking=health>0&&dt>0&&move(dt,keys);
      if(health)model.update(speed,steer,braking,dt,night);
      follow(dt);
      if(shake>0){
        camera.position.y+=Math.sin(shake*86)*shake*(cockpit?.25:.7);
        camera.rotation.z+=Math.sin(shake*59)*shake*.09;
        shake=Math.max(0,shake-dt*.68);
      }
    }else if(health&&lastNight!==night)model.update(0,0,false,0,night);
    effects.update(dt);
    lastNight=night;
    return impact;
  }
  return {spawn,nearby,contains,beside,park,turn,update,
    enter(){if(!model||!health)return false;driving=true;followDistance=8;setView(false);return true;},
    toggleView(){if(driving&&health)setView(!cockpit);},
    get health(){return health;},get destroyed(){return health===0;},
    get position(){return model?.root.position;},get spec(){return spec;},get heading(){return heading;},
    get driving(){return driving;},get cockpit(){return cockpit;},get speed(){return speed;}};
}
