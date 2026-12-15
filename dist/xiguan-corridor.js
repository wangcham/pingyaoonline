import {addGreenLanes} from './green-lanes.js';
import {greenRimPlan,addGreenRim} from './green-rim.js';
import {greenNorthPlan,addGreenNorth} from './green-north.js';
import {greenLinkPlan,addGreenLinks} from './green-middle.js';
import {addGreenParcel,greenRearDetails,addGreenPassage} from './green-east.js';
import {addGreenYards,faceGreenRow,greenWestPlan,greenEastPlan,greenMiddlePlan} from './green-yards.js';
import {addGreenSouth} from './green-south-row.js';
import {addGreenGate} from './green-estate.js';
import {createModernSite} from './modern-site.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {xiguanBuildings,xiguanNamedShops,xiguanWestFrontages,xiguanRoadClearance,isXiguanBuilding,xiguanOmitted} from './xiguan-corridor-layout.js';
import {xiguanCores,xiguanImage,xiguanSchoolGround,xiguanAccuracy,xiguanSource} from './xiguan-corridor-data.js';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {segments,sample,pointInRing} from './geography.js';

export function addXiguanCorridor(scene){
 const survey={id:'xiguan-corridor',name:'西关小学至绿色都城、田森与永安街',origin:[0,0],angle:0,accuracy:xiguanAccuracy};
 const s=createModernSite(scene,survey,{leafDensity:12,chunkSize:180}),ground=createSurveySurfaces(s.root),{box,glass}=s;
 const buildings=[],paving=[],trees=[],gates=[];
 const westYards=greenWestPlan(xiguanBuildings),eastYards=greenEastPlan(xiguanBuildings);
 const middleYards=greenMiddlePlan(xiguanBuildings);
 const links=greenLinkPlan(westYards,middleYards,eastYards);
 const north=greenNorthPlan(xiguanBuildings);
 const rim=greenRimPlan(eastYards);
 const yardPlan=[...rim.paving,...north.paving,...westYards,...eastYards,...middleYards,...links.strips,...links.westLinks,...links.alleys];
 const inYard=ring=>yardPlan.some(p=>clearancePolygonsOverlap(p.ring,ring));
 const safe=(x,z,w,d,a=0)=>!isXiguanBuilding(x,z,Math.hypot(w,d)/2)&&xiguanRoadClearance.clear(clearanceRect(x,z,w,d,a));
 for(const [i,p] of xiguanBuildings.entries()){
  const southRow=p.id==='xiguan-roof-1',yard=p.diagonal?north.rows.find(r=>r.id===p.id):yardPlan.find(r=>r.id===p.id);
  const b=s.building({...p,name:`${p.zone} · ${p.laneEnd?'低层民居':p.type==='residential'?'住宅楼':p.zone==='西关小学'?'教学及附属用房':'沿街楼房'}`,color:p.type==='residential'?'#b9b7a3':p.type==='public'?'#d5c7aa':['#b9afa0','#c2baa8','#c8bead'][i%3],roofColor:p.type==='residential'?'#777e70':'#899088',trimColor:'#d5d0bb',storeyHeight:3.1},{photoLevels:true,windows:!p.laneEnd,customFront:southRow||!!yard});buildings.push(b);
  const c=Math.cos(p.angle),sn=Math.sin(p.angle),at=(fn,color,u,y,v,w,h,d)=>fn(color,p.x+u*c+v*sn,b.base+y,p.z-u*sn+v*c,w,h,d,p.angle);
  if(p.type==='residential'){
   if(southRow||yard)greenRearDetails(s,{...b,id:p.id});
   if(southRow)s.root.userData.greenSouth=addGreenSouth(s,b,[...xiguanNamedShops,...xiguanWestFrontages].filter(q=>q.buildingId===p.id));
   else if(yard)faceGreenRow(s,b,yard);
   else for(let u=-p.w/2+7;u<p.w/2-3;u+=13){
    at(glass,'#354b51',u,1.25,p.d/2+.25,1.8,2.5,.1);at(box,'#a5a797',u,2.7,p.d/2+.7,2.7,.18,1.4);
    for(let f=1;f<p.levels;f++){at(box,'#ccc6ae',u,f*3.1+.45,p.d/2+.43,3,.16,.8);at(glass,'#80928b',u,f*3.1+1.35,p.d/2+.72,2.8,1.6,.08);}
   }
   for(let u=-p.w/2+8;u<p.w/2;u+=18){at(glass,'#476673',u,b.h+.7,-p.d*.18,2.8,.13,1.8);at(box,'#c3c8be',u,b.h+1,-p.d*.18-.8,2.7,.38,.42);}
  }
  for(const side of [-1,1])for(let u=-p.w/2+2;u<p.w/2-2;u+=4){
   const x=p.x+u*c+side*(p.d/2+1.6)*sn,z=p.z-u*sn+side*(p.d/2+1.6)*c;
   if(!safe(x,z,3.7,2.2,p.angle))continue;
   const ring=clearanceRect(x,z,3.7,2.2,p.angle);ground.polygon(ring,'#b5af9d',.23,'paving');paving.push(ring);
  }
 }
 // Paths between the observed green-estate rows. Public roads and roof envelopes
 // remain authoritative, so the yard ground never covers a carriageway.
 const greenPaths=[[[334,121],[394,514]],[[492,106],[516,493]],[[199,293],[330,502]],[[191,343],[488,294]],[[210,384],[498,337]],[[229,426],[505,380]],[[246,469],[512,425]],[[190,535],[512,481]]];
 for(const pixels of greenPaths){const path=pixels.map(p=>xiguanImage('green',...p));for(const line of segments(path)){const n=Math.ceil(line.length/3);for(let i=0;i<n;i++){
  const a=sample(line,i/n),b=sample(line,(i+1)/n),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,angle=-Math.atan2(b[1]-a[1],b[0]-a[0]);
  if(!safe(x,z,line.length/n,4,angle)||!pointInRing(x,z,xiguanCores[0].ring))continue;
  ground.strip(a,b,4,'#92958b',.21,'asphalt');paving.push(clearanceRect(x,z,3,4,angle));
  if(i%12===4){const nx=Math.sin(angle)*5,nz=Math.cos(angle)*5;if(safe(x+nx,z+nz,4,4)&&!inYard(clearanceRect(x+nx,z+nz,4,4,angle))){s.trees.tree({x:x+nx,z:z+nz,height:5.8,crown:3.8,base:.2},i);trees.push([x+nx,z+nz]);}}
 }}}
 // Landscape the gaps between traced roofs, keeping public and internal paths open.
 const court=xiguanImage('green',162,398),estate=xiguanCores[0].ring;
 s.root.userData.greenYards=addGreenYards(s,westYards,paving);
 s.root.userData.greenPassage=addGreenPassage(s);
 s.root.userData.greenEast=addGreenYards(s,eastYards,paving);
 s.root.userData.greenMiddle=addGreenYards(s,middleYards,paving);
 s.root.userData.greenLinks=addGreenLinks(s,links,paving);
 s.root.userData.greenNorth=addGreenNorth(s,north);
 s.root.userData.greenRim=addGreenRim(s,rim,paving);
 s.root.userData.greenLanes=addGreenLanes(s,buildings);
 const gardenClear=(ring)=>!inYard(ring)&&ring.every(p=>pointInRing(...p,estate))&&
   xiguanRoadClearance.clear(ring)&&!xiguanBuildings.some(b=>clearancePolygonsOverlap(b.ring,ring));
 const beds=[],axis=.17;
 for(let row=-18;row<=16;row++)for(let col=-9;col<=18;col++){
  const u=col*18,v=row*14;
  const x=court[0]+Math.cos(axis)*u+Math.sin(axis)*v,z=court[1]-Math.sin(axis)*u+Math.cos(axis)*v;
  if(!row&&!col)continue;
  const ring=clearanceRect(x,z,14,9,axis);
  if(!gardenClear(ring)||paving.some(p=>clearancePolygonsOverlap(p,ring)))continue;
  const at=(du,dv)=>[x+du*Math.cos(axis)+dv*Math.sin(axis),z-du*Math.sin(axis)+dv*Math.cos(axis)];
  const stone=(color,du,y,dv,w,h,d)=>{const [px,pz]=at(du,dv);box(color,px,y,pz,w,h,d,axis);};
  ground.polygon(ring,'#b2b3a9',.065,'paving');
  ground.polygon(clearanceRect(...at(0,-.9),13,6.15,axis),'#6d8652',.085);
  for(const side of [-1,1]){
   stone('#949989',0,.136,-.9+side*3.08,13.1,.14,.15);
   stone('#949989',side*6.5,.136,-.9,.16,.14,6.16);
   const [tx,tz]=at(side*4.5,-.93);
   s.trees.tree({x:tx,z:tz,height:4.5+Math.abs(row+col)%4,crown:3.7,base:.08},trees.length);
   trees.push([tx,tz]);
   for(let k=-3;k<=3;k++){
    const [xx,zz]=at(k*1.15+side*.27,side*1.9-1);
    s.part('foliage',k%2?'#557345':'#698249',xx,.48,zz,1.53,.9,1.04,axis);
   }
  }
  if((row+col)%3===0){
   for(const n of [-1,0,1])stone('#926444',0,.52,2.84+n*.14,2.35,.09,.125);
   for(const side of [-1,1])stone('#485850',side*.86,.29,2.85,.11,.43,.46);
   stone('#495957',2.7,.55,2.8,.62,.95,.52);stone('#929d8d',2.7,1.07,2.8,.69,.11,.58);
  }else{
   stone('#464e49',-5.7,1.72,2.68,.11,3.36,.11);
   const [lx,lz]=at(-5.7,2.68);
   glass('#ebe5cf',lx,3.44,lz,.44,.44,.44,axis);
  }
  beds.push(ring);
 }
 for(let row=-18;row<=16;row++)for(let col=-9;col<=18;col++){
  const u=col*18,v=row*14+7;
  const x=court[0]+Math.cos(axis)*u+Math.sin(axis)*v,z=court[1]-Math.sin(axis)*u+Math.cos(axis)*v;
  const ring=clearanceRect(x,z,18,3.2,axis);
  if(gardenClear(ring))ground.polygon(ring,'#969f9c',.074,'paving');
 }
 s.root.userData.gardenBeds=beds;
 // School yard and a separate running field, not commercial infill.
 ground.polygon(xiguanSchoolGround.court,'#b8b09d',.2,'paving');
 const track=xiguanSchoolGround.track,c=Math.cos(track.angle),sn=Math.sin(track.angle),at=(u,v)=>[track.center[0]+u*c+v*sn,track.center[1]-u*sn+v*c];
 const oval=(rx,rz)=>Array.from({length:81},(_,i)=>at(Math.cos(i*Math.PI/40)*rx,Math.sin(i*Math.PI/40)*rz));
 ground.polygon(oval(track.w/2,track.d/2),'#a87760',.23,'ground');
 ground.polygon(oval(track.w*.35,track.d*.33),'#768b65',.25,'ground');
 for(const inset of [2.5,4.5,6.5])for(const e of segments(oval(track.w/2-inset,track.d/2-inset)))ground.strip(e.start,e.end,.12,'#ddd7bc',.27,'paving');
 for(const e of segments([...xiguanSchoolGround.boundary,xiguanSchoolGround.boundary[0]])){
  const n=Math.ceil(e.length/2);for(let i=0;i<n;i++){const a=sample(e,i/n),b=sample(e,(i+1)/n),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
   if(Math.hypot(x-xiguanSchoolGround.gate[0],z-xiguanSchoolGround.gate[1])<8||!safe(x,z,1,1))continue;
   s.line('#969485',a,b,.22,.5,.32);box('#77817b',x,s.ground(x,z)+1.16,z,.07,1.6,.07);s.line('#77817b',a,b,.06,.07,1.9);
  }
 }
 const [gx,gz]=xiguanSchoolGround.gate,ga=1.23,gc=Math.cos(ga),gs=Math.sin(ga),base=s.ground(gx,gz);
 for(const side of [-1,1]){const x=gx+side*5.8*gc,z=gz-side*5.8*gs;box('#bcb7a5',x,base+1.8,z,.8,3.6,.8,ga);gates.push([x,z]);}
 s.sign('西关小学',gx,base+3.5,gz,9,.9,ga,'#b9b4a0','#93483a');
 const greenGate=addGreenGate(s);
 for(const p of xiguanNamedShops){
  // The dedicated corner displays include their own fascia and interior shelves.
  if(p.name==='菜鸟驿站（绿色都城店）'){s.root.userData.greenParcel=addGreenParcel(s,p);continue;}
  if(p.name==='亲亲花艺'||p.name==='赵一鸣零食'||p.name==='明旺电器'||p.name==='牛牛麻辣拌')continue;
  const c=Math.cos(p.angle),sn=Math.sin(p.angle),at=(fn,color,u,y,v,w,h,d)=>fn(color,p.x+u*c+v*sn,p.base+y,p.z-u*sn+v*c,w,h,d,p.angle);
  at(box,'#d1c9b5',0,1.55,.08,p.w,3.1,.16);at(glass,'#536d74',0,1.4,.2,p.w-.3,2.6,.08);
  for(const u of [-p.w/2+.15,-p.w*.15,p.w*.15,p.w/2-.15])at(box,'#d5d0be',u,1.4,.27,.075,2.6,.1);
  s.sign(p.name,p.x+sn*.32,p.base+3.05,p.z+c*.32,p.w,.64,p.angle,p.color,'#f1ead6');
  at(box,p.color,0,2.68,.6,p.w,.12,1);
  for(let i=0;i<3;i++)at(box,p.name.includes('花')?'#869758':p.name.includes('菜鸟')?'#ae9069':'#c29864',-p.w*.31+i*.45,.65,.32,.32,.65,.25);
 }
 ground.finish();const controller=s.finish();controller.root.userData={...controller.root.userData,greenGate,newBuildings:xiguanBuildings.length,namedShops:xiguanNamedShops,paving,trees,gates,omitted:xiguanOmitted,schoolGround:xiguanSchoolGround};
 const focus=xiguanImage('green',338,485);controller.record={id:survey.id,name:survey.name,position:focus,height:5,scale:1,view:[30,120,200],approximate:true,accuracy:xiguanAccuracy,description:'上西关街与永安街连续街景，含绿色都城楼排、西关小学和紫悦城连接段。',sources:[xiguanSource('green'),xiguanSource('school'),xiguanSource('east')]};return controller;
}
