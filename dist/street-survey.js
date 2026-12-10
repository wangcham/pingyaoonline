import {citySurfaceRoads} from './city-extension.js';
import {roadEvidenceData} from './road-evidence-data.js';
import {roadEvidenceFor} from './road-evidence.js';
import {segments, sample} from './geography.js';
import {landmarkRecords} from './landmarks/data.js';
import {southwestLaneWidth,southwestSegmentId} from './southwest-passage.js';

const surveyedRoadsById = new Map(citySurfaceRoads.map(road => [roadEvidenceFor(road).id, road]));

// The encyclopedia gives the ordinary width between the south gate and the
// east/west streets. It does not measure the shop walls, junctions or tower.
const southStreetRoad=surveyedRoadsById.get(180972563);
export const southStreetWidthReference={metres:5,source:'https://www.zgbk.com/c/2022-12-22/88958.shtml'};
export function surveyedPavingWidth(road){
  return road===southStreetRoad?southStreetWidthReference.metres:southwestLaneWidth(roadEvidenceFor(road).id)??road[1];
}

// Remove only the decorative surface at street mouths and under the tower.
// The continuous, joined base road carries pedestrians through those gaps.
const southStreetStoneSegments=new Map();
if(southStreetRoad){
  const nodes=new Map(southStreetRoad[3].map(p=>[p.join(','),[]]));
  for(const road of citySurfaceRoads){
    if(road===southStreetRoad)continue;
    const path=road[3];
    for(let i=0;i<path.length;i++){
      const arms=nodes.get(path[i].join(','));
      if(!arms)continue;
      for(const q of [path[i-1],path[i+1]])if(q)arms.push({q,half:road[1]/2});
    }
  }
  const towerRing=landmarkRecords.find(p=>p.id==='tower').ring,half=surveyedPavingWidth(southStreetRoad)/2;
  for(const line of segments(southStreetRoad[3])){
    const {start,end,length}=line,dx=(end[0]-start[0])/length,dz=(end[1]-start[1])/length;
    // Project each joining arm's full paved width onto this leg. A road
    // continuing away in the opposite direction adds only its end corners.
    const mouth=(p,direction)=>Math.max(0,...nodes.get(p.join(',')).map(({q,half:branchHalf})=>{
      const x=q[0]-p[0],z=q[1]-p[1],len=Math.hypot(x,z);
      if(len<.04)return 0;
      const dot=(x*dx+z*dz)*direction/len,cross=Math.abs(x*dz-z*dx)/len;
      if(dot<=0)return branchHalf*cross;
      return Math.min(len*dot+branchHalf*cross,(branchHalf+half*dot)/Math.max(cross,1e-9));
    }));
    const first=mouth(start,1),last=length-mouth(end,-1);
    const along=towerRing.map(([x,z])=>(x-start[0])*dx+(z-start[1])*dz);
    const across=towerRing.map(([x,z])=>(z-start[1])*dx-(x-start[0])*dz);
    const towerCrosses=Math.min(...across)<half&&Math.max(...across)>-half;
    const intervals=towerCrosses?[[first,Math.min(last,Math.min(...along))],[Math.max(first,Math.max(...along)),last]]:[[first,last]];
    southStreetStoneSegments.set([start,end].join('/'),intervals.filter(([a,b])=>b-a>.04).map(([a,b])=>[sample(line,a/length),sample(line,b/length)]));
  }
}

export function oldTownStonePavingRuns(name,line,layoutWidth){
  const southwestWidth=southwestLaneWidth(southwestSegmentId(line.start,line.end));
  if(southwestWidth)return [[line.start,line.end,southwestWidth]];
  const ordinary=name===southStreetRoad?.[2]&&southStreetStoneSegments.get([line.start,line.end].join('/'));
  return ordinary
    ? ordinary.map(([a,b])=>[a,b,surveyedPavingWidth(southStreetRoad)])
    : [[line.start,line.end,layoutWidth]];
}

function crossingHeading(road, point) {
  const vertices = road[3];
  const index = vertices.findIndex(([x,z]) => x === point[0] && z === point[1]);
  if (index < 0) return null;
  const a = vertices[Math.max(index - 1, 0)], b = vertices[Math.min(index + 1, vertices.length - 1)];
  const length = Math.hypot(b[0]-a[0], b[1]-a[1]);
  return length ? [(b[0]-a[0])/length, (b[1]-a[1])/length] : null;
}

