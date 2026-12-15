import {liugenRowFrame,createLiugenRowKit} from './liugen-west.js';
import {addKerbsideCars} from './kerbside-cars.js';

const rim=liugenRowFrame(.65),straight=liugenRowFrame(.18);
export const liugenRimPoint=rim.world;
export const liugenRimStops=[
 ["西北斜楼全景",[-72,102,-143],[-72,0,-157]],
 ["斜巷西口",[-139,2.24,-162.51],[-25,2.51,-162.51]],
 ["西楼门前",[-109.15,2.21,-162.47],[-109.14,2.73,-174.12]],
 ["西山墙",[-139.68,2.13,-173.23],[-135.21,3.32,-180.6]],
 ["东楼单元门",[-54.26,2.22,-167],[-54.26,2.02,-175.66]],
 ["东楼晾台",[-32.56,2.18,-162.42],[-39.31,6.03,-176.15]],
 ["斜巷东口",[-10.83,2.18,-162.36],[-122.6,2.1,-162.46]],
 ["东楼山墙",[-10.95,2.15,-179.64],[-16.1,3.67,-184.17]],
 ["夜间归家",[-83.04,2.18,-162.46],[-29.97,2.43,-165.45]],
 ["楼后窄路",[-22.58,2.26,-200.55],[-118,1.96,-200.53]],
 ["北侧休息处",[-74.84,2.19,-200.71],[-68.62,1.85,-195.68]],
 ["斜巷转角",[-139.45,2.2,-166.56],[-134,3.06,-155.33]],
 ["楼间三角地",[-51,49,-138],[-51,0.54,-145]],
 ["回收点",[-27.9,2.17,-151.5],[-37.9,1.64,-147.3]],
 ["分类桶",[-32.17,2.06,-152.55],[-34.48,1.35,-148.2]],
 ["回收棚侧面",[-45.82,2.19,-151.43],[-40.31,1.49,-148.34]],
 ["东侧纵巷",[-11.94,2.2,-137.4],[-10.49,2.2,-189.23]],
 ["三角地花园",[-53.9,2.16,-151.48],[-46.82,1.92,-142]],
 ["楼间夜灯",[-23.15,2.17,-162.4],[-42.3,2.07,-151.75]],
 ["西北院回看",[-135.11,56,-99.3],[-70,1.6,-163.19]],
 ["西北院南楼",[-60.7274,48,-115.6082],[-54.4187,1,-128.0278]],
 ["南楼西口",[-94.6949,2.17,-133.0644],[-30.3326,2.48,-100.3706]],
 ["南楼单元门",[-55.5952,2.2,-113.1919],[-52.3204,2.12,-119.705]],
 ["南楼东侧",[-20.5746,2.17,-105.228],[-23.7951,3.07,-113.5936]]
].map(([title,eye,target],i)=>{
 const world=([u,y,v])=>{const [x,z]=rim.world(u,v);return [x,y,z];};
 return {name:'柳根花园 · '+title,eye:world(eye),target:world(target),id:'liugen-rim-'+i,
  keywords:'柳根花园 西北 斜楼 三角地 回收点 分类桶 '+title,address:'柳根花园西北角 · 屋顶方向依据图幅，单元划分、绿化、分类设施均为估绘'};
});

export function isLiugenRimRow(b){
 const [x,z]=rim.local([b.x,b.z]);
 return b.frame==='garden'&&b.type==='residential'&&(
  (b.angle===rim.yaw&&x>-115&&x<-40&&z<-176)||
  (b.angle===straight.yaw&&x>-57&&x<-50&&z>-132&&z<-125)
 );
}

export function insideLiugenRim(ring){
 // South side tapers to the two older blocks on the other street grid.
 return ring.some(p=>{
  const [x,z]=rim.local(p);
  const [a,b]=straight.local(p);
  if(a>-148&&a<-63&&b>-101&&b<-77)return true;
  return x>-143&&x<-6&&z>-205&&z<(x<-81?Math.min(-134,-84+.508*x):Math.min(-115,-112+.508*x));
 });
}

