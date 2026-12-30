import {trafficBody,carBlocksWalk} from './vehicle-body.js';
import * as T from 'three';
import {projectOnSegment} from './geography.js';
import {riderRoads} from './traffic-lanes.js';
import {stationApproach} from './station-crowd.js';
import {streetPopulation} from './street-life-rules.js';
import {createElectricBicycle} from './electric-bicycle.js';
import {westRoadSurfaceHeight} from './west-terrain.js';
import {paintBikePlate} from './bike-parking.js';

const maxStreetRiders=18,maxStreetCars=10;
const scooterAxles=[[0,-.575],[0,.575]],trikeAxles=[[0,-.575],[-.45,1.21],[.45,1.21]];
const sedanAxles=[[-.805,-1.32],[.805,-1.32],[-.805,1.32],[.805,1.32]];
const busAxles=[[-.94,-2],[.94,-2],[-.94,2],[.94,2]];

// Taper each section towards the roof. Only the wheels move independently.
function trafficSedan(paint,type){
  const parts=[];
  function box(x,y,z,w,h,d,color,top=1,depth=1,shift=0){
    const geometry=new T.BoxGeometry(w,h,d),p=geometry.attributes.position;
    if(top!==1||depth!==1){
      for(let i=0;i<p.count;i++)if(p.getY(i)>0){
        p.setX(i,p.getX(i)*top);p.setZ(i,p.getZ(i)*depth+shift);
      }
      geometry.computeVertexNormals();
    }
    parts.push({geometry:geometry.translate(x,y,z),color});
  }
  const trim=0x242e36,silver=0xc7ced0;
  if(type===4){
    box(0,.68,0,2.14,.89,6.6,0x428e80);
    box(0,1.75,0,2.12,1.32,6.55,0x2b4755,.97,.985);
    box(0,2.51,0,2.11,.27,6.54,0xf6f0de,.95,.98);
    box(0,2.71,.48,1.47,.18,2.25,0xc6d2cc);
    box(0,2.39,-3.26,1.51,.27,.07,trim);
    box(0,2.39,-3.31,.8,.07,.05,0xffbc4e);
    for(const s of [-1,1]){
      box(s*1.07,1.02,0,.04,.21,6.55,0xf4eacf);
      for(let i=-3;i<=3;i++)box(s*1.048,1.75,i*1.07,.055,1.26,.075,trim);
      box(s*.75,.7,-3.31,.42,.19,.05,0xfff4c6);
      box(s*.86,.76,3.31,.21,.38,.05,0xb51f25);
    }
    for(const z of [-2.57,1.1]){
      box(1.078,1.38,z,.05,2.04,.96,trim);
      for(const side of [-1,1])box(1.11,1.56,z+side*.22,.026,1.44,.37,0x324953);
    }
    return parts;
  }
  box(0,.29,0,1.68,.17,4.14,trim);
  box(0,.54,0,1.77,.46,4.34,paint,1.015);
  box(0,.84,0,1.8,.16,4.34,paint,.967,.93);
  box(0,1.17,.08,1.72,.51,2.96,0x314657,.84,.6,.085);
  box(0,1.45,.165,1.48,.075,1.83,paint,.96,.95);
  box(0,.405,2.176,1.74,.12,.065,trim);
  box(0,.75,2.174,1.41,.035,.034,silver);
  box(0,.39,-2.176,1.42,.135,.05,trim);
  box(0,.64,-2.181,.92,.18,.025,trim);
  box(0,.77,-2.181,1.61,.033,.026,silver);
  for(const s of [-1,1]){
    box(.665*s,.703,-2.184,.4,.132,.03,0xfff7d7);
    box(.665*s,.725,2.18,.43,.138,.03,0xcd2323);
    box(.542*s,.712,2.204,.126,.05,.01,0xffcf93);
    box(.69*s,.406,2.214,.153,.042,.01,0xac2722);
    box(.94*s,.998,-.93,.21,.114,.175,paint);
    box(.902*s,.4,0,.023,.064,2.06,trim);
    for(const z of [-.13,.95])box(.901*s,.816,z,.025,.034,.163,silver);
    for(const z of [-1.38,.16,1.44]){
      const post=new T.BoxGeometry(.065,.54,z===.16?.095:.16);
      post.rotateZ(s*.26).translate(.792*s,1.17,z);
      if(Math.abs(z)>1){
        const p=post.attributes.position;
        for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)-(p.getY(i)-.92)*(z>0?1:-1.29));
        post.computeVertexNormals();
      }
      parts.push({geometry:post,color:z===.16?trim:paint});
    }
  }
  if(type===3){
    box(0,1.58,.06,.64,.19,.3,0xffe682,.85);
    for(const s of [-1,1])box(s*.91,.69,0,.03,.22,2.64,0xe9e5d4);
  }
  if(type===5){
    for(const part of parts)part.geometry.scale(1.05,.84,1);
    for(const s of [-1,1])box(s*.52,.89,1.91,.058,.26,.08,trim);
    box(0,1.05,1.91,1.71,.07,.24,trim);
  }
  return parts;
}

