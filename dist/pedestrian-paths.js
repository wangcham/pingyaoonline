import {stationWorld} from './gucheng-station-data.js';
import {yingxunClearings} from './yingxun-park-data.js';
import {schoolWalkPoint} from './school-crowd.js';

// These short routes lie on existing paved surfaces. No geometry or collision
// is added. Keep the ring road and Wenjing shoulders on their sparse schedule.
export function plazaWalks(){
  const paths=[];
  function walk(zone,[x,z],[u,v],count,key='square/'+paths.length){
    const span=Math.hypot(u-x,v-z);
    paths.push([key,x,z,(u-x)/span,(v-z)/span,span,.34,count,zone]);
  }
  for(const v of [-58,-64])walk('station',stationWorld(1,v),stationWorld(29,v),3);
  for(const {ring} of yingxunClearings.slice(1,3)){
    const x=ring.reduce((s,p)=>s+p[0],0)/ring.length,z=ring.reduce((s,p)=>s+p[1],0)/ring.length;
    const radius=Math.hypot(x-ring[0][0],z-ring[0][1])*.68;
    for(const side of [-1,1])walk('park',[x-radius,z+side*2],[x+radius,z+side*2],3);
  }
  // The shared road network stops short of the main school's forecourt.
  // Reuse the straight portions of the offline dismissal walks.
  for(const side of [-1,1])walk('school',schoolWalkPoint(0,side,16),schoolWalkPoint(0,side,28),3,'dismissal/'+side);
  return paths;
}

// Clip once per immutable section, using the same walls as server walking.
// Both directional tracks and the centre of the turn must stay on clear ground.
export function clearWalks(path,blocked){
  if(!blocked)return [path];
  const [id,x,z,dx,dz,length,width,count,zone]=path;
  const steps=Math.ceil(length/.4),step=length/steps;
  let start=0;
  const parts=[];
  for(let i=0;i<=steps+1;i++){
    const a=x+dx*i*step,b=z+dz*i*step;
    if(i<=steps&&!blocked(a,b)&&(!width||!blocked(a-dz*width,b+dx*width)&&
      !blocked(a+dz*width,b-dx*width))&&!blocked(a-dz*(width+.2),b+dx*(width+.2))&&
      !blocked(a+dz*(width+.2),b-dx*(width+.2)))continue;
    if(i===steps+1&&!start)return [path];
    const span=(i-1-start)*step;
    if(span>=4)parts.push([id+'@'+start,x+dx*start*step,z+dz*start*step,dx,dz,span,width,
      Math.max(1,Math.round(count*span/length)),zone]);
    start=i+1;
  }
  // Several narrow obstructions must not turn one route into a whole crowd.
  // Give longer clear runs priority, then restore the original walking order.
  if(parts.length>1){
    parts.sort((a,b)=>b[5]-a[5]);
    parts.length=Math.min(parts.length,count);
    let remaining=count;
    for(const [i,part] of parts.entries()){
      part[7]=Math.min(part[7],remaining-(parts.length-i-1));
      remaining-=part[7];
    }
    parts.sort((a,b)=>(a[1]-b[1])*dx+(a[2]-b[2])*dz);
  }
  return parts;
}

// Locate the two kerbs of a transverse street, measured along this pavement.
export function crossingEdges(path,routes){
  const [,x,z,dx,dz,span]=path,edges=[];
  for(const {line,dx:u,dz:v,width,kind,inTown} of routes){
    if(inTown||width<3||['path','pedestrian','footway'].includes(kind))continue;
    const cross=dx*v-dz*u;
    if(Math.abs(cross)<.55)continue;
    const a=line.start[0]-x,b=line.start[1]-z;
    const center=(a*v-b*u)/cross,along=(a*dz-b*dx)/cross;
    if(along< -1||along>line.length+1)continue;
    const half=(width/2+.75)/Math.abs(cross);
    for(const side of [-1,1]){
      const d=center+side*half;
      if(d>.3&&d<span-.3&&!edges.some(e=>Math.abs(e[0]-d)<1))edges.push([d,-side]);
    }
  }
  return edges;
}
