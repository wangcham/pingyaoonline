import {beijingCalendar as calendar} from '../dist/beijing-calendar.js';
export {calendar};
const weatherURL='https://api.open-meteo.com/v1/forecast?latitude=37.19&longitude=112.18&current=temperature_2m,weather_code,snowfall,rain,showers,wind_speed_10m&timezone=Asia%2FShanghai';
const clockURL='https://quan.suning.com/getSysTime.do';
export function weatherMode(code){
  if([0,1,2,3].includes(code))return code<2?'clear':'cloudy';
  if([45,48].includes(code))return 'fog';
  if([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code))return 'rain';
  if([71,73,75,77,85,86].includes(code))return 'snow';
  if([95,96,99].includes(code))return 'storm';
}
export function createEnvironment(request=fetch,now=Date.now){
  let offset=0,weather,clockAt,weatherAt,next=0,pending;
  async function read(url){
    const response=await request(url,{signal:AbortSignal.timeout(url===weatherURL?6000:2500)});
    if(!response.ok)throw Error('unavailable');
    return response.json();
  }
  async function syncTime(){
    const start=now(),{sysTime2}=await read(clockURL);
    const ms=Date.parse(String(sysTime2).replace(' ','T')+'+08:00');
    if(!Number.isFinite(ms)||Math.abs(ms-now())>3600000)return;
    offset=ms-Math.round((start+now())/2);
    clockAt=now();
  }
  async function syncWeather(){
    const {current}=await read(weatherURL);
    const temperature=current?.temperature_2m;
    let mode=weatherMode(current?.weather_code);
    // Current precipitation can start before the summary code changes.
    if(mode!=='storm'&&current?.snowfall>0)mode='snow';
    else if(mode!=='storm'&&mode!=='snow'&&(current?.rain>0||current?.showers>0))mode='rain';
    const observed=Date.parse(current?.time+'+08:00');
    if(!mode||!Number.isFinite(temperature)||!Number.isFinite(observed)||Math.abs(observed-now())>5400000)return;
    const amount=value=>Number.isFinite(value)?Math.max(0,value):0;
    weather={mode,temperature,observed,code:current.weather_code,
      rain:amount(current.rain)+amount(current.showers),snowfall:amount(current.snowfall),
      wind:amount(current.wind_speed_10m)};
    weatherAt=now();
  }
  return async function snapshot(){
    if(!pending&&now()>=next){
      pending=Promise.allSettled([syncTime(),syncWeather()]).then(()=>{
        next=now()+(weatherAt!=null&&now()-weatherAt<60000?300000:60000);
        pending=null;
      });
    }
    if(pending)await pending;
    const synced=clockAt!=null&&now()-clockAt<3600000;
    const time=now()+(synced?offset:0);
    const current=weather&&time-weather.observed<3600000?weather:null;
    return {time,synced,...calendar(time),...(current||{mode:'clear',temperature:null}),
      source:!current?'fallback':now()-weatherAt>330000?'cached':'open-meteo'};
  };
}
