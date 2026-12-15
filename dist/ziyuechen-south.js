import {civicSiteSurveys,civicWorld,civicLocal} from './civic-sites-data.js';
import {clearanceRect} from './road-clearance.js';
import {addKerbsideCars} from './kerbside-cars.js';

const survey=civicSiteSurveys.find(b=>b.id==='ziyuechen');
export const ziyuechenSouthStops=[
 ["南排全景",[-0.28,124.29,58.51],[0,0.3,56]],
 ["东向横巷",[96,2.18,55.96],[-36,1.69,56.46]],
 ["健身角外",[79.19,2.14,55.23],[85.23,1.57,47.92]],
 ["十二号楼前",[62.11,2.25,56.14],[65.21,1.78,62.57]],
 ["树池与长椅",[57.77,2.04,55.92],[41.88,1.67,50.13]],
 ["中段望西",[27.16,2.22,56.07],[-69.73,1.94,56.48]],
 ["单元口北望",[4.31,2.05,62.31],[-3.56,1.62,50.29]],
 ["西排停车位",[-73.11,2.19,56.49],[-51.02,1.52,62.93]],
 ["楼下夜色",[-28.44,2.18,56.58],[-74.3,1.73,59.27]],
 ["西口向东",[-90.83,2.19,56.64],[-32.1,1.51,56.51]],
 ["车位背后",[-82.6,2.19,68.68],[-52.3,1.55,65.24]],
 ["门前信报箱",[-61.69,2.08,68.3],[-62.09,1.59,71.94]],
 ["巷外绿地",[122.31,49.73,59.42],[121.39,0.34,57.6]],
 ["门侧向北",[141.36,2.16,77.32],[124.39,1.42,48.41]],
 ["小径与树影",[127.57,2.15,68.1],[115.77,1.66,50.54]],
 ["斜街晚照",[146.1,2.21,61.82],[108.91,1.49,55.37]],
 ["院边看花池",[98.11,2.16,56.07],[119.58,1.59,57.69]],
 ["山墙下小巷",[96.85,2.19,73.98],[98.06,2.13,47.86]],
 ["街角灯光",[138.63,2.24,57.13],[117.79,1.62,56.48]],
 ["南排俯瞰",[129.84,56.5,87.09],[47.18,0.36,53.39]]
].map(([title,eye,target],i)=>{
 const world=([u,y,v])=>{const [x,z]=civicWorld(survey,u,v);return [x,y,z];};
 return {name:'紫悦宸 · '+title,eye:world(eye),target:world(target),id:'ziyuechen-south-'+i,
  keywords:'紫悦宸 紫悦辰 紫悦城 南排 单元门 花池 绿地 '+title,address:'南侧楼间巷道和东门外 · 参照卫星判读的道路、停车带和绿地，街具与门外绿化为估绘'};
});
const [[x1,z1],[x2,z2]]=survey.lanes.at(-1).points.slice(0,2).map(p=>civicLocal(survey,p));
export const ziyueLaneZ=x=>z1+(x-x1)*(z2-z1)/(x2-x1);

