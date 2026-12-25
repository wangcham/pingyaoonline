import * as T from 'three';
import {arterialPhase,signalColors} from './signal-cycle.js';

// Rows are grouped in red, amber, green order for each facing direction.
// The mobile tile exporter also uses this ordering to animate the lenses.
export function createSignalLamps(root,lamps,cellSize=0){
 const geometry=new T.SphereGeometry(.186,10,6),material=new T.MeshBasicMaterial();
 const m=new T.Matrix4(),v=new T.Vector3(1,1,.43);
 const heads=lamps.map((rows,axis)=>{
  // Keep each complete stack together even at a grid edge. Only the
  // camera frustum can reject a batch, never an extra distance threshold.
  const cells=new Map();
  for(let i=0;i<rows.length;i+=3){
   const [x,,z]=rows[i];
   const key=cellSize?Math.floor(x/cellSize)+','+Math.floor(z/cellSize):'all';
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(...rows.slice(i,i+3));
  }
  return Array.from(cells.values(),entries=>{
   const mesh=new T.InstancedMesh(geometry,material,entries.length);
   entries.forEach(([x,y,z,a],i)=>mesh.setMatrixAt(i,m.makeRotationY(a).scale(v).setPosition(x,y,z)));
   mesh.computeBoundingSphere();
   mesh.userData.signalAxis=axis;mesh.name='三色交通信号';root.add(mesh);return mesh;
  });
 });
 const colors=signalColors.map(c=>new T.Color(c)),active=[];
 function update(seconds){
  heads.forEach((meshes,axis)=>{
   const k=arterialPhase(seconds,axis);
   if(active[axis]===k)return;
   active[axis]=k;
   for(const mesh of meshes){
    mesh.userData.active=k;
    for(let i=0;i<mesh.count;i++)mesh.setColorAt(i,colors[i%3===k?k:3]);
    mesh.instanceColor.needsUpdate=true;
   }
  });
 }
 update(0);return update;
}