export const surveyedZebras = [];
for (const node of roadEvidenceData.crossings) {
  if (node.markings !== 'zebra') continue;
  const members = node.ways.map(id => surveyedRoadsById.get(id)).filter(Boolean);
  const road = members.find(r => !['footway','pedestrian','cycleway','path','steps'].includes(r[0]));
  const footway = members.find(r => roadEvidenceFor(r).footway === 'crossing');
  if (!road || !footway) continue;
  const heading = crossingHeading(road,node.point), walk = crossingHeading(footway,node.point);
  if (!heading || !walk) continue;
  const [dx,dz] = heading;
  const across = Math.abs(dx*walk[1]-dz*walk[0]);
  if (across < .25) continue;
  // Bar sizes are estimated. The tagged crossing point and both road axes
  // control the location and skew. Leave a margin inside the model roadway.
  const halfWidth = road[1]/2 - .28;
  const bars = [];
  for (let s = -Math.floor((halfWidth-.22)/.82)*.82; s+.22 <= halfWidth; s += .82) {
    const x = node.point[0] + walk[0]*s/across, z = node.point[1] + walk[1]*s/across;
    bars.push({x,z,length:footway[1]/across, width:.44, yaw:-Math.atan2(dz,dx)});
  }
  surveyedZebras.push({id:node.id, point:node.point, heading, roadWidth:road[1], bars});
}

// Choose representative ways by source ID. Cameras sit on their mapped
// centerline and look down the same carriageway as the street-level player.
const streetReviewSites = [
  [180972559,'东水道巷 · 石铺小巷','石铺路面，资料标有两侧人行道和无分道标线'],
  [1444979902,'平遥站旁 · 混凝土支路','支路标注为混凝土铺面'],
  [551930217,'曙光街 · 双车道','单向两车道，沥青铺面'],
  [306205980,'文景大道 · 三车道','单向三车道，沥青铺面'],
];
export const streetReviewStops = streetReviewSites.flatMap(([id,name,note]) => {
  const road = surveyedRoadsById.get(id);
  if (!road) return [];
  const line = segments(road[3]).sort((a,b) => b.length-a.length)[0];
  if (!line) return [];
  const [x,z] = sample(line,.42), [tx,tz] = sample(line,Math.min(.9,.42+12/line.length));
  return [{name,keywords:'街道验收',address:note + '。路宽为估算。',eye:[x,1.8,z],target:[tx,.85,tz]}];
});
for (const {point:[x,z],heading:[dx,dz]} of surveyedZebras) {
  streetReviewStops.push({name:'东北片 · 人行横道',keywords:'街道验收 斑马线',address:'过街点与两条道路均有地图标注，白线尺寸为估算。',
    eye:[x-7*dx,1.75,z-7*dz],target:[x,.3,z]});
}
streetReviewStops.push({name:'东南线 · 步行与骑行',keywords:'街道验收 自行车道',
  address:'对应路段标有右侧独立自行车道和人行道，横断面宽度估算。',eye:[-1050,2.3,-716],target:[-1069,1,-695]});
streetReviewStops.push({name:'家家利超市 · 屋顶红字',keywords:'街道验收 门面实拍',
  address:'对照高德地点相册的屋顶红字、支架与窗带。',eye:[-1594,2.7,-119],target:[-1581.2,4.7,-110]});
streetReviewStops.push({name:'武庙酒楼 · 三开间门脸',keywords:'街道验收 门面实拍',
  address:'书院街50号。对照正面实拍的木门窗、中央匾额与菜品图。',eye:[-569.304754746,2.05,706.114073669],target:[-567.455656666,2.6,712.865431777]});
streetReviewStops.push(
  {name:'南关大路 · 迎薰门外树列',keywords:'街道验收 南门',address:'六条地图树列沿步行轴线排布，单株间距为估算。',
    eye:[-16,4.2,866],target:[-39,2.5,748]},
  {name:'中都路 · 平遥站站前',keywords:'街道验收 停车场 普速火车站',address:'中都路14号。对照站前停车区、入口雨棚和屋顶站名。',
    eye:[-1746,2.7,-227],target:[-1745,5.2,-271]},
  {name:'平遥古城站 · 东侧停车区',keywords:'街道验收 高铁站 站前过街',address:'对照地图中的停车场周界、车行通道与过街点。',
    eye:[-3262,85,5392],target:[-3250,0,5260]},
  {name:'平遥古城站 · 西侧过街点',keywords:'街道验收 高铁站 步道',address:'对照站前路过街位置、西侧步道折点与台阶。标线形式待核。',
    eye:[-3475.51,11,5411.33],target:[-3439.42,1,5444.02]},
  {name:'平南路 · 五育书店门面',keywords:'街道验收 书店实拍',address:'对照高德地点实拍的双色店招与分组门窗。',
    eye:[1920.04,2,135.9],target:[1921.16,2,144.86]},
  {name:'南大街 · 市楼以南铺装',keywords:'街道验收 明清街',address:'文献记载普通街宽约 5 米，门线和路口宽度待量测。',
    eye:[-208.5,1.88,101],target:[-224.225,4.75,23.66]},
  {name:'西大街 · 日昇昌票号入口',keywords:'街道验收 日升昌',address:'对照 2013 年实拍的石阶、雕板、门窗和博物馆竖牌。',
    eye:[-403.333527,2,-87.304917],target:[-402.932350,2.65,-78.755703]},
  {name:'西大街 · 日昇昌右门柱近景',keywords:'街道验收 日升昌',address:'斜看门楣、博物馆竖匾与邻窗。',
    eye:[-409.469458,2.15,-83.958224],target:[-406.434716,2.6,-78.176109]},
  {name:'育才街 · 华风荟昌禾林',keywords:'街道验收 古陶二中',address:'高德照片可辨中门、双护栏窗、红底黄字招牌和二层窗带。',
    eye:[1552.076,2.55,-1106.613],target:[1555.618,2.02,-1097.197]},
  {name:'西城新区 · 支路平交道口',keywords:'街道验收 铁路',address:'支路穿过两股有轨距标注的铁路，轨床、路面和轨枕细部按比例估算。',
    eye:[-3786.9,2.65,1440.7],target:[-3792.65,.26,1428.1]}
);