// One atlas for all traffic, one number per pool slot. Only transform the
// four corners of each nearby plate, independent of vehicle model or colour.
function streetPlateBatch(group){
  const size=maxStreetCars+maxStreetRiders,cols=4,rows=Math.ceil(size/cols);
  const canvas=document.createElement('canvas');canvas.width=cols*256;canvas.height=rows*112;
  const ctx=canvas.getContext('2d'),indices=[];
  for(let i=0;i<size;i++){
    paintBikePlate(ctx,String(10000+(13518+i*13433)%90000),(i%cols)*256,Math.floor(i/cols)*112);
    const a=4*i;indices.push(a,a+2,a+1,a+2,a+3,a+1);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const g=new T.BufferGeometry(),v=new T.Vector3();
  const pos=new T.BufferAttribute(new Float32Array(size*12),3).setUsage(T.DynamicDrawUsage);
  const uv=new T.BufferAttribute(new Float32Array(size*8),2).setUsage(T.DynamicDrawUsage);
  g.setIndex(indices);g.setAttribute('position',pos);g.setAttribute('uv',uv);
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map}));
  mesh.name='街头车流 · 蓝色后牌';mesh.userData.vehiclePart=true;
  mesh.frustumCulled=false;group.add(mesh);
  let n=0;
  return {
    draw(id,quad,matrix){
      for(let j=0;j<4;j++){
        v.fromBufferAttribute(quad,j).applyMatrix4(matrix);
        pos.setXYZ(n,v.x,v.y,v.z);
        uv.setXY(n++,((id%cols)+(j%2))/cols,1-(Math.floor(id/cols)+(j>>1))/rows);
      }
    },
    finish(){
      mesh.visible=n>0;g.setDrawRange(0,n/4*6);
      if(n)pos.needsUpdate=uv.needsUpdate=true;
      n=0;
    }
  };
}

