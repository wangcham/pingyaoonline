import * as T from 'three';
import {makeGrid,pointInRing} from './geography.js';

export function createAvatarClearance(buildings,ground) {
  const grid=makeGrid(24);
  for(const [footprint,height,holes=[],holeHeights=[]] of buildings){
    if(!footprint||footprint.length<3||!Number.isFinite(height)||height<.5)continue;
    const x=footprint.map(point=>point[0]),z=footprint.map(point=>point[1]);
    grid.add({footprint,height,holes,holeHeights},Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z));
  }
  return (x,y,z)=>y<ground(x,z,y)+.35||grid.at(x,z).some(({footprint,height,holes,holeHeights})=>{
    const base=ground(x,z);
    return y>=base-.04&&y<base+height+.35&&pointInRing(x,z,footprint)&&
      !holes.some((ring,i)=>y<base+(holeHeights[i]??Infinity)&&pointInRing(x,z,ring));
  });
}

const avatarCache=new Map();

// The terrain function omits raised road slabs, curbs and paving overlays.
// Keep only upward-facing triangles in the immediate walking area.
export function createPavementSampler(scene,terrain) {
  const area=new T.Box3(),bounds=new T.Box3(),sphere=new T.Sphere();
  const matrix=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  let cells,stairs,obstacles,carEdges,bumperY,centerX=Infinity,centerZ=Infinity;
  // A horizontal cut through the rendered geometry picks up long walls, thin
  // rails and parked cars even when an entire block shares one batched mesh.
  function cacheCarEdge(){
    if(bounds.min.y>bumperY||bounds.max.y<=bumperY)return;
    let first=a,second=b,third=c;
    if((a.y>bumperY)===(b.y>bumperY)){first=c;third=a;}
    else if((a.y>bumperY)===(c.y>bumperY)){first=b;second=a;}
    const t=(bumperY-first.y)/(second.y-first.y),u=(bumperY-first.y)/(third.y-first.y);
    const ax=first.x+(second.x-first.x)*t,az=first.z+(second.z-first.z)*t;
    const bx=first.x+(third.x-first.x)*u,bz=first.z+(third.z-first.z)*u;
    if((ax-bx)**2+(az-bz)**2<1e-8)return;
    // Index by car centre so that one lookup covers all four corners.
    const x0=Math.max(area.min.x,Math.min(ax,bx)-3),x1=Math.min(area.max.x,Math.max(ax,bx)+3);
    const z0=Math.max(area.min.z,Math.min(az,bz)-3),z1=Math.min(area.max.z,Math.max(az,bz)+3);
    if(x0<=x1&&z0<=z1)carEdges.add({ax,az,bx,bz},x0,z0,x1,z1);
  }
  function cacheGeometry(geometry,transform,isStair=false,hasDetailedCollider=false){
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    if(!bounds.copy(geometry.boundingBox).applyMatrix4(transform).intersectsBox(area))return;
    const bottom=bounds.min.y;
    // Small opaque fixtures (trunks, tree guards, bins, benches) are absent
    // from the building inventory. Cache their bounds alongside pavement.
    const floor=terrain((bounds.min.x+bounds.max.x)/2,(bounds.min.z+bounds.max.z)/2);
    if(!isStair&&!hasDetailedCollider&&bounds.max.x-bounds.min.x<8&&bounds.max.z-bounds.min.z<8&&
       bounds.max.y-bounds.min.y>.25&&bounds.max.y>floor+.30&&bounds.min.y<floor+1.65){
      const obstacle=bounds.clone();
      obstacles.add(obstacle,bounds.min.x-.28,bounds.min.z-.28,bounds.max.x+.28,bounds.max.z+.28);
    }
    const {position}=geometry.attributes,index=geometry.index;
    const count=index?index.count:position.count;
    for(let i=0;i<count;i+=3){
      a.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(transform);
      b.fromBufferAttribute(position,index?index.getX(i+1):i+1).applyMatrix4(transform);
      c.fromBufferAttribute(position,index?index.getX(i+2):i+2).applyMatrix4(transform);
      bounds.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c);
      if(!bounds.intersectsBox(area))continue;
      cacheCarEdge();
      const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z;
      const det=bx*cz-bz*cx;
      if(det>=-1e-8)continue;
      bounds.intersect(area);
      const surfaces=isStair?stairs:cells;
      surfaces.add({x:a.x,y:a.y,z:a.z,bx,bz,cx,cz,by:b.y-a.y,cy:c.y-a.y,det,bottom},
        bounds.min.x,bounds.min.z,bounds.max.x,bounds.max.z);
    }
  }
  function collect(x,z,base){
    centerX=x;centerZ=z;cells=makeGrid(2);stairs=makeGrid(2);obstacles=makeGrid(2);
    carEdges=makeGrid(3);bumperY=base+.78;
    area.min.set(x-8,base-5,z-8);area.max.set(x+8,base+5,z+8);
    scene.traverseVisible(mesh=>{
      if(!mesh.isMesh||mesh.isSkinnedMesh||mesh.userData.vehiclePart||mesh.material.transparent||mesh.material.depthWrite===false)return;
      mesh.updateWorldMatrix(true,false);
      const isStair=mesh.userData.walkableStairs===true;
      if(!mesh.isInstancedMesh){cacheGeometry(mesh.geometry,mesh.matrixWorld,isStair,mesh.userData.hasDetailedCollider);return;}
      if(!mesh.boundingSphere)mesh.computeBoundingSphere();
      if(!area.intersectsSphere(sphere.copy(mesh.boundingSphere).applyMatrix4(mesh.matrixWorld)))return;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        cacheGeometry(mesh.geometry,matrix.premultiply(mesh.matrixWorld),isStair);
      }
    });
  }
  function surfaceAt(t,x,z){
    const dx=x-t.x,dz=z-t.z;
    const u=(dx*t.cz-dz*t.cx)/t.det,v=(t.bx*dz-t.bz*dx)/t.det;
    if(u<0||v<0||u+v>1)return -Infinity;
    return t.y+u*t.by+v*t.cy;
  }
  function stepHeight(x,z,feetY){
    const base=terrain(x,z,feetY);
    if(Math.abs(x-centerX)>7||Math.abs(z-centerZ)>7||Math.abs(base+.78-bumperY)>.54)collect(x,z,base);
    let highest=-Infinity;
    for(const t of stairs.at(x,z)){
      const y=surfaceAt(t,x,z);
      if(Math.abs(y-feetY)<=.36)highest=Math.max(highest,y);
    }
    return highest===-Infinity?undefined:highest;
  }
  const sample=(x,z,feetY)=>{
    const base=terrain(x,z,feetY);
    if(Math.abs(x-centerX)>7||Math.abs(z-centerZ)>7||Math.abs(base+.78-bumperY)>.54)collect(x,z,base);
    let top=-Infinity;
    for(const t of cells.at(x,z)){
      const y=surfaceAt(t,x,z);
      if(y<=base+.65&&y>=base-.65)top=Math.max(top,y);
    }
    const reachableFrom=feetY??(top===-Infinity?base:top);
    top=Math.max(top,stepHeight(x,z,reachableFrom)??-Infinity);
    return top===-Infinity?base:top;
  };
  sample.stepHeight=stepHeight;
  sample.occluded=(x,y,z)=>{
    if(Math.abs(x-centerX)>7||Math.abs(z-centerZ)>7)collect(x,z,terrain(x,z));
    return obstacles.at(x,z).some(b=>x>b.min.x-.15&&x<b.max.x+.15&&z>b.min.z-.15&&z<b.max.z+.15&&y>b.min.y-.15&&y<b.max.y+.15);
  };
  sample.invalidate=()=>{centerX=Infinity;centerZ=Infinity;};
  sample.carEdges=(x,z,feetY)=>{
    const base=terrain(x,z,feetY);
    if(Math.abs(x-centerX)>4.2||Math.abs(z-centerZ)>4.2||Math.abs(base+.78-bumperY)>.20)collect(x,z,base);
    return carEdges.at(x,z);
  };
  sample.blocked=(x,z,feetY=terrain(x,z),padding=.28)=>{
    const base=terrain(x,z,feetY);
    if(Math.abs(x-centerX)>7||Math.abs(z-centerZ)>7||Math.abs(base+.78-bumperY)>.54)collect(x,z,base);
    // A tall riser stops a sideways approach. The raised landing has a clear
    // passage below it, so its ceiling must not block someone on the ground.
    if(stairs.at(x,z).some(t=>t.bottom<feetY+1.7&&surfaceAt(t,x,z)>feetY+.36))return true;
    return obstacles.at(x,z).some(b=>x>b.min.x-padding&&x<b.max.x+padding&&z>b.min.z-padding&&z<b.max.z+padding);
  };
  return sample;
}

