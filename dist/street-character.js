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
  let cells,centerX=Infinity,centerZ=Infinity;
  function cacheGeometry(geometry,transform){
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    if(!bounds.copy(geometry.boundingBox).applyMatrix4(transform).intersectsBox(area))return;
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
      cells.add({x:a.x,y:a.y,z:a.z,bx,bz,cx,cz,by:b.y-a.y,cy:c.y-a.y,det},
        bounds.min.x,bounds.min.z,bounds.max.x,bounds.max.z);
    }
  }
  function collect(x,z,base){
    centerX=x;centerZ=z;cells=makeGrid(2);
    area.min.set(x-8,base-5,z-8);area.max.set(x+8,base+5,z+8);
    scene.traverseVisible(mesh=>{
      if(!mesh.isMesh||mesh.isSkinnedMesh||mesh.material.transparent||mesh.material.depthWrite===false)return;
      mesh.updateWorldMatrix(true,false);
      if(!mesh.isInstancedMesh){cacheGeometry(mesh.geometry,mesh.matrixWorld);return;}
      if(!mesh.boundingSphere)mesh.computeBoundingSphere();
      if(!area.intersectsSphere(sphere.copy(mesh.boundingSphere).applyMatrix4(mesh.matrixWorld)))return;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        cacheGeometry(mesh.geometry,matrix.premultiply(mesh.matrixWorld));
      }
    });
  }
  return (x,z)=>{
    const base=terrain(x,z);
    if(Math.abs(x-centerX)>7||Math.abs(z-centerZ)>7)collect(x,z,base);
    let top=-Infinity;
    for(const t of cells.at(x,z)){
      const dx=x-t.x,dz=z-t.z;
      const u=(dx*t.cz-dz*t.cx)/t.det,v=(t.bx*dz-t.bz*dx)/t.det;
      if(u<0||v<0||u+v>1)continue;
      const y=t.y+u*t.by+v*t.cy;
      if(y<=base+.65&&y>=base-.65)top=Math.max(top,y);
    }
    return top===-Infinity?base:top;
  };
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
  actions.idle.play();
  const target = new T.Vector3();
  const input = new T.Vector3();
  const cameraOffset=new T.Vector3();
  const solePoint=new T.Vector3();
  let orbit=0, elevation=.24, speed=0, action=actions.idle;
  function plantFeet() {
    if(!soles.length)return;
    // Sample the animated soles after skinning, without shifting the collision root.
    root.updateMatrixWorld(true);
    let lift=-Infinity;
    for(const index of soles){
      skin.getVertexPosition(index,solePoint).applyMatrix4(skin.matrixWorld);
      lift=Math.max(lift,pavement(solePoint.x,solePoint.z)-solePoint.y);
    }
    avatar.position.y+=lift;
    avatar.updateMatrixWorld(true);
  }
  function teleport(eye, at) {
    const [startX,,startZ]=eye;
    let x=startX,z=startZ;
    if(blocked(x,ground(x,z)+1,z)){
      search: for(let radius=2;radius<=32;radius+=2){
        for(let direction=0;direction<16;direction++){
          const angle=direction*Math.PI/8;
          const candidateX=startX+Math.cos(angle)*radius,candidateZ=startZ+Math.sin(angle)*radius;
          if(blocked(candidateX,ground(candidateX,candidateZ)+1,candidateZ))continue;
          x=candidateX;
          z=candidateZ;
          break search;
        }
      }
    }
    if(blocked(x,ground(x,z)+1,z))return false;
    root.position.set(x,ground(x,z),z);
    root.rotation.y=Math.atan2(at[0]-startX,at[2]-startZ);
    orbit=root.rotation.y+Math.PI;
    elevation=.24;
    speed=0;
    mixer.stopAllAction();
    action=actions.idle;
    action.play();
    mixer.update(0);
    plantFeet();
    return true;
  }
  function orbitBy(dx,dy) {
    orbit-=dx*.003;
    elevation=T.MathUtils.clamp(elevation+dy*.003,-.19,1.25);
  }
  function update(dt, keys, camera, min, max) {
    const axis=(positive,negative)=>Number(keys.has(positive))-Number(keys.has(negative));
    input.set(axis('KeyD','KeyA'),0,-axis('KeyW','KeyS')).normalize().applyAxisAngle(T.Object3D.DEFAULT_UP,orbit);
    const moving=input.lengthSq()>0;
    const run=keys.has('ShiftLeft')||keys.has('ShiftRight');
    speed=T.MathUtils.damp(speed,moving?(run?4.5:1.45):0,14,dt);
    if(moving){
      const nextAngle=Math.atan2(input.x,input.z);
      const angle=nextAngle-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-18*dt));
      const x=T.MathUtils.clamp(root.position.x+input.x*speed*dt,min.x,max.x);
      const z=T.MathUtils.clamp(root.position.z+input.z*speed*dt,min.z,max.z);
      const y=ground(x,z);
      if(Math.abs(y-root.position.y)<.36&&!blocked(x,y+1,z))root.position.set(x,y,z);
    }
    const nextAction=moving?(run?actions.run:actions.walk):actions.idle;
    if(nextAction!==action){
      action.fadeOut(.17);
      nextAction.reset().fadeIn(.17).play();
      action=nextAction;
    }
    mixer.update(dt);
    plantFeet();
    target.copy(root.position);
    target.y+=.87;
    const radius=4.15;
    const length=radius*Math.cos(elevation);
    cameraOffset.set(length*Math.sin(orbit),radius*Math.sin(elevation),length*Math.cos(orbit));
    const x=target.x+cameraOffset.x,z=target.z+cameraOffset.z;
    cameraOffset.y=Math.max(cameraOffset.y,ground(x,z)+.45-target.y);
    let fraction=1;
    for(let step=1;step<=16;step++){
      const t=step/16;
      if(!blocked(target.x+cameraOffset.x*t,target.y+cameraOffset.y*t,target.z+cameraOffset.z*t))continue;
      fraction=Math.max(.12,t-.10);
      break;
    }
    camera.position.copy(target).addScaledVector(cameraOffset,fraction);
    camera.lookAt(target);
  }
  return {root,teleport,orbitBy,update};
}
