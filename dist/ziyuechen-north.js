import {civicSiteSurveys,civicWorld,civicLocal} from './civic-sites-data.js';
import {clearanceRect} from './road-clearance.js';
import {createZiyuechenYard} from './ziyuechen-yard.js';
import {addKerbsideCars} from './kerbside-cars.js';

const survey=civicSiteSurveys.find(b=>b.id==='ziyuechen');
export const ziyuechenNorthStops=[
 ["北区全景",[-12.43,103.75,-77.14],[-8.31,0.51,-74.76]],
 ["环道东口",[-76.7,2.24,-96.79],[-15.33,1.74,-96.59]],
 ["北端单元门",[-47.45,2.21,-96.37],[-46.33,1.78,-90.72]],
 ["围栏与花池",[-20.51,2.19,-96.48],[-57.55,1.76,-95.71]],
 ["最北排东段",[54.32,2.11,-96.47],[13.99,1.78,-95.51]],
 ["两楼间往南",[-5.06,2.23,-90.71],[-4.88,1.86,-70.42]],
 ["西侧车道",[-89.83,2.24,-68.92],[-35.63,1.41,-68.61]],
 ["车尾与步道",[-79.05,2.17,-58.79],[-36.44,1.42,-60.52]],
 ["车位夜景",[-31.44,2.19,-68.69],[-65.48,1.44,-66.21]],
 ["回望花园",[-94.63,2.26,-57.9],[-93.83,1.49,-79.1]],
 ["西楼树带",[-42.72,2.16,-58.49],[-28.32,1.25,-54.17]],
 ["北巷路口",[-2.98,2.12,-65.94],[-21.56,1.47,-70.05]],
 ["车位标线",[-44.39,21.66,-66.01],[-43.25,0.31,-63.76]],
 ["东排停车坪",[61.44,2.16,-68.28],[27.69,1.42,-65.58]],
 ["树下归家路",[40.84,2.12,-58.32],[19.23,1.43,-56.92]],
 ["斜阳中的窗台",[5.42,2.25,-68.46],[32.59,5.88,-74.21]],
 ["雨水口",[-70.26,1.72,-68.98],[-67.48,0.3,-70.57]],
 ["楼间石凳",[-81.65,2.17,-69.02],[-81.49,1.41,-77.7]],
 ["北排门灯",[28.69,2.24,-96.56],[28.74,1.89,-92.08]],
 ["绿环与楼群",[-99.04,67.82,-49.95],[-62.49,1.11,-85.51]],
 ["充电车位",[15.33,2.16,-68.22],[13.48,1.15,-62.25]],
 ["北侧绿化",[61.75,2.17,-93.55],[61.86,1.29,-79.2]],
 ["西巷路灯",[-94.63,2.09,-69.21],[-86.31,1.55,-60.64]],
 ["横巷全景",[79.44,62.51,-62.11],[-8.25,0.88,-67.57]]
].map(([title,eye,target],i)=>{
 const world=([u,y,v])=>{const [x,z]=civicWorld(survey,u,v);return [x,y,z];};
 return {name:'紫悦宸 · '+title,eye:world(eye),target:world(target),id:'ziyuechen-north-'+i,
  keywords:'紫悦宸 紫悦辰 紫悦城 北区 柳根花园 停车带 充电 '+title,address:'北侧楼排、道路与停车带取自卫星图判读，单元入口、绿化及充电设施为估绘'};
});
const [[a,b],[c,d]]=survey.lanes[2].points.map(p=>civicLocal(survey,p));
export const ziyuechenNorthLane=x=>b+(x-a)*(d-b)/(c-a);

