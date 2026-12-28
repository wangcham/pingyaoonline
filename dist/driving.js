import * as T from 'three';
import {createHelicopterFlight} from './helicopter-flight.js';
import {createCarEffects} from './car-effects.js';
import {grip,power,speedFactor,collisionLoss} from './vehicle-condition.js';
import {createCarModel} from './car-models.js';
import {segments,projectOnSegment,sample} from './geography.js';

export const vehicleCatalog=[
  {id:'sedan',name:'轿车',aliases:['汽车'],
    accel:6,limit:47,reverseLimit:10,turnBase:2.9,groundSpan:3,chase:8,eyePitch:.105,
    probeWidth:.94,probeZ:[-2.45,-1.2,0,1.2,2.45],halfWidth:1.08,halfLength:2.49},
  {id:'ebike',name:'电瓶车',width:.88,length:1.86,aliases:['踏板电瓶车','电动自行车','电动车','电单车','ebicycle'],
    accel:2.2,limit:25/3.6,reverseLimit:1.5,turnBase:1.15,groundSpan:1.15,chase:4,eyePitch:.35,
    probeWidth:.44,probeZ:[-.93,-.575,0,.575,.93],halfWidth:.44,halfLength:.93},
  {id:'bicycle',name:'自行车',aliases:['单车','脚踏车','bike'],width:.72,length:1.86,
    accel:1.45,limit:5.4,reverseLimit:1.2,turnBase:1.15,groundSpan:1.15,chase:4,eyePitch:.35,
    probeWidth:.36,probeZ:[-.94,-.575,0,.575,.94],halfWidth:.36,halfLength:.94},
  {id:'helicopter',name:'直升机',aliases:['民用直升机','飞机','heli'],limit:32,reverseLimit:9,
    chase:13,eyePitch:.08,halfWidth:1.05,halfLength:2.05},
  {id:'cart',name:'观光小巴',aliases:['小巴','古城电车','观光车','巴士','小巴士'],width:1.72,length:4.16,
    accel:2.4,limit:7,reverseLimit:2,turnBase:2.2,groundSpan:2.8,chase:7,eyePitch:.13,
    probeWidth:.83,probeZ:[-2.08,-1.4,0,1.4,2.08],halfWidth:.87,halfLength:2.1},
];
export function findVehicle(value){
  const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[\s._-]/g,'');
  const key=clean(value);
  return vehicleCatalog.find(v=>[v.id,v.name,...v.aliases].some(alias=>clean(alias)===key));
}

