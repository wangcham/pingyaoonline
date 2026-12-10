import {mapData} from './map-data.js';
import {pointInRing,offsetRingVertex} from './geography.js';
import {gongjiInner,gongjiPassages,gongjiWallAngle} from './gongji-gates.js';

// Relation 11006263. The three rings describe the city-facing wall, its outer
// perimeter, and the open court. Scene x increases east, z increases south.
export const gongjiWallRun={first:377,last:383};
export const gongjiCourt=[[-564,-674.2],[-560.7,-657.3],[-558.2,-658.2],[-556.6,-650.9],[-548.2,-653.4],[-540.7,-655.6],[-546.5,-679.2],[-554,-677.1]];
// Rejoin the existing battered wall at the same miter vertices at each end
// of this local replacement. The two surveyed points on the southern face
// carry the north-street gate and the foot of its wall stair respectively.
function gongjiOutline(offset){
 const {first,last}=gongjiWallRun;
 return [offsetRingVertex(mapData.wall,first,offset),...mapData.wall.slice(first+1,last),offsetRingVertex(mapData.wall,last,offset),offsetRingVertex(mapData.wall,last,-offset),
  [-546.9,-645.9],[-527.8,-652],offsetRingVertex(mapData.wall,first,-offset)];
}
export const gongjiWallBase=gongjiOutline(4),gongjiWallDeck=gongjiOutline(3);
export function gongjiGateLocal(p,x,z){
 const c=Math.cos(p.passageAngle),s=Math.sin(p.passageAngle),dx=x-p.x,dz=z-p.z;
 return [dx*c-dz*s,dx*s+dz*c];
}
export function gongjiArchHeight(p,u){return p.spring+Math.sqrt(Math.max(0,p.opening*p.opening-u*u));}
export function insideGongjiCourt(x,z){
 return x>=-564.1&&x<=-540.6&&z>=-679.3&&z<=-650.8&&pointInRing(x,z,gongjiCourt);
}
export function gongjiMasonryBlocks(x,y,z){
 if(x< -580||x> -468||z< -690||z> -633||y>=10.70)return false;
 const dx=x-gongjiInner.x,dz=z-gongjiInner.z,c=Math.cos(gongjiWallAngle),s=Math.sin(gongjiWallAngle);
 if(y>9.72&&Math.abs(dx*c-dz*s)<8.65&&Math.abs(dx*s+dz*c)<5.88)return true;
 if(y>10.5||insideGongjiCourt(x,z)||!pointInRing(x,z,gongjiWallBase))return false;
 return !gongjiPassages.some(p=>{
  const [u,v]=gongjiGateLocal(p,x,z);
  return Math.abs(u)<p.opening&&Math.abs(v)<p.depth+2.0&&y<gongjiArchHeight(p,u);
 });
}