export function addZiyuechenNorth(site,ground){
 const {box,part,glass}=site;
 const {pads,items,paths,cars,trees,slab,item,bed,bench,lamp,bins,entrance,lockers}=createZiyuechenYard(site,ground);
 const routes=[],bays=[],lane=ziyuechenNorthLane;
 const dark='#374d4d',stone='#97988a',steel='#707971',white='#e4e1cc';
 // Join the western walk to the two points where the Liugen circle meets
 // the older parcel. No new fence or tree is placed on that loop.
 function road(x,z,u,v,w,t,y){
  const angle=-Math.atan2(v-z,u-x),len=Math.hypot(x-u,z-v),mx=(x+u)/2,mz=(z+v)/2;
  routes.push({x,z,u,v,w,ring:clearanceRect(mx,mz,len,w,angle)});
  slab(mx,mz,len+.123,w,t,y,w<3?'paving':'asphalt',angle);
  for(const k of [-1,1]){
   const r=k*(w*.5-.148);
   slab(mx+r*Math.sin(angle),mz+r*Math.cos(angle),len,.085,w<3?'#766e60':'#c3c3b1',y+.005,'paving',angle);
  }
 }
 road(-94.67,lane(-94.67),64.199,lane(64.199),4.978,'#777a76',.314);
 road(-94.67,-75.761,-94.67,-53.721,3.871,'#747774',.307);
 road(-76.926,-96.62,61.771,-96.62,2.606,'#b2aa98',.319);
 road(-5.073,-96.71,-5.073,lane(-5.073),3.815,'#747b78',.306);
 road(-5.073,lane(-5.073),-1.692,-65.225,3.12,'#747b78',.301);
 road(-1.692,-65.225,-1.692,-53.18,3.892,'#737976',.305);
 road(61.72,-96.64,61.72,lane(61.72),2.78,'#b3ad99',.302);
 road(-86.693,lane(-86.693),-86.693,-58.684,2.831,'#b6ac99',.305);
 road(-86.693,-58.684,63.316,-58.684,2.569,'#afa796',.328);
 for(const x of [-17.73,3.044,57.638])road(x,lane(x),x,-58.69,2.71,'#b0a693',.303);
 for(const [x,z,w,depth] of [
  [-7.041,-95.991,134.498,7.582],[-41.914,-91.58,65.793,1.511],
  [-10.251,-62.623,159.98,18.72],[-42.278,-55.399,78.871,9.416],
  [34.78,-56.09,63.501,6.134],[-87.764,-61.212,10.82,13.262],
  [-10.454,-55.313,7.95,5.037],[65.18,-81.704,11.909,22.187],
  [-5.157,-82.51,6.19,22.223]
 ])slab(x,z,w,depth,'#a8a696',.267,'courtyard');
 for(const x of [-85.747,-17.731,3.04,57.636]){
  for(let j=-3;j<=3;j++)slab(x,lane(x)+j*.559,1.978,.226,'#d1cdb9',.327);
 }
 for(const x of [-67.48,-43.843,-24.571,-9.576,9.56,33.997,49.592]){
  const z=lane(x)-1.786;
  box('#475451',x,.329,z,.789,.032,.492);
  for(let j=-4;j<=4;j++)box('#93958a',x+j*.076,.352,z,.035,.019,.417);
 }
 // Individual paths, stone sills and letterboxes follow the facade layout.
 const rows=site.root.userData.ziyuechen.facades.slice(0,4);
 for(const f of rows)for(const [i,[x,z]] of f.doors.entries()){
  entrance(x,z,f.number<=2?-95.362:-57.449);
  if(i===f.doors.length-1)continue;
  const mid=(x+f.doors[i+1][0])/2;
  if(f.number===1)bed(mid,-93.311,6.821,2.711,1);
  if(f.number===2)bed(mid,-93.91,7.026,1.813,0);
  if(f.number===3)bed(mid,-54.423,7.043,3.768,1);
  if(f.number===4)bed(mid,-55.292,8.223,2.241,1);
 }
 // Slender planted border inside the northern fence. Keep the main
 // pedestrian route and the bend round the first gable open.
 for(const [x,w,z,depth,n] of [[-68.437,9.383,-100.287,3.718,1],[-56.281,10.146,-100.265,3.651,1],
  [-43.006,10.307,-100.115,3.487,1],[-29.391,10.014,-99.781,2.934,1],[-15.494,9.647,-99.573,2.656,1],
  [2.551,9.826,-99.398,2.202,1],[15.865,9.959,-99.166,1.769,1],[29.34,10.515,-98.931,1.318,0],
  [43.44,10.691,-98.747,1.172,0],[55.662,9.427,-98.711,1.116,0]])bed(x,z,w,depth,n);
 for(const [x,z] of [[-62.411,-99.037],[-36.144,-98.937],[-9.478,-98.948],
  [9.325,-99.042],[22.491,-98.916],[36.341,-98.844],[49.582,-98.862]])lamp(x,z);
 for(const [x,z] of [[-49.787,-99.156],[-22.605,-99.218],[-5.219,-99.163]])bench(x,z);
 for(const [x,z] of [[-70.595,-103.068],[-1.992,-94.013],[59.252,-94.34]])bins(x,z);
 // The two traced parking centrelines grazed the lane, causing the
 // whole run to be rejected. Keep their endpoints along the street and
 // offset perpendicular to the kerb just far enough to fit the bumpers.
 const colors=['#d5d5c8','#34444a','#727d80','#c4c2b6','#645947','#839590','#8c4540','#e6e3d8'];
 function charger(x,z){
  const tone='#457168';
  box('#656e64',x,.397,z,.692,.226,.475);
  box(tone,x,1.077,z,.39,1.254,.296);
  box(white,x,1.718,z,.491,.632,.378);
  box(dark,x,1.797,z-.206,.369,.297,.052);
  glass('#89ba9a',x,1.926,z-.239,.271,.041,.031);
  for(const k of [-1,1]){
   box(dark,x+k*.275,1.123,z-.035,.045,1.041,.053);
   box(dark,x+k*.222,.602,z-.03,.152,.059,.059);
   box(tone,x+k*.245,1.506,z-.082,.089,.231,.136);
  }
 }
 for(const [i,band] of survey.parking.slice(0,2).entries()){
  const [[x1,z1],[x2,z2]]=band.map(p=>civicLocal(survey,p)),count=Math.floor((x2-x1)/2.79),pitch=(x2-x1)/count;
  for(let j=0;j<count;j++){
   const t=(j+.5)/count,x=x1+t*(x2-x1),sourceZ=z1+t*(z2-z1),z=lane(x)+5.443;
   const charging=i===1&&j<4;
   bays.push({x,z,sourceZ,charging});
   item('parking',x,z,pitch-.061,5.588);
   slab(x,z,pitch-.018,5.636,charging?'#547568':'#858985',.294,'asphalt');
   for(const k of [-1,1]){
    const u=x+k*(pitch/2-.066);
    box(white,u,.31,z,.068,.019,5.398);
    box(white,u-k*.225,.31,z-2.639,.455,.019,.081);
    box('#414a45',x+k*.719,.378,z+1.776,.691,.154,.19);
    box('#d6ac4c',x+k*.719,.465,z+1.776,.349,.027,.182);
   }
   box(white,x,.31,z+2.613,pitch-.125,.019,.079);
   if(charging){
    charger(x,z+2.431);
    for(const k of [-1,1]){
     box(white,x+k*.214,.318,z-.454,.065,.016,.478);
     box(white,x+k*.292,.318,z-.148,.067,.016,.373);
    }
    box(white,x,.319,z+.035,.611,.017,.069);
    box(white,x,.319,z+.34,.073,.017,.559);
   }
   if((i===0?[0,1,3,6,7,9,12,15,16,17,20]:[0,3,6,7,10,12,13,15]).includes(j)){
    cars.push({u:x,v:z-.436,model:['hatch','crossover','saloon','estate'][(j+i)%4],
     paint:colors[(j*3+i*5)%colors.length],angle:Math.PI/2+(j%3===1?Math.PI:0),
     label:charging?'紫悦宸 · 充电车位':'紫悦宸 · 北侧停车带'});
   }
  }
 }
 const vehicles=addKerbsideCars(site.root,cars,.304);
 // Sit-out by the western gable. Stay outside the circular garden and
 // respect the existing passage to the next row and the perimeter railing.
 bed(-87.884,-72.694,5.635,1.736,1);
 bed(-80.814,-72.597,5.418,1.819,0);
 bed(-78.364,-79.847,3.306,6.319,1);
 bed(-78.291,-74.683,3.324,1.998,1);
 bench(-81.669,-74.742,-1);
 bins(-90.21,-64.762);
 lamp(-91.103,-71.936);
 lamp(-83.508,-74.778);
 bed(-89.729,-58.479,2.719,8.465,1);
 bed(-83.702,-54.473,2.596,4.439,1);
 bench(-89.778,-52.933);
 bins(-91.615,-51.629);
 lamp(-84.34,-60.939);
 // East end between the boundary and the apartment wall.
 for(const [x,z,w,depth] of [[64.382,-92,1.736,7.483],[65.018,-82.921,3.217,8.25],
   [66.174,-74.21,5.271,6.562],[68.342,-62.565,5.091,8.047],
   [70.217,-53.319,4.39,6.779]])bed(x,z,w,depth);
 for(const [x,z] of [[59.839,-88.548],[59.839,-82.627],[59.839,-76.497],
   [66.62,-69.979],[63.966,-60.908]])lamp(x,z);
 bench(64.56,-64.044);
 bins(64.815,-65.143);
 for(const x of [5.352,18.306,31.261,44.212,55.201]){
  bed(x,-72.363,x>50?6.561:8.113,1.827,0);
 }
 for(const x of [11.837,24.803,37.749,50.16])bench(x,-72.476);
 for(const x of [9.999,23.106,36.061,48.592])lamp(x,-72.561);
 bins(59.414,-72.672);
 // Short gaps between the parking bands stay open for walking.
 bed(-11.05,-63.177,5.782,4.045,1);
 bench(-11.447,-60.607);
 lamp(-8.858,-60.487);
 bins(-13.648,-60.424);
 lamp(-19.523,-60.396);
 lamp(5.641,-60.94);
 bed(60.311,-62.937,2.184,4.556,1);
 bins(55.209,-61.225);
 lockers(-11.471,-55.113);
 for(const [i,[x,z]] of [[-76.257,-56.967],[-53.867,-56.972],[-31.443,-56.979],
   [8.449,-56.993],[34.586,-56.994],[60.684,-56.991]].entries()){
  lamp(x+2.964,z);
  if(i%2===0)bins(x-3.413,-56.862);
 }
 site.root.userData.ziyuechenNorth={items,pads,paths,bays,cars,trees,routes};
 // These detailed cars are useful only from the surrounding streets.
 return camera=>{
  for(let i=0;i<cars.length;i++){
   const [x,z]=civicWorld(survey,cars[i].u,cars[i].v);
   vehicles[i].visible=Math.hypot(camera.position.x-x,camera.position.z-z)<390;
  }
 };
}
