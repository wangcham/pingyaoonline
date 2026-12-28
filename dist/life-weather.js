import {sceneClock} from './sky.js';

// Use the same Beijing minute and solar horizon as the scene. The road and
// pedestrian updates can sample the same minute many times each frame.
let cachedMinute,cachedNight;
function nightAt(hour,epoch){
  if(!Number.isFinite(epoch))return hour<6||hour>=19;
  const minute=Math.floor(hour*60+1e-7);
  const key=Math.floor((epoch+28800000)/86400000)*1440+minute;
  if(cachedMinute!==key){
    cachedMinute=key;
    cachedNight=sceneClock(minute,epoch).night;
  }
  return cachedNight;
}

// Dimensionless factors for shared street simulation. Existing calendars and
// streetDensity already control turnout by hour. Never count night twice.
export function lifeWeather(weather,hour,epoch=weather?.time){
  const report=typeof weather==='string'?{mode:weather}:weather??{};
  const {mode,code,temperature,wind=0,rain=0,snowfall=0}=report;
  if(!Number.isFinite(hour))hour=Number.isFinite(epoch)?(epoch/3600000+8)%24:12;
  const night=nightAt(hour,epoch);
  const storm=mode==='storm',wet=storm||mode==='rain',snow=mode==='snow';
  const heavy=wet&&(storm||rain>=1.5||[65,67,82].includes(code));
  const gust=wind>=39,blizzard=snow&&(gust||snowfall>=.5||code===75||code===86);
  const cold=snow||Number.isFinite(temperature)&&temperature<=2;
  const hot=!night&&hour>=6&&hour<19&&!wet&&!snow&&temperature>=32;
  const shelter=heavy||blizzard||gust;
  const flow=storm?.25:blizzard?.32:heavy?.46:gust?.62:snow?.7:wet?.83:hot?.74:cold?.84:1;
  const pace=blizzard?.76:snow?.87:wet?heavy?1.19:1.12:hot?.88:cold?1.06:1;
  const traffic=storm||blizzard?.56:heavy?.7:snow?.73:mode==='fog'?.72:wet?.89:gust?.86:cold?.95:1;
  return {flow,pace,traffic,lights:night||heavy||snow||mode==='fog',
    wipers:storm?1:heavy?.86:wet?.44:snow?.34:0,
    umbrella:!gust&&(wet||hot),shelter,hot,cold,night,heavy,blizzard};
}