export function addLiugenRim(site,survey,ground,distant,buildings){
 const {box,part,glass,slab,xyz,toSite,rows,roads,walks,fixtures,cars,record,connectRows,road,bed,seat,lamp,bin,shelter,parked}=createLiugenRowKit(site,ground,distant,rim);
 const paving=(polygon,colour,y)=>ground.polygon(polygon.map(p=>toSite(...p)),colour,y,'courtyard');
 paving([[-142,-181],[-134,-201],[-99,-204],[-6,-204],[-6,-118],[-18,-118],[-79,-150],[-86,-136],[-107,-134],[-141,-151]],'#95998e',.299);
 // The overview trace at the two north ends ran through the gables.
 // Bend at each wall, retaining both connections further south.
 const main=survey.lanes.find(l=>l.width===5&&l.points.length===5);
 const [u,v]=rim.local(main.points[1]);
 road(-139.7,-162.46,-10.74,-162.46,4.71,.349);
 road(-129.21,-200.61,-10.74,-200.61,3.96,.345);
 road(-139.7,-189.48,-139.7,-157,4.41,.352);
 road(-139.7,-157,-138.76,-155.33,4.18,.353);
 road(-139.7,-189.48,-131.74,-199.39,3.84,.343);
 road(-131.74,-199.39,-129.21,-200.61,3.84,.342);
 road(-10.74,-200.62,-10.74,-162.46,4.985,.354);
 road(-10.74,-162.46,u,v,4.985,.355);
 // Keep the paved route to the collection shelter continuous.
 road(-91.55,-162.46,-91.55,-139.55,3.485,.344);
 road(-68,-151.68,-11.64,-151.68,3.628,.341);
 road(-55.86,-162.46,-55.86,-151.68,3.288,.342);
 for(const [x,z] of [[-131,-164.07],[-94,-164.07],[-67.4,-164.07],[-42,-164.07],[-17,-164.07],[-101,-199.31],[-51,-199.31],[-12.34,-183],[-10.2,-141]]){
  box('#4a5654',x,.359,z,.773,.031,.432);
  for(let j=-3;j<=3;j++)box('#9c9d8f',x+j*.092,.382,z,.041,.022,.36);
 }
 connectRows(survey,buildings.filter(b=>b.angle===rim.yaw),[-162.46,-162.46],[1],({i,j,n,x,step,key,mid})=>{
  const rear=i?-194.28:-195.71;
  if(j===2||(!i&&j===5))shelter(x,rear,key);
  else if(j%2)parked(x,rear,key);
  else bed(x+(i&&!j?1.57:0),rear,i&&!j?5.19:step-1.952,i?5.53:3.83,key+17);
  if(j%3===1)seat(x,i?-197.895:-198.15);
  if(j%3===0)lamp(x+step*.39,-198.183);
  if(j===n-1)return;
  const z=i?-168.75:-169.82;
  bed(mid,z,step-3.646,i?4.42:5.324,key+13);
  if(j===0||j===n-2)bin(mid-1.78,-165.638);
  else seat(mid-1.585,-165.638);
  lamp(mid+2.48,-165.638);
 });
 for(let j=0;j<9;j++)bed(-105+j*10.58,-203.59,9.614,1.702,j+64,j%2===1);
 // West triangle. Provide parking by the drive and small planted islands
 // around a path to the gap between the older blocks.
 for(const [i,x] of [-132,-123,-114,-105,-97,-84,-75,-65,-49,-39,-29,-19.92].entries()){
  if(!i)lamp(x,-158.49);
  else if(i===2||i===6||i===10)shelter(x,-156.72,13+i);
  else if(i%3===0)parked(x,-156.72,12+i);
  else bed(x,-156.72,7.224,4.66,i+112);
 }
 for(const [i,[x,z,w,d]] of [
  [-118.07,-151.79,5.2,2.616],[-107.48,-148.71,9.56,6.431],
  [-99,-149.12,5.37,5.33],[-87.36,-148.54,3.132,6.746],[-98.85,-141.97,5.312,3.606]
 ].entries())bed(x,z,w,d,147+i);
 seat(-107.48,-144.43);lamp(-104.24,-144.47);bin(-95.63,-145.21);
 for(const [i,[x,z,w,d]] of [
  [-60.91,-147.39,7.821,3.619],[-51.66,-145.52,7.943,6.038],[-23.09,-146.95,7.241,3.826],
  [-45.42,-139.774,6.416,3.37],[-35.76,-139.459,9.737,5.994],[-23.46,-139.682,6.616,5.786],
  [-28.15,-132.26,8.143,4.42],[-20.9,-130.46,3.9,7.953]
 ].entries())bed(x,z,w,d,189+i);
 seat(-39.26,-134.65);seat(-29.94,-144.64);lamp(-53.7,-141.36);lamp(-22.93,-135.72);
 lamp(-46.44,-148.74);lamp(-23.45,-149.514);
 slab(-34.42,-155.58,2.213,13.083,'#b6ae9c',.331);
 for(const side of [-1,1])slab(-34.42+1.014*side,-155.58,.083,13.083,'#84847a',.335);
 // Four coloured wheeled bins, a paper compartment and a clothes return.
 // Signs face the footpath. The cubby keeps loose cardboard off the street.
 const iron='#324a49',silver='#a9b4ac',cream='#e2e6d5';
 const label=(text,x,y,z,w,h,t)=>site.sign(text,...xyz(x,y,z),w,h,rim.yaw+Math.PI,t,'#fff5da');
 const x=-37.61,z=-147.396;
 record('collection',x,z,12.747,3.893);
 slab(x,z,12.744,3.883,'#888f87',.329);
 for(let i=-2;i<=2;i++){
  const u=x+i*2.995;
  box(iron,u,1.742,z+.98,.143,2.815,.157);
  box('#c1bdaa',u,.561,z+.98,.319,.448,.34);
  if(i!==2)box('#779084',u+1.507,1.651,z+1.022,2.953,2.136,.088);
 }
 for(const k of [-1,1])box(iron,x+k*5.99,1.752,z-1.29,.143,2.86,.153);
 box('#456b63',x,3.226,z,12.68,.173,3.825);
 for(let i=-16;i<=16;i++)box('#81968c',x+i*.38,3.333,z,.056,.083,3.815);
 box(iron,x,2.884,z-1.74,12.526,.537,.205);
 for(const side of [-1,1]){
  glass('#f7deb0',x+side*3.02,3.062,z,1.18,.127,.213);
  part('stem','#e6d596',x+side*5.56,.758,z-1.413,.174,.857,.174);
  part('stem','#99554a',x+side*5.56,.892,z-1.413,.181,.119,.181);
 }
 label('生活垃圾分类投放点',x+2.64,2.883,z-1.853,4.445,.504,iron);
 label('旧物回收',x-3.19,2.883,z-1.853,2.363,.498,iron);
 const bins=[['其他垃圾','#505d62'],['厨余垃圾','#27754f'],['可回收物','#256188'],['有害垃圾','#a53d37']];
 for(const [i,[name,tone]] of bins.entries()){
  const u=x+.66+i*1.396;
  box(tone,u,1.056,z,.941,1.115,.854);
  box('#22342f',u,1.59,z-.253,.921,.194,.442);
  box(tone,u,1.777,z-.038,1.018,.135,.994,0,-.158);
  box(silver,u,1.739,z-.538,.446,.074,.054);
  label(name,u,1.242,z-.441,.878,.261,tone);
  for(const k of [-1,1]){
   part('globe','#232927',u+k*.397,.499,z+.273,.193,.318,.328);
   box('#25362f',u+k*.309,.74,z-.443,.037,.375,.042);
  }
  box(silver,u,.52,z-.576,.46,.083,.313);
 }
 box('#477667',x-4.07,1.487,z,2.324,2.245,1.426);
 box('#344b48',x-4.07,2.639,z,2.412,.178,1.532);
 box(iron,x-4.07,2.104,z-.762,1.863,.384,.123);
 box(silver,x-4.07,2.274,z-.861,1.831,.133,.335,0,-.37);
 label('旧衣回收',x-4.07,1.625,z-.74,1.859,.428,'#477667');
 box('#5c8878',x-4.07,.943,z-.74,1.748,.797,.09);
 box(silver,x-3.35,1.065,z-.821,.087,.246,.099);
 for(const k of [-1,1])box(iron,x-1.473+k*.994,1.148,z,.077,1.561,1.552);
 for(const y of [.47,1.49])box('#658279',x-1.473,y,z,2.05,.135,1.549);
 for(let i=0;i<11;i++){
  box(i%2?'#bb9460':'#997448',x-1.483+.052*Math.cos(i),.59+i*.075,z,1.735-.137*(i%3),.066,1.28,Math.sin(i)*.093);
 }
 for(const k of [-1,1])box('#e9d0a1',x-1.475+k*.452,.978,z,.044,.918,1.49);
 label('纸板',x-1.473,1.591,z-.827,1.09,.293,iron);
 // A third building faces the west drive. Its rear edge defines the
 // south side of the wedge and follows the other roof grid.
 const lower=createLiugenRowKit(site,ground,distant);
 lower.slab(-106.47,-81.263,81.9,7.07,'#9b9b8e',.303,'courtyard');
 lower.slab(-106.47,-100.63,67.86,2.887,'#969789',.315);
 lower.slab(-68.04,-85.94,7.74,21.91,'#989989',.307,'courtyard');
 lower.slab(-144.46,-89.73,7.65,23.88,'#9a9a8f',.306,'courtyard');
 lower.road(-144.82,-82.98,-144.82,-75.75,3.486,.357);
 lower.road(-66,-95.34,-66,-75.75,4.684,.358);
 lower.connectRows(survey,buildings.filter(b=>b.angle===straight.yaw),[-75.75],[],({j,n,mid,step})=>{
  if(j===n-1)return;
  lower.bed(mid,-79.34,step-6.789,2.008,j+203,j===1||j===3);
  lower.lamp(mid-3.148,-79.35);
  if(j%2===0)lower.bin(mid+3.456,-79.35);
 });
 lower.seat(-138.12,-79.03);
 lower.seat(-74.95,-79.1);
 const meshes=addKerbsideCars(site.root,cars,.355);
 for(const m of meshes)m.userData.liugenRimCar=true;
 return {rows,roads,fixtures,walks,cars,lower:{rows:lower.rows,roads:lower.roads,fixtures:lower.fixtures,walks:lower.walks},bins:bins.map(([name])=>name)};
}
