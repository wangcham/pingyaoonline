import {regionalReserved,regionalSurfaceOwner} from '../dist/regional-survey.js';
import {villageBounds as frames,villageDetailAt} from './village-detail.mjs';
import {tileSize} from '../dist/tile-grid.js';

// The original county ground includes 30 km faces. Assigning one face to
// its centroid leaves its villages several kilometres outside the loader.
// Partition in the source plane, keeping the original winding and world UVs.
// Parts outside the selected villages stay with the original tile.
export function splitVillageMeadow(a,b,c,inside,emit){
  if(a.y!==b.y||a.y!==c.y)return false;
  const bounds=(p,q,r)=>[Math.min(p.x,q.x,r.x),Math.min(p.z,q.z,r.z),
    Math.max(p.x,q.x,r.x),Math.max(p.z,q.z,r.z)];
  const overlaps=([l,t,r,d])=>frames.some(([x,z,u,v])=>l<u&&t<v&&r>x&&d>z);
  const box=bounds(a,b,c);
  if(Math.max(box[2]-box[0],box[3]-box[1])<tileSize*3||!overlaps(box))return false;
  const sourceX=(a.x+b.x+c.x)/3,sourceZ=(a.z+b.z+c.z)/3;
  function divide(p,q,r){
    if(!overlaps(bounds(p,q,r)))return emit(sourceX,sourceZ,p,q,r);
    const pq=p.distanceToSquared(q),qr=q.distanceToSquared(r),rp=r.distanceToSquared(p);
    const longest=Math.sqrt(Math.max(pq,qr,rp));
    if(longest>tileSize/2){
      if(qr>pq&&qr>=rp)[p,q,r]=[q,r,p];
      else if(rp>pq&&rp>qr)[p,q,r]=[r,p,q];
      const mid=p.clone().lerp(q,.5);
      divide(p,mid,r);
      divide(mid,q,r);
      return;
    }
    const x=(p.x+q.x+r.x)/3,z=(p.z+q.z+r.z)/3;
    const frame=regionalSurfaceOwner(x,z);
    // The nearest image centre can lie outside the frame covering a point
    // near the bridge. Check the union so adjoining photos leave no seam.
    const local=villageDetailAt(frame,x,z)&&!regionalReserved(x,z,longest+12)&&inside(x,z)&&
      [p,q,r].every(v=>villageDetailAt(frame,v.x,v.z)&&inside(v.x,v.z)&&frames.some(([l,t,u,d])=>v.x>=l&&v.x<=u&&v.z>=t&&v.z<=d));
    emit(local?x:sourceX,local?z:sourceZ,p,q,r);
  }
  divide(a,b,c);
  return true;
}
