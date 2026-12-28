import {mapData} from './map-data.js';
import {makeGrid,createRingQuery,segments,projectOnSegment} from './geography.js';
import {citySurfaceRoads} from './city-extension.js';
import {stationSite} from './gucheng-station-data.js';
import {isYingxunPark} from './yingxun-park-data.js';
import {campusCommerceShops} from './campus-commerce-data.js';

// Sound sources are reading locations, never meshes, collision shapes or POIs.
export function createCityListener(){
  const grid=makeGrid(64),town=createRingQuery(mapData.wall),green=createRingQuery(mapData.yongdingPark);
  const add=(kind,x,z)=>grid.add({kind,x,z},x-36,z-36,x+36,z+36);
  add('breakfast',-1803.3,121);add('breakfast',-1888,136.3);
  add('restaurant',-1800,126.8);add('restaurant',-1988,147.1);add('market',-1774,124);
  for(const {x,z,name} of campusCommerceShops){
    if(/超市|便利店|生鲜/.test(name))add('market',x,z);
    else if(/早餐|早点|包子|豆浆/.test(name))add('breakfast',x,z);
    else if(/饭店|餐厅|面馆|火锅|烧烤|小吃|炒菜/.test(name))add('restaurant',x,z);
  }
  for(const [kind,width,,points] of citySurfaceRoads){
    const major=['primary','secondary','trunk'].includes(kind)||width>=13;
    if(!major&&kind!=='residential'&&kind!=='living_street')continue;
    for(const line of segments(points)){
      const [x,z]=line.start,[a,b]=line.end;
      grid.add({kind:major?'road':'residential',line},Math.min(x,a)-40,Math.min(z,b)-40,Math.max(x,a)+40,Math.max(z,b)+40);
    }
  }
  return ({x,y,z},minutes)=>{
    let road=0,homes=0,shop=null,level=0;
    const meal=minutes>=660&&minutes<840||minutes>=1020&&minutes<1230;
    for(const item of grid.at(x,z)){
      if(item.line){
        const d=projectOnSegment([x,z],item.line).distance;
        if(item.kind==='road')road=Math.max(road,1-d/40);
        else homes=Math.max(homes,1-d/34);
        continue;
      }
      const open=item.kind==='breakfast'?minutes>=330&&minutes<570:
        item.kind==='restaurant'?meal:minutes>=420&&minutes<1320;
      if(!open)continue;
      const strength=1-Math.hypot(item.x-x,item.z-z)/30;
      if(strength>level){level=strength;shop=item;}
    }
    const station=Math.max(...[stationSite.center,stationSite.plaza].map(([u,v])=>1-Math.hypot(u-x,v-z)/155));
    if(shop&&level>.16)return {...shop,y,level:level*level,road};
    const kind=station>0?'station':isYingxunPark(x,z,5)||green.contains(x,z)?'park':
      town.contains(x,z)?'oldTown':road>homes?'road':homes?'residential':'quiet';
    return {kind,x,y,z,road,level:kind==='station'?station:kind==='residential'?homes:kind==='road'?road:kind==='quiet'?0:.7};
  };
}

export const cityVoices={
  restaurant:['面好了，慢用。','咱们靠窗坐吧。'],
  market:['袋子需要吗？','您的东西拿好。'],
  oldTown:['过了城门，沿着这条街走。','咱们去市楼那边看看吧。'],
  station:['行李拿好，咱们往进站口走。','出站了，广场见。'],
  park:['到前面歇会儿吧。','再走一圈吧。'],
  residential:['回来啦，吃了没？','慢点儿骑啊。'],
  road:['等绿灯再过。','咱们走人行道吧。'],
  spring:['过年好！','一起去看烟花吧。'],lantern:['这边的灯真好看。'],
  moon:['今儿月亮真圆。'],snow:['雪落满树梢了。'],cool:['晚风吹着真舒服。'],
  holiday:['咱们去古城里转一圈吧。','人多，别走散了。']
};
export const sceneVoices={
  chess:['这步棋走得好。','慢着，再想想。'],
  directions:['请问，往古城怎么走？','到车站在哪儿坐车？'],
  photo:['往中间靠一点儿。','看这边，笑一个。'],
  chat:['好几天没见了，最近咋样？','吃过饭了没？'],
  school:['放学了，一起走吧。','等我一下，书包还没拉好。'],
  tour:['咱们在前头集合。','大家跟上，慢慢走。'],
  rain:['路滑，慢点儿走。'],shade:['咱们往阴凉处走吧。'],
  shelter:['先避避雨，等车来了再走。'],cool:['棚底下凉快些。']
};