streetReviewStops.push(
  {name:'惠济桥 · 桥面与石栏',keywords:'街道验收',address:'顺桥轴看石板桥面、起拱与两边石栏。桥宽采用文献值 7.4 米。',
    eye:[632.3,2.15,-545.9],target:[649,2.7,-584.4]},
  {name:'惠济桥 · 侧面拱孔',keywords:'街道验收',address:'从河侧看拱孔、桥墩与桥面纵坡。拱径和水位仍待测量。',
    eye:[705,4.8,-548],target:[645.65,-1.6,-576.7]},
  {name:'东大街 · 清虚观门前',keywords:'街道验收',address:'从街上看院门前的木牌坊、石柱脚和门前铺地。构件按照片比例估算。',
    eye:[237.75,2.7,-208.6],target:[235.45,4.25,-224.45]},
  {name:'下西关街 · 文具与钟表眼镜两店',keywords:'街道验收',address:'对照高德两家门面的照片，看相邻店招、檐线及人行一侧的开间关系。',
    eye:[-1812.739,4.4,125.309],target:[-1811.463,3.91,137.04]}
);

streetReviewStops.push(
  {name:"北大街 · 拱极门内门",keywords:'街道验收',address:"从北大街望向内门洞与上方城楼，检查街道轴线是否接入主城墙。",
    eye:[-540,2.2,-617.5],target:[-547.55,10.1,-649.65]},
  {name:"拱极门 · 瓮城与北城墙",keywords:'街道验收',address:"俯看主城墙、瓮城院子和北侧门洞的位置关系。",
    eye:[-515,39,-705],target:[-549,8.5,-660]},
  {name:"拱极门 · 临院柱廊和圆窗",keywords:'街道验收',address:"从城墙步道看朝向瓮城的开间、深色柱廊、圆窗和三道出檐。",
    eye:[-544.4539,12.2,-676.8686],target:[-547.55,18.2,-649.65]}
);

streetReviewStops.push(
  {name:"曙光东街 · 康明眼科街面",keywords:'街道验收',address:"从曙光东街看楼面的白色小面砖、竖向院名、绿色窗带与顶层窗楣。外观依据院方实拍，楼体尺寸和门线待测。",
    eye:[-352.8748,3.2,1609.5181],target:[-353.9632,7.3,1575.5493]},
  {name:"曙光东街 · 康明眼科门前",keywords:'街道验收',address:"从台阶前看玻璃门雨棚、中英文招牌和右侧视标牌。",
    eye:[-349.2629,2.05,1589.2507],target:[-352.1162,3.65,1575.7252]},
  {name:"曙光街西段 · 中财管道与沐言造型",keywords:'街道验收',address:"以两店之间的石柱为参照，看绿色招牌、卷帘、蓝色门框和临街台阶。",
    eye:[-2103.42,2.5,1903.84],target:[-2101.33,2.3,1917.69]}
);

streetReviewStops.push(
  {name:"文景大道 · 中央分隔带开口",keywords:'街道验收',address:"从斜上方看两幅道路之间的中央分隔带、铺装开口和两端衔接。",
    eye:[-3853,28,3764],target:[-3837,0,3822]},
  {name:"曙光街西段 · 三间铺面",keywords:'街道验收',address:"从街对面看一烟酒鼎、中财管道、沐言造型的开间与接缝。酒铺在中财左侧的排位仍待现场核实。",
    eye:[-2100.034,2.64,1900.8],target:[-2097.5526,2.4,1917.114]}
);

streetReviewStops.push(
  {name:"文景大道 · 南侧开口与中央绿地",keywords:'街道验收',address:"从东南望向南开口和两幅道路之间的长条绿地。影像可判读岛头和道路外形，路缘高度仍待实测。",
    eye:[-3686,45,4305],target:[-3728,0.2,4218]}
);

