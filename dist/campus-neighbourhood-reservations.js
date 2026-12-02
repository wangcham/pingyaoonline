import {clearancePolygonsOverlap} from './road-clearance.js';
import {campusNeighbourhoodData} from './campus-neighbourhood-data.js';
// Existing generic facade generators leave these faces to the residential layer.
// Named commercial fronts were excluded by the offline planner.
export function campusResidentialFaceReserved(x,z,angle,w){
 const c=Math.cos(angle),s=Math.sin(angle);
 return campusNeighbourhoodData.facades.some(p=>{const dx=p.x-x,dz=p.z-z;return Math.cos(p.angle-angle)>.98&&Math.abs(dx*s+dz*c)<.7&&Math.abs(dx*c-dz*s)<(p.w+w)/2-.1;});
}

export function campusNeighbourhoodGroundReserved(ring){return [...campusNeighbourhoodData.facades,...campusNeighbourhoodData.links,...campusNeighbourhoodData.details].some(p=>clearancePolygonsOverlap(p.ring,ring));}
