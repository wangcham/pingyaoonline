import * as T from 'three';
import {addYiyuanParking,apronRamps} from './yiyuan-parking.js';
import {addYiyuanForecourt,forecourtTrees,forecourtHedges} from './yiyuan-forecourt.js';
import {eastEndBays,eastEndOpenings,addEastEnd} from './yiyuan-east-end.js';
import {addYiyuanMeals,isMealBay,mealDepth,mealOpening} from './yiyuan-meals.js';
import {addYiyuanMarkets,isMarketBay,marketDepth,marketOpening} from './yiyuan-markets.js';
import {addYiyuanDrinks,drinkOpening,drinkDepth} from './yiyuan-drinks.js';
import {addXipinShop,xipinOpening,xipinDepth} from './yiyuan-xipin.js';
import {addYiyuanCourts} from './yiyuan-courts.js';
import {createUrbanBatch} from './urban-batch.js';
import {createTreeBatch} from './vegetation.js';
import {clearanceRect} from './road-clearance.js';

const origin=[-643.25,2564.8],yaw=.18,C=Math.cos(yaw),S=Math.sin(yaw);
export function yiyuanStationeryWorld(u,v){return [origin[0]+u*C+v*S,origin[1]-u*S+v*C];}
export const yiyuanStationeryView={id:'yiyuan-stationery-row',name:'艺苑东街 · 文昌苑文具与一三五超市',keywords:'艺苑东街 春蕾苑 职业学校 文昌苑文具 智宸书苑 易得商店 一三五超市 美术用品',
 address:'平遥现代工程技术学校对面，艺苑东街北侧 · 多张高德街面和两套航片，尺寸按图估算。',eye:[-635.434,2.2,2586.2472],target:[-635.7013,2.78,2562.7149]};
export const yiyuanStationeryOblique={eye:[-654.9981,2.2,2588.4029],target:[-648.9546,2.78,2564.1444]};
// POI map positions cluster on the apron and do not represent wall positions.
// The photographs show one uninterrupted shop row through these older
// shell locations. One close-up cannot be tied to an individual opening.
export const yiyuanRetailIds=new Set(['B0H3X93IPN','B0FFHXN5TV','B0FFH6GBNZ','B0GKPHXSBJ','B0FFFTRRKO','B0MGT18PFB','B0JD4LLW9U','B0JDPZTMGO']);
const west=-23.48,centre=-3.15,east=8.46,far=38.756;
// Join the five northern slabs to the narrower gap between the new
// shopfronts. Adjacent slabs share both edge points around the bend.
export function yiyuanEastLane(p){
 if(p.school!=='vocational'||p.yiyuan)return p;
 const dx=p.x-origin[0],dz=p.z-origin[1],u=dx*C-dz*S,v=dx*S+dz*C;
 if(u<41||u>44||v< -30||v> -5)return p;
 const i=Math.floor((v+30)/5);
 function section(k){
  if(k===0)return [[-604.494,2527.291],[-608.109,2527.792]]; // previous slab
  const t=-30+4.95*k,mid=43.125+(42.01-43.125)*k/5;
  return [yiyuanStationeryWorld(mid+p.d/2,t),yiyuanStationeryWorld(mid-p.d/2,t)];
 }
 const [a,b]=section(i),[c,d]=section(i+1),ring=[a,c,d,b];
 const x=(a[0]+b[0]+c[0]+d[0])/4,z=(a[1]+b[1]+c[1]+d[1])/4;
 const ex=(c[0]+d[0]-a[0]-b[0])/2,ez=(c[1]+d[1]-a[1]-b[1])/2;
 return {...p,x,z,w:Math.hypot(ex,ez),angle:-Math.atan2(ez,ex),ring,followEdges:true};
}

const portions=[
 {id:'B0GKPHXSBJ',l:west,r:-19.00,label:'熙品铺子',color:'#45464a',ink:'#fffcf5',kind:'xipin'},
 {l:-19.00,r:-14.95,label:'神话',color:'#334b73',ink:'#edece1',kind:'blue'},
 {id:'B0H3X93IPN',l:-14.95,r:-11.06,label:'蜜雪冰城',color:'#c11628',ink:'#fff4e4',kind:'drinks'},
 {id:'B0FFFTRRKO',l:-11.06,r:-7.33,label:'建文画材',color:'#353839',ink:'#e0e2d3',note:'JIAN WEN HUA CAI'},
 {l:-7.33,r:centre,label:'',color:'#d6d3b9',ink:'#546c52'},
 {id:'B0KRRKOKM8',l:centre,r:1.12,label:'智宸书苑',color:'#39607c',ink:'#f0dfb4',note:'艺术培训学校',kind:'books'},
 {id:'B0FFHXN5TV',l:1.12,r:4.80,label:'文昌苑文具',color:'#a5333d',ink:'#f4e2cb',note:'办公用品　美术用品　文化用品',kind:'stationery'},
 {l:4.80,r:east,label:'智宸书苑',color:'#343d67',ink:'#ebe6d5',note:'写字　国画　托管',kind:'school'},
 {id:'B0FFMCSKI3',l:east,r:12.15,label:'易得商店',color:'#327370',ink:'#eeeada',kind:'shop'},
 {id:'B0FFH6GBNZ',l:12.15,r:15.88,label:'一三五超市',color:'#bdbeb5',ink:'#544c46',kind:'market'},
 {l:15.88,r:19.30,label:'美术用品',color:'#447a76',ink:'#dfd2aa',kind:'art'},
 {id:'B0JD4LLW9U',l:19.30,r:23.81,label:'酥先生烤鱼饭',color:'#ad4048',ink:'#f5e5cf',note:'粗粮渔粉',kind:'noodles'},
 {id:'B0JDPZTMGO',l:23.81,r:28.40,label:'张亮麻辣烫',color:'#383b40',ink:'#eee9d9',kind:'spicy'}
];
const groundFront=u=>u<centre?-.33:u<east?-.53:-1.03;
const doorAt=p=>(p.l+p.r)/2+(p.kind==='books'?.47:p.kind==='school'?.26:0);
function roomDepth(p){
 if(isMealBay(p))return mealDepth;
 if(isMarketBay(p))return marketDepth;
 if(p.kind==='drinks')return drinkDepth;
 if(p.kind==='xipin')return xipinDepth;
 return 0;
}
export function surveyedYiyuanShop(shop){
 if(!yiyuanRetailIds.has(shop.id))return shop;
 const bay=portions.find(p=>p.id===shop.id);
 if(!bay)return {...shop,newBuilding:false,locationStatus:'POI only, doorway unresolved'};
 const u=(bay.l+bay.r)/2,face=groundFront(u),w=bay.r-bay.l,[x,z]=yiyuanStationeryWorld(u,face);
 const depth=roomDepth(bay)||4.24;
 const [cx,cz]=yiyuanStationeryWorld(u,face-depth/2),[ax,az]=yiyuanStationeryWorld(u,face+1.05);
 return {...shop,x,z,w,angle:yaw,depth,newBuilding:false,ring:clearanceRect(cx,cz,w,depth,yaw),
  apron:clearanceRect(ax,az,w,2.10,yaw),locationStatus:'photo-located shared building'};
}
export const yiyuanStationeryStops=portions.filter(p=>p.id).map(p=>{
 const u=doorAt(p),[x,z]=yiyuanStationeryWorld(u,p.kind==='xipin'?3.21:p.kind==='drinks'?4.03:isMarketBay(p)||isMealBay(p)?4.74:10.4),[tx,tz]=yiyuanStationeryWorld(u,groundFront(u));
 return {id:'campus-shop-'+p.id,name:p.label+' · 艺苑东街',address:yiyuanStationeryView.address,keywords:yiyuanStationeryView.keywords+' '+p.label,eye:[x,2.03,z],target:[tx,2.48,tz]};
});