streetReviewStops.push(
  {name:"中都东街 · 全季酒店北门店",keywords:'街道验收',address:"从街道看五层临街体量、深色金属面板和四排客房窗。本次按卫星屋顶接缝处理东北端，相邻整排房屋的门面仍待复核。",
    eye:[-332.244,3.3,-1204.935],target:[-362.183,8.4,-1232.913]},
  {name:"中都东街 · 酒店门前石阶",keywords:'街道验收',address:"站在入口前，看外挑门头、玻璃门和两侧台地之间的石阶。",
    eye:[-351.827,2.04,-1224.248],target:[-360.765,3.2,-1234.427]}
);

streetReviewStops.push(
  {name:"春蕾路 · 四十里铺羊肉面",keywords:'街道验收',address:"从春蕾路看两块红色店招、二层窗、竖排空调和窄门洞。楼层及街面构成依据高德正面实拍。",
    eye:[-717.78,2.25,2800.35],target:[-733.39,3.3,2803.25]}
);

streetReviewStops.push(
  {name:"学府东街 · 文琴源面馆与昌宜居",keywords:'街道验收',address:"朝学府东街北侧看同一张照片里并排的红底面馆招牌、银灰色昌宜居门头和临街开间。",
    eye:[1637.3,2.38,-478.15],target:[1634.95,2.83,-493.16]}
);

streetReviewStops.push(
  {name:"京昆高速 · 平遥互通匝道桥",keywords:'街道验收',address:"从收费站以南俯看匝道斜跨两幅高速公路，核对桥面与引道位置。",
    eye:[70,33,3955],target:[9,3,3896]},
  {name:"京昆高速 · 匝道桥下",keywords:'街道验收',address:"沿高速公路核对匝道上跨关系和桥下通行空间，净高属于模型估算。",
    eye:[-29.9,1.9,3926.7],target:[10,3.1,3891.4]}
);

streetReviewStops.push(
  {name:"城隍庙街 · 牌坊与山门",keywords:'街道验收',address:"从城隍庙街看临街牌坊、双鱼影壁，再顺轴线看院内山门。",
    eye:[99.687,2.35,273.434],target:[94.246,4.85,251.351]},
  {name:"城隍庙 · 山门石阶",keywords:'街道验收',address:"从前院对照正面四字、中央入口与石台阶。该机位距 2013 年正面照片的相机定位约两米。",
    eye:[97.082,2,255.765],target:[92.96,2.5,244.115]}
);

streetReviewStops.push(
  {name:"里村玉皇庙 · 呼北线旁的院落",keywords:'街道验收',address:"俯看呼北线旁的北侧横屋、东西两条纵屋面、中央院地与南侧浅色区域。屋顶范围可由两套影像交叉辨认。",
    eye:[-3816.462,43,-1512.57],target:[-3842.357,1,-1548.098]},
  {name:"里村玉皇庙 · 南侧村巷",keywords:'街道验收',address:"从南侧村巷看两排纵屋与后方横脊的关系。单体高度与瓦面材质为估算，入口细部缺少地面实拍。",
    eye:[-3837.834,4.9,-1522.388],target:[-3844.281,2.5,-1557.818]}
);

streetReviewStops.push(
  {name:"双林大道路口 · 冠云牛肉与憨农土菜馆",keywords:'街道验收',address:"从路口西北侧支巷看餐馆的银灰色边框、相接的牛肉店侧牌与楼上的窗。两家店的高德实拍均拍到相邻店面。",
    eye:[-1818.25,2.35,2112.3],target:[-1815.8,2.7,2127.7]}
);

streetReviewStops.push(
  {name:"平遥互通 · 大西铁路下穿口",keywords:'街道验收',address:"看铁路高架与高速互通的不同标高，以及匝道如何从铁路下方分向高速。影像可辨线位，净高为模型估算。",
    eye:[-120,26,3705],target:[-56,4,3744]}
);

streetReviewStops.push(
  {name:"京昆高速 · 平遥互通全貌",keywords:'街道验收',address:"俯看收费站方向的分叉、回转匝道、高速上跨与铁路下穿，四个外接端点均在画面内。",
    eye:[110,480,4070],target:[-60,0,3900]},
  {name:"里村 · 呼北线与村巷路口",keywords:'街道验收',address:"对照呼北线旁的农地、树带与村巷。看两处东西向路口如何把主路和向南穿过村居的支巷接起来。",
    eye:[-3735.414,105,-1447.3],target:[-3862.929,1,-1518.467]},
  {name:"西大街 · 凤仪门街口",keywords:'街道验收',address:"从城内西大街仰看凤仪门，核对沿街石基、门道以及两道大屋檐。",
    eye:[-1113.4,2,51.6],target:[-1157.2,9.7,63.6]},
  {name:"下西门 · 凤仪门城楼",keywords:'街道验收',address:"从城墙步道斜看城楼在门道上的位置与屋檐层数。",
    eye:[-1145.8,14.2,38.5],target:[-1156.8,16.6,63.25]}
);

