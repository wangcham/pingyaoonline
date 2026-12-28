import * as T from 'three';
import {applyWeatherSky,sceneClock} from './sky.js';
import {createCityWeather} from './weather.js';
import {createCitySeasons} from './seasons.js';
import {describe} from './environment.js';
import {festivalLights} from './festival-lights.js';
import {beijingCalendar} from './beijing-calendar.js';
import {setPedestrianClimate} from './seasonal-clothing.js';
import {cityActivity} from './city-activity.js';

const seasonalLight={spring:'#fff4d9',summer:'#fffefa',autumn:'#ffd4a1',winter:'#c9ddff'};
export function streetEnvironment(scene,renderer,camera,label){
  const weather=createCityWeather(scene,renderer,camera);
  const festival=festivalLights(scene);
  const moon=new T.DirectionalLight('#a9c3ef',0);
  moon.name='场景月光';scene.add(moon,moon.target);
  const seasonRigs=new WeakMap();
  let skyRig,seasons,report,received,minute,night,sunlight=0,reportDay,activity;
  const dayIndex=ms=>Math.floor((ms+28800000)/86400000);
  function showTime(data){
    const {clock,season,weather:description}=describe(data);
    label.textContent=clock.slice(-5)+' · '+season+' · '+description;
  }
  function receive(data){
    if(data.source==='fallback'&&report?.observed&&Math.abs(data.time-report.observed)<3600000){
      data={...data,mode:report.mode,temperature:report.temperature,wind:report.wind,observed:report.observed,source:'cached'};
    }
    report=data;
    reportDay=dayIndex(data.time);
    received=performance.now();
    minute=null;
    showTime(data);
    const source=data.deviceClock?'设备时钟（北京时间）':data.synced?'北京时间':'服务器时钟';
    label.title=source+' · '+(data.source==='fallback'?'暂用晴天':'Open-Meteo');
  }
  function lighting(clock,time){
    const {sky,sun,ambient,setClock}=skyRig;
    setClock?.(clock);
    skyRig.setNight?.(clock.night);
    weather.setMode(report.mode);
    const profile=weather.profile;
    const {clouds}=profile;
    const tint=applyWeatherSky(scene,sky,clock,profile);
    ambient.color.set('#d9ebff').lerp(clock.horizon,.28).lerp(tint,clouds*.24);
    ambient.groundColor.set('#77715f').lerp(new T.Color('#404c67'),clock.nightBlend);
    ambient.intensity=clock.ambient*profile.ambient;
    sun.color.copy(clock.sunColor).lerp(new T.Color(seasonalLight[report.season]),.28);
    sunlight=clock.sunIntensity*profile.sun;
    moon.intensity=clock.moonIntensity*profile.sun;
    moon.position.copy(clock.moonDirection).multiplyScalar(900);
    if(!setClock)sun.position.copy(clock.direction).multiplyScalar(600);
    night=clock.night;
    seasons.setSeason(report.season,time);
    festival.select(report.festival,night);
    weather.invalidate();
  }
  return {
    receive,
    get mode(){return report?.mode??'clear';},
    get activity(){return activity;},
    activate(rig){
      // The world snapshot comes after the slot handshake. Use the device
      // epoch in Beijing time until the first synchronized report arrives.
      if(!report){
        const time=Date.now();
        receive({time,mode:'clear',source:'fallback',deviceClock:true,...beijingCalendar(time)});
      }
      skyRig=rig;
      const map=rig.root??rig.tiles;
      if(!seasonRigs.has(map))seasonRigs.set(map,createCitySeasons(map,renderer,camera,{streamed:!!rig.tiles}));
      seasons=seasonRigs.get(map);
      minute=null;
      weather.setQuality(rig.root?1:.45);
    },
    update(now,range,streetNow){
      if(!report||!skyRig)return;
      const elapsed=Number.isFinite(streetNow)&&Number.isFinite(report.at)?streetNow-report.at:performance.now()-received;
      const time=report.time+elapsed;
      // Do not wait for the next weather snapshot at Beijing midnight.
      if(dayIndex(time)!==reportDay){
        reportDay=dayIndex(time);
        report={...report,...beijingCalendar(time)};
        minute=null;
      }
      const current=Math.floor(time/60000+480)%1440;
      if(minute!==current){
        minute=current;
        const clock=sceneClock(current,time);
        activity={...cityActivity(time,report.mode,report),night:clock.night};
        activity.outdoorTemperature=setPedestrianClimate(scene,{...report,time,minutes:current});
        showTime({...report,time});
        lighting(clock,time);
      }
      scene.fog.near=report.mode==='fog'?12:range*.32;
      scene.fog.far=report.mode==='fog'?Math.min(range,235):range;
      if(seasons.update(now,night))weather.refresh();
      skyRig.sun.intensity=sunlight+weather.flash(now);
      weather.update(now,night);
      festival.update(camera,time);
      return time;
    }
  };
}