// The service lane on the school map resumes on both sides of the shops.
// Keep the two segments at full width and taper only in the gap between
// the west end of 凯凯 and the unlabelled east bays of the glass block.
export function yiyuanAlleyLinks(){
 const chain=[[42.01,-5.342,3.535],[41.018,-3.224,3.258],[41.018,-1.118,3.258],
  [41.018,6.86,3.258],[41.317,9.84,3.531]];
 const edge=([x,z,w],side)=>yiyuanStationeryWorld(x+side*w/2,z);
 return chain.slice(1).map((end,i)=>{
  const start=chain[i],a=yiyuanStationeryWorld(...start),b=yiyuanStationeryWorld(...end);
  const dx=b[0]-a[0],dz=b[1]-a[1];
  return {kind:'lane',school:'vocational',x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,w:Math.hypot(dx,dz),
   d:(end[2]+start[2])/2,angle:-Math.atan2(dz,dx),base:0,top:[.195,.245,.321,.322][i],yiyuan:true,
   ring:[edge(start,1),edge(end,1),edge(end,-1),edge(start,-1)]};
 });
}

const alleyView=([u,y,v])=>{const [x,z]=yiyuanStationeryWorld(u,v);return [x,y,z];};
export const yiyuanAlleyStops=[
 ["艺苑东街巷口",[40.277,2.207,18.341],[41.407,1.897,-6.741]],
 ["巷内南望",[42.418,2.301,-16.107],[40.813,1.899,10.816]],
 ["巷内北望",[41.204,2.105,6.054],[42.687,1.856,-19.701]],
 ["山墙和路面",[40.418,1.974,-3.814],[40.154,0.97,-9.871]],
 ["东楼俯视",[41.216,51.687,14.803],[41.217,0.31,-6.618]],
 ["凯凯夜灯",[46.871,2.437,14.79],[46.652,2.412,6.115]],
 ["凯凯门前",[46.75,2.104,13.693],[46.611,2.25,6.116]],
 ["橱窗立牌",[45.009,1.888,9.89],[44.327,1.487,6.28]],
 ["店内菜单",[46.801,1.906,6.421],[46.631,1.74,-0.126]],
 ["碗托桌面",[46.313,1.91,4.965],[44.872,1.043,3.997]],
 ["柜台和方凳",[46.615,1.848,4.66],[48.791,1.637,0.677]],
 ["东侧前场",[68.137,2.172,14.144],[44.563,2.333,10.164]],
 ["树池与车位",[29.087,2.013,18.131],[47.065,1.367,19.678]],
 ["护树围栏",[32.608,2.041,26.571],[35.554,1.319,23.938]],
 ["东侧步道",[43.941,2.189,27.183],[60.781,1.242,24.663]],
 ["职中对面",[29.858,60.351,44.637],[29.859,1.675,9.11]]
].map(([title,eye,target],i)=>({name:'艺苑东街 · '+title,id:'yiyuan-alley-'+i,eye:alleyView(eye),target:alleyView(target),
 keywords:'艺苑街 春蕾路 职中 凯凯碗托 巷道 '+title,address:'职中对面 · 巷口按地图和原楼体推算，凯凯门面据夜景照片估绘'}));

export const yiyuanCourtStops=[
 ["凯凯后门",[46.116,1.996,-10.781],[50.661,1.478,-3.236]],
 ["后勤院",[62.788,2.231,-9.812],[57.596,1.554,-6.113]],
 ["楼口北望",[54.576,2.281,-13.966],[55.062,1.875,-33.998]],
 ["院内活动角",[46.681,1.967,-27.857],[55.144,1.384,-24.847]],
 ["一号入户路",[46.822,2.183,-34.067],[71.612,1.916,-33.059]],
 ["单元门与棚架",[62.697,2.172,-33.529],[68.043,1.631,-39.413]],
 ["一号车道",[70.777,2.238,-47.974],[113.766,2.242,-46.688]],
 ["楼间向西",[133.742,2.117,-46.054],[78.915,2.153,-47.726]],
 ["两单元间",[105.69,2.298,-46.971],[101.087,1.678,-50.389]],
 ["中庭东望",[46.498,2.185,-48.612],[70.862,1.844,-47.781]],
 ["石凳和棋盘",[59.301,2.071,-61.577],[60.721,1.156,-59.642]],
 ["二号入户路",[47.896,2.083,-63.931],[71.896,1.902,-62.922]],
 ["二号车道",[70.786,2.185,-77.874],[125.913,2.215,-76.224]],
 ["北侧向南",[54.117,2.052,-79.975],[54.112,1.945,-62.051]],
 ["南院近景",[65.821,2.112,-15.118],[97.253,1.959,-14.193]],
 ["院落俯瞰",[86.551,114.58,-23.116],[86.552,0,-40.818]],
 ["楼前树池",[85.371,1.849,-46.705],[81.499,1.614,-43.979]],
 ["南侧停车带",[89.802,2.411,-14.82],[106.423,1.504,-9.912]],
 ["充电车位",[130.424,1.983,-10.835],[130.255,1.073,-4.983]],
 ["健身步行器",[48.372,1.951,-27.358],[49.422,1.142,-24.886]]
].map(([title,eye,target],i)=>({name:'艺苑东街北院 · '+title,id:'yiyuan-court-'+i,eye:alleyView(eye),target:alleyView(target),
 keywords:'艺苑东街 职中 住宅楼间 院落 健身器材 象棋 凯凯碗托 '+title,address:'艺苑东街北侧 · 住宅楼和巷道依地图定位，院内设施及相对位置为推测'}));

export const yiyuanParkStops=[
 ["艺苑东街向东",[65.221,2.154,21.099],[98.697,2.017,20.282]],
 ["街口树池",[70.472,1.993,28.467],[71.923,1.022,24.228]],
 ["单元门前",[77.264,2.194,16.734],[79.222,2.052,6.931]],
 ["花池与窗台",[82.032,1.972,11.281],[85.658,2.096,8.419]],
 ["楼东角",[91.753,2.097,13.772],[87.594,2.529,9.341]],
 ["车位外望",[130.162,2.079,-3.204],[122.12,1.83,13.665]],
 ["林间长廊",[107.174,2.028,3.872],[98.851,1.704,2.057]],
 ["廊下歇脚",[101.884,1.986,2.758],[98.561,1.135,1.297]],
 ["树下花台",[106.826,2.084,13.881],[103.178,1.011,9.93]],
 ["球台南望",[112.434,1.979,3.311],[112.434,1.145,9.645]],
 ["球网近景",[113.879,1.406,7.073],[112.385,1.051,8.889]],
 ["活动场地",[123.488,2.218,13.119],[113.721,1.384,7.615]],
 ["碎石小径",[136.967,1.946,8.139],[127.791,0.306,8.481]],
 ["园路向西",[139.772,2.479,16.627],[102.014,2.072,16.604]],
 ["球台全景",[117.333,2.178,17.992],[116.046,1.755,4.844]],
 ["街边夜景",[135.516,2.283,20.644],[104.231,1.841,20.986]],
 ["树下车棚",[101.761,2.027,26.389],[104.918,1.378,22.53]],
 ["砖路与座椅",[94.261,2.173,19.693],[87.413,1.741,24.526]],
 ["口袋公园",[114.417,54.611,30.491],[114.418,0.305,7.201]],
 ["东段鸟瞰",[107.914,99.124,42.381],[107.915,0.419,9.097]]
].map(([title,eye,target],i)=>({name:'艺苑东街东段 · '+title,id:'yiyuan-park-'+i,eye:alleyView(eye),target:alleyView(target),
 keywords:'艺苑东街 职中 乒乓球 葡萄架 口袋公园 车棚 '+title,address:'艺苑街北侧 · 沿街铺砖参照店前照片，楼前与小游园为游戏内估绘'}));