streetReviewStops.push(
  {name:"城隍庙街 · 新东门外",keywords:'街道验收',address:"沿城隍庙街向西看新东门，核对城墙下的东西通道与墙顶步道。",
    eye:[436,2.1,212.8],target:[406.2,3,216.6]},
  {name:"新东门 · 从城内走向罗哲文路",keywords:'街道验收',address:"从城墙内侧沿道路看向罗哲文路，核对步行与行车空间。",
    eye:[390,2.1,219.5],target:[408,2.9,216.4]}
);

streetReviewStops.push(
  {name:"春蕾路 · 佳美、佳音钢琴与红亮超市",keywords:'街道验收',address:"看同一段瓷砖柱和二层窗下的三个开间。照片里的佳音钢琴夹在佳美与红亮之间，靠近职教艺墅出入口的一端可见蓝雨篷。",
    eye:[-695.795,2.4,2930.362],target:[-711.055,3.08,2925.405]}
);

streetReviewStops.push(
  {name:"衙门街 · 观风楼西券门",keywords:'街道验收',address:"从县衙一侧向东看。按骑楼在 OSM 上的四角位置打通原实心楼座，重建西向观风楼匾、券石与砖花栏墙；开口净宽与檐高依据照片估算。",
    eye:[-431.9,1.72,376.85],target:[-411.8,4.36,372.7]},
  {name:"衙门街 · 听雨楼东立面",keywords:'街道验收',address:"从东侧沿街望向县衙。近看东侧听雨楼匾、两层挑檐、透孔砖栏和券洞上方的磨蚀石匾。实拍摄于 2014 年 12 月 26 日。",
    eye:[-394.5,1.7,369.52],target:[-411.8,4.35,372.68]},
  {name:"衙门街 · 从券下穿行",keywords:'街道验收',address:"站在原建筑轮廓内向西看。旧版把整座楼当成实心建筑，新版沿真实街轴保留券拱下的连续路面与两侧砖墩。",
    eye:[-410,1.62,372.38],target:[-427,1.65,375.48]},
  {name:"上西关街 · 兴平家园入口",keywords:'街道验收',address:"从上西关街向南看兴平家园四字门楼，核对高德实拍中的入口宽度、岗亭和出入分流。",
    eye:[-2612.75,2.4,1048.31],target:[-2607,4.2,1081.83]}
);

streetReviewStops.push(
  {name:"米家巷12号 · 巷口看院落",keywords:'街道验收',address:"从米家巷看临街横屋、第一进院与中部过厅。院地在全球遗产基金会的保护工程底图中有单独标识，屋脊和进深再与两套卫星图比对。",
    eye:[-90.069,19,188.175],target:[-66.704,1.5,220.784]},
  {name:"米家巷12号 · 第一进院",keywords:'街道验收',address:"站在院里检查修后照片中的三开间立面、木窗、红柱与院地高差。屋高、开间和踏步尺寸仍是估算。",
    eye:[-68.153,1.72,209.523],target:[-65.61,2.28,220.636]}
);

streetReviewStops.push(
  {name:"京昆高速 · 平遥收费站入口",keywords:'街道验收',address:"从高速一侧望向收费棚。历史实拍可辨分置的「平」「遥」金字、红色檐口和开放桁架，棚顶与分隔岛的平面位置另用双源卫星影像核对。",
    eye:[-110,2.1,3604],target:[-129.4,4.2,3549.5]},
  {name:"京昆高速 · 平遥收费广场",keywords:'街道验收',address:"从进城方向看蓝色横向棚顶、收费车道展开的范围与岛头。两向车流通往高速匝道与城南道路。",
    eye:[-186,28,3504],target:[-129.4,2,3549.5]}
);

streetReviewStops.push(
  {name:"县衙门前 · 从正门看向观风楼",keywords:'街道验收',address:"对照县衙正门、斜向展开的两道翼墙和东侧小门，再向东看衙门街上的过街楼。院门和街道位置、翼墙长度与门高分别核对。",
    eye:[-452,1.73,380.63],target:[-430,3.15,370.35]}
);

streetReviewStops.push(
  {name:"县衙门前 · 从过街楼回看侧门",keywords:'街道验收',address:"以 2018 年 4 月 13 日从楼上拍的照片作为取景参考，向西回看县衙临街翼墙、小门和石狮。两幅模型截图使用同一数字机位。",
    eye:[-414.94,7.02,372.72],target:[-438.9,2.7,374]}
);

