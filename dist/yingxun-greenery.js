import {isMoatCorridor} from './moat-data.js';
import {isGateApproach} from './gate-approaches.js';
import {inYingxunSquare} from './yingxun-square.js';
import {moatTerrainGroundHeight} from './moat-terrain.js';
import {liugenGroundPieces,liugenRoadsideReserved} from './liugen-underpass.js';
import {sample} from './geography.js';
import * as T from 'three';
import {createSurveySurfaces} from './survey-surfaces.js';
import {createTreeBatch,createTreeDistanceLOD} from './vegetation.js';
import {createUrbanBatch} from './urban-batch.js';
import {westGroundHeight} from './west-terrain.js';
import {yingxunParkBoundary,yingxunClearings,yingxunPonds,yingxunParkPaths,isYingxunPark,canPlantYingxun,planYingxunPlanting} from './yingxun-park-data.js';

import {litterStation,woodSeat,binLabels} from './tiansen-apron.js';

export const yingxunFountainStops=[
  ['同心铺装',[304,66,801],[304,0,759]],
  ['喷泉近景',[314,1.804,773.11],[301,2.21,758]],
  ['夜间水景',[309.61,2.2,779.581],[303,2.4,757.61]],
  ['树下歇脚',[338.94,1.94,768.33],[343.4,1.03,766.67]],
  ['环形排水槽',[312.18,1.51,771.44],[310.24,.22,770.39]]
].map(([label,eye,target])=>({name:'迎薰公园 · '+label,eye,target,keywords:'迎薰公园 音乐喷泉 喷泉广场 '+label,
  address:'迎薰公园东侧圆形广场 · 卫星轮廓参考，喷头、铺装和设施按比例估计'}));

// Keep the original 180 m LOD cells for switching, but submit only the visible
// instances of each material in each half of the park. Retain source buffers
// on the CPU so returning to a cell restores the same branches and colours.
function packYingxunTrees(group){
  const buckets=[];
  for(const source of group.children){
    const west=Number(source.userData.chunkId.split(':')[0]) < -1;
    let bucket=buckets.find(b=>b.west===west&&b.first.geometry===source.geometry&&b.first.material===source.material);
    if(!bucket){bucket={west,first:source,sources:[]};buckets.push(bucket);}
    bucket.sources.push(source);
  }
  group.clear();
  const refresh=buckets.map(({first,sources})=>{
    const capacity=sources.reduce((n,m)=>n+m.count,0);
    const mesh=new T.InstancedMesh(first.geometry,first.material,capacity);
    mesh.name=first.name;mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;
    if(first.userData.seasonFoliage)mesh.userData.seasonFoliage=true;
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    mesh.boundingSphere=new T.Sphere();group.add(mesh);
    const previous=[];
    return ()=>{
      if(sources.every((m,i)=>previous[i]===m.visible))return;
      mesh.boundingSphere.makeEmpty();
      let count=0;
      sources.forEach((m,i)=>{
        previous[i]=m.visible;
        if(!m.visible)return;
        mesh.instanceMatrix.array.set(m.instanceMatrix.array,count*16);
        mesh.instanceColor.array.set(m.instanceColor.array,count*3);
        mesh.boundingSphere.union(m.boundingSphere);count+=m.count;
      });
      mesh.count=count;mesh.visible=count>0;mesh.boundingBox=null;
      if(count)for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize);attr.needsUpdate=true;
      }
    };
  });
  return ()=>refresh.forEach(sync=>sync());
}

function yingxunWetStone(){
  const tile=document.createElement('canvas');tile.width=tile.height=512;
  const ctx=tile.getContext('2d');
  ctx.fillStyle='#556666';ctx.fillRect(0,0,512,512);
  for(let i=0;i<8;i++)for(let j=-1;j<4;j++){
    ctx.fillStyle=['#809695','#879c99','#8a9b96','#829693','#869692'][(i*3+j+5)%5];
    ctx.fillRect(j*128+(i%2)*64,i*64,126.5,62.5);
  }
  const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(7,7);map.anisotropy=4;
  return map;
}