export function loadStreetAvatar() {
  const embeddedAvatar='';
  return loadAvatar('./avatar/figure.glb',embeddedAvatar);
}

export function loadNaiwaAvatar() {
  const embeddedNaiwa='';
  return loadAvatar('./avatar/naiwa.glb',embeddedNaiwa);
}

export function loadThanosAvatar() {
  const embeddedThanos='';
  return loadAvatar('./avatar/thanos.glb',embeddedThanos);
}

function loadAvatar(url,embedded) {
  if(!avatarCache.has(url)){
    avatarCache.set(url,readStreetAvatar(url,embedded).catch(error=>{
      avatarCache.delete(url);
      throw error;
    }));
  }
  return avatarCache.get(url);
}

async function readStreetAvatar(url,embedded) {
  const {GLTFLoader}=await import('street-avatar-loader');
  if(embedded){
    const bytes=Uint8Array.from(atob(embedded),character=>character.charCodeAt(0));
    return new GLTFLoader().parseAsync(bytes.buffer,'');
  }
  const response=await fetch(url);
  if(!response.ok)throw new Error(`Avatar HTTP ${response.status}`);
  return new GLTFLoader().parseAsync(await response.arrayBuffer(),'');
}

function cloneStreetAvatar(source) {
  const clone=source.clone();
  const nodes=new Map();
  function pair(original,copy) {
    nodes.set(original,copy);
    original.children.forEach((child,index)=>pair(child,copy.children[index]));
  }
  pair(source,clone);
  for(const [original,copy] of nodes){
    if(!original.isSkinnedMesh)continue;
    const {bones,boneInverses}=original.skeleton;
    copy.bind(new T.Skeleton(bones.map(bone=>nodes.get(bone)),boneInverses),original.bindMatrix);
  }
  return clone;
}