streetReviewStops.push(
  {name:"南大街 · 市楼南口的凿面路",keywords:'街道验收',address:"由南向市楼走近。2025 年 6 月 6 日的照片可辨石板上的细密凿纹、三块矩形盖板和柱脚两侧石阶。新版还修正了楼下肉眼可见、人物却无法穿过的障碍。",
    eye:[-220.34,1.6,43.69],target:[-222.28,0.95,32.04]},
  {name:"昌源西街北四巷 · 沿街铺面",keywords:'街道验收',address:"从巷北向南看裕隆堂醋坊的双开间、三宝碗托、舒康足浴和见一面饭馆。醋坊尽端接着一条小巷，临街两门按实拍留通。",
    eye:[-728.69,2.8,1125.25],target:[-724.16,3.3,1149.84]},
  {name:"东城外缘 · 和诚中学题名墙",keywords:'街道验收',address:"从门前看红色题名墙和石基。高德两张实拍能对上转角与直栅门，临街的题字、檐线和门面按照片校形。",
    eye:[2611.07,1.68,-691.139],target:[2610.303,1.6,-696.999]},
  {name:"东城外缘 · 和诚校门墙角",keywords:'街道验收',address:"从斜侧看题名墙的转折和底部石座，核对门洞两侧关系。",
    eye:[2616.872,1.8,-692.654],target:[2611.225,1.44,-697.281]}
);

streetReviewStops.push(
  {name:"南街 · 西南居民巷穿楼",keywords:'街道验收',address:"在南街向东看，2019 年的地图实地调查标出穿楼路段，巷道与楼体两端共用节点。普通段宽按地名资料约 3.5 米；洞型、楼名和上部立面仍待近照核实。",
    eye:[-843.65,1.72,845.27],target:[-830.4,2.55,840.75]}
);

streetReviewStops.push(
  {name:"永安路与曙光街 · 四个过街口",keywords:'街道验收',address:"由西南俯看。四条斑马线、车行道展宽及绿地边缘按两套校正过坐标的卫星影像落位。",
    eye:[-1854.11,89,1898.11],target:[-1823.36,0,1833.8]},
  {name:"永安路与曙光街 · 从西侧过街",keywords:'街道验收',address:"站在曙光街西侧过街口，朝东北看永安路。旧版占着路口的补房已在影像中逐一核对。",
    eye:[-1850.34,2.4,1856.08],target:[-1814.58,2.7,1818.31]},
  {name:"南大街41号 · 长升源黄酒庄",keywords:'街道验收',address:"市楼以南，从南大街对面看黑木门面、招牌、灯笼和店前石阶。2025年6月6日的正照与侧照可互相定位。",
    eye:[-217.4,2.12,36.85],target:[-226.58,2.95,36.84]},
  {name:"云路 · 文庙对街影壁",keywords:'街道验收',address:"由棂星门一侧望向街对面的影壁。正面砖檐、灰石台座和木栅取自2013年8月25日实拍。",
    eye:[210.2,1.75,501.1],target:[218.2,2.8,513.8]},
  {name:"云路 · 影壁砖檐与石座",keywords:'街道验收',address:"从西侧近看影壁上的灰石斜方、中央木栅和琉璃小檐，同时可核对两侧道路的走向。",
    eye:[209,1.72,509.9],target:[217.4,2.68,514.02]}
);

streetReviewStops.push(
  {name:"柳根街 · 从西引道看主隧道",keywords:'街道验收',address:"从西向东看汽车主隧道。道路逐渐下坡至广场下方，洞门高度及构件尺度为估算。",
    eye:[-679,2.75,1091.5],target:[-605,-2.1,1074]},
  {name:"柳根街 · 南关大路短盖板",keywords:'街道验收',address:"从东南侧观察约50米的短盖板和两侧开敞槽；车道在下，南关大路步行轴在上。",
    eye:[30,52,1075],target:[-26,0,962]},
  {name:"柳根街 · 康宁路与隧顶广场",keywords:'街道验收',address:"俯看约466米长的主盖板、露天路槽和南关路口短盖板，以及上方横穿的街道与广场。",
    eye:[-365,355,1495],target:[-355,0,1026]},
  {name:"柳根街 · 隧顶花坛与圆形铺地",keywords:'街道验收',address:"从南侧看主隧道顶部广场的花坛与圆形铺地，可同时核对附近步行路径。",
    eye:[-478,23,1093],target:[-430.9,0.2,1034.7]}
);

streetReviewStops.push(
  {name:"曙光小区 · 转角零食店与天天乐",keywords:'街道验收',address:"从永安路东北角看赵一鸣零食的西、南两面与紧挨的餐馆，铺面转角、招牌朝向和门前铺地可与同框实拍核对。",
    eye:[-1816.024,2.62,1805.385],target:[-1798.805,3.25,1786.806]}
);

