import {blocksStep} from './walk-contact.js';
import * as T from 'three';
import {femaleGeometry} from './avatar-shape.js';
import {pedestrianClothing} from './seasonal-clothing.js';
import {makeGrid,pointInRing} from './geography.js';

export function createAvatarClearance(buildings,ground) {
  const grid=makeGrid(24);
  for(const [footprint,height,holes=[],holeHeights=[]] of buildings){
    if(!footprint||footprint.length<3||!Number.isFinite(height)||height<.5)continue;
    const x=footprint.map(point=>point[0]),z=footprint.map(point=>point[1]);
    grid.add({footprint,height,holes,holeHeights},Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z));
  }
  return (x,y,z,groundY=ground(x,z,y))=>y<groundY+.35||grid.at(x,z).some(({footprint,height,holes,holeHeights})=>{
    const base=ground(x,z);
    return y>=base-.04&&y<base+height+.35&&pointInRing(x,z,footprint)&&
      !holes.some((ring,i)=>y<base+(holeHeights[i]??Infinity)&&pointInRing(x,z,ring));
  });
}

const avatarCache=new Map();

// The terrain function omits raised road slabs, curbs and paving overlays.
// Index walking surfaces and nearby obstacles only in the local walking area.
export function createPavementSampler(scene,terrain) {
  const area=new T.Box3(),bounds=new T.Box3(),sphere=new T.Sphere();
  const matrix=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  let cells,stairs,obstacles,carEdges,walkFaces,bumperY,centerX=Infinity,centerZ=Infinity,radius=8;
  function covers(x,z,margin=1){
    return Math.max(Math.abs(x-centerX),Math.abs(z-centerZ))+margin<=radius;
  }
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
  // Large road and campus meshes span far beyond the pedestrian query.
  // Keep consecutive triangles together so their original order, normals,
  // stair bases and car-edge intersections survive every cache rebuild.
  const batches=new WeakMap(),batchSize=32*3,point=new T.Vector3();
  function triangleBounds(geometry,position,index,count){
    const buffer=position.isInterleavedBufferAttribute?position.data:position;
    if(buffer.usage!==T.StaticDrawUsage||(index&&index.usage!==T.StaticDrawUsage))return null;
    const prior=batches.get(geometry);
    if(prior&&prior.position===position&&prior.index===index&&prior.count===count&&
       prior.version===buffer.version&&prior.indexVersion===index?.version)return prior.boxes;
    const boxes=[];
    for(let start=0;start<count;start+=batchSize){
      const box=new T.Box3(),end=Math.min(start+batchSize,count);
      for(let i=start;i<end;i++){
        point.fromBufferAttribute(position,index?index.getX(i):i);
        box.expandByPoint(point);
      }
      boxes.push(box);
    }
    batches.set(geometry,{position,index,count,version:buffer.version,indexVersion:index?.version,boxes});
    return boxes;
  }
  // For an affine transform each axis reaches its extrema at the matching
  // box corners. Preserve the exact multiply/add order of Vector3.applyMatrix4.
  function transformBounds(box,transform){
    const e=transform.elements,{min,max}=box;
    if(e[3]||e[7]||e[11]||e[15]!==1||box.isEmpty())return bounds.copy(box).applyMatrix4(transform);
    for(let i=0;i<3;i++){
      const x0=e[i]*min.x,x1=e[i]*max.x,y0=e[i+4]*min.y,y1=e[i+4]*max.y;
      const z0=e[i+8]*min.z,z1=e[i+8]*max.z;
      bounds.min.setComponent(i,Math.min(x0,x1)+Math.min(y0,y1)+Math.min(z0,z1)+e[i+12]);
      bounds.max.setComponent(i,Math.max(x0,x1)+Math.max(y0,y1)+Math.max(z0,z1)+e[i+12]);
    }
    return bounds;
  }
  function cacheGeometry(geometry,transform,isStair=false,hasDetailedCollider=false,foliage=false){
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    if(!transformBounds(geometry.boundingBox,transform).intersectsBox(area))return;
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
    const boxes=count>=1536?triangleBounds(geometry,position,index,count):null;
    for(let i=0;i<count;i+=3){
      if(boxes&&i%batchSize===0&&
         !transformBounds(boxes[i/batchSize],transform).expandByScalar(1e-6).intersectsBox(area)){
        i+=batchSize-3;
        continue;
      }
      a.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(transform);
      b.fromBufferAttribute(position,index?index.getX(i+1):i+1).applyMatrix4(transform);
      c.fromBufferAttribute(position,index?index.getX(i+2):i+2).applyMatrix4(transform);
      bounds.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c);
      if(!bounds.intersectsBox(area))continue;
      cacheCarEdge();
      const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z;
      const det=bx*cz-bz*cx;
      // Read the actual face in world space. A batched wall can be much
      // longer than a fixture, and a horizontal rail can miss bumper height.
      if(walkFaces&&!isStair&&!foliage&&bounds.max.y-bounds.min.y>.005){
        const by=b.y-a.y,cy=c.y-a.y,nx=by*cz-bz*cy,nz=bx*cy-by*cx;
        if(nx*nx+nz*nz>25*det*det){
          const face={points:[a.clone(),b.clone(),c.clone()],minY:bounds.min.y,maxY:bounds.max.y};
          walkFaces.add(face,bounds.min.x-.3,bounds.min.z-.3,bounds.max.x+.3,bounds.max.z+.3);
        }
      }
      if(det>=-1e-8)continue;
      bounds.intersect(area);
      const surfaces=isStair?stairs:cells;
      surfaces.add({x:a.x,y:a.y,z:a.z,bx,bz,cx,cz,by:b.y-a.y,cy:c.y-a.y,det,bottom},
        bounds.min.x,bounds.min.z,bounds.max.x,bounds.max.z);
    }
  }
  const localArea=new T.Box3(),inverse=new T.Matrix4();
  // Queries never leave the current square without first rebuilding it.
  // Use the same world grid lines and insertion order as makeGrid, with
  // numeric offsets for the small subset of cells in this square.
  function localGrid(size){
    const left=Math.floor(area.min.x/size),right=Math.floor(area.max.x/size);
    const top=Math.floor(area.min.z/size),bottom=Math.floor(area.max.z/size);
    const stride=right-left+1,items=[];
    return {
      add(item,minX,minZ,maxX,maxZ){
        const endX=Math.min(right,Math.floor(maxX/size)),endZ=Math.min(bottom,Math.floor(maxZ/size));
        const startX=Math.max(left,Math.floor(minX/size)),startZ=Math.max(top,Math.floor(minZ/size));
        for(let j=startZ;j<=endZ;j++){
          const row=(j-top)*stride-left;
          for(let i=startX;i<=endX;i++)(items[row+i]??=[]).push(item);
        }
      },
      at(x,z){
        const i=Math.floor(x/size),j=Math.floor(z/size);
        if(i<left||i>right||j<top||j>bottom)return [];
        return items[(j-top)*stride+i-left]??[];
      }
    };
  }
  function collect(x,z,base,extent=8){
    radius=extent;
    centerX=x;centerZ=z;bumperY=base+.78;
    area.min.set(x-radius,base-5,z-radius);area.max.set(x+radius,base+5,z+radius);
    cells=localGrid(2);stairs=localGrid(2);obstacles=localGrid(2);carEdges=localGrid(3);
    if(walkFaces)walkFaces=localGrid(1);
    visitGeometry(scene,cacheGeometry);
  }
  // Use the same transformed instance extents for cache construction and
  // streamed changes. A district may span streets far beyond its centre.
  function visitGeometry(root,visit){
    root.traverseVisible(mesh=>{
      if(centerX===Infinity)return;
      const eligible=mesh.isMesh&&!mesh.isSkinnedMesh&&!mesh.userData.meadowClumps&&!mesh.userData.vehiclePart&&!mesh.material.transparent&&mesh.material.depthWrite!==false;
      // traverseVisible visits parents first. Only the traversal root
      // needs to refresh ancestors outside this subtree.
      if(eligible||mesh.children.length)mesh.updateWorldMatrix(mesh===root,false);
      if(!eligible)return;
      const isStair=mesh.userData.walkableStairs===true;
      if(!mesh.isInstancedMesh){visit(mesh.geometry,mesh.matrixWorld,isStair,mesh.userData.hasDetailedCollider,mesh.userData.seasonFoliage);return;}
      if(!mesh.boundingSphere)mesh.computeBoundingSphere();
      if(!area.intersectsSphere(sphere.copy(mesh.boundingSphere).applyMatrix4(mesh.matrixWorld)))return;
      // Reject distant instances in batch space before building a world
      // matrix or transforming eight corners. Include off-centre geometry,
      // rotation and non-uniform scale in the conservative projected extents.
      const g=mesh.geometry;
      if(!g.boundingBox)g.computeBoundingBox();
      const {min,max}=g.boundingBox;
      const ex=Math.max(Math.abs(min.x),Math.abs(max.x));
      const ey=Math.max(Math.abs(min.y),Math.abs(max.y));
      const ez=Math.max(Math.abs(min.z),Math.abs(max.z));
      localArea.copy(area).applyMatrix4(inverse.copy(mesh.matrixWorld).invert());
      const lo=localArea.min,hi=localArea.max,m=mesh.instanceMatrix.array;
      for(let i=0,k=0;i<mesh.count;i++,k+=16){
        const rx=Math.abs(m[k])*ex+Math.abs(m[k+4])*ey+Math.abs(m[k+8])*ez;
        if(m[k+12]+rx<lo.x||m[k+12]-rx>hi.x)continue;
        const rz=Math.abs(m[k+2])*ex+Math.abs(m[k+6])*ey+Math.abs(m[k+10])*ez;
        if(m[k+14]+rz<lo.z||m[k+14]-rz>hi.z)continue;
        mesh.getMatrixAt(i,matrix);
        visit(mesh.geometry,matrix.premultiply(mesh.matrixWorld),isStair,false,mesh.userData.seasonFoliage);
        if(centerX===Infinity)return;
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
    if(!covers(x,z)||Math.abs(base+.78-bumperY)>.54)collect(x,z,base);
    let highest=-Infinity;
    for(const t of stairs.at(x,z)){
      const y=surfaceAt(t,x,z);
      if(Math.abs(y-feetY)<=.36)highest=Math.max(highest,y);
    }
    return highest===-Infinity?undefined:highest;
  }
  const sample=(x,z,feetY)=>{
    const base=terrain(x,z,feetY);
    if(!covers(x,z)||Math.abs(base+.78-bumperY)>.54)collect(x,z,base);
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
  // Read-only seat and railing probe, including high step tops which are
  // deliberately excluded by the walking step-height limit.
  sample.support=(x,z,base)=>{
    if(!covers(x,z))collect(x,z,terrain(x,z));
    let top=base;
    for(const grid of [cells,stairs])for(const t of grid.at(x,z)){
      const y=surfaceAt(t,x,z);
      if(y<=base+1.65)top=Math.max(top,y);
    }
    return top;
  };
  sample.covers=covers;
  // Keep nearby walkers, the player and the car in one shared surface cache.
  sample.prepare=(x,z,reach)=>{
    if(!covers(x,z,reach+1))collect(x,z,terrain(x,z),reach+16);
  };
  sample.occluded=(x,y,z)=>{
    if(!covers(x,z))collect(x,z,terrain(x,z));
    return obstacles.at(x,z).some(b=>x>b.min.x-.15&&x<b.max.x+.15&&z>b.min.z-.15&&z<b.max.z+.15&&y>b.min.y-.15&&y<b.max.y+.15);
  };
  sample.invalidate=()=>{centerX=Infinity;centerZ=Infinity;};
  sample.invalidateObject=root=>{
    if(centerX===Infinity)return;
    visitGeometry(root,(geometry,transform)=>{
      if(!geometry.boundingBox)geometry.computeBoundingBox();
      if(transformBounds(geometry.boundingBox,transform).intersectsBox(area))sample.invalidate();
    });
  };
  sample.invalidateRegion=(x,z,size)=>{
    if(centerX+radius>=x&&centerX-radius<=x+size&&centerZ+radius>=z&&centerZ-radius<=z+size)sample.invalidate();
  };
  sample.carEdges=(x,z,feetY)=>{
    const base=terrain(x,z,feetY);
    if(!covers(x,z,3.8)||Math.abs(base+.78-bumperY)>.20)collect(x,z,base);
    return carEdges.at(x,z);
  };
  // Only a moving avatar needs this index. Camera, driving, ground and
  // teleport queries keep their original rules.
  sample.blocksStep=(start,x,z,feetY)=>{
    const base=terrain(x,z,feetY);
    if(!walkFaces||!covers(x,z)||Math.abs(base+.78-bumperY)>.54){
      walkFaces=true;
      collect(x,z,base,covers(x,z)?radius:8);
    }
    for(const face of walkFaces.at(x,z))if(blocksStep(face,start,x,z,feetY))return true;
    return false;
  };
  sample.blocked=(x,z,feetY=terrain(x,z),padding=.28)=>{
    const base=terrain(x,z,feetY);
    if(!covers(x,z)||Math.abs(base+.78-bumperY)>.54)collect(x,z,base);
    // A tall riser stops a sideways approach. The raised landing has a clear
    // passage below it, so its ceiling must not block someone on the ground.
    if(stairs.at(x,z).some(t=>t.bottom<feetY+1.7&&surfaceAt(t,x,z)>feetY+.36))return true;
    return obstacles.at(x,z).some(b=>x>b.min.x-padding&&x<b.max.x+padding&&z>b.min.z-padding&&z<b.max.z+padding);
  };
  return sample;
}

export const streetAvatarCatalog=[
  {id:'traveller',name:'原角色',file:'figure.glb',followRadius:5.6,followHeight:1.02,eyeHeight:1.65},
  {id:'woman',name:'女性角色',file:'figure.glb',followRadius:5.6,followHeight:1.02,eyeHeight:1.65},
  {id:'naiwa',name:'奶蛙',key:'O',file:'naiwa.glb',followRadius:4.15,followHeight:.87,eyeHeight:1.03},
];

const embeddedStreetModels={};
export function loadStreetModel({file}) {
  const url='./avatar/'+file;
  if(!avatarCache.has(url)){
    avatarCache.set(url,readStreetAvatar(url,embeddedStreetModels[file]).catch(error=>{
      avatarCache.delete(url);
      throw error;
    }));
  }
  return avatarCache.get(url);
}

export function loadStreetAvatar(){return loadStreetModel(streetAvatarCatalog[0]);}
export function loadNaiwaAvatar(){return loadStreetModel(streetAvatarCatalog.find(model=>model.id==='naiwa'));}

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

export function cloneStreetAvatar(source) {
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

// The scooter snaps to the road heading and leans the torso forward. Keep
// the white shirt and yellow suit lit mostly by the same neutral sky fill in
// both poses. Retain some directional shading and follow the day/night cycle.
function playerMaterial(source){
  const material=source.clone();
  material.userData.playerSkin=true;
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      #if NUM_HEMI_LIGHTS > 0
        vec3 base=diffuseColor.rgb;
        bool whiteShirt=base.b>.8 && base.g>.8;
        bool yellowSuit=base.r>.8 && base.g>.35 && base.b<.1;
        if(whiteShirt || yellowSuit){
          vec3 skyFill=hemisphereLights[0].skyColor+hemisphereLights[0].groundColor;
          float brightness=dot(skyFill,vec3(.2126,.7152,.0722))*.25;
          outgoingLight=mix(outgoingLight,base*brightness,.8);
        }
      #endif
      #include <opaque_fragment>`);
  };
  return material;
}

function createStreetRig(asset,{id,followRadius,followHeight,eyeHeight}){
  if(!asset)return null;
  const avatar=cloneStreetAvatar(asset.scene);
  const avatarMaterials=[];
  avatar.traverse(mesh=>{
    if(!mesh.isMesh)return;
    mesh.receiveShadow=true;
    const clone=material=>{const copy=playerMaterial(material);avatarMaterials.push(copy);return copy;};
    mesh.material=Array.isArray(mesh.material)?mesh.material.map(clone):clone(mesh.material);
  });
  const skin=avatar.getObjectByProperty('isSkinnedMesh',true);
  if(id==='woman')skin.geometry=femaleGeometry(skin.geometry);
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
  return {id,avatar,avatarMaterials,skin,soles,mixer,actions,walkSpeed,runSpeed,followRadius,followHeight,eyeHeight,
    walkDuration:actions.walk.getClip().duration,runDuration:actions.run.getClip().duration};
}

const pedestrianShirts=['#617e99','#a85649','#668673','#d29a54','#545567','#e4d6c4'];
const pedestrianWardrobe=new WeakMap();
export function pedestrianGeometry(source,outfit){
  if(!pedestrianWardrobe.has(source))pedestrianWardrobe.set(source,new Map());
  const variants=pedestrianWardrobe.get(source);
  const shirt=pedestrianShirts[outfit]??pedestrianShirts[Math.floor(Math.random()*pedestrianShirts.length)];
  if(variants.has(shirt))return variants.get(shirt);
  // figure.glb has one vertex-colored mesh. Share all buffers except the
  // colors, and leave the light shoes below the waist in their original color.
  const geometry=new T.BufferGeometry();
  geometry.setIndex(source.index);
  for(const [name,attribute] of Object.entries(source.attributes))geometry.setAttribute(name,attribute);
  const {position,color}=source.attributes;
  const colors=new T.Uint8BufferAttribute(color.count*3,3,true),tint=new T.Color(shirt);
  for(let i=0;i<color.count;i++){
    if(position.getY(i)>.9&&color.getZ(i)>.8)colors.setXYZ(i,tint.r,tint.g,tint.b);
    else colors.setXYZ(i,color.getX(i),color.getY(i),color.getZ(i));
  }
  geometry.setAttribute('color',colors);
  geometry.userData.warmth=[-1.6,.7,-.6,1.6,-1,1][pedestrianShirts.indexOf(shirt)];
  variants.set(shirt,geometry);
  return geometry;
}

let contactShadowMap;
function createContactShadow(width,depth){
  if(!contactShadowMap){
    const pixels=new Uint8Array(32*32*4);
    for(let y=0;y<32;y++)for(let x=0;x<32;x++){
      const r=Math.hypot((x-15.5)/15.5,(y-15.5)/15.5),i=(y*32+x)*4;
      pixels[i+3]=Math.round(140*Math.max(0,1-r)**2);
    }
    contactShadowMap=new T.DataTexture(pixels,32,32);
    contactShadowMap.magFilter=T.LinearFilter;
    contactShadowMap.minFilter=T.LinearFilter;
    contactShadowMap.needsUpdate=true;
  }
  const material=new T.MeshBasicMaterial({map:contactShadowMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false});
  const shadow=new T.Mesh(new T.PlaneGeometry(width,depth),material);
  shadow.rotation.x=-Math.PI/2;
  shadow.renderOrder=1;
  return shadow;
}

const pedestrianWatch=new T.Mesh(new T.CylinderGeometry(.035,.035,.036,12),
  new T.MeshStandardMaterial({color:'#263344',roughness:.48}));
pedestrianWatch.name='路人腕表';
// Moving accessories must not enter the cached static collision grid.
pedestrianWatch.userData.vehiclePart=true;
pedestrianWatch.position.y=-.18;

// Arm targets are directions in the torso's frame (+Z forward). Aim the
// forearm relative to the shoulder so the elbow stays connected as it moves.
export function pedestrianGestures(root){
  const spine=root.getObjectByName('Spine'),head=root.getObjectByName('Head');
  const left=root.getObjectByName('ShoulderL'),right=root.getObjectByName('ShoulderR');
  const elbowL=root.getObjectByName('ElbowL'),elbowR=root.getObjectByName('ElbowR');
  if(!elbowL.getObjectByName(pedestrianWatch.name))elbowL.add(pedestrianWatch.clone());
  const joints=[spine,head,left,right,elbowL,elbowR];
  const base=joints.map(joint=>joint.quaternion.clone());
  const down=new T.Vector3(0,-1,0),direction=new T.Vector3();
  const target=new T.Quaternion(),rotation=new T.Euler();
  let posed=false,weight=0;
  function arm(shoulder,elbow,x,y,z,fx,fy,fz){
    target.setFromUnitVectors(down,direction.set(x,y,z).normalize());
    shoulder.quaternion.slerp(target,weight);
    direction.set(fx,fy,fz).normalize().applyQuaternion(target.invert());
    elbow.quaternion.slerp(target.setFromUnitVectors(down,direction),weight);
  }
  function tilt(joint,x,y=0,z=0){
    joint.quaternion.slerp(target.setFromEuler(rotation.set(x,y,z)),weight);
  }
  function apply(name,t,intensity=1){
    if(!name)return;
    for(let i=0;i<joints.length;i++)base[i].copy(joints[i].quaternion);
    posed=true;
    weight=intensity*T.MathUtils.smoothstep(Math.min(t,1-t),0,.21);
    const phase=t*Math.PI*2;
    switch(name){
      case 'sweep':
        weight=1;
        arm(right,elbowR,.06*Math.sin(phase),-.215,.105,.145*Math.sin(phase),-.115,.204);
        tilt(head,.22,-.11*Math.sin(phase));
        break;
      case 'wave':
        arm(right,elbowR,.20,.035,.125,.11*Math.sin(phase*3),.26,.06);
        tilt(head,.035*Math.sin(phase*2),-.07,.09);
        tilt(spine,.04,-.13,-.055);
        break;
      case 'talk':
        arm(right,elbowR,.065,-.19,.15,-.06,.055+.105*Math.sin(phase*2),.23);
        arm(left,elbowL,-.06,-.22,.09,.08,-.045-.10*Math.sin(phase*2),.22);
        tilt(head,.065*Math.sin(phase*2),.11*Math.sin(phase));
        tilt(spine,.055,.12*Math.sin(phase));
        break;
      case 'nod':
        tilt(head,.08-.17*Math.cos(phase*3),0,.045);
        tilt(spine,.065-.035*Math.cos(phase*3));
        break;
      case 'startle':
        arm(left,elbowL,-.18,-.04,.14,.075,.23,.1);
        arm(right,elbowR,.18,-.04,.14,-.075,.23,.1);
        tilt(spine,-.24,.15);
        tilt(head,.12,-.23);
        break;
      case 'watch':
        arm(left,elbowL,-.035,-.15,.19,.245,.11,.075);
        arm(right,elbowR,.045,-.20,.13,-.20,.125+.02*Math.sin(phase*3),.115);
        tilt(spine,.15,-.10);
        tilt(head,.56,-.23);
        break;
      case 'look': {
        const turn=.78*Math.sin(phase);
        arm(right,elbowR,.05,.135,.20,-.21,.205,-.035);
        tilt(spine,-.04,turn*.6);
        tilt(head,-.09,turn*.4);
        break;
      }
      case 'stretch':
        arm(left,elbowL,-.065,.24,.025,.14,.245,.04);
        arm(right,elbowR,.065,.24,.025,-.14,.245,.04);
        tilt(spine,-.12,0,.12*Math.sin(phase));
        tilt(head,-.20);
        break;
    }
  }
  function restore(){
    // The mixer skips unchanged tracks, so undo the last overlay before sampling.
    if(!posed)return;
    for(let i=0;i<joints.length;i++)joints[i].quaternion.copy(base[i]);
    posed=false;
  }
  return {apply,restore};
}

// One camera frustum per frame for all pedestrian groups, including those
// with a translated/rotated parent. Test the whole body, not just the feet.
export function createPedestrianView(camera){
  const frustum=new T.Frustum(),matrix=new T.Matrix4(),body=new T.Sphere();
  let range;
  function refresh(driving){
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    range=driving?60:42;
  }
  function contains(root,radius=1.18){
    root.localToWorld(body.center.set(0,.9,0));
    body.radius=radius*root.scale.y;
    return body.center.distanceToSquared(camera.position)<=range*range&&frustum.intersectsSphere(body);
  }
  return {refresh,contains};
}

export function createPedestrianRig(asset,outfit,view,custom=false){
  if(!asset)return null;
  const root=cloneStreetAvatar(asset.scene);
  root.name='街景路人';
  const skin=root.getObjectByProperty('isSkinnedMesh',true);
  skin.receiveShadow=true;
  const model=root.children.find(child=>child.userData.locomotion);
  const walkSpeed=model?.userData.locomotion?.walkSpeed??1.45;
  const mixer=new T.AnimationMixer(root);
  const idle=mixer.clipAction(T.AnimationClip.findByName(asset.animations,'idle'));
  const walk=mixer.clipAction(T.AnimationClip.findByName(asset.animations,'walk'));
  const run=custom&&mixer.clipAction(T.AnimationClip.findByName(asset.animations,'run')).play().setEffectiveWeight(0);
  const jump=custom&&mixer.clipAction(T.AnimationClip.findByName(asset.animations,'jump')).play().setEffectiveWeight(0);
  if(jump)jump.paused=true;
  const height=skin.geometry.boundingBox.max.y;
  if(!custom){
    skin.geometry=pedestrianGeometry(skin.geometry,outfit);
    root.userData.gender=(outfit??Math.floor(Math.random()*2))%2+1;
  }
  const shadow=createContactShadow(.94,1.04);
  shadow.name='路人接触阴影';
  shadow.position.y=.012;
  root.add(shadow);
  const gestures=pedestrianGestures(root);
  const dress=custom?null:pedestrianClothing(root,skin);
  idle.time=Math.random()*idle.getClip().duration;
  walk.time=Math.random()*walk.getClip().duration;
  idle.play();
  walk.setEffectiveWeight(0).play();
  let gait=0;
  function update(dt,speed,gesture,progress,jumpAge){
    if(view){
      root.visible=view.contains(root);
      if(!root.visible)return;
    }
    dress?.();
    gestures.restore();
    gait=T.MathUtils.damp(gait,speed>0?1:0,18,dt);
    idle.setEffectiveWeight(1-gait);
    walk.setEffectiveWeight(gait).setEffectiveTimeScale(speed/walkSpeed);
    if(custom){
      const flight=Number.isFinite(jumpAge)?T.MathUtils.smoothstep(Math.min(jumpAge,.65-jumpAge),0,.12):0;
      const running=T.MathUtils.smoothstep(speed,walkSpeed,model?.userData.locomotion?.runSpeed??4.5);
      jump.time=flight?jumpAge/.65*jump.getClip().duration:0;
      jump.setEffectiveWeight(flight);
      idle.setEffectiveWeight((1-flight)*(1-gait));
      walk.setEffectiveWeight((1-flight)*gait*(1-running));
      run.setEffectiveWeight((1-flight)*gait*running).setEffectiveTimeScale(speed/(model?.userData.locomotion?.runSpeed??4.5));
    }
    mixer.update(dt);
    gestures.apply(gesture,progress);
  }
  mixer.update(0);
  // Sample animation clips in room time, including after an off-screen gap.
  function sampleAt(time,distance,speed,gesture,progress){
    dress?.();
    gestures.restore();
    idle.time=time%idle.getClip().duration;
    walk.time=(distance/walkSpeed)%walk.getClip().duration;
    const weight=T.MathUtils.smoothstep(speed,0,.75);
    idle.setEffectiveWeight(1-weight);
    walk.setEffectiveWeight(weight);
    mixer.update(0);
    gestures.apply(gesture,progress);
  }
  return {root,update,height,sampleAt};
}

export function createStreetCharacter(scene,ground,asset,blocked,pavement=ground,naiwaAsset=null) {
  return createStreetPlayer(scene,ground,{traveller:asset,naiwa:naiwaAsset},blocked,pavement);
}

export function createStreetPlayer(scene,ground,assets,blocked,pavement=ground) {
  const root=new T.Group();
  root.name='街景玩家角色';
  root.visible=false;
  scene.add(root);
  const rigs=streetAvatarCatalog.map(model=>createStreetRig(assets[model.id],model)).filter(Boolean);
  let rig=rigs[0];
  if(!rig)return {root,avatarId:null,isNaiwa:false,setAvatar:()=>false,setNaiwa:()=>false,playEmote:()=>false};
  root.add(rig.avatar);
  // A cheap local contact shadow follows each animated foot. It needs no
  // per-frame redraw of the entire city's directional shadow map.
  const footShadows=['FootL','FootR'].map(name=>{
    const mesh=createContactShadow(.62,.78);
    mesh.name='角色脚底接触阴影 · '+name;
    root.add(mesh);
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
  let performing=false,jumpWeight=0,emoteWeight=0,life;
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
    life?.reset();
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
    if(airborne||life?.falling)return;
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
    if(soles.length&&!life?.falling)avatar.position.y+=(rig.id==='naiwa'&&!life?.seated)||airborne||jumpWeight>0?lift:Math.max(0,lift);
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
    life?.reset();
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
    life?.activity();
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
    if(Math.abs(delta)>=.36||bodyBlocked(x,z,currentFloor)||
      pavement.blocksStep?.(start,x,z,currentFloor)||pavement.blocksWalk?.(start,x,y,z))return 0;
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
    life?.restore();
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
    life?.apply(rig.avatar,dt);
  }
  let firstPerson=false;
  function setFirstPerson(enabled){
    firstPerson=enabled;
    elevation=enabled?0:.24;
  }
  function setPlayerOpacity(opacity){
    for(const material of rig.avatarMaterials){
      const transparent=opacity<1;
      if(material.transparent!==transparent){material.transparent=transparent;material.needsUpdate=true;}
      material.opacity=opacity;material.depthWrite=!transparent;
    }
  }
  function ridingSkin(){
    // Camera collision may have faded the walker immediately before mounting.
    setPlayerOpacity(1);
    return rig.skin;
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
    life?.input(dt,moving,airborne);
    const requestedSpeed=keys.has('ShiftLeft')||keys.has('ShiftRight')?rig.runSpeed:
      life?.slow||keys.has('KeyZ')?rig.walkSpeed*.55:rig.walkSpeed;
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
      camera.position.y=pavement(root.position.x,root.position.z,root.position.y)+airGap+rig.eyeHeight-(life?.lowering??0);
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
    setPlayerOpacity(opacity);
    rig.avatar.visible=opacity>.01;
    for(const {mesh,contact} of footShadows)mesh.material.opacity=opacity*contact;
    camera.position.copy(target).addScaledVector(cameraOffset,cameraDistance/radius);
    camera.lookAt(target);
  }
  startRig();
  return {root,teleport,orbitBy,facePoint,update,jump,playEmote,setAvatar,setFirstPerson,ridingSkin,get firstPerson(){return firstPerson;},
    set life(value){life=value;},get life(){return life;},get airborne(){return airborne;},
    get headHeight(){return rig.avatar.position.y+rig.skin.geometry.boundingBox.max.y;},get avatarId(){return rig.id;},
    setNaiwa(enabled){return setAvatar(enabled?'naiwa':'traveller');},get isNaiwa(){return rig.id==='naiwa';}};
}
