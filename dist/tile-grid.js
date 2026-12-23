// Centre the first tile on the existing No. 2 Middle School starting point.
export const tileSize=112;
export const home=[-1875,128.7];
export function tileAt(x,z){
  return [Math.round((x-home[0])/tileSize),Math.round((z-home[1])/tileSize)];
}
export const tileKey=(i,j)=>i+'_'+j;
