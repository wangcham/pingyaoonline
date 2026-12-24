import {liugenGardenPoint} from './liugen-garden.js';
import {clearanceRect} from './road-clearance.js';
import {addKerbsideCars} from './kerbside-cars.js';

const [x0,z0]=liugenGardenPoint(0,0);
export function liugenRowFrame(yaw){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 return {yaw,world:(u,v)=>[x0+c*u+s*v,z0-s*u+c*v],
  local:([x,z])=>[c*(x-x0)-s*(z-z0),s*(x-x0)+c*(z-z0)]};
}
const westFrame=liugenRowFrame(.18),{yaw,local}=westFrame;
export const liugenWestPoint=westFrame.world;
export const liugenWestStops=[
 ["花园西三排",[-107,122,-12],[-108,0,-18]],
 ["西巷东望",[-177.8,2.14,2.45],[-61,2.27,1]],
 ["中排单元门",[-96.04,2.18,-3.39],[-96.08,1.99,-9.71]],
 ["门口信箱",[-94.53,2.25,-6.43],[-96.49,1.63,-9.45]],
 ["中排山墙",[-105.66,2.11,-2.76],[-101.4,4.37,-17.76]],
 ["主巷北望",[-105.49,2.18,39.62],[-105.48,2.03,-47.12]],
 ["楼前树带",[-67.5,15.4,4.43],[-68.3,0,-6.91]],
 ["北排西楼",[-154.91,2.22,-36.47],[-160.69,5.47,-51.98]],
 ["中巷夜景",[-41.03,2.21,0.38],[-146.48,2.62,2.1]],
 ["南排回望",[-44.67,2.26,41.74],[-83.6,3.51,35.8]],
 ["南排楼下",[-151.37,2.19,42.14],[-159.55,2.17,30.04]],
 ["南侧绿地",[-80.42,21.5,45.21],[-80.54,0.01,36.53]],
 ["北排东巷",[-42.63,2.23,-41.45],[-176.07,2.41,-35.58]],
 ["北侧窗下",[-135.19,2.14,-75.88],[-148.27,2.72,-68.77]],
 ["车棚与长椅",[-148.13,2.17,-37.19],[-143.11,1.62,-43.53]],
 ["晨练园西口",[-29.1,2.18,0.39],[-87,2,1.54]],
 ["北巷西口",[-181.34,2.29,-35.21],[-109.74,2.16,-38.5]],
 ["楼间斜俯瞰",[-198.53,60.73,43.68],[-104.97,1.14,-18.25]],
 ["南排门灯",[-96.76,2.14,37.26],[-96.74,1.81,30.04]],
 ["花园望西楼",[-15,59.73,2.2],[-89.39,0.5,-10.3]]
].map(([title,eye,target],i)=>{
 const world=([u,y,v])=>{const [x,z]=liugenWestPoint(u,v);return [x,y,z];};
 return {name:'柳根花园 · '+title,eye:world(eye),target:world(target),id:'liugen-west-'+i,
  keywords:'柳根花园 西侧 楼间路 单元门 花坛 车棚 '+title,address:'花园西侧三排住宅 · 依照屋顶轮廓和巷道定位，立面、单元划分和院内设施为估绘'};
});

// The three pairs of parallel five-storey roofs immediately west of the circle.
export function isLiugenWestRow(b){
 const [x,z]=local([b.x,b.z]);
 return b.frame==='garden'&&b.type==='residential'&&b.angle===yaw&&x>-160&&x<-50&&z>-65&&z<25;
}
export function insideLiugenWest(ring){
 return ring.some(p=>{
  const [u,v]=local(p);
  return u>-194&&u<-32&&v>-78&&v<45;
 });
}

