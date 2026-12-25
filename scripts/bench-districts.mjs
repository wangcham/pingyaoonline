// CPU-only benchmark. Include the same west-side exclusions and preloaded
// windows as the interactive client. No GL uploads, shadow or draw timings.
import * as T from 'three';
import {createHash} from 'node:crypto';
import {addRegionalDistricts} from '../dist/regional-districts.js';
import {createSurveyDistrictSteps} from '../dist/west-link-district.js';
import {createShunchengLayout} from '../dist/shuncheng-layout.js';
import {isXiguanBuilding,xiguanBuildingIntersects} from '../dist/xiguan-corridor-layout.js';
import {northGateHotelOccupies} from '../dist/north-gate-hotel.js';

const ctx={fillRect(){},strokeRect(){}};
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const west=createShunchengLayout(),scene=new T.Scene();
const districts=addRegionalDistricts(scene,{progressive:true,preloadWindows:true,excludeRoof:west.intersects});
for(const {config} of districts.groups){
  const occupied=config.isOccupied,clear=config.detailClear;
  config.isOccupied=(x,z,pad=0)=>west.contains(x,z,pad)||isXiguanBuilding(x,z,pad)||northGateHotelOccupies(x,z,pad)||occupied(x,z,pad);
  config.detailClear=ring=>!west.intersects(ring)&&!xiguanBuildingIntersects(ring)&&clear(ring);
}
const initial=performance.now();
districts.prepareLamps();
console.log('Lamp pass (ms)',Math.round(performance.now()-initial));
const hash=createHash('sha256'),slices=[];
let total=0,instances=0;
for(const {config,initialLamps} of districts.groups){
  const iterator=createSurveyDistrictSteps(new T.Group(),config);
  let step,index=0,start=performance.now(),peak=0,peakIndex,peakLabel;
  const begin=start;
  do{
    const before=performance.now();
    step=iterator.next();
    const end=performance.now(),cost=end-before;
    if(cost>peak){peak=cost;peakIndex=index;peakLabel=step.done?'final':step.value;}
    if(end-start>=3||step.done){slices.push(end-start);start=end;}
    index++;
  }while(!step.done);
  const elapsed=performance.now()-begin;
  total+=elapsed;
  const {root,streetLights}=step.value;
  if(JSON.stringify(streetLights)!==JSON.stringify(initialLamps.streetLights))throw Error('Lamp mismatch: '+config.name);
  console.log(config.name,Math.round(elapsed),'ms peak',peak.toFixed(1),peakIndex+'/'+index,peakLabel??'');
  hash.update(JSON.stringify([streetLights,root.userData.planting,root.userData.curbSamples]));
  root.traverse(o=>{
    if(!o.isMesh)return;
    hash.update(o.name+o.geometry.type);
    if(o.isInstancedMesh)instances+=o.count;
    for(const attr of [o.instanceMatrix,o.instanceColor,o.geometry.index,...Object.values(o.geometry.attributes)]){
      if(attr)hash.update(attr.array);
    }
  });
}
slices.sort((a,b)=>a-b);
const pct=p=>+slices[Math.min(slices.length-1,Math.floor(slices.length*p))].toFixed(1);
console.log({instances,totalMs:Math.round(total),slices:slices.length,over16:slices.filter(x=>x>16).length,
  over33:slices.filter(x=>x>33).length,p95:pct(.95),p99:pct(.99),max:pct(1),digest:hash.digest('hex')});