// The car's local forward axis is -Z. Positive heading and steering turn left.
export function createDriving({scene,camera,traveller,bikeRider=()=>null,roads,pavement,ground,blocked,min,max,belowGradeRoad=()=>false}){
  const lanes=roads.filter(([type,width])=>width>=3.5&&!['footway','steps','cycleway','pedestrian','path'].includes(type))
    .flatMap(road=>segments(road[3]).map(line=>({line,name:road[2],width:road[1],spawnOnCenter:road.spawnOnCenter})));
  const {clamp,damp}=T.MathUtils;
  let model,spec,heading=0,speed=0,steer=0,driving=false,cockpit=false;
  let orbit=0,tilt=0,lookTime=0,followDistance=8,lastNight;
  let effects,health=100,shake=0,impact=null,lastHit=null;
  const aim=new T.Vector3(),boom=new T.Vector3();
  const position=()=>model.root.position;
  const aircraft=createHelicopterFlight({pavement,ground,blocked,min,max});
  const isHelicopter=()=>spec?.id==='helicopter';
  const inAir=()=>isHelicopter()&&aircraft.airborne;
  function relative(x,z){
    const p=position(),dx=x-p.x,dz=z-p.z,c=Math.cos(heading),s=Math.sin(heading);
    return [dx*c-dz*s,dx*s+dz*c];
  }
  function contains(x,y,z){
    if(!model||Math.abs(position().y+.9-y)>1.1)return false;
    const [u,v]=relative(x,z);
    if(isHelicopter()&&v>1.5&&v<5.3&&y>position().y+.85)return Math.abs(u)<.35;
    return Math.abs(u)<spec.halfWidth&&Math.abs(v)<spec.halfLength;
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
  function contact(x,z,angle,shape=spec,fromY=model?.root.position.y){
    const c=Math.cos(angle),s=Math.sin(angle),y=ground(x,z,fromY);
    const w=shape.probeWidth,l=shape.probeZ.at(-1);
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
    for(const v of shape.probeZ){
      for(const u of [0,-w,w]){
        const px=x+c*u+s*v,pz=z-s*u+c*v;
        const groundY=ground(px,pz,y);
        const solid=blocked(px,y+.8,pz,groundY,shape.id);
        if(solid||Math.abs(groundY-y)>.74||pavement.blocked?.(px,pz,y,0)){
          return {u,v,normal:Math.abs(v)===l?1:.35,object:solid?'wall':'fixture'};
        }
      }
    }
    return null;
  }
  function findSpace(p,yaw,choice,preferredRoad){
    const clear=(x,z,a)=>choice.id==='helicopter'
      ?aircraft.canLand(x,z,a)
      :!contact(x,z,a,choice,p.y);
    if(driving&&clear(p.x,p.z,heading))return [p.x,p.z,heading];
    const close=[];
    for(const {line,name,width,spawnOnCenter} of lanes){
      const hit=projectOnSegment([p.x,p.z],line);
      if(hit.distance>65)continue;
      const [x,z]=sample(line,hit.t);
      let angle=Math.atan2(line.start[0]-line.end[0],line.start[1]-line.end[1]);
      if(Math.cos(angle-yaw)<0)angle+=Math.PI;
      close.push({x,z,angle,width,spawnOnCenter,d:hit.distance-(preferredRoad&&preferredRoad===name&&hit.distance<4?5:0)});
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
    const p=position(),dx=Math.sin(heading)*spec.groundSpan/2,dz=Math.cos(heading)*spec.groundSpan/2;
    const front=pavement(p.x-dx,p.z-dz,p.y),rear=pavement(p.x+dx,p.z+dz,p.y);
    p.y=(front+rear)*.5+.01;
    model.root.rotation.set(Math.atan2(front-rear,spec.groundSpan),heading,0,'YXZ');
  }
  let borrowed;
  // Roll a parked bike clear of its rack before handing over the throttle.
  // Use a nearby street tangent so W does not point into the shop behind it.
  function bikeStart(bike,choice,yaw){
    const {x,z,y}=bike.position;
    let best=10,road;
    for(const {line,width} of lanes){
      const {distance,t}=projectOnSegment([x,z],line);
      if(distance>=best)continue;
      best=distance;
      const [cx,cz]=sample(line,t);
      let angle=Math.atan2(line.start[0]-line.end[0],line.start[1]-line.end[1]);
      if(Math.cos(angle-yaw)<0)angle+=Math.PI;
      road={cx,cz,angle,width};
    }
    function clear(px,pz,angle){
      const dx=Math.sin(angle),dz=Math.cos(angle);
      return !contact(px,pz,angle,choice,y)&&!contact(px-dx*1.3,pz-dz*1.3,angle,choice,y);
    }
    if(road){
      const {cx,cz,angle,width}=road;
      const side=Math.sign((x-cx)*Math.cos(angle)-(z-cz)*Math.sin(angle));
      for(const d of [width*.32,width*.23,best-1.8,best-.9,best,0]){
        if(d<0||Math.abs(d-best)>5)continue;
        const px=cx+side*d*Math.cos(angle),pz=cz-side*d*Math.sin(angle);
        if(Math.hypot(px-x,pz-z)<5&&clear(px,pz,angle))return [px,pz,angle];
      }
    }
    for(const angle of [bike.yaw,bike.yaw+Math.PI,yaw,yaw+Math.PI]){
      for(const d of [0,1.25,2.25]){
        const px=x-d*Math.sin(angle),pz=z-d*Math.cos(angle);
        if(clear(px,pz,angle))return [px,pz,angle];
      }
    }
  }
  function takeBike(bike,yaw,night){
    if(driving||bike.slot.taken)return false;
    const choice=findVehicle(bike.slot.id);
    bike.slot.setTaken(true);
    pavement.invalidate();
    const spot=bikeStart(bike,choice,yaw);
    if(!spot){
      bike.slot.setTaken(false);pavement.invalidate();
      return false;
    }
    return spawn(choice,bike.position,yaw,night,undefined,spot,bike.slot);
  }
  function spawn(choice,origin,yaw,night,preferredRoad,start,slot){
    if(inAir())return false;
    const from=driving?position():origin,fromY=from.y;
    const spot=start??findSpace(from,yaw,choice,preferredRoad);
    if(!spot)return false;
    if(model){
      // Detach the reusable player skin before disposing vehicle resources.
      model.setRiderMounted?.(false);
      effects?.dispose();
      scene.remove(model.root);
      const resources=new Set();
      model.root.traverse(o=>{
        if(o.geometry)resources.add(o.geometry);
        if(o.material)for(const m of [o.material].flat()){
          resources.add(m);
          if(m.map)resources.add(m.map);
        }
      });
      for(const resource of resources)resource.dispose();
    }
    if(borrowed){borrowed.setTaken(false);pavement.invalidate();}
    borrowed=slot;
    spec=choice;
    model=createCarModel(spec.id,traveller,slot);
    model.root.name='玩家车辆 · '+spec.name;
    model.root.traverse(o=>{if(o.isMesh)o.userData.vehiclePart=true;});
    scene.add(model.root);
    heading=spot[2];
    position().set(spot[0],ground(spot[0],spot[1],fromY),spot[1]);
    if(isHelicopter())aircraft.place(model.root,heading);
    else align();
    followDistance=spec.chase;
    speed=steer=orbit=tilt=lookTime=0;
    health=100;impact=null;shake=0;lastHit=null;
    effects=choice.id==='sedan'?createCarEffects(model):null;
    model.setRiderMounted?.(driving,driving?bikeRider():null);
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
  function park(force=false){
    if(inAir()){
      if(!force)return false;
      aircraft.returnToLanding(model.root);
      heading=aircraft.heading;
    }
    speed=steer=shake=0;
    driving=false;
    model.setRiderMounted?.(false);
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
    if(Math.abs(velocity)<2.1||lastHit)return;
    // A badly damaged bicycle tops out below the sedan's parking threshold.
    // Apply the frame factor before testing impact severity.
    const loss=Math.min(health,collisionLoss(velocity*(spec.id==='sedan'?1:2),hit.normal,hit.object));
    if(!loss)return;
    lastHit=position().clone();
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
    effects?.impact(hit.u,hit.v,severity,health);
    impact={loss,health};
  }
  function move(dt,keys,weather){
    const traction=grip(weather);
    const forward=keys.has('KeyW'),reverse=keys.has('KeyS');
    const throttle=Number(forward)-Number(reverse);
    const wheel=Number(keys.has('KeyA'))-Number(keys.has('KeyD'));
    const emergencyBrake=keys.has('Space');
    const braking=emergencyBrake||(forward&&reverse)||throttle*speed<0;
    const magnitude=Math.abs(speed);
    let travel;
    steer=damp(steer,wheel*.55*Math.sqrt(traction)/(1+.008*magnitude*magnitude),9*traction,dt);
    if(braking||!throttle){
      const decel=emergencyBrake?23*traction:braking?16*traction:1.35+.035*magnitude;
      const previousSpeed=speed;
      const speedDrop=decel*dt;
      speed=magnitude<=speedDrop?0:speed-Math.sign(speed)*speedDrop;
      // Include the distance up to the instant of stopping, even on a slow frame.
      travel=(previousSpeed+speed)*.5*Math.min(dt,magnitude/decel);
    }else{
      speed=clamp(speed+throttle*(throttle>0?spec.accel:4)*power(health)*traction*dt,
        -Math.min(spec.reverseLimit,spec.limit*speedFactor(health)),spec.limit*speedFactor(health));
      travel=speed*dt;
    }
    if(!travel)return braking;
    // Limit each collision probe to 22 cm even on a slow rendering frame.
    const steps=Math.ceil(Math.abs(travel)/.22),distance=travel/steps;
    for(let i=0;i<steps;i++){
      const angle=heading+distance*Math.tan(steer)/spec.turnBase;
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
      camera.rotation.set(model.root.rotation.x-spec.eyePitch-tilt,angle,0,'YXZ');
      return;
    }
    aim.copy(p);aim.y+=1.12;
    const elevation=(health?.30:.42)+tilt,radius=health?spec.chase+Math.abs(speed)*.045:10;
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
  function update(dt,keys,night,weather){
    if(!model)return;
    impact=null;
    if(driving){
      let braking=false;
      if(health&&dt>0){
        const p=position();
        if(!inAir()||p.y-ground(p.x,p.z)<12)pavement.prepare?.(p.x,p.z,12);
        if(isHelicopter()){
          aircraft.step(model.root,dt,keys,spec);
          speed=aircraft.speed;heading=aircraft.heading;
        }else braking=move(dt,keys,weather);
      }
      if(health)model.update(speed,steer,braking,dt,night,weather);
      follow(dt);
      if(shake>0){
        camera.position.y+=Math.sin(shake*86)*shake*(cockpit?.25:.7);
        camera.rotation.z+=Math.sin(shake*59)*shake*.09;
        shake=Math.max(0,shake-dt*.68);
      }
    }else if(health&&(lastNight!==night||spec.id==='cart'))model.update(0,0,false,dt,night);
    effects?.update(dt);
    lastNight=night;
    return impact;
  }
  return {setCargo(shop){model?.setCargo?.(shop);},setGuests(on){model?.setGuests?.(on);},spawn,takeBike,nearby,contains,beside,park,turn,update,
    enter(){if(!model||!health)return false;driving=true;followDistance=spec.chase;model.setRiderMounted?.(true,bikeRider());setView(false);return true;},
    toggleView(){if(driving&&health)setView(!cockpit);},
    get health(){return health;},get destroyed(){return health===0;},
    get position(){return model?.root.position;},get spec(){return spec;},get heading(){return heading;},
    get airborne(){return inAir();},
    get flightHeight(){return isHelicopter()?Math.max(0,position().y-ground(position().x,position().z)):0;},
    get driving(){return driving;},get cockpit(){return cockpit;},get speed(){return speed;}};
}
