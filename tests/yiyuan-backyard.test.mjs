import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addYiyuanStationeryRow,yiyuanBackyardStops,yiyuanStationeryWorld as world} from '../dist/yiyuan-stationery-row.js';
import {campusNeighbourhoodData as data} from '../dist/campus-neighbourhood-data.js';
import {addCampusNeighbourhood} from '../dist/campus-neighbourhood.js';
import {createPavementSampler} from '../dist/street-character.js';
import {landPatch,createOpenLand} from '../dist/open-land.js';
import {southCityAlleys} from '../dist/south-city-survey.js';
import {buildingRoadClearance,createRoadClearance,clearanceRect as rect,clearancePolygonsOverlap as overlap} from '../dist/road-clearance.js';

test('艺苑东街巷西商铺后场、菜畦和住宅入户路线相连，车棚与原巷和树池分开',()=>{
 const previous=globalThis.document;
 const ctx=new Proxy({measureText:()=>({width:120})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),row=addYiyuanStationeryRow(scene),{backyard,courts}=row.root.userData;
  const area=rect(...world(11,-40),77,54,.18);
  const lanes=data.lanes.filter(q=>overlap(q.ring,area));
  const neighbourhood=addCampusNeighbourhood(scene,{lanes,links:[],details:[],sidewalks:[],facades:[]});
  const updateLand=createOpenLand(scene);
  for(let i=0;i<9;i++)updateLand({x:-660,y:1.94,z:2532},false);
  const obstacles=[...lanes,...courts,...row.records];
  const alleys=createRoadClearance(southCityAlleys.map(({width,points})=>['service',width,'巷',points]));
  for(const [i,j] of [[-29,105],[-28,104],[-27,104]]){
   const {x,z,kind}=landPatch(i,j);
   assert.equal(kind,'residential');
   obstacles.push({kind:'shell',ring:rect(x,z-3,17.12,9.12)},{kind:'entry',ring:rect(x,z+5,2.8,6.86)});
   for(const side of [-1,1])obstacles.push({kind:'planter',ring:rect(x+side*6.3,z+6,4.5,3)});
  }
  for(const [i,p] of backyard.entries()){
   assert.ok(buildingRoadClearance.clear(p.ring)&&alleys.clear(p.ring),p.kind);
   for(const o of obstacles.concat(backyard.slice(i+1)))assert.ok(!overlap(p.ring,o.ring),[p.kind,p.u,p.v,o.kind].join());
  }
  for(const [kind,n] of [['tree-ring',5],['vegetable-bed',6],['trolley',1],['bins',9],['locker',1],['cycle-shed',1]])
   assert.equal(backyard.filter(p=>p.kind===kind).length,n);
  scene.updateMatrixWorld(true);
  const sample=createPavementSampler(scene,()=>0);
  const walk=(x,z,u,v)=>{
   const n=Math.ceil(Math.hypot(u-x,v-z)*5);
   let last=.17;
   for(let i=0;i<=n;i++){
    const a=x+(u-x)*i/n,b=z+(v-z)*i/n;
    const [wx,wz]=world(a,b),h=sample(wx,wz,last);
    assert.ok(h>.119&&Math.abs(h-last)<.133,[a,b,h,last].join());
    assert.ok(!sample.blocked(wx,wz,h),[a,b,'obstacle'].join());
    last=h;
   }
  };
  for(const d of [-.694,0,.694]){
   walk(-23.251,-22.307+d,42.533,-22.307+d);
   walk(-19.722,-49.64+d,43.261,-38.188+d);
   walk(5.052+d,-22.032,5.052+d,-61.624);
   walk(28.794+d,-22.546,28.794+d,-58.95);
   walk(14.761+d,-43.34,16.827+d,-52.046);
   walk(-8.913+d,-47.464,-6.769+d,-56.291);
   walk(29.516,-46.094+d,34.372,-46.094+d);
  }
  for(const d of [-.29,0,.29]){
   for(const x of [13.92,19.85])walk(x+d,-22.408,x+d,-40.832);
   walk(5.174,-31.748+d,28.875,-31.748+d);
  }
  const bays=[-23.48,-19,-14.95,-11.06,-7.33,-3.15,1.12,4.8,8.46,12.15,15.88,19.3,23.81,28.4,31.84,35.286,38.756];
  for(let i=1;i<bays.length;i++){
   const x=(bays[i]+bays[i-1])/2-.556;
   const apron=rect(...world(x,-19.683),1.512,3.846,.18);
   for(const p of backyard)assert.ok(!overlap(apron,p.ring),[x,p.kind,p.u].join());
   for(const d of [-.33,0,.33])walk(x+d,-22.064,x+d,-18.823);
  }
  assert.equal(yiyuanBackyardStops.length,20);
  for(const {eye,name} of yiyuanBackyardStops)assert.ok(!sample.blocked(eye[0],eye[2],.18),name);
  const hit=(u,y,v,dir)=>{
   const [x,z]=world(u,v),[a,b]=world(u,v+dir);
   return new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(a-x,0,b-z).normalize(),.01,12).intersectObject(row.root,true)[0];
  };
  // The vent stack serves the two-storey kitchen. The side door should
  // remain solid at ground level and have a separate frame.
  assert.ok(hit(23.456,5.38,-20.187,1).distance<2);
  assert.ok(hit(20.999,1.397,-20.187,1).distance<2.4);
  neighbourhood.dispose();
 }finally{if(previous)globalThis.document=previous;else delete globalThis.document;}
});
