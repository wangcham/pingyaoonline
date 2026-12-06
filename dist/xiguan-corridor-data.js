import {geographicToLocal,localToGeographic} from './landmarks/coordinates.js';
import {createRingQuery} from './geography.js';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {citySurfaceRoads} from './city-extension.js';

// North-up 1280×720 Amap views inspected on 2026-12-03. Pixel observations
// remain auditable. Roof axes, floor counts and facade details are estimates.
export const xiguanFrames={green:{center:[112.162,37.197],zoom:17},school:{center:[112.160824,37.194105],zoom:18},east:{center:[112.168,37.196],zoom:17},connection:{center:[112.160824,37.194105],zoom:17}};
export function xiguanImage(frame,u,v){const {center:[lon,lat],zoom}=xiguanFrames[frame],size=256*2**zoom,cy=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2;return geographicToLocal([lon+(u-640)*360/size,Math.atan(Math.sinh(Math.PI*(1-2*(cy+(v-360)/size))))*180/Math.PI],'GCJ-02');}
export function xiguanSource(frame){const f=xiguanFrames[frame];return `https://www.amap.com/ssr/embed/view?lng=${f.center[0]}&lat=${f.center[1]}&zoom=${f.zoom}&maptype=satellite&platform=pc`;}
export const xiguanAccuracy='2026-12-03 查看公开卫星地图；楼排按屋顶判读，影像日期未知。屋顶定位、层数、分户和门面均含近似，非实测。';
export const xiguanCores=[
 {id:'green',name:'绿色都城',frame:'green',pixels:[[78,308],[245,114],[488,87],[517,500],[181,552]]},
 {id:'school',name:'西关小学',frame:'school',pixels:[[403,218],[736,147],[855,443],[548,560]]},
].map(p=>({...p,ring:p.pixels.map(q=>xiguanImage(p.frame,...q))}));
const xiguanCoreQueries=xiguanCores.map(p=>createRingQuery(p.ring));
export function isXiguanCore(x,z,pad=0){return xiguanCoreQueries.some(q=>q.contains(x,z,pad));}
export function xiguanCoreIntersects(ring){return xiguanCores.some(p=>clearancePolygonsOverlap(p.ring,ring));}
const xiguanRoofRaw=[];
function xiguanRoofs(frame,zone,levels,type,rows,angle=.17){for(const [u,v,w,d,a=angle] of rows)xiguanRoofRaw.push({frame,zone,levels,type,pixels:[u,v,w,d],angle:a});}
xiguanRoofs('green','绿色都城',6,'residential',[
 [307,509,163,22],[304,474,151,20],[279,439,177,21],[240,404,109,20],[220,364,104,20],[211,325,104,20],[195,285,110,21],[179,246,106,20],
 [436,457,104,22],[432,418,108,20],[421,378,101,20],[422,338,105,20],[394,295,91,20],[395,252,91,20],[388,211,93,20],[373,170,98,20],[373,129,94,20],
 [309,394,70,19],[299,350,73,20],[296,311,73,20],[289,275,74,20],[281,237,70,20],[268,198,68,20],[260,158,67,20],
 [160,215,75,19,.64],[183,182,75,19,.64],[211,145,76,19,.64]
]);
xiguanRoofs('school','西关小学',3,'public',[[580,236,276,50,.28],[480,365,30,110,.28],[806,349,26,86,.31]]);
xiguanRoofs('connection','紫悦城连接段',2,'commercial',[[305,248,70,18,-1.02],[341,309,83,19,-1.02],[379,377,88,19,-1.02],[421,449,79,19,-1.02],[463,523,76,18,-1.02]]);
// Street-facing roofs along both sides of the continuous upper-west road.
xiguanRoofs('green','上西关街西段',2,'commercial',[[585,483,106,15],[703,463,100,15],[807,445,81,16],[901,430,82,16],[1099,397,113,16],[1210,381,90,17],[615,529,102,17],[717,511,86,16],[817,495,81,16],[920,477,82,15],[1087,447,85,16],[1191,428,83,16]]);
xiguanRoofs('green','绿色都城东侧街坊',1,'lowrise',[
 [554,310,87,12],[562,335,88,12],[568,359,88,12],[570,384,88,12],[576,407,88,12],[581,432,88,12],[587,457,88,12],
 [675,289,86,12],[681,316,87,12],[685,343,87,12],[690,369,87,12],[695,394,87,12],[700,420,87,12],[704,443,87,12],
 [783,272,76,12],[788,298,76,12],[791,325,76,12],[796,352,76,12],[799,378,76,12],[805,403,76,12],
 [603,566,83,12],[609,591,83,12],[613,617,83,12],[750,550,90,12],[754,576,90,12],[759,600,90,12],[861,533,81,12],[868,558,81,12],[873,583,81,12]
]);
xiguanRoofs('east','上西关街东段',2,'commercial',[[510,275,123,18],[646,253,122,18],[777,233,117,18],[907,211,106,20],[514,334,125,17],[650,313,122,17],[786,292,123,17],[897,274,83,18]]);
xiguanRoofs('east','永安街连接段',6,'residential',[[553,191,103,19],[654,226,126,22],[786,194,91,23],[658,151,122,20],[556,117,124,19],[784,118,89,20],[784,78,89,21]]);
// Distinct narrow roadside roof runs visible beside Yong'an; split into bays
// only at rendering time. Existing traced roofs retain ownership when present.
xiguanRoofs('east','永安街连接段',2,'commercial',[[388,385,69,13,-1.4],[403,475,65,13,-1.4],[419,556,56,13,-1.4],[480,392,68,13,-1.4],[496,480,72,13,-1.4],[511,566,61,13,-1.4]]);
export const xiguanRoofCandidates=xiguanRoofRaw.map((p,i)=>{const [u,v,pw,pd]=p.pixels,[x,z]=xiguanImage(p.frame,u,v),a=xiguanImage(p.frame,u+1,v),m=Math.hypot(a[0]-x,a[1]-z),w=pw*m,d=pd*m;return {...p,id:`xiguan-roof-${i+1}`,x,z,w,d,ring:clearanceRect(x,z,w,d,p.angle),coordinate:localToGeographic([x,z]),footprintSource:xiguanSource(p.frame),heightSource:'satellite-morphology-estimate',estimated:true,footprintEstimated:true,confidence:.3};});
export const xiguanSchoolGround={boundary:xiguanCores[1].ring,court:[[488,308],[732,232],[784,318],[529,398]].map(p=>xiguanImage('school',...p)),track:{center:xiguanImage('school',689,432),w:145,d:72,angle:.34},gate:xiguanImage('school',755,205),approach:[xiguanImage('school',682,20),xiguanImage('school',755,205),xiguanImage('school',778,270)]};
export const xiguanRouteRoads=[...citySurfaceRoads.filter(([, ,name])=>name==='上西关街'||name==='永安北路'),['residential',7,'紫悦城连接路',[[-2757.5,1063.1],[-2536.4,1427.9]]]];
// Visible map labels / public POI, with storefront position explicitly approximate.
export const xiguanBusinessReferences=[
 {name:'菜鸟驿站（绿色都城店）',coordinate:[112.159275,37.196125],source:'https://www.amap.com/place/B0FFLDFT7E',address:'绿色都城4号楼第13间车库',core:'green',color:'#3860ae'},
 ...[['亲亲花艺',275,528,'#6b6451'],['国大药房',357,571,'#567358'],['任记烤肉',674,479,'#713c30'],['辣飘香',783,463,'#8b382b'],['赵一鸣零食',1004,467,'#b83c32'],['明旺电器',1023,519,'#355b78'],['牛牛麻辣拌',1145,395,'#9b4b32']].map(([name,u,v,color])=>({name,frame:'green',pixels:[u,v],source:xiguanSource('green'),address:'上西关街沿线 · 地图店名参考，门面近似',color}))
];
export const xiguanStops=[
 ['绿色都城 · 小区与沿街','green',338,485,338,385,3],['绿色都城 · 楼排全景','green',332,620,325,320,180],
 ['西关小学 · 校门','school',770,235,716,250,3],['西关小学 · 校园全景','school',644,680,630,330,140],
 ['紫悦城至上西关街 · 连接段','connection',375,399,327,320,3],
 ['上西关街 · 绿色都城至田森','green',710,495,870,468,3],['田森西侧 · 上西关街','east',849,280,964,259,3],
].map(([name,frame,u,v,tu,tv,h])=>{const [x,z]=xiguanImage(frame,u,v),[tx,tz]=xiguanImage(frame,tu,tv);return {name,keywords:'西城 绿色都城 西关小学 上西关街 紫悦城 紫悦宸 田森 永安街 补齐',address:'绿色都城—西关小学—紫悦城—田森沿线 · 建筑与门面近似',eye:[x,h,z],target:[tx,h>10?0:2.8,tz]};});
for(const [name,x,z,tx,tz] of [['永安街 · 北段连续门面',-2037,470,-2029,530],['永安街 · 上西关街路口',-1978,869,-1967,930],['永安街 · 柳根街连接段',-1907,1323,-1889,1410],['永安街 · 曙光街连接段',-1832,1819,-1816,1900]])xiguanStops.push({name,keywords:'西城 永安街 永安北路 永安南路 上西关街 田森 补齐',address:'沿地图道路连接各街段，店面和住宅细部近似',eye:[x,3,z],target:[tx,2.8,tz]});
