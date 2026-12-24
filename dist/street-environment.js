import * as T from 'three';
import {applyWeatherSky,sceneClock} from './sky.js';
import {createCityWeather} from './weather.js';
import {createCitySeasons} from './seasons.js';
import {describe} from './environment.js';
import {festivalLights} from './festival-lights.js';
import {beijingCalendar} from './beijing-calendar.js';

const seasonalLight={spring:'#fff4d9',summer:'#fffefa',autumn:'#ffd4a1',winter:'#c9ddff'};
export function streetEnvironment(scene,renderer,camera,label){
  const weather=createCityWeather(scene,renderer,camera);
  const festival=festivalLights(scene);
  const moon=new T.DirectionalLight('#a9c3ef',0);
  moon.name='场景月光';scene.add(moon,moon.target);
  const seasonRigs=new WeakMap();
  let skyRig,seasons,report,received,minute,night,sunlight=0,reportDay;
  const dayIndex=ms=>Math.floor((ms+28800000)/86400000);
  function receive(data){
    if(data.source==='fallback'&&report?.observed&&data.time-report.observed<3600000){
      data={...data,mode:report.mode,temperature:report.temperature,observed:report.observed,source:'cached'};
    }
    report=data;
    reportDay=dayIndex(data.time);
    received=performance.now();
    minute=null;
    const {clock,season,weather:description}=describe(data);
    label.textContent=clock.slice(-5)+' · '+season+' · '+description;
    label.title=(data.synced?'北京时间':'服务器时钟')+' · '+(data.source==='fallback'?'暂用晴天':'Open-Meteo');
  }
  function lighting(clock){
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
    if(seasons&&seasons.season!==report.season)seasons.setSeason(report.season);
    festival.select(report.festival,night);
    weather.invalidate();
  }
  return {
    receive,
    activate(rig){
      skyRig=rig;
      const map=rig.root??rig.tiles;
      if(!seasonRigs.has(map))seasonRigs.set(map,createCitySeasons(map,renderer,camera,{streamed:!!rig.tiles}));
      seasons=seasonRigs.get(map);
      minute=null;
      weather.setQuality(rig.root?1:.45);
    },
    update(now,range,streetNow){
      if(!report||!skyRig)return;
      const elapsed=Number.isFinite(streetNow)?streetNow-report.at:performance.now()-received;
      const time=report.time+elapsed;
      // Do not wait for the next weather snapshot at Beijing midnight.
      if(dayIndex(time)!==reportDay){
        reportDay=dayIndex(time);
        report={...report,...beijingCalendar(time)};
        const {clock,season,weather:description}=describe({...report,time});
        label.textContent=clock.slice(-5)+' · '+season+' · '+description;
        minute=null;
      }
      const current=Math.floor(time/60000+480)%1440;
      if(minute!==current){
        minute=current;
        lighting(sceneClock(current,time));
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
