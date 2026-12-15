import {westNeighbourImage} from './west-neighbourhood-data.js';
import {clearanceRect} from './road-clearance.js';

const [ox,oz]=westNeighbourImage('garden',540,350);
export const liugenGardenPoint=(x,z)=>[ox+x,oz+z];
export const gardenWalkStops=[
 ["花园全景",[0.91,69.2,1.37],[0.18,0.23,0]],
 ["南口北望",[0.11,2.18,30.06],[0.13,1.58,-4.3]],
 ["环路东弯",[29.62,2.12,1.64],[28.07,1.43,-11.14]],
 ["晨练告示栏",[-12.36,2.18,-6.61],[-15.39,1.47,-14.53]],
 ["北面花架",[12.67,2.26,-4.92],[12.15,1.96,-13.35]],
 ["花架下面",[12.39,2.02,-11.94],[9.16,1.38,-15.37]],
 ["中央铺地",[-0.51,15.63,2.11],[0.01,0.14,0.1]],
 ["中心看西南",[-1.16,2.08,1.6],[-11.78,1.39,14.87]],
 ["西口夜景",[-29.37,2.16,-1.38],[-9.12,1.63,-4.56]],
 ["石棋桌",[12.01,2.23,8.52],[13.67,1.11,13.88]],
 ["棋盘近景",[12.92,1.95,11.64],[13.32,1.25,13.19]],
 ["靠南长椅",[0.27,2.03,20.64],[-6.52,1.25,17.36]],
 ["花带与树荫",[-11.36,2.15,26.96],[-9.74,1.15,20.44]],
 ["小径西望",[19.94,2.16,0.05],[-4.61,1.59,0.14]],
 ["环道北口",[0.13,2.07,-29.31],[9.74,1.47,-26.73]],
 ["东北向南",[21.28,2.11,-20.36],[25.18,1.39,-11.42]],
 ["晨练场接路",[-6.51,2.18,-0.17],[-10.24,1.43,-12.96]],
 ["休憩区俯瞰",[12.21,31.77,16.42],[13.65,0.47,11.43]],
 ["花架夜景",[10.77,2.17,-5.1],[12.4,1.84,-13.51]],
 ["楼间花园",[-8.68,51.16,43.57],[-3.58,0.41,-3.94]]
].map(([title,[x,y,z],[u,v,w]],i)=>({name:'柳根花园 · '+title,id:'liugen-walk-'+i,eye:[ox+x,y,oz+z],target:[ox+u,v,oz+w],
 keywords:'柳根花园 小区 晨练 花架 环路 绿地 '+title,address:'中央绿地依照图幅内环与十字路布置。树种、花架、棋桌和中心铺装为估绘'}));

// Keep the original through paths. The generic street pass previously
// placed six parking spaces, including two cars, on this pedestrian green.
export function insideGardenWalk(ring){
 return ring.some(([x,z])=>(x-ox)**2+(z-oz)**2<32.1**2);
}