// Bake the seated pose once. A shared wheel batch still rolls with distance.
// Body colours vary without running skeletons or limb solvers on passing bikes.
function riderBatches(group,online=false){
  const batches=[],body=[],plates=[],tags=streetPlateBatch(group),matrix=new T.Matrix4();
  function batch(geometry,material,name,size=maxStreetRiders){
    const mesh=new T.InstancedMesh(geometry,material,size);
    mesh.name=name;mesh.userData.vehiclePart=true;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;
    mesh.receiveShadow=true;group.add(mesh);batches.push(mesh);
    return mesh;
  }
  function bake(parts){
    const positions=[],normals=[],colors=[],indices=[];
    for(const part of parts){
      const g=part.matrixWorld?part.geometry.clone().applyMatrix4(part.matrixWorld):part.geometry;
      const offset=positions.length/3;
      for(const i of g.index.array)indices.push(offset+i);
      positions.push(...g.attributes.position.array);
      normals.push(...g.attributes.normal.array);
      if(g.attributes.color)colors.push(...g.attributes.color.array);
      else{
        const c=new T.Color(part.color);
        for(let k=0;k<g.attributes.position.count;k++)colors.push(c.r,c.g,c.b);
      }
      g.dispose();
    }
    const g=new T.BufferGeometry();
    for(const [key,values] of [['position',positions],['normal',normals],['color',colors]]){
      g.setAttribute(key,new T.Float32BufferAttribute(values,3));
    }
    g.setIndex(indices);return g;
  }
  const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.68});
  let wheels,cycleWheels;
  const styles=[[0x32767c,0xd5c9ad],[0xd08a42,0x4e7185],[0xa34951,0x728982],[0x464f72,0xb56654]];
  if(online)styles.push([0x6d838a,0x8e413d]);
  for(const [i,[coat,paint]] of styles.entries()){
    const cargo=i===3;
    const bike=createElectricBicycle({coat,paint,cargo,pedal:i===4,traffic:true,number:String(23518+13433*i)});
    bike.setRiderMounted(true);bike.root.updateMatrixWorld(true);
    const parts=[],plate=bike.root.getObjectByName('电动车后牌');
    bike.root.traverseVisible(o=>{
      if(!o.isMesh||o===plate)return;
      if(o.parent.name.endsWith('-wheel')){
        if(i===4)cycleWheels??=batch(o.geometry.clone(),finish,'街头骑行 · 自行车轮',maxStreetRiders*2);
        else wheels??=batch(o.geometry.clone(),finish,'街头骑行 · 转动车轮',maxStreetRiders*3);
      }else parts.push(o);
    });
    body.push(batch(bake(parts),finish,cargo?'街头骑行 · 货运三轮车':i===4?'街头骑行 · 自行车':'街头骑行 · 戴盔居民'));
    plates.push(plate?.geometry.applyMatrix4(plate.matrixWorld).attributes.position);
    plate?.material.map.dispose();
    bike.root.traverse(o=>{
      if(o.geometry)o.geometry.dispose();
      if(o.material)o.material.dispose();
    });
  }
  const paints=[0xe2e5e5,0x395978,0x963e35];
  if(online)paints.push(0x258871,0x428e80,0xe27930);
  const sedans=paints.map((color,i)=>
    batch(bake(trafficSedan(color,i)),finish,'街头车流 · '+(['轿车','轿车','轿车','出租车','公交','跑车'][i]),maxStreetCars));
  const lights=online&&batch(new T.BoxGeometry(.32,.12,.04),new T.MeshBasicMaterial(),'车流灯光',maxStreetCars*4);
  const lampColor=new T.Color();
  const tires=batch(bake([.32,.209,.092].map((radius,i)=>({
    geometry:new T.CylinderGeometry(radius,radius,.205+i*.012,14).rotateZ(Math.PI/2),
    color:[0x242426,0xb5bdc0,0x454951][i]
  }))),finish,'街头车流 · 车轮',maxStreetCars*4);
  const sedanPlate=new T.PlaneGeometry(.444,.18).translate(0,.586,2.183).attributes.position;
  const busPlate=new T.PlaneGeometry(.444,.18).translate(0,.586,3.32).attributes.position;
  return {
    begin(){for(const b of batches)b.count=0;},
    draw(r){
      const {type,motor,axles}=r,m=r.pose.matrix;
      const b=motor?sedans[type]:body[type],plate=motor?(type===4?busPlate:sedanPlate):plates[type];
      const wheel=motor?tires:type===4?cycleWheels:wheels,radius=motor?.32:type===4?.332:.222;
      b.setMatrixAt(b.count++,m);
      if(plate&&r.distance<22**2)tags.draw(r.id,plate,m);
      if(lights&&motor&&(r.lights||r.braking||r.hazard)){
        for(const end of [-1,1])for(const side of [-1,1]){
          if(end<0&&!r.lights&&!r.hazard)continue;
          matrix.makeTranslation(side*(type===4?.79:.665),type===5?.60:.715,end*(type===4?3.35:2.224)).premultiply(m);
          lights.setColorAt(lights.count,lampColor.setHex(r.hazard?0xff9c17:end<0?0xfff5ce:r.braking?0xff3022:0xac2126));
          lights.setMatrixAt(lights.count++,matrix);
        }
      }
      for(const [x,z] of axles){
        matrix.makeRotationX(-r.travel/radius).setPosition(x,radius,z).premultiply(m);
        wheel.setMatrixAt(wheel.count++,matrix);
      }
    },
    finish(){
      tags.finish();
      for(const b of batches){
        b.visible=b.count>0;
        if(b.visible)b.instanceMatrix.needsUpdate=true;
        if(b.visible&&b.instanceColor)b.instanceColor.needsUpdate=true;
      }
    }
  };
}