export function createLiugenRowKit(site,ground,distant,frame=westFrame){
 const {world,local,yaw}=frame;
 const toSite=(u,v)=>site.local(world(u,v));
 const xyz=(u,y,v)=>{const [a,b]=toSite(u,v);return [a,site.ground(a,b)+y,b];};
 const part=(k,t,u,y,v,w,h,d,a=0,pitch=0)=>site.part(k,t,...xyz(u,y,v),w,h,d,yaw+a,pitch);
 const box=(t,u,y,v,w,h,d,a=0,pitch=0)=>part('box',t,u,y,v,w,h,d,a,pitch);
 const glass=(t,u,y,v,w,h,d)=>site.glass(t,...xyz(u,y,v),w,h,d,yaw);
 const slab=(u,v,w,d,t,y=.324,kind='paving',a=0)=>ground.polygon(clearanceRect(...toSite(u,v),w,d,yaw+a),t,y,kind);
 const rows=[],fixtures=[],cars=[],roads=[],walks=[];
 const record=(kind,u,v,w,d)=>fixtures.push({kind,u,v,ring:clearanceRect(...world(u,v),w,d,yaw)});
 const stone='#9a9a8e',cream='#d3cdbb',iron='#374d50',wood='#87573c',rust='#954b39',teal='#406669';
 // Follow the long east-west approaches. A short north-south link stays
 // between gables where the wider overview trace wanders into a building.
 function road(u,v,x,z,w,level){
  const a=-Math.atan2(z-v,x-u),len=Math.hypot(x-u,z-v);
  const at=(k,y,d,t,kind)=>slab((u+x)/2+k*Math.sin(a),(v+z)/2+k*Math.cos(a),len+.28,d,t,y,kind,a);
  roads.push({u,v,x,z,w,ring:clearanceRect(...world((u+x)/2,(v+z)/2),len,w,yaw+a)});
  at(0,level,w,'#757b79','asphalt');
  for(const side of [-1,1])at(side*(w/2-.108),level+.005,.092,'#bcb9a7','paving');
 }
 function tree(u,v,i){
  const [x,z]=toSite(u,v),height=5.5+i%4*.66,crown=3.76+i%3*.365;
  site.trees.tree({x,z,height,crown,base:.426},2987+i*131);
  part('stem','#dbd7cb',u,1.026,v,.48,1.157,.48);
  distant.part('stem','#796553',...xyz(u,2.04,v),.286,3.82,.286);
  distant.part('foliage','#627d48',...xyz(u,height*.79,v),crown,height*.686,crown);
 }
 function bed(u,v,w,d,i,tall=true){
  record('garden',u,v,w,d);
  slab(u,v,w,d,i%3?'#6a8345':'#7b9054',.405,'ground');
  for(const side of [-1,1]){
   box(stone,u,.422,v+side*(d/2-.076),w,.206,.15);
   box(stone,u+side*(w/2-.074),.423,v,.146,.21,d-.29);
  }
  if(tall)tree(u+.13,v,i);
  const n=Math.floor((w-.64)/1.01);
  for(let j=0;j<n;j++){
   const x=u+(j-(n-1)*.5)*1.01;
   if(tall&&Math.abs(x-u)<.86)continue;
   const z=v+.21*Math.sin(i+j),h=.63+(i+j)%4*.107;
   part('foliage',(i+j)%3?'#526f40':'#779049',x,.436+h*.435,z,1.24,h,Math.min(1.37,d-.5));
   if((i+j)%3===0)for(const k of [-1,0,1]){
    part('globe',['#ce675a','#e4a768','#c087a4'][i%3],x+k*.211,.38+h-k*k*.062,z+.174*k*k,.226,.226,.226);
   }
  }
 }
 function seat(u,v){
  record('seat',u,v,2.472,.784);
  for(const k of [-1,1]){
   box(iron,u+k*.87,.607,v,.116,.527,.566);
   box(iron,u+k*.87,1.072,v-.262,.113,.753,.09);
  }
  for(let i=0;i<5;i++)box(wood,u,.848,v+(i-2)*.119,2.341,.067,.108);
  for(let i=0;i<3;i++)box(wood,u,1.066+i*.148,v-.279,2.336,.122,.079);
 }
 function lamp(u,v){
  record('light',u,v,.64,.66);
  part('stem',iron,u,2.54,v,.132,4.423,.133);
  part('stem','#516869',u,.752,v,.273,.844,.273);
  box(iron,u,4.756,v,.486,.108,.481);
  site.lampGlass('#f3d7a1',...xyz(u,5.017,v),.375,.429,.386,yaw);
  part('roof',iron,u,5.24,v,.648,.216,.657);
 }
 function bin(u,v){
  record('bins',u,v,1.67,.87);
  for(const k of [-1,1]){
   const x=u+.36*k;
   box(k===1?'#366759':'#315f78',x,.95,v,.668,1.1,.628);
   box(iron,u+.763*k,1.04,v,.074,1.42,.664);
   for(const t of [-1,1]){
    box('#213632',x,1.282,v+t*.321,.485,.165,.041);
    for(let j=-1;j<=1;j++)box(cream,x+.089*j,.927,v+t*.326,.064,.145,.029);
   }
  }
  box('#70786c',u,1.742,v,1.655,.124,.823);
 }
 function shelter(u,v,i){
  record('shelter',u,v,7.8,3.22);
  slab(u,v,7.8,3.22,'#938e80',.368);
  for(const k of [-1,1]){
   for(const t of [-1,1])box(iron,u+3.394*k,1.59,v+t*1.212,.103,2.46,.111);
   box(iron,u,2.773,v+k*1.212,7.185,.119,.099);
   box(iron,u+3.394*k,2.759,v,.134,.16,3.096);
  }
  box(i%2?'#5d7b7e':'#597170',u,2.902,v,7.751,.113,3.173);
  for(let k=-12;k<=12;k++)box('#89a19c',u+k*.31,2.975,v,.049,.064,3.161);
  for(let j=-3;j<=3;j++){
   if((i+j)%5===0)continue;
   const x=u+j*.921;
   for(const k of [-1,1]){
    part('globe','#303536',x,.634,v+k*.647,.13,.527,.53);
    box('#b8b6a9',x,.655,v+k*.647,.162,.116,.138);
   }
   const color=['#974437','#74918a','#ddc99d','#464c56'][(i+j+8)%4];
   box(color,x,.745,v-.386,.426,.448,.846);
   box('#372f2c',x,1.017,v-.342,.441,.134,.709);
   box(iron,x,.66,v+.224,.283,.115,.89);
   box(color,x,.968,v+.654,.271,.748,.22);
   box(iron,x,1.365,v+.644,.689,.072,.098);
   box(cream,x,1.276,v+.796,.21,.142,.084);
   box('#5c6768',x,1.073,v+.897,.49,.294,.35);
  }
 }
 function parked(u,v,index){
  record('parking',u,v,6.15,2.647);
  slab(u,v,6.15,2.647,'#87877c',.349,'asphalt');
  for(const k of [-1,1]){
   box('#d0cdbb',u+2.95*k,.357,v,.091,.014,2.562);
   box('#d0cdbb',u,.357,v+k*1.258,5.917,.014,.096);
  }
  const [x,z]=toSite(u,v);
  cars.push({model:['saloon','crossover','estate','hatch'][index%4],paint:['#c7c9be','#334554','#7b3633','#727c78','#d8d7ce'][index%5],
   u:x,v:z,angle:yaw+(index%2?Math.PI:0),label:'柳根花园 · 楼后停车位'});
 }
 // Framed unit doors, intercom, wall letterboxes and the projecting
 // enclosed balconies share the exact width of each surveyed building.
 function entrance(x,z,tone){
  box('#786e62',x,1.617,z+.131,3.03,2.645,.235);
  box(iron,x,1.592,z+.298,1.953,2.413,.162);
  for(const k of [-1,1]){
   box(cream,x+k*1.172,1.61,z+.264,.312,2.633,.513);
   glass('#486066',x+k*.44,1.883,z+.397,.784,1.407,.079);
   box(tone,x+.44*k,.812,z+.393,.794,.562,.064);
   box('#c3bd98',x+.118*k,1.423,z+.495,.047,.596,.087);
   for(let j=0;j<3;j++)box(iron,x+.437*k,1.45+j*.356,z+.456,.805,.051,.035);
  }
  box('#bdb29b',x,2.968,z+.691,3.653,.216,1.578);
  box(tone,x,2.951,z+1.482,3.668,.214,.118);
  site.fixtureGlass('#ffe4b1',...xyz(x,2.814,z+.9),.734,.077,.279,yaw);
  box('#858477',x,.389,z+.857,2.962,.142,1.477);
  box('#a7a190',x,.342,z+1.801,3.104,.097,.456);
  box('#414a43',x+1.167,1.72,z+.571,.244,.548,.138);
  for(let i=0;i<3;i++)box('#cfcab6',x+1.167,1.577+i*.083,z+.649,.163,.028,.019);
  box('#595d51',x-1.976,1.648,z+.207,1.111,1.238,.361);
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){
   const u=x-2.238+j*.526,y=1.203+.294*i;
   box(i%2?'#a4a899':'#909886',u,y,z+.411,.504,.27,.045);
   box('#3f453d',u,y+.048,z+.439,.31,.043,.022);
   box(cream,u-.056,y-.054,z+.443,.152,.054,.021);
  }
 }
 function facade(b,u,v,n,i){
  const z=v+b.d/2,step=b.w/n,h=b.h/b.levels,tone=[rust,teal,'#7a5a43'][i%3];
  box('#8b887a',u,.743,z+.065,b.w,1.105,.16);
  for(let k=1;k<=b.levels;k++)box('#ded4bb',u,.23+k*h,z+.109,b.w,.207,.272);
  for(let j=0;j<=n;j++){
   const x=u-b.w/2+step*j;
   box('#a7aa96',x,.23+b.h/2,z+.246,.123,b.h,.127);
   for(let k=0;k<3;k++)box('#656f66',x,1.42+k*h*2,z+.25,.192,.107,.203);
  }
  for(let j=0;j<n;j++){
   const x=u-b.w/2+step*(j+.5);
   entrance(x,z,tone);
   for(let level=0;level<b.levels;level++){
    const y=.18+level*h;
    if(level){
     box('#c2b7a1',x,y+.452,z+.486,3.63,.684,1.019);
     box('#d5cbb7',x,y+h-.141,z+.466,3.676,.183,1.034);
     for(const side of [-1,1])glass('#638085',x+side*1.715,y+1.833,z+.489,.096,2.007,.953);
     glass((level+j+i)%3?'#577579':'#778786',x,y+1.816,z+.976,3.482,2.082,.115);
     for(let k=-2;k<=2;k++)box(cream,x+.857*k,y+1.818,z+1.046,.066,2.128,.085);
     box(cream,x,y+2.212,z+1.054,3.51,.061,.083);
     box(tone,x,y+.452,z+1.019,3.43,.268,.075);
     if((level+i+j)%4===0){
      box('#984f34',x-.764,y+.921,z+1.113,.821,.24,.288);
      for(let k=-1;k<=1;k++)part('foliage','#50704a',x-.764+k*.228,y+1.113,z+1.106,.368,.372,.288);
     }
    }
    for(const side of [-1,1]){
     const a=x+side*step*.327;
     box('#e0dbc6',a,y+1.725,z+.091,2.592,1.765,.212);
     glass('#566e72',a,y+1.727,z+.224,2.369,1.601,.094);
     box('#d0d1c3',a,y+1.721,z+.315,.064,1.614,.067);
     box('#d0d1c3',a,y+2.053,z+.317,2.461,.061,.058);
     box(stone,a,y+.872,z+.202,2.689,.14,.475);
     if(!level)for(let k=-4;k<=4;k++)box(iron,a+k*.282,y+1.729,z+.371,.028,1.657,.032);
     if(level&&(level+j+side+i)%3===0){
      const w=a+side*.712;
      box('#c8c8b7',w,y+.502,z+.418,.827,.564,.508);
      for(let k=-2;k<=2;k++)box('#65716d',w,y+.51+k*.068,z+.681,.57,.034,.018);
     }
    }
   }
  }
  // Solar hot-water cylinders and inclined dark collectors on the south pitch.
  for(let j=0;j<n;j++){
   if((i+j)%4===2)continue;
   const x=u-b.w/2+step*(j+.36);
   box('#354f5f',x,b.h+2.321,v+2.98,2.362,.101,1.869,0,.41);
   for(let k=-4;k<=4;k++)box('#698591',x+k*.248,b.h+2.38,v+2.98,.037,.04,1.844,0,.41);
   box('#bebfb7',x,b.h+2.812,v+2.118,2.447,.453,.45);
  }
 }
 // Narrow planting and pipe runs on the two gables facing the through lane.
 function gable(b,u,v,side,i){
  const dir=side?-1:1,wall=u+dir*b.w/2,d=b.d/2;
  const mount=(t,x,y,z,w,h,depth)=>box(t,wall+dir*x,y,v+z,w,h,depth);
  mount('#897964',.112,.658,0,.244,.695,b.d-.04);
  mount('#b49372',.168,1.012,0,.255,.091,b.d-.04);
  for(const k of [-1,1]){
   const dz=k*(d-.349),x=wall+dir*.315;
   part('stem','#777e74',x,b.h*.5+.221,v+dz,.162,b.h-.04,.162);
   for(let j=0;j<5;j++)mount('#494f46',.307,.947+j*3.04,dz,.213,.088,.213);
   mount('#696e62',.448,.523,dz,.381,.157,.173);
   slab(wall+dir*.59,v+dz,.778,.591,'#696e67',.343);
   for(let j=-2;j<=2;j++)mount('#a4a396',.626,.354,dz+.086*j,.621,.016,.044);
  }
  for(const k of [-1,1]){
   const width=d-2.518,centre=k*(width*.5+1.336);
   record('planter',wall+dir*.932,v+centre,.984,width);
   mount('#86867a',.932,.524,centre,.984,.44,width);
   mount('#b6b39f',.932,.767,centre,1.045,.082,width+.04);
   mount('#5b593f',.932,.824,centre,.825,.046,width-.196);
   const count=Math.floor(width/.68);
   for(let j=0;j<count;j++){
    const z=v+centre+(j-(count-1)*.5)*.68,x=wall+dir*.944;
    part('foliage',(i+j)%3?'#51733e':'#6c8543',x,1.027,z,.753,.612,.935);
    if(j%2===1)for(let m=-1;m<=1;m++)part('globe',k>0?'#e7b853':'#ca6955',x+dir*m*.145,1.32-.084*m*m,z+m*.141,.163,.168,.162);
   }
  }
  // Surface-mounted electrical cabinet with twin louvred doors.
  mount('#606f69',.497,1.01,0,.436,1.357,1.675);
  mount('#898d81',.488,1.74,0,.545,.125,1.78);
  for(const k of [-1,1]){
   mount('#abb2a5',.733,1.013,.414*k,.051,1.209,.787);
   for(let j=0;j<5;j++)mount('#535f56',.767,.59+.077*j,.414*k,.022,.033,.539);
   mount('#344443',.799,1.197,.164*k,.083,.217,.054);
   mount('#e3bd63',.767,1.38,.444*k,.034,.197,.212);
  }
  for(const k of [-1,1]){
   const z=v+k*(d-.576);
   part('stem',iron,wall+dir*1.029,.74,z,.147,.814,.147);
   part('stem','#e0bd61',wall+dir*1.029,1.008,z,.152,.105,.152);
  }
 }

 function connectRows(survey,buildings,lanes,westGables,furnish){
  for(const [i,{tower:t,u,v}] of buildings.map(tower=>{
   const [u,v]=local([tower.x,tower.z]);
   return {tower,u,v};
  }).sort((a,b)=>a.v-b.v).entries()){
   const n=Math.round(t.w/11.5),step=t.w/n;
   const front=v+t.d/2,back=v-t.d/2,left=u-t.w/2,lane=lanes[i];
   const row={id:t.id.slice(survey.id.length+1),u,v,front,back,doors:[]};
   rows.push(row);
   facade(t,u,v,n,i);
   gable(t,u,v,westGables.includes(i),i);
   slab(u,front+1.36,t.w+.5,2.7,'#b6b19f',.324);
   slab(u,back-1.13,t.w+.5,2.27,'#a1a597',.322);
   for(let j=0;j<n;j++){
    const x=left+step*(j+.5),key=i*23+j,mid=x+step*.5;
    const path=[x,front+2.12,x,lane];
    row.doors.push(path);walks.push(path);
    const len=lane-front-3.97;
    slab(x,front+2.02+len/2,2.676,len,'#c0baaa',.33);
    for(const k of [-1,1])slab(x+1.231*k,front+2.02+len/2,.081,len,'#878779',.335);
    furnish({i,j,n,x,step,key,mid});
   }
  }
 }
 return {toSite,xyz,part,box,glass,slab,rows,fixtures,cars,roads,walks,record,connectRows,road,bed,seat,lamp,bin,shelter,parked,facade,gable};
}

