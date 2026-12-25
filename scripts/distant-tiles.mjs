import {regionAt,regionKey} from '../dist/tile-grid.js';

// Preserve the original transforms, colours, elevations and road triangles.
// Keep illuminated parts even when smaller than the normal trim threshold.
export function distantTile({ground,parts,glow=[],litFaces=[],leaves=[],fineCrowns,groveParts,meadowFaces=[],finishes,uv,streetSlabs=[],yardSlabs=[],lanternParts=[],lanterns,plazaLanterns,panes,homes},keepLane=null){
  const result={parts:[],ground:[]};
  const shaped=new Set(lanternParts);
  if(lanterns?.length)result.lanterns=lanterns;
  if(plazaLanterns?.length)result.plazaLanterns=plazaLanterns;
  if(panes?.length)result.panes=panes;
  if(homes)result.homes=homes;
  const fields=finishes?.['survey-field']??[],banks=finishes?.['moat-turf']??[],parks=finishes?.['park-turf']??[];
  const green=finishes?.['regional-green']??[];
  // Carry only the road mask into the distant colour batch. It needs no
  // extra road textures or draw calls for the snow/clear transition.
  const roads=new Set(Object.entries(finishes??{}).filter(([name])=>name.startsWith('road-')).flatMap(([,faces])=>faces));
  const track=new Set(finishes?.['village-track']);
  const alleys=new Set(finishes?.['survey-alley']);
  const lanes=keepLane&&finishes?.['road-lane']?new Set(finishes['road-lane']):null;
  let lamp=0,face=0,leaf=0,grass=0,field=0,bank=0,park=0,overlay=0,street=0,yard=0;
  for(let i=0;i<parts.length;i+=14){
    if(parts[i]>=4)continue;
    const length=k=>Math.hypot(parts[i+k],parts[i+k+1],parts[i+k+2]);
    const x=length(2),y=length(5),z=length(8);
    while(glow[lamp]<i/14)lamp+=2;
    if(groveParts?.includes(i/14))(result.groveParts??=[]).push(result.parts.length/14);
    else if(glow[lamp]!==i/14&&Math.max(x*y,y*z,z*x)<3500000&&Math.max(x,y,z)<6500)continue;
    if(shaped.has(i/14))(result.lanternParts??=[]).push(result.parts.length/14);
    while(leaves[leaf]<i/14)leaf++;
    // A retained slab needs the same snow cover on both sides of the LOD boundary.
    while(streetSlabs[street]<i/14)street++;
    while(yardSlabs[yard]<i/14)yard++;
    if(streetSlabs[street]===i/14)(result.streetSlabs??=[]).push(result.parts.length/14);
    if(yardSlabs[yard]===i/14)(result.yardSlabs??=[]).push(result.parts.length/14);
    if(glow[lamp]===i/14)(result.glow??=[]).push(result.parts.length/14,glow[lamp+1]);
    if(leaves[leaf]===i/14)(result.leaves??=[]).push(result.parts.length/14);
    if(fineCrowns?.includes(i/14))(result.fineCrowns??=[]).push(result.parts.length/14);
    for(let k=i;k<i+14;k++)result.parts.push(parts[k]);
  }
  for(let i=0;i<ground.length;i+=10){
    const ax=ground[i+4]-ground[i+1],ay=ground[i+5]-ground[i+2],az=ground[i+6]-ground[i+3];
    const bx=ground[i+7]-ground[i+1],by=ground[i+8]-ground[i+2],bz=ground[i+9]-ground[i+3];
    // Small triangles along the Huiji river mask still form the field edge.
    // Preserve the full surface and remap its indices after discarding trim.
    while(litFaces[face]<i/10)face+=2;
    while(fields[field]<i/10)field++;
    if(fields[field]===i/10)((result.finishes??={})['survey-field']??=[]).push(result.ground.length/10);
    if(track.has(i/10))((result.finishes??={})['village-track']??=[]).push(result.ground.length/10);
    else if(alleys.has(i/10))((result.finishes??={})['survey-alley']??=[]).push(result.ground.length/10);
    else if(litFaces[face]!==i/10&&fields[field]!==i/10&&Math.max(Math.abs(ax*bz-az*bx),Math.abs(ay*bz-az*by),Math.abs(ax*by-ay*bx))<1500000)continue;
    if(lanes?.has(i/10)&&keepLane(ground,i))
      ((result.finishes??={})['road-lane']??=[]).push(result.ground.length/10);
    else if(roads.has(i/10))(result.roadFaces??=[]).push(result.ground.length/10);
    if(finishes?.parkPond?.includes(i/10))((result.finishes??={}).parkPond??=[]).push(result.ground.length/10);
    if(finishes?.['market-stone']){
      const index=finishes['market-stone'].indexOf(i/10);
      if(index>=0){
        ((result.finishes??={})['market-stone']??=[]).push(result.ground.length/10);
        ((result.uv??={})['market-stone']??=[]).push(...uv['market-stone'].slice(index*6,index*6+6));
      }
    }
    while(banks[bank]<i/10)bank++;
    if(banks[bank]===i/10)((result.finishes??={})['moat-turf']??=[]).push(result.ground.length/10);
    while(green[overlay]<i/10)overlay++;
    if(green[overlay]===i/10)((result.finishes??={})['regional-green']??=[]).push(result.ground.length/10);
    while(parks[park]<i/10)park++;
    if(parks[park]===i/10)((result.finishes??={})['park-turf']??=[]).push(result.ground.length/10);
    while(meadowFaces[grass]<i/10)grass++;
    if(meadowFaces[grass]===i/10)(result.meadowFaces??=[]).push(result.ground.length/10);
    if(litFaces[face]===i/10)(result.litFaces??=[]).push(result.ground.length/10,litFaces[face+1]);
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
