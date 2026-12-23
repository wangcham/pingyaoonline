import {schoolToWorld,schoolEntrance} from './pingyao-school-data.js';

const [u,v]=schoolEntrance.gate;
const [x,z]=schoolToWorld(u,v+19);
const [gateX,gateZ]=schoolToWorld(u,v);
export const dealership={x,z,angle:Math.atan2(x-gateX,z-gateZ)};
export const nearDealer=([px,,pz])=>Math.hypot(px-x,pz-z)<=18;
export const vehicles=[
  {id:'ebike',name:'电驴',price:0,speed:9,accel:3.6,front:.86,rear:.84,width:.33},
  {id:'trike',name:'货运三轮',price:580000,speed:12,accel:4,front:.86,rear:1.85,width:.56},
  {id:'sedan',name:'轿车',price:880000,speed:15,accel:4.8,front:2.1,rear:2.1,width:.82},
  {id:'helicopter',name:'直升机',price:980000,speed:32,reverseLimit:9}
];
export const vehicleById=new Map(vehicles.map(v=>[v.id,v]));
