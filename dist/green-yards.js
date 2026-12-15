import {greenAmenity} from './green-east.js';
import {greenGateWorld} from './green-estate.js';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {addParkedScooters} from './street-scooters.js';

// All distances in the green image's local axes, measured from the gate.
const at=greenGateWorld,yaw=.17,cs=Math.cos(yaw),sn=Math.sin(yaw),[ox,oz]=at(0,0);
const local=([x,z])=>[(x-ox)*cs-(z-oz)*sn,(x-ox)*sn+(z-oz)*cs];
const ring=(u,v,w,d)=>clearanceRect(...at(u,v),w,d,yaw);
const view=([x,y,z])=>{const [u,v]=at(x,z);return [u,y,v];};
export const greenWestStops=[
 ["首排背面与第二排",[-84.89,81.24,-35.14],[-85.31,1.14,-38.45]],
 ["院内向西",[-13.02,2.12,-39.74],[-99.17,1.67,-39.22]],
 ["东侧入口",[-19.93,2.02,-39.86],[-19.93,1.77,-45.46]],
 ["地面与树篱",[-34.27,2.13,-39.81],[-43.57,0.94,-35.64]],
 ["西行小径",[-89.15,1.99,-33.87],[-120.56,1.42,-34.01]],
 ["首排背墙与分类桶",[-57.081,2.029,-39.89],[-60.857,1.126,-35.94]],
 ["第二排靠西",[-149.36,2.01,-39.62],[-108.4,1.68,-40.83]],
 ["第三排门前",[-31.17,2.08,-68.56],[-75,1.73,-69.33]],
 ["第三排夜间",[-113.26,2.11,-68.59],[-116.18,2.72,-81.68]],
 ["第三排花园",[-140.29,2.35,-68.79],[-132.91,1.42,-74.03]],
 ["车棚与树阵",[-66.02,2.01,-68.77],[-70.94,1.73,-75.32]],
 ["第四排院路",[-146.56,2.21,-111.79],[-108.19,1.68,-111.95]],
 ["第四排绿带",[-131.35,2.12,-111.86],[-134.3,1.17,-105.63]],
 ["第五排门前",[-151.12,2.04,-154.03],[-152.87,2.38,-161.92]],
 ["第五排活动角",[-144.28,1.97,-151.03],[-146.71,0.956,-147.4]],
 ["第六排院路",[-190.4,2.04,-195.26],[-116.18,1.49,-195.37]],
 ["第七排住宅",[-171.21,2.02,-232.06],[-177.03,2.06,-239.15]],
 ["第八排西端",[-212.32,2.1,-271.31],[-161,1.57,-270.66]],
 ["北院夜景",[-151.19,2.18,-271.47],[-164.12,2.15,-278.57]],
 ["西院南北楼排",[-146.37,187.85,-154.02],[-146.45,3.15,-156.03]]
].map(([title,eye,target],i)=>({name:'绿色都城西院 · '+title,id:'green-west-'+i,eye:view(eye),target:view(target),
 keywords:'绿色都城 西侧 住宅楼 门前 小路 绿地 '+title,address:'上西关街以北 · 由南向北数楼排，非实际楼号。分户、绿地和车棚为估绘'}));

// Use the traced roof edges for each yard. Retain the longitudinal strips
// from the existing survey where visible. The three other lanes are inferred.
export function greenWestPlan(buildings){
 return planRows(buildings,2,[-39.81,-68.63,-111.81,-154.11,-195.48,-232.08,-271.32]);
}
export function greenEastPlan(buildings){
 // In front of the southern row the existing gate paving extends to -13.86.
 return planRows(buildings,9,[-16.21,-68.11,-111.33,-146.18,-194.38,-231.56,-270.4,-311.72,-349.77]);
}
export function greenMiddlePlan(buildings){
 return planRows(buildings,18,[-111.6,-153.7,-195.12,-226.57,-263.47,-301.23,-340.61]);
}
function planRows(buildings,first,lanes){
 const rows=buildings.filter(p=>p.zone==='绿色都城');
 return lanes.map((lane,i)=>{
  const number=i+first,block=rows.find(p=>p.id==='xiguan-roof-'+number);
  // The centre courts also face the ends of offset western rows.
  // Clear both rear walls wherever a footway passes the gap.
  const across=number===18?[3]:number===19?[4,18]:number===21?[6,20]:[number-1];
  const [x,z]=local([block.x,block.z]),back=number===9?-13.86:Math.min(...across.map(n=>{
   const p=rows.find(b=>b.id==='xiguan-roof-'+n);
   return local([p.x,p.z])[1]-p.d/2;
  }));
  const front=z+block.d/2,width=block.w,left=x-width/2,right=x+width/2;
  const n=Math.round(width/13),span=width/n;
  const doors=Array.from({length:n},(_,j)=>left+(j+.5)*span);
  return {number,id:block.id,x,left,right,front,back,lane,width,doors,span,
   ring:ring(x,(front+back)/2,width-.088,back-front-.069)};
 });
}