function paveYingxunFountain(fountain){
  const vertices=[],colors=[],indices=[],tint=new T.Color();
  function band(inner,outer,count,tones,gap=.014){
    for(let i=0;i<count;i++){
      const a=2*Math.PI*i/count+gap/outer,b=2*Math.PI*(i+1)/count-gap/outer;
      const j=vertices.length/3;
      tint.set(tones[i%tones.length]);
      for(const [r,angle] of [[inner,a],[inner,b],[outer,b],[outer,a]]){
        vertices.push(r*Math.cos(angle),.023,r*Math.sin(angle));colors.push(tint.r,tint.g,tint.b);
      }
      indices.push(j,j+1,j+2,j,j+2,j+3);
    }
  }
  // Alternating stone borders and a continuous slotted drain around the wet deck.
  band(13.48,13.62,144,['#858985']);
  band(13.62,13.89,720,['#37403f','#5a615f'],.021);
  band(13.89,14.24,144,['#84837c','#8f8981','#797d77']);
  for(const r of [19,25,32,39,43]){
    const n=Math.round(r/2)*12;
    for(const edge of [r-.65,r+.05])band(edge,edge+.12,n,['#746c60']);
    band(r-.52,r+.04,n,['#a48068','#ac8b73','#987c6a','#b3917a','#dfd5b9','#d2c7ac']);
  }
  const stone=new T.BufferGeometry();
  stone.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  stone.setAttribute('color',new T.Float32BufferAttribute(colors,3));stone.setIndex(indices);stone.computeVertexNormals();
  const rings=new T.Mesh(stone,new T.MeshStandardMaterial({vertexColors:true,roughness:.86}));
  rings.name='迎薰公园 · 环形石材和排水篦子';rings.receiveShadow=true;fountain.add(rings);
}

function furnishYingxunFountain(fountain){
  // Coordinates of the shared furniture models are relative to a 22 cm curb.
  const fixtures=new T.Group();fixtures.position.y=-.206;fountain.add(fixtures);
  const batch=createUrbanBatch(fixtures),bins=[];
  for(const side of [-1,1])for(const k of [-1,1]){
    const x=side*40.36,z=k*7.5;
    bins.push({kind:'bin',u:x,v:z});litterStation(batch,x,z);
    for(const offset of [-2.34,2.34]){
      const seat={box:(color,u,y,v,w,h,d,...rot)=>batch.box(color,x+side*u,y,z+offset+side*v,w,h,d,(rot[0]??0)+(side<0?Math.PI:0),...rot.slice(1))};
      woodSeat(seat,0,0);
    }
    for(const end of [-1,1]){
      const v=z+end*4.52;
      batch.box('#847b72',x,.424,v,.96,.426,1.74);
      batch.box('#ccc7b7',x,.659,v,1.025,.108,1.8);
      batch.box('#4e4939',x,.718,v,.818,.029,1.58);
      for(let j=-2;j<=2;j++){
        batch.part('foliage',j%2?'#567548':'#72824f',x,.91,v+j*.29,.76,.556,.681);
        for(const s of [-1,1])batch.part('globe',s>0?'#bb5356':'#ecbf59',x+s*.173,1.148,v+j*.28,.15,.114,.142);
      }
    }
  }
  batch.finish();
  binLabels(fixtures,bins).name='迎薰公园 · 双投口分类标识';
}

