import {schoolToWorld,schoolEntrance} from './pingyao-school-data.js';

const [u,v]=schoolEntrance.gate;
const [x,z]=schoolToWorld(u,v+19);
const [gateX,gateZ]=schoolToWorld(u,v);
export const dealership={x,z,angle:Math.atan2(x-gateX,z-gateZ)};
export const nearDealer=([px,,pz])=>Math.hypot(px-x,pz-z)<=18;
// Two side bays frame a clear eight-metre passage through the school entrance.
const cos=Math.cos(dealership.angle),sin=Math.sin(dealership.angle);
export function atDealerWall(px,pz,height=0){
  const dx=px-x,dz=pz-z;
  if(Math.abs(dx)>37||Math.abs(dz)>37)return false;
  const u=Math.abs(dx*cos-dz*sin),v=dx*sin+dz*cos;
  if(Math.abs(v+19)<.85&&u<=5.3&&height>=4.1&&height<5.85)return true;
  return (u>=4&&u<=28&&Math.abs(v+19)<.45&&height<(u<=5.1?5.85:2.4))||
    (u>=4&&u<=9&&Math.abs(v+17)<2&&height<3.9);
}
export const vehicles=[
  {id:'ebike',name:'电驴',price:0,speed:9,accel:3.6,front:.86,rear:.84,width:.33},
  {id:'trike',name:'货运三轮',price:580000,speed:12,accel:4,front:.86,rear:1.85,width:.56},
  {id:'sedan',name:'轿车',price:880000,speed:15,accel:4.8,front:2.1,rear:2.1,width:.82},
  {id:'helicopter',name:'直升机',price:980000,speed:32,reverseLimit:9}
];
export const vehicleById=new Map(vehicles.map(v=>[v.id,v]));