function builders(site,world=at,angle=yaw){
 const xyz=(u,y,v)=>{const [x,z]=world(u,v);return [x,y+site.ground(x,z),z];};
 const box=(col,u,y,v,w,h,d,turn=0,tilt=0)=>site.box(col,...xyz(u,y,v),w,h,d,angle+turn,tilt);
 const part=(kind,col,u,y,v,w,h,d)=>site.part(kind,col,...xyz(u,y,v),w,h,d,angle);
 const glass=(col,u,y,v,w,h,d)=>site.glass(col,...xyz(u,y,v),w,h,d,angle);
 return {box,part,glass};
}

const trim='#d5d1bc',stone='#aaa99c',metal='#576159',rail='#465556';
const walls=['#b6b29e','#b8b5a4','#c5b8a3','#a8ac9d'];
const frames=['#425e55','#385660','#695a4a'];
export function faceGreenRow(site,b,row){
 const {front:v,span,doors,number}=row,{box,glass,part}=builders(site,row.world,b.angle);
 const H=b.h/b.floors;
 for(const [i,u] of doors.entries()){
  const paint=walls[(Math.floor(i/3)+number)%4],frame=frames[number%3];
  box(paint,u,b.base+b.h/2,v+.025,span-.019,b.h,.074);
  box('#777a70',u,.638,v+.086,span-.017,.915,.113);
  // Three shallow steps and an intercom outside each closed stairwell.
  for(let j=0;j<3;j++)box(j===2?'#aaac9f':'#bdb9ac',u,.279+j*.072,v+.965-j*.156,2.696,.136,1.556-j*.314);
  // On the oblique row, keep the collision boxes of the door backing
  // inside the edge of the steps.
  const pieces=row.world?5:1;
  for(let j=0;j<pieces;j++)box(frame,u+(j-(pieces-1)/2)*2.533/pieces,1.623,v+.156,2.533/pieces,2.532,.196);
  for(const k of [-1,1]){
   box('#434d49',u+k*.453,1.542,v+.277,.858,2.042,.077);
   glass('#496268',u+k*.453,1.824,v+.336,.698,1.106,.059);
   box(metal,u+k*.453,1.894,v+.381,.034,1.063,.046);
   box('#979e99',u+k*.109,1.554,v+.409,.049,.392,.045);
   box(trim,u+k*1.347,1.627,v+.25,.216,2.862,.461);
  }
  glass('#d4b87e',u,2.731,v+.291,1.803,.186,.048);
  box(stone,u,3.043,v+.839,3.733,.178,1.761);
  box(frame,u,3.117,v+1.711,3.836,.109,.096);
  glass('#ebd5ae',u,2.932,v+1.209,.687,.048,.171);
  box('#1f322f',u+1.086,1.658,v+.309,.179,.363,.096);
  for(let j=0;j<3;j++)box('#9fa694',u+1.084,1.567+j*.066,v+.371,.117,.026,.016);
  box('#477792',u-1.346,2.328,v+.495,.339,.206,.039);
  for(let j=0;j<3;j++)box('#ede5ca',u-1.419+j*.068,2.33,v+.52,.028,.097,.016);
  for(const side of [-1,1]){
   const dx=u+side*span*.304;
   for(let level=0;level<b.floors;level++){
    const base=b.base+level*H,balcony=level>0&&side===(i%2?-1:1);
    const z=v+(balcony?.906:.177),w=balcony?3.529:2.586,y=base+1.805;
    box(trim,dx,y,z-.075,w+.163,1.794,.237);
    glass('#62777a',dx,y,z+.082,w,1.653,.092);
    box('#bcbfb4',dx,y+.315,z+.156,w,.061,.053);
    box('#c8c7b7',dx,y,z+.156,.064,1.669,.058);
    if(balcony){
     box(paint,dx,base+.566,v+.48,3.806,.891,.996);
     box(trim,dx,base+.28,v+.553,3.987,.163,1.171);
     for(const k of [-1,1]){
      box(trim,dx+k*1.823,y,v+.546,.166,1.877,.955);
      box('#bebeb1',dx+k*.877,y,z+.158,.051,1.668,.056);
     }
     if((level+number+i)%4===1){
      box(rail,dx,y+.276,v+1.46,2.8,.042,.043);
      for(const k of [-1,1]){
       box(rail,dx+k*1.276,y+.276,v+1.232,.047,.046,.493);
       box(k===1?'#87969b':'#ae8067',dx+k*.546,y-.11,v+1.463,.919,.811,.052);
      }
     }
    }else if(level===0){
     for(let j=-4;j<=4;j++)box(rail,dx+j*.287,y,v+.496,.029,1.8,.03);
     for(const k of [-1,1])box(rail,dx,y+k*.886,v+.36,2.771,.048,.316);
    }else if((level+i)%3!==1){
     const ac=dx-side*1.397;
     box('#d7d3bb',ac,base+.736,v+.371,.807,.511,.546);
     for(let j=0;j<4;j++)box('#90948b',ac,base+.608+j*.084,v+.662,.681,.037,.023);
    }
   }
  }
  for(let level=1;level<b.floors;level++){
   const y=b.base+level*H;
   box(trim,u,y+.194,v+.139,span,.165,.184);
   box(frame,u,y+1.556,v+.094,1.976,2.513,.184);
   glass('#698085',u,y+1.546,v+.219,1.602,1.942,.075);
   box(trim,u,y+1.349,v+.281,1.611,.058,.061);
   box(trim,u,y+1.551,v+.281,.057,1.971,.061);
  }
  const pipe=u+span/2-.167;
  part('stem','#9a9d93',pipe,9.797,v+.252,.132,18.865,.134);
  for(let j=0;j<6;j++)box('#697267',pipe,1.241+j*H,v+.227,.188,.053,.241);
  box('#747c77',pipe,.394,v+.368,.159,.127,.373);
 }
}