function createStreetRig(asset,id,followRadius,followHeight){
  if(!asset)return null;
  const avatar=cloneStreetAvatar(asset.scene);
  const avatarMaterials=[];
  avatar.traverse(mesh=>{
    if(!mesh.isMesh)return;
    mesh.receiveShadow=true;
    const clone=material=>{const copy=material.clone();avatarMaterials.push(copy);return copy;};
    mesh.material=Array.isArray(mesh.material)?mesh.material.map(clone):clone(mesh.material);
  });
  const skin=avatar.getObjectByProperty('isSkinnedMesh',true);
  const soles=[];
  if(skin?.isSkinnedMesh){
    const positions=skin.geometry.getAttribute('position');
    let lowest=Infinity;
    for(let i=0;i<positions.count;i++)lowest=Math.min(lowest,positions.getY(i));
    for(let i=0;i<positions.count;i++){
      if(positions.getY(i)<lowest+.001)soles.push(i);
    }
  }
  const mixer=new T.AnimationMixer(avatar);
  const actions=Object.fromEntries(asset.animations.map(clip=>[clip.name,mixer.clipAction(clip)]));
  for(const name of ['jump','naiWa']){
    if(!actions[name])continue;
    actions[name].setLoop(T.LoopOnce,1);
    actions[name].clampWhenFinished=true;
  }
  const model=avatar.children.find(child=>child.userData.locomotion);
  const {walkSpeed=1.45,runSpeed=4.5}=model?.userData.locomotion??{};
  return {id,avatar,avatarMaterials,skin,soles,mixer,actions,walkSpeed,runSpeed,followRadius,followHeight,
    walkDuration:actions.walk.getClip().duration,runDuration:actions.run.getClip().duration};
}

