import * as T from 'three';
import {makeGrid} from './geography.js';

// A parked vehicle can span several shared instance buffers. Only retain
// their indices. Copy matrices for the one vehicle currently in use.
export const bikePlateBlue='#0752c2';
const parkingAnchors=new WeakMap();
export function parkedBike(id,x,y,z,yaw,color){
  const parts=[];
  const slot={id,color,position:new T.Vector3(x,y,z),yaw,taken:false,
    bind(mesh,index){
      if(!parts.length){
        if(!parkingAnchors.has(mesh))parkingAnchors.set(mesh,[]);
        parkingAnchors.get(mesh).push(slot);
      }
      parts.push({mesh,index});
    },
    setTaken(value){
      if(slot.taken===value)return;
      slot.taken=value;
      const hidden=new T.Matrix4().makeScale(0,0,0).setPosition(0,-500,0);
      for(const part of parts){
        const {mesh,index}=part;
        if(value)mesh.getMatrixAt(index,part.saved=new T.Matrix4());
        mesh.setMatrixAt(index,value?hidden:part.saved);
        if(!value)part.saved=null;
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
  };
  return slot;
}

export function indexBikeParking(scene){
  const grid=makeGrid(12),stops=[];
  const forward=new T.Vector3();
  scene.traverse(mesh=>{
    const row=parkingAnchors.get(mesh);
    if(!row)return;
    mesh.updateWorldMatrix(true,false);
    for(const slot of row){
      const p=slot.position.clone().applyMatrix4(mesh.matrixWorld);
      forward.set(-Math.sin(slot.yaw),0,-Math.cos(slot.yaw)).transformDirection(mesh.matrixWorld);
      const yaw=Math.atan2(-forward.x,-forward.z);
      const bike={slot,mesh,position:p,yaw};
      const reach=slot.number?14:3;
      grid.add(bike,p.x-reach,p.z-reach,p.x+reach,p.z+reach);
      if(slot.id==='bicycle'&&slot.label==='海子街'&&!stops.some(s=>s.id==='street-pedal')){
        stops.push({id:'street-pedal',name:'海子街 · 骑自行车',keywords:'街边骑行 单车',address:'靠近自行车按 F 骑走',
          eye:[p.x-1.8*forward.z,1.7,p.z+1.8*forward.x],target:[p.x,.85,p.z]});
      }
      if(slot.id==='ebike'&&slot.label==='mall'&&!stops.some(s=>s.id==='street-motor')){
        stops.push({id:'street-motor',name:'田森汇 · 骑电动车',keywords:'街边骑行 电瓶车',address:'靠近电动车按 F 骑走',
          eye:[p.x+forward.x*2,1.7,p.z+forward.z*2],target:[p.x,.98,p.z]});
      }
    }
  });
  function nearest(p){
    let best,range=2.8**2;
    for(const bike of grid.at(p.x,p.z)){
      const q=bike.position,d=(p.x-q.x)**2+(p.z-q.z)**2;
      if(bike.slot.taken||d>=range||Math.abs(q.y-p.y)>2.5)continue;
      let node=bike.mesh;
      while(node&&node.visible&&node!==scene)node=node.parent;
      if(node!==scene)continue;
      range=d;best=bike;
    }
    return best;
  }
  const updateNumbers=parkedPlateNumbers(scene,grid);
  return {nearest,stops,updateNumbers};
}

// One digit atlas and one small dynamic batch for all nearby parked plates.
// Avoid keeping a separate texture or draw call per parking space.
function parkedPlateNumbers(scene,grid){
  const canvas=document.createElement('canvas');
  canvas.width=480;canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=bikePlateBlue;ctx.fillRect(0,0,480,64);
  ctx.fillStyle='#ffffff';ctx.font='bold 56px monospace';ctx.textAlign='center';
  for(let i=0;i<10;i++)ctx.fillText(i,24+i*48,52);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const g=new T.BufferGeometry(),capacity=48*5*6;
  const pos=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  const uv=new T.BufferAttribute(new Float32Array(capacity*2),2).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',pos);g.setAttribute('uv',uv);
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map}));
  mesh.name='停放电动车 · 后牌号码';mesh.frustumCulled=false;
  mesh.userData.vehiclePart=true;mesh.visible=false;scene.add(mesh);
  const corners=[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]];
  return eye=>{
    let n=0;
    for(const {slot,position:p,yaw,mesh:parking} of grid.at(eye.x,eye.z)){
      if(!slot.number||slot.taken||!parking.visible||p.distanceToSquared(eye)>14**2)continue;
      const s=Math.sin(yaw),c=Math.cos(yaw);
      if((eye.x-p.x)*s+(eye.z-p.z)*c<.86)continue;
      for(let i=0;i<5;i++)for(const [u,v] of corners){
        const x=.038*(i+u-2.5);
        pos.setXYZ(n,p.x+x*c+.861*s,p.y+.469+v*.07,p.z-x*s+.861*c);
        uv.setXY(n++,(Number(slot.number[i])+u)/10,v);
      }
      if(n===capacity)break;
    }
    mesh.visible=n>0;g.setDrawRange(0,n);
    if(n)pos.needsUpdate=uv.needsUpdate=true;
  };
}

// Fictional in-game plates. The font and the number stay legible in chase view.
export function bikePlateMaterial(number){
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=112;
  paintBikePlate(canvas.getContext('2d'),number);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,roughness:.62});
}

export function paintBikePlate(ctx,number,x=0,y=0){
  ctx.fillStyle=bikePlateBlue;ctx.fillRect(x,y,256,112);
  ctx.fillStyle='#ffffff';ctx.fillRect(x+5,y+5,246,102);
  ctx.fillStyle=bikePlateBlue;ctx.fillRect(x+9,y+9,238,94);
  ctx.textAlign='center';ctx.fillStyle='#ffffff';ctx.font='bold 28px sans-serif';
  ctx.fillText('平 遥',x+128,y+38);
  ctx.font='bold 62px monospace';ctx.fillText(number,x+128,y+94);
}
