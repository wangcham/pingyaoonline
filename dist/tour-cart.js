import * as T from 'three';

import {cloneStreetAvatar,pedestrianGeometry} from './street-character.js';

// Pose once and share the seated geometry. Vehicle disposal must never release
// the player's own geometry, materials or skeleton.
function seatedTourGeometry(asset){
  const avatar=cloneStreetAvatar(asset.scene);
  for(const side of ['L','R']){
    for(const [joint,angle] of [['Hip',-1.5],['Knee',2.15],['Foot',-.65],['Shoulder',-.34],['Elbow',-1.14]]){
      avatar.getObjectByName(joint+side).rotation.x=angle;
    }
  }
  avatar.updateMatrixWorld(true);
  const skin=avatar.getObjectByProperty('isSkinnedMesh',true);
  skin.skeleton.update();
  const geometry=skin.geometry.clone(),pos=geometry.attributes.position,v=new T.Vector3();
  for(let i=0;i<pos.count;i++){
    skin.getVertexPosition(i,v).applyMatrix4(skin.matrixWorld);
    pos.setXYZ(i,v.x,v.y,v.z);
  }
  geometry.deleteAttribute('skinIndex');geometry.deleteAttribute('skinWeight');
  geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return geometry;
}

export function createTourCart(traveller){
  const root=new T.Group(),eye=new T.Vector3(-.34,1.52,-1.31);
  const black=0x202426,trim=0xb99a61,seat=0x873f2b,tires=[],roof=0x282725;
  const cube=new T.BoxGeometry(),mats=new Map();
  function part(x,y,z,w,h,d,color,parent=root,geo=cube){
    if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.58}));
    const mesh=new T.Mesh(geo,mats.get(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
  }
  part(0,.42,0,1.54,.32,4.04,black);
  part(0,.70,-1.77,1.52,.57,.56,black).rotation.x=.13;
  part(0,1.99,0,1.73,.11,4.28,roof);
  part(0,2.055,0,1.57,.045,4.1,trim);
  const glass=part(0,1.46,-1.9,1.47,.97,.025,0xb9d5d8);
  glass.material.transparent=true;glass.material.opacity=.24;glass.material.depthWrite=false;glass.rotation.x=.16;
  const screen=new T.Group(),wiper=new T.Group();
  screen.position.copy(glass.position);screen.rotation.x=glass.rotation.x;root.add(screen);
  wiper.name='小巴雨刮';wiper.position.set(0,-.435,-.025);screen.add(wiper);
  const parked=-1.44;
  let cycle=0;
  wiper.rotation.z=parked;
  part(0,.22,-.012,.016,.45,.012,black,wiper);
  part(0,.44,0,.023,.48,.012,0x141919,wiper);
  const drops=new T.InstancedMesh(new T.SphereGeometry(1,6,4),
    new T.MeshBasicMaterial({color:0xc3deea,transparent:true,opacity:.45,depthWrite:false}),112);
  drops.name='前挡雨滴';drops.visible=false;drops.frustumCulled=false;screen.add(drops);
  const dropPose=new T.Object3D();
  const beads=Array.from({length:112},(_,i)=>({
    x:((i*61)%113/113-.5)*1.41,y:((i*43)%109/109-.5)*.91,delay:0
  }));
  function wipe(dt,weather){
    const wet=weather==='rain'||weather==='storm';
    const last=wiper.rotation.z;
    drops.visible=wet;
    if(!wet){
      cycle=0;wiper.rotation.z=T.MathUtils.damp(last,parked,10,dt);
      return;
    }
    cycle=(cycle+dt*(weather==='storm'?1.45:.81))%1;
    const angle=parked*Math.cos(cycle*Math.PI*2);
    wiper.rotation.z=angle;
    let n=0;
    for(const [i,b] of beads.entries()){
      b.delay=Math.max(0,b.delay-dt);
      if(b.delay)continue;
      b.y-=dt*(.014+.013*(i%6));
      if(b.y<-.46)b.y=.46;
      const r=Math.hypot(b.x,b.y+.435),theta=Math.atan2(-b.x,b.y+.435);
      if(r>.2&&r<.68&&theta>=Math.min(last,angle)-.025&&theta<=Math.max(last,angle)+.025){
        b.delay=.4+.13*(i%5);continue;
      }
      dropPose.position.set(b.x,b.y,-.016);
      dropPose.scale.set(.002+i%3*.001,.004+i%5*.001,.001);
      dropPose.updateMatrix();drops.setMatrixAt(n++,dropPose.matrix);
    }
    drops.count=n;drops.instanceMatrix.needsUpdate=true;
  }
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#202426';ctx.fillRect(0,0,512,96);
  ctx.font='bold 74px serif';ctx.fillStyle='#f6da98';ctx.textAlign='center';ctx.fillText('平 遥 古 城',256,74);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const label=new T.Mesh(new T.PlaneGeometry(1.35,.253),new T.MeshBasicMaterial({map:texture}));
  label.rotation.y=Math.PI;label.position.set(0,.706,-2.084);root.add(label);
  // Dashboard below the driver's sight line, facing local +Z.
  part(0,1,-1.74,1.39,.13,.26,black);
  part(-.34,1.125,-1.785,.37,.18,.085,black);
  const dial=new T.Group();dial.position.set(-.34,1.124,-1.737);root.add(dial);
  for(let j=0;j<=8;j++){
    const a=(j-4)*.34;
    part(.135*Math.sin(a),.06*Math.cos(a),0,.009,.015,.006,j>6?0xcd6537:0xf3e2b8,dial);
  }
  const needle=new T.Group();needle.name='小巴时速指针';dial.add(needle);
  part(0,.029,.01,.008,.058,.008,0xff7037,needle);
  const column=new T.Group();column.position.set(-.34,1.035,-1.564);column.rotation.x=-.76;root.add(column);
  const wheel=new T.Group();wheel.name='小巴方向盘';column.add(wheel);
  part(0,0,0,1,1,1,0x343432,wheel,new T.TorusGeometry(.175,.018,8,32));
  part(0,0,0,.34,.027,.023,black,wheel);
  part(0,-.085,0,.03,.17,.023,black,wheel);
  part(0,0,.014,.085,.065,.03,trim,wheel);
  const guests=new T.Group();root.add(guests);guests.visible=false;guests.name='随车游客';
  const sphere=new T.SphereGeometry(.5,12,9);
  const seated=traveller&&seatedTourGeometry(traveller);
  const standing=traveller?.scene.getObjectByProperty('isSkinnedMesh',true).geometry;
  const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.84});
  for(const z of [-1.04,-.12,.8,1.69]){
    part(0,.77,z,1.35,.15,.46,seat);part(0,1.03,z+.23,1.36,.52,.095,seat);
    for(const side of [-1,1]){
      part(.742*side,1.24,z+.22,.045,1.43,.045,trim);
      if(z===-1.04)continue;
      const x=.34*side;
      if(seated){
        // Match each passenger to their place in the queue. The cart owns
        // the copied colours but shares the baked pose among all six riders.
        const geometry=new T.BufferGeometry();
        geometry.setIndex(seated.index);
        geometry.boundingBox=seated.boundingBox.clone();
        geometry.boundingSphere=seated.boundingSphere.clone();
        for(const [key,attr] of Object.entries(seated.attributes))geometry.setAttribute(key,attr);
        const outfit=pedestrianGeometry(standing,guests.children.length);
        geometry.setAttribute('color',outfit.attributes.color.clone());
        const guest=new T.Mesh(geometry,fabric);
        const scale=.87+guests.children.length*.018;
        guest.scale.setScalar(scale);
        guest.position.set(x,.581-seated.boundingBox.min.y*scale,z-.035);
        guest.rotation.y=Math.PI+side*(z===.8?.12:-.08);
        guest.name='坐席游客';guests.add(guest);
        continue;
      }
      part(x,1.115,z,.4,.59,.31,[0x41637c,0xac6347,0x5c795f][z<0?0:z<1?1:2],guests,sphere);
      part(x,1.525,z,.247,.3,.25,0xe1ac82,guests,sphere);
      part(x,1.62,z+.02,.26,.17,.26,0x312b29,guests,sphere);
      for(const k of [-1,1]){
        part(x+k*.09,.88,z-.165,.14,.15,.38,0x344051,guests);
        part(x+k*.09,.73,z-.34,.13,.29,.13,0x344051,guests);
      }
    }
  }
  for(const side of [-1,1]){
    part(side*.74,1.46,-1.9,.05,1.04,.05,trim).rotation.x=.16;
    part(side*.792,1.47,-1.875,.12,.026,.025,black);
    part(side*.838,1.51,-1.87,.09,.16,.034,black);
    part(side*.838,1.51,-1.85,.078,.145,.009,0x84979e);
    part(side*.34,.49,2.03,.13,.09,.04,0xe4edf4).name='小巴倒车灯';
    part(side*.81,.34,0,.19,.065,2.1,trim);
    part(side*.57,.54,-2.06,.22,.135,.04,0xfff3ce);
    part(side*.58,.49,2.03,.24,.12,.04,0xb82618);
    for(const z of [-1.4,1.4]){
      const t=part(side*.72,.305,z,1,1,1,0x15191c,root,new T.CylinderGeometry(.305,.305,.21,22).rotateZ(Math.PI/2));
      part(side*.11,0,0,.025,.31,.31,0xa6a399,t,sphere);
      part(side*.125,0,0,.01,.06,.25,black,t);tires.push(t);
    }
  }
  const freight=new T.Group();freight.name='随车补货箱';freight.visible=false;root.add(freight);
  const straps=[];
  for(const z of [.8,1.69])for(const x of [-.32,.32]){
    part(x,1.045,z-.036,.57,.39,.37,0xba8956,freight);
    part(x,1.246,z-.036,.58,.025,.38,0xd4ab75,freight);
    for(const offset of [-.17,.17])straps.push(part(x+offset,1.052,z-.036,.035,.42,.39,0x375742,freight));
    part(x,1.07,z+.153,.21,.115,.008,0xf1e3c3,freight);
    part(x,1.08,z+.159,.16,.018,.006,0x59412d,freight);
  }
  function setCargo(shop){
    freight.visible=shop===3||shop===4;
    if(freight.visible){
      guests.visible=false;
      straps[0].material.color.setHex(shop===3?0x81382e:0x295978);
    }
  }
  for(const [col,lit] of [[0xfff3ce,0xffe4a2],[0xb82618,0xff2412]])mats.get(col).emissive.setHex(lit);
  mats.get(0xe4edf4).emissive.setHex(0xe4edf4);
  return {root,eye,setCargo,setCockpit(){},setGuests(on){guests.visible=on;if(on)freight.visible=false;},update(speed,steer,brake,dt,night,weather){
    wipe(dt,weather);
    for(const tire of tires){
      tire.rotation.order='YXZ';
      tire.rotation.x-=speed*dt/.305;
      tire.rotation.y=tire.position.z<0?steer:0;
    }
    wheel.rotation.z=steer*3.5;
    needle.rotation.z=1.36-2.72*Math.min(1,Math.abs(speed)*3.6/40);
    mats.get(0xe4edf4).emissiveIntensity=speed<-.05?1.7:0;
    mats.get(0xfff3ce).emissiveIntensity=night?2:(weather==='rain'||weather==='storm')?1:.05;mats.get(0xb82618).emissiveIntensity=brake?2:night?.6:.05;
  }};
}
