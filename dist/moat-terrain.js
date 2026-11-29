import * as T from 'three';
import {moatGroundOffset,isMoatCorridor,planMoatBridges} from './moat-data.js';
import {westGroundHeight} from './west-terrain.js';

export const moatTerrainGroundHeight=(x,z)=>westGroundHeight(x,z)+moatGroundOffset(x,z);
const terrainBridges=planMoatBridges();
export function landscapeWalkingHeight(x,z){
 if(terrainBridges.some(b=>{const u=(x-b.x)*b.dx+(z-b.z)*b.dz,v=-(x-b.x)*b.dz+(z-b.z)*b.dx;return Math.abs(u)<b.length/2+2&&Math.abs(v)<b.width/2+.3;}))return westGroundHeight(x,z);
 return moatTerrainGroundHeight(x,z);
}
export function addMoatTerrain(scene){
 const positions=[],colors=[],color=new T.Color();
 function patch(x,z,w,d){
  const q=[[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
  for(const i of [0,2,1,0,3,2]){
   const [px,pz]=q[i],offset=moatGroundOffset(px,pz),y=westGroundHeight(px,pz)+offset-.13;
   positions.push(px,y,pz);color.set(offset<-.5?'#a29374':'#aaa388');colors.push(color.r,color.g,color.b);
  }
 }
 // A real depression replaces the former solid box at y=-0.1. Coarse land
 // cells are refined to 1 m only near the river, avoiding a full-county DEM mesh.
 const bounds=[-1408,-960,640,1184],step=16;
 for(let z=bounds[1];z<bounds[3];z+=step)for(let x=bounds[0];x<bounds[2];x+=step){
  const dense=isMoatCorridor(x+8,z+8,18),s=dense?1:step;
  for(let dz=0;dz<step;dz+=s)for(let dx=0;dx<step;dx+=s)patch(x+dx,z+dz,s,s);
 }
 patch(-15000,-15000,30000,15000+bounds[1]);patch(-15000,bounds[3],30000,15000-bounds[3]);
 patch(-15000,bounds[1],15000+bounds[0],bounds[3]-bounds[1]);patch(bounds[2],bounds[1],15000-bounds[2],bounds[3]-bounds[1]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.97}));mesh.name='护城河下切地形与县城地面';mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
