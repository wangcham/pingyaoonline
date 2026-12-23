import {vehicleById} from './fleet.js';

// UI coordinates only. Both courses follow the existing southbound carriageway.
export const assembly={x:-1845,z:132,radius:7};
export const inCircle=([x,,z])=>Math.hypot(x-assembly.x,z-assembly.z)<=assembly.radius;
export const classes=['sedan','ebike','trike'];
export const gateRadius=12;
export const maxDrivers=6;
const avenue=[
  [-3722.8,4281.4],[-3664.6,4486.55],[-3606.4,4691.7],[-3564.55,4851.75],
  [-3522.7,5011.8],[-3513,5046.6],[-3509,5072.9],[-3496.8,5169.5],[-3500.4,5206.5],
  [-3540.8,5228.7],[-3562.9,5257],[-3574.2,5291],[-3573.4,5326.8],
  [-3560.7,5360.4],[-3537.5,5387.7],[-3506.5,5405.6],[-3471.2,5412.2],[-3454.6,5409.5]
];
function course(name,line){
  let length=0;
  const points=line.map(([x,z],i)=>{
    if(i)length+=Math.hypot(x-line[i-1][0],z-line[i-1][1]);
    return {x,z,at:length};
  });
  const [a,b]=points;
  return {name,points,length,angle:Math.atan2(a.x-b.x,a.z-b.z)};
}
export const courses=[course('文景大道 · 全程',avenue),course('广通街口 · 冲刺',avenue.slice(4))];
export const timeLimit=(track,vehicle)=>Math.ceil(track.length/vehicleById.get(vehicle).speed*1.8+35)*1000;
export function raceTime(ms){
  return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(Math.floor(ms%1000)).padStart(3,'0');
}
