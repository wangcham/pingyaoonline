import {westRoadSurfaceHeight,westGroundHeight} from './west-terrain.js';
import {createElectricBicycle} from './electric-bicycle.js';
import * as T from 'three';
import {createPedestrianRig} from './street-character.js';
import {streetPopulation,pedestrianImpact,pedestrianFallPose} from './street-life-rules.js';

export const junctionReview={name:'动态交通 · 顺城北路与下西关街',address:'模拟信号配时 · 二中东侧',keywords:'红绿灯 过街 车流 盲道 行人护栏 排水口',eye:[-1556,5,106],target:[-1523,2,96]};
// Simulated 80 s cycle. The narrow median at the bend calls for separate
// protected movements; the two turning paths never receive green together.
export function junctionPhase(seconds,axis,approach=2){
  const t=seconds%80;
  function light(start,end,yellow){
    const green=t>=start&&t<end,amber=t>=end&&t<end+yellow;
    const next=green?end:amber?end+yellow:t<start?start:80+start;
    return {green,amber,remaining:Math.ceil(next-t)};
  }
  const through=axis?light(44,54,3):light(0,18,3);
  const left=axis?(approach===2?light(24,29,2):light(34,39,2)):null;
  const crossing=light(60,76,0);
  return {...through,left,walk:crossing.green,walkRemaining:crossing.remaining};
}
export function junctionAdvance(v,limit,dt){
  const gap=Math.max(0,limit-v.s);
  v.speed=Math.min(v.speed+2.3*dt,v.max,Math.sqrt(6*gap));
  v.s+=Math.min(gap,v.speed*dt);
}
export function createJunctionLife(scene,roads,ground,asset,cars,view){
  const group=new T.Group();group.name='下西关街动态交通';scene.add(group);
  const north=roads.filter(r=>r[2]==='顺城北路').map(r=>r[3]);
  const west=roads.filter(r=>r[2]==='下西关街').sort((a,b)=>a[3][0][0]-b[3][0][0]);
  const eastbound=west[0][3].concat(west[1][3].slice(1));
  const box=new T.BoxGeometry(),materials=new Map();
  function block(parent,x,y,z,w,h,d,color){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color}));
    const mesh=new T.Mesh(box,materials.get(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
  }
  const tailLights=new T.MeshStandardMaterial({color:0x98221e,emissive:0xf32212});
  const brakeLights=new T.MeshStandardMaterial({color:0xf13020,emissive:0xff1808,emissiveIntensity:2.8});
  function driveVehicle(v,limit,dt){
    const before=v.speed;
    junctionAdvance(v,limit,dt);
    const braking=v.speed<.05||v.speed<before-.001;
    for(const lamp of v.rear)lamp.material=braking?brakeLights:tailLights;
    v.stopLamp.visible=braking;
  }
  function makeVehicle(kind){
    const rear=[];
    const root=new T.Group(),bus=kind===2,truck=kind===3,l=bus?8:truck?5:4.5,w=bus?2.35:1.86;
    root.name=['私家车','出租车','公交车','小货车','私家车'][kind];
    const paint=[0xd4d7d8,0x34a895,0x8accc7,0x3975a1,0x394453][kind];
    block(root,0,.64,0,w,.67,l,paint);
    block(root,0,bus?1.81:1.18,truck?-1.46:0,w-.15,bus?1.65:.59,truck?1.6:bus?l-.22:2.65,0x304352);
    block(root,0,bus?2.67:1.5,truck?-1.46:0,w-.14,.11,truck?1.7:bus?l:2.5,paint);
    if(truck)block(root,0,1.54,.91,w,1.65,3.1,0xd3d3cc);
    if(kind===1)block(root,0,1.65,0,.8,.21,.32,0xffcd4b);
    for(const side of [-1,1]){
      if(bus)for(let i=-3;i<=3;i++)block(root,side*(w/2-.06),1.8,i,.055,1.66,.09,paint);
      for(const end of [-1,1]){
        const tire=new T.Mesh(new T.CylinderGeometry(.34,.34,.23,14),materials.get(0x304352));
        tire.rotation.z=Math.PI/2;tire.position.set(side*(w/2-.08),.35,end*l*.31);root.add(tire);
      }
      const lamp=block(root,side*.64,.72,l/2,.33,.17,.04,0xbd3026);
      lamp.name='后组合灯';rear.push(lamp);
      block(root,side*.64,.72,-l/2,.33,.17,.04,0xfff4ce).material=headlights;
    }
    const stopLamp=block(root,0,bus?2.45:truck?2.22:1.35,truck?2.48:bus?3.93:1.35,.46,.065,.05,0xbd3026);
    stopLamp.name='高位刹车灯';stopLamp.material=brakeLights;
    root.traverse(m=>m.userData.vehiclePart=true);group.add(root);
    return {root,rear,stopLamp,l,max:bus?7:9,speed:0};
  }
  const headlights=new T.MeshStandardMaterial({color:0xfff3d8,emissive:0xffedbf});
  // Sample both sides of each stripe on the crowned asphalt. The old flat
  // decals sat below the centre of the road and floated over the gutters.
  const positions=[],colors=[];
  function stripe(sample,start,end,left,right,color){
    const tint=new T.Color(color);
    function vertex(s,u){
      const {x,y,z}=sample(s,u);
      positions.push(x,y+.013,z);colors.push(tint.r,tint.g,tint.b);
    }
    const n=Math.max(1,Math.ceil(Math.abs(end-start)/1.25));
    for(let j=0;j<n;j++){
      const a=start+(end-start)*j/n,b=start+(end-start)*(j+1)/n;
      vertex(a,left);vertex(a,right);vertex(b,left);
      vertex(b,left);vertex(a,right);vertex(b,right);
    }
  }
  function paintApproach(sample,axis,stop,offset){
    const chalk=0xe0ddcb;
    for(let k=0;k<8;k++){
      const left=axis?-4.6+k*1.15:k*.54;
      stripe(sample,stop-.3,stop,left,left+(axis?1.15:.54),chalk);
    }
    // A worn through arrow with a separate left branch on the inner lane.
    const arrow=(lateral,turn)=>{
      const base=stop-8;
      stripe(sample,base,base+2.65,lateral-.085,lateral+.085,chalk);
      for(let k=0;k<10;k++){
        const half=.48-.044*k;
        if(turn)stripe(sample,base+2.47-half,base+2.47+half,lateral-.15-k*.085,lateral-.055-k*.085,chalk);
        else stripe(sample,base+2.56+k*.112,base+2.68+k*.112,lateral-half,lateral+half,chalk);
      }
      if(turn)stripe(sample,base+2.39,base+2.56,lateral-.3,lateral+.08,chalk);
    };
    arrow(offset,false);
    if(axis){
      arrow(-3.14,true);
      // Each mapped carriageway has its own centre line. Keep both sets of
      // markings within their 4.5 m half-width instead of crossing the median.
      for(let k=0;k<9;k++){
        const lateral=(k-4)*.97;
        stripe(sample,stop+1.1,stop+4,lateral-.245,lateral+.245,k%3?chalk:0xc9c7b7);
      }
      for(let k=0;k<12;k++){
        const to=stop-4*k;
        stripe(sample,to-(k<4?4:2.2),to,-1.59,-1.46,k%4?chalk:0xc7c5b9);
        stripe(sample,to-3.98,to,2.42,2.55,k%5?chalk:0xc9c4b1);
      }
    }
    if(!axis){
      for(let k=0;k<19;k++){
        const from=stop-2.35*(k+1),to=from+2.35;
        for(const side of [-1,1])stripe(sample,from,to,side*.105,side*.23,k%5===1?0xbda055:0xd6b456);
        stripe(sample,from,to-(k%4===1?.13:.01),3.23,3.34,k%3?chalk:0xbdbbaa);
      }
    }
  }
  const lanes=[eastbound,[...eastbound].reverse(),...north].map((points,i)=>{
    const axis=i>>1,offset=axis?0:2.05;
    const path=points.map(([x,z])=>new T.Vector3(x,0,z));
    const center=path.findIndex(p=>Math.abs(p.x+1523)<6&&Math.abs(p.z-97)<2);
    const distances=[0];
    for(let j=1;j<path.length;j++)distances.push(distances[j-1]+path[j].distanceTo(path[j-1]));
    const origin=distances[center],stop=axis?-10:-16;
    function sample(s,lateral=offset){
      const d=origin+s;
      let j=1;while(j<path.length-1&&distances[j]<d)j++;
      const a=path[j-1],b=path[j],len=distances[j]-distances[j-1],dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
      const x=a.x+dx*(d-distances[j-1])-dz*lateral,z=a.z+dz*(d-distances[j-1])+dx*lateral;
      const lift=axis?.121:westRoadSurfaceHeight(x,z)-westGroundHeight(x,z);
      const deck=Math.abs(s)<(axis?5:7)?.155:0;
      return {x,z,y:ground(x,z)+Math.max(deck,lift)+.004,yaw:Math.atan2(-dx,-dz)};
    }
    const p=sample(stop+3,axis?5.2:5.45),pole=new T.Group();group.add(pole);
    pole.position.set(p.x,p.y,p.z);pole.rotation.y=p.yaw;
    block(pole,0,2.55,0,.14,5.1,.14,0x777f81);
    block(pole,-1.65,5,0,3.45,.11,.12,0x777f81);
    pole.name='路口信号杆';
    const cameraBody=block(pole,-.48,5.26,.18,.23,.2,.48,0xd1d3cb);
    cameraBody.name='交通监控摄像头';cameraBody.rotation.x=.21;
    block(pole,-.48,5.22,.42,.16,.13,.025,0x222a30).rotation.x=.21;
    block(pole,-.48,5.37,.26,.27,.035,.54,0xe2e3de).rotation.x=.21;
    block(pole,-.48,5.12,.08,.07,.22,.08,0x676c6d);
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=224;
    const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const face=new T.Mesh(new T.PlaneGeometry(3.2,1.4),new T.MeshBasicMaterial({map,toneMapped:false}));
    face.position.set(-1.7,4.65,.1);pole.add(face);
    let last='';
    function display(phase){
      const key=phase.remaining+'-'+phase.green+phase.amber+phase.walk+'-'+phase.left?.remaining+phase.left?.green+phase.left?.amber;if(last===key)return;last=key;
      ctx.fillStyle='#12559e';ctx.fillRect(0,0,512,224);ctx.textAlign='center';
      ctx.fillStyle='white';ctx.font='bold 59px sans-serif';ctx.fillText(axis?'顺城北路':'下西关街',256,66);
      ctx.fillStyle='#121516';ctx.fillRect(0,83,512,141);
      const signal=(light,symbol,x)=>{
        ctx.fillStyle=light.green?'#40fa91':light.amber?'#ffc13a':'#ff443d';
        ctx.font=axis?'bold 74px monospace':'bold 96px monospace';
        ctx.fillText(symbol+String(light.remaining).padStart(2,'0'),x,181);
      };
      if(phase.left)signal(phase.left,'←',90);
      signal(phase,'↑',axis?264:182);
      ctx.fillStyle=phase.walk?'#40fa91':'#ff443d';ctx.font='bold 54px sans-serif';ctx.fillText('行人',432,173);map.needsUpdate=true;
    }
    paintApproach(sample,axis,stop,offset);
    return {sample,axis,stop,display,vehicles:[]};
  });
  // Keep repairs below painted markings. Sample each vertex independently
  // so the metalwork follows both the road crown and the recessed gutter.
  const wearPoints=[],wearColors=[];
  for(const [index,lane] of lanes.entries()){
    function face(coords,color,lift=.004){
      const tint=new T.Color(color);
      const points=coords.map(([s,u])=>lane.sample(s,u));
      for(let j=2;j<points.length;j++)for(const p of [points[0],points[j-1],points[j]]){
        wearPoints.push(p.x,p.y+lift,p.z);wearColors.push(tint.r,tint.g,tint.b);
      }
    }
    function rect(s,u,l,w,color,h){
      face([[s-l,u-w],[s+l,u-w],[s+l,u+w],[s-l,u+w]],color,h);
    }
    const start=lane.stop-13-index*1.6,mid=lane.axis?.35:1.55;
    face([[start-1,mid-.49],[start+1.23,mid-.43],[start+1.18,mid+.35],
      [start+.87,mid+.54],[start-.95,mid+.47]],index%2?0x535455:0x5e5b59);
    let s=start-1,u=mid-.32;
    for(let k=0;k<15;k++){
      const a=s-.13-.1*Math.cos(k*3.4),b=u+.125*Math.sin(k*4.7+index);
      face([[s,u-.014],[s,u+.014],[a,b+.012],[a,b-.012]],0x343437,.006);
      if(k===6||k===11)face([[s,u-.02],[s,u+.02],[s+.16,u+.28]],0x38373a,.006);
      s=a;u=b;
    }
    const cover=lane.stop-27-index*2.15,across=lane.axis?-2.4:2.56;
    for(const [radius,color,height] of [[.355,0x313535,.005],[.302,0x525451,.007]]){
      face(Array.from({length:20},(_,k)=>[cover+radius*Math.cos(k*Math.PI/10),
        across+radius*Math.sin(k*Math.PI/10)]),color,height);
    }
    for(let k=-3;k<=3;k++)rect(cover,across+k*.071,Math.sqrt(.075-(k*.071)**2),.009,0x76746a,.009);
    for(let k=0;k<3;k++){
      const at=lane.stop-4.8-k*17-index*.84,edge=lane.axis?4.25:4.48;
      rect(at,edge,.39,.155,0x585a55,.006);
      for(let j=-4;j<=4;j++)rect(at+j*.08,edge,.021,.122,0x22282a,.009);
    }
  }
  const wearGeo=new T.BufferGeometry();
  wearGeo.setAttribute('position',new T.Float32BufferAttribute(wearPoints,3));
  wearGeo.setAttribute('color',new T.Float32BufferAttribute(wearColors,3));
  wearGeo.computeVertexNormals();
  const wear=new T.Mesh(wearGeo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94}));
  wear.name='路口补丁裂纹与排水设施';wear.userData.vehiclePart=true;wear.receiveShadow=true;group.add(wear);
  // Short kerbside rails end before the signal posts and crossing mouths.
  const rails=[],guides=[],dots=[];
  for(const lane of lanes.slice(0,2))for(const side of [-1,1]){
    function add(batch,s,u,h,width,height,length,tint){
      const p=lane.sample(lane.stop+s,side*u);
      batch.push([p,h,width,height,length,tint]);
    }
    for(let j=0;j<=5;j++){
      const s=-2.8-2*j;
      add(rails,s,4.82,.48,.085,.96,.085,0x315475);
      add(rails,s,4.82,.88,.09,.075,.09,0xffc951);
      add(rails,s,4.82,.075,.145,.15,.16,0x464e58);
      if(j===5)continue;
      for(const h of [.19,.81])add(rails,s-1,4.82,h,.052,.055,2,0xd0d3ca);
      for(let k=1;k<10;k++)add(rails,s-k*.2,4.82,.5,.023,.6,.026,0xb9c2bc);
    }
    for(let k=0;k<48;k++){
      const s=2.6-.36*k;
      add(guides,s,5.95,.004,.36,.011,.353,k%7?0xc8a142:0xb5964a);
      if(k>1){
        for(const du of [-.12,-.04,.04,.12])add(guides,s,5.95+du,.014,.032,.011,.29,0xe4bf61);
      }else for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)
        add(dots,s+a*.065,5.95+b*.065,.014,.033,.014,.033,0xe6c461);
    }
    for(const u of [5.59,5.23]){
      add(guides,2.6,u,.004,.353,.011,.36,0xc8a142);
      for(const ds of [-.12,-.04,.04,.12])add(guides,2.6+ds,u,.014,.29,.011,.032,0xe4bf61);
    }
  }
  function streetBatch(name,geometry,items){
    const batch=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.81}),items.length);
    const part=new T.Object3D();
    items.forEach(([p,h,w,height,l,tint],i)=>{
      part.position.set(p.x,p.y+h,p.z);part.rotation.y=p.yaw;
      part.scale.set(w,height,l);part.updateMatrix();
      batch.setMatrixAt(i,part.matrix);batch.setColorAt(i,new T.Color(tint));
    });
    batch.name=name;batch.receiveShadow=true;group.add(batch);
  }
  streetBatch('下西关街 · 行人护栏',box,rails);
  streetBatch('下西关街 · 导向盲道',box,guides);
  streetBatch('下西关街 · 提示盲点',new T.CylinderGeometry(.5,.5,1,8),dots);
  function turningCar(i){
    const incoming=lanes[i],exit=lanes[i-2],v=makeVehicle(i===2?1:4);
    const entry=-7,merge=24,offset=-2.85;
    const a=incoming.sample(entry,offset),b=exit.sample(merge);
    const start=new T.Vector3(a.x,a.y,a.z),end=new T.Vector3(b.x,b.y,b.z);
    const curve=new T.CubicBezierCurve3(start,
      start.clone().add(new T.Vector3(-Math.sin(a.yaw)*10,0,-Math.cos(a.yaw)*10)),
      end.clone().add(new T.Vector3(Math.sin(b.yaw)*12,0,Math.cos(b.yaw)*12)),end);
    const distance=curve.getLength(),line=incoming.stop-v.l/2;
    const point=new T.Vector3(),tangent=new T.Vector3();
    v.root.name=i===2?'顺城北路 · 左转向东':'顺城北路 · 左转向西';
    v.s=-42;v.max=5.8;
    const indicator=block(v.root,-.77,.78,-2.27,.21,.1,.035,0xf39c22);
    indicator.material=new T.MeshBasicMaterial({color:0xffb421});indicator.userData.vehiclePart=true;
    const rearIndicator=indicator.clone();
    rearIndicator.name='左后转向灯';rearIndicator.position.set(-.77,.9,2.27);v.root.add(rearIndicator);
    return (dt,light,occupied)=>{
      // Commit only on green and clear the intersection after it changes.
      driveVehicle(v,v.s<=line&&(!light.green||occupied)?line:Infinity,dt);
      if(v.s>entry+distance+165){v.s=-175;v.speed=5.8;}
      const d=v.s-entry;
      let p;
      if(d<0)p=incoming.sample(v.s,offset);
      else if(d>=distance)p=exit.sample(merge+d-distance);
      else{
        curve.getPointAt(d/distance,point);curve.getTangentAt(d/distance,tangent);
        p={x:point.x,y:point.y,z:point.z,yaw:Math.atan2(-tangent.x,-tangent.z)};
      }
      v.root.userData.roadSpeed=v.speed;
      v.root.position.set(p.x,p.y,p.z);v.root.rotation.y=p.yaw;
      rearIndicator.visible=indicator.visible=v.s>-40&&d<distance&&seconds%1<.5;
    };
  }
  const turns=[turningCar(2),turningCar(3)];
  // All four pedestrian crossings use the same protected interval and LED face.
  const pedCanvas=document.createElement('canvas');
  pedCanvas.width=160;pedCanvas.height=256;
  const pedCtx=pedCanvas.getContext('2d'),pedMap=new T.CanvasTexture(pedCanvas);
  pedMap.colorSpace=T.SRGBColorSpace;
  const pedFace=new T.MeshBasicMaterial({map:pedMap,toneMapped:false});
  const pedPlane=new T.PlaneGeometry(.34,.544);
  let previousDisplay='';
  function drawWalkSignal({walk,walkRemaining}){
    const display=(walk?'行':'停')+walkRemaining;
    if(display===previousDisplay)return;
    previousDisplay=display;
    pedCtx.fillStyle='#101617';pedCtx.fillRect(0,0,160,256);
    pedCtx.fillStyle=walk?'#45ff92':'#ff473b';
    const icon=walk?['0000110','0000110','0001100','0011100','0101010','1001001','0011000','0100100','0100010','1000011']:
      ['0011100','0011100','0001000','0111110','0101010','0101010','0011100','0010100','0010100','0010100'];
    icon.forEach((row,y)=>{
      for(let x=0;x<7;x++)if(row[x]==='1')pedCtx.fillRect(31+14*x,9+14*y,14,14);
    });
    pedCtx.textAlign='center';pedCtx.font='bold 98px monospace';
    pedCtx.fillText(String(walkRemaining).padStart(2,'0'),80,241);
    pedMap.needsUpdate=true;
  }
  const walkers=[];
  for(const [i,lane] of lanes.entries()){
    let span=11;
    if(lane.axis){
      // Intersect the crossing ray with the far kerb of the opposite carriageway.
      const far=lanes[i===2?3:2],a=lane.sample(-7.4,5.5),b=lane.sample(-7.4,4.5);
      const c=far.sample(1,5.5),d=far.sample(2,5.5);
      const cross=(x,z)=>x*(d.z-c.z)-z*(d.x-c.x);
      span=cross(c.x-a.x,c.z-a.z)/cross(b.x-a.x,b.z-a.z);
      for(let u=-4.85;u>6.5-span;u-=.97){
        stripe(lane.sample,-8.9,-6,u-.245,u+.245,0xdad6c7);
      }
    }else for(let k=-4;k<=4;k++){
      stripe(lane.sample,lane.stop+1.05,lane.stop+4.15,k-.26,k+.26,k%3?0xe8e4d2:0xdad6c7);
    }
    for(const side of [-1,1]){
      const p=lane.sample(lane.stop+.58,side>0?5.5:5.5-span);
      const post=new T.Group();post.name='独立人行信号灯';
      post.position.set(p.x,p.y,p.z);post.rotation.y=p.yaw-side*Math.PI/2;
      block(post,0,.96,0,.082,1.92,.082,0x777f81);
      block(post,0,2,0,.39,.6,.16,0x202629);
      block(post,0,2.32,.065,.43,.045,.32,0x202629);
      const panel=new T.Mesh(pedPlane,pedFace);
      panel.position.set(0,2,.084);post.add(panel);group.add(post);
    }
    if(asset){
      const rig=createPedestrianRig(asset,undefined,view);group.add(rig.root);
      rig.root.name=(lane.axis?'顺城北路':'下西关街')+' · 过街居民';
      walkers.push({rig,lane,span,speed:lane.axis?1.48:1.25,side:1,dist:0,fall:null,cool:0});
    }
  }
  const markings=new T.BufferGeometry();
  markings.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  markings.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  markings.computeVertexNormals();
  const paintMesh=new T.Mesh(markings,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.93}));
  paintMesh.name='顺城北路口 · 贴地标线';paintMesh.receiveShadow=true;paintMesh.userData.vehiclePart=true;
  group.add(paintMesh);
  // One independent kerbside stream per approach. Keep the player's
  // wheel, steering, brake light and seated-rider rig.
  function parcelTrike(root){
    root.name='快递三轮车';
    root.getObjectByName('电动车后牌').position.set(0,.49,1.72);
    const left=root.getObjectByName('ebike-rear-wheel'),right=left.clone();
    left.position.set(-.43,left.position.y,1.08);
    right.position.set(.43,left.position.y,1.08);
    right.name='快递车右后轮';root.add(right);
    block(root,0,left.position.y,1.08,.87,.067,.07,0x424849);
    block(root,0,.33,.87,.19,.14,1.16,0x34383b);
    block(root,0,.47,1.09,.97,.07,1.19,0x25485e);
    block(root,0,1.03,1.09,.93,1.04,1.13,0xe8e7de).name='快递车厢';
    block(root,0,1.57,1.09,.97,.055,1.18,0x25485e);
    const canvas=document.createElement('canvas');canvas.width=384;canvas.height=128;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#205471';ctx.fillRect(0,0,384,128);
    ctx.fillStyle='#fff8ed';ctx.textAlign='center';ctx.font='bold 73px sans-serif';
    ctx.fillText('同城快递',192,90);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const sign=new T.MeshBasicMaterial({map}),plane=new T.PlaneGeometry(1.11,.37);
    for(const side of [-1,1]){
      const panel=new T.Mesh(plane,sign);
      panel.position.set(.47*side,1.13,1.09);panel.rotation.y=side*Math.PI/2;root.add(panel);
      block(root,.22*side,1.03,1.664,.422,.98,.018,0xc6ced1);
      block(root,.075*side,1.04,1.688,.035,.24,.04,0x444a50);
      block(root,.31*side,.71,1.684,.21,.048,.018,0xffdb79);
      const lamp=block(root,.34*side,.47,1.7,.18,.087,.03,0xc91c18);
      lamp.name='快递车尾灯';lamp.material.emissive.setHex(0xff2512);
    }
    const lamp=materials.get(0xc91c18);
    return (braking,night)=>{
      right.rotation.x=left.rotation.x;
      lamp.emissiveIntensity=braking?2.6:night?.9:.05;
    };
  }
  // Cross sections run from the collar down to the hem. Wider front panels
  // cover the rider's forearms while the shorter back clears the parcel box.
  function riderFabric(rows,wrap){
    const vertices=[],faces=[],segments=24;
    rows.forEach(([y,w,front,back,band],j)=>{
      for(let k=0;k<=segments;k++){
        const t=k/segments,theta=(t-.5)*(wrap?2*Math.PI:Math.PI);
        const c=Math.cos(theta),wave=.008*Math.cos(12*theta)*(j/rows.length);
        vertices.push((w+wave)*Math.sin(theta),y+wave,(back+front)/2-c*((back-front)/2+wave));
        if(j&&k){
          const n=j*(segments+1)+k;
          faces.push(n-1,n-segments-2,n,n,n-segments-2,n-segments-1);
        }
      }
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setIndex(faces);g.computeVertexNormals();
    for(let j=1;j<rows.length;j++)g.addGroup((j-1)*segments*6,segments*6,rows[j][4]?1:0);
    return g;
  }
  const rainCape=riderFabric([[1.44,.097,-.038,.146],[1.37,.26,-.12,.211],
    [1.21,.346,-.32,.27],[1.18,.35,-.36,.28,true],[1.03,.39,-.491,.302],
    [.84,.38,-.539,.316],[.812,.38,-.544,.317,true],[.778,.379,-.55,.32]],true);
  const legCover=riderFabric([[1.01,.335,-.459,-.04],[.96,.348,-.47,-.01],
    [.933,.35,-.47,-.01,true],[.77,.326,-.43,.077],[.55,.297,-.36,.096],[.38,.28,-.313,.09]],false);
  const edging=new T.MeshStandardMaterial({color:0xe5ebc9,emissive:0x393b30,side:T.DoubleSide});
  function garment(root,geometry,color,name){
    const cloth=new T.Mesh(geometry,[new T.MeshStandardMaterial({color,side:T.DoubleSide}),edging]);
    cloth.name=name;root.add(cloth);return cloth;
  }
  function makeRider(i){
    const bike=createElectricBicycle({number:String(38516+i*207),coat:[0x356a70,0xe5ab26,0x955c6a,0x49577e][i]});
    bike.setRiderMounted(true);
    const root=bike.root;
    root.name=i===1?'外卖骑手':'骑行居民';
    const quilt=garment(root,legCover,[0x354155,0x564539,0x58384a,0x273e4b][i],'冬季挡风被');
    const cape=garment(root,rainCape,[0x287b83,0xf1b633,0xa84b65,0x405d99][i],'骑行雨披');
    if(i===1){
      block(root,0,1.07,.59,.52,.44,.45,0xf5b621);
      block(root,0,1.28,.59,.55,.055,.48,0x292e35);
      block(root,0,1.09,.823,.4,.055,.012,0xece9c4);
    }
    const trike=i===3?parcelTrike(root):null;
    let passenger;
    if(i===0||i===2){
      passenger=root.getObjectByName('ebike-rider').clone();
      passenger.name='后座孩子';passenger.scale.setScalar(.68);
      passenger.position.set(0,.32,.42);
      block(passenger,0,1.18,.27,.33,.36,.15,0x448bae);
      root.add(passenger);
    }
    root.traverse(m=>m.userData.vehiclePart=true);
    group.add(root);
    return {bike,root,quilt,cape,passenger,trike,s:lanes[i].stop-5-i*9,speed:0,max:trike?4.5:5.2};
  }
  let seconds=0,count=0,previous=null;
  return function update(dt,camera,minutes,night,active,winter=false,wet=false){
    const pos=camera.position;
    group.visible=active&&Math.hypot(pos.x+1523,pos.z-97)<300&&pos.y<100;
    if(!group.visible){previous=null;return;}
    seconds+=dt;drawWalkSignal(junctionPhase(seconds,0));headlights.emissiveIntensity=night?2.5:wet?1.2:0;
    wear.material.roughness=wet?.36:.94;
    tailLights.emissiveIntensity=night?.85:wet?.45:0;
    // Hold approaching traffic until a delayed pedestrian clears the crossing.
    const occupied=walkers.some(w=>w.dist>0&&w.dist<w.span);
    const target=Math.ceil(streetPopulation(minutes).traffic*5);
    for(const [i,lane] of lanes.entries()){
      const phase=junctionPhase(seconds,lane.axis,i);lane.display(phase);
      if(phase.left)turns[i-2](dt,phase.left,occupied);
      if(target>1){
        const rider=lane.rider??=makeRider(i);
        let {root,quilt,passenger,bike}=rider;
        root.visible=true;quilt.visible=winter;rider.cape.visible=wet;
        if(passenger){
          passenger.visible=(minutes>=400&&minutes<480)||(minutes>=695&&minutes<755)||
            (minutes>=810&&minutes<865)||(minutes>=990&&minutes<1120);
          root.name=passenger.visible?'接送家长':'骑行居民';
        }
        const cycling=i===0&&!passenger.visible&&!winter&&!wet;
        if(cycling){
          root.visible=false;
          if(!rider.cycle){
            rider.cycle=createElectricBicycle({pedal:true,coat:0x628655});
            rider.cycle.setRiderMounted(true);group.add(rider.cycle.root);
          }
          bike=rider.cycle;root=bike.root;root.visible=true;
        }else if(rider.cycle)rider.cycle.root.visible=false;
        rider.max=cycling?4.1:rider.trike?4.5:5.2;
        // Slow riders need a longer clearance interval than through cars.
        const line=lane.stop-1,waiting=occupied||!phase.green||phase.remaining<=5;
        const before=rider.speed;
        junctionAdvance(rider,waiting&&rider.s<=line?line:Infinity,dt);
        if(rider.s>185)rider.s=-185;
        const p=lane.sample(rider.s,lane.axis?3.45:4.05);
        root.userData.scooter=true;root.userData.roadSpeed=rider.speed;
        root.position.set(p.x,p.y,p.z);root.rotation.y=p.yaw;
        const braking=rider.speed<before||rider.speed===0;
        if(view)root.visible=view.contains(root);
        if(root.visible)bike.update(rider.speed,0,braking,dt,night||wet);
        rider.trike?.(braking,night||wet);
      }else if(lane.rider){
        lane.rider.root.visible=false;
        if(lane.rider.cycle)lane.rider.cycle.root.visible=false;
      }
      while(lane.vehicles.length<target){
        const v=makeVehicle((count++)%5);v.s=lane.stop-9-lane.vehicles.length*37;
        lane.vehicles.push(v);
      }
      let rear=Infinity;
      for(const [j,v] of lane.vehicles.entries()){
        if(j>=target){v.root.visible=false;continue;}
        if(!v.root.visible){v.s=Math.min(-160,rear-v.l/2-12);v.speed=0;}
        v.root.visible=true;
        const stop=lane.stop-v.l/2;
        const limit=(!phase.green||occupied)&&v.s<=stop?Math.min(rear-v.l/2,stop):rear-v.l/2;
        driveVehicle(v,limit,dt);rear=v.s-v.l/2-3;
        const p=lane.sample(v.s);v.root.userData.roadSpeed=v.speed;v.root.position.set(p.x,p.y,p.z);v.root.rotation.y=p.yaw;
      }
      if(lane.vehicles[0].s>190){
        const v=lane.vehicles.shift();v.s=Math.min(-185,(lane.vehicles[target-2]?.s??0)-20);lane.vehicles.splice(target-1,0,v);
      }
    }
    for(const w of walkers){
      const root=w.rig.root;
      w.cool=Math.max(0,w.cool-dt);
      if(w.fall===null&&w.cool===0&&previous&&cars?.driving&&cars.spec.id!=='helicopter'&&
         Math.abs(cars.speed)>1.8&&pedestrianImpact(root.position,previous,cars.position,cars.heading,cars.spec.width,cars.spec.length))w.fall=0;
      if(w.fall!==null){
        w.fall+=dt;root.rotation.z=pedestrianFallPose(w.fall);w.rig.update(dt,0);
        if(w.fall>=3.8){w.fall=null;w.cool=3;root.rotation.z=0;}
        continue;
      }
      const moving=w.dist>0||(junctionPhase(seconds,0).walk&&seconds%80<(w.lane.axis?61:65));
      if(moving)w.dist+=dt*w.speed;
      if(w.dist>=w.span){w.side*=-1;w.dist=0;}
      const p=w.lane.sample(w.lane.stop+2.6,5.5-(w.side===1?w.dist:w.span-w.dist));
      w.rig.root.position.set(p.x,p.y,p.z);w.rig.root.rotation.y=p.yaw-w.side*Math.PI/2;
      w.rig.update(dt,moving?w.speed:0);
    }
    previous=cars?.driving?cars.position.clone():null;
    return [junctionPhase(seconds,0),junctionPhase(seconds,1)];
  };
}