export function createStreetCharacter(scene,ground,asset,blocked,pavement=ground,naiwaAsset=null,thanosAsset=null) {
  const root=new T.Group();
  root.name='街景玩家角色';
  root.visible=false;
  scene.add(root);
  const rigs=[
    createStreetRig(asset,'traveller',5.6,1.02),
    createStreetRig(naiwaAsset,'naiwa',4.15,.87),
    createStreetRig(thanosAsset,'thanos',5.6,1.13),
  ].filter(Boolean);
  let rig=rigs[0];
  if(!rig)return {root,avatarId:null,isNaiwa:false,setAvatar:()=>false,setNaiwa:()=>false,playEmote:()=>false};
  root.add(rig.avatar);
  // A cheap local contact shadow follows each animated foot. It needs no
  // per-frame redraw of the entire city's directional shadow map.
  const shadowPixels=new Uint8Array(32*32*4);
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const r=Math.hypot((x-15.5)/15.5,(y-15.5)/15.5),i=(y*32+x)*4;
    shadowPixels[i+3]=Math.round(140*Math.max(0,1-r)**2);
  }
  const shadowMap=new T.DataTexture(shadowPixels,32,32);shadowMap.needsUpdate=true;
  shadowMap.magFilter=T.LinearFilter;shadowMap.minFilter=T.LinearFilter;
  const footShadows=['FootL','FootR'].map(name=>{
    const shadowMaterial=new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false});
    const mesh=new T.Mesh(new T.PlaneGeometry(.62,.78),shadowMaterial);
    mesh.name='角色脚底接触阴影 · '+name;mesh.rotation.x=-Math.PI/2;mesh.renderOrder=1;root.add(mesh);
    return {name,bone:null,mesh,contact:1};
  });
  const target = new T.Vector3();
  const input = new T.Vector3();
  const cameraOffset=new T.Vector3();
  const solePoint=new T.Vector3();
  let {followRadius,followHeight}=rig;
  let orbit=0,elevation=.24,speed=0,cameraDistance=followRadius;
  let stridePhase=0,gaitWeight=0,runMix=0;
  let onStair=false,airborne=false,verticalSpeed=0,soleHeight=0,airGap=0;
  let performing=false,jumpWeight=0,emoteWeight=0;
  const turnDuration=.26;
  let turnStart=0,turnAngle=0,turnTime=turnDuration;
  function startRig(jumpPhase=0){
    const {actions}=rig;
    actions.idle.reset().play();
    for(const gait of [actions.walk,actions.run]){
      gait.reset().play();
      gait.paused=true;
    }
    if(airborne&&actions.jump){
      actions.jump.reset().play();
      actions.jump.time=jumpPhase*actions.jump.getClip().duration;
    }
    for(const foot of footShadows){
      foot.bone=rig.avatar.getObjectByName(foot.name);
      foot.mesh.visible=!!foot.bone;
    }
    updatePose(0);
  }
  function setAvatar(id){
    const next=rigs.find(candidate=>candidate.id===id);
    if(!next)return false;
    if(next===rig)return true;
    const jumping=rig.actions.jump;
    const phase=airborne&&jumping?jumping.time/jumping.getClip().duration:0;
    rig.mixer.stopAllAction();
    root.remove(rig.avatar);
    rig=next;
    root.add(rig.avatar);
    performing=false;emoteWeight=0;
    if(!airborne)jumpWeight=0;
    startRig(phase);
    if(root.visible)plantFeet();
    return true;
  }
  function playEmote(id){
    if(rig.id!=='naiwa'||airborne||id!=='naiWa'||!rig.actions.naiWa)return false;
    if(!performing){
      turnStart=root.rotation.y;
      turnAngle=Math.atan2(Math.sin(orbit-turnStart),Math.cos(orbit-turnStart));
      turnTime=0;
    }
    performing=true;
    speed=0;
    rig.actions.naiWa.reset().setEffectiveWeight(emoteWeight).play();
    return true;
  }
  function jump(){
    if(airborne)return;
    performing=false;
    airborne=true;
    verticalSpeed=4.4;
    rig.actions.jump?.reset().setEffectiveWeight(jumpWeight).play();
  }
  const footWorld=new T.Vector3();
  const bodyBlocked=(x,z,feetY=ground(x,z))=>blocked(x,feetY+1,z)||pavement.blocked?.(x,z,feetY)||
    [[.27,0],[-.27,0],[0,.27],[0,-.27]].some(([dx,dz])=>blocked(x+dx,feetY+1,z+dz));
  const cameraBlocked=(x,y,z)=>blocked(x,y,z)||pavement.occluded?.(x,y,z);
  function cameraRoom(x,z,angle,feetY){
    const floor=pavement(x,z,feetY),length=followRadius*Math.cos(.24);
    for(let step=1;step<=24;step++){
      const t=step/24,cx=x+length*Math.sin(angle)*t,cz=z+length*Math.cos(angle)*t;
      if(cameraBlocked(cx,floor+followHeight+followRadius*Math.sin(.24)*t,cz))return Math.max(.5,followRadius*(t-.06));
    }
    return followRadius;
  }
  function plantFeet() {
    const {avatar,skin,soles}=rig;
    const base=pavement(root.position.x,root.position.z,root.position.y);
    avatar.position.y=base-root.position.y;
    root.updateMatrixWorld(true);
    let lowest=Infinity,lift=-Infinity;
    for(const index of soles){
      skin.getVertexPosition(index,solePoint).applyMatrix4(skin.matrixWorld);
      lowest=Math.min(lowest,solePoint.y);
      lift=Math.max(lift,pavement(solePoint.x,solePoint.z,root.position.y)-solePoint.y);
    }
    const floor=soles.length?lowest+lift:base;
    if(airborne&&verticalSpeed<=0&&soleHeight<=floor)airborne=false;
    airGap=airborne?Math.max(0,soleHeight-floor):0;
    if(!airborne)soleHeight=floor;
    // Preserve the humanoid running flight phase. Anchor crouches and jumps
    // using the lowest animated sole.
    if(soles.length)avatar.position.y+=rig.id==='naiwa'||airborne||jumpWeight>0?lift:Math.max(0,lift);
    avatar.position.y+=airGap;
    avatar.updateMatrixWorld(true);
    for(const foot of footShadows){
      const {bone,mesh}=foot;
      if(!bone)continue;
      bone.getWorldPosition(footWorld);
      const surface=pavement(footWorld.x,footWorld.z,root.position.y);
      const lifted=T.MathUtils.smoothstep(footWorld.y-surface,.085,.32);
      foot.contact=1-.78*lifted;
      mesh.scale.setScalar(1+.3*lifted);
      footWorld.y=surface+.012;
      mesh.position.copy(root.worldToLocal(footWorld));
    }
  }
  function teleport(eye, at,exact=false) {
    const [startX,,startZ]=eye;
    let x=startX,z=startZ;
    followRadius=rig.followRadius;
    followHeight=rig.followHeight;
    const facing=Math.atan2(at[0]-startX,at[2]-startZ),preferredOrbit=facing+Math.PI;
    let fallback;
    // Prefer nearby clear ground with room behind the shoulders. Search begins
    // in the viewing direction, not in the nearest tree planter or doorway.
    search: for(let radius=0;radius<=(exact?0:32);radius+=1){
      for(let direction=0;direction<(radius?16:1);direction++){
        const turn=Math.ceil(direction/2)*Math.PI/8*(direction%2?1:-1),angle=facing+turn;
        const cx=startX+Math.sin(angle)*radius,cz=startZ+Math.cos(angle)*radius;
        const level=ground(cx,cz,eye[1]);
        if(bodyBlocked(cx,cz,level))continue;
        fallback??=[cx,cz];
        if(!exact&&cameraRoom(cx,cz,preferredOrbit,level)<3.8&&radius<6)continue;
        [x,z]=[cx,cz];break search;
      }
      if(radius===6&&fallback){[x,z]=fallback;break;}
    }
    if(bodyBlocked(x,z))return false;
    onStair=false;
    root.position.set(x,ground(x,z,eye[1]),z);
    root.rotation.y=Math.atan2(at[0]-startX,at[2]-startZ);
    orbit=root.rotation.y+Math.PI;
    elevation=firstPerson?0:.24;
    cameraDistance=cameraRoom(x,z,orbit);
    speed=0;stridePhase=0;gaitWeight=0;runMix=0;
    airborne=false;verticalSpeed=0;airGap=0;
    performing=false;jumpWeight=0;emoteWeight=0;
    rig.mixer.stopAllAction();
    startRig();
    plantFeet();
    return true;
  }
  function orbitBy(dx,dy) {
    orbit-=dx*.003;
    elevation=T.MathUtils.clamp(elevation+dy*.003,firstPerson?-1.25:-.19,1.25);
  }
  function facePoint(point){
    orbit=Math.atan2(root.position.x-point.x,root.position.z-point.z);
    elevation=firstPerson?.12:.24;
  }
  function advance(distance,min,max){
    const start=root.position;
    const x=T.MathUtils.clamp(start.x+Math.sin(root.rotation.y)*distance,min.x,max.x);
    const z=T.MathUtils.clamp(start.z+Math.cos(root.rotation.y)*distance,min.z,max.z);
    const currentFloor=pavement(start.x,start.z,start.y);
    const stepY=pavement.stepHeight?.(x,z,currentFloor);
    const y=stepY??ground(x,z,currentFloor);
    let delta=y-start.y;
    if(stepY!==undefined)delta=stepY-currentFloor;
    else if(onStair)delta=pavement(x,z,currentFloor)-currentFloor;
    if(Math.abs(delta)>=.36||bodyBlocked(x,z,currentFloor))return 0;
    const travelled=Math.hypot(x-start.x,z-start.z);
    start.set(x,y,z);
    onStair=stepY!==undefined;
    return travelled;
  }
  function locomotionStep(dt,moving,requestedSpeed,min,max){
    let alignment=1;
    if(moving){
      const difference=Math.atan2(input.x,input.z)-root.rotation.y;
      const turn=Math.atan2(Math.sin(difference),Math.cos(difference));
      const rotation=T.MathUtils.clamp(turn,-10*dt,10*dt);
      root.rotation.y+=rotation;
      alignment=Math.max(0,Math.cos(turn-rotation));
    }
    const targetSpeed=moving?requestedSpeed*alignment:0;
    speed=T.MathUtils.damp(speed,targetSpeed,moving?12:19,dt);
    if(speed<.015&&!moving)speed=0;
    const distance=speed*alignment*dt;
    const travelled=distance>0?advance(distance,min,max):0;
    if(travelled===0&&distance>0)speed=0;
    const actualSpeed=travelled/dt;
    const {walkSpeed,runSpeed,walkDuration,runDuration}=rig;
    if(travelled>0){
      runMix=T.MathUtils.smoothstep(actualSpeed,walkSpeed,runSpeed);
      const stride=T.MathUtils.lerp(walkSpeed*walkDuration,runSpeed*runDuration,runMix);
      stridePhase=(stridePhase+travelled/stride)%1;
    }
    const targetWeight=T.MathUtils.smoothstep(actualSpeed,0,walkSpeed*.72);
    gaitWeight=T.MathUtils.damp(gaitWeight,targetWeight,22,dt);
    if(targetWeight===0&&gaitWeight<.001)gaitWeight=0;
  }
  function updatePose(dt){
    const {actions,mixer,walkDuration,runDuration}=rig;
    const fade=dt/.17;
    const jumpTarget=airborne&&actions.jump?1:0,emoteTarget=performing?1:0;
    jumpWeight+=T.MathUtils.clamp(jumpTarget-jumpWeight,-fade,fade);
    emoteWeight+=T.MathUtils.clamp(emoteTarget-emoteWeight,-fade,fade);
    const gaitShare=Math.max(0,1-jumpWeight-emoteWeight);
    // Drive locomotion with actual accepted displacement. An
    // airborne clip or held comic pose takes only its share of this same mixer.
    actions.walk.time=stridePhase*walkDuration;
    actions.run.time=stridePhase*runDuration;
    actions.walk.setEffectiveWeight(gaitShare*gaitWeight*(1-runMix));
    actions.run.setEffectiveWeight(gaitShare*gaitWeight*runMix);
    actions.idle.setEffectiveWeight(gaitShare*(1-gaitWeight));
    if(actions.jump?.isScheduled()){
      if(!jumpTarget&&!jumpWeight)actions.jump.stop();
      else actions.jump.setEffectiveWeight(jumpWeight);
    }
    if(actions.naiWa?.isScheduled()){
      if(!emoteTarget&&!emoteWeight)actions.naiWa.stop();
      else actions.naiWa.setEffectiveWeight(emoteWeight);
    }
    mixer.update(dt);
  }
  let firstPerson=false;
  function setFirstPerson(enabled){
    firstPerson=enabled;
    elevation=enabled?0:.24;
  }
  function update(dt, keys, camera, min, max) {
    const axis=(positive,negative)=>Number(keys.has(positive))-Number(keys.has(negative));
    input.set(axis('KeyD','KeyA'),0,-axis('KeyW','KeyS')).normalize().applyAxisAngle(T.Object3D.DEFAULT_UP,orbit);
    const moving=input.lengthSq()>0;
    if(moving)performing=false;
    else if(performing&&turnTime<turnDuration){
      turnTime=Math.min(turnDuration,turnTime+dt);
      root.rotation.y=turnStart+turnAngle*T.MathUtils.smoothstep(turnTime,0,turnDuration);
    }
    const requestedSpeed=keys.has('ShiftLeft')||keys.has('ShiftRight')?rig.runSpeed:rig.walkSpeed;
    const steps=Math.ceil(dt*45);
    for(let i=0;i<steps;i++)locomotionStep(dt/steps,moving,requestedSpeed,min,max);
    if(airborne){
      soleHeight+=verticalSpeed*dt-7*dt*dt;
      verticalSpeed-=14*dt;
    }
    updatePose(dt);
    plantFeet();
    if(firstPerson){
      rig.avatar.visible=false;
      for(const {mesh} of footShadows)mesh.material.opacity=0;
      camera.position.copy(root.position);
      camera.position.y=pavement(root.position.x,root.position.z,root.position.y)+airGap+
        (rig.id==='naiwa'?1.03:rig.id==='thanos'?2.05:1.65);
      camera.rotation.set(-elevation,orbit,0,'YXZ');
      return;
    }
    target.copy(root.position);
    followRadius=T.MathUtils.damp(followRadius,rig.followRadius,7,dt);
    followHeight=T.MathUtils.damp(followHeight,rig.followHeight,7,dt);
    target.y=pavement(root.position.x,root.position.z,root.position.y)+followHeight+.45*airGap;
    const radius=followRadius;
    const length=radius*Math.cos(elevation);
    cameraOffset.set(length*Math.sin(orbit),radius*Math.sin(elevation),length*Math.cos(orbit));
    const x=target.x+cameraOffset.x,z=target.z+cameraOffset.z;
    cameraOffset.y=Math.max(cameraOffset.y,ground(x,z,root.position.y)+.45-target.y);
    let fraction=1;
    for(let step=1;step<=16;step++){
      const t=step/16;
      if(!cameraBlocked(target.x+cameraOffset.x*t,target.y+cameraOffset.y*t,target.z+cameraOffset.z*t))continue;
      fraction=Math.max(.12,t-.10);
      break;
    }
    const safeDistance=radius*fraction;
    // Obstructions must retract immediately to prevent wall clipping; recovery
    // eases outward. Fade the body when trapped close, rather than filling the
    // screen with an apparently giant head or changing the model's dimensions.
    cameraDistance=Math.min(safeDistance,T.MathUtils.damp(cameraDistance,safeDistance,5,dt));
    const opacity=T.MathUtils.smoothstep(cameraDistance,1.7,3.2);
    for(const material of rig.avatarMaterials){
      const transparent=opacity<1;
      if(material.transparent!==transparent){material.transparent=transparent;material.needsUpdate=true;}
      material.opacity=opacity;material.depthWrite=!transparent;
    }
    rig.avatar.visible=opacity>.01;
    for(const {mesh,contact} of footShadows)mesh.material.opacity=opacity*contact;
    camera.position.copy(target).addScaledVector(cameraOffset,cameraDistance/radius);
    camera.lookAt(target);
  }
  startRig();
  return {root,teleport,orbitBy,facePoint,update,jump,playEmote,setAvatar,setFirstPerson,get firstPerson(){return firstPerson;},get avatarId(){return rig.id;},
    setNaiwa(enabled){return setAvatar(enabled?'naiwa':'traveller');},get isNaiwa(){return rig.id==='naiwa';}};
}