export const yiyuanBackyardStops=[
 ["商铺背巷西望",[40.432,2.034,-22.778],[12.133,2.421,-21.632]],
 ["餐馆后门",[25.598,2.224,-24.412],[23.229,2.077,-17.697]],
 ["排风管与外机",[18.906,2.236,-23.627],[21.393,3.494,-17.71]],
 ["文具店后场",[0.624,2.144,-24.363],[2.733,2.437,-17.821]],
 ["纸箱和手车",[-7.138,1.882,-22.281],[-9.383,1.248,-18.824]],
 ["西楼向东",[-23.419,2.278,-22.361],[5.982,2.378,-21.842]],
 ["树下休息角",[-15.352,2.073,-35.874],[-9.656,1.242,-34.117]],
 ["林间花架",[-7.461,2.095,-31.239],[-14.498,1.892,-28.369]],
 ["西楼单元口",[-8.648,2.12,-47.758],[-6.574,2.34,-57.14]],
 ["五层楼前",[14.453,2.114,-43.166],[16.371,2.45,-52.927]],
 ["中巷向北",[4.761,2.161,-24.959],[5.689,2.315,-59.031]],
 ["院路西望",[38.826,2.21,-40.672],[6.473,2.076,-39.681]],
 ["院路东望",[-5.475,2.238,-46.829],[36.316,1.617,-40.051]],
 ["菜圃南望",[15.353,2.168,-39.772],[19.239,1.225,-32.132]],
 ["菜畦与瓜架",[13.976,2.076,-30.753],[11.042,1.184,-28.759]],
 ["晴夜背巷",[39.281,2.079,-22.339],[23.786,1.871,-20.211]],
 ["车棚内侧",[31.182,2.172,-38.799],[34.951,1.451,-33.591]],
 ["快递柜",[29.861,2.074,-44.211],[35.457,1.512,-46.743]],
 ["巷西院俯视",[10.328,68.604,-24.612],[10.329,0.409,-36.317]],
 ["职中北街区",[6.975,97.313,6.725],[6.976,0.485,-28.416]]
].map(([title,eye,target],i)=>({name:'艺苑东街巷西 · '+title,id:'yiyuan-backyard-'+i,eye:alleyView(eye),target:alleyView(target),
 keywords:'艺苑东街 职中 商铺背巷 巷西小院 菜圃 '+title,address:'职中对面 · 商铺位置参照街面，后墙和住宅院落为估绘'}));

export const yiyuanXipinStops=[
 ["西段门脸",[-11.8,2.183,15.86],[-21.378,2.233,0.258]],
 ["红棚和店招",[-18.175,2.171,5.016],[-21.5,2.39,-0.494]],
 ["熙品铺子",[-21.232,1.931,3.213],[-21.23,2.038,-0.33]],
 ["折扣海报",[-21.147,1.881,1.63],[-22.15,1.585,-0.587]],
 ["从门口看中岛",[-21.173,1.915,-0.18],[-21.316,1.513,-5.768]],
 ["收银台",[-21.041,1.805,-1.434],[-22.31,1.409,-2.587]],
 ["右侧货架",[-21.224,1.903,-2.545],[-19.712,1.588,-4.021]],
 ["中岛端架",[-20.916,1.832,-2.817],[-21.274,1.405,-4.52]],
 ["东通道",[-20.291,1.954,-3.139],[-20.677,1.668,-8.691]],
 ["货架标签",[-20.195,1.801,-5.851],[-19.736,1.404,-6.995]],
 ["后场海报",[-20.586,2.001,-6.382],[-21.567,1.831,-9.546]],
 ["店内南望",[-21.279,2.172,-8.487],[-21.158,1.575,-1.711]],
 ["西通道",[-22.239,1.88,-6.895],[-22.045,1.611,-2.252]],
 ["入夜店内",[-21.176,1.996,-0.986],[-21.016,1.627,-4.631]],
 ["店内向外",[-20.946,1.855,-3.061],[-21.463,1.81,2.855]],
 ["街角俯视",[-29.6,11.83,16.228],[-19.626,1.68,4.211]]
].map(([title,eye,target],i)=>({name:'熙品铺子 · '+title,id:'yiyuan-xipin-'+i,eye:alleyView(eye),target:alleyView(target),
 keywords:'艺苑东街 职中 熙品铺子 零食 '+title,address:'职中对面 · 参考门面和店内照片，货品、后场及尺寸为估绘'}));

export const yiyuanDrinkStops=[
 ["西邻两块门头",[-36.383,2.216,19.071],[-30.774,2.678,7.244]],
 ["橙色门头",[-27.473,2.066,13.475],[-27.285,2.045,7.24]],
 ["橱窗海报",[-26.826,1.91,9.984],[-29.41,1.774,7.197]],
 ["山墙和红棚",[-19.139,2.101,9.787],[-23.916,1.872,3.714]],
 ["西段门头",[-8.501,2.268,10.776],[-15.474,2.509,-0.33]],
 ["蓝色门头",[-17.141,2.094,4.478],[-16.833,1.999,-0.48]],
 ["饮品店门口",[-12.862,2.064,4.03],[-13.024,2.021,-0.33]],
 ["红色立柱",[-11.284,1.956,1.845],[-13.127,1.675,-0.493]],
 ["从门口看店内",[-12.973,1.94,-0.377],[-13.231,1.675,-6.188]],
 ["桌椅和饮品",[-12.863,1.835,-1.54],[-14.275,1.304,-2.335]],
 ["杯套与吸管",[-13.279,1.692,-2.868],[-14.206,1.275,-2.425]],
 ["点单台",[-13.313,1.906,-3.713],[-12.956,1.727,-7.984]],
 ["取餐口",[-13.29,1.864,-5.512],[-12.484,1.503,-7.265]],
 ["夜间门头",[-11.842,2.256,5.761],[-13.025,2.238,-0.349]],
 ["向南看街景",[-13.227,1.938,-5.581],[-12.936,1.614,0.516]],
 ["西段俯瞰",[-21.53,22.564,24.21],[-21.096,2.14,2.192]]
].map(([title,eye,target],i)=>({name:'艺苑东街西段 · '+title,id:'yiyuan-drink-'+i,eye:alleyView(eye),target:alleyView(target),
 keywords:'职中 艺苑东街 蜜雪冰城 超市东邻 饮品 '+title,address:'职中对面 · 门头顺序参照店外照片，室内布局为推测'}));

export const yiyuanMarketStops=[
 ["三开间",[10.271,2.249,9.044],[14.002,2.324,-1.166]],
 ["易得近景",[10.131,1.886,2.947],[10.305,2.054,-1.042]],
 ["门前台阶",[11.826,1.523,1.185],[9.852,1.107,-1.101]],
 ["充电柜",[10.065,1.65,0.641],[8.945,1.302,-0.813]],
 ["易得门内",[10.306,1.938,-0.895],[10.346,1.522,-5.595]],
 ["饮料箱",[10.576,1.748,-2.132],[9.373,1.17,-3.547]],
 ["整箱陈列",[10.339,1.908,-3.264],[11.661,1.464,-5.756]],
 ["易得向街",[10.647,1.996,-6.425],[10.277,1.755,-0.23]],
 ["超市双门夜景",[15.78,1.915,3.59],[15.82,2.229,-1.095]],
 ["左门望入",[14.04,1.833,0.33],[13.885,1.681,-5.751]],
 ["超市西货架",[14.44,1.74,-2.585],[12.824,1.473,-4.574]],
 ["文具与彩笔",[13.487,1.735,-4.501],[15.593,1.391,-5.832]],
 ["两门之间",[15.017,1.912,-3.421],[17.068,1.389,-0.711]],
 ["美术用品入口",[17.548,1.909,0.816],[17.624,1.654,-5.8]],
 ["中岛陈列",[17.529,1.773,-3.039],[17.644,1.42,-5.593]],
 ["东通道",[18.288,1.798,-4.33],[18.062,1.532,-8.251]],
 ["后墙挂画",[16.825,2.066,-7.136],[15.841,1.932,-10.062]],
 ["超市后排横通道",[13.237,1.932,-8.57],[18.569,1.664,-8.138]],
 ["夜间店内",[16.748,1.943,-7.817],[16.62,1.633,-1.27]],
 ["二楼通窗",[13.432,5.108,6.414],[15.613,5.18,-0.847]]
].map(([title,eye,target],i)=>({name:'艺苑东街超市 · '+title,id:'yiyuan-market-'+i,eye:alleyView(eye),target:alleyView(target),
 keywords:'职中 易得商店 一三五超市 美术用品 艺苑街 '+title,address:'职中对面 · 三处入口依临街实拍估绘，后排陈设和店铺进深为推测'}));

