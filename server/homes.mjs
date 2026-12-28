import {westGroundHeight} from '../dist/west-terrain.js';

import {homes} from '../dist/residences.js';
export {homes};

export function residence(id,assets){
  return homes.find(h=>h.id===id&&assets.includes(id));
}

export function arrival(home,blocked){
  const [x,z,angle]=home.entry;
  if(blocked(x,z))return null;
  return [x,westGroundHeight(x,z),z,angle];
}
