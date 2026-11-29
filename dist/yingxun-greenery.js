import {isMoatCorridor} from './moat-data.js';
import {moatTerrainGroundHeight} from './moat-terrain.js';
import {sample} from './geography.js';
import * as T from 'three';
import {createSurveySurfaces} from './survey-surfaces.js';
import {createTreeBatch} from './vegetation.js';
import {createUrbanBatch} from './urban-batch.js';
import {westGroundHeight} from './west-terrain.js';
import {yingxunParkBoundary,yingxunClearings,yingxunPonds,yingxunParkPaths,isYingxunPark,canPlantYingxun,planYingxunPlanting} from './yingxun-park-data.js';

export function addYingxunGreenery(scene){
  const root=new T.Group();root.name='迎薰门公园绿化';scene.add(root);
  const surfaces=createSurveySurfaces(root,{ground:moatTerrainGroundHeight,maxEdge:16,refineNear:(x,z)=>isMoatCorridor(x,z,8)}),paths=createSurveySurfaces(root),batch=createUrbanBatch(root,{ground:westGroundHeight}),trees=createTreeBatch(root,{ground:westGroundHeight,leafDensity:8,park:true});
  surfaces.polygon(yingxunParkBoundary,'#768060',.012,'ground',yingxunPonds);
  for(const p of yingxunClearings)surfaces.polygon(p.ring,p.name.includes('停车')?'#96998c':'#b6b3a2',.055,'paving');
  let pathSegments=0,flowerBeds=0;
  for(const {line,width,type}of yingxunParkPaths){
    if(!['footway','pedestrian','cycleway','living_street'].includes(type))continue;
    const steps=Math.ceil(line.length/5),dx=(line.end[0]-line.start[0])/line.length,dz=(line.end[1]-line.start[1])/line.length;
    for(let i=0;i<steps;i++){
      const a=sample(line,i/steps),b=sample(line,(i+1)/steps),mid=sample(line,(i+.5)/steps);
      if(!isYingxunPark(...a)||!isYingxunPark(...b))continue;
      paths.strip(a,b,width+.38,'#9f977f',.15,'paving');paths.strip(a,b,width,'#d8cfb6',.18,'paving');pathSegments++;
      if(i%8!==2)continue;
      for(const side of [-1,1]){
        const x=mid[0]-dz*side*(width/2+3.4),z=mid[1]+dx*side*(width/2+3.4);
        if(!canPlantYingxun(x,z,1.6))continue;
        for(let j=0;j<5;j++)batch.part('globe',j%2?'#7b8c57':'#81995c',x+dx*(j-2)*.55,.42,z+dz*(j-2)*.55,.9,.7,.9);
        for(let j=0;j<8;j++)batch.part('globe',flowerBeds%3?'#c8b56a':'#ad82a0',x+dx*(j-3.5)*.32,.78,z+dz*(j-3.5)*.32,.16,.14,.16);flowerBeds++;
      }
    }
  }
  const plan=planYingxunPlanting();plan.trees.forEach((p,i)=>{
    trees.tree(p,i);
    // Dense crown masses match the park canopy in the public aerial photos;
    // fine leaves and branches remain at the edges rather than appearing bare.
    for(let j=0;j<7;j++){
      const a=j*2.4+i*.37,spread=j===4?0:p.crown*.21;
      batch.part('globe',['#6b8e4b','#91a563','#50794a','#a5ae66'][(i+j)%4],p.x+Math.cos(a)*spread,p.height*(j===4?.86:.72+(j%2)*.07),p.z+Math.sin(a)*spread,p.crown*.66,p.height*.40,p.crown*.64,a);
    }
    // Drooping foliage silhouettes alternate with spreading deciduous crowns.
    if(i%3===0)for(let j=0;j<8;j++){
      const aa=j*Math.PI/4+i*.37;batch.part('globe','#789b55',p.x+Math.cos(aa)*p.crown*.27,p.height*.55,p.z+Math.sin(aa)*p.crown*.27,p.crown*.23,p.height*.45,p.crown*.21,aa);
    }
  });plan.shrubs.forEach(p=>trees.shrub(p.x,p.z,p.width,p.height,.03));
  // A handful of benches at path nodes. There is no fence across the gate plaza.
  for(const [x,z,angle] of [[-41,849,.16],[-83,855,.16],[-275,883,.2],[-328,865,.2],[62,823,.15],[100,907,.15]]){
    batch.box('#807156',x,.48,z,2.3,.14,.65,angle);
    for(const k of [-.8,.8])batch.box('#696b60',x+k,.23,z,.12,.46,.5,angle);
    batch.box('#807156',x,.85,z-.29,2.3,.65,.1,angle);
  }
  surfaces.finish();paths.finish();batch.finish();trees.finish();
  // Satellite imagery shows concentric paving in the eastern round plaza;
  // the 2025 Shanxi Daily aerial caption identifies the park's music fountain.
  // Nozzle count and jet choreography below are illustrative, not surveyed.
  const circle=yingxunClearings.find(p=>p.name==='东侧圆形广场'),center=circle.ring.reduce((a,p)=>a.map((v,i)=>v+p[i]/circle.ring.length),[0,0]);
  const fountain=new T.Group();fountain.name='迎薰公园圆形广场喷泉';fountain.position.set(center[0],.20,center[1]);root.add(fountain);
  const stone=new T.MeshStandardMaterial({color:'#bdb5a0',roughness:.85}),darkStone=new T.MeshStandardMaterial({color:'#8e9284',roughness:.65});
  for(const [r,w]of [[14,.5],[19,.4],[25,.4],[32,.45],[39,.6]]){const m=new T.Mesh(new T.RingGeometry(r-w,r,96),r===14?darkStone:stone);m.rotation.x=-Math.PI/2;m.position.y=.015;fountain.add(m);}
  const wet=new T.Mesh(new T.CircleGeometry(13.5,72),new T.MeshStandardMaterial({color:'#839990',roughness:.3,metalness:.12}));wet.rotation.x=-Math.PI/2;wet.position.y=.018;fountain.add(wet);
  const jets=[{x:0,z:0,h:7,phase:0}];
  for(const [r,n,h]of [[4,8,4.6],[8,16,3.5],[12,24,2.5]])for(let i=0;i<n;i++){const theta=i*2*Math.PI/n;jets.push({x:Math.cos(theta)*r,z:Math.sin(theta)*r,h,phase:theta+r});}
  const jetMat=new T.MeshStandardMaterial({color:'#d8eff0',emissive:'#9bc6df',emissiveIntensity:.08,roughness:.15,transparent:true,opacity:.74,depthWrite:false});
  const jetMesh=new T.InstancedMesh(new T.CylinderGeometry(.6,1,1,7),jetMat,jets.length);jetMesh.name='动态喷泉水柱';jetMesh.frustumCulled=false;fountain.add(jetMesh);
  const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),jetMat,jets.length*3);spray.name='喷泉散落水滴';spray.frustumCulled=false;fountain.add(spray);
  const nozzles=createUrbanBatch(fountain),transform=new T.Object3D();
  for(const p of jets){nozzles.part('stem','#a5a99d',p.x,.055,p.z,.3,.08,.3);nozzles.part('stem','#5c655f',p.x,.101,p.z,.12,.018,.12);}nozzles.finish();
  let last=-Infinity;
  root.setNight=value=>{jetMat.emissiveIntensity=value?.8:.08;};
  root.update=(camera,now=0)=>{
    const active=Math.hypot(camera.position.x-center[0],camera.position.z-center[1])<500&&camera.position.y<220;
    jetMesh.visible=spray.visible=active;if(!active||now-last<40)return;last=now;
    for(const [i,p]of jets.entries()){
      const h=p.h*(.74+.26*Math.sin(now*.0012+p.phase));transform.position.set(p.x,h/2+.08,p.z);transform.scale.set(.095,h,.095);transform.updateMatrix();jetMesh.setMatrixAt(i,transform.matrix);
      for(let j=0;j<3;j++){const t=(now*.00055+j/3+i*.031)%1;transform.position.set(p.x+Math.sin(p.phase+j)*t*.35,.1+h*(1-t*t),p.z+Math.cos(p.phase+j)*t*.35);transform.scale.setScalar(.07+.025*j);transform.updateMatrix();spray.setMatrixAt(i*3+j,transform.matrix);}
    }
    jetMesh.instanceMatrix.needsUpdate=true;spray.instanceMatrix.needsUpdate=true;
  };
  root.update({position:new T.Vector3(center[0],2,center[1])},0);
  root.userData={approximate:true,survey:'Amap satellite visual interpretation + existing OSM paths/water',treeCount:plan.trees.length,shrubCount:plan.shrubs.length,pathSegments,flowerBeds,fountain:{center,nozzles:jets.length,estimated:true},people:0};
  return root;
}
