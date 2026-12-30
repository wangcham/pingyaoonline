// Fraction along a walking step where it crosses an existing wall edge.
// A player loaded directly on an edge can still step away from it.
export function crossing(x,z,u,v,ax,az,bx,bz){
  const dx=u-x,dz=v-z,ex=bx-ax,ez=bz-az;
  const det=dx*ez-dz*ex;
  if(Math.abs(det)<1e-10)return null;
  const t=((ax-x)*ez-(az-z)*ex)/det;
  const s=((ax-x)*dz-(az-z)*dx)/det;
  return t>1e-7&&t<=1&&s>=0&&s<=1?t:null;
}

function distanceSquared(x,z,ax,az,bx,bz){
  const dx=bx-ax,dz=bz-az;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
  return (x-ax-t*dx)**2+(z-az-t*dz)**2;
}

// Clip each triangle edge to the torso before projecting it onto the street.
// Inclined handrails therefore block beside the stairs but leave room below.
export function blocksStep(face,start,x,z,feet){
  const low=feet+.36,high=feet+1.6;
  if(face.maxY<=low||face.minY>=high)return false;
  // Join the cut ends too. On a tall wall, the original top and bottom
  // edges can both lie outside the walking band for the entire span.
  let firstX,firstZ,prevX,prevZ,before=Infinity,after=Infinity;
  function vertex(u,v){
    if(firstX===undefined){
      firstX=u;firstZ=v;
    }else if(u!==prevX||v!==prevZ){
      if(crossing(start.x,start.z,x,z,prevX,prevZ,u,v)!==null)return true;
      before=Math.min(before,distanceSquared(start.x,start.z,prevX,prevZ,u,v));
      after=Math.min(after,distanceSquared(x,z,prevX,prevZ,u,v));
    }
    prevX=u;prevZ=v;
    return false;
  }
  const {points}=face;
  for(let i=0,j=2;i<3;j=i++){
    const a=points[j],b=points[i],dy=b.y-a.y;
    if(a.y>=low&&a.y<=high&&vertex(a.x,a.z))return true;
    if(!dy)continue;
    const lo=((dy>0?low:high)-a.y)/dy,hi=((dy>0?high:low)-a.y)/dy;
    if(lo>0&&lo<1&&vertex(a.x+lo*(b.x-a.x),a.z+lo*(b.z-a.z)))return true;
    if(hi>0&&hi<1&&vertex(a.x+hi*(b.x-a.x),a.z+hi*(b.z-a.z)))return true;
  }
  return vertex(firstX,firstZ)||(after<.27**2&&after+1e-9<before);
}