export const yiyuanMealStops=[
 ["东段街面",[20.758,2.345,10.884],[23.942,2.297,-1.153]],
 ["烤鱼饭正面",[21.264,2.058,3.537],[21.541,2.104,-1.034]],
 ["门贴与拉手",[21.369,1.929,1.545],[20.793,1.705,-1.433]],
 ["门边空调",[20.875,1.717,0.815],[19.874,1.241,-0.688]],
 ["从门口看渔粉店",[21.495,1.945,-0.746],[21.645,1.563,-6.416]],
 ["木桌和长凳",[21.612,1.847,-2.121],[20.126,1.338,-3.456]],
 ["渔粉碗与小料",[21.148,1.844,-2.891],[20.231,1.173,-3.3]],
 ["烤鱼饭出餐口",[21.429,1.927,-6.039],[21.576,1.735,-9.165]],
 ["店里看街灯",[21.539,1.949,-7.784],[21.351,1.612,0.208]],
 ["麻辣烫正面",[26.211,2.129,3.695],[26.118,2.094,-1.121]],
 ["店外立牌",[26.203,1.85,0.966],[24.901,1.497,-1.153]],
 ["灯带与招牌",[25.891,2.096,2.62],[26.021,2.794,-1.073]],
 ["入口望里",[26.112,1.931,-0.627],[26.121,1.652,-7.16]],
 ["墙面和卡座",[26.339,1.921,-2.832],[24.758,1.387,-3.643]],
 ["自选菜柜",[25.941,1.919,-2.794],[27.73,1.426,-4.521]],
 ["菜品近看",[26.652,1.742,-4.845],[27.782,1.19,-5.562]],
 ["汤底与收银台",[26.112,1.983,-6.048],[26.217,1.673,-9.424]],
 ["店内南望",[25.876,1.96,-7.239],[26.109,1.615,0.058]],
 ["双店夜景",[26.408,2.22,8.921],[23.914,2.131,-1.378]],
 ["通窗楼东段",[29.661,12.163,15.371],[24.319,2.614,-1.558]]
].map(([title,eye,target],i)=>({name:'艺苑东街餐馆 · '+title,id:'yiyuan-meal-'+i,eye:alleyView(eye),target:alleyView(target),
 keywords:'职中 烤鱼饭 粗粮渔粉 酥先生 张亮麻辣烫 艺苑东街 '+title,address:'职中对面 · 门面按公开实拍还原，后厨、餐桌和配菜为游戏内推测'}));

export const yiyuanParkingStops=[
 ["车位全景",[7.05,39.52,28.72],[7.01,0.48,14.01]],
 ["红棚外停车",[-18.92,2.01,17.71],[-14.86,1.25,13.97]],
 ["白色车和绿篱",[-11.81,2.25,17.63],[-15.36,1.18,14.35]],
 ["车顶行李架",[-14.35,2.45,12.13],[-15.36,1.52,14.4]],
 ["画材店向西",[-6.27,2.18,11.31],[-13.29,1.27,14.4]],
 ["两车之间",[-11.54,1.87,17.84],[-8.64,0.82,14.4]],
 ["银灰色旅行车",[0.79,1.98,18.18],[-3.28,1.05,14.32]],
 ["轮毂和落叶",[-4.11,1.07,17.04],[-4.6,0.56,15.65]],
 ["书苑外停车带夜景",[-2.33,2.25,19.76],[-9.69,1.43,14.77]],
 ["路面补丁",[5.03,2.09,18.07],[3.29,0.31,14.32]],
 ["过街通道",[13.88,2.17,23.89],[13.99,0.86,10.26]],
 ["黄色小车",[19.21,1.95,19.07],[23.58,1.32,15.88]],
 ["树旁车尾",[24.36,2.03,13.87],[22.7,0.95,16.62]],
 ["深色轿车",[25.79,1.98,18.08],[27.76,1.13,14.02]],
 ["车窗和后视镜",[26.49,2.12,11.16],[27.14,1.16,14.43]],
 ["巷口车位",[37.25,2.25,17.53],[31.13,1.14,14.58]],
 ["东段从南往北",[26.41,11.5,23.92],[26.89,0.64,13.72]],
 ["路口收边",[39.98,2.57,21.59],[36.68,0.74,16.35]],
 ["夜间停车带",[36.43,2.28,19.55],[28.71,1.32,13.88]],
 ["沿街方向",[36.29,2.03,19.49],[-9.22,1.56,13.77]]
].map(([title,eye,target],i)=>({name:'艺苑东街车位 · '+title,id:'yiyuan-parking-'+i,eye:alleyView(eye),target:alleyView(target),
 keywords:'艺苑东街 职中 车位 路边停车 '+title,address:'职中对面 · 停车方向与车色据不同日期照片估绘，车辆为静态布景'}));

export const yiyuanForecourtStops=[
 ["西街门前",[-14.32,13.8,15.63],[-13.04,0.56,5.91]],
 ["红棚望东",[-19.41,2.12,7.01],[-9.58,1.15,4.98]],
 ["绿篱和石边",[-16.81,1.73,6.83],[-14.98,0.97,5.22]],
 ["西侧大树",[-18.68,1.96,8.67],[-20.58,0.68,10.37]],
 ["画材店停车",[-10.21,2.19,8.38],[-6.31,1.16,4.78]],
 ["挡风被",[-8.91,1.99,6.88],[-7.12,1.38,5.34]],
 ["文具店前场",[1.95,13.11,13.21],[2.13,0.65,4.67]],
 ["铺砖和车位",[4.11,2.34,10.88],[0.16,0.58,4.11]],
 ["书苑门口夜景",[-1.34,2.24,8.24],[1.32,1.61,-0.53]],
 ["路缘和落水口",[4.38,1.69,14.12],[5.86,0.31,11.91]],
 ["超市树池",[15.09,2.12,8.27],[16,1.24,5.3]],
 ["东侧双桶",[22.04,2.07,7.38],[23.88,1.22,5.23]],
 ["烤鱼店西望",[22.68,2.24,6.97],[15.34,1.28,4.65]],
 ["东侧车架",[26.04,1.99,11.31],[28.77,0.95,9.66]],
 ["弯管车挡",[31.46,2.03,7.37],[29.65,0.92,9.76]],
 ["巷口树池",[34.75,2.01,8.09],[36.8,0.68,10.18]],
 ["街沿向西",[37.18,2.34,15.28],[20.34,1.48,9.49]],
 ["东段停车带",[24.16,23.13,22.64],[24.61,0.63,7.74]],
 ["夜间车列",[-10.08,2.04,7.48],[-14.28,1.64,2.78]],
 ["全段俯视",[7.9,39.14,25.16],[7.72,0.43,7.91]]
].map(([title,eye,target],i)=>({name:'艺苑东街门前 · '+title,id:'yiyuan-apron-'+i,eye:alleyView(eye),target:alleyView(target),
 keywords:'艺苑东街 职中 电动车 绿篱 树池 停车 '+title,address:'职中对面 · 绿篱、停放和树池参考街面照片，车数和小设施落位为估算'}));

