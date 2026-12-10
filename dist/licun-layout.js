import {geographicToLocal} from './landmarks/coordinates.js';

export const licunOrigin=geographicToLocal([112.1382196,37.2179218]);
export const licunYaw=.155;
const licunCos=Math.cos(licunYaw),licunSin=Math.sin(licunYaw);
export function licunWorld(u,v) {
  return [licunOrigin[0]+u*licunCos+v*licunSin,licunOrigin[1]-u*licunSin+v*licunCos];
}
export function licunSurveyedVerge(x,z){
  const dx=x-licunOrigin[0],dz=z-licunOrigin[1];
  if(Math.abs(dx)>85||Math.abs(dz)>90)return false;
  const u=dx*licunCos-dz*licunSin,v=dx*licunSin+dz*licunCos;
  return (u>=-48&&u<=-16&&v>=-64&&v<=74)
    ||(u>=-26&&u<=51&&v>=18&&v<=29)
    ||(u>=.4&&u<=11.7&&v>=23&&v<=58);
}
