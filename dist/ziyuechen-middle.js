import {civicSiteSurveys,civicWorld,civicLocal} from './civic-sites-data.js';
import {clearanceRect} from './road-clearance.js';
import {createZiyuechenYard} from './ziyuechen-yard.js';

const survey=civicSiteSurveys.find(b=>b.id==='ziyuechen');
export const ziyuechenMiddleStops=[
 ["中庭两条巷道",[0.2,114.27,-1.22],[0,0.2,1.21]],
 ["西巷向东",[-89.49,2.12,-25.46],[-28.91,1.4,-25.17]],
 ["北侧楼间巷",[68.91,2.26,-24.42],[9.87,1.81,-24.91]],
 ["中排单元楼前",[-66.18,2.17,-15.18],[-64.51,1.48,-7.17]],
 ["北巷中段",[-32.77,2.28,-25.21],[-46.56,1.42,-15.36]],
 ["单元口望树带",[36.8,2.08,-16.03],[44.47,1.86,-30.14]],
 ["楼间路口",[1.47,2.23,-22.75],[2.29,2.17,12.73]],
 ["南侧横巷",[-86.74,2.2,16.36],[-31.12,1.32,16.47]],
 ["花池夜色",[-40.12,2.23,16.63],[-18.74,1.29,23.52]],
 ["午后树荫",[-21.75,2.19,27.32],[-25.73,1.47,19.79]],
 ["中段休息处",[-1.71,2.21,16.83],[-9.14,1.62,23.32]],
 ["楼间直路向北",[14.21,2.22,41.52],[13.94,1.55,16.98]],
 ["花池与门前信箱",[73.88,2.24,17.11],[67.15,1.91,25.12]],
 ["南巷东口",[86.46,2.15,17.09],[25.82,1.17,16.62]],
 ["转角绿化",[55.56,2.09,16.99],[39.58,1.28,9.87]],
 ["西侧直道",[-96.38,2.21,48.58],[-94.69,2.06,-28.19]],
 ["北巷俯瞰",[-46.66,36.77,-17.14],[-46.36,0.48,-16.54]],
 ["南巷树列",[37.14,30.88,16.63],[39.51,0.34,15.32]],
 ["单元口夜景",[14.51,2.11,-20.45],[15.72,1.99,-13.63]],
 ["东南看中庭",[91.71,73.27,53.22],[4.25,0.21,-8.96]],
 ["分类投放点",[44.26,2.08,-22.04],[43.81,1.53,-17.49]],
 ["晾晒架",[-11.05,2.16,-19.78],[-14.21,1.61,-15.94]],
 ["拱形车棚",[-67.12,2.15,-21.82],[-71.01,1.76,-16.89]],
 ["院中棋桌",[-44.26,2.41,-18.61],[-48.29,1.16,-16.14]]
].map(([title,eye,target],i)=>{
 const world=([u,y,v])=>{const [x,z]=civicWorld(survey,u,v);return [x,y,z];};
 return {name:'紫悦宸 · '+title,eye:world(eye),target:world(target),id:'ziyuechen-middle-'+i,
  keywords:'紫悦宸 紫悦辰 紫悦城 楼间路 绿化带 信箱 晾衣架 '+title,address:'参照图幅中部通路与绿带定位，单元入口、街具、车棚及植物细节含估绘'};
});

