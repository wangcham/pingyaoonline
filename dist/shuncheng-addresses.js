import {geographicToLocal} from './landmarks/coordinates.js';
import {pointInRing, projectOnSegment, sample, segments} from './geography.js';
import {nearestShuncheng} from './west-road-layout.js';
import {clearanceRect, buildingRoadClearance} from './road-clearance.js';

// AMap v5/place/around, 2026-12-09. 26 samples along the OSM carriageways,
// radius 145 m, nearest 25 per sample, 551 distinct candidate POIs. This list
// retains street-addressed places and individually named host buildings.
// Inspect a source record at https://www.amap.com/place/ followed by its ID.
// Stored coordinates are the original GCJ-02 point, independent of roof geometry.
// Hotel placement was cross-checked separately via v5/place/text.
const shunchengPlaceRows = [
  ['B0FFHCXAE7','全季酒店（平遥古城店）','曙光西街1号',112.172110,37.189299,'hotel','west'],
  ["B016200PY1","平遥橡胶宾馆","顺城路1号(火车站对面)",112.169107,37.20637,"hotel","east"],
  ["B0MR7SVHDB","平遥·云栖安澜ANLANE Ciel Maison酒店(平遥古城店)","顺城路1号",112.168541,37.206036,"hotel","west"],
  ["B0FFK9H8KK","苏尼特全羊馆","顺城路20号",112.169341,37.205891,"restaurant","east"],
  ["B0FFH8D6CA","冠云星高牛肉门店二部专卖店","顺城路1号中国建设银行旁",112.168875,37.205875,"retail","west"],
  ["B0K0ZCP7FP","P-3男装(火车站店)","顺城北路3号",112.168996,37.205776,"retail","west"],
  ["B0FFF3T3PF","中国建设银行(平遥永安街支行)","顺城路1号",112.168824,37.205749,"bank","west"],
  ["B0KDCSU80I","平遥古城和颐至格(又见平遥剧场店)","顺城北路1号",112.168844,37.205719,"hotel","west"],
  ["B0FFIGAQQI","渔人杰(平遥古城亚朵酒店店)","顺城北路3号居广居对面",112.168927,37.20566,"restaurant","west"],
  ["B0MDJ5JTQI","好再来男装工厂店平遥店","顺城北路1号",112.16899,37.205564,"retail","west"],
  ["B0FFHI20BH","华为授权体验店(顺城路)","移通三方顺城路15号",112.169584,37.204981,"retail","west"],
  ["B0FFK3JRVG","小米之家(晋中平遥县顺城路新未专卖店)","城西街道山西晋中市平遥县山西省顺城路21号",112.169716,37.204977,"retail","west"],
  ["B016200QC0","冠云平遥牛肉专营店(顺城北路)","顺城路29号",112.169972,37.204446,"retail","west"],
  ["B0JKDR90EM","平遥艾阿琪淘气贝贝","顺城路29号格林豪泰门面",112.170047,37.204386,"retail","west"],
  ["B0FFK9JTZP","佳人苑","顺城路格雅酒店门面(德克士旁)lAM27",112.170188,37.204324,"retail","west"],
  ["B0MUFCH6KY","一心堂(平遥顺城北路分店)","古陶镇顺城路29号门面房",112.170075,37.204275,"health","west"],
  ["B0MUPUESL3","朵兰达S酒店(平遥古城又见平遥剧场店)","顺城北路61号",112.171082,37.200847,"hotel","west"],
  ["B0LG29LCIK","凤凰菲尼仕自行车专卖店(平遥县店)","城西街道顺城北路67号平遥现代工程技术学校幼儿园",112.170975,37.200725,"retail","west"],
  ["B0FFGBUQ0U","创维(顺城北路店)","古陶镇顺城路61号",112.170991,37.200671,"retail","west"],
  ["B0FFFV5IKG","康贝童车","顺城路职中幼儿园门面",112.171059,37.200653,"retail","west"],
  ["B0HDRDT846","夏娃之秀(顺城北路店)","顺城路隆鑫源手机城门面",112.171556,37.20057,"retail","east"],
  ["B0JB9OY189","邦德富士达自行车(顺城北路店)","顺城路61号",112.171078,37.200329,"retail","west"],
  ["B0FFKNYBVG","台铃电动车(顺城北路店)","顺城路开光厂门面",112.17119,37.199928,"retail","west"],
  ["B0FFIA8W85","如家酒店(平遥古城西门又见平遥剧场店)","顺城路85号",112.171165,37.199518,"hotel","west"],
  ["B0FFFTK61E","苹果零售店","顺城路85号",112.171132,37.19942,"retail","west"],
  ["B0LGDAF24P","平遥丽泽苑国际酒店(平遥古城店)","顺城路140号",112.172045,37.199305,"hotel","east"],
  ["B016200SQK","银海翔酒店(平遥古城又见平遥剧场店)","顺城路85号(又见平遥剧场对面,距火车站800米)",112.171055,37.19915,"hotel","west"],
  ["B0FFJ8S9L2","三星授权体验店(平遥县顺城路店)","顺城路85号丽泽苑国际酒店对面",112.171204,37.199104,"retail","west"],
  ["B0L6XGW5I5","OPPO官方授权服务体验中心(晋中平遥县顺城路店)","古陶镇顺城路85号(丽泽苑斜对面)",112.171274,37.19906,"retail","west"],
  ["B0FFLKZARA","果唯伊(又见平遥店)","顺城路144号",112.171329,37.198919,"retail","west"],
  ["B0MD1CUO24","越世二手机","顺城路95号越世二手机(又见一面对面)",112.171275,37.198826,"retail","west"],
  ["B0ID7CGZBE","张记刀削面家常菜","顺城北路97号",112.171034,37.19872,"restaurant","west"],
  ["B016200PBP","元平装潢总汇","顺城北路170号",112.171896,37.197738,"retail","east"],
  ["B01620MVT0","凯瑞宾馆(顺城北路店)","顺城路64号",112.172038,37.197599,"hotel","east"],
  ["B0KUR5WE0R","帝虾客小龙虾","顺城北路180号",112.172092,37.197061,"restaurant","east"],
  ["B0L1ORPBO4","oppo鸿锦通讯授权店","顺城路亲爱的酒店门面",112.171553,37.196946,"retail","west"],
  ["B0K147J9JG","头发乱了","顺城路汇锦影城门面",112.171774,37.195945,"service","west"],
  ["B0J3TZI8LE","小鸟电动车旗舰店(顺城北路店)","顺城北路187号",112.171783,37.195913,"retail","west"],
  ["B016200QB5","春田大药房(顺城路店)","顺城路195号",112.171662,37.195897,"health","west"],
  ["B0LDHCSRZ3","亮亮通讯","顺城北路153号",112.171767,37.195845,"retail","west"],
  ["B0FFF9SEJX","汇锦影城","顺城路173号",112.171658,37.195815,"leisure","west"],
  ["B0FFJ0609T","雅迪电动车(平遥旗舰店)","顺城路181号(汇锦影城门面)",112.171875,37.195451,"retail","west"],
  ["B0LUPZ1Q96","台铃电动车(顺城北路2店)","顺城北路195号",112.171942,37.195329,"retail","west"],
  ["B0L1G5B07R","艾扉酒店(平遥古城又见平遥剧场店)","顺城北路195号",112.171659,37.195074,"hotel","west"],
  ["B016200P9R","平遥县政府采购中心","顺城路197号",112.171879,37.194451,"civic","west"],
  ["B0FFG0LX7F","一品天下(顺城南路店)","顺城路224号",112.172747,37.192743,"retail","east"],
  ["B0J15C1IMT","平遥作业帮学习机专卖店","顺城南路232号",112.172636,37.192695,"retail","east"],
  ["B0FFL4E8CO","晓胜通讯","顺城南路8号",112.17272,37.192647,"retail","east"],
  ["B0JRHCI6MS","南城村委会","顺城路232号",112.172898,37.192454,"civic","east"],
  ["B0HRK5AXRR","平遥县三贤居铜锅涮肉羊肉汤羊杂汤","顺城南路40号",112.172808,37.191886,"restaurant","east"],
  ["B0LR01NISD","时代广场南楼","时代广场",112.172325,37.191875,"property","west"],
  ["B0KD4PRYRO","蜜雪冰城(平遥顺城路店)","古陶镇顺城南路40-1号门面",112.172898,37.191799,"restaurant","east"],
  ["B0G1A11YZ4","小李麻辣拌(东升小区店)","古陶镇顺城路285号",112.172375,37.191625,"restaurant","west"],
  ["B01620NCEV","玉君烟酒行","古陶镇顺城路290号",112.172617,37.190676,"retail","west"],
  ["B0FFK6K43Q","吉品香辣虾(平遥店)","古陶镇顺城路303号万达快捷酒店旁",112.17256,37.190414,"restaurant","west"],
  ["B0LR0OPL7M","汇泰商城A区","顺城南路与曙光中街辅路交叉口北160米",112.173325,37.190325,"property","east"],
  ["B0FFF68YGC","万达快捷酒店(平遥古城店)","顺城路303号",112.172499,37.190128,"hotel","west"],
  ["B01620N7NN","平遥县烟草专卖局","顺城路303号",112.172469,37.190001,"civic","west"],
  ["B0GRLCN1FR","平遥县纪委监委","顺城南路280号",112.173641,37.189315,"civic","east"],
  ["B0FFHR6QHW","绝味鸭脖(平遥顺城南路店)","顺城南路290号",112.172868,37.188449,"restaurant","west"],
  ["B0K1MSPPZ2","牧羊娃羊杂割","顺城南路44号",112.173452,37.188403,"restaurant","east"],
  ["B0FFG3GLDE","冯记面馆","古淘镇顺城南路46号",112.173525,37.188238,"restaurant","east"],
  ["B0FFHCSLEY","六平粮店","顺城南路48号",112.173609,37.188192,"retail","east"],
  ["B0FFKNI40N","香之语鲜花店","古陶镇顺城南路火柴厂小区151号门面",112.172919,37.188176,"retail","west"],
  ["B016200LZU","青峰内衣(顺城路店)","顺城南路52号",112.173522,37.18804,"retail","east"],
  ["B0FFFY0WCE","勇强牙科","古陶镇顺城南路48号",112.173399,37.188016,"health","east"],
  ["B0FFG3GL4J","顺礼通讯(火柴小区店)","顺城路423号火柴小区",112.172945,37.187982,"retail","west"],
  ["B0LU4ZW5SW","新时優品","顺城南路54号",112.173358,37.187954,"service","east"],
  ["B0K01C81AI","爱折扣(平遥火柴厂店)","顺城南路66号(火柴厂后门斜对面建设银行南100米)",112.173397,37.187657,"retail","east"],
  ["B0FFFRGAEU","诗雨琴行","顺城南路火柴厂小区门面172号",112.173123,37.187639,"education","west"],
  ["B0FFH5RVQT","谊厚居饭庄","顺城南路70号",112.17353,37.187478,"restaurant","east"],
  ["B0FFFY7KCT","晋润冷鲜肉(曙光西街店)","古陶镇顺城南路78号",112.173585,37.187249,"retail","east"],
  ["B0FFH5RY9J","万华大药房(顺城南路店)","顺城南路76号",112.173572,37.187173,"health","east"],
  ["B0KDKAN5NB","张警碗托","顺城南路191号",112.173141,37.187137,"restaurant","west"],
  ["B0FFFY54X8","雷燕牙科","顺城南路82号(火柴厂)",112.173606,37.18708,"health","east"],
  ["B0LBC79P79","小女子正宗打卤面","顺城南路191号",112.173194,37.187051,"restaurant","west"],
  ["B0J3N5JDZA","干烂猪肉面(福满聚私房菜饺子馆)","顺城南路90号",112.173554,37.187049,"restaurant","east"],
  ["B0FFG3GLIG","中国邮政储蓄银行(平遥县支行)","古陶镇顺城路303号",112.17379,37.186785,"bank","east"],
  ["B0H3NZ02CC","薛老大擦圪抖","顺城南路康宁苑D区门面",112.173478,37.184081,"restaurant","west"],
  ["B0FFFYYCHC","晋葆电器","古陶镇顺城南路康宁苑C区门面",112.174378,37.18345,"retail","east"],
  ["B0L1TP25DQ","暖妍科技美学(康宁苑店)","顺城南路康宁苑c区门面112号",112.174357,37.183376,"service","east"],
  ["B0H2MU2OAX","1919酒类直供(平遥店)","顺城路康宁苑C区113号",112.174464,37.183332,"retail","east"],
  ["B0JUGCCWDJ","鹰牌陶瓷(顺城南路店)","顺城南路康宁苑C区西门门面111号",112.174488,37.183301,"retail","east"],
  ["B0MAVC742B","零度眼镜视光中心","顺城南路康宁苑d区门面东101号",112.173687,37.183205,"retail","west"],
  ["B0FFH21H2P","土产日杂","康宁苑小区西门北107号土产日杂(顺城南路东)",112.174473,37.183024,"retail","east"],
  ["B0KRBST65V","爱宝堡孕婴店(康宁苑店)","顺城南路108号",112.173696,37.182944,"retail","west"],
  ["B0KD3ZFSTN","爱在平遥相亲网","顺城路康宁苑C区西门106号商铺",112.174614,37.182893,"retail","east"],
  ["B0J0V5QUF8","嘉明生活电器","顺城南路康宁苑D区门面105号",112.173687,37.182878,"retail","west"],
  ["B0MU9SYOLP","茉莉茶香串串火锅","顺城南路108号",112.173702,37.182851,"restaurant","west"],
  ["B0FFH6JX7G","冠云平遥牛肉专营店(康宁苑店)","康宁苑D区顺城南路110号",112.173753,37.182623,"retail","west"],
  ["B0FFMGZAA0","丽减美瘦吧(康宁苑西门北)","顺城路康宁苑C区门面103号",112.174556,37.182617,"service","east"],
  ["B0MUVLX5CD","铜牛涮火锅","顺城南路104号",112.174997,37.181889,"restaurant","east"],
  ["B0L3LYPT3O","一心堂平遥顺城南路四分店","古陶镇顺城路康宁苑D区门面119号",112.174053,37.181883,"health","west"],
  ["B0FFHQ5LOS","昌新阁足疗店","顺城南路康宁苑B区西南107号",112.174756,37.181793,"service","east"],
  ["B0J1KCBTX3","开锁汽车钥匙","古陶镇顺城南路106号康宁苑小区",112.174909,37.181716,"service","east"],
  ["B0KA5REEHX","小鹏·东北烧烤大排档","顺城南路107号",112.174968,37.181639,"restaurant","east"],
  ["B0H391V53J","香辣爆肚面(康宁苑D区店)","顺城路康宁苑D区东127号门面",112.174247,37.181568,"restaurant","west"],
  ["B0MDNRG32L","全平遥最难吃的烧烤店","顺城南路120号",112.174099,37.181554,"restaurant","west"],
  ["B0FFLCV1LY","荣星厨电志高磁能热水器(顺城南路店)","古陶镇顺城南路康宁苑C区门面",112.17485,37.181463,"retail","east"],
  ["B0J0XYH5ZO","天外天烧烤(康宁苑店)","康宁苑D区135号",112.174292,37.180991,"restaurant","west"],
  ["B0H1A7374U","华莱士·全鸡汉堡(顺城南路店)","古陶镇顺城南路康宁苑D区-136号商铺",112.174297,37.180951,"restaurant","west"],
  ["B0GR9ORWFE","济仁堂大药房(康宁店)","顺城路康宁苑D区东南拐角门面",112.174446,37.180609,"health","west"],
  ["B0FFI20JDH","昌旺商务中心","艺苑东街与顺城南路交叉口南80米",112.175637,37.179702,"property","east"],
  ["B0JU5CF9L4","万佳乐家居馆","顺城南路168号",112.174675,37.179575,"retail","west"],
  ["B0FFIB9MI5","居广居婚礼主题酒店(二部)","顺城南路与艺苑东街交叉口东南140米",112.175506,37.179211,"hotel","east"],
  ["B0L6T1DKUQ","一心堂平遥富瑞家园分店","顺城南路与艺苑街交叉口南220米",112.175025,37.178325,"health","west"],
  ["B0IRRRG6I0","逸生阁烟酒茶","中都乡顺城路富瑞二期东门北07号商铺",112.175266,37.176794,"retail","west"],
  ["B0H3CA9E7U","昌茂森商行","顺城南路富瑞二期门面006号",112.175427,37.176725,"office","west"],
  ["B0KDJHYS9O","艺晴艺术培训学校","顺城南路1016号",112.175399,37.175988,"education","west"],
  ["B0KGRK9ZN2","一心堂平遥顺城南路五分店","顺城南路1016号",112.175622,37.175656,"health","west"],
  ["B0LKA79L7P","拼好豆","顺城南路1016号",112.175675,37.175325,"service","west"],
  ["B0LBFUTGPM","理好 小安的理发店","城市花园门面2-02",112.175892,37.174547,"service","west"],
  ["B0HAL535TB","美吉姆国际儿童早教(平遥中心)","顺城南路富瑞一期门面",112.177124,37.172591,"education","east"],
  ["B0JGXLABRB","富瑞私家菜","顺城南路富瑞一期西门面",112.176556,37.171642,"restaurant","west"],
  ["B0KR0LDVXR","老百姓大药房(顺城南路店)","顺城南路富瑞一期东门面2号103",112.177263,37.171252,"health","east"],
  ["B0K1JLGYI0","隆鑫德超市","顺城南路幸福小区门面隆鑫德超市",112.177752,37.170198,"retail","east"],
];

