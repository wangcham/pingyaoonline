import {xiguanImage} from './xiguan-corridor-data.js';
import {clearanceRect} from './road-clearance.js';

// The surveyed pixel is the original sign position. The alley between the
// facing gables is about five metres west of it. Join that opening to the
// mapped internal drive without moving either row of buildings.
const [gx,gz]=xiguanImage('green',402,516),a=.17,c=Math.cos(a),sn=Math.sin(a);
export const greenGateWorld=(u,v)=>[gx+u*c+v*sn,gz-u*sn+v*c];
const view=([u,y,v])=>{const [x,z]=greenGateWorld(u,v);return [x,y,z];};
export const greenGateStops=[
 ["南口全景",[-1.16,47.17,26.52],[-3.52,0.51,-5.82]],
 ["上西关街北望",[-5.07,2.16,23.07],[-5.22,2.68,-3.14]],
 ["街巷向内",[-4.96,2.15,8.32],[-5.37,2.62,-2.02]],
 ["门额",[-4.83,2.08,5.67],[-5.33,3.62,-1.35]],
 ["西侧门柱",[-6.22,2.11,3.63],[-9.77,1.83,-0.76]],
 ["门房与步行口",[-4.22,2.03,4.78],[0.43,1.82,-1.31]],
 ["门房窗口",[-2.27,1.91,1.48],[0.91,1.62,-0.89]],
 ["人行小门",[-1.91,2.06,3.71],[-1.92,1.53,-3.93]],
 ["南门夜景",[-4.83,2.18,9.43],[-5.63,2.73,-1.45]],
 ["北向通道",[-5.19,2.02,-2.56],[-7.13,1.48,-28.75]],
 ["向街上看",[-7.08,2.15,-11.46],[-5.1,2.17,6.55]],
 ["小区公告栏",[-10.63,2.03,4.41],[-14.66,1.77,-0.51]],
 ["花坛与石沿",[-13.43,2.13,6.25],[-24.34,1.12,2.21]],
 ["快递柜",[-1.98,2.02,-7.01],[1.57,1.39,-4.54]],
 ["院内向西",[-6.12,2.2,-4.91],[-22.37,1.82,-4.59]],
 ["门前向东",[-9.02,2.13,4.14],[11.49,1.57,3.52]],
 ["东侧步道",[16.32,2.07,4.86],[0.71,1.52,1.8]],
 ["门房内侧",[-3.39,2.09,-8.76],[1.71,1.56,-3.35]],
 ["夜归路",[-6.89,2.02,-13.18],[-5.28,2.09,2.69]],
 ["门区俯视",[-5.48,26.72,3.94],[-5.63,0.73,-3.52]]
].map(([title,eye,target],i)=>({name:'绿色都城 · '+title,id:'green-gate-'+i,eye:view(eye),target:view(target),
 keywords:'绿色都城 南门 上西关街 门房 入口 '+title,address:'上西关街北侧 · 按楼排和道路估绘，门楼、围栏和街具为推测'}));

