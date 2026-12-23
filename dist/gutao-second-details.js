import {createSignalLamps} from './signal-lamps.js';
import {plantMeadow} from './meadow.js';
import {schoolClearance,schoolWorld} from './school-sites-data.js';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {campusNeighbourhoodData} from './campus-neighbourhood-data.js';
import {campusCommerceShops,campusCommerceInfill} from './campus-commerce-data.js';
import {addParkedScooters} from './street-scooters.js';

// The five-storey ochre facade, clock, dark name wall and pitch follow the
// existing photo review and trace. Street furniture and fittings are estimates.
export function addGutaoSecondDetails(s,survey,details,surfaces){
 const [gu,gv]=survey.gate,gate=schoolWorld(survey,gu,gv);
 const atGate=(x,z)=>[gu+x,gv+z];
 const world=ring=>ring.map(p=>schoolWorld(survey,...p));
 const extras=[];
 details.gutaoSecond=extras;
 const obstacles=[
  ...details.furniture.map(p=>p.ring),...details.paths,...details.sports.map(p=>p.ring),
  ...survey.buildings.map(b=>clearanceRect(b.u,b.v,b.w+1,b.d+1)),
  clearanceRect(gu,gv,11,42),clearanceRect(gu-16,gv,13.1,1),
 ];
 for(const p of [...campusNeighbourhoodData.details,...campusCommerceShops,...campusCommerceInfill]){
  if(p.school!==survey.id)continue;
  for(const polygon of [p.ring,p.apron])if(polygon)obstacles.push(polygon.map(s.local));
 }
 function reserve(kind,center,w,d,angle=0){
  const ring=clearanceRect(...center,w,d,angle);
  if(obstacles.some(r=>clearancePolygonsOverlap(r,ring))||!schoolClearance.clear(world(ring)))return false;
  obstacles.push(ring);
  const item={kind,ring};
  extras.push(item);details.furniture.push(item);return true;
 }
 // Reuse the existing instance batches, including the night window material.
 function frame([u,v],angle=0){
  const c=Math.cos(angle),sn=Math.sin(angle);
  const point=(x,z)=>[u+x*c+z*sn,v-x*sn+z*c];
  function part(color,x,y,z,w,h,d,fn=s.box){
   const [a,b]=point(x,z);
   fn(color,a,s.ground(a,b)+y,b,w,h,d,angle);
  }
  return {part,point};
 }
 const pale='#f3ecd7',bronze='#845334',stone='#b6b2a2',steel='#455e59',gold='#c69b55';
 const b=s.root.userData.heightRecords.find(p=>p.name==='南教学主楼');
 // The existing clock plane sits .88 m in front of the facade. Keep its
 // dial visible, recess the backplate, and return the cornice around the ends.
 const top=b.base+b.height,z=b.v+b.d/2;
 const trim=(col,x,y,d,w,h,t)=>s.box(col,b.u+x,top+y,z+d,w,h,t);
 const storey=b.height/b.floors,wing=b.w/2-3.62;
 // Projecting white top-floor frames and the narrow bands between floors.
 for(const side of [-1,1]){
  const mid=side*(3.62+wing/2);
  for(let floor=1;floor<b.floors;floor++)
   trim(pale,mid,-storey*floor+.13,.28,wing,.12,.29);
  trim('#ece8da',mid,.02,.16,wing,1.1,.29);
  trim(pale,mid,1.35,.44,wing,.16,.25);
  for(let i=0;i<=7;i++){
   const x=side*(3.62+wing*i/7);
   trim('#f2eee1',x,(1.44-storey)/2,.33,.24,storey+1.44,.44);
   trim(pale,x,1.35,-.19,.22,.16,1.57);
  }
 }
 trim('#413e36',0,-.37,.73,5.7,.68,.11);
 for(let i=0;i<4;i++)trim('#9a8068',0,-.64+i*.17,.81,5.64,.046,.08);
 trim('#aeae9e',0,3.23,.39,.08,3.26,.08);
 for(let i=0;i<9;i++)trim(i%3===0?'#b1211e':'#cc2b24',.11+i*.21,4.24-.038*i,.4+.11*Math.sin(i),.22,1.08,.1);
 trim('#a97a51',0,.73,.54,6.08,1.95,.56);
 trim(bronze,0,1.79,.51,6.73,.19,.84);
 trim(pale,0,1.98,.55,6.94,.2,1.04);
 for(const side of [-1,1]){
  trim(pale,side*(b.w/2+.07),.23,-b.d/2,.25,.54,b.d+.48);
  trim(bronze,side*3.55,-b.height/2+.72,.47,.3,b.height+1.54,.58);
  trim('#fbf4e3',side*2.51,-b.height/2+2.9,.93,.32,b.height-.9,.31);
  for(let i=0;i<3;i++)trim(gold,side*(1.28+.55*i),.78,.84,.08,1.23,.07);
  for(let i=0;i<3;i++)trim('#d4c8ad',side*2.23,-b.height+2.97,.92+i*.49,.085,.28,.43);
 }
 // Frame the entrance canopy and add recessed glazing and an illuminated soffit.
 trim('#766b5c',0,-b.height+3.28,2.32,6.68,.2,.2);
 trim(gold,0,-b.height+3.17,2.32,6.68,.045,.21);
 for(const side of [-1,1]){
  s.glass('#d9c599',b.u+side*1.65,b.base+3.07,z+1.48,1.5,.06,.22);
  trim('#e4dfcf',side*2.81,-b.height+1.52,1.8,.23,3.04,.23);
  trim(bronze,side*2.81,-b.height+.38,1.8,.32,.76,.32);
 }
 const entry=frame(survey.gate).part;
 for(const x of [-22,-19,-16,-13,-10,10,13]){
  if(!reserve('stone-bollard',atGate(x,1.36),.78,.78))continue;
  entry('#afa797',x,.38,1.36,.59,.23,.59);
  s.part('globe','#d7cbb9',gu+x,s.ground(gu+x,gv+1.36)+.78,gv+1.36,.72,.72,.72);
 }
 entry('#202b2b',-16,.38,.17,13.25,.43,.4);
 entry('#525951',-16,3.24,-.17,13.24,.13,.91);
 // Fold both scissor gates back against the posts, outside the 11 m passage.
 for(const side of [-1,1]){
  for(let i=0;i<5;i++){
   const x=gu+side*(5.86+i*.34),y=s.ground(x,gv);
   for(const tilt of [-.21,.21])
    s.part('box','#868e91',x,y+1.05,gv+tilt*.23,.065,1.54,.055,0,0,tilt);
   s.part('globe','#474e4f',x,y+.32,gv,.17,.17,.17);
   entry('#b5b9b3',x-gu,1.08,.09,.095,.095,.05);
  }
  entry('#596261',side*5.66,1.1,0,.18,1.7,.32);
  entry('#a11e1b',side*5.66,1.77,.17,.13,.19,.03);
 }
 for(const x of [-8,8]){
  entry(steel,x,1.95,.57,.65,2.81,.09);
  for(const dx of [-.19,0,.19])entry(gold,x+dx,1.95,.63,.035,2.5,.045);
  entry('#efe0ad',x,3.84,0,.8,.23,.8,s.glass);
  entry(steel,x,4.01,0,1,.12,1);
 }
 // A small glass-fronted pavilion inside the east gatepost. Its overhang
 // and base are both contained by the reservation, away from the drive.
 if(reserve('gate-pavilion',atGate(11,-1.97),4.55,3.82)){
  const put=frame(atGate(11,-1.97)).part;
  put('#7e8076',0,.35,0,4,.46,3.2);
  put('#ccc5b2',0,.93,0,3.82,.86,3.04);
  put('#516c73',0,2.07,0,3.81,1.44,3.02,s.glass);
  for(const side of [-1,1]){
   for(const x of [-1.88,-.66,.66,1.88])put(steel,x,2.09,side*1.52,.081,1.62,.08);
   for(const z of [-.52,.52])put(steel,side*1.91,2.09,z,.08,1.62,.08);
   put('#bdb7a6',0,1.34,side*1.56,3.97,.1,.18);
  }
  put(steel,0,2.89,0,4.42,.26,3.68);
  put('#b1ab95',0,3.09,0,4.52,.14,3.77);
  put('#606659',0,3.19,0,4.21,.08,3.45);
  put('#595f51',-1.95,1.52,0,.08,2.5,.94);
  put('#839c9d',-2.005,2.04,0,.04,1.18,.79,s.glass);
 }
 // The long west straight has room for two low grandstand sections. Leave
 // the central aisle open and keep the steps entirely off the running lanes.
 const track=details.sports.find(p=>p.kind==='track').ring;
 const xs=track.map(p=>p[0]),zs=track.map(p=>p[1]);
 const left=Math.min(...xs),right=Math.max(...xs),u=(left+right)/2,v=(Math.min(...zs)+Math.max(...zs))/2;
 const halfLength=(Math.max(...zs)-Math.min(...zs)-23)/2;
 for(const side of [-1,1]){
  const center=[left-6.15,v+side*7.4],a=Math.PI/2;
  if(reserve('track-seating',center,12.4,4.4,a)){
   const {part:put}=frame(center,a);
   for(let tier=0;tier<3;tier++){
    const height=.47+tier*.38,z=1.39-tier*1.29;
    put('#aca99a',0,height/2,z,12,height,1.3);
    put('#e1d9c2',0,height,z+.61,12,.07,.09);
    for(let i=0;i<16;i++){
     const x=(i-7.5)*.64,tint=(i<4||i>=12)?'#69948f':'#bf7955';
     put(tint,x,height+.15,z,.57,.23,.49);
     put(tint,x,height+.35,z-.21,.57,.38,.085);
    }
   }
   for(const x of [-5.82,-2.91,0,2.91,5.82])put(steel,x,1.71,-1.74,.063,1.03,.063);
   for(const y of [1.7,2.17])put(steel,0,y,-1.74,11.7,.052,.052);
  }
  const goal=v+side*halfLength,back=goal+side*1.56;
  for(const x of [-3,3]){
   s.line('#e9e6d6',[u+x,goal],[u+x,back],.07,.07,.41);
   s.line('#e9e6d6',[u+x,goal],[u+x,back],.07,.07,2.84);
   s.box('#e9e6d6',u+x,1.61,back,.07,2.5,.07);
  }
  for(let i=-9;i<=9;i++)s.box('#c8cebf',u+i/3,1.61,back,.017,2.46,.017);
  for(let i=0;i<=7;i++)s.box('#c8cebf',u,.41+i*.34,back,6,.018,.018);
  for(const x of [-7,7])s.line(pale,[u+x,goal],[u+x,goal-side*5],.095,.016,.39);
  s.line(pale,[u-7,goal-side*5],[u+7,goal-side*5],.095,.016,.39);
 }
 for(let i=0;i<4;i++){
  const x=left+.4+i*1.15,start=v+16-i*2.55;
  s.line(pale,[x,start],[x+1.15,start],.11,.016,.37);
  s.line('#e9b656',[x+.575,start+.45],[x+.575,start+1.16],.1,.018,.37);
 }
 // Align paving, crossing and furnishings to the actual oblique road segment.
 const road=schoolClearance.conflicts(clearanceRect(...gate,18,18))[0];
 if(!road)return;
 const [a0,a1]=[road.line.start,road.line.end].map(s.local).sort((p,q)=>p[0]-q[0]);
 const angle=-Math.atan2(a1[1]-a0[1],a1[0]-a0[0]),sn=Math.sin(angle),c=Math.cos(angle);
 const distance=(a0[0]-gu)*sn+(a0[1]-gv)*c;
 const {point,part}=frame(atGate(sn*distance,c*distance),angle);
 const half=road.width/2;
 function paving(start,end,inner,outer,y,color){
  surfaces.polygon([point(start,inner),point(end,inner),point(end,outer),point(start,outer)],color,y,'paving');
 }
 // The isolated campus preview has no city road layer. Keep this thin bed
 // below the city's driving surface and both existing runs of tiled pavement.
 surfaces.polygon([point(-123,-half),point(132,-half),point(132,half),point(-123,half)],'#98968c',.088,'asphalt');
 paving(-123,132,half+.04,5.75,.196,'#c1baa8');
 paving(-123,-68.15,-half-.04,-5.1,.196,'#c1baa8');
 // Fill the real breaks between previously generated sections on both sides.
 paving(-68.15,133.66,-half-.04,-5.1,.225,'#c1baa8');
 paving(-20.65,18.95,half+.04,5.75,.225,'#c1baa8');
 paving(-6.55,6.55,-half-.04,-10.3,.307,'#b6aa95');
 // Keep the crossing and its tactile approaches free of poles.
 const lamps=[[],[]];
 for(let i=-3;i<=3;i++)part('#f2efdf',0,.132,i*.74,4.6,.018,.4);
 for(const side of [-1,1]){
  part('#faf9e8',side*3.6,.132,-side*half/2,.31,.018,half-.24);
  for(let x=6;x<120;x+=6){
   part('#f4c556',side*x,.132,0,2.95,.016,.13);
   part('#f5f2de',side*x,.132,half-.17,5.93,.016,.1);
   part('#f5f2de',side*x,.132,-half+.17,5.93,.016,.1);
  }
  const x=side*7.1,curb=-side*(half+.55);
  part(steel,x,2.79,curb,.16,5.04,.16);
  part('#c9c6b8',x,.62,curb,.32,.8,.32);
  part('#232c30',x,4.62,curb,.32,1.51,.63);
  part('#4a5757',x,5.41,curb,.5,.08,.7);
  for(let i=0;i<3;i++){
   const [u,v]=point(x+side*.18,curb);
   lamps[0].push([u,s.ground(u,v)+5.09-i*.47,v,angle+side*Math.PI/2]);
   const [a,b]=point(x,curb+side*.18);
   lamps[1].push([a,s.ground(a,b)+3.25-i*.47,b,angle+(side===1?0:Math.PI)]);
  }
  part('#232c30',x,2.78,curb,.61,1.51,.32);
 }
 const updateSignals=createSignalLamps(s.root,lamps);
 for(const side of [-1,1]){
  const level=side===1?.225:.307;
  part('#e2b95c',0,level+.014,side*(half+.46),5.4,.028,.48);
  for(let i=-16;i<=16;i++)part('#f1d78a',i*.16,level+.032,side*(half+.46),.045,.016,.35);
  for(let i=0;i<3;i++)part('#ede1b3',side*(8+i*1.12),.122,-side*1.32,.21,.018,2.36);
  for(const [x0,x1] of side===1?[[3.1,18.94],[-20.64,-3.1]]:[[-68,-6.6],[6.6,133.6]]){
   part('#989b8f',(x0+x1)/2,.205,side*(half+.16),x1-x0,.18,.19);
   for(const dz of [-.1,0,.1])part('#d6b367',(x0+x1)/2,.24,side*(4.18+dz),x1-x0,.022,.063);
   for(let x=x0+3;x<x1-1;x+=13){
    part('#4b5b57',x,.236,side*(half+.46),.83,.02,.31);
    for(let j=-3;j<=3;j++)part('#92978f',x+j*.11,.255,side*(half+.46),.039,.02,.29);
   }
  }
 }
 // A low plinth and open rail complete the gap up to the original fencing.
 for(const [first,last] of [[-65,-24],[14,60]]){
  const n=Math.ceil((last-first)/3.4),span=(last-first)/n;
  for(let i=0;i<n;i++){
   const x=first+(i+.5)*span;
   if(!reserve('street-railing',point(x,-5.47),span-.02,.45,angle))continue;
   part('#827e71',x,.45,-5.47,span,.54,.36);
   part('#c2baa5',x,.75,-5.47,span,.1,.44);
   for(const side of [-1,1])part(steel,x+side*(span/2-.06),1.34,-5.47,.1,1.29,.1);
   for(const y of [.9,1.91])part(steel,x,y,-5.47,span,.06,.055);
   for(let j=1;j<15;j++)part('#60756c',x+span*(j/15-.5),1.4,-5.47,.029,1.02,.033);
  }
 }
 // On the far side, a waiting shelter, parking and planting sit behind the
 // uninterrupted walk. Stop before the eastern junction and shop forecourts.
 for(const x of [-17,22]){
  const p=point(x,7.68);
  if(!reserve('waiting-shelter',p,10.5,3.64,angle))continue;
  const put=frame(p,angle).part;
  paving(x-5.2,x+5.2,5.88,9.46,.223,'#b0a992');
  for(const dx of [-4.86,-1.62,1.62,4.86]){
   put(steel,dx,1.67,1.25,.135,3.08,.135);
   put(stone,dx,.4,1.25,.32,.42,.32);
   put(steel,dx,3.05,0,.13,.14,3.4);
  }
  put('#597774',0,3.24,0,10.31,.2,3.47);
  for(let i=-10;i<=10;i++)put('#9dafaa',i*.5,3.37,0,.039,.065,3.46);
  put('#d1b080',0,3.09,-1.71,10.3,.12,.08);
  for(const dx of [-3.24,0,3.24]){
   for(const j of [-1,1])put(steel,dx+j, .53,.45,.115,.65,.55);
   for(let j=0;j<4;j++)put('#a9794e',dx,.84,.13+j*.16,2.9,.085,.125);
   for(let j=0;j<3;j++)put('#996d48',dx,1.03+j*.16,.7,2.9,.12,.07);
   for(const j of [-1,1])put(steel,dx+j,1.04,.73,.065,.86,.065);
   put('#e2d6b0',dx,3.086,0,1.65,.095,.23,s.glass);
  }
 }
 for(const x of [-92,-60,-28,11,39,81,120]){
  if(!reserve('street-lamp',point(x,6.23),1.2,.85,angle))continue;
  part('#868a80',x,.49,6.23,.37,.74,.37);
  part(steel,x,3.47,6.23,.13,6.24,.13);
  part(steel,x,6.56,5.36,.13,.14,1.9);
  part('#788780',x,6.53,4.25,.51,.21,1.23);
  part('#fff0c5',x,6.395,4.25,.43,.09,1.08,s.glass);
 }
 const scooters=[];
 for(const x of [-39,69,106]){
  if(!reserve('scooter-bay',point(x,7.36),10,2.92,angle))continue;
  paving(x-5,x+5,5.9,8.82,.205,'#8a9086');
  for(let i=0;i<=10;i++){
   part('#ece5c9',x-5+i,.218,7.36,.055,.016,2.8);
   if(i===10||i===3||i===7)continue;
   const [u,v]=point(x-4.5+i,7.37+(i%3-1)*.16);
   scooters.push({u,v,angle:angle+Math.PI+(i%3-1)*.08});
  }
 }
 if(scooters.length)addParkedScooters(s.root,scooters,(u,v)=>s.ground(u,v)+.205);
 const grasses=[];
 for(const [i,cell] of details.green.entries()){
  const u=(cell[0][0]+cell[2][0])/2,v=(cell[0][1]+cell[2][1])/2;
  if(obstacles.some(r=>clearancePolygonsOverlap(r,cell)))continue;
  for(let j=0;j<3;j++){
   const x=u+.54*Math.sin(3*i+j*5),z=v+.52*Math.cos(i+2*j);
   grasses.push([x,s.ground(x,z)+.3,z,.78,.28+.06*j,i+j]);
  }
  if(i%6===0)s.trees.shrub(u,v,1.24,.66,.3);
 }
 addGutaoOuterPlots(s,survey,surfaces,reserve,grasses);
 plantMeadow(s.root,grasses);
 for(let x=-105;x<=125;x+=10){
  const p=point(x,7.45);
  if(Math.abs(x)<8||!reserve('street-tree',p,3.6,3.28,angle))continue;
  const put=frame(p,angle).part;
  paving(x-1.45,x+1.45,5.83,9.07,.19,'#bcb5a3');
  put('#71664d',0,.25,0,2.32,.22,2.32);
  for(const side of [-1,1]){
   put(stone,0,.35,1.17*side,2.48,.32,.15);
   put(stone,1.17*side,.35,0,.15,.32,2.21);
  }
  s.trees.tree({x:p[0],z:p[1],height:5.8+(x+105)%3*.45,crown:3.2,base:.36},5000+x);
  for(const dx of [-.75,.75])s.trees.shrub(...point(x+dx,7.45),.76,.49,.36);
 }
 return updateSignals;
}

