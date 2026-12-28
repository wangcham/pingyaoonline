import {schoolSites,schoolWorld} from './school-sites-data.js';
import {schoolEntrance,schoolToWorld} from './pingyao-school-data.js';
import {isYingxunPark} from './yingxun-park-data.js';
import {stationApproach} from './station-crowd.js';
import {beijingCalendar} from './beijing-calendar.js';
import {activityProfile} from './city-activity.js';

// Simulated Beijing minutes. The shoulders of each window let individual
// households arrive and depart independently of the peak.
export const pedestrianHours={
  exercise:[285,355,460,555],breakfast:[300,385,475,580],commute:[360,450,510,600],
  arrival:[355,410,465,510],lunch:[650,710,755,810],return:[760,805,835,880],
  dismissal:[940,1015,1095,1170],market:[410,510,620,705],
  dinner:[1020,1080,1170,1230],
  visits:[420,555,1010,1155],evening:[995,1110,1220,1340],nightView:[1040,1150,1275,1410]
};
const schoolPoints=[schoolToWorld(...schoolEntrance.gate),[-1858,156],
  ...schoolSites.map(s=>schoolWorld(s,...s.gate))];
export function pedestrianDistrict(x,z,route={}){
  if(stationApproach(x,z))return 'station';
  if(isYingxunPark(x,z,4))return 'park';
  if(route.inTown)return 'oldTown';
  if(route.name==='下西关街'||(x> -2130&&x< -1510&&Math.abs(z-134+(x+1862)*.11)<19))return 'west';
  if(schoolPoints.some(([a,b])=>(x-a)**2+(z-b)**2<105**2))return 'school';
  if(route.kind==='residential'||route.kind==='living_street')return 'residential';
  return 'street';
}

// Use room seconds so observers arriving midway through a change see the
// same attendance. Retarget from the current value if the forecast flips.
const flowKeys=['flow','park','station','oldTown','school','residential'];
export function flowAt(conditions,time){
  const change=conditions.change;
  if(!change||!Number.isFinite(time)||time>=change.at+20)return conditions;
  const t=Math.max(0,(time-change.at)/20),mix=t*t*(3-2*t);
  const result={...conditions};
  for(const key of flowKeys){
    const start=change.from[key];
    result[key]=start+((conditions[key]??1)-start)*mix;
  }
  return result;
}
export function flowChange(previous,next,time){
  if(previous.flow==null)return;
  if(flowKeys.every(key=>previous[key]===next[key]))
    return time<previous.change?.at+20?previous.change:undefined;
  const current=flowAt(previous,time),from={};
  for(const key of flowKeys)from[key]=current[key]??1;
  return {at:time,from};
}

let lastDay,calendar,lastFestival,holiday;
export function pedestrianDay(epoch,conditions={},time){
  if(!Number.isFinite(epoch))return null;
  const local=epoch/60000+480,day=Math.floor(local/1440),minute=local-day*1440;
  if(lastDay!==day){
    lastDay=day;
    calendar=beijingCalendar(epoch);
    lastFestival=undefined;
  }
  const season=conditions.season??calendar.season;
  const festival=conditions.festival??calendar.festival;
  if(lastFestival!==festival){
    // Apply the city's simulated holiday window to the entire school day,
    // including arrivals before shops open. A festival label alone does
    // not mean that classes and commuting have been cancelled.
    const date=new Date(day*86400000);
    const {kind}=activityProfile({minutes:720,festival,month:date.getUTCMonth()+1,day:date.getUTCDate()},'clear');
    holiday=kind==='holiday'||kind==='spring';
    lastFestival=festival;
  }
  const weekend=(day+4)%7===0||(day+4)%7===6;
  const schoolDay=holiday?0:weekend?.14:1;
  const leisure=holiday?1.24:weekend?1.13:1;
  const levels={};
  for(const [key,[a,b,c,d]] of Object.entries(pedestrianHours)){
    const shift=key==='exercise'||key==='breakfast'?(season==='winter'?25:season==='summer'?-20:0):
      key==='evening'||key==='nightView'?(season==='summer'?25:season==='winter'?-25:0):0;
    const m=minute-shift;
    levels[key]=Math.max(0,Math.min(1,(m-a)/(b-a),(d-m)/(d-c)));
  }
  levels.school=schoolDay*Math.max(levels.arrival,levels.lunch*.8,levels.return,levels.dismissal);
  levels.dining=Math.max(levels.lunch,levels.dinner);
  levels.commute*=schoolDay;
  levels.visits*=leisure;
  levels.nightView*=leisure;
  return {minute,levels,conditions:flowAt(conditions,time)};
}

// Keep roles tied to the household, including across plan boundaries. Only
// attendance changes as time advances. The same student never turns into a
// different shopper while walking past a window.
export function pedestrianProfile(zone,seed){
  const n=seed%100;
  if(zone==='station')return ['旅客','候车','phone'];
  if(zone==='oldTown'){
    if(n<12)return ['导游','带团','talk','visits'];
    if(n<35)return ['游客','观夜景','look','nightView'];
    if(n<85)return ['游客','游古城','look',n<60?'visits':null];
  }
  if(zone==='school'||zone==='west'){
    const school=zone==='school';
    if(n<(school?45:23))return ['学生','上下学','talk','school'];
    if(n<(school?70:38))return ['家长','接送','phone','school'];
    if(!school&&n<58)return ['居民','买早点','watch','breakfast'];
  }
  if(zone==='park'||zone==='residential'){
    if(n<22)return ['老人','晨练','stretch','exercise'];
    if(n<40)return ['居民','夜跑','stretch','evening'];
    if(n<60&&zone==='park')return ['居民','广场舞','dance','evening'];
    if(n<78)return ['老人','散步','talk'];
    return ['居民','散步','talk'];
  }
  if(zone==='street'&&n<18)return ['居民','午餐','phone','lunch'];
  if(n>90)return ['居民','上班','watch','commute'];
  if(n>79)return ['居民','买菜','nod','market'];
  if(n>67)return ['老人','散步','stretch'];
  return ['居民','散步',['phone','look','talk','watch'][seed%4]];
}

export function pedestrianStyle([role,activity],seed){
  const outfit=role==='老人'?0:['买早点','买菜','候车','购物'].includes(activity)?1:2+(seed>>>8)%3;
  return (seed%6)*5+outfit;
}

export function pedestrianTurnout(zone,profile,day,density){
  if(!day)return 1;
  const {conditions,levels}=day;
  const key=zone==='west'?'school':zone==='street'?'residential':zone;
  const factor=(conditions[key]??1)*(conditions.flow??1);
  const period=profile[3];
  const base=period?levels[period]*1.35:Math.max(density,
    zone==='oldTown'?levels.nightView:
    zone==='park'||zone==='residential'?levels.evening:zone==='station'?.45:0);
  return Math.min(1.25,base*factor);
}