export function addGreenGate(site){
 const at=greenGateWorld,slate='#555e5b',sand='#c6b9a2',iron='#394949',stone='#888980',green='#345d51';
 const box=(tone,u,y,v,w,h,d,yaw=0,pitch=0,roll=0)=>site.box(tone,...xyz(u,y,v),w,h,d,a+yaw,pitch,roll);
 const xyz=(u,y,v)=>{const [x,z]=at(u,v);return [x,y+site.ground(x,z),z];};
 const glass=(tone,u,y,v,w,h,d)=>site.glass(tone,...xyz(u,y,v),w,h,d,a);
 const part=(shape,tone,u,y,v,w,h,d)=>site.part(shape,tone,...xyz(u,y,v),w,h,d,a);
 const sign=(text,u,y,v,w,h,base,ink,yaw=0)=>{
  const label=site.sign(text,...xyz(u,y,v),w,h,a+yaw,base,ink);
  label.name='绿色都城 · '+text;return label;
 };
 const paving=[],footprints=[];
 function pad(u,v,w,d,tone,y,kind='pavers'){
  const ring=clearanceRect(...at(u,v),w,d,a);
  const mesh=site.surface(ring,tone,y,kind);mesh.name='绿色都城 · 南门铺装';
  mesh.userData.walkableStairs=true;paving.push(ring);
 }
 const solid=(u,v,w,d)=>footprints.push(clearanceRect(...at(u,v),w,d,a));
 // The public street is at v ≈ 22.07. Stop the apron at its near kerb.
 pad(-5.04,14.67,5.82,14.57,'#9e9f98',.196);
 pad(-5.04,19.44,42.12,4.91,'#a99989',.184);
 pad(-4.05,1.79,57.69,11.73,'#aaa69b',.223);
 pad(-6.344,-4.29,8.119,19.14,'#9a9b94',.232);
 pad(-21.35,-7.45,22.082,6.87,'#a19e91',.226);
 pad(-.271,-8.867,5.141,10.209,'#9d9d92',.229);
 const drive=[[-5.04,21.705],[-5.04,7.47],[-5.917,1.95],[-6.128,-2.67],[-7.04,-8.25],[-7.016,-13.522]];
 for(let i=1;i<drive.length;i++){
  const [x,z]=drive[i-1],[u,v]=drive[i],ring=[at(x-2.269,z),at(x+2.269,z),at(u+2.269,v),at(u-2.269,v)];
  const mesh=site.surface(ring,'#797e7a',.241,'asphalt');
  mesh.name='绿色都城 · 南门车道';mesh.userData.walkableStairs=true;paving.push(ring);
  for(const k of [-1,1]){
   const du=k*2.134;
   box('#d7d4c0',(u+x)/2+du,.252,(v+z)/2,.071,.013,Math.hypot(v-z,u-x),Math.atan2(x-u,z-v));
  }
 }
 for(const v of [6.77,17.43]){
  box('#595f5b',-5.06,.256,v,4.47,.028,.319);
  for(let i=-13;i<=13;i++)box('#353e3e',-5.06+i*.162,.273,v,.091,.012,.233);
 }
 for(const [v,mid] of [[-3.42,-6.26],[3.24,-5.72]])for(let j=-5;j<=5;j++)box(j%2?'#dcad42':'#384443',mid+j*.363,.273,v,.352,.053,.267);
 for(const u of [-7.54,-2.47])for(let i=0;i<6;i++)box('#dbbf77',u,.219,9.201+i*1.291,.268,.038,.974);
 // Faced masonry gate and an independent pedestrian opening.
 const z=-1.218;
 for(const u of [-9.57,-.76]){
  solid(u,z,.91,1.171);
  box(slate,u,.557,z,.894,.65,1.126);
  box(sand,u,2.748,z,.826,3.866,1.028);
  for(let i=0;i<8;i++)box('#a89d87',u,1.12+i*.432,z,.846,.027,1.043);
  for(const side of [-1,1]){
   box(green,u,2.406,z+side*.532,.516,2.88,.058);
   for(const sign of [-1,1])box('#ceac66',u+sign*.225,2.403,z+side*.57,.019,2.844,.024);
   site.fixtureGlass('#e3c597',...xyz(u,3.204,z+side*.602),.24,.672,.095,a);
   for(const y of [2.827,3.589])box(slate,u,y,z+side*.624,.37,.086,.172);
  }
  box(stone,u,4.46,z,1.11,.25,1.316);
 }
 box(green,-5.165,4.591,z,9.92,1.027,1.064);
 box('#9d8b67',-5.165,4.079,z,10.178,.102,1.244);
 box('#454f4c',-5.165,5.129,z,10.726,.176,1.812);
 for(const k of [-1,1]){
  box('#73796c',-5.165,5.329,z+k*.486,10.91,.111,1.116,0,k*.283);
  box('#394340',-5.165,5.192,z+k*1.026,11.015,.104,.124);
  for(let j=-25;j<=25;j++)box('#555e58',-5.165+j*.209,5.405,z+k*.486,.044,.064,1.105,0,k*.283);
  for(const h of [4.178,5.012])box('#cbb078',-5.165,h,z+k*.551,9.819,.043,.037);
 }
 box('#58615e',-5.165,5.541,z,10.846,.129,.172);
 sign('绿 色 都 城',-5.165,4.594,z+.547,5.688,.791,'#243f38','#f8dfa3');
 sign('一 路 平 安',-5.165,4.594,z-.547,5.688,.791,green,'#f0d6a0',Math.PI);
 for(const u of [-8.182,-5.123,-2.198])site.fixtureGlass('#ffe2ad',...xyz(u,4.006,z),.532,.046,.371,a);
 // Fold the gate against its post. Keep both the drive and wicket clear.
 solid(-3.317,z,.436,1.039);
 box(slate,-3.317,1.213,z,.336,1.981,.338);
 box('#ddd0a1',-3.317,2.228,z,.437,.108,.438);
 box('#2e393e',-3.317,1.468,z+.211,.246,.399,.102);
 glass('#7ec39c',-3.317,1.543,z+.274,.176,.12,.037);
 for(let i=0;i<7;i++)box(iron,-3.145,1.179,z-.241*i,.043,1.763,.051);
 for(const y of [.42,1.912])box(slate,-3.146,y,z-.721,.073,.093,1.529);
 box('#d69a3e',-8.578,.854,z,.462,1.227,.53);
 box('#474c4c',-8.578,1.472,z,.47,.093,.544);
 box('#ece0c2',-8.441,2.546,z+.315,.126,2.366,.096,0,0,-.073);
 for(let j=0;j<5;j++)box('#aa4839',-8.504+j*.032,1.68+j*.429,z+.315,.134,.205,.108,0,0,-.073);
 // Glazed gatehouse and a bank of lockers facing the courtyard.
 solid(1.347,-2.291,3.284,3.042);
 box('#737875',1.347,1.753,-2.291,3.284,3.042,3.042);
 box('#b2b7ae',1.347,.769,-2.291,3.387,1.051,3.108);
 box(green,1.347,3.295,-2.291,3.781,.281,3.539);
 box('#8e9389',1.347,3.483,-2.291,3.878,.103,3.672);
 for(const side of [-1,1]){
  for(let j=0;j<3;j++){
   glass('#768989',1.347+(j-1)*1.026,2.125,-2.291+side*1.534,.97,1.576,.048);
   glass('#708583',1.347+side*1.653,2.125,-2.291+(j-1)*.94,.051,1.576,.89);
  }
  for(const h of [1.319,2.633,2.966]){
   box('#c7ccc1',1.347,h,-2.291+side*1.572,3.336,.059,.065);
   box('#c7ccc1',1.347+side*1.705,h,-2.291,.065,.059,3.144);
  }
 }
 for(const side of [-1,1])for(const dx of [-.524,.524])box('#b7bdb1',1.347+dx,2.127,-2.291+side*1.57,.057,1.64,.049);
 box('#394848',3.064,1.461,-2.191,.141,2.447,1.038);
 glass('#8d9b96',3.142,1.979,-2.191,.032,1.164,.885);
 box('#66716d',3.143,.811,-2.191,.031,.919,.887);
 box('#d1c5a2',3.184,1.289,-1.903,.069,.389,.039);
 box('#999e90',3.358,.297,-2.191,.741,.147,1.473);
 sign('门 卫 室',1.36,1.018,-.717,1.456,.334,green,'#f4e0b4');
 box('#4c5756',1.187,1.313,-.574,2.484,.093,.411);
 for(let j=0;j<3;j++){
  part('stem','#a36649',.56+j*.223,1.451,-.511,.16,.174,.163);
  part('foliage','#587349',.56+j*.223,1.589,-.511,.238,.239,.24);
 }
 solid(.947,-4.244,2.409,.689);
 box('#435857',.947,1.291,-4.244,2.409,2.071,.689);
 for(let i=0;i<6;i++)for(let j=0;j<6;j++){
  const x=-.027+i*.387,y=.479+j*.319;
  box(i===2?green:j===5?'#dcad5c':'#b2beb5',x,y,-4.604,.365,.294,.036);
  box('#5b6464',x+.114,y+.056,-4.628,.063,.028,.019);
 }
 box('#293b42',.747,1.612,-4.642,.295,.486,.061);
 glass('#8bbfbb',.747,1.658,-4.681,.223,.253,.019);
 box(green,.947,2.422,-4.244,2.502,.225,.859);
 sign('快 递 柜',.947,2.422,-4.687,1.101,.201,green,'#ffffee',Math.PI);
 // Low walls between the street and the residential gardens.
 for(const [l,r] of [[-32.029,-10.021],[3.013,21.802]]){
  const n=Math.ceil((r-l)/3.493),span=(r-l)/n;
  solid((l+r)/2,z,r-l,.372);
  box('#8f8879',(l+r)/2,.434,z,r-l,.454,.345);
  box('#bcb4a1',(l+r)/2,.669,z,r-l,.084,.399);
  for(let i=0;i<=n;i++){
   const u=l+i*span;
   box('#998f7a',u,1.118,z,.256,1.741,.396);
   box('#616863',u,2.011,z,.336,.119,.47);
   if(i===n)continue;
   for(let j=1;j<17;j++)box(iron,u+j*span/17,1.23,z,.035,1.121,.042);
   for(const h of [.835,1.699])box(green,u+span/2,h,z,span,.069,.057);
  }
 }
 // Recessed notice board. Papers and colouring are illustrative.
 solid(-14.731,-.791,3.85,.393);
 box(green,-14.731,1.715,-.831,3.757,1.398,.147);
 box('#ece5cc',-14.731,1.605,-.73,3.571,1.036,.068);
 sign('小 区 公 告 栏',-14.731,2.263,-.721,2.342,.269,green,'#ffefc6');
 for(const s of [-1,1])box(iron,-14.731+1.711*s,1.333,-.771,.092,2.163,.121);
 for(let i=0;i<5;i++){
  const u=-16.086+i*.678;
  box(i%2?'#eeeade':'#ead3b9',u,1.602,-.681,.594,.787,.034);
  box('#a9483d',u,1.882,-.66,.383,.057,.018);
  for(let j=0;j<6;j++)box('#78776e',u,1.769-j*.079,-.66,j===5?.273:.489,.022,.018);
 }
 box('#647468',-14.731,2.524,-.793,3.93,.106,.671,0,.14);
 for(const u of [-27.74,-20.89,7.68,14.14]){
  solid(u,.316,5.71,1.93);
  box('#746451',u,.367,.316,5.71,.274,1.93);
  for(const k of [-1,1]){
   box('#b2afa1',u+k*2.855,.386,.316,.092,.307,2.04);
   for(let i=0;i<7;i++)box('#aba494',u+(i-3)*.811,.388,.316+.961*k,.801,.314,.116);
   for(let i=0;i<9;i++){
    const x=u+(i-4)*.611,v=.316+.557*k;
    part('foliage',i%2?'#526838':'#617742',x,.702,v,.871,.706,.758);
    if(i%3===1)for(let j=-1;j<=1;j++)part('globe',j?'#d49174':'#dfba61',x+j*.152,1.037-j*j*.046,v,.127,.111,.133);
   }
  }
  const [x,z0]=at(u,.316);
  site.trees.tree({x,z:z0,height:5.11,crown:3.46,base:.433},Math.abs(Math.round(u*67)));
 }
 for(const u of [-23.976,10.962]){
  const v=2.128;
  solid(u,v,2.23,.628);
  for(const side of [-1,1]){
   box(iron,u+side*.834,.481,v,.114,.529,.531);
   box(iron,u+side*.834,.99,v-.25,.084,.685,.078);
  }
  for(let i=-2;i<=2;i++)box('#94684b',u,.745,v+i*.115,2.231,.078,.102);
  for(let i=0;i<3;i++)box('#aa7a55',u,.935+i*.171,v-.187,2.231,.139,.069);
 }
 for(const u of [-11.427,19.028]){
  solid(u,.241,1.307,.641);
  for(const side of [-1,1]){
   const x=u+.307*side,tone=side<0?'#31718b':'#555f60';
   box(tone,x,.694,.241,.574,.884,.529);
   box('#313a38',x,1.201,.104,.554,.164,.115);
   sign(side<0?'可回收物':'其他垃圾',x,.817,.516,.528,.144,tone,'#f1efe1');
  }
  for(const side of [-1,0,1])box(iron,u+side*.619,.819,.241,.053,1.165,.58);
  box('#6f7d76',u,1.371,.241,1.387,.126,.723);
 }
 return {paving,footprints};
}
