import {schoolClearance,schoolWorld} from './school-sites-data.js';

// The field bands and village blocks follow the aerial views. Individual parcels,
// roof profiles and garden contents are estimates, kept separate from campus roofs.
// Work east/right and south/down even though Yuebi's local +u runs north.
export function addTownSchoolVillages(s,survey,surfaces){
 if(!['ninggu','yuebi'].includes(survey.id))return;
 const ninggu=survey.id==='ninggu',angle=ninggu?0:-Math.PI/2;
 const uv=ninggu?(x,z)=>[x,z]:(x,z)=>[-z,x];
 const ring=(l,t,r,b)=>[uv(l,t),uv(r,t),uv(r,b),uv(l,b)];
 const clear=quad=>schoolClearance.clear(quad.map(p=>schoolWorld(survey,...p)));
 const stats={yards:0,sheds:0,fields:0,trees:0,lanes:0};
 let seed=ninggu?9263:4341;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
 const pick=list=>list[Math.floor(random()*list.length)];
 const paint=(l,t,r,b,col,y,kind='ground')=>surfaces.polygon(ring(l,t,r,b),col,y,kind);
 function part(kind,col,x,y,z,w,h,d){
  const [u,v]=uv(x,z);
  s.part(kind,col,u,s.ground(u,v)+y,v,w,h,d,angle);
 }
 const box=(...args)=>part('box',...args);
 function tree(x,z){
  const h=3.7+random()*2.1;
  box('#766249',x,h*.36,z,.18,h*.72,.18);
  part('foliage',pick(['#5d7547','#738354','#677d4b','#859056']),x,h*.71,z,3.1,h*.65,3.1);
  stats.trees++;
 }
 // Break paths only where a mapped road crosses the block. A rejected end
 // fragment does not erase the entire lane on the other side of the road.
 function lane(l,t,r,b,dirt=false){
  const w=r-l,d=b-t;
  if(!clear(ring(l,t,r,b))){
   if(Math.max(w,d)<4)return;
   if(w>d){lane(l,t,l+w/2,b,dirt);lane(l+w/2,t,r,b,dirt);}
   else{lane(l,t,r,t+d/2,dirt);lane(l,t+d/2,r,b,dirt);}
   return;
  }
  paint(l,t,r,b,dirt?'#bca785':'#aaa596',.139,dirt?'soil':'ground');
  if(dirt){
   for(const offset of [.24,.76]){
    if(w>d)paint(l,t+offset*d-.16,r,t+offset*d+.16,'#a58f6c',.154,'soil');
    else paint(l+offset*w-.16,t,l+offset*w+.16,b,'#a58f6c',.154,'soil');
   }
  }
  stats.lanes++;
 }
 const crops=[['#879151','#757f46'],['#727f48','#62733f'],['#a39768','#948559'],
  ['#909653','#818545'],['#89825a','#79714d'],['#718745','#637b3d'],['#aa955f','#978052']];
 function field(l,t,r,b){
  if(!clear(ring(l,t,r,b)))return;
  const [leaf,furrow]=pick(crops);
  paint(l,t,r,b,'#a2926c',.084,'soil');
  paint(l+.38,t+.55,r-.38,b-.55,leaf,.105,'field');
  // Sown strips follow the long axis of each parcel. The ridges are batched
  // ground quads instead of per-plant meshes.
  const step=1.35+random()*.65;
  if(b-t>r-l){
   for(let x=l+1.1;x<r-.85;x+=step)paint(x,t+.8,x+.32,b-.8,furrow,.123,'field');
  }else{
   for(let z=t+1.1;z<b-.85;z+=step)paint(l+.8,z,r-.8,z+.32,furrow,.123,'field');
  }
  stats.fields++;
 }
 function plots(l,t,r,b,span){
  const n=Math.max(1,Math.round((r-l)/span)),pitch=(r-l)/n;
  let start=l;
  for(let i=1;i<=n;i++){
   const end=i===n?r:l+pitch*(i+random()*.47-.235);
   if(i%5===0&&i<n){field(start,t,end-2.6,b);lane(end-2.6,t,end,b,true);}
   else field(start,t,end,b);
   start=end;
  }
 }
 function yard(l,t,r,b,shed){
  if(!clear(ring(l,t,r,b)))return;
  const w=r-l,d=b-t,cx=(l+r)/2,front=t+Math.min(d*.48,7+random()*3);
  const h=(shed?4.2:3.1)+random()*.8,roof=shed?pick(['#5a7787','#6b899f','#8c9188','#ac6960']):pick(['#737670','#636761','#878478','#696865','#85847b','#767c78']);
  const wall=pick(['#b0a793','#b4aea2','#baafa0','#a79b88','#bdad95']);
  paint(l,t,r,b,pick(['#bfb09b','#b5a78e','#aba18d']),.067,'courtyard');
  box(wall,cx,.1+h/2,(t+front)/2,w-1.3,h,front-t-.85);
  part('roof',roof,cx,h+.09,(t+front)/2,w-.45,shed?.75:1.22,front-t-.15);
  if(!shed)box('#626560',cx,h+1.31,(t+front)/2,w-.35,.16,.22);
  box(shed?'#707774':'#754f40',cx,1.29,front-.37,shed?4.1:1.56,2.4,.15);
  for(const side of [-1,1]){
   const x=cx+side*w*.295;
   box('#555f5b',x,1.91,front-.38,w*.19,1.37,.15);
   box('#c2bdaa',x,1.91,front-.29,.08,1.37,.06);
   box('#938c7e',cx+side*(w/2-.24),1.04,(front+b)/2,.32,1.91,b-front);
  }
  // Offset courtyard gate leaves a walk through to the south alley.
  const gate=cx+w*.21;
  for(const [a,q] of [[l+.1,gate-1.6],[gate+1.6,r-.1]])box('#988e7a',(a+q)/2,1.04,b-.21,q-a,1.91,.3);
  for(const x of [gate-1.64,gate+1.64])box('#8e8170',x,1.37,b-.48,.42,2.58,.56);
  box(roof,gate,2.75,b-.7,4.05,.2,1.34);
  if(!shed&&d>17&&random()<.62){
   const sw=Math.min(4.3,w*.26),sd=(b-front)*.61,sz=front+1.1+sd/2;
   box(wall,l+sw/2+.73,1.56,sz,sw,2.94,sd);
   box(pick(['#7c898b','#87897e','#627e95']),l+sw/2+.73,3.1,sz,sw+.36,.16,sd+.45);
  }else if(random()<.6){
   field(l+1,front+1,l+w*.35,b-1.1);
  }
  if(random()<.36)tree(r-2.4,front+(b-front)*.48);
  if(shed)stats.sheds++;else stats.yards++;
 }
 function village(l,t,r,b,cols,rows,industrial=false){
  const dx=(r-l)/cols,dz=(b-t)/rows;
  // Shared cross-lanes, with narrower rear yards set back at irregular intervals.
  const xs=Array.from({length:cols+1},(_,i)=>l+dx*(i+(i&&i<cols?(random()-.5)*.23:0)));
  for(let i=0;i<rows;i++){
   const top=t+dz*i,end=t+dz*(i+1),bottom=end-(i%3===1?4.4:2.85);
   lane(l,bottom,r,end);
   for(let j=0;j<cols;j++){
    const a=xs[j],x=xs[j+1],sideLane=j%3===0;
    if(sideLane)lane(a,top,a+3.1,bottom);
    const left=a+(sideLane?3.1:0);
    if(random()<(industrial?.21:.056))field(left,top,x,bottom);
    else yard(left,top,x,bottom,random()<(industrial?.47:.065));
   }
  }
 }
 if(ninggu){
  // Long fields behind the school, split at the continuation of 028乡道.
  for(const [l,r] of [[-360,-125],[-115,143],[146,360]]){
   plots(l,-275,r,-166,23);lane(l,-166,r,-163,true);plots(l,-163,r,-73,26);
  }
  lane(143,-275,146,-73,true);
  lane(145,-73,148,47,true);plots(148,-73,360,-43,45);
  lane(148,-43,360,-40,true);plots(148,-40,360,47,35);
  plots(-350,-72,-133,-22,29);village(-350,-22,-133,54,8,3,true);
  // Low rear wings between the eastern school wall and the shop row.
  village(18,50,131,69,7,1,true);
  village(151,66,317,78,9,1,true);
  village(-335,104,-190,180,7,3);
  village(-52,134,21,179,4,2);
  village(147,143,300,182,7,2,true);
  plots(-350,185,-125,280,34);plots(149,185,350,280,34);
  // Tree-lined open yard across the provincial road. Its separate campus
  // remains outside the Ninggu Junior School parcel.
  paint(24,132,142,246,'#aaa68e',.08,'courtyard');
  lane(77,130,85,246);lane(24,177,142,182);
  for(const x of [36,127]){
   for(const z of [154,209]){
    box('#c8b7a1',x,4.08,z,17,8,38);box('#657b80',x,8.19,z,17.4,.25,38.4);
    for(const side of [-1,1])for(let dz=-15;dz<=15;dz+=3.75)for(const y of [2.4,6.1])
     box('#53696b',x+8.54*side,y,z+dz,.1,1.68,2.15);
   }
  }
  for(const x of [55,72,90,107])for(let z=144;z<229;z+=9)if(Math.abs(z-180)>5)tree(x,z);
  for(const x of [63,99])for(const z of [157,204]){
   paint(x-6,z-15,x+6,z+16,'#7e905e',.132,'ground');
   for(let i=0;i<8;i++)part('foliage','#667e4f',x+4*(i%2?1:-1),.65,z-11+3*i,2.1,1.08,2.1);
  }
 }else{
  // Yuebi: farmland gives way to a tight network of low walled compounds.
  // Leave the east-west village road (local u=-65) and the main bend free.
  plots(-320,-210,-108,-161,27);lane(-320,-161,-108,-158,true);
  plots(-320,-158,-108,-86,40);village(-320,-86,-156,60,8,6);
  plots(-156,-86,-108,-76,20);
  village(-320,70,-108,198,10,5);village(-108,-210,28,-80,5,5,true);
  village(-108,78,28,198,6,5);village(90,-210,250,49,8,10);
  // The county road bends southeast just past the T junction. Set back
  // the yards on each side and leave a gap for the village cross street.
  village(91,50,254,201,8,6);
  village(29,79,90,198,3,5,true);
  plots(256,-210,350,199,28);
 }
 s.root.userData.townVillage=stats;
 return stats;
}