export const yiyuanEndStops=[
 ["最东三间",[31.378,2.109,8.572],[33.425,2.444,-1.121]],
 ["牛约堡门前",[30.135,2.061,3.193],[30.161,2.018,-1.081]],
 ["花盆与贴纸",[30.259,1.751,1.076],[28.951,1.368,-0.861]],
 ["门帘和脚垫",[29.312,1.953,1.445],[30.328,1.294,-0.842]],
 ["进店点餐",[30.125,1.918,-1.119],[30.005,1.491,-5.651]],
 ["窗边小桌",[30.524,1.782,-2.253],[29.125,1.274,-3.485]],
 ["汉堡和托盘",[29.923,1.797,-2.777],[29.082,1.212,-3.614]],
 ["外带台",[30.092,1.883,-4.891],[30.023,1.639,-7.93]],
 ["门店夜景",[30.263,2.183,4.087],[30.24,2.159,-1.129]],
 ["中间空铺",[33.399,1.998,3.328],[33.674,2.035,-1.108]],
 ["门锁与招租牌",[34.348,1.921,0.979],[33.575,1.611,-1.176]],
 ["油泼面店",[36.727,2.051,3.035],[36.971,2.021,-1.221]],
 ["折门与保温柜",[36.293,1.871,1.316],[37.216,1.624,-0.912]],
 ["店旁电动车",[36.263,1.877,2.376],[37.943,1.103,0.353]],
 ["面馆进门",[36.49,1.902,-1.137],[37.045,1.448,-5.967]],
 ["面馆墙边",[36.758,1.91,-2.851],[38.112,1.482,-4.325]],
 ["砂锅与餐筷",[37.224,1.769,-4.353],[37.99,1.238,-4.612]],
 ["收银与后场",[36.794,1.943,-5.714],[37.172,1.582,-8.858]],
 ["店里夜景",[37.077,2.052,-6.831],[36.863,1.573,0.498]],
 ["巷边俯视",[41.678,11.381,14.225],[33.572,2.128,-0.353]]
].map(([title,eye,target],i)=>({name:'职中东巷 · '+title,id:'yiyuan-end-'+i,eye:alleyView(eye),target:alleyView(target),
 keywords:'职中 艺苑东街 砂锅油泼面 肉大大 牛约堡 招租 '+title,address:'职中对面 · 牛约堡所在开间、铺内陈设和招租状态为按照片推测'}));
for(const p of eastEndBays.filter(b=>b.id)){
 const x=(p.l+p.r)/2;
 yiyuanEndStops.push({id:'campus-shop-'+p.id,name:p.name+'（职中店）',eye:alleyView([x,2.117,3.487]),target:alleyView([x,2.063,-1.03]),
  keywords:'春蕾苑 职中 艺苑东街 '+p.name,address:'艺苑东街北侧 · 参考高德店面照片，具体开间待核实'});
}

function addAlleyDetails(shell,trees,floor){
 const {box,part}=shell;
 // A continuous passable strip between the brick forecourt and side street.
 floor('#8c8c83',41.235,10.812,3.586,2.04,.326,.307);
 floor('#969583',41.165,12.015,3.643,.453,.251,.181);
 for(const x of [39.276,42.72]){
  box('#aa9c85',x,.266,2.729,.115,.147,7.611);
  for(let j=0;j<7;j++)box('#969085',x,.351,-.576+j*1.091,.126,.037,1.063);
 }
 // The wall, drain pipes and service doors follow the new gable.
 for(const z of [-15.813,-11.41,-6.937,-2.894]){
  box('#846e57',far+.031,1.48,z,.113,2.504,1.374);
  box('#676c68',far+.112,1.473,z,.077,2.364,1.218);
  box('#bdb7a1',far+.178,1.331,z-.443,.104,.037,.131);
  box('#9d9688',far+.254,2.825,z,.536,.109,1.75);
  shell.window('#677e82',far+.037,5.091,z,.073,1.536,1.862);
  for(const d of [-.944,0,.944])box('#c6bdab',far+.097,5.093,z+d,.075,1.583,.052);
  for(const y of [4.304,5.419,5.89])box('#c6bdab',far+.096,y,z,.063,.051,1.928);
 }
 for(const z of [-17.137,-9.024,-1.847]){
  part('stem','#786d61',far+.143,3.593,z,.102,6.959,.104);
  for(const y of [.407,2.125,3.931,5.763])box('#555d5d',far+.097,y,z,.196,.064,.14);
 }
 // Shallow gully with alternating cast iron grates.
 for(let z=-16.29;z<-.5;z+=.922){
  box('#777772',39.241,.193,z,.211,.071,.911);
  for(let j=-3;j<=3;j++)box('#3e4644',39.234,.237,z+j*.116,.155,.025,.045);
 }
 floor('#938f83',39.442,-9.419,1.736,16.812,.183,.014);
 floor('#a89e8f',44.693,-10.48,1.418,14.824,.175,.021);
 // The street photo shows a concrete edge, white tree bases, red block
 // paving and frontage parking. Leave the diagonal route to the school clear.
 floor('#a09c94',53.477,15.91,21.156,8.341,.187,.029);
 floor('#b7a68f',53.469,20.63,21.159,1.164,.188,.027);
 for(let u=43.657;u<64;u+=2.731)floor('#e4dfd3',u,15.06,.069,5.536,.201,.189);
 floor('#e4dfd3',53.341,17.799,19.419,.064,.199,.188);
 for(const u of [25.512,32.821,46.938,57.912]){
  const v=23.692-(u-25.512)*.0145;
  floor('#a99c8c',u,v,5.352,2.363,.354,.128);
  floor('#626f41',u,v,5.161,2.162,.374,.326);
  for(let j=0;j<6;j++)for(const k of [-1,1]){
   const a=u-2.063+j*.827,b=v+k*.648;
   part('foliage',j%2?'#445c36':'#607848',a,.702,b,1.144,.895,.923);
   if(j%2)part('globe',k>0?'#bd6a53':'#dfa767',a-.152,1.021,b,.152,.131,.178);
  }
  trees.tree({x:u,z:v,base:.382,height:5.954,crown:3.566},Math.round(u*127));
  part('stem','#d2d0bd',u,.921,v,.284,1.272,.288);
  for(const k of [-1,1]){
   box('#4b534d',u+.461*k,1.121,v+.42,.051,1.553,.056);
   box('#4b534d',u+.461*k,1.121,v-.42,.051,1.553,.056);
   box('#4b534d',u,1.722,v+k*.42,.964,.042,.046);
   box('#4b534d',u+k*.461,1.722,v,.048,.046,.877);
  }
 }
 for(const x of [29.12,50.873]){
  const v=23.62-(x-29.12)*.0145;
  for(const k of [-1,1]){
   const u=x+k*.279;
   box(k<0?'#477a77':'#6b6962',u,.686,v,.49,.896,.501);
   box('#3f4649',u,1.204,v,.497,.154,.518);
   box('#82827b',u,1.327,v,.503,.092,.524);
   box('#ece0b5',u,.869,v+.257,.276,.103,.022);
   for(const j of [-1,0,1])box('#c1baa1',u+j*.102,.574,v+.255,.023,.203,.022);
  }
  box('#645f55',x,1.417,v,1.183,.103,.666);
  for(const k of [-1,0,1])box('#56534b',x+.542*k,.83,v,.047,1.213,.57);
 }
 for(const x of [23.824,30.219,37.061,44.153,50.747,57.169,63.741]){
  const z=21.003;
  box('#6b6c64',x,.222,z,1.093,.082,.302);
  for(let j=-6;j<=6;j++)box('#444541',x+j*.073,.271,z,.04,.027,.214);
 }
 // Compact, unoccupied covered market cart by the eastern parking strip.
 const x=60.772,z=14.614;
 for(const k of [-1,1]){
  for(const a of [-1,1]){
   part('stem','#393937',x+k*.719,.434,z+a*.676,.487,.127,.487,0,Math.PI/2);
   part('stem','#b9b8af',x+k*.719,.434,z+a*.676,.275,.141,.275,0,Math.PI/2);
   box('#999b92',x+k*.923,1.548,z+a*.502,.04,1.967,.042);
  }
  box('#3a706f',x,1.291,z+k*.518,2.048,.078,.075);
  box('#356562',x,2.494,z+k*.323,2.269,.052,.693,0,k*.285);
 }
 box('#7c8b85',x,.906,z,2.041,.756,1.064);
 box('#cac7b8',x,1.326,z,2.154,.083,1.127);
 for(let i=0;i<4;i++)box(i%2?'#a18d68':'#b59568',x-.736+i*.478,1.514,z,.452,.308,.697);
}

