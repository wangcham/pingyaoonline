import {mapData} from './map-data.js';
import {locateGates,projectOnSegment,sample,segments,makeGrid} from './geography.js';
import {moatBridgeRampRun,planMoatBridges} from './moat-data.js';

// Gate dimensions and approach alignments are visual estimates in local metres.
const mainGateAngles={亲翰门:1.78,拱极门:1.3,凤仪门:1.57,迎薰门:.92,永定门:1.95,泰和门:1.24};
const mainGatePortals=locateGates(mapData).gates.map(g=>({...g,
 x:g.center[0],z:g.center[1],angle:mainGateAngles[g.name],half:11,depth:6,opening:5.45,spring:3.1,tower:true,
}));
const outerGatePortals=[
 ['凤仪门外门',-1175,82.5,.126],
 ['小南门',-599.3,847,.09],
 ['北门瓮城外门',-555.1,-681.7,.37],
 ['上西门瓮城外门',-1083.1,827.6,1.69],
 ['下东门瓮城外门',349.2,-218.2,1.75],
 ['上东门瓮城外门',468.8,396.1,1.78],
].map(([name,x,z,angle])=>({name,x,z,angle,half:8.6,depth:5.3,opening:name==='小南门'?4.9:4.55,spring:2.7}));
export const gatePortals=[...mainGatePortals,...outerGatePortals];

const gateByName=new Map(gatePortals.map(p=>[p.name,p]));
function throughGate(name,direction=1){
 const p=gateByName.get(name),distance=p.depth+2,dx=Math.sin(p.angle)*distance*direction,dz=Math.cos(p.angle)*distance*direction;
 return [[p.x-dx,p.z-dz],[p.x,p.z],[p.x+dx,p.z+dz]];
}
const crossingBridges=planMoatBridges().filter(b=>!b.culvert);
export const gateApproaches=[
 {name:'拱极门',width:5.6,crossing:[-562,-709],points:[[-527.8,-652],...throughGate('拱极门',-1),[-550,-668],...throughGate('北门瓮城外门',-1)]},
 {name:'亲翰门',width:5.6,crossing:[379,-233],points:[[312,-198.3],...throughGate('亲翰门'),[340.7,-215.8],...throughGate('下东门瓮城外门'),[362,-225]]},
 {name:'泰和门',width:5.8,crossing:[494,391],points:[[425,376.7],...throughGate('泰和门'),[451,399.7],...throughGate('上东门瓮城外门')]},
 {name:'迎薰门',width:6.6,crossing:[-46,678],points:[[-90.9,632.8],...throughGate('迎薰门'),[-68,658],[-61,666]]},
 {name:'小南门',width:7,crossing:[-595,892],points:[[-603.3,833.7],...throughGate('小南门')]},
 {name:'永定门',width:5.6,crossing:[-1118,833],points:[[-1037.3,814.5],...throughGate('永定门',-1),[-1067,820],...throughGate('上西门瓮城外门',-1)]},
 {name:'凤仪门',width:6.4,crossing:[-1211,64],points:[[-1136,62.6],...throughGate('凤仪门',-1),[-1166.4,64.6],...throughGate('凤仪门外门'),[-1190,93],[-1198,83],[-1198.7,69]]},
].map(({crossing,points,...route})=>{
 const bridge=crossingBridges.find(b=>Math.hypot(b.x-crossing[0],b.z-crossing[1])<4);
 const [x,z]=points.at(-1),dir=Math.sign((bridge.x-x)*bridge.dx+(bridge.z-z)*bridge.dz);
 const at=t=>[bridge.x+bridge.dx*t*dir,bridge.z+bridge.dz*t*dir],span=bridge.length/2;
 const approach=at(-span-moatBridgeRampRun),exit=at(span+moatBridgeRampRun);
 return {...route,bridge,deckSegment:points.length+1,points:[...points,approach,at(-span),at(span),exit]};
});
const gatePavingGrid=makeGrid(48);
for(const approach of gateApproaches)for(const [i,line] of segments(approach.points).entries()){
 const [x,z]=line.start,[a,b]=line.end,width=i>=approach.deckSegment-1?approach.bridge.width:approach.width,pad=width/2+9;
 gatePavingGrid.add({line,width,first:i===0,last:i===approach.points.length-2},Math.min(x,a)-pad,Math.min(z,b)-pad,Math.max(x,a)+pad,Math.max(z,b)+pad);
}
export function isGateApproach(x,z,pad=0){
 return gatePavingGrid.at(x,z).some(({line,width,first,last})=>{
  const dx=line.end[0]-line.start[0],dz=line.end[1]-line.start[1];
  const along=((x-line.start[0])*dx+(z-line.start[1])*dz)/line.length;
  return !(first&&along<0||last&&along>line.length)&&projectOnSegment([x,z],line).distance<width/2+pad;
 });
}

// Trim existing road surfaces where the joined gate paving owns the passage.
export function visibleGateRoadRuns(line,width,alsoCovered){
 if(Math.max(line.start[0],line.end[0])<-1430||Math.min(line.start[0],line.end[0])>655
   ||Math.max(line.start[1],line.end[1])<-975||Math.min(line.start[1],line.end[1])>1185)return [[line.start,line.end]];
 const intervals=[],steps=Math.ceil(line.length/1.2);
 let start=null;
 for(let i=0;i<steps;i++){
  const a=i/steps,b=(i+1)/steps,point=sample(line,(a+b)/2);
  const covered=isGateApproach(...point,width*.46)||alsoCovered?.(...point);
  if(!covered&&start===null)start=a;
  if(covered&&start!==null){intervals.push([sample(line,start),sample(line,a)]);start=null;}
 }
 if(start!==null)intervals.push([sample(line,start),line.end]);
 return intervals;
}
