import {regionAt,regionKey} from '../dist/tile-grid.js';

// Preserve the original transforms, colours, elevations and road triangles.
// Skip lettering, lamps, grass blades, small trim and collision-only records.
export function distantTile({ground,parts}){
  const result={parts:[],ground:[]};
  for(let i=0;i<parts.length;i+=14){
    if(parts[i]>=4)continue;
    const length=k=>Math.hypot(parts[i+k],parts[i+k+1],parts[i+k+2]);
    const x=length(2),y=length(5),z=length(8);
    if(Math.max(x*y,y*z,z*x)<3500000&&Math.max(x,y,z)<6500)continue;
    for(let k=i;k<i+14;k++)result.parts.push(parts[k]);
  }
  for(let i=0;i<ground.length;i+=10){
    const ax=ground[i+4]-ground[i+1],ay=ground[i+5]-ground[i+2],az=ground[i+6]-ground[i+3];
    const bx=ground[i+7]-ground[i+1],by=ground[i+8]-ground[i+2],bz=ground[i+9]-ground[i+3];
    if(Math.max(Math.abs(ax*bz-az*bx),Math.abs(ay*bz-az*by),Math.abs(ax*by-ay*bx))<1500000)continue;
    for(let k=i;k<i+10;k++)result.ground.push(ground[k]);
  }
  return result;
}

export function regions(keys){
  const groups=new Map();
  for(const key of keys){
    const [i,j]=key.split('_').map(Number);
    const id=regionKey(regionAt(i),regionAt(j));
    if(!groups.has(id))groups.set(id,[]);
    groups.get(id).push(key);
  }
  return groups;
}