export const shunchengAddresses = shunchengPlaceRows.map(([id, name, address, lon, lat, kind, side]) => {
  const [x, z] = geographicToLocal([lon, lat], 'GCJ-02');
  return {id, name, address, x, z, kind, side};
});

function shunchengAddressShell(building) {
  const {ring} = building;
  const lines = segments([...ring, ring[0]]);
  const winding = Math.sign(lines.reduce((a, {start:p, end:q}) => a + p[0] * q[1] - q[0] * p[1], 0));
  const faces = lines.filter(line => {
    if (line.length < 3) return false;
    const middle = sample(line, .5), road = nearestShuncheng(middle);
    const target = sample(road.line, road.t);
    const dx = line.end[0] - line.start[0], dz = line.end[1] - line.start[1];
    return winding * (dz * (target[0] - middle[0]) - dx * (target[1] - middle[1]))
      > .5 * line.length * road.distance;
  });
  const zs = ring.map(p => p[1]);
  return {building, lines, faces, minZ:Math.min(...zs), maxZ:Math.max(...zs)};
}

export function matchShunchengAddresses(buildings) {
  const shells = buildings.map(shunchengAddressShell);
  const matched = new Map();
  for (const place of shunchengAddresses) {
    const {x, z, side} = place, point = [x, z];
    const candidates = [];
    for (const {building, lines, faces, minZ, maxZ} of shells) {
      if (building.side !== side || z < minZ - 10 || z > maxZ + 10) continue;
      const inside = pointInRing(x, z, building.ring);
      if (building.holes?.some(hole => pointInRing(x, z, hole))) continue;
      const distance = inside ? 0 : Math.min(...lines.map(line => projectOnSegment(point, line).distance));
      // Include competing outlines even when they have no usable road-facing edge.
      if (distance <= 10) candidates.push({building, faces, inside, distance});
    }
    candidates.sort((a,b) => a.distance - b.distance);
    const [best, next] = candidates;
    if (!best || (next && next.distance - best.distance < 3)) continue;
    if (best.building.height != null && best.building.height < 2.5) continue;
    const edges = best.faces.map(line => ({line, ...projectOnSegment(point, line)}))
      .sort((a,b) => a.distance - b.distance);
    const hotel = place.id==='B0FFHCXAE7' && best.inside && best.building.id==='shuncheng-mid-4-02';
    // The hotel opens toward Shuguang Street. Choose its southern elevation
    // from the independent AMap navigation entrance. The POI is inside this roof.
    const face = hotel ? best.building.ring.map((p,i)=>{
      const q=best.building.ring[(i+1)%best.building.ring.length];
      const line={start:p,end:q,length:Math.hypot(q[0]-p[0],q[1]-p[1])};
      return {line,...projectOnSegment(geographicToLocal([112.172027,37.188748],'GCJ-02'),line)};
    }).filter(f=>f.line.length>4).sort((a,b)=>a.distance-b.distance)[0] : edges[0];
    // An interior point far behind the front is often a mall or courtyard centroid.
    if (!face || !hotel && face.distance > (best.inside ? 14 : 7)) continue;
    if (!best.inside && face.distance > best.distance + 1) continue;
    const [fx,fz] = sample(face.line, face.t);
    if (!best.inside && face.distance > .2) {
      const link = clearanceRect((x + fx) / 2, (z + fz) / 2, face.distance, .20, -Math.atan2(fz-z,fx-x));
      if (!buildingRoadClearance.clear(link)) continue;
    }
    const record = {...place, match:best.inside ? 'inside-footprint' : 'near-entrance',
      distance:Math.round(Math.hypot(x-fx,z-fz)*10)/10, facadePoint:[fx,fz],
      facadeEdge:[face.line.start,face.line.end]};
    if (!matched.has(best.building.id)) matched.set(best.building.id, []);
    matched.get(best.building.id).push(record);
  }
  return matched;
}
