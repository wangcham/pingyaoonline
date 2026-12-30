import {schoolToWorld,schoolEntrance} from './pingyao-school-data.js';

const [u,v]=schoolEntrance.gate;
const [x,z]=schoolToWorld(u,v+19);
const [gateX,gateZ]=schoolToWorld(u,v);
export const dealership={x,z,angle:Math.atan2(x-gateX,z-gateZ)};
export const nearDealer=([px,,pz])=>Math.hypot(px-x,pz-z)<=18;
export const categories=['电驴','汽车','直升机','自行车'];
export const paints=[
  ['原厂',null],['珍珠白',0xecece4],['曜石黑',0x252b35],['朱砂红',0xbf332d],
  ['海湾蓝',0x2c65a2],['松石绿',0x247d73],['琥珀黄',0xf1ac2b],['蔷薇粉',0xe7a8ba]
];
export const validPaint=value=>Number.isInteger(value)&&value>=0&&value<paints.length;
const auto=(id,name,price,speed,length,breadth,height,seats=3)=>({
  id,name,price,speed,front:length/2,rear:length/2,width:breadth/2,height,seats,category:'汽车',accel:4.8
});
export const vehicles=[
  {id:'ebike',name:'电驴',category:'电驴',seats:1,price:0,speed:9,accel:3.6,front:.86,rear:.84,width:.33},
  {id:'touring',name:'旅行电驴',category:'电驴',seats:1,price:180000,speed:12.5,accel:4.2,front:.86,rear:.87,width:.35},
  {id:'trike',name:'货运三轮',category:'电驴',seats:1,price:580000,speed:12,accel:4,front:.86,rear:1.85,width:.56},
  auto('sedan','轿车',880000,15,4.946,1.966,1.385),
  auto('compact','紧凑轿车',680000,13,4.08,1.75,1.47),
  auto('classic','复古轿车',780000,14,4.59,1.81,1.51),
  auto('fastback','溜背轿车',960000,16,4.76,1.91,1.34),
  auto('executive','行政轿车',1080000,16,5.14,1.93,1.49),
  auto('suv','山野 SUV',1120000,15,4.79,1.99,1.83),
  auto('pickup','双排皮卡',990000,14,5.22,1.98,1.84),
  auto('sport','双座跑车',1480000,18,4.43,1.99,1.21,1),
  {id:'helicopter',name:'直升机',category:'直升机',seats:1,price:980000,speed:32,reverseLimit:9},
  {id:'bicycle',name:'城市自行车',category:'自行车',seats:1,price:30000,speed:8.5,accel:3.2,front:.91,rear:.91,width:.3},
  {id:'mountain',name:'山地自行车',category:'自行车',seats:1,price:75000,speed:10,accel:3.8,front:.91,rear:.91,width:.32}
];
export const vehicleById=new Map(vehicles.map(v=>[v.id,v]));