export function addYingxunGreenery(scene){
  const root=new T.Group();root.name='迎薰门公园绿化';scene.add(root);
  const chunkSize=180;
  // Split the kilometre of flowers into three bands and their foliage into
  // two. Keep the benches together and reuse the original seasonal materials.
  const partGroup=(kind,x)=>kind==='globe'?(x< -250?0:x<130?1:2):Number(kind==='foliage'&&x<100);
  const surfaces=createSurveySurfaces(root,{ground:moatTerrainGroundHeight,maxEdge:16,refineNear:(x,z)=>isMoatCorridor(x,z,8),clipFace:liugenGroundPieces}),paths=createSurveySurfaces(root,{clipFace:liugenGroundPieces}),batch=createUrbanBatch(root,{ground:westGroundHeight,partGroup}),trees=createTreeBatch(root,{ground:westGroundHeight,leafDensity:12,park:true,chunkSize});
  surfaces.polygon(yingxunParkBoundary,'#768060',.012,'grass',yingxunPonds);
  for(const p of yingxunClearings)surfaces.polygon(p.ring,p.name.includes('停车')?'#96998c':'#aea99e',p.name==='东侧圆形广场'?.194:.055,'paving');
  let pathSegments=0,flowerBeds=0;
  for(const {line,width,type}of yingxunParkPaths){
    if(!['footway','pedestrian','cycleway','living_street'].includes(type))continue;
    const steps=Math.ceil(line.length/5),dx=(line.end[0]-line.start[0])/line.length,dz=(line.end[1]-line.start[1])/line.length;
    for(let i=0;i<steps;i++){
      const a=sample(line,i/steps),b=sample(line,(i+1)/steps),mid=sample(line,(i+.5)/steps);
      if(!isYingxunPark(...a)||!isYingxunPark(...b)||isGateApproach(...mid,width/2)||inYingxunSquare(...mid))continue;
      paths.strip(a,b,width+.38,'#9f977f',.15,'paving');paths.strip(a,b,width,'#d8cfb6',.18,'paving');pathSegments++;
      if(i%8!==2)continue;
      for(const side of [-1,1]){
        const x=mid[0]-dz*side*(width/2+3.4),z=mid[1]+dx*side*(width/2+3.4);
        if(!canPlantYingxun(x,z,1.6)||liugenRoadsideReserved(x,z,1.6))continue;
        for(let j=0;j<3;j++)batch.part('foliage',j%2?'#7b8c57':'#81995c',x+dx*(j-1)*.75,.42,z+dz*(j-1)*.75,1.1,.7,1.1);
        for(let j=0;j<5;j++)batch.part('globe',flowerBeds%3?'#c8b56a':'#ad82a0',x+dx*(j-2)*.45,.78,z+dz*(j-2)*.45,.19,.15,.19);flowerBeds++;
      }
    }
  }
  const plan=planYingxunPlanting();
  plan.trees.forEach(p=>trees.tree({...p,form:!p.row&&p.seed%3===0?'willow':'broadleaf'},p.seed));
  plan.shrubs.forEach(p=>trees.shrub(p.x,p.z,p.width,p.height,.03));
  // A handful of benches at path nodes. There is no fence across the gate plaza.
  for(const [x,z,angle] of [[-41,849,.16],[-83,855,.16],[-275,883,.2],[-328,865,.2],[62,823,.15],[100,907,.15]]){
    batch.box('#807156',x,.48,z,2.3,.14,.65,angle);
    for(const k of [-.8,.8])batch.box('#696b60',x+k,.23,z,.12,.46,.5,angle);
    batch.box('#807156',x,.85,z-.29,2.3,.65,.1,angle);
  }
  const ground=surfaces.finish();
  for(const mesh of ground.meshes)if(mesh.name==='卫星判读地表-grass')mesh.userData.parkTurf=true;
  paths.finish();batch.finish();
  const near=trees.finish(),distant=new T.Group();
  const switchTrees=createTreeDistanceLOD(distant,near,plan.trees,westGroundHeight,chunkSize);
  const far=distant.children[0];root.add(far);
  const refreshNear=packYingxunTrees(near),refreshFar=packYingxunTrees(far);
  refreshNear();refreshFar();
  function updateTrees(position){
    if(!switchTrees(position))return false;
    refreshNear();refreshFar();return true;
  }
  // Satellite imagery shows concentric paving in the eastern round plaza;
  // the 2025 Shanxi Daily aerial caption identifies the park's music fountain.
  // Nozzle count and jet choreography below are illustrative, not surveyed.
  const circle=yingxunClearings.find(p=>p.name==='东侧圆形广场'),center=circle.ring.reduce((a,p)=>a.map((v,i)=>v+p[i]/circle.ring.length),[0,0]);
  const fountain=new T.Group();fountain.name='迎薰公园圆形广场喷泉';fountain.position.set(center[0],.20,center[1]);root.add(fountain);
  paveYingxunFountain(fountain);furnishYingxunFountain(fountain);
  const wet=new T.Mesh(new T.CircleGeometry(13.51,144),new T.MeshStandardMaterial({map:yingxunWetStone(),roughness:.3,metalness:.12}));wet.rotation.x=-Math.PI/2;wet.position.y=.018;fountain.add(wet);
  const jets=[{x:0,z:0,h:7,phase:0}];
  for(const [r,n,h]of [[4,8,4.6],[8,16,3.5],[12,24,2.5]])for(let i=0;i<n;i++){const theta=i*2*Math.PI/n;jets.push({x:Math.cos(theta)*r,z:Math.sin(theta)*r,h,phase:theta+r});}
  const jetMat=new T.MeshStandardMaterial({color:'#d8eff0',emissive:'#9bc6df',emissiveIntensity:.08,roughness:.15,transparent:true,opacity:.74,depthWrite:false});
  const jetMesh=new T.InstancedMesh(new T.CylinderGeometry(1,.55,1,9),jetMat,jets.length);jetMesh.name='动态喷泉水柱';jetMesh.frustumCulled=false;fountain.add(jetMesh);
  const drops=12;
  const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),jetMat,jets.length*drops);spray.name='喷泉散落水滴';spray.frustumCulled=false;fountain.add(spray);
  const rippleGeometry=new T.RingGeometry(.955,1,24);rippleGeometry.rotateX(-Math.PI/2);
  const ripples=new T.InstancedMesh(rippleGeometry,new T.MeshBasicMaterial({color:'#bde7ef',transparent:true,opacity:.45,depthWrite:false}),jets.length*2);
  ripples.name='喷头回落水纹';ripples.frustumCulled=false;fountain.add(ripples);
  const nozzles=createUrbanBatch(fountain),transform=new T.Object3D();
  for(const p of jets){nozzles.part('stem','#a5a99d',p.x,.055,p.z,.3,.08,.3);nozzles.part('stem','#5c655f',p.x,.101,p.z,.12,.018,.12);}nozzles.finish();
  const lights=new T.InstancedMesh(new T.RingGeometry(.158,.249,24),new T.MeshBasicMaterial(),jets.length);
  lights.name='喷头地埋灯';
  jets.forEach(({x,z,h},i)=>{
    lights.setMatrixAt(i,new T.Matrix4().makeRotationX(-Math.PI/2).setPosition(x,.026,z));
    lights.setColorAt(i,new T.Color(h>4?'#ffe9bc':h>3?'#9cf1ff':'#83aaef'));
  });
  lights.visible=false;fountain.add(lights);
  let last=-Infinity;
  root.setNight=value=>{jetMat.emissiveIntensity=value?.8:.08;lights.visible=value;};
  root.update=(camera,now=0)=>{
    const changed=updateTrees(camera.position);
    const active=Math.hypot(camera.position.x-center[0],camera.position.z-center[1])<500&&camera.position.y<220;
    jetMesh.visible=spray.visible=ripples.visible=active;if(!active||now-last<40)return changed;last=now;
    for(const [i,p]of jets.entries()){
      const h=p.h*(.74+.26*Math.sin(now*.0012+p.phase));transform.position.set(p.x,h/2+.08,p.z);transform.scale.set(.095,h,.095);transform.updateMatrix();jetMesh.setMatrixAt(i,transform.matrix);
      for(let k=0;k<2;k++){
        const t=(now*.00092+i*.267+k*.5)%1;
        const radius=.27+.88*t;
        transform.position.set(p.x,.03,p.z);transform.scale.set(radius,1,radius);transform.updateMatrix();
        ripples.setMatrixAt(i*2+k,transform.matrix);
      }
      for(let j=0;j<drops;j++){
        const t=(now*.001/Math.sqrt(2*p.h/9.81)+j/drops+i*.031)%1;
        const a=p.phase+j*2.4,r=.054+t*(.38+.13*(j%4)),w=.022+.009*(j%3);
        transform.position.set(p.x+Math.sin(a)*r,.1+h*(1-t*t),p.z+Math.cos(a)*r);
        transform.scale.set(w,w*(1+t*2.9),w);transform.updateMatrix();spray.setMatrixAt(i*drops+j,transform.matrix);
      }
    }
    jetMesh.instanceMatrix.needsUpdate=true;spray.instanceMatrix.needsUpdate=true;ripples.instanceMatrix.needsUpdate=true;
    return changed;
  };
  root.update({position:new T.Vector3(center[0],2,center[1])},0);
  root.userData={approximate:true,survey:'Amap satellite visual interpretation + OSM paths, water and mapped tree rows',treeCount:plan.trees.length,rowTreeCount:plan.rowTrees.length,shrubCount:plan.shrubs.length,pathSegments,flowerBeds,fountain:{center,nozzles:jets.length,estimated:true},people:0};
  return root;
}