// The aerial view shows orchards, a separate compound across the north lane
// and low back courts east of the shops. The existing regional model already
// owns the long central block in the northern compound.
function addGutaoOuterPlots(s,survey,surfaces,reserve,grasses){
 const pad=(u,v,w,d,col,y=.055,kind='ground')=>surfaces.polygon(clearanceRect(u,v,w,d),col,y,kind);
 const box=(col,u,y,v,w,h,d)=>s.box(col,u,s.ground(u,v)+y,v,w,h,d);
 const stats={orchards:0,trees:0,roofs:0};
 function tree(u,v,h,seed){
  box('#765b42',u,h*.31,v,.16,h*.61,.16);
  const crown=['#506e47','#70864c','#527648','#6c844d','#5b7642'][seed%5];
  s.part('foliage',crown,u,h*.74,v,h*.73,h*.68,h*.72,seed*.33);
  s.part('foliage',crown,u+.56,h*.6,v+.47,h*.58,h*.54,h*.54,seed*.84);
  stats.trees++;
 }
 function parcel(l,t,r,b,seed){
  const w=r-l,d=b-t,u=(l+r)/2,v=(t+b)/2;
  if(!reserve('field-strip',[u,v],w,d))return;
  pad(u,v,w,d,'#75824f',.06,'soil');
  for(const x of [l+.41,r-.41])for(let z=t+.65;z<b-.5;z+=2.3){
   const a=x*2.1+z;
   grasses.push([x,s.ground(x,z)+.09,z,1.08,.55+.21*Math.cos(a),a]);
  }
  pad(u,v,w-.75,d-1,['#798a4c','#778449','#64804e','#859451','#687c42'][seed%5],.09,'field');
  for(let x=l+1.25;x<r-1;x+=1.52)pad(x,v,.29,d-1.4,'#556e43',.108,'field');
  if(seed%3!==1){
   for(let x=l+3;x<r-2;x+=6.4)for(let z=t+3;z<b-2;z+=7.4){
    const i=stats.trees+seed;tree(x+.3*Math.sin(i*4),z+.39*Math.sin(i),3.2+(i%6)*.25,i);
   }
  }
  stats.orchards++;
 }
 // South edge runs obliquely along the street opposite the name wall.
 for(let i=0;i<11;i++){
  const l=-141+i*22;
  parcel(l,142-l*.185,l+21,220-i*1.1,i);
  parcel(l,224-i*1.1,l+21,289,i+2);
 }
 for(let i=0;i<10;i++){
  const l=128+i*18;
  parcel(l,-267,l+17,-112,i+5);parcel(l,-107,l+17,-26,i+4);
  parcel(l,-23,l+17,i===0?67:91-l*.185,i+1);
 }
 for(let i=0;i<5;i++){
  const l=-296+i*19;
  parcel(l,-132,l+18,-6,i+2);parcel(l,16,l+18,151,i+5);
 }
 pad(-109,19,47,199,'#84935e',.079);
 for(let i=0;i<20;i++){
  const v=-74+i*9.85;
  for(const u of [-128,-91])if(reserve('western-tree',[u,v],3.7,3.7))tree(u,v,4.2+i%4*.52,i);
 }
 // The second playing field belongs to the neighbouring block across the lane.
 pad(-3,-195,229,159,'#b5b19b',.068,'courtyard');
 const oval=(radius)=>Array.from({length:72},(_,i)=>{
  const a=i*Math.PI/36;return [73+radius*Math.cos(a),-209+(Math.sin(a)>=0?34:-34)+radius*Math.sin(a)];
 });
 if(reserve('north-ground',[73,-209],67,135)){
  surfaces.polygon(oval(32),'#ac6651',.155,'rubber');
  surfaces.polygon(oval(24.8),'#63854c',.178,'turf');
  for(const inset of [1,2.4,3.8,5.2,6.6]){
   const q=oval(32-inset);q.forEach((p,i)=>s.line('#e4cbb3',p,q[(i+1)%q.length],.082,.017,.187));
  }
  for(const side of [-1,1]){
   s.line('#e9e2c7',[73+side*18,-257],[73+side*18,-161],.11,.019,.193);
   s.line('#e9e2c7',[55,-209+side*48],[91,-209+side*48],.11,.019,.193);
  }
  s.line('#e9e2c7',[55,-209],[91,-209],.11,.019,.193);
 }
 for(const [u,v,w,d] of [[-88,-246,36,28],[-92,-151,32,43],[-46,-154,30,14],[5,-155,26,14]]){
  pad(u,v,w,d,'#748757',.14);
  for(let dx=-w/2+3;dx<w/2;dx+=7)tree(u+dx,v,4.9,stats.trees);
 }
 for(const side of [-1,1])for(let u=-116;u<113;u+=12){
  if(Math.abs(u+12)<7)continue;
  const v=-101-.036*u+side*6.1;
  if(reserve('north-tree',[u,v],3.8,3.8))tree(u,v,5+stats.trees%3*.57,stats.trees);
 }
 const blocks=[
  [-24,-242,85,19,3],[-22,-176,84,15,3],[43,-125,30,16,1],[84,-126,42,15,1],
  [161,133,56,11,1],[182,152,78,11,2],[166,178,64,12,1],[233,132,22,44,1],[151,206,15,31,1],
 ];
 for(const [i,[u,v,w,d,levels]] of blocks.entries()){
  if(!reserve('adjacent-building',[u,v],w+2,d+2))continue;
  s.building({id:'outer-'+i,name:i<4?'北侧相邻院楼':'东南街坊院房',neighbour:true,u,v,w,d,levels,type:'residential',heightSource:'satellite-morphology-estimate',confidence:.25,color:i<4?'#c6b8a2':'#bca991',roofColor:['#838683','#909088','#527691','#76786e','#ad6452','#a56154','#81776b','#687f85','#a9aaa0'][i]},{photoLevels:true});
  stats.roofs++;
 }
 s.root.userData.gutaoOuterPlots=stats;
}