// Each vehicle has a fixed path, spacing and phase in room time. A client
// samples only the cells it can see. No per-vehicle network updates.
export function streetTraffic(roads){
  const grid=riderRoads(roads);
  return (x,z,seconds,epoch)=>{
    const flow=Number.isFinite(epoch)?streetPopulation((epoch/60000+480)%1440).traffic:1;
    const bikes=[],cars=[];
    for(const {route,line} of grid.at(x,z)){
      const {motor,gate,name}=route;
      const {distance,t}=projectOnSegment([x,z],line);
      if(distance>58)continue;
      const station=name==='文景大道';
      if(station&&motor)continue;
      // 3 e-bikes per 120 m and 2 cars per 120 m in each direction.
      const gap=station?225:motor?60:40;
      const speed=motor?7.5:4.6;
      const [a,b]=route.runs[0].start;
      const seed=Math.round(a*17+b*31);
      const phase=seconds*speed+seed;
      const from=line.at+Math.max(0,t*line.length-58);
      const to=line.at+Math.min(line.length,t*line.length+58);
      for(let i=Math.ceil((from-phase)/gap);i*gap+phase<to;i++){
        const d=i*gap+phase-line.at;
        const px=line.start[0]+line.dx*d,pz=line.start[1]+line.dz*d;
        const range=(px-x)**2+(pz-z)**2;
        if(range>58**2||(!station&&stationApproach(px,pz)))continue;
        if(gate&&Math.hypot(px-gate.x,pz-gate.z)<12)continue;
        const id=Math.abs(seed+i)%maxStreetRiders;
        if((id*7%maxStreetRiders)/maxStreetRiders>=flow)continue;
        (motor?cars:bikes).push({x:px,z:pz,yaw:line.yaw,distance:range,speed,
          travel:seconds*speed,type:id%3,id:motor?maxStreetRiders+id%maxStreetCars:id,
          motor,axles:motor?sedanAxles:scooterAxles});
      }
    }
    const near=(a,b)=>a.distance-b.distance;
    return [...bikes.sort(near).slice(0,6),...cars.sort(near).slice(0,4)];
  };
}