export function addGreenYards(site,rows,paving){
 const {box,glass,part}=builders(site),bikes=[],facilities=[],pads=[];
 const pad=(x,z,w,d,tone,y,kind='pavers')=>{
  const r=ring(x,z,w,d),mesh=site.surface(r,tone,y,kind);
  mesh.userData.walkableStairs=true;mesh.name='绿色都城 · 楼间院路';pads.push(r);
 };
 const place=(kind,x,z,w,d)=>{
  const r=ring(x,z,w,d);
  if(paving.some(q=>clearancePolygonsOverlap(q,r))||facilities.some(f=>clearancePolygonsOverlap(f.ring,r)))return false;
  facilities.push({kind,x,z,ring:r});return true;
 };
 function garden(x,z,w,d,i){
  box('#627442',x,.289,z,w,.141,d);
  for(const k of [-1,1]){
   box('#9c9d8e',x+k*w*.5,.341,z,.117,.212,d+.126);
   for(let j=0;j<6;j++)box(j%3===1?'#b1b1a1':stone,x+w*((j+.5)/6-.5),.34,z+k*d*.5,w/6-.018,.218,.103);
   for(let j=-3;j<=3;j++){
    const u=x+j*w/8,v=z+k*(d*.5-.412);
    part('foliage',(i+j)%2?'#526442':'#6b8048',u,.576,v,w*.163,.553,.762);
    if((i+j)%4===2)part('globe',k===1?'#bf8060':'#e8bb76',u+.186,.824,v,.176,.176,.16);
   }
  }
  const [u,v]=at(x,z);
  site.trees.tree({x:u,z:v,base:.361,height:4.861+i%4*.649,crown:3.469+i%3*.351},i*3743);
  part('stem','#d9d6c8',x,.786,z,.542,.911,.542);
 }
 function shed(x,z,i){
  for(const k of [-1,1]){
   for(const side of [-1,1])box(rail,x+k*2.991,1.494,z+side*1.227,.102,2.576,.104);
   box(rail,x,2.716,z+k*1.224,6.299,.128,.118);
   for(let j=-5;j<=5;j++)box(i%2?'#758d89':'#768888',x+j*.585,2.956,z+k*.746,.575,.087,1.531,0,k*.156);
   box('#c7cebf',x,2.833,z+k*1.502,6.447,.135,.081);
  }
  box(rail,x,3.094,z,6.508,.111,.141);
  glass('#d7ddce',x,2.793,z,1.31,.062,.15);
  for(let k=-2;k<=2;k++){
   const [u,v]=at(x+k*1.075,z+Math.sin(k)*.093);
   bikes.push({u,v,angle:yaw+Math.PI+.043*k,detail:true,side:'绿色都城',cover:k===1?'#825652':k===-1?'#596079':null});
   box('#d8d6bc',x+k*1.075,.241,z,.059,.02,2.306);
  }
 }
 function table(x,z){
  part('stem','#848577',x,.594,z,.41,.73,.41);
  box('#b5b098',x,.994,z,1.004,.119,1.077);
  for(let i=-4;i<=4;i++){
   box('#716859',x+i*.094,1.061,z,.011,.009,.872);
   box('#716859',x,1.062,z+i*.109,.76,.01,.011);
  }
  for(const k of [-1,1]){
   for(const t of [-1,1])part('stem','#969384',x+k*1.092,.476,z+t*.412,.427,.491,.427);
   box('#b0a78e',x+k*1.092,.733,z,.446,.097,1.29);
  }
 }
 function station(x,z){
  box(rail,x-.845,2.479,z,.09,4.527,.092);
  box(rail,x-.572,4.722,z,.686,.088,.112);
  glass('#e8d6ac',x-.363,4.638,z,.48,.081,.327);
  for(const k of [-1,1]){
   const u=x+.151+k*.321;
   box(k<0?'#225d79':rail,u,.758,z,.579,1.058,.561);
   for(const side of [-1,1]){
    box('#202c2c',u,1.149,z+side*.291,.45,.149,.033);
    box('#d8ddd3',u,.804,z+side*.291,.257,.093,.022);
   }
  }
  box('#777d75',x+.151,1.351,z,1.37,.135,.727);
 }
 for(const row of rows){
  const {x,left,right,width,front,back,lane,span,doors,number}=row;
  pad(x,(front+back)/2,width-.088,back-front-.069,'#aaa69a',.221);
  pad(x,lane,width-.091,4.055,'#838786',.236,'asphalt');
  pad(x,back-1.298,width-.094,2.419,'#9b9282',.232);
  for(const side of [-1,1]){
   for(let j=0;j<doors.length;j++){
    box('#d0cdbb',doors[j],.248,lane+side*1.962,span-.261,.013,.062);
   }
  }
  // Never use a planter to close a landing. Cross the row at the centres
  // of the entrances, with a continuous walk along both building lines.
  const verges=[[front+3.45,lane-2.463],[lane+2.445,back-2.601]];
  // Two deeper courts can fit a second strip of greenery and a walk.
  const wide=verges.find(([lo,hi])=>hi-lo>11);
  if(wide){
   const centre=(wide[0]+wide[1])/2;
   verges.push([centre+1.552,wide[1]]);
   wide[1]=centre-1.552;
   pad(x,centre,width-.131,2.938,'#9b8873',.237);
  }
  let roofed=false;
  for(const [i,u] of doors.entries()){
   pad(u,(front+lane-2.071)/2,2.863,lane-front-2.197,'#b3aa9b',.233);
   if(i%2===0){
    box('#545d57',u+.916,.254,lane+1.684,.827,.027,.314);
    for(let k=-5;k<=5;k++)box('#82877e',u+.916+k*.069,.277,lane+1.684,.032,.026,.299);
   }
   if(i===0)continue;
   const mid=u-span/2;
   for(const [j,[lo,hi]] of verges.entries()){
    if(hi-lo<1.632)continue;
    const seed=number*19+i+j*7,v=(hi+lo)/2,d=Math.min(4.066,hi-lo-.09);
    if(wide&&j===2&&i%3!==0&&place('amenity',mid,v,6.559,3.678)){
     const kind=i%2?'pergola':'exercise';
     facilities[facilities.length-1].kind=kind;
     pad(mid,v,6.502,3.654,'#948979',.232);
     greenAmenity(site,{box,glass,part},kind,mid,v);
    }else if(!roofed&&hi-lo>3.27&&(i===Math.round(doors.length*.72)||i>=doors.length-2)&&place('shed',mid,v,6.601,3.124)){
     shed(mid,v,seed);roofed=true;
    }else if(hi-lo>=3.07&&(i+number+j)%5===0&&place('chess',mid,v,4.382,2.947)){
     pad(mid,v,4.38,2.935,'#a28772',.24);
     table(mid,v);
    }else{
     const w=span*.566;
     if(place('garden',mid,v,w+.211,d+.189))garden(mid,v,w,d,seed);
    }
    if(i%3===1&&(j===1||back-lane<6.7)&&place('bins',mid+4.649,v,2.034,.933))station(mid+4.649,v);
   }
  }
 }
 const {meshes}=addParkedScooters(site.root,bikes,(x,z)=>site.ground(x,z)+.222);
 for(const mesh of meshes){mesh.name='绿色都城楼间 · '+mesh.name;mesh.computeBoundingSphere();}
 return {rows,facilities,pads,bikes};
}
