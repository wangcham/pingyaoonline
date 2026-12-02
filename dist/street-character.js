import * as T from 'three';
import {makeGrid,pointInRing} from './geography.js';

export function createAvatarClearance(buildings,ground) {
  const grid=makeGrid(24);
  for(const [footprint,height] of buildings){
    if(!footprint||footprint.length<3||!Number.isFinite(height)||height<.5)continue;
    const x=footprint.map(point=>point[0]),z=footprint.map(point=>point[1]);
    grid.add({footprint,height},Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z));
  }
  return (x,y,z)=>y<ground(x,z)+.35||grid.at(x,z).some(({footprint,height})=>
    y<ground(x,z)+height+.35&&pointInRing(x,z,footprint));
}

let cachedStreetAvatar;

// The terrain function omits raised road slabs, curbs and paving overlays.
// Keep only upward-facing triangles in the immediate walking area.
export function createPavementSampler(scene,terrain) {
  const area=new T.Box3(),bounds=new T.Box3(),sphere=new T.Sphere();
  const matrix=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  let cells,stairs,obstacles,centerX=Infinity,centerZ=Infinity;
  function cacheGeometry(geometry,transform,isStair=false){
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    if(!bounds.copy(geometry.boundingBox).applyMatrix4(transform).intersectsBox(area))return;
    const bottom=bounds.min.y;
    // Small opaque fixtures (trunks, tree guards, bins, benches) are absent
    // from the building inventory. Cache their bounds alongside pavement.
    const floor=terrain((bounds.min.x+bounds.max.x)/2,(bounds.min.z+bounds.max.z)/2);
    if(!isStair&&bounds.max.x-bounds.min.x<8&&bounds.max.z-bounds.min.z<8&&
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
    area.min.set(x-8,base-5,z-8);area.max.set(x+8,base+5,z+8);
    scene.traverseVisible(mesh=>{
      if(!mesh.isMesh||mesh.isSkinnedMesh||mesh.material.transparent||mesh.material.depthWrite===false)return;
      mesh.updateWorldMatrix(true,false);
      const isStair=mesh.userData.walkableStairs===true;
      if(!mesh.isInstancedMesh){cacheGeometry(mesh.geometry,mesh.matrixWorld,isStair);return;}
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
    if(Math.abs(x-centerX)>7||Math.abs(z-centerZ)>7)collect(x,z,terrain(x,z));
    let highest=-Infinity;
    for(const t of stairs.at(x,z)){
      const y=surfaceAt(t,x,z);
      if(Math.abs(y-feetY)<=.36)highest=Math.max(highest,y);
    }
    return highest===-Infinity?undefined:highest;
  }
  const sample=(x,z,feetY)=>{
    const base=terrain(x,z);
    if(Math.abs(x-centerX)>7||Math.abs(z-centerZ)>7)collect(x,z,base);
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
  sample.blocked=(x,z,feetY=terrain(x,z))=>{
    if(Math.abs(x-centerX)>7||Math.abs(z-centerZ)>7)collect(x,z,terrain(x,z));
    // A tall riser stops a sideways approach. The raised landing has a clear
    // passage below it, so its ceiling must not block someone on the ground.
    if(stairs.at(x,z).some(t=>t.bottom<feetY+1.7&&surfaceAt(t,x,z)>feetY+.36))return true;
    return obstacles.at(x,z).some(b=>x>b.min.x-.28&&x<b.max.x+.28&&z>b.min.z-.28&&z<b.max.z+.28);
  };
  return sample;
}

export function loadStreetAvatar() {
  cachedStreetAvatar ??= readStreetAvatar().catch(error=>{
    cachedStreetAvatar=undefined;
    throw error;
  });
  return cachedStreetAvatar;
}

async function readStreetAvatar() {
  const {GLTFLoader}=await import('street-avatar-loader');
  const embeddedAvatar='';
  if(embeddedAvatar){
    const bytes=Uint8Array.from(atob(embeddedAvatar),character=>character.charCodeAt(0));
    return new GLTFLoader().parseAsync(bytes.buffer,'');
  }
  const response=await fetch('./avatar/figure.glb');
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

export function createStreetCharacter(scene,ground,asset,blocked,pavement=ground) {
  const root=new T.Group();
  root.name='街景玩家角色';
  root.visible=false;
  scene.add(root);
  if(!asset)return {root};
  const avatar=cloneStreetAvatar(asset.scene);
  root.add(avatar);
  const avatarMaterials=[];
  avatar.traverse(mesh=>{
    if(!mesh.isMesh)return;
    mesh.receiveShadow=true;
    const clone=material=>{const copy=material.clone();avatarMaterials.push(copy);return copy;};
    mesh.material=Array.isArray(mesh.material)?mesh.material.map(clone):clone(mesh.material);
  });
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
    const bone=avatar.getObjectByName(name),mesh=new T.Mesh(new T.PlaneGeometry(.62,.78),shadowMaterial);
    mesh.name='角色脚底接触阴影 · '+name;mesh.rotation.x=-Math.PI/2;mesh.renderOrder=1;mesh.visible=!!bone;root.add(mesh);
    return {bone,mesh,contact:1};
  });
  const skin=avatar.getObjectByName('StreetAvatar');
  const soles=[];
  if(skin?.isSkinnedMesh){
    const positions=skin.geometry.getAttribute('position');
    for(let i=0;i<positions.count;i++){
      if(positions.getY(i)<.001)soles.push(i);
    }
  }
  const mixer=new T.AnimationMixer(avatar);
  const actions=Object.fromEntries(asset.animations.map(clip=>[clip.name,mixer.clipAction(clip)]));
  // Both locomotion clips start on the left heel strike. Drive their shared
  // phase by accepted travel so the planted foot stays on the same paving.
  const {walkSpeed=1.45,runSpeed=4.5}=avatar.getObjectByName('PingyaoTraveller')?.userData.locomotion??{};
  const walkDuration=actions.walk.getClip().duration,runDuration=actions.run.getClip().duration;
  actions.idle.play();
  for(const action of [actions.walk,actions.run]){
    action.setEffectiveWeight(0).play();
    action.paused=true;
  }
  const target = new T.Vector3();
  const input = new T.Vector3();
  const cameraOffset=new T.Vector3();
  const solePoint=new T.Vector3();
  const followRadius=5.6;
  let orbit=0,elevation=.24,speed=0,cameraDistance=followRadius;
  let stridePhase=0,gaitWeight=0,runMix=0;
  let onStair=false;
  const footWorld=new T.Vector3();
  const bodyBlocked=(x,z,feetY=ground(x,z))=>blocked(x,feetY+1,z)||pavement.blocked?.(x,z,feetY)||
    [[.27,0],[-.27,0],[0,.27],[0,-.27]].some(([dx,dz])=>blocked(x+dx,ground(x,z)+1,z+dz));
  const cameraBlocked=(x,y,z)=>blocked(x,y,z)||pavement.occluded?.(x,y,z);
  function cameraRoom(x,z,angle){
    const floor=pavement(x,z),length=followRadius*Math.cos(.24);
    for(let step=1;step<=24;step++){
      const t=step/24,cx=x+length*Math.sin(angle)*t,cz=z+length*Math.cos(angle)*t;
      if(cameraBlocked(cx,floor+1.02+followRadius*Math.sin(.24)*t,cz))return Math.max(.5,followRadius*(t-.06));
    }
    return followRadius;
  }
  function plantFeet() {
    if(!soles.length)return;
    // Keep the authored clearance during a swing or flight. On slopes and
    // raised paving, lift only as much as needed to prevent a shoe penetrating.
    avatar.position.y=pavement(root.position.x,root.position.z,root.position.y)-root.position.y;
    root.updateMatrixWorld(true);
    let lift=0;
    for(const index of soles){
      skin.getVertexPosition(index,solePoint).applyMatrix4(skin.matrixWorld);
      lift=Math.max(lift,pavement(solePoint.x,solePoint.z,root.position.y)-solePoint.y);
    }
    avatar.position.y+=lift;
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
  function teleport(eye, at) {
    const [startX,,startZ]=eye;
    let x=startX,z=startZ;
    const facing=Math.atan2(at[0]-startX,at[2]-startZ),preferredOrbit=facing+Math.PI;
    let fallback;
    // Prefer nearby clear ground with room behind the shoulders. Search begins
    // in the viewing direction, not in the nearest tree planter or doorway.
    search: for(let radius=0;radius<=32;radius+=1){
      for(let direction=0;direction<(radius?16:1);direction++){
        const turn=Math.ceil(direction/2)*Math.PI/8*(direction%2?1:-1),angle=facing+turn;
        const cx=startX+Math.sin(angle)*radius,cz=startZ+Math.cos(angle)*radius;
        if(bodyBlocked(cx,cz))continue;
        fallback??=[cx,cz];
        if(cameraRoom(cx,cz,preferredOrbit)<3.8&&radius<6)continue;
        [x,z]=[cx,cz];break search;
      }
      if(radius===6&&fallback){[x,z]=fallback;break;}
    }
    if(bodyBlocked(x,z))return false;
    onStair=false;
    root.position.set(x,ground(x,z),z);
    root.rotation.y=Math.atan2(at[0]-startX,at[2]-startZ);
    orbit=root.rotation.y+Math.PI;
    elevation=.24;
    cameraDistance=cameraRoom(x,z,orbit);
    speed=0;stridePhase=0;gaitWeight=0;runMix=0;
    actions.idle.time=0;actions.idle.setEffectiveWeight(1);
    for(const action of [actions.walk,actions.run]){
      action.time=0;action.setEffectiveWeight(0);
    }
    mixer.update(0);
    plantFeet();
    return true;
  }
  function orbitBy(dx,dy) {
    orbit-=dx*.003;
    elevation=T.MathUtils.clamp(elevation+dy*.003,-.19,1.25);
  }
  function advance(distance,min,max){
    const start=root.position;
    const x=T.MathUtils.clamp(start.x+Math.sin(root.rotation.y)*distance,min.x,max.x);
    const z=T.MathUtils.clamp(start.z+Math.cos(root.rotation.y)*distance,min.z,max.z);
    const currentFloor=pavement(start.x,start.z,start.y);
    const stepY=pavement.stepHeight?.(x,z,currentFloor);
    const y=stepY??ground(x,z);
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
    if(travelled>0){
      runMix=T.MathUtils.smoothstep(actualSpeed,walkSpeed,runSpeed);
      const stride=T.MathUtils.lerp(walkSpeed*walkDuration,runSpeed*runDuration,runMix);
      stridePhase=(stridePhase+travelled/stride)%1;
    }
    const targetWeight=T.MathUtils.smoothstep(actualSpeed,0,walkSpeed*.72);
    gaitWeight=T.MathUtils.damp(gaitWeight,targetWeight,22,dt);
    if(targetWeight===0&&gaitWeight<.001)gaitWeight=0;
  }
  function update(dt, keys, camera, min, max) {
    const axis=(positive,negative)=>Number(keys.has(positive))-Number(keys.has(negative));
    input.set(axis('KeyD','KeyA'),0,-axis('KeyW','KeyS')).normalize().applyAxisAngle(T.Object3D.DEFAULT_UP,orbit);
    const moving=input.lengthSq()>0;
    const requestedSpeed=keys.has('ShiftLeft')||keys.has('ShiftRight')?runSpeed:walkSpeed;
    const steps=Math.ceil(dt*45);
    for(let i=0;i<steps;i++)locomotionStep(dt/steps,moving,requestedSpeed,min,max);
    actions.walk.time=stridePhase*walkDuration;
    actions.run.time=stridePhase*runDuration;
    actions.walk.setEffectiveWeight(gaitWeight*(1-runMix));
    actions.run.setEffectiveWeight(gaitWeight*runMix);
    actions.idle.setEffectiveWeight(1-gaitWeight);
    mixer.update(dt);
    plantFeet();
    target.copy(root.position);
    target.y=pavement(root.position.x,root.position.z,root.position.y)+1.02;
    const radius=followRadius;
    const length=radius*Math.cos(elevation);
    cameraOffset.set(length*Math.sin(orbit),radius*Math.sin(elevation),length*Math.cos(orbit));
    const x=target.x+cameraOffset.x,z=target.z+cameraOffset.z;
    cameraOffset.y=Math.max(cameraOffset.y,ground(x,z)+.45-target.y);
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
    for(const material of avatarMaterials){
      const transparent=opacity<1;
      if(material.transparent!==transparent){material.transparent=transparent;material.needsUpdate=true;}
      material.opacity=opacity;material.depthWrite=!transparent;
    }
    avatar.visible=opacity>.01;
    for(const {mesh,contact} of footShadows)mesh.material.opacity=opacity*contact;
    camera.position.copy(target).addScaledVector(cameraOffset,cameraDistance/radius);
    camera.lookAt(target);
  }
  return {root,teleport,orbitBy,update};
}
