import {beijingCalendar} from './beijing-calendar.js';

// Shared by the room and both renderers. All times are Beijing civil time.
// Multipliers modify existing routes only. Weather speed is handled by lifeWeather.
let activityDay,activityCalendar,activityCache,activityMinute,activityWeather,activityTemperature;
export function cityActivity(epochMs,weather='clear',calendar){
  if(!Number.isFinite(epochMs))return activityProfile({minutes:720,season:'spring'},weather);
  const minute=Math.floor(epochMs/60000)+480;
  const day=Math.floor(minute/1440);
  if(day!==activityDay){
    activityDay=day;
    const date=new Date(day*86400000);
    activityCalendar={...beijingCalendar(epochMs),month:date.getUTCMonth()+1,day:date.getUTCDate(),weekday:date.getUTCDay()};
  }
  // A room report can replace a local calendar within the same minute.
  // An explicit empty festival also overrides a device's lunar calendar.
  const festival=calendar?.festival??activityCalendar.festival;
  const season=calendar?.season??activityCalendar.season;
  const temperature=calendar?.temperature;
  if(minute===activityMinute&&weather===activityWeather&&temperature===activityTemperature&&festival===activityCache.festival&&season===activityCache.season)
    return activityCache;
  activityTemperature=temperature;activityWeather=weather;activityMinute=minute;
  return activityCache=activityProfile({...activityCalendar,season,festival,temperature,minutes:minute-day*1440},weather);
}

export function activityProfile({minutes,festival='',season,month,day,weekday,temperature},weather){
  const a={minutes,festival,season,kind:'ordinary',label:'',oldTown:1,park:1,school:1,residential:1,station:1,traffic:1,pace:1};
  const evening=minutes>=1050&&minutes<1330,daytime=minutes>=480&&minutes<1050;
  // School attendance uses the whole simulated holiday, including the
  // morning before the old town's visitor programme starts at 08:00.
  const newYear=festival==='除夕'||festival==='春节';
  const holiday=['元旦','劳动节','国庆节','端午节','元宵节','中秋节'].includes(festival)||
    month===10&&day<=7||month===5&&day<=3;
  const set=(kind,label,weights)=>Object.assign(a,{kind,label},weights);
  if(festival==='元宵节'&&evening)
    return set('lantern','元宵 · 古城赏灯',{oldTown:1.6,park:1.32,traffic:1.12,pace:.88});
  if(festival==='中秋节'&&evening)
    return set('moon','中秋 · 迎薰公园散步',{park:1.6,residential:1.27,oldTown:1.22,traffic:.93,pace:.85});
  if(newYear&&(daytime||evening||minutes>=1380||minutes<45))
    return set('spring','新春 · 结伴逛古城',{oldTown:1.48,park:1.12,residential:1.34,school:.55,station:1.24,traffic:evening?.94:1.12,pace:.93});
  if((daytime||evening)&&holiday)
    return set('holiday',(festival||'假日')+' · 古城游览',{oldTown:1.55,station:1.32,park:1.2,school:.6,traffic:1.16,pace:.94});
  if(!newYear&&!holiday&&(month===9||month===3)&&day<=10&&weekday!==0&&weekday!==6&&
     (minutes>=390&&minutes<510||minutes>=990&&minutes<1140))
    return set('term','开学季 · 校门人流较多',{school:1.6,traffic:1.12});
  if(weather==='snow'&&season==='winter'&&(daytime||minutes>=1050&&minutes<1200))
    return set('snow','冬日 · 公园赏雪',{park:1.32,oldTown:1.14,traffic:.9,pace:.92});
  const mild=!Number.isFinite(temperature)||temperature>=17;
  if(season==='summer'&&mild&&minutes>=1140&&minutes<1350&&!['storm','rain','snow'].includes(weather))
    return set('cool','夏夜 · 邻里纳凉',{park:1.45,residential:1.34,traffic:.95,pace:.9});
  return a;
}
