import * as T from 'three';
import {arterialPhase,signalColors} from './signal-cycle.js';

// Rows are grouped in red, amber, green order for each facing direction.
// The mobile tile exporter also uses this ordering to animate the lenses.
export function createSignalLamps(root,lamps){
 const heads=lamps.map((rows,axis)=>{
  const mesh=new T.InstancedMesh(new T.SphereGeometry(.186,10,6),new T.MeshBasicMaterial(),rows.length);
  const m=new T.Matrix4(),v=new T.Vector3(1,1,.43);
  rows.forEach(([x,y,z,a],i)=>mesh.setMatrixAt(i,m.makeRotationY(a).scale(v).setPosition(x,y,z)));
  mesh.userData.signalAxis=axis;mesh.name='三色交通信号';root.add(mesh);return mesh;
 });
 const colors=signalColors.map(c=>new T.Color(c));
 function update(seconds){
  heads.forEach((mesh,axis)=>{
   const k=arterialPhase(seconds,axis);
   if(mesh.userData.active===k||!mesh.count)return;
   mesh.userData.active=k;
   for(let i=0;i<mesh.count;i++)mesh.setColorAt(i,colors[i%3===k?k:3]);
   mesh.instanceColor.needsUpdate=true;
  });
 }
 update(0);return update;
}