export function addZiyuechenSouth(site,ground,details){
 const {box,part,glass}=site;
 const pads=[],items=[],paths=[],cars=[],trees=[];
 const stone='#9b9a8e',slate='#515f5b',dark='#354947',cream='#d6d2c1',teak='#8c5d40';
 const slab=(x,z,w,d,t,y=.295,kind='paving',a=0)=>{
  const q=clearanceRect(x,z,w,d,a);
  ground.polygon(q,t,y,kind);
  pads.push(q);
 };
 const item=(kind,x,z,w,d)=>items.push({kind,x,z,ring:clearanceRect(x,z,w,d)});
 function tree(x,z,i){
  site.trees.tree({x,z,height:5.727+i%4*.74,crown:3.74+i%3*.654,base:.367},318+i*47);
  part('stem','#dfd9cb',x,.991,z,.526,1.244,.526);
  trees.push([x,z]);
 }
 function bed(x,z,w,d,n=1){
  const i=items.length;
  item('garden',x,z,w,d);
  slab(x,z,w,d,i%2?'#788e50':'#6d8648',.371,'ground');
  for(const k of [-1,1]){
   box(stone,x,.422,z+k*(d/2-.079),w,.231,.157);
   box(stone,x+k*(w/2-.086),.422,z,.171,.23,d-.329);
  }
  for(let j=0;j<n;j++)tree(x+w*((j+.5)/n-.5),z,i+j);
  const count=Math.floor((w-.337)/.911);
  for(let j=0;j<count;j++){
   const u=x+(j-(count-1)*.5)*.91;
   if(d<2.8&&trees.some(([tx,tz])=>Math.abs(tx-u)<.755&&Math.abs(tz-z)<.73))continue;
   const v=z+(d>2.8?d/2-.759:.12*Math.sin(j)),y=.614+.096*((i+j)%4);
   part('foliage',j%3?'#4f7140':'#718849',u,.393+y*.413,v,1.146,y,Math.min(1.205,d-.415));
   if(j%2)for(let k=-1;k<=1;k++){
    part('globe',['#cf7c65','#deb65f','#bc6277'][(i+j)%3],u+.172*k,.364+y-.082*k*k,v+.153*k*k,.201,.191,.192);
   }
  }
 }
 function bench(x,z,s=1){
  item('seat',x,z,2.43,.87);
  for(const k of [-1,1]){
   box(dark,x+k*.854,.546,z,.117,.493,.584);
   box(dark,x+k*.854,1.031,z-s*.291,.087,.884,.09);
   box(teak,x+k*.854,1.02,z,.125,.077,.625);
   box(dark,x+k*.854,.91,z+s*.247,.061,.275,.077);
  }
  for(let j=-2;j<=2;j++)box(teak,x,.796,z+j*.124,2.402,.071,.11);
  for(let j=0;j<3;j++)box(teak,x,1.046+j*.143,z-s*.288,2.41,.124,.079);
 }
 function lamp(x,z){
  item('lamp',x,z,.596,.599);
  part('stem',slate,x,2.411,z,.131,4.27,.131);
  part('stem',dark,x,.708,z,.295,.849,.295);
  box(dark,x,4.546,z,.543,.081,.537);
  glass('#f1d697',x,4.839,z,.432,.54,.446);
  for(const k of [-1,1])for(const h of [-1,1])box(dark,x+.226*k,4.825,z+.223*h,.035,.533,.035);
  part('roof',dark,x,5.133,z,.702,.182,.703);
 }
 function bins(x,z){
  item('bins',x,z,1.715,.845);
  for(const k of [-1,1]){
   const a=x+.365*k;
   box(k>0?'#3d6355':'#315f74',a,.926,z,.676,1.168,.631);
   box(dark,x+.78*k,1.037,z,.081,1.422,.691);
   for(const s of [-1,1]){
    box('#273633',a,1.246,z+s*.333,.476,.183,.032);
    box(cream,a,.925,z+s*.338,.254,.155,.027);
    box('#93ac9a',a,.754,z+s*.341,.195,.038,.03);
   }
  }
  box(slate,x,1.769,z,1.698,.106,.82);
 }
 // Use a single road skin from the western courtyard to the fitness
 // corner, including the gap between the two traced lane endpoints.
 const lo=-95.61,hi=99.53,mid=(lo+hi)/2,angle=-Math.atan2(z2-z1,x2-x1);
 const lane=ziyueLaneZ;
 slab(mid,lane(mid),hi-lo,5.083,'#717773',.306,'asphalt',angle);
 for(const k of [-1,1])slab(mid,lane(mid)+k*2.35,hi-lo,.097,'#d2ceba',.312,'paving',angle);
 for(const x of [-87,-63,-41,-22,2,23,48,62,91]){
  const z=lane(x)-1.977;
  box('#535852',x,.323,z,.747,.025,.444);
  for(let j=-3;j<=3;j++)box('#878d82',x+j*.091,.341,z,.042,.022,.358);
 }
 for(const x of [-33.9,13.47,84.91])for(let j=-3;j<=3;j++)
  slab(x,lane(x)+j*.572,2.19,.248,'#c9c7b4',.32);
 // Courtyard walkways are slightly raised beside the older lane kerbs.
 slab(-.94,59.443,190.87,2.332,'#aaa699',.286);
 slab(-.94,53.086,190.87,2.085,'#aca99a',.288);
 slab(-62.487,66.05,58.95,11.36,'#a5a499',.271);
 slab(-62.51,68.603,58.895,2.593,'#b6b1a1',.293);
 slab(-34.14,64.26,3.135,10.79,'#b6b1a1',.299);
 slab(-90.48,64.21,2.928,10.846,'#b6b1a1',.298);
 slab(-23.11,64.691,16.288,11.692,'#aaa79a',.283);
 slab(10.792,61.887,51.46,6.219,'#b3ae9c',.281);
 slab(68.166,60.797,53.426,4.809,'#aaa798',.28);
 slab(84.887,52.733,3.049,1.94,'#ab9d85',.299);
 for(const f of site.root.userData.ziyuechen.facades.slice(9)){
  for(const [j,[x,z]] of f.doors.entries()){
   const end=f.number===10?68.64:lane(x)+2.351;
   paths.push([x,z-1.85,x,end]);
   slab(x,(z+end-.067)/2,2.719,z-end-.067,'#bcb49f',.311);
   for(const k of [-1,1])slab(x+k*1.257,(z+end-.067)/2,.067,z-end-.067,'#766d61',.32);
   box(stone,x,.36,z-.937,2.824,.129,1.738);
   box('#b4b19e',x,.321,z-1.907,3.111,.071,.342);
   const a=x-2.093;
   item('letterbox',a,z-.33,1.286,.614);
   box('#525f57',a,1.596,z-.324,1.16,1.408,.517);
   for(let i=0;i<4;i++)for(const k of [-1,1]){
    const u=a+k*.276,y=1.103+i*.33;
    box(i%2?'#a4afa1':'#949f96',u,y,z-.604,.53,.297,.054);
    box(dark,u,y+.064,z-.641,.347,.045,.026);
    box(cream,u-.04,y-.065,z-.645,.146,.058,.031);
   }
   if(j+1===f.doors.length)continue;
   const middle=(x+f.doors[j+1][0])/2;
   if(f.number===10)bed(middle,70.652,5.22,1.31,0);
   else if(f.number===11)bed(middle,61.925,8.14,2.419,j===1?0:1);
   else bed(middle,60.573,8.723,1.962,1);
  }
 }
 // Keep each surveyed bay, including clear spaces and wheel stops.
 for(const [i,[x,z]] of details.parking.entries()){
  if(z<59)continue;
  item('parking',x,z,2.592,5.336);
  slab(x,z,2.641,5.437,'#81857e',.282,'asphalt');
  for(const k of [-1,1])box('#dad7c1',x+k*1.254,.295,z,.091,.022,5.268);
  box('#dad7c1',x,.295,z+2.593,2.57,.022,.083);
  if(i%5===2||i%5===4)continue;
  cars.push({u:x,v:z,angle:Math.PI/2+(i%4===0?Math.PI:0),label:'紫悦宸 · 南排楼下停车位',
   model:['saloon','estate','hatch','crossover'][i%4],paint:['#cfcfc2','#36464f','#76908f','#864539','#9a9890','#dcdaca','#657173'][i%7]});
 }
 addKerbsideCars(site.root,cars,.293);
 // Preserve the two planted strips and existing trees, benches and exercise pad.
 for(const [x,w,n] of [[-86.3,7.22,1],[-76.52,7.5,1],[-67.5,6.76,1],[-56.931,6.83,1],
   [-34.848,8.87,1],[-23.088,9.15,1],[-11.153,9.21,1],[.59,8.91,1]])bed(x,51.034,w,2.739,n);
 for(const [x,w] of [[26.565,7.799],[42.446,10.223],[59.71,9.766],[75.717,6.331]])bed(x,49.509,w,3.413,0);
 for(const [x,z] of [[-83.39,52.97],[-32.14,52.963],[-9.815,52.93],[43.727,52.212],[61.542,52.13],[74.786,52.116]])bench(x,z);
 for(const [x,z] of [[-80.975,51.62],[-60.59,52.98],[-41.75,51.26],[-17.339,51.535],[6.746,51.429],[21.673,50.807],[35.83,51.434],[54.262,51.333],[77.935,52.268],[93.89,51.01]])lamp(x,z);
 for(const [x,z] of [[-72.23,52.977],[-29.002,52.944],[-4.312,52.877],[26.815,52.19],[57.873,52.017],[93.26,48.439]])bins(x,z);
 // A small sheltered waiting area with a steel frame and timber slats.
 function arbor(x,z){
  item('arbor',x,z,8.285,5.269);
  slab(x,z,8.837,5.814,'#af987d',.341);
  for(const k of [-1,1]){
   for(const t of [-1,1]){
    box(stone,x+3.423*k,.628,z+2.088*t,.494,.572,.526);
    box(dark,x+3.423*k,2.055,z+2.088*t,.17,2.992,.176);
    for(let i=0;i<6;i++)part('foliage',i%2?'#4f6a3b':'#6e884d',x+3.423*k+.124*Math.cos(i*1.691),1.09+i*.397,z+2.088*t+.116*Math.sin(i*1.691),.346,.499,.367);
   }
   box(slate,x,3.474,z+k*2.088,8.095,.263,.181);
   box(slate,x+k*3.423,3.397,z,.157,.252,5.142);
   box(dark,x+k*2.848,.605,z,.423,.571,2.359);
   for(let j=-2;j<=2;j++)box(teak,x+k*2.848+j*.121,.931,z,.109,.079,2.697);
   glass('#fbdc9d',x,3.315,z+k*2.087,1.851,.087,.157);
  }
  for(let j=-12;j<=12;j++){
   box('#946849',x+.329*j,3.704,z,.151,.216,5.246);
   if(j%3!==0)for(const k of [-1,1])part('foliage',j%2?'#536b32':'#6b7c47',x+.329*j,3.881,z+k*(2.154+.168*Math.cos(j)),1.267,.502,1.314);
  }
 }
 // Parcel lockers with recessed touch panels, several door sizes and a
 // mail return shelf. These are generic facilities without a tenant name.
 function lockers(x,z){
  item('locker',x,z,6.072,1.642);
  box('#495758',x,1.542,z,5.901,2.366,.937);
  for(let j=-5;j<=5;j++){
   if(!j){
    box('#1e3031',x,1.933,z-.5,.437,.774,.079);
    box('#6eafad',x,1.973,z-.55,.352,.525,.034);
    box('#c4cbc0',x,1.393,z-.581,.472,.087,.295);
    box('#9b9e92',x,.931,z-.537,.466,.67,.054);
   }else{
    const n=Math.abs(j)>3?3:6;
    for(let i=0;i<n;i++){
     const u=x+j*.523,y=.432+2.177*(i+.5)/n;
     box((i+j)%4?'#b6bdb1':'#558782',u,y,z-.491,.502,2.177/n-.022,.052);
     box('#364440',u+.186,y,z-.537,.066,.086,.044);
    }
   }
  }
  box('#2e625c',x,2.804,z-.147,6.041,.177,1.308);
  glass('#f3d6a6',x,2.677,z-.658,4.893,.052,.062);
  site.sign('自助取件',x,2.813,z-.806,1.246,.16,Math.PI,'#2e625c','#ecebd1');
 }
 arbor(-24.263,64.23);
 lockers(39.14,60.336);
 for(const [x,z] of [[-30.216,64.185],[-18.245,64.185]])bed(x,z,2.312,6.889,1);
 for(const x of [-80.49,-68.83,-56.779,-44.866]){
  for(let j=-2;j<=2;j++){
   const u=x+.693*j;
   for(const k of [-1,1])part('stem',slate,u+.259*k,.699,66.623,.059,.762,.059);
   box(slate,u,1.085,66.623,.557,.067,.067);
  }
  item('rack',x,66.623,3.546,.266);
 }
 // Outside the east fence the survey leaves an open wedge between the
 // diagonal shop row and the gate. Keep the corner permeable to pedestrians.
 const apron=[[98.827,31.169],[107.894,44.443],[131.536,35.219],[136.015,47.929],[133.264,54.252],[142.374,68.915],[103.134,69.216],[99.517,51.366]];
 ground.polygon(apron,'#9b9f91',.305,'courtyard');pads.push(apron);
 const green=[[103.788,45.768],[130.661,42.813],[133.56,49.892],[132.67,54.721],[139.267,68.463],[104.155,68.755]];
 ground.polygon(green,'#7f925d',.314,'ground');pads.push(green);
 slab(127.41,64.688,2.764,14.292,'#bbaf99',.331);
 slab(123.181,57.137,37.986,3.093,'#b5ab92',.332);
 slab(111.283,50.246,2.838,13.487,'#bab195',.333);
 slab(109.013,60.769,2.873,6.87,'#afa28b',.335);
 slab(118.97,62.165,2.493,8.851,'#baaa90',.334);
 slab(119.412,49.82,2.585,14.938,'#bbb29e',.336);
 slab(121.034,43.957,21.862,2.258,'#a79781',.327);
 bed(106.33,50.621,5.134,8.776,1);
 bed(115.438,49.941,4.439,8.865,1);
 bed(105.748,63.943,3.274,9.099,1);
 bed(134.593,64.892,9.548,6.028,2);
 bed(115.149,67.598,10.87,1.688,2);
 bed(123.135,63.658,4.839,8.275,1);
 bed(126.284,46.903,9.981,2.684,2);
 arbor(126.393,51.631);
 slab(114.136,63.113,6.926,6.91,'#aa9c87',.348);
 function gamesTable(x,z){
  item('table',x,z,3.936,3.919);
  part('stem','#6e7874',x,.817,z,.479,.921,.475);
  box('#978f7a',x,1.269,z,1.442,.172,1.439);
  box('#cbb68a',x,1.369,z,1.178,.049,1.196);
  for(let j=-6;j<=6;j++){
   box('#5e4a3e',x+j*.085,1.397,z,.009,.006,1.031);
   box('#5e4a3e',x,1.397,z+j*.085,1.031,.006,.009);
  }
  for(const [i,[u,v]] of [[3,-3],[-3,3],[-3,-3],[3,3],[0,0],[1,0],[1,1],[1,-1]].entries())
   part('globe',i%2?'#e1dfcd':'#33302f',x+u*.085,1.415,z+v*.085,.081,.045,.081);
  for(let j=0;j<4;j++){
   const u=x+1.335*Math.cos(j*Math.PI/2),v=z+1.335*Math.sin(j*Math.PI/2);
   part('stem',slate,u,.601,v,.378,.549,.38);
   part('stem','#b6aa91',u,.879,v,.61,.112,.61);
  }
 }
 gamesTable(114.119,63.025);
 for(const [x,z,k] of [[106.356,55.562,1],[115.411,55.58,1],[123.319,58.97,-1],[134.172,60.221,-1]])bench(x,z,k);
 for(const [x,z] of [[109.543,48.439],[129.216,61.49],[120.986,54.923],[110.811,66.104],[136.168,59.165]])lamp(x,z);
 bins(131.759,52.912);bins(108.804,67.623);
 site.root.userData.ziyuechenSouth={pads,items,paths,cars,trees};
}