export function addGardenWalk(site,survey,ground,distant){
 const [a,b]=survey.origin,cx=ox-a,cz=oz-b;
 const xyz=(x,y,z)=>[cx+x,site.ground(cx+x,cz+z)+y,cz+z];
 const part=(k,t,x,y,z,w,h,d,turn=0,pitch=0,roll=0)=>site.part(k,t,...xyz(x,y,z),w,h,d,turn,pitch,roll);
 const box=(t,x,y,z,w,h,d,turn=0,pitch=0,roll=0)=>part('box',t,x,y,z,w,h,d,turn,pitch,roll);
 const glass=(t,x,y,z,w,h,d,turn=0)=>site.glass(t,...xyz(x,y,z),w,h,d,turn);
 const items=[],trees=[],paths=[],seats=[];
 const toSite=([x,z])=>[cx+x,cz+z],toWorld=([x,z])=>liugenGardenPoint(x,z);
 const shape=(poly,t,y,kind='paving')=>ground.polygon(poly.map(toSite),t,y,kind);
 function path(poly,t,y){
  paths.push(poly.map(toWorld));shape(poly,t,y);
 }
 const slab=(x,z,w,d,t,y,angle=0)=>path(clearanceRect(x,z,w,d,angle),t,y);
 const circle=(r,count=96)=>Array.from({length:count},(_,j)=>[r*Math.cos(2*Math.PI*j/count),r*Math.sin(2*Math.PI*j/count)]);
 function item(kind,x,z,w,d,angle=0){
  items.push({kind,x,z,ring:clearanceRect(ox+x,oz+z,w,d,angle)});
 }
 const dark='#58665b',stone='#9a9a8b',cream='#c4bda7',iron='#394e4a',wood='#895b40';
 const loop=survey.lanes.find(q=>q.frame==='garden'&&q.points.length===49);
 const centreline=loop.points.slice(0,-1).map(([x,z])=>[x-ox,z-oz]);
 const boundary=k=>centreline.map(([x,z])=>{
  const f=1+k/Math.hypot(x,z);return [x*f,z*f];
 });
 function band(outer,inner,t,y){
  ground.polygon(outer.map(toSite),t,y,'paving',[inner.map(toSite)]);
 }
 // One continuous inlaid loop at the measured 48 vertices, with the
 // centre of the walk open at all four entrances.
 const edge=boundary(2.04);
 shape(edge,'#758c54',.303,'ground');
 band(edge,boundary(-2.04),'#a89e89',.314);
 band(boundary(1.116),boundary(-1.116),'#a2745d',.324);
 for(const k of [-1,1])band(boundary(k*1.186+.046),boundary(k*1.186-.046),cream,.331);
 for(const [j,[x,z]] of centreline.entries()){
  const angle=-j*Math.PI/24;
  for(const k of [-1,1]){
   const u=x+k*1.631*Math.cos(angle),v=z-k*1.631*Math.sin(angle);
   box(stone,u,.321,v,.637,.023,.082,angle);
  }
 }
 for(const [w,d] of [[63.01,3.24],[3.24,62.82]])slab(0,0,w,d,'#b9ae96',w>d?.34:.344);
 for(const k of [-1,1]){
  slab(0,k*1.429,62.86,.113,dark,.353);
  slab(k*1.429,0,.113,62.74,dark,.354);
 }
 // Preserve the diagonal approach between the western apartment blocks.
 path([[-31.76,4.01],[-16.57,1.01],[-15.64,5.69],[-30.28,8.62]],'#a19e8d',.338);
 // Open gathering space with eight sections and a square-holed coin motif.
 shape(circle(8.43),'#898778',.361);
 for(let j=0;j<24;j++){
  const t=j*Math.PI/12,sector=[];
  for(const [r,u] of [[2.74,.006],[8.09,.003],[8.09,.258],[2.74,.255]])sector.push([r*Math.cos(t+u),r*Math.sin(t+u)]);
  shape(sector,j%3?'#bbb49e':'#b59e84',.373);
 }
 band(circle(7.518),circle(7.285),'#846c57',.385);
 shape(circle(2.63),'#ab8755',.378);
 band(circle(2.39),circle(2.25),'#685d45',.387);
 slab(0,0,1.98,1.98,'#6c6253',.394);
 slab(0,0,1.54,1.54,'#ada894',.402);
 // Keep the pre-existing noticeboard and fitness equipment in the NW.
 const [gx,gz]=westNeighbourImage('garden',512,323);
 slab(gx-ox,gz-oz,11.49,8.32,'#ad9b86',.312,.18);
 slab(-12.9,-5.67,2.36,8.76,'#ab9e86',.337);
 slab(-20.77,-12.01,8.47,2.39,'#aca18f',.336);
 for(const k of [-1,1]){
  slab(12.52,k*13.27,9.16,8.98,'#a8a796',.324);
  slab(12.52,k*5.37,2.235,7.015,'#ae9d87',.331);
  slab(5.12,k*13.27,6.965,2.261,'#ae9d87',.333);
 }
 // A shaded rest area on the opposite diagonal.
 slab(-13.72,14.36,9.21,8.527,'#a3937e',.323);
 slab(-13.72,6.052,2.31,8.431,'#ada38c',.333);
 slab(-5.33,14.36,7.87,2.27,'#ada38c',.332);

 function tree(x,z,i){
  const [u,,v]=xyz(x,0,z);
  const height=5.99+i%4*.786,crown=4.422+(i%3)*.57;
  site.trees.tree({x:u,z:v,height,crown,base:.307},891+37*i);
  part('stem','#d8d5c6',x,.929,z,.569,1.192,.569);
  distant.part('stem','#79604d',...xyz(x,height*.33,z),.288,height*.65,.288);
  distant.part('foliage','#607b44',...xyz(x,height*.749,z),crown,height*.654,crown);
  trees.push(liugenGardenPoint(x,z));item('tree',x,z,1.29,1.29);
 }
 const locations=[[-22.85,-7.66],[-17.32,-17.04],[-11.98,-20.96],[-5.15,-19.13],
  [5.76,-23.98],[12.88,-20.15],[19.48,-16.85],[21.43,-10.37],[20.37,-5.39],
  [23.02,6.86],[21.22,14.04],[14.68,19.1],[8.13,22.54],[5.38,9.84],
  [-5.72,23.48],[-12.52,20.46],[-20.67,14.73],[-21.38,10.84],[-6.68,9.65]];
 locations.forEach(([x,z],i)=>tree(x,z,i));
 function hedge(r,start,end,seed){
  const span=(end-start)*Math.PI/180,n=Math.ceil(span*r/1.083);
  for(let j=0;j<n;j++){
   const t=start*Math.PI/180+span*(j+.5)/n,c=Math.cos(t),s=Math.sin(t);
   const x=c*r,z=s*r;
   item('hedge',x,z,1.198,1.19,-t);
   part('foliage',j%3?'#55763c':'#6d884d',x,.672,z,1.077,.807,1.325,-t);
   if(j%2===seed%2)for(let k=-1;k<=1;k++){
    const color=['#d78e69','#bd6861','#e6bd66','#cb8aa2'][seed%4];
    part('globe',color,x+k*.158*s,.983+(k===0?.125:0),z-k*.158*c,.224,.197,.23);
   }
   box(stone,c*(r+.619),.399,s*(r+.619),.124,.179,(r+.619)*span/n-.023,-t);
  }
 }
 for(const [i,[lo,hi]] of [[7,29],[40,79],[101,141],[149,156],[188,199],[219,258],[281,312],[323,352]].entries())hedge(26.17,lo,hi,i);
 for(const [i,[lo,hi]] of [[17,36],[57,73],[108,127],[153,162],[205,222],[237,250],[291,303],[324,343]].entries())hedge(9.57,lo,hi,i+1);
 function bench(x,z,angle=0){
  const c=Math.cos(angle),s=Math.sin(angle);
  const plank=(t,u,y,v,w,h,d)=>box(t,x+u*c+v*s,y,z-u*s+v*c,w,h,d,angle);
  item('seat',x,z,2.88,.974,angle);seats.push([x,z]);
  for(const k of [-1,1]){
   plank(iron,k*1.069,.562,0,.128,.479,.607);
   plank(iron,k*1.069,1.034,-.306,.088,.862,.089);
   plank(iron,k*1.069,.886,.254,.067,.413,.071);
   plank(wood,k*1.069,1.118,0,.131,.073,.678);
  }
  for(let j=0;j<5;j++)plank(wood,0,.812,(j-2)*.127,2.68,.083,.113);
  for(let j=0;j<3;j++)plank(j===2?'#99684a':wood,0,1.066+j*.145,-.291,2.682,.125,.086);
 }
 function light(x,z){
  item('lamp',x,z,.721,.721);
  part('stem',iron,x,2.368,z,.119,4.081,.119);
  part('stem','#5d6a63',x,.727,z,.284,.798,.284);
  box(iron,x,4.284,z,.513,.119,.515);
  glass('#f5dfa7',x,4.582,z,.399,.531,.41);
  for(const i of [-1,1])for(const j of [-1,1])box(iron,x+.205*i,4.539,z+.205*j,.033,.583,.033);
  box(iron,x,4.89,z,.635,.088,.623);
  part('roof','#4c5a51',x,4.929,z,.608,.171,.596);
 }
 function bins(x,z){
  item('bins',x,z,1.812,.849);
  for(const k of [-1,1]){
   const u=x+k*.375;
   box(k<0?'#285f73':'#466353',u,.907,z,.677,1.079,.628);
   for(const t of [-1,1]){
    box('#293537',u,1.283,z+t*.325,.487,.167,.031);
    box('#d8d9cc',u,.86,z+t*.331,.237,.168,.021);
   }
   box(iron,x+.794*k,1.04,z,.077,1.372,.622);
  }
  box('#6f7469',x,1.723,z,1.79,.13,.766);
 }
 // Two open timber trellises with vines and inward facing benches.
 function arbor(x,z,index){
  item('arbor',x,z,7.51,6.427);
  slab(x,z,7.184,6.104,'#ae9677',.345);
  const paint=index?'#765443':'#805b3d';
  for(const k of [-1,1]){
   for(const j of [-1,1]){
    const u=x+k*3.06,v=z+j*2.457;
    box(stone,u,.605,v,.574,.543,.579);
    box(cream,u,.917,v,.623,.12,.637);
    box(paint,u,2.235,v,.293,2.667,.286);
    for(const m of [-1,1])box(paint,u+m*.395,3.157,v,.993,.141,.159,0,0,.69*m);
    box(paint,u,3.443,v,1.016,.178,.451);
    for(let h=0;h<6;h++){
     const t=h*1.732+.54;
     part('foliage',h%2?'#596c3e':'#718745',u+Math.cos(t)*.224,1.217+.39*h,v+Math.sin(t)*.208,.466,.659,.475);
    }
   }
   box(paint,x,3.634,z+k*2.457,7.355,.243,.193);
   box(paint,x+k*3.06,3.626,z,.194,.185,5.926);
   bench(x+k*2.453,z,-k*Math.PI/2);
   glass('#eed1a0',x,3.457,z+k*2.449,.897,.081,.112);
  }
  for(let j=-10;j<=10;j++){
   const u=x+j*.349;
   box('#a67a56',u,3.826,z,.161,.202,6.318);
   for(const k of [-1,1]){
    if((index+j+k)%4===0)continue;
    const v=z+k*(2.474+.32*Math.cos(j));
    part('foliage',j%3?'#547241':'#6f874f',u,4.046,v,1.136,.582,1.779);
    if(j%2===0)for(let m=0;m<3;m++)
     part('globe',index?'#c7947a':'#a388ac',u+.176*m,3.816-.214*m,v+k*.527,.307-m*.046,.359,.271);
   }
  }
 }
 arbor(12.31,-13.52,0);arbor(-13.77,14.33,1);
 // Incised Chinese chess boards. Vertical grid lines break at the river.
 function table(x,z){
  item('chess',x,z,3.517,2.51);
  part('stem','#878779',x,.772,z,.59,.85,.594);
  box('#9a9886',x,1.214,z,1.402,.161,1.431);
  box('#d2bd94',x,1.311,z,1.162,.039,1.271);
  const ink='#684f38';
  for(let j=0;j<10;j++)box(ink,x,1.336,z+(j-4.5)*.119,.963,.009,.012);
  for(let i=-4;i<=4;i++){
   const u=x+.119*i;
   for(const k of [-1,1])box(ink,u,1.337,z+.2975*k,.011,.009,.486);
   if(Math.abs(i)===4)box(ink,u,1.336,z,.012,.011,.119);
  }
  for(const k of [-1,1]){
   for(const t of [-1,1]){
    box(ink,x,1.338,z+k*.4165,.336,.008,.011,t*Math.PI/4);
    part('stem','#888576',x+k*1.277,.598,z+.397*t,.339,.584,.334);
   }
   box('#b7b5a2',x+k*1.277,.875,z,.496,.134,1.393);
  }
  for(const [i,j] of [[-3,-2.5],[-1,-4.5],[2,-1.5],[0,3.5],[-4,1.5],[3,2.5]]){
   part('stem','#b78952',x+i*.119,1.366,z+j*.119,.117,.055,.117);
   part('stem',j<0?'#8e3d2d':'#433833',x+i*.119,1.395,z+j*.119,.073,.009,.073);
  }
 }
 table(13.32,13.19);table(13.32,16.546);
 for(const [x,z,t] of [[-4.28,17.64,1.571],[4.41,17.63,-1.571],[-4.48,-13.65,1.571],
  [19.65,9.21,-1.571],[21.34,-4.17,Math.PI],[-21.36,-9.66,0],[-11.62,3.59,Math.PI]])bench(x,z,t);
 for(const [x,z] of [[-3.35,-24.32],[3.4,-23.8],[24.44,-3.33],[24.26,3.52],[3.53,24.47],[-3.71,24.55],
   [-24.14,-3.53],[-16.56,7.75],[8.31,8.17],[-8.44,-7.28]])light(x,z);
 for(const [x,z] of [[-4.2,20.49],[4.45,-20.45],[20.28,4.23],[-21.26,-4.48]])bins(x,z);
 return {items,trees,paths,centreline:loop.points.slice(0,-1),seats};
}