// Read both ends in the housing survey frame, retaining the small difference
// in angle between the two rows. The view from a door follows its own lane.
const centres=survey.lanes.slice(3,5).map(l=>l.points.map(p=>civicLocal(survey,p)));
export function ziyuechenLane(i,x){
 const [[u,v],[a,b]]=centres[i];
 return v+(x-u)*(b-v)/(a-u);
}
export function addZiyuechenMiddle(site,ground,details){
 const {part,box,glass}=site;
 const {pads,items,paths,trees,slab,item,bed,bench,lamp,bins,entrance,gamesTable}=createZiyuechenYard(site,ground);
 const routes=[],stone='#9b9a8c',red='#914e3e',green='#346967',dark='#3c5150',cream='#d8d3bd';
 const lane=ziyuechenLane;
 function link(x,z,u,v,w,height){
  const a=-Math.atan2(v-z,u-x),len=Math.hypot(x-u,z-v),x0=(x+u)/2,z0=(z+v)/2;
  routes.push({x,z,u,v,w,ring:clearanceRect(x0,z0,len,w,a)});
  slab(x0,z0,len+.065,w,'#747877',height,'asphalt',a);
  for(const k of [-1,1]){
   const off=k*(w/2-.148);
   slab(x0+off*Math.sin(a),z0+off*Math.cos(a),len,.1,'#cdc9b6',height+.005,'paving',a);
  }
 }
 // The western bend and the eastward dogleg stay in the passages between
 // the actual gables. The overview line ran through the eighth building.
 for(const [i,[a,b]] of [[-95.364,73.397],[-96.579,87.113]].entries()){
  link(a,lane(i,a),b,lane(i,b),5.073,.317);
  const x=(a+b)/2,angle=-Math.atan2(lane(i,b)-lane(i,a),b-a);
  for(const k of [-1,1])slab(x,lane(i,x)+k*3.285,b-a,1.531,'#b4ad9b',.291,'paving',angle);
  for(let u=a+11;u<b;u+=18.336){
   if(i===1&&Math.abs(u-14.24)<3.12)continue;
   const z=lane(i,u)+1.911;
   box('#4f5d56',u,.335,z,.79,.023,.471);
   for(let t=-3;t<=3;t++)box('#969987',u+.094*t,.354,z,.038,.018,.408);
  }
 }
 link(-94.67,-54,-94.67,15.128,4.115,.303);
 link(-94.67,15.128,-96.579,26.82,3.366,.304);
 link(-96.579,26.82,-96.579,55.971,3.238,.303);
 link(-1.692,-53.198,-1.692,-25.011,3.929,.304);
 link(-1.692,-25.011,2.092,-9.124,4.422,.305);
 link(2.092,-9.124,5.482,16.651,4.55,.303);
 link(14.218,16.651,14.218,55.896,4.537,.304);
 for(const [x,z] of [[-82.42,lane(0,-82.42)],[-7.971,lane(0,-7.971)],[60.735,lane(0,60.735)],
   [-55.116,lane(1,-55.116)],[2.15,lane(1,2.15)],[49.742,lane(1,49.742)]]){
  for(let k=-3;k<=3;k++)slab(x,z+k*.566,1.81,.236,'#cbc9ba',.327);
 }
 for(const [x,z,w,d] of [
  [-42.654,-19.202,78.852,24.245],[37.643,-23.977,59.101,20.317],
  [73.224,-19.214,11.012,10.74],[-45.742,20.81,72.922,17.436],
  [-1.36,20.794,13.041,17.399],[-84.816,22.73,13.038,13.714],
  [43.968,15.167,70.325,19.431],[85.044,20.104,9.904,9.536],
  [14.197,35.481,11.117,29.14],[-88.22,-18.641,11.102,68.442],
  [-45.76,37.514,8.94,20.87],[-7.65,-31.27,12.93,43.551]]){
  slab(x,z,w,d,'#a5a395',.267,'courtyard');
 }
 // Low, roofed recycling point with four movable bins on castors.
 function recycling(x,z){
  item('sorting',x,z,4.589,2.15);
  slab(x,z,4.517,2.12,'#8d9489',.306);
  box('#566d61',x,1.601,z+.785,4.231,2.517,.108);
  for(const k of [-1,1]){
   box(dark,x+k*2.112,1.603,z,.117,2.639,1.697);
   box('#8d9686',x+k*2.11,.525,z,.196,.441,1.701);
  }
  box('#4c7164',x,2.931,z,4.562,.183,2.096);
  box('#385e50',x,2.67,z-.923,4.448,.424,.091);
  site.sign('垃圾分类投放点',x,2.681,z-.98,3.146,.404,Math.PI,'#385e50','#e9e4ce');
  glass('#f5e3ba',x,2.613,z+.577,2.412,.076,.128);
  for(let j=0;j<4;j++){
   const u=x+.994*(j-1.5),t=['#526569','#3f8054','#356290','#9e453c'][j];
   for(const k of [-1,1])part('globe','#2e3538',u+k*.277,.443,z+.224,.161,.284,.272);
   box(t,u,1.003,z,.769,1.111,.738);
   box('#37413c',u,1.589,z,.759,.068,.773);
   box(t,u,1.665,z,.857,.121,.844);
   box(cream,u,1.088,z-.387,.309,.209,.036);
   box('#263934',u,1.34,z-.384,.451,.116,.045);
   box(t,u,2.141,z+.681,.862,.592,.124);
   for(let k=-1;k<=1;k++)box(cream,u,2.141+k*.112,z+.608,.477,.031,.054);
  }
 }
 function dryer(x,z,index){
  item('rail',x,z,5.206,1.996);
  slab(x,z,5.19,2.05,'#ada899',.295);
  const metal='#878f85';
  for(const k of [-1,1]){
   part('stem',metal,x+k*2.353,1.482,z,.09,2.393,.089);
   box(stone,x+k*2.353,.457,z,.391,.324,.427);
   box(metal,x+k*2.353,2.603,z,.094,.096,1.677);
   box(metal,x,2.649,z+k*.671,4.916,.071,.071);
  }
  // Folded quilts hang astride the poles. Leave the ends free.
  for(let j=0;j<2;j++){
   const u=x+(j?1.064:-1.062),v=z+(j?.672:-.672);
   const color=['#7b9fa3','#b6b095','#b57462','#8b8c94'][(j+index)%4];
   box(color,u,2.05,v,1.641,1.312,.139);
   for(const side of [-1,1])for(const dy of [-.438,.468])box(cream,u,2.051+dy,v+side*.079,1.643,.043,.019);
   for(let k=-2;k<=2;k++)box(color,u+k*.294,2.058,v, .138,1.316,.164);
  }
 }
 // Two shaded cycle racks, each using the ribbed arched profile at the east gate.
 function shelter(x,z){
  item('bike',x,z,7.61,3.655);
  slab(x,z,7.657,3.652,'#95998c',.304);
  for(const side of [-1,1]){
   for(const t of [-1,0,1])box(dark,x+3.491*t,1.506,z+side*1.563,.106,2.466,.112);
   box(dark,x,2.673,z+side*1.547,7.376,.122,.081);
  }
  const point=i=>[1.889*Math.sin(i*.244),1.773+1.532*Math.cos(i*.244)];
  for(let i=-4;i<4;i++){
   const [a,h]=point(i),[b,k]=point(i+1),d=Math.hypot(b-a,h-k),pitch=Math.atan2(h-k,b-a);
   part('box','#647f7a',x,(h+k)/2,z+(a+b)/2,7.597,.081,d+.016,0,pitch);
   for(let t=-3;t<=3;t++)part('box','#96a197',x+t*1.244,(h+k)/2+.061,z+(a+b)/2,.07,.069,d+.037,0,pitch);
  }
  for(let j=-3;j<=3;j++){
   const u=x+.943*j;
   box(cream,u,.317,z,.071,.014,2.708);
   if(!j||j===2)continue;
   for(const k of [-1,1]){
    part('globe','#303437',u,.586,z+k*.637,.135,.572,.566);
    box('#aca999',u,.587,z+k*.637,.158,.162,.158);
   }
   const t=[green,red,'#bead87','#4e5557'][(j+3)%4];
   box(t,u,.8,z+.376,.442,.435,.888);
   box('#35312a',u,1.047,z+.339,.441,.128,.81);
   box(dark,u,.641,z-.256,.314,.113,.691);
   box(t,u,.947,z-.644,.331,.732,.213);
   box(dark,u,1.333,z-.609,.657,.076,.093);
   box('#b9b6ac',u,1.045,z-.889,.438,.285,.347);
   box('#f3e0ae',u,1.311,z-.777,.25,.147,.071);
  }
 }
 // Twenty-seven mapped facade openings, with push-button boxes and
 // short paved paths. Keep the surveyed trees beside the second lane.
 for(const f of site.root.userData.ziyuechen.facades.slice(4,9)){
  const i=f.number>6?1:0;
  for(const [j,[x,z]] of f.doors.entries()){
   entrance(x,z,lane(i,x)+2.278);
   if(j+1===f.doors.length)continue;
   const mid=(x+f.doors[j+1][0])/2;
   if(f.number===5){
    if(j===0||j===4)shelter(mid,-16.88);
    else if(j===2)gamesTable(mid,-16.149);
    else if(j===5)dryer(mid,-15.96,0);
    else bed(mid,-16.348,7.284,7.336,1);
    if(j!==1&&j!==3)bed(mid,-11.199,7.429,2.021,1);
   }else if(f.number===6){
    if(j===2)recycling(mid,-17.469);
    else bed(mid,-18.077,7.818,3.437,1);
   }else if(f.number===7){
    if(j===0)bed(mid,23.824,7.236,3.764,1);
    if(j===1)bed(mid-1.232,23.852,3.61,3.547,0);
    if(j===2)dryer(mid,23.71,2);
   }else if(f.number===8){
    if(j===0)bed(mid-.39,23.623,5.38,3.884,1);
    if(j===1)gamesTable(mid,23.593);
    if(j===2)bed(mid,23.468,7.978,3.721,1);
   }else if(f.number===9){
    bed(mid,21.374,8.106,1.694,j%2===0?1:0);
   }
  }
 }
 // The narrow strips on both sides of the crossings are clipped between
 // walls and kerbs. Preserve the previous survey's individual tree pits.
 for(const [x,w] of [[-75.16,10.24],[-61.716,10.901],[-48.085,11.21],[-34.56,10.68],[-21.278,10.581]])
  bed(x,-29.561,w,1.356,0);
 for(const [x,w] of [[7.574,7.646],[22.839,6.317],[37.358,9.743],[53.762,9.972],[63.761,6.522]])
  bed(x,-30.131,w,2.91,1);
 for(const [x,w] of [[15.516,10.409],[33.587,10.142],[52.466,8.147],[67.732,9.382],[76.551,4.122]])
  bed(x,10.375,w,3.472,w<5?0:1);
 for(const [x,z,side] of [[-70.928,-20.363,-1],[-48.067,-20.661,-1],[-25.617,-20.303,-1],
   [8.577,-27.959,1],[34.04,-27.978,1],[51.656,-27.708,1],[-83.31,20.457,-1],
   [-28.898,20.355,-1],[-16.22,20.24,-1],[-3.641,20.325,-1],[19.757,13.18,1],
   [35.568,13.207,1],[52.453,13.103,1],[69.427,13.171,1]])bench(x,z,side);
 for(const [x,z] of [[-78.585,-20.234],[-60.68,-20.959],[-44.697,-20.593],[-22.031,-20.671],
  [-9.025,-28.217],[27.119,-27.776],[59.731,-28.174],[70.649,-20.97],
  [-86.537,20.812],[-65.615,20.821],[-44.546,20.386],[-21.067,20.735],
  [-.51,20.741],[22.082,12.889],[39.458,13.068],[61.74,13.281],[81.411,13.891]])lamp(x,z);
 for(const [x,z] of [[-83.48,-19.115],[-50.306,-20.477],[-13.757,-20.261],[11.573,-27.932],
  [56.717,-27.762],[-80.851,20.488],[-31.473,20.694],[-6.385,20.562],
  [16.959,12.976],[55.515,13.101],[76.829,13.515]])bins(x,z);
 // Restore the soil within the original edging where a footpath grazes
 // a surveyed pit. Only the top dressing overlaps the edge of the path.
 for(const [x,z] of details.trees){
  if(z>19&&z<27)slab(x,z,1.946,1.946,'#667b48',.337,'ground');
 }
 // Smaller parallel passage from the south lane towards the main row.
 for(const x of [10.51,18.145]){
  for(const z of [31.388,38.222,45.112])bed(x,z,2.134,5.295,1);
 }
 for(const z of [-43.652,-34.674,-15.119,-3.255,6.968])bed(-87.262,z,6.877,6.752,2);
 bed(-87.156,1.578,6.576,1.714,0);
 for(const z of [32.924,43.551])bed(-45.628,z,4.996,5.618,1);
 for(const [x,z] of [[-11.955,-42.241],[-11.95,-34.124],[-10.774,-49.603]])bed(x,z,2.914,5.866,1);
 bed(7.102,3.48,1.377,4.087,0);
 bed(-.957,5.33,2.161,7.09,1);
 site.root.userData.ziyuechenMiddle={pads,items,paths,trees,routes};
}
