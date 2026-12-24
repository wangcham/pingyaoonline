import {xiguanImage} from './xiguan-corridor-data.js';
import {clearanceRect} from './road-clearance.js';
import {greenAmenity} from './green-east.js';

const [ox,oz]=xiguanImage('green',183,182),yaw=.64,c=Math.cos(yaw),s=Math.sin(yaw);
export const greenNorthWorld=(u,v)=>[ox+u*c+v*s,oz-u*s+v*c];
const xyz=(u,y,v)=>{const [x,z]=greenNorthWorld(u,v);return [x,y,z];};
const ring=(x,z,w,d)=>clearanceRect(...greenNorthWorld(x,z),w,d,yaw);
export const greenNorthStops=[
 ["斜向楼排全景",[1.18,104.36,20.52],[1.28,0.41,11.94]],
 ["西端窄巷",[-62.81,2.09,20.39],[-39.65,1.41,21.19]],
 ["西楼入口",[-46.42,2.08,23.31],[-46.42,1.97,17.03]],
 ["老楼背后",[-54.72,2.21,25.69],[-28.46,1.57,39.14]],
 ["树荫慢行道",[-38.34,2.13,21.03],[8.78,1.18,20.85]],
 ["中央小游园",[-4.02,39.14,39.15],[-3.11,0.58,31.6]],
 ["滑梯与爬梯",[-2.04,2.14,26.87],[-7.1,1.61,32.46]],
 ["秋千",[0.61,2.13,28.01],[5.89,1.79,33.23]],
 ["游园夜色",[7.73,2.27,21.16],[-3.88,1.88,32.77]],
 ["中楼单元门",[-4.53,2.21,15.49],[-4.57,2.12,9.12]],
 ["中楼花架",[5.79,2.21,20.71],[1.69,1.77,15.53]],
 ["下沉树池",[23.48,2.12,21.13],[15.39,1.16,15.75]],
 ["连接中区",[24.77,2.03,20.83],[36.61,1.61,26.61]],
 ["转角小路",[30.51,2.16,16.15],[30.48,1.83,-4.5]],
 ["东楼院路",[33.16,2.11,0.16],[73.29,1.62,0.19]],
 ["转角小花园",[63.82,2.21,0.08],[71.13,1.15,7.26]],
 ["斜楼背街",[-57.21,2.21,-10.95],[17.72,1.38,-10.78]],
 ["沿东南线",[2.97,2.21,-11.38],[-36.18,1.54,-11.29]],
 ["侧巷夜景",[-25.94,2.18,18.66],[-26.37,1.79,-7.47]],
 ["临路鸟瞰",[22.32,89.16,-53.42],[10.21,0.37,8.77]]
].map(([title,eye,target],i)=>({name:'绿色都城西北 · '+title,id:'green-north-'+i,eye:xyz(...eye),target:xyz(...target),
 keywords:'绿色都城 西北 东南线 游园 秋千 滑梯 '+title,address:'东南线内侧三排斜楼。按原屋顶范围修剪，楼高、游园和院内设施为估绘'}));

export function greenNorthPlan(buildings){
 const rows=buildings.filter(b=>b.diagonal).sort((a,b)=>a.diagonal.l-b.diagonal.l).map((b,i)=>{
  const {l,r,s:front,n:back}=b.diagonal,count=Math.round(b.w/12),span=b.w/count;
  const doors=Array.from({length:count},(_,j)=>l+(j+.5)*span);
  return {id:b.id,number:25+i,back,front,span,doors,world:greenNorthWorld};
 });
 const paving=[];
 const pad=(poly,color='#a2a398',y=.225,kind='pavers')=>paving.push({ring:poly.map(p=>greenNorthWorld(...p)),color,y,kind});
 const rect=(l,r,n,s,...rest)=>pad([[l,n],[r,n],[r,s],[l,s]],...rest);
 // Rear access steps north to stay between the eastern block and the road.
 pad([[-64.39,-12.92],[27.15,-16.95],[27.15,-9.09],[-64.39,-9.09]]);
 rect(-64.39,-23.69,-9.09,3.02);
 rect(-28.36,-23.69,3.02,17.19);
 rect(27.17,31.99,-19.14,9.09);
 pad([[31.99,-19.14],[78.67,-22.25],[78.67,-16.61],[31.99,-16.61]]);
 rect(-28.36,27.17,9.09,17.19);
 rect(27.17,31.99,9.09,17.19);
 // The neighbouring rows are turned by 0.47 radians. Follow their
 // actual rear walls and the open end of the last central courtyard.
 pad([[31.99,-3.23],[78.67,-3.23],[78.67,17.71],[48.41,2.33],[40.85,17.19],[31.99,17.19]]);
 pad([[-64.39,17.19],[40.85,17.19],[30.89,36.89],[22.58,53.33],[10.02,60.79],[-64.39,23.05]]);
 const lane=['#828989',.239,'asphalt'];
 rect(-64.37,32.01,19.35,22.56,...lane);
 rect(28.39,31.72,-1.29,19.35,...lane);
 rect(31.72,78.65,-1.29,1.73,...lane);
 rect(-27.68,-24.34,-10.43,19.35,...lane);
 rect(-64.28,28.39,-12.37,-9.93,'#8c8e83',.235);
 pad([[25.78,22.56],[31.99,22.56],[37.16,25.07],[35.56,28.22]],...lane);
 return {paving,rows};
}

