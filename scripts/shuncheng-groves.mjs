import {buildLandTile} from '../dist/open-land.js';
import {neighbourhoodCorners} from '../dist/neighbourhood-corners.js';

// Existing 24 m cells on the east side of Shuncheng South Road. Only
// restore the inspected grove cells, never a yard, building or corner scene.
export function exportShunchengGroves(scene){
  const cells=new Set(),blocks=new Map();
  for(const [x,z] of [[-1260,2052],[-1260,2076],[-1260,2100],[-1260,2124],[-1236,2124]]){
    if(neighbourhoodCorners.some(p=>p.x===x&&p.z===z))continue;
    cells.add(x+','+z);
    const i=Math.floor(x/192),j=Math.floor(z/192);
    blocks.set(i+','+j,[i,j]);
  }
  const selected=({x,z,kind})=>kind==='grove'&&cells.has(x+','+z);
  for(const [i,j] of blocks.values()){
    const batch=buildLandTile(i,j,selected).children[0];
    for(const mesh of batch.children)mesh.userData.grovePart=true;
    scene.add(batch);
    // Colours cycle across the entire source block. Retain each original
    // grass instance and colour together, including at the block boundary.
    const allowed=new Set();
    const full=buildLandTile(i,j,p=>{
      if(selected(p))allowed.add(p.x+','+p.z);
      return true;
    });
    const grass=full.children.find(m=>m.userData.meadowClumps);
    if(!grass)continue;
    const matrices=grass.instanceMatrix.array,colours=grass.instanceColor.array;
    let kept=0;
    for(let n=0;n<grass.count;n++){
      const x=Math.floor(matrices[n*16+12]/24)*24+12,z=Math.floor(matrices[n*16+14]/24)*24+12;
      if(!allowed.has(x+','+z))continue;
      matrices.copyWithin(kept*16,n*16,n*16+16);
      colours.copyWithin(kept*3,n*3,n*3+3);
      kept++;
    }
    if(kept){grass.count=kept;grass.computeBoundingSphere();scene.add(grass);}
  }
}
