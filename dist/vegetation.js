import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';
import {stableDetailVisibility} from './render-stability.js';

// Small opaque foliage volumes fill the crown behind individual leaf silhouettes.
// Every tree shares these meshes; seeded variation remains stable between views.
export function createTreeBatch(scene,{ground=()=>0,leafDensity=48,park=false,chunkSize=0,wholeTrees=false}={}) {
  let state=47831;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  function leafCluster(seed) {
    state=seed;
    const positions=[],colors=[];
    const rotation=new T.Quaternion(),axis=new T.Vector3(),p=new T.Vector3();
    const lobe=new T.IcosahedronGeometry(1,0),lobePosition=lobe.attributes.position;
    for(const [i,offset] of [-.16,.16].entries()){
      const color=new T.Color(i?'#617943':'#506939');
      for(let j=0;j<lobePosition.count;j++){
        const x=lobePosition.getX(j),y=lobePosition.getY(j),z=lobePosition.getZ(j);
        const rough=1+Math.sin(x*9+y*14+z*7+seed)*.15;
        positions.push(x*.34*rough+offset,y*.32*rough+i*.06,z*.34*rough-offset*.46);
        const tint=(.83+.16*y+.07*Math.sin(x*18+z*11))*rough;
        colors.push(color.r*tint,color.g*tint,color.b*tint);
      }
    }
    lobe.dispose();
    // The two core lobes use the same geometry budget as ten layered leaves.
    const edgeLeaves=Math.max(5,leafDensity-10);
    for(let i=0;i<edgeLeaves;i++) {
      const az=random()*Math.PI*2,vertical=random()*2-1,r=.36+.24*Math.sqrt(random());
      const spread=Math.sqrt(1-vertical*vertical);
      const center=new T.Vector3(Math.cos(az)*spread*r,vertical*r*.8,Math.sin(az)*spread*r);
      rotation.setFromEuler(new T.Euler(random()*2.4,random()*6.28,random()*3));
      const length=.15+random()*.10,width=length*(.43+random()*.17);
      const vertices=[[0,0,.018],[-width/2,0,0],[0,length*.55,0],[width/2,0,0],[0,-length*.45,0]];
      const shade=new T.Color().setHSL(.24+random()*.055,.25+random()*.18,.24+random()*.15);
      for(const index of [0,1,2,0,2,3,0,3,4,0,4,1]) {
        axis.fromArray(vertices[index]);p.copy(axis).applyQuaternion(rotation).add(center);
        positions.push(p.x,p.y,p.z);colors.push(shade.r,shade.g,shade.b);
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    const normals=geometry.attributes.normal;
    // Keep the small crown volumes rounded under directional sunlight.
    for(const [i,offset] of [-.16,.16].entries())for(let j=0;j<lobePosition.count;j++){
      const n=i*lobePosition.count+j;
      p.set(positions[3*n]-offset,positions[3*n+1]-i*.06,positions[3*n+2]+offset*.46).normalize();
      normals.setXYZ(n,p.x,p.y,p.z);
    }
    return geometry;
  }
  const stemGeometry=new T.CylinderGeometry(.62,1,1,9,1);
  const barkColors=[],barkPosition=stemGeometry.attributes.position;
  for(let i=0;i<barkPosition.count;i++) {
    const tone=.7+.3*Math.abs(Math.sin(Math.atan2(barkPosition.getZ(i),barkPosition.getX(i))*17+barkPosition.getY(i)*3));
    const color=new T.Color('#746855').multiplyScalar(tone);
    barkColors.push(color.r,color.g,color.b);
  }
  stemGeometry.setAttribute('color',new T.Float32BufferAttribute(barkColors,3));
  const geometries=[stemGeometry,leafCluster(63391),leafCluster(9127)],items=[[],[],[]];
  const up=new T.Vector3(0,1,0),transform=new T.Object3D();
  const treePositions=[],shrubPositions=[];
  let shrubCount=0,owner=null;
  function branch(from,to,radius) {
    const a=new T.Vector3(...from),b=new T.Vector3(...to),direction=b.clone().sub(a);
    transform.position.copy(a).add(b).multiplyScalar(.5);
    transform.quaternion.setFromUnitVectors(up,direction.clone().normalize());
    transform.scale.set(radius,direction.length(),radius);transform.updateMatrix();
    items[0].push({matrix:transform.matrix.clone(),color:'#ffffff',owner});
  }
  function leaves(x,y,z,size,variant,stretch=1) {
    transform.position.set(x,y,z);transform.rotation.set(random()*.8,random()*Math.PI*2,random()*.7);
    transform.scale.set(size*(.85+random()*.25),size*stretch,size*(.8+random()*.3));transform.updateMatrix();
    items[1+variant%2].push({owner,matrix:transform.matrix.clone(),color:['#e3e8ce','#c8d6be','#f0edcf'][variant%3]});
  }
  function tree({x,z,height=7,crown=4,base=.42,form='broadleaf'},index=treePositions.length) {
    // Near branches and the distant crown must change as one, including
    // trees planted right on a cell boundary.
    if(wholeTrees&&chunkSize)owner=Math.floor(x/chunkSize)+':'+Math.floor(z/chunkSize);
    state=(Math.round(x*97+z*791)+index*2357)>>>0;
    const y=ground(x,z)+base,phase=random()*Math.PI*2;
    const willow=form==='willow',leanX=(random()-.5)*height*.10,leanZ=(random()-.5)*height*.10;
    const foot=[x,y+height*.13,z],fork=[x+leanX,y+height*(willow?.35:.43),z+leanZ];
    branch([x,y,z],foot,.18+height*.008);
    branch(foot,fork,.137+height*.005);
    branch(fork,[x+leanX*1.55,y+height*.78,z+leanZ*1.55],.095);
    // A raised, irregular deciduous crown with visible branching and sky gaps.
    for(let j=0;j<(park?6:8);j++) {
      const theta=phase+j*2.39996,reach=crown*(.22+random()*.095);
      const start=[fork[0],y+height*(.39+j*.026),fork[2]];
      const tip=[x+Math.cos(theta)*reach,y+height*(.65+random()*.18),z+Math.sin(theta)*reach];
      const elbow=start.map((v,k)=>v+(tip[k]-v)*.57);
      if(willow)elbow[1]+=.10*height;
      branch(start,elbow,.085-j*.004);branch(elbow,tip,.046);
      for(let k=0;k<(park?2:3);k++) {
        const spread=theta+(k-1)*.9,offset=crown*(.055+random()*.04);
        const end=[tip[0]+Math.cos(spread)*offset,tip[1]+(random()-.25)*height*.13,tip[2]+Math.sin(spread)*offset];
        if(willow)end[1]-=height*(.15+k*.09);
        branch(tip,end,.022);
        leaves(...end,crown*(.23+random()*.09),index+j+k,willow?1.65:1);
      }
    }
    for(let j=0;j<(park?4:7);j++) {
      const theta=phase+j*2.4,r=crown*.12;
      leaves(x+Math.cos(theta)*r,y+height*(.81+random()*.1),z+Math.sin(theta)*r,crown*.30,index+j);
    }
    treePositions.push({x,y,z,height,crown});owner=null;
  }
  function shrub(x,z,width=1,height=.65,base=.48) {
    const y=ground(x,z)+base;
    for(let i=0;i<5;i++) {
      const theta=i*2.4,r=width*.22;
      const px=x+Math.cos(theta)*r,pz=z+Math.sin(theta)*r;
      branch([x,y,z],[px,y+height*.7,pz],.015);
      leaves(px,y+height*.63,pz,Math.max(height*.84,width*.60),i,.75);
    }
    shrubPositions.push({x,y,z,width,height});
    shrubCount++;
  }
  return {tree,shrub,finish(){
    const root=new T.Group();root.name='实例化分枝阔叶树与灌木';
    items.forEach((entries,kind)=>{
      if(!entries.length){geometries[kind].dispose();return;}
      const material=new T.MeshStandardMaterial({vertexColors:true,roughness:kind? .88:1,side:kind?T.DoubleSide:T.FrontSide});
      const chunks=new Map();for(const p of entries){const m=p.matrix.elements,key=p.owner??(chunkSize?`${Math.floor(m[12]/chunkSize)}:${Math.floor(m[14]/chunkSize)}`:'all');if(!chunks.has(key))chunks.set(key,[]);chunks.get(key).push(p);}
      for(const [chunkId,chunk] of chunks){
      const mesh=new T.InstancedMesh(geometries[kind],material,chunk.length),color=new T.Color();
      chunk.forEach((p,i)=>{mesh.setMatrixAt(i,p.matrix);mesh.setColorAt(i,color.set(p.color));});
      if(chunkSize)mesh.userData.chunkId=chunkId;
      mesh.name=kind?'不透明几何叶簇':'渐细树干与分枝';
      if(kind)mesh.userData.seasonFoliage=true;
      mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh);
      }
    });
    root.userData={treeCount:treePositions.length,shrubCount,treePositions,shrubPositions};scene.add(root);return root;
  }};
}

export function createTreeDistanceLOD(scene,nearTrees,planting,ground,chunkSize,seedAt=(_p,i)=>i,{enter=185,leave=240,anchored=false}={}){
  nearTrees.userData.managedTrees=true;
  const distant=createUrbanBatch(scene,{ground,chunkSize:anchored?0:chunkSize});
  for(const [i,p] of planting.entries()){
    const seed=seedAt(p,i);
    if(anchored){
      // treePositions already includes the height of a raised planter.
      // Align all parts to the same cell, including the winter branches.
      const h=p.height,b=p.y-ground(p.x,p.z);
      distant.part('stem','#675b49',p.x,b+h*.366,p.z,.351,h*.732,.351);
      for(const k of [-1,1])distant.part('stem','#73634e',p.x,b+h*.59,p.z,.114,h*.377,.114,seed,0,k*.85);
      distant.part('foliage','#526b3d',p.x,b+h*.735,p.z,p.crown*.925,h*.36,p.crown*.871,seed);
      distant.part('foliage','#6a814c',p.x,b+h*.847,p.z,p.crown*.662,h*.362,p.crown*.637,seed+1);
      continue;
    }
    distant.part('stem','#665a45',p.x,p.height*.34,p.z,.26,p.height*.68,.26);
    distant.part('foliage','#587445',p.x,p.height*.76,p.z,p.crown*.85,p.height*.31,p.crown*.72,seed);
    distant.part('foliage','#748755',p.x+.28,p.height*.83,p.z-.29,p.crown*.62,p.height*.30,p.crown*.66,seed+1);
  }
  const chunks=new Map(),far=distant.finish();
  const groups=[[nearTrees,'near']];
  if(!anchored)groups.push([far,'far']);
  for(const [group,level] of groups)for(const mesh of group.children){
    const id=mesh.userData.chunkId;
    if(!chunks.has(id)){
      const [x,z]=id.split(':').map(Number);
      chunks.set(id,{x:x*chunkSize,z:z*chunkSize,near:[],far:[],detailed:true});
    }
    const chunk=chunks.get(id);chunk[level].push(mesh);
    if(level==='far'){mesh.visible=false;mesh.castShadow=false;}
  }
  // Only two distant draws for the whole site. Repack their fixed-size
  // buffers on cell changes. Full bounds remain conservative for all subsets.
  const pack=[];
  if(anchored){
    far.name='街区远景树木';
    const cells=planting.map(p=>chunks.get(Math.floor(p.x/chunkSize)+':'+Math.floor(p.z/chunkSize)));
    for(const mesh of far.children){
      mesh.castShadow=mesh.visible=false;
      const stride=mesh.count/planting.length;
      const attributes=[mesh.instanceMatrix,mesh.instanceColor].map(attr=>({
        attr,source:attr.array.slice(),size:attr.itemSize*stride
      }));
      mesh.count=0;
      pack.push(()=>{
        for(const {attr,source,size} of attributes){
          let count=0;
          for(let i=0;i<cells.length;i++)if(!cells[i].detailed){
            attr.array.set(source.subarray(i*size,(i+1)*size),count*size);
            count++;
          }
          mesh.count=count*stride;
          attr.needsUpdate=true;
        }
        mesh.visible=mesh.count>0;
      });
    }
  }
  return ({x,y,z})=>{
    let changed=false;
    for(const chunk of chunks.values()){
      const dx=Math.max(chunk.x-x,0,x-chunk.x-chunkSize),dz=Math.max(chunk.z-z,0,z-chunk.z-chunkSize);
      const near=stableDetailVisibility(chunk.detailed,Math.hypot(dx,y,dz),enter,leave);
      if(near===chunk.detailed)continue;
      chunk.detailed=near;changed=true;
      chunk.near.forEach(mesh=>mesh.visible=near);
      chunk.far.forEach(mesh=>mesh.visible=!near);
    }
    if(changed)for(const update of pack)update();
    return changed;
  };
}

// Static school grounds and parks without their own distance controller.
// Use local coordinates so rotated campuses and raised planters stay aligned.
export function createStaticTreeLOD(scene){
  const sites=[];
  scene.traverse(group=>{
    const {treePositions,shrubPositions,managedTrees}=group.userData;
    if(!shrubPositions||managedTrees||treePositions.length+shrubPositions.length<6)return;
    sites.push(group);
  });
  const point=new T.Vector3(),last=new T.Vector3(Infinity,Infinity,Infinity);
  const levels=sites.map(group=>{
    group.updateWorldMatrix(true,false);
    const bounds=new T.Box3(),near=group.children.slice(),batch=createUrbanBatch(group);
    for(const [i,p] of group.userData.treePositions.entries()){
      const {x,y,z,height:h,crown:w}=p;
      bounds.expandByPoint(point.set(x,y,z)).expandByPoint(point.set(x,y+h,z));
      batch.part('stem','#71604c',x,y+h*.36,z,.34,h*.72,.34);
      batch.part('foliage','#526c40',x,y+h*.69,z,w*.92,h*.43,w*.86,i);
      batch.part('foliage','#69824b',x,y+h*.84,z,w*.68,h*.34,w*.69,i+1);
    }
    for(const {x,y,z,width,height} of group.userData.shrubPositions){
      bounds.expandByPoint(point.set(x,y,z));
      batch.part('foliage','#587342',x,y+height*.6,z,width,height*.87,width);
    }
    bounds.applyMatrix4(group.matrixWorld);
    const far=batch.finish();far.name='园区远景树冠';far.visible=false;
    return {near,far,bounds};
  });
  return position=>{
    if(last.distanceToSquared(position)<16)return false;
    last.copy(position);
    let changed=false;
    for(const {near,far,bounds} of levels){
      const detailed=stableDetailVisibility(!far.visible,bounds.distanceToPoint(position),245,310);
      if(detailed!==far.visible)continue;
      far.visible=!detailed;
      for(const m of near)m.visible=detailed;
      changed=true;
    }
    return changed;
  };
}
