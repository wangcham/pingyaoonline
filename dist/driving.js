import * as T from 'three';
import {createCarModel} from './car-models.js';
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
export function createDriving({scene,camera,roads,pavement,ground,blocked,min,max}){
  const lanes=roads.filter(([type,width])=>width>=3.5&&!['footway','steps','cycleway','pedestrian','path'].includes(type))
    .flatMap(([,width,,points])=>segments(points).map(line=>({line,width})));
  const {clamp,damp}=T.MathUtils;
  let model,spec,heading=0,speed=0,steer=0,driving=false,cockpit=false;
  let orbit=0,tilt=0,lookTime=0,followDistance=8,lastNight;
  const aim=new T.Vector3(),boom=new T.Vector3();
  const position=()=>model.root.position;
  function relative(x,z){
    const p=position(),dx=x-p.x,dz=z-p.z,c=Math.cos(heading),s=Math.sin(heading);
    return [dx*c-dz*s,dx*s+dz*c];
  }
  function contains(x,y,z){
    if(!model||Math.abs(position().y+.9-y)>1.1)return false;
    const [u,v]=relative(x,z);
    return Math.abs(u)<1.05&&Math.abs(v)<(spec.id==='l9'?2.65:2.45);
  }
  function nearby(p){
    if(!model||Math.abs(position().y-p.y)>3.5)return false;
    return Math.hypot(position().x-p.x,position().z-p.z)<8;
  }
  function clear(x,z,angle){
    const c=Math.cos(angle),s=Math.sin(angle),y=ground(x,z);
    if(x<min.x+3||x>max.x-3||z<min.z+3||z>max.z-3||y< -1)return false;
    for(const v of [-2.35,-1.2,0,1.2,2.35]){
      for(const u of [-.91,0,.91]){
        const px=x+c*u+s*v,pz=z-s*u+c*v;
        if(blocked(px,y+.8,pz)||Math.abs(ground(px,pz)-y)>.74||pavement.blocked(px,pz,y))return false;
      }
    }
    return true;
  }
  function findSpace(p,yaw){
    if(driving&&clear(p.x,p.z,heading))return [p.x,p.z,heading];
    const close=[];
    for(const {line,width} of lanes){
      const hit=projectOnSegment([p.x,p.z],line);
      if(hit.distance>65)continue;
      const [x,z]=sample(line,hit.t);
      let angle=Math.atan2(line.start[0]-line.end[0],line.start[1]-line.end[1]);
      if(Math.cos(angle-yaw)<0)angle+=Math.PI;
      close.push({x,z,angle,width,d:hit.distance});
    }
    close.sort((a,b)=>a.d-b.d);
    for(const {x,z,angle,width} of close.slice(0,8)){
      const c=Math.cos(angle),s=Math.sin(angle),lane=Math.min(2.6,width*.24);
      for(const along of [0,4.5,-4.5,9,-9]){
        for(const side of [lane,-lane,0]){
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
    const front=pavement(p.x-dx,p.z-dz),rear=pavement(p.x+dx,p.z+dz);
    p.y=(front+rear)*.5+.01;
    model.root.rotation.set(Math.atan2(front-rear,3),heading,0,'YXZ');
  }
  function spawn(choice,origin,yaw,night){
    const spot=findSpace(driving?position():origin,yaw);
    if(!spot)return false;
    if(model){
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
    spec=choice;
    model=createCarModel(spec.id);
    model.root.name='玩家车辆 · '+spec.name;
    model.root.traverse(o=>{if(o.isMesh)o.userData.vehiclePart=true;});
    scene.add(model.root);
    heading=spot[2];
    position().set(spot[0],0,spot[1]);
    align();
    speed=steer=orbit=tilt=lookTime=0;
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
    speed=steer=0;
    driving=false;
    setView(false);
    model.update(0,0,false,0,lastNight);
  }
  function turn(dx,dy){
    orbit-=dx*.003;
    if(cockpit)orbit=clamp(orbit,-1.42,1.42);
    tilt=clamp(tilt+dy*.003,-.24,cockpit?.36:.95);
    lookTime=1.1;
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
    // Limit each collision probe to 30 cm even on a slow rendering frame.
    const steps=Math.ceil(Math.abs(speed)*dt/.30),distance=speed*dt/steps;
    for(let i=0;i<steps;i++){
      const angle=heading+distance*Math.tan(steer)/(spec.id==='l9'?3.1:2.9);
      const p=position(),x=p.x-distance*Math.sin(angle),z=p.z-distance*Math.cos(angle);
      if(!clear(x,z,angle)){speed=0;return true;}
      p.x=x;p.z=z;heading=angle;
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
    const elevation=.30+tilt,radius=8+Math.abs(speed)*.045;
    boom.set(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation));
    let distance=radius;
    for(let i=1;i<=24;i++){
      const d=radius*i/24;
      if(blocked(aim.x+boom.x*d,aim.y+boom.y*d,aim.z+boom.z*d)){distance=Math.max(1,d-.42);break;}
    }
    followDistance=Math.min(distance,damp(followDistance,distance,6,dt));
    camera.position.copy(aim).addScaledVector(boom,followDistance);
    camera.position.y=Math.max(camera.position.y,ground(camera.position.x,camera.position.z)+.65);
    camera.lookAt(aim);
  }
  function update(dt,keys,night){
    if(!model)return;
    if(driving){
      const braking=dt>0&&move(dt,keys);
      model.update(speed,steer,braking,dt,night);
      follow(dt);
    }else if(lastNight!==night)model.update(0,0,false,0,night);
    lastNight=night;
  }
  return {spawn,nearby,contains,beside,park,turn,update,
    enter(){driving=true;followDistance=8;setView(false);},
    toggleView(){setView(!cockpit);},
    get position(){return model?.root.position;},get spec(){return spec;},get heading(){return heading;},
    get driving(){return driving;},get cockpit(){return cockpit;},get speed(){return speed;}};
}