function lettering(root,panels){
 const W=2048,H=2048,tw=1024,th=160,atlas=document.createElement('canvas');atlas.width=W;atlas.height=H;
 const lit=document.createElement('canvas');lit.width=W;lit.height=H;
 const ctx=atlas.getContext('2d'),glow=lit.getContext('2d');glow.fillStyle='#000';glow.fillRect(0,0,W,H);
 const xyz=[],uv=[];
 panels.forEach((p,i)=>{
  const sx=(i%2)*tw,sy=Math.floor(i/2)*th;
  for(const [c,night] of [[ctx,false],[glow,true]]){
   if(night&&!p.lit)continue;
   c.save();c.translate(sx,sy);c.fillStyle=night?'#000':p.color;c.fillRect(0,0,tw,th);
   c.textAlign='center';c.textBaseline='middle';
   if(!night&&(p.kind==='shop'||p.kind==='art')){
    c.fillStyle='#737975';c.fillRect(0,0,tw,th);c.fillStyle=p.color;c.fillRect(71,11,tw-142,th-22);
   }
   if(isMarketBay(p)){
    const market=p.kind==='market';
    c.font=market?'bold 95px KaiTi,serif':'bold 99px "Microsoft YaHei",sans-serif';
    for(let j=0;j<p.label.length;j++){
     const x=tw*(.5+(j-(p.label.length-1)/2)*(market?.165:.159));
     if(!night){c.fillStyle='#323233';c.fillText(p.label[j],x+5,th*.56,161);}
     c.fillStyle=night?(market?'#fa2038':'#ffcc72'):p.ink;
     c.fillText(p.label[j],x,th*.504,161);
    }
    c.restore();continue;
   }
   if(p.kind==='drinks'){
    // A simple, original cup pictogram in place of the chain mascot.
    c.fillStyle='#fce4ac';c.fillRect(165,55,76,74);c.fillRect(193,22,11,42);
    c.fillStyle=p.ink;c.fillRect(154,49,99,14);
    c.fillStyle='#b3402b';c.fillRect(174,82,58,35);
    c.font='bold 99px "Microsoft YaHei",sans-serif';
    c.fillStyle='#7f1420';c.fillText(p.label,581,89,603);
    c.fillStyle=p.ink;c.fillText(p.label,577,84,603);
    c.restore();continue;
   }
   if(p.kind==='blue'){
    c.fillStyle='#dae8e8';c.font='bold 93px "Microsoft YaHei",sans-serif';c.fillText(p.label,339,83,440);
    c.fillRect(517,16,5,128);
    for(let j=0;j<3;j++)c.fillRect(602,49+j*26,233-j*35,8);
    c.restore();continue;
   }
   if(p.kind==='xipin'){
    for(const [offset,tone] of [[6,'#19191d'],[0,p.ink]]){
     c.fillStyle=tone;c.font='900 89px "Microsoft YaHei",sans-serif';
     for(let j=0;j<4;j++)c.fillText(p.label[j],tw*(.26+j*.16)+offset,59+offset,154);
     c.font='bold 44px Arial,sans-serif';c.fillText('xipin Store',tw*.5+offset,131+offset,420);
    }
    c.restore();continue;
   }
   if(p.kind==='noodles'){
    c.font='bold 70px "Microsoft YaHei",sans-serif';
    for(const [off,tone] of [[6,'#742525'],[0,p.ink]]){
     c.fillStyle=tone;
     for(const [row,words] of [p.label,p.note].entries())for(let j=0;j<words.length;j++)
      c.fillText(words[j],tw*.5+(j-(words.length-1)*.5)*131+off,42+row*72+off,125);
    }
    c.restore();continue;
   }
   if(p.kind==='spicy'){
    if(!night){
     c.fillStyle='#2c3033';for(let j=0;j<1024;j+=6)c.fillRect(j,0,2,th);
    }
    c.fillStyle='#efc076';c.fillRect(0,3,tw,3);c.fillRect(0,th-6,tw,3);
    for(const x of [4,tw-7])c.fillRect(x,5,3,th-10);
    c.fillStyle='#ad4d49';c.fillRect(35,32,85,94);c.fillStyle='#ece1c7';c.font='bold 55px serif';c.fillText('亮',77,77,69);
    c.fillStyle=p.ink;c.font='italic bold 88px "Microsoft YaHei",sans-serif';c.fillText(p.label,tw*.419,th*.43,tw*.54);
    c.font='italic bold 25px Arial,sans-serif';c.fillText('ZHANGLIANG',tw*.512,th*.81,tw*.28);
    c.fillStyle='#cc7650';c.font='italic 44px KaiTi,serif';c.fillText('好吃不一样！',tw*.83,th*.60,tw*.28);c.restore();continue;
   }
   c.font=(p.hand?'bold 107px KaiTi,STKaiti,serif':'bold 104px "Microsoft YaHei",sans-serif');
   const y=p.note?th*.39:th*.52;
   if(!night){c.fillStyle='#484848';c.fillText(p.label,tw*.5+2.3,y+3.0,tw*.91);}
   c.fillStyle=night?'#fae4bf':p.ink;c.fillText(p.label,tw*.5,y,tw*.91);
   if(p.note){c.font='bold 33px "Microsoft YaHei",sans-serif';c.fillText(p.note,tw*.5,th*.84,tw*.91);}
   c.restore();
  }
  const left=(sx+.5)/W,right=(sx+tw-.5)/W,top=1-(sy+.5)/H,bottom=1-(sy+th-.5)/H;
  for(const [x,y,s,t] of [[-1,-1,left,bottom],[1,-1,right,bottom],[1,1,right,top],[-1,-1,left,bottom],[1,1,right,top],[-1,1,left,top]]){
   xyz.push(p.u+x*p.w/2,p.y+y*p.h/2,p.v);uv.push(s,t);
  }
 });
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 const tx=new T.CanvasTexture(atlas),em=new T.CanvasTexture(lit);tx.colorSpace=em.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
 const m=new T.MeshStandardMaterial({map:tx,emissiveMap:em,emissive:'#fff3d4',emissiveIntensity:0,roughness:.74});
 const obj=new T.Mesh(g,m);obj.name='艺苑东街 · 实拍门牌';obj.userData.panels=panels;obj.userData.hasDetailedCollider=true;root.add(obj);return m;
}

function brickPaving(root,u,v,w,d,h=.315,a=0){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#84766a';ctx.fillRect(0,0,128,128);
 const tones=['#ae9384','#b29587','#aa8e80','#b19989','#a98d7f'];
 for(let i=0;i<8;i++)for(let j=-1;j<4;j++){
  const x=j*32+(i%2)*16;ctx.fillStyle=tones[(i*3+j+6)%tones.length];ctx.fillRect(x+.8,i*16+.8,30.8,14.9);
 }
 for(let i=0;i<410;i++){ctx.fillStyle=i%2?'#987e7159':'#cbb39a55';ctx.fillRect((i*31+i*i*3)%128,(i*17+i*i*9)%128,1,1);}
 const texture=new T.CanvasTexture(canvas);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(w/1.02,d/1.02);
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
 const mat=new T.MeshStandardMaterial({map:texture,roughness:.97}),mesh=new T.Mesh(new T.PlaneGeometry(w,d),mat);
 mesh.rotation.set(-Math.PI/2,a,0,'YXZ');mesh.position.set(u,h,v);mesh.receiveShadow=true;mesh.name='艺苑街错缝红砖人行道';mesh.userData.walkableStairs=true;root.add(mesh);
}

