// Street-level reference points from the existing school, landmark and street views.
// Kept separate from the 3D scene and its collision data. IDs are permanent save keys.
import {longStops,pickup,stops} from './street-games.js';
import {homes} from './residences.js';

function group(category,rows){
  return rows.map(([id,name,x,z,hint,radius=18])=>({id,name,x,z,hint,radius,category}));
}
function delivery(id,hint){
  const {name,x,z}=stops.find(s=>s.id===id);
  return [id,name,x,z,hint,11];
}

export const schools='校园',gates='城门',food='寻味';
export const places=[
  ...group(schools,[
    ['second','平遥二中',-1858,148,'下西关街 · 北门',21],
    ['pingyao','平遥中学',1918,50,'东南门外广场',23],
    ['third','平遥三中',-1971,1839,'东南门'],
    ['experiment','平遥实验中学',-527,1427,'曙光路 51 号',22],
    ['vocational','平遥现代工程技术学校',-592,2627,'艺苑东街 · 东校区北门',22],
    ['gutao1','古陶一中',-2350,1356,'柳根西街 61 号',22],
    ['gutao2','古陶二中',1362,-1055,'惠济路东侧 · 校名墙旁',24],
    ['hecheng','平遥和诚中学',2623,-684,'海峰家园以东 · 新校区',22],
    ['ninggu','宁固中学',-11364,-2276,'宁固镇 · 南门拱廊前',22],
    ['yuebi','岳壁中学',2573,4856,'岳壁乡 · 平孟路东门',24]
  ]),
  ...group(gates,[
    ['qinhan','亲翰门',333,-202,'下东门'],
    ['gongji','拱极门',-548,-650,'北门'],
    ['fengyi','凤仪门',-1157,64,'下西门'],
    ['yingxun','迎薰门',-70,629,'南门'],
    ['yongding','永定门',-1049,809,'上西门'],
    ['taihe','泰和门',438,381,'上东门']
  ]),
  ...group('古迹',[
    ['tower','市楼',-222,35,'南大街 · 金井楼下'],
    ['bank','日昇昌票号',-401,-88,'西大街 · 票号门前'],
    ['yamen','平遥县衙',-442,378,'县衙南侧'],
    ['temple','平遥文庙',217,506,'文庙南侧'],
    ['chenghuang','平遥城隍庙',86,273,'城隍庙临街牌楼'],
    ['qingxu','清虚观',238,-210,'清虚观南侧'],
    ['shuanglin','双林寺',-4991,3756,'双林寺门楼外',28],
    ['zhenguo','镇国寺',7921,-9059,'镇国寺山门外',28]
  ]),
  ...group(food,[
    ['cake',pickup.name,pickup.x,pickup.z,'下西关街 · 油糕店门前',10],
    delivery('food','美食广场门前'),delivery('noodles','牛肉丸子面店前'),
    delivery('tea','茶饮店前'),delivery('coffee','咖啡店前'),delivery('pastry','点心店前'),
    ['starbucks','星巴克咖啡',-1471,755,'田森汇 · 东侧沿街',13],
    ['mcd','麦当劳',-1468,790,'田森汇 · 顺城路餐厅',13]
  ]),
  ...group('商街',[
    delivery('books','下西关街 · 书店门前'),delivery('bike','自行车店前'),
    delivery('electric','电器店前'),delivery('laundry','干洗店前'),delivery('flower','花店门前'),
    delivery('games','电竞馆前'),['tiansen','田森汇',-1452,869,'顺城路转角',8],
    ['outlets','尚特奥特莱斯',-2671,2213,'商业街入口',26]
  ]),
  ...group('城中生活',[
    ['station','平遥站',-1721,-222,'中都路 · 站房南侧',28],
    ['rail','平遥古城站',-3466,5309,'高铁站 · 站前广场',32],
    ['hospital','平遥县人民医院',-2986,1745,'新院区入口',26],
    ['civic','平遥县政务大厅',-2788,1509,'大厅入口',26],
    ['xinhua','新华书店',-1469,871,'田森汇对面 · 转角入口',8],
    ...homes.map(h=>[h.id,h.name,h.entry[0],h.entry[1],'小区入口'])
  ]),
  ...group('街巷',longStops.map(s=>[s.id,s.name,s.x,s.z,'长途配送点']))
];
export const byPlace=new Map(places.map(p=>[p.id,p]));
export const categories=[...new Set(places.map(p=>p.category))];
export const collections=[['平遥求学记',schools],['城门巡礼',gates],['寻味平遥',food]];
export const stampReward=5000;
export const milestones=[
  [10,30000,'初来平遥'],[20,50000,'街巷熟客'],[30,80000,'古城漫游者'],
  [45,120000,'平遥百事通'],[60,200000,'平遥活地图']
];
export const distance=(p,x,z)=>Math.hypot(p.x-x,p.z-z);
export function nearby(seen,x,z){
  return places.find(p=>!seen.has(p.id)&&Math.abs(p.x-x)<=p.radius&&distance(p,x,z)<=p.radius);
}

// Campus affiliation is independent of visits and ownership.
export const campuses=new Map(places.filter(p=>p.category===schools).map(p=>[p.id,p.name]));
export function validCampus(value){
  return value===null||!!(value&&campuses.has(value.id)&&typeof value.visible==='boolean'&&Object.keys(value).length===2);
}