streetReviewStops.push(
  {name:"曙光小区 · 从永安路近看铺面",keywords:'街道验收',address:"从永安路对店拍照的方向，看街角长招牌、敞开的一锅一面与旁边的紫帘开间。",
    eye:[-1816.185,2.22,1786.902],target:[-1802.075,2.85,1780.018]},
  {name:"汇通路 · 书林家园穿楼口",keywords:'街道验收',address:"汇通路东侧从临街铺房中间穿入。地面实拍能辨门洞、二层以上的窗列和两侧连续商铺。",
    eye:[-2926.047,2.25,1713.252],target:[-2907.46,3.65,1701.482]},
  {name:"汇通路 · 书林家园沿街面馆",keywords:'街道验收',address:"从门前停车带斜看书林家园东南段的面馆。图上招牌、门窗比例与商住楼首层相对应。",
    eye:[-2905.669,2.15,1744.498],target:[-2885.739,3.05,1735.783]}
);

streetReviewStops.push(
  {name:"G03 古城站 · 广场看完整站房",keywords:'街道验收',address:"在站前中轴看两座石壁、中央出檐和五个独立站名字。视点按照片构图估定。",
    eye:[-3422.691,2.1,5393.294],target:[-3382.659,8.65,5466.572]},
  {name:"G03 古城站 · 进站口与木色窗棂",keywords:'街道验收',address:"从上层平台斜看进站口、上排气窗、红褐色立柱和屋檐。",
    eye:[-3402.137,5.62,5460.12],target:[-3383.474,8.8,5465.08]},
  {name:"G03 古城站 · 屋脊站名与支架",keywords:'街道验收',address:"架高视点看红色站名的厚度、镂空和斜撑，也可回到楼前核对。",
    eye:[-3417.787,21.6,5448.159],target:[-3381.988,19.9,5467.801]},
  {name:"G03 古城站 · 西南梯道与绿坡",keywords:'街道验收',address:"从西南侧看梯道分段与转折坡道，栏杆旁留有通行面。",
    eye:[-3453.86,1.6,5467.64],target:[-3446.4,2.15,5480.88]},
  {name:"G03 古城站 · 双幅石阶与上层平台",keywords:'街道验收',address:"朝站房看两幅石阶、中间栏杆与右侧折返坡道。",
    eye:[-3435.7,1.7,5447.69],target:[-3430.83,2.85,5475.8]},
  {name:"G03 古城站 · 站前广场对面",keywords:'街道验收',address:"从广场对面架高看屋面、入口高台、草坡与两侧梯道，可和公开近正面照逐层比较。",
    eye:[-3434.356,14.3,5374.028],target:[-3386.015,8.35,5460.429]},
  {name:"F03 通城街村巷 · 祥和院门",keywords:'街道验收',address:"从村巷前场看门下台阶、门框和相邻院墙。",
    eye:[2004.92,1.67,-1326.391],target:[2003.808,2,-1333.151]},
  {name:"F03 通城街村巷 · 联排院墙与架空管",keywords:'街道验收',address:"从斜侧看前场、相邻院门与沿墙架空管线。",
    eye:[2010.64,1.76,-1326.116],target:[1999.639,2,-1332.617]}
);

streetReviewStops.push(
  {name:"D01 岳壁乡二中 · 南门村路",keywords:'街道验收',address:"站在村路上看蓝顶侧房、白瓷砖门柱和收拢的伸缩门。",
    eye:[1640.75,2.12,1120.37],target:[1642.06,2.3,1105.54]},
  {name:"D01 岳壁乡二中 · 街侧看门廊",keywords:'街道验收',address:"从临街一侧看东门柱、低墙和照片中露出的橙色门廊。",
    eye:[1645.94,2.05,1115.1],target:[1629.6,2.7,1075.26]}
);