export function addYiyuanStationeryRow(parent){
 const root=new T.Group();root.name='艺苑东街北侧 · 书苑商铺连续沿街面';root.position.set(origin[0],0,origin[1]);root.rotation.y=yaw;parent.add(root);
 const shell=createUrbanBatch(root),ground=createUrbanBatch(root),box=shell.box,slab=ground.box,records=[],details=new Map(),panels=[];
 const stone='#b7ac9b',seam='#9f9686',metal='#aaa99d',brass='#a49161';
 const rect=(u,v,w,d)=>{const [x,z]=yiyuanStationeryWorld(u,v);return clearanceRect(x,z,w,d,yaw);};
 function record(id,lo,hi,n,s,h,holes=[]){
  const mid=(lo+hi)/2,v=(n+s)/2,[x,z]=yiyuanStationeryWorld(mid,v);
  return {id:'campus-retail-yiyuan-'+id,name:'艺苑东街 · '+id,x,z,w:hi-lo,d:s-n,angle:yaw,height:h,ring:rect(mid,v,hi-lo,s-n),holes,
   holeHeights:holes.map(()=>2.84),estimated:true,footprintEstimated:true,heightSource:'two-overheads-and-ground-photos'};
 }
 function floor(color,u,v,w,d,top,base=.031){slab(color,u,(top+base)/2,v,w,top-base,d);}
 const walkWest=west-.23,walkEast=42.797,walkMid=(walkEast+walkWest)/2,walkW=walkEast-walkWest;
 // Meet the existing service road and the photographed covered car on its
 // 0.18 m surface. The paved footway rises 0.13 m at the block kerb.
 floor('#a8a192',walkMid,4.26,walkW,11.0,.312,-.02);
 floor('#af8f80',walkMid,9.00,walkW,5.67,.314);
 brickPaving(root,walkMid,9.00,walkW-.04,5.63);
 // The brick apron continues under the pointed tent and parked cycles.
 brickPaving(root,(walkWest+far)/2,4.419,far-walkWest,3.489,.318);
 for(let j=0;j<=13;j++)floor('#918d81',centre+(east-centre)*j/13,1.188,.018,2.947,.317,.306);
 for(let j=0;j<4;j++)floor('#918d81',(centre+east)/2,.161+j*.797,east-centre,.016,.316,.306);
 for(let j=0;j<37;j++)floor('#918d81',8.551+j*.828,1.092,.014,3.158,.317,.303);
 for(let j=0;j<4;j++)floor('#918d81',(east+far)/2,.166+j*.819,far-east,.013,.316,.305);
 for(let j=0;j<22;j++)floor('#918d81',-23.648+j*.96,1.512,.019,2.198,.317,.305);
 for(let j=0;j<3;j++)floor('#918d81',-13.478,.787+j*.781,20.414,.019,.316,.306);
 floor('#aaa89c',walkMid,15.94,walkW,8.28,.186,-.026);
 floor('#a4a193',walkMid,20.70,walkW,1.32,.187,-.02);
 for(let u=walkWest+.38;u<walkEast;u+=.76){
  if(apronRamps.some(x=>Math.abs(u-x)<.76))continue;
  const w=Math.min(.746,2*(walkEast-u));if(w>.04)floor('#b8b3a2',u,11.80,w,.24,.320,.184);
 }
 for(const u of [-1.9,3.15,8.20])floor('#c8c3aa',u,9.15,.078,4.96,.319,.313);
 addYiyuanParking(root,ground);
 // All three roof groups have been rectified independently. The stone middle
 // block has three separate punched windows on each of two upper floors.
 const back=-17.7;
 for(const [lo,hi,face,top,role] of [[west,centre,-.33,9.83,'西侧楼'],[centre,east,-.53,10.54,'三窗石面楼'],[east,far,-1.03,7.00,'东侧通窗楼']]){
  const w=hi-lo,u=(lo+hi)/2,d=face-back;
  box('#a7a398',u,1.61,back+.11,w,2.80,.22);
  const solidBack=(l,r,recess)=>box('#b5b1a3',(l+r)/2,1.66,(back+face-recess)/2,r-l,3.02,d-recess);
  const selected=portions.filter(p=>p.l>=lo-.02&&p.r<=hi+.02);
  if(role==='西侧楼'){
   for(const p of selected)solidBack(p.l,p.r,roomDepth(p)||2.15);
  }else if(role==='东侧通窗楼'){
   const end=selected.find(p=>p.kind==='art').r;
   solidBack(lo,end,marketDepth);
   const lastMeal=selected.find(p=>p.kind==='spicy').r;
   solidBack(end,lastMeal,mealDepth);
   for(const p of eastEndBays)solidBack(p.l,p.r,p.depth);
  }else solidBack(lo,hi,2.15);
  for(const x of [lo+.10,hi-.10])box('#aaa596',x,1.78,(back+face)/2,.20,3.20,d);
  box(role==='东侧通窗楼'?'#c4c1b4':stone,u,(3.49+top)/2,(back+face)/2,w,top-3.49,d);
  box(role==='三窗石面楼'?'#a37670':'#9e9d91',u,top+.07,(back+face)/2,w+.08,.14,d+.13);
  const holes=selected.map(p=>p.kind==='xipin'?xipinOpening(doorAt(p),face,yiyuanStationeryWorld):
   p.kind==='drinks'?drinkOpening(doorAt(p),face,yiyuanStationeryWorld):
   isMarketBay(p)?marketOpening(p,face,yiyuanStationeryWorld):
   isMealBay(p)?mealOpening(p,face,yiyuanStationeryWorld):
   p.kind==='stationery'?rect(doorAt(p),face+.01,1.47,.51):rect(doorAt(p),face-.67,Math.min(1.47,p.r-p.l-.40),1.91));
  if(role==='东侧通窗楼')holes.push(...eastEndOpenings(face,yiyuanStationeryWorld));
  records.push(record(role,lo,hi,back,face,top+.14,holes));
  floor('#aca99c',u,face-.65,w,1.65,.367,.048);
  if(role==='三窗石面楼'){
   for(let x=lo+.72;x<hi;x+=.91)box(seam,x,6.92,face+.009,.018,6.88,.018);
   for(let y=3.82;y<top;y+=.79)box(seam,u,y,face+.014,w-.03,.016,.021);
   for(const [i,x] of [lo+2.27,lo+5.66,lo+9.14].entries())for(const y of [5.35,8.61]){
    box('#706f66',x,y,face+.047,2.19,1.83,.081);
    shell.window('#7c9398',x+.13,y,face+.102,1.86,1.65,.062);
    box('#aaa99d',x,y+.55,face+.144,2.12,.065,.058);
    box('#c1beb0',x-.66,y-.12,face+.150,.055,1.33,.051);
    for(let j=0;j<8;j++)box('#747770',x-.824,y-.66+j*.13,face+.159,.31,.045,.046);
    if(y>8){panels.push({u:x+.21,y:y-.41,v:face+.175,w:1.01,h:.49,label:['软笔','写字','画画'][i],color:'#aa5152',ink:'#e2d077'});
     if(i!==1){box('#76634e',x-.86,y+.06,face+.25,.047,1.11,.047);box('#a5433d',x-.66,y+.20,face+.25,.38,.52,.040);}}
   }
  }else{
   const levels=role==='西侧楼'?[5.04,8.08]:[5.29];
   for(const y of levels){
    const pane=role==='西侧楼'?1.67:1.35,h=role==='西侧楼'?1.75:2.42;
    const n=Math.round(w/pane),bw=w/n;
    for(let j=0;j<n;j++){const x=lo+(j+.5)*bw;
     shell.window(j%4?'#8f9e9d':'#a6aaa1',x,y,face+.053,bw-.068,h,.066);
     box('#cccec2',x-bw/2+.012,y,face+.105,.065,h+.08,.067);
     if(role==='东侧通窗楼'&&j%3===0)for(let t=0;t<8;t++)box('#8d958e',x+bw*.28,y-.81+t*.157,face+.122,bw*.36,.052,.052);
    }
    for(const yy of [y-h/2,y+.47,y+h/2])box('#d3d3c6',u,yy,face+.122,w,.061,.073);
   }
   if(role==='东侧通窗楼'){
    for(let x=lo+.26;x<hi;x+=.41)box('#777c74',x,top+.34,face-.12,.029,.54,.038);
    box('#7c8075',u,top+.59,face-.12,w,.035,.04);
   }
  }
 }
 const marketCounts=addYiyuanMarkets({root,floor,face:groundFront(east),portions});
 root.userData.marketCounts=marketCounts;
 root.userData.meals=addYiyuanMeals({root,floor,face:groundFront(east),portions});
 function goods(p,u,face,opening){
  if(!['books','stationery','school'].includes(p.kind))return 0;
  const x=u-(opening+.58)/2;
  box('#8e775d',x,.93,face-.39,.61,1.22,.39);
  for(let y=.55;y<1.57;y+=.30){box('#a09279',x,y,face-.39,.68,.063,.46);
   for(let i=0;i<5;i++)box(['#acaa82','#9f8874','#85a496','#c5b597','#967e75'][i],x-.238+i*.118,y+.14,face-.245,.102,.205,.09);}
  return 20;
 }
 function bay(p){
  const w=p.r-p.l,u=(p.l+p.r)/2,face=groundFront(u),door=doorAt(p),dw=1.46,frame=p.kind==='books'||p.kind==='stationery'||p.kind==='school'?brass:'#737b75';
  const near=face+.045;
  for(const x of [p.l+.09,p.r-.09])box(p.kind==='shop'?'#646b64':'#ada797',x,1.87,face-.11,.18,3.30,.38);
  box('#a29c8c',u,2.85,face-.17,w-.16,.205,.56);
  const open=roomDepth(p)>0;
  if(!open){
   for(const [l,r] of [[p.l+.17,door-dw/2-.045],[door+dw/2+.045,p.r-.17]]){
    if(r-l<.10)continue;
    const mid=(l+r)/2,bw=r-l;box('#626d6c',mid,1.53,face-.63,bw,2.48,.075);
    shell.window('#697c7f',mid,1.67,face-.31,bw-.05,2.15,.05);
    box(frame,mid,.54,near,bw,.062,.085);
    if(bw>1)box(frame,mid,1.57,near,.056,2.48,.086);
   }
   for(const x of [door-dw/2,door+dw/2])box(frame,x,1.51,face-.12,.075,2.49,.13);
   box(frame,door,2.70,face-.107,dw+.05,.105,.13);
   const backGlass=p.kind==='stationery'?.27:p.kind==='school'?1.88:1.64;
   box('#60645a',door,1.47,face-backGlass,dw+.04,2.44,.057);
   for(const x of [door-.38,door+.38])shell.window('#758483',x,1.56,face-backGlass+.047,.67,2.10,.044);
   box(frame,door,1.52,face-backGlass+.088,.051,2.39,.052);
   if(p.kind==='stationery'){
    for(const dx of [-.105,.11])box('#b8ab82',door+dx,1.32,face-.16,.038,.40,.046);
    box('#dcd5be',door+.39,1.82,face-.14,.27,.35,.021);
    for(let row=0;row<3;row++)box('#a19b89',door+.39,1.91-row*.063,face-.126,.19,.013,.009);
   }
  }
  if(p.kind==='books'||p.kind==='stationery'||p.kind==='school'){
   for(const x of [p.l+.18,p.r-.18]){box('#a94b51',x,1.62,near+.018,.143,1.83,.036);
    for(let j=0;j<8;j++)box('#b99570',x,1+j*.17,near+.04,.069,.055,.020);}
  }
  floor('#ad9e85',door,face+.12,dw+.16,.53,.373,.305);
  box(p.color,u,3.24,face+.12,w-.026,.97,.31);
  box('#948b78',u,2.76,face+.137,w-.03,.047,.34);
  if(p.label)panels.push({u,y:3.24,v:face+.291,w:w-.072,h:.95,label:p.label,note:p.note,color:p.color,ink:p.ink,kind:p.kind,lit:isMealBay(p)||['market','art','xipin','drinks'].includes(p.kind)});
  let count;
  if(p.kind==='drinks'){
   const {cups,eastWindow}=addYiyuanDrinks({root,shell,floor,record,u,face,w});
   count=cups;records.push(eastWindow);
  }else if(p.kind==='xipin')count=addXipinShop({root,shell,floor,u,face,w});
  else if(isMarketBay(p))count=marketCounts[p.kind]+(p.kind==='market'?marketCounts.art:0);
  else count=goods(p,door,face,dw);
  if(p.id){const [x,z]=yiyuanStationeryWorld(door,face-.17);details.set(p.id,{id:p.id,role:p.kind??'retail',goods:count,doorWidth:dw,doorCenter:[x,.37,z],
   ...(open?{interiorPhoto:p.kind!=='noodles',walkIn:true,estimatedDepth:roomDepth(p)}:{}),
   facadePhotoReviewed:true,front:'photo-located-shop-row',apron:rect(door,face+1,dw+.40,2)});}
 }
 portions.forEach(bay);
 const eastMaterial=addEastEnd({root,floor,face:groundFront(far)});
 for(const p of eastEndBays.filter(b=>b.id)){
  const [x,z]=yiyuanStationeryWorld(p.door,groundFront(p.door));
  details.set(p.id,{id:p.id,role:p.kind,walkIn:true,doorWidth:1.268,doorCenter:[x,.41,z],
   facadePhotoReviewed:true,interiorPhoto:false,estimatedDepth:p.depth,front:'estimated-east-bay'});
 }
 const trees=createTreeBatch(root,{leafDensity:32});
 for(const [i,[u,v]] of forecourtTrees.entries()){
  const pit=v<11.8?.321:.196;
  floor('#948b77',u,v,1.44,1.53,pit,pit-.055);trees.tree({x:u,z:v,base:pit,height:6.5+(i%2)*.84,crown:3.48+(i%2)*.66},i);
  const limeHeight=(6.5+(i%2)*.84)*.13;
  shell.part('stem','#dddcd0',u,pit+limeHeight/2,v,.526,limeHeight,.526);
  shell.part('stem','#86493c',u,pit+limeHeight,v,.431,.057,.431);
 }
 const clipped=createTreeBatch(root,{leafDensity:24});
 for(const [i,p] of forecourtHedges.entries()){
  const [u,v]=p;clipped.tree({x:u,z:v,base:.314,height:2.54,crown:i?1.72:2.15},i+22);
 }
 root.userData.forecourt=addYiyuanForecourt({root,shell,floor});
 addAlleyDetails(shell,trees,floor);
 const courtyardTrees=createTreeBatch(root,{leafDensity:16,park:true});
 root.userData.courts=addYiyuanCourts({shell,ground,trees:courtyardTrees,world:yiyuanStationeryWorld,root,brick:(...args)=>brickPaving(root,...args)});
 courtyardTrees.finish();
 trees.finish();clipped.finish();shell.finish();const steps=ground.finish();
 for(const mesh of steps.children)mesh.userData.walkableStairs=true;
 const material=lettering(root,panels);
 details.set('B0MGT18PFB',{id:'B0MGT18PFB',role:'food',goods:null,doorWidth:null,facadePhotoReviewed:true,front:'unlocated-photo',apron:null});
 return {root,records,details,material,eastMaterial};
}