// Keep a short interpolation buffer in room time. Two clients sampling the
// same snapshots see the same turn, stop and restart regardless of fps.
export function trafficFrames(){
  let frames=[];
  function receive(frame){
    if(!frame){frames=[];return;}
    if(frames.length&&frame.at<=frames.at(-1).at)return;
    frames.push({...frame,byId:new Map(frame.rows.map(row=>[row[0],row]))});
    if(frames.length>5)frames.shift();
  }
  function sample(x,z,seconds){
    if(!frames.length)return null;
    const time=seconds*1000-260;
    const b=frames.find(f=>f.at>=time)??frames.at(-1);
    const a=frames[frames.indexOf(b)-1]??b;
    const t=Math.max(0,Math.min(1,(time-a.at)/(b.at-a.at||1)));
    // Interpolate poses only. Lamps, stops and vehicle membership change at
    // their room timestamp, even if a faster connection knows the next frame.
    const current=time<b.at?a:b;
    const list=[];
    for(const state of current.rows){
      const [key,code]=state,old=a.byId.get(key)??state,row=b.byId.get(key)??state;
      const value=i=>old[i]+(row[i]-old[i])*t;
      const px=value(2)/100,pz=value(3)/100,distance=(x-px)**2+(z-pz)**2;
      if(distance>62**2)continue;
      const motor=code>=8,type=code%8,delta=(row[4]-old[4])/1000;
      const flags=state[6];
      list.push({key,x:px,z:pz,distance,motor,type,travel:value(5)/10,
        speed:time-b.at>250?0:(row[5]-old[5])*100/(b.at-a.at||1),
        yaw:old[4]/1000+t*Math.atan2(Math.sin(delta),Math.cos(delta)),activity:state[7],
        braking:flags&1,lights:current.lights,hazard:(flags&6)&&Math.floor(seconds*3)%2,
        id:motor?maxStreetRiders+key%maxStreetCars:key%maxStreetRiders,
        axles:motor?(type===4?busAxles:sedanAxles):type===3?trikeAxles:scooterAxles});
    }
    let cars=0,bikes=0;
    return list.sort((a,b)=>a.distance-b.distance).filter(v=>v.motor?++cars<=maxStreetCars:++bikes<=maxStreetRiders);
  }
  // Remove a claimed vehicle from the interpolation buffer immediately.
  function remove(key){
    for(const frame of frames){
      frame.rows=frame.rows.filter(row=>row[0]!==key);
      frame.byId.delete(key);
    }
  }
  return {receive,sample,remove};
}
export function createOnlineTraffic({scene,roads,ground,blocked}){
  const frames=trafficFrames(),group=new T.Group(),pose=new T.Object3D();
  group.name='联机街头车流';scene.add(group);
  const batches=riderBatches(group,true);
  const bodies=[];
  let previous=-Infinity,fallback;
  function update({x,z},seconds,epoch){
    if(Math.abs(seconds-previous)<1/30)return;
    previous=seconds;batches.begin();bodies.length=0;
    const shared=frames.sample(x,z,seconds);
    const vehicles=shared??(fallback??=streetTraffic(roads))(x,z,seconds,epoch);
    group.userData.vehicles=vehicles;
    for(const v of vehicles){
      if(!shared&&v.distance<(v.motor?3.5:1.6)**2)continue;
      const y=ground(v.x,v.z);
      if(blocked(v.x,y+.8,v.z))continue;
      if(shared&&v.motor)bodies.push({x:v.x,y,z:v.z,yaw:v.yaw,type:v.type});
      pose.position.set(v.x,y,v.z);pose.rotation.y=v.yaw;pose.updateMatrix();
      batches.draw({...v,pose});
    }
    batches.finish();
  }
  update.blocksWalk=(from,to)=>bodies.some(v=>carBlocksWalk(from,to,v.x,v.y,v.z,v.yaw,trafficBody(v.type)));
  update.remove=frames.remove;
  update.receive=frame=>{
    if(!frame)bodies.length=0;
    frames.receive(frame);
  };
  return update;
}

