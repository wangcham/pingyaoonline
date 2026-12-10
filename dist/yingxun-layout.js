import {mapData} from './map-data.js';
import {pointInRing,offsetRingVertex} from './geography.js';

// © OpenStreetMap contributors, ODbL. Relation 11006263, court way
// 792886920, surveyed through ways 792886903–906. Coordinates in metres.
export const yingxunPath=[[-73.49,615.67],[-71.49,622.69],[-67.70,635.41],
 [-64.81,646.45],[-63.05,653.15],[-46.762,673.007]];
export const yingxunWallRun={first:211,last:218};
function yingxunBore(name,start,end,radius,spring,tower){
 const dx=end[0]-start[0],dz=end[1]-start[1],angle=Math.atan2(dx,dz);
 return {name,x:(start[0]+end[0])/2,z:(start[1]+end[1])/2,
  angle,passageAngle:angle,half:tower?10.0:7.0,depth:Math.hypot(dx,dz)/2,
  opening:radius,spring,tower,deckY:10.70};
}
export const yingxunInner=yingxunBore('迎薰门',yingxunPath[1],yingxunPath[2],2.27,3.04,true);
export const yingxunOuter=yingxunBore('迎薰门瓮城外门',yingxunPath[3],yingxunPath[4],2.19,2.63,false);
export const yingxunPassages=[yingxunInner,yingxunOuter];
export const yingxunCourt=[[-76.84,638.77],[-73.51,649.82],[-64.81,646.45],
 [-56.03,643.04],[-58.77,632.70],[-67.70,635.41]];
// The smaller court east of the through passage is visible from both sides
// in He Ziyi's 2021 aerials. Corners and level are image estimates.
export const yingxunEastCourt=[[-57.93,632.40],[-46.24,628.15],[-43.35,638.36],[-55.17,642.69]];
export const yingxunEastCourtLevel=5.35;
export function inYingxunEastCourt(x,z){
 return x>=-58&&x<=-43&&z>=628&&z<=643&&pointInRing(x,z,yingxunEastCourt);
}
function yingxunOutline(offset){
 const {first,last}=yingxunWallRun;
 return [offsetRingVertex(mapData.wall,first,offset),...mapData.wall.slice(first+1,last),
  offsetRingVertex(mapData.wall,last,offset),offsetRingVertex(mapData.wall,last,-offset),
  [-59.83,620.33],[-71.49,622.69],[-81.83,625.46],[-79.93,636.38],
  offsetRingVertex(mapData.wall,first,-offset)];
}
export const yingxunBase=yingxunOutline(4),yingxunDeck=yingxunOutline(3);
export function yingxunLocal(p,x,z){
 const dx=x-p.x,dz=z-p.z,c=Math.cos(p.passageAngle),s=Math.sin(p.passageAngle);
 return [dx*c-dz*s,dx*s+dz*c];
}
export function yingxunWorld(p,u,v){
 const c=Math.cos(p.passageAngle),s=Math.sin(p.passageAngle);
 return [p.x+u*c+v*s,p.z-u*s+v*c];
}
export function yingxunVaultHeight(p,u){return p.spring+Math.sqrt(Math.max(0,p.opening**2-u**2));}
export function yingxunMasonryBlocks(x,y,z){
 if(x< -140||x>26||z<614||z>672||y>=10.70)return false;
 if(inYingxunEastCourt(x,z))return y<yingxunEastCourtLevel-.015;
 if(y>9.72){
  const [u,v]=yingxunLocal(yingxunInner,x,z);
  if(Math.abs(u)<8.65&&Math.abs(v)<5.88)return true;
 }
 if(y>10.5||!pointInRing(x,z,yingxunBase)||pointInRing(x,z,yingxunCourt))return false;
 return !yingxunPassages.some(p=>{
  const [u,v]=yingxunLocal(p,x,z);
  return Math.abs(u)<p.opening&&Math.abs(v)<p.depth+2&&y<yingxunVaultHeight(p,u);
 });
}