export function addLiugenWest(site,survey,ground,distant,buildings){
 const {box,slab,rows,fixtures,cars,roads,walks,road,bed,seat,lamp,bin,shelter,parked,facade,gable}=createLiugenRowKit(site,ground,distant);
 const routes=survey.lanes.filter(l=>l.frame==='overview'&&l.width===4&&l.points.length===2)
  .map(l=>l.points.map(local)).filter(([[,v]])=>v>-40&&v<45).sort((a,b)=>a[0][1]-b[0][1]);
 const axis=(i,u)=>{
  if(i<0)return -75.75;
  const [[x,z],[xx,zz]]=routes[i];
  return z+(zz-z)*(u-x)/(xx-x);
 };
 road(-194,-75.75,-33,-75.75,4.2,.342);
 for(const [i,[start,end]] of [[-194,-32],[-192,-30.6],[-188,-32]].entries()){
  road(start,axis(i,start),end,axis(i,end),4.27,.343);
 }
 road(-105.65,-77.8,-105.65,44.81,4.624,.355);
 // Cover discontinuities in the older road tiles with continuous courtyard paving.
 slab(-113,-16.44,161.5,122.24,'#a19e90',.297,'courtyard');
 for(const [i,[a,b]] of [[-192,-33],[-190,-32],[-188,-33]].entries()){
  for(let u=a+3;u<b;u+=17.56){
   if(Math.abs(u+105.65)<4)continue;
   const v=axis(i,u)+1.54;
   box('#4f5653',u,.363,v,.76,.032,.379);
   for(let j=-3;j<=3;j++)box('#93978c',u+j*.09,.384,v,.032,.015,.296);
  }
 }
 const sorted=[...buildings].sort((a,b)=>local([a.x,a.z])[1]-local([b.x,b.z])[1]);
 const pairs=[0,1,2].map(k=>sorted.slice(k*2,k*2+2).sort((a,b)=>a.x-b.x));
 for(const [i,pair] of pairs.entries())for(const [side,b] of pair.entries()){
  const [u,v]=local([b.x,b.z]),n=Math.round(b.w/11.5),step=b.w/n;
  const front=v+b.d/2,back=v-b.d/2,left=u-b.w/2;
  const row={id:b.id.slice(survey.id.length+1),u,v,front,back,doors:[]};
  rows.push(row);
  facade(b,u,v,n,2*i+side);
  gable(b,u,v,side,i);
  slab(u,front+1.352,b.w+.567,2.67,'#b5ac99',.321);
  slab(u,back-1.26,b.w+.55,2.483,'#a7a79b',.322);
  for(let j=0;j<n;j++){
   const x=left+step*(j+.5),id=i*17+side*8+j;
   const lane=axis(i,x),rear=axis(i-1,x),gap=lane-front;
   const path=[x,front+2.12,x,lane];
   row.doors.push(path);walks.push(path);
   slab(x,front+(gap-.495)/2,2.582,gap-3.882,'#b6afa1',.331);
   for(const k of [-1,1])slab(x+k*1.172,front+(gap-.495)/2,.092,gap-3.882,'#8c887b',.334);
   // A second strip between the previous lane and this north elevation.
   const rearGap=back-rear,rv=(rear+back)/2;
   if(id%3===0)parked(x,rv,id);
   else if(id%7===2&&rearGap>9.4)shelter(x,rv,id);
   else bed(x,rv,step-1.477,Math.min(3.975,rearGap-5.261),id+43,true);
   if(j===n-1)continue;
   const mid=x+step/2,distance=axis(i,mid)-front,centre=front+distance/2;
   const width=step-3.503,depth=Math.min(distance-5.43,5.412);
   if(i===0&&side===1){
    // The northern path bends towards the short east block.
    if(depth>1.61)bed(mid,centre,width,depth,id,false);
    else if(j===2)bin(mid,centre);
    else seat(mid,centre);
   }else if((j===3&&side===0)||(side===1&&j===1)){
    shelter(mid,centre,id);
   }else{
    bed(mid,centre-.661,width,depth-1.026,id);
    const edge=centre+depth/2-.313;
    if(j===0||j===n-2)bin(mid-1.769,edge);
    else seat(mid-1.63,edge);
    lamp(mid+2.164,edge);
   }
  }
 }
 const meshes=addKerbsideCars(site.root,cars,.355);
 for(const m of meshes)m.userData.liugenCar=true;
 return {rows,roads,walks,fixtures,cars};
}