export function createBikeTraffic({scene,roads,ground,pavement,blocked,cars,player,view}){
  const grid=riderRoads(roads),group=new T.Group();
  group.name='平遥街头骑行';scene.add(group);
  const batches=riderBatches(group);
  function pool(size,motor){
    return Array.from({length:size},(_,i)=>{
      const type=i%(motor?3:4),trike=!motor&&type===3;
      return {id:motor?maxStreetRiders+i:i,motor,type,pose:new T.Object3D(),active:false,
        axles:motor?sedanAxles:trike?trikeAxles:scooterAxles,
        halfWidth:motor?.91:trike?.56:.4,front:motor?2.2:.82,rear:motor?2.2:trike?1.9:.87};
    });
  }
  const riders=pool(maxStreetRiders,false),autos=pool(maxStreetCars,true);
  const traffic=[...riders,...autos];
  group.userData.vehicles=traffic;
  // The signal controller already owns the central approaches.
  function reserved(route,x,z){
    return route.motor&&route.junction&&(x+1523)**2+(z-97)**2<190**2;
  }
  const last=new T.Vector3(Infinity,0,Infinity);
  let refill=0,pressure=0,low=false;
  function height(x,z,route,town){
    if(pavement.covers(x,z))return pavement(x,z);
    if(route.name==='下西关街')return westRoadSurfaceHeight(x,z);
    return ground(x,z)+(town?.176:.12);
  }
  function populate(eye,initial,limit,radius,fleet,motor){
    const candidates=[];
    for(const {route,line,index} of grid.at(eye.x,eye.z)){
      if(route.motor!==motor)continue;
      const {t,distance}=projectOnSegment([eye.x,eye.z],line);
      if(distance>radius)continue;
      const gap=motor?30:line.town?26:20;
      for(let step=-4;step<=4;step++){
        const s=t*line.length+step*gap+(Math.random()-.5)*gap;
        if(s<0||s>line.length||line.at+s>route.length-12)continue;
        const x=line.start[0]+line.dx*s,z=line.start[1]+line.dz*s;
        // Keep the opening clear, including the rear of cargo tricycles.
        // Nearby traffic should be leaving the barrier, not queuing at it.
        if(route.gate){
          const gx=x-route.gate.x,gz=z-route.gate.z;
          const distance=Math.hypot(gx,gz);
          if(distance<10||distance<55&&gx*line.dx+gz*line.dz<0)continue;
        }
        const d=Math.hypot(x-eye.x,z-eye.z);
        if(d>radius||d<(initial?6:radius*.78)||reserved(route,x,z))continue;
        // At the outer edge prefer traffic heading towards the player.
        // Otherwise half the slots immediately move back out of range.
        if(!initial&&(x-eye.x)*line.dx+(z-eye.z)*line.dz>0)continue;
        candidates.push({x,z,s,d,line,route,index});
      }
    }
    candidates.sort((a,b)=>a.d-b.d);
    let remaining=limit-fleet.filter(r=>r.active).length;
    for(const {x,z,s,line,route,index} of candidates){
      if(remaining<=0)break;
      if(traffic.some(r=>r.active&&Math.hypot(r.pose.position.x-x,r.pose.position.z-z)<
        (r.route===route?(motor?20:13):motor||r.motor?5:4)))continue;
      const y=height(x,z,route,line.town);
      if(y< -1||blocked(x,y+.8,z)||cars.contains(x,y+.8,z))continue;
      const r=fleet.find(r=>!r.active&&(!stationApproach(x,z)||(!r.motor&&r.type!==3)));
      if(!r)continue;
      const max=(motor?7.2:line.town?2.65:4.4)+Math.random()*1.55;
      Object.assign(r,{active:true,route,index,s,max,speed:max,travel:0,wait:0});
      r.pose.position.set(x,y,z);r.pose.rotation.y=line.yaw;
      remaining--;
    }
  }
  function advance(r,dt,eye,signals){
    const {route,pose}=r,pos=pose.position;
    let line=route.runs[r.index];
    const {dx,dz}=line;
    let gap=Infinity;
    function yieldTo(q,width,length){
      const x=q.x-pos.x,z=q.z-pos.z,along=x*dx+z*dz;
      if(along>0&&along<16&&Math.abs(x*dz-z*dx)<width&&Math.abs(q.y-pos.y)<2.4)gap=Math.min(gap,along-length);
    }
    if(cars.position)yieldTo(cars.position,cars.spec.halfWidth+r.halfWidth,cars.spec.halfLength+r.front+.55);
    if(!cars.driving)yieldTo(player.visible?player.position:eye,r.halfWidth+.32,r.front+.8);
    for(const other of traffic)if(other!==r&&other.active){
      yieldTo(other.pose.position,r.halfWidth+other.halfWidth+.04,r.front+other.rear+.75);
    }
    if(signals&&route.junction){
      const axis=route.name==='顺城北路'?1:0;
      const light=signals[axis],stop=(-1523-pos.x)*dx+(97-pos.z)*dz-(axis?11:17);
      if(stop>=0&&stop<18&&(!light.green||light.remaining<=5))gap=Math.min(gap,stop);
    }
    if(route.gate){
      const toGate=(route.gate.x-pos.x)*dx+(route.gate.z-pos.z)*dz;
      if(toGate>=0&&toGate<18)gap=Math.min(gap,toGate-r.front-2.5);
    }
    gap=Math.max(0,gap);
    r.speed=Math.min(r.max,r.speed+dt*1.6,Math.sqrt(5*gap));
    const ds=Math.min(gap,r.speed*dt);
    r.s+=ds;r.travel+=ds;
    while(r.s>line.length){
      r.s-=line.length;
      line=route.runs[++r.index];
      if(!line){r.active=false;return;}
    }
    const x=line.start[0]+line.dx*r.s,z=line.start[1]+line.dz*r.s;
    const y=height(x,z,route,line.town);
    if((r.motor&&line.town)||reserved(route,x,z)||y< -1||blocked(x,y+.85,z)||cars.contains(x,y+.8,z)){r.active=false;return;}
    pos.set(x,T.MathUtils.damp(pos.y,y,20,dt),z);
    const turn=line.yaw-pose.rotation.y;
    pose.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-12*dt));
  }
  return function update(dt,eye,minutes,entered,frameMs,signals){
    group.visible=entered&&eye.y-ground(eye.x,eye.z)<26;
    if(!group.visible)return;
    if(frameMs>0&&frameMs<250){
      pressure=T.MathUtils.clamp(pressure+(frameMs>34?1:frameMs<25?-.35:0),0,38);
      if(pressure>=38)low=true;
      if(pressure<=2)low=false;
    }
    const flow=streetPopulation(minutes).traffic;
    const sparse=stationApproach(eye.x,eye.z);
    const limit=sparse?2:Math.round((low?9:15)*(.12+.88*flow));
    const radius=cars.driving?66:50;
    const initial=last.distanceToSquared(eye)>38**2;
    last.copy(eye);
    const carLimit=sparse?0:Math.round((low?6:maxStreetCars)*(.12+.88*flow));
    for(const r of traffic)if(r.active){
      if(initial||r.pose.position.distanceToSquared(eye)>(radius+8)**2||
        (sparse&&(r.motor||r.type===3)))r.active=false;
    }
    refill-=dt;
    if(initial||refill<=0){
      if(riders.filter(r=>r.active).length<limit)populate(eye,initial,limit,radius,riders,false);
      if(autos.filter(r=>r.active).length<carLimit)populate(eye,initial,carLimit,radius,autos,true);
      refill=low?.65:.4;
    }
    batches.begin();
    const visible=[],vehicles=[];
    for(const r of traffic)if(r.active){
      r.distance=r.pose.position.distanceToSquared(eye);
      r.wait+=dt;
      if(r.motor||r.distance<20**2||r.wait>=(low?.10:.05)){
        advance(r,r.wait,eye,signals);
        r.wait=0;
      }
      if(r.active&&view.contains(r.pose,r.motor?2.55:r.axles===trikeAxles?2.15:1.3)){
        (r.motor?vehicles:visible).push(r);
      }
    }
    function draw(list,cap){
      list.sort((a,b)=>a.distance-b.distance);
      const count=Math.min(list.length,cap);
      for(let i=0;i<count;i++)batches.draw(list[i]);
      return count;
    }
    group.userData.drawn=draw(visible,Math.min(limit,low?5:8));
    group.userData.cars=draw(vehicles,Math.min(carLimit,low?3:5));
    group.userData.low=low;
    batches.finish();
  };
}