streetReviewStops.push(
  {name:"A04/B02 迎薰门 · 广场和外券",keywords:'街道验收',address:"从南关大路桥上看门前广场、浅色「迎薰」石额和城楼。",
    eye:[-44.52,1.98,677.62],target:[-63.05,6.15,653.15]},
  {name:"迎薰门 · 旧砖券与门额",keywords:'街道验收',address:"近看外券门额、拱砖、内凹门脸与不同年代的墙面修补痕迹。",
    eye:[-62.98,1.79,659.3],target:[-63.05,5.35,653.15]},
  {name:"A04 南马道街 · 迎薰门内侧",keywords:'街道验收',address:"从南马道街看高台背面，再由石板短巷、内券和院坪走到门前广场。",
    eye:[-74.97,1.8,610.18],target:[-70.33,5.2,625.8]},
  {name:"迎薰门 · 双券瓮城全貌",keywords:'街道验收',address:"升高机位看真实瓮城院界、两道门券及由南大街转入的街道。",
    eye:[-30,38,668],target:[-59.8,9.5,640]},
  {name:"迎薰门城楼 · 五间回廊和三重檐",keywords:'街道验收',address:"从瓮城墙顶看城楼下廊、细木窗格、琉璃剪边和三重檐层次。",
    eye:[-59.48,12.6,649.61],target:[-69.6,18.65,629.05]},
  {name:"迎薰门城楼 · 四省通衢",keywords:'街道验收',address:"从墙顶近看「四省通衢」匾和斗拱彩绘。",
    eye:[-63.89,13.2,648.11],target:[-68.51,20.85,632.69]},
  {name:"B02 迎薰门外 · 从岸侧看单孔桥",keywords:'街道验收',address:"从岸边回看单孔、桥台与河岸；可和旧版相同位置比较。",
    eye:[-32.92,1.58,673.45],target:[-45.6,-0.15,671.49]},
  {name:"B02 南关大路 · 步行过桥",keywords:'街道验收',address:"从南关大路经桥面入门前广场。",
    eye:[-43.91,1.84,683.3],target:[-47.49,1.15,662.59]},
  {name:"E02 曙光花园 · 临街五铺",keywords:'街道验收',address:"沿人行道看五间相邻铺面、抬高的店前平台与石阶。",
    eye:[-277.97,2.3,1606.1],target:[-270.38,2.4,1624.3]},
  {name:"E02 曙光花园 · 北门巷口",keywords:'街道验收',address:"从北侧街道看黑石金字横墙与住宅巷口两翼。",
    eye:[-264.03,2.05,1608.84],target:[-256.66,2.08,1625.05]}
);

streetReviewStops.push(
  {name:"F02 中都东路 · 冠云厂门正面",keywords:'街道验收',address:"由中都东路望向冠云厂区，看两侧弧墙、中央厂名石和分别设闸的入口。",
    eye:[-32.045,1.75,-1394.307],target:[-22.007,2,-1374.582]},
  {name:"F02 冠云厂门 · 门房与伸缩门",keywords:'街道验收',address:"沿临街开口斜看门房、两条出入口、旗杆、厂名石和缀有灯带的翼墙。",
    eye:[-47.315,1.85,-1381.764],target:[-21.793,1.95,-1374.012]}
);

streetReviewStops.push(
  {name:"迎薰门 · 东侧次院瓦檐",keywords:'街道验收',address:"从东侧院坪看向分隔墙、长短瓦檐和檐下柱列。院底高差据航拍估算。",
    eye:[-45.74,7.03,634.05],target:[-55.22,7.67,636.27]}
);

streetReviewStops.push(
  {name:"A04 南马道街 · 城内遗址与南门全景",keywords:'街道验收',address:"从南北铺石步道看两侧绿篱、矮砖基、券洞与城楼。摄影位置按实拍和俯视图对齐。",
    eye:[-77.92,1.78,592.71],target:[-70.03,9.7,626.88]}
);

streetReviewStops.push(
  {name:"E03 艺苑东街 · 书店文具与超市",keywords:'街道验收',address:"从职校对街看连续门面、中央三层楼和东侧二层长窗。",
    eye:[-635.434,2.2,2586.2472],target:[-635.7013,2.78,2562.7149]},
  {name:"E03 艺苑东街 · 沿人行道看店序",keywords:'街道验收',address:"从西南看店铺的相邻次序、门头、停车带和树池。",
    eye:[-661.2961,2.2,2588.5139],target:[-653.5715,2.78,2566.17]}
);

streetReviewStops.push(
  {name:"G02 文景大道 · 西侧田路岔口",keywords:'街道验收',address:"从临路铺面往西看连接田块的土路、分岔和田埂。",
    eye:[-3826.22,1.82,3960.8],target:[-3877.17,0.92,3994.41]},
  {name:"G02 文景大道 · 两侧田块与路幅",keywords:'街道验收',address:"从上方对照两幅车道、外侧铺面、成排行道树、两处田间开口与农业地块。",
    eye:[-3874.96,82,4108.86],target:[-3803.33,0.8,3987.73]},
  {name:"G02 文景大道 · 东侧行道树与铺面",keywords:'街道验收',address:"沿东侧树列看外侧铺面与贴车道的种植带。两者通过田间开口连接到路东地头。",
    eye:[-3794.14,3.4,3884.67],target:[-3778.34,1.2,3931.15]},
  {name:"G02 文景大道 · 东侧地头开口",keywords:'街道验收',address:"从东侧地头看车辙、分岔和穿过树带的开口，路对面是西侧农田。",
    eye:[-3730.46,19,3924.30],target:[-3771.68,0.60,3902.38]},
  {name:"B02 迎薰门 · 广场导览牌",keywords:'街道验收',address:"从门外石板步道旁看导览板的深色框架、景区图和靠墙一侧的世界文化遗产碑。",
    eye:[-54.54,2.05,669.01],target:[-51.5,1.85,660.8]}
);