export function addGreenNorth(site,plan){
 const fixtures=[],pads=[],beds=[];
 const box=(tone,u,y,v,w,h,d,a=0,pitch=0,roll=0)=>site.box(tone,...xyz(u,y,v),w,h,d,yaw+a,pitch,roll);
 const part=(kind,tone,u,y,v,w,h,d)=>site.part(kind,tone,...xyz(u,y,v),w,h,d,yaw);
 const glass=(tone,u,y,v,w,h,d)=>site.glass(tone,...xyz(u,y,v),w,h,d,yaw);
 function pave(r,tone,y,kind='pavers'){
  const mesh=site.surface(r,tone,y,kind);
  mesh.name='绿色都城 · 斜排小路';mesh.userData.walkableStairs=true;pads.push(r);
 }
 for(const q of plan.paving)pave(q.ring,q.color,q.y,q.kind);
 const feature=(kind,x,z,w,d)=>fixtures.push({kind,x,z,ring:ring(x,z,w,d)});
 const steel='#435959',wood='#9a6746',cream='#dfd7b9';
 function bench(x,z){
  feature('bench',x,z,2.67,.77);
  for(const k of [-1,1]){
   box(steel,x+k*1.047,.491,z,.103,.498,.591);
   box(steel,x+k*1.047,1.037,z-.292,.094,.79,.071);
  }
  for(let j=-2;j<=2;j++)box(wood,x,.737,z+j*.127,2.55,.083,.116);
  for(let j=0;j<3;j++)box(wood,x,1.014+j*.143,z-.294,2.56,.127,.081);
 }
 function lamp(x,z){
  feature('lamp',x,z,.52,.54);
  part('stem',steel,x,2.217,z,.108,3.959,.108);
  part('stem',steel,x,.476,z,.285,.454,.282);
  box(steel,x,4.174,z,.531,.078,.522);
  site.lampGlass('#f5dfb3',...xyz(x,4.404,z),.384,.421,.392,yaw);
  box(steel,x,4.646,z,.622,.117,.602);
  for(const k of [-1,1])for(const t of [-1,1])box(steel,x+k*.187,4.413,z+t*.186,.031,.451,.03);
 }
 function bins(x,z){
  feature('bins',x,z,1.96,.93);
  for(const k of [-1,1]){
   const u=x+k*.377;
   box(k>0?'#346a78':'#4c5857',u,.796,z,.694,1.03,.647);
   for(const t of [-1,1]){
    box('#263435',u,1.129,z+t*.333,.536,.167,.03);
    box('#d6ded1',u,.775,z+t*.334,.261,.121,.031);
   }
   box(steel,x+k*.811,.885,z,.065,1.32,.38);
  }
  box('#748076',x,1.553,z,1.828,.12,.841);
 }
 function bed(x,z,w,d){
  const i=beds.length,trees=Math.max(1,Math.round(w/5.5));
  feature('tree',x,z,w+.15,d+.15);
  beds.push(ring(x,z,w,d));
  box('#637c49',x,.303,z,w,.158,d);
  for(const k of [-1,1]){
   box('#a6a896',x+k*w/2,.326,z,.109,.2,d);
   for(let j=0;j<Math.ceil(w);j++){
    const dx=x+w*((j+.5)/Math.ceil(w)-.5);
    box('#aaa99b',dx,.32,z+k*d/2,w/Math.ceil(w)-.012,.205,.097);
    part('foliage',j%3?'#597442':'#708b52',dx,.565,z+k*(d/2-.431),1.267,.583,.912);
    if((i+j)%3===0)part('globe',k===1?'#dec070':'#cd8a87',dx,.876,z+k*(d/2-.431),.207,.16,.19);
   }
  }
  for(let j=0;j<trees;j++){
   const u=x+w*((j+.5)/trees-.5),[px,pz]=greenNorthWorld(u,z);
   site.trees.tree({x:px,z:pz,height:5.2+(i+j)%4*.63,crown:3.781,base:.373},1107*i+j);
   part('stem','#e5dfd0',u,.79,z,.495,.846,.495);
  }
 }
 for(const b of [[-56,-4.1,11,3.68],[-42,-4.1,9.13,3.68],[-33.41,-4.1,4.21,3.68],
  [-49.81,25.4,6.12,2.31],[-37,28,8.38,4],[-24,29.01,8.54,4.71],[-18.33,40,6.28,3.17],
  [-10.955,15.39,6.71,3.72],[14.48,15.44,6.83,3.84],[24.24,15.44,3.47,3.84],
  [15.85,30.08,3.9,10.55],[24.74,34.92,5.7,8.87],[14.41,49.34,6.92,3.88],[2.61,49.46,8.63,3.62],
  [57.67,4.11,4,2.25],[69,6.34,9.22,3.77],[76.09,11.49,3.61,4.69]])bed(...b);
 for(const p of [[-57.31,-1.446],[-34.51,25.01],[-24.11,25.41],[-10.65,18.04],[14.16,18.12],[15.29,37.76],[-5.56,43.08],[2.92,43.05],[67.01,9.23]])bench(...p);
 for(const p of [[-62.6,.56],[-44.83,24.51],[-20.79,23.86],[6.54,16.29],[-14.39,27.72],[11.12,26.03],[9.11,44.37],[21.28,31.42],[62.13,4.85],[76.95,5.41]])lamp(...p);
 for(const p of [[-29.86,-4.17],[-40.57,24.39],[-15.24,12.42],[19.72,28.48],[71.23,9.36]])bins(...p);
 feature('pergola',1.74,15.36,6.57,3.67);
 greenAmenity(site,{box,part,glass},'pergola',1.74,15.36);
 // A low, open rail separates the rear gardens from the road.
 // Leave openings aligned with both staggered passages.
 for(const [l,r,z] of [[-64.18,-30.37,-12.71],[-22.19,25.67,-14.52],[46.41,78.35,-20.66]]){
  const bays=Math.ceil((r-l)/2.875),span=(r-l)/bays;
  feature('rail', (l+r)/2,z,r-l+.279,.336);
  for(let j=0;j<=bays;j++){
   const x=l+j*span;
   box(steel,x,.973,z,.107,1.484,.1);
   box('#a6a594',x,.457,z,.248,.441,.237);
   box('#787d70',x,1.736,z,.149,.074,.152);
   if(j===bays)continue;
   for(const y of [.573,1.563])box(steel,x+span/2,y,z,span,.086,.077);
   for(let k=1;k<=10;k++)box(steel,x+k*span/11,1.057,z,.037,.916,.041);
  }
 }
 // Soft tiled play area, with a covered platform, steps and low chute.
 feature('play',-1.25,33.6,21,13.5);
 pave(ring(-1.25,33.6,21,13.5),'#c79b79',.241);
 for(let i=-6;i<=6;i++)for(let j=-4;j<=4;j++){
  const paint=Math.abs(i+2*j)%7===0?'#c8a566':i<=0?j%3?'#689793':'#769e91':j%3?'#b87964':'#b78467';
  box(paint,-1.25+i*1.58,.259,33.6+j*1.46,1.571,.035,1.452);
 }
 const red='#cb6649',gold='#e5af4e',teal='#337d77';
 box(teal,-7,1.814,33,1.71,.182,1.68);
 for(const k of [-1,1]){
  for(const t of [-1,1]){
   part('stem',teal,-7+k*.76,2.086,33+t*.75,.123,3.615,.123);
   part('stem',gold,-7+k*.76,.451,33+t*.75,.245,.368,.245);
  }
  box(red,-7,4.117,33+k*.535,2.421,.163,1.258,0,k*.471);
  box(gold,-7,2.822,33+k*.749,1.45,.092,.083);
  for(let j=-3;j<=3;j++)box(gold,-7+j*.183,2.333,33+k*.749,.051,.883,.055);
  box(teal,-8.834,1.748,33+k*.522,2.787,.086,.079,0,0,.632);
  for(let j=0;j<6;j++)box(teal,-9.825+j*.367,.973+j*.27,33+k*.522,.061,.797,.066);
 }
 for(let j=0;j<6;j++)box(gold,-9.811+j*.368,.513+j*.257,33, .408,.108,1.015);
 const chute=[[-6.19,1.885],[-5.58,1.856],[-3.071,.672],[-2.59,.561],[-1.786,.541]];
 for(let i=1;i<chute.length;i++){
  const [u,y]=chute[i-1],[x,h]=chute[i],a=Math.atan2(h-y,x-u),w=Math.hypot(x-u,h-y);
  box(gold,(x+u)/2,(h+y)/2,33,w+.039,.124,1.049,0,0,a);
  for(const k of [-1,1])box(red,(x+u)/2,(h+y)/2+.107,33+k*.541,w+.082,.254,.099,0,0,a);
 }
 for(const k of [-1,1])part('stem',teal,-2.416,.414,33+k*.334,.142,.288,.137);
 // Two suspended seats, clear of the chute on a separate colour of mat.
 box(teal,4.65,3.21,33.47,5.21,.141,.157);
 for(const k of [-1,1]){
  const x=4.65+k*2.304;
  for(const t of [-1,1]){
   box(teal,x,1.777,33.47+t*.682,.131,3.215,.145,0,-t*.441);
   part('stem',red,x,.377,33.47+t*1.34,.286,.205,.282);
   const u=4.65+k*1.103+t*.371;
   part('stem',steel,u,2.062,33.47,.035,2.133,.035);
   part('stem',gold,u,3.157,33.47,.158,.168,.159);
  }
  box(k===1?red:gold,4.65+k*1.103,.934,33.47,.84,.131,.379);
 }
 return {rows:plan.rows,fixtures,pads,beds};
}
