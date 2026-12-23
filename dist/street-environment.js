import * as T from 'three';
import {sceneClock} from './sky.js';
import {createCityWeather} from './weather.js';
import {createCitySeasons} from './seasons.js';
import {describe} from './environment.js';
import {festivalLights} from './festival-lights.js';

const seasonalLight={spring:'#fff4d9',summer:'#fffefa',autumn:'#ffd4a1',winter:'#c9ddff'};
export function streetEnvironment(scene,renderer,camera,label){
  const weather=createCityWeather(scene,renderer,camera);
  const festival=festivalLights(scene);
  let skyRig,seasons,report,received,minute,night,sunlight=0;
  function receive(data){
    if(data.source==='fallback'&&report?.observed&&data.time-report.observed<3600000){
      data={...data,mode:report.mode,temperature:report.temperature,observed:report.observed,source:'cached'};
    }
    report=data;
    received=performance.now();
    minute=null;
    const {clock,season,weather:description}=describe(data);
    label.textContent=clock.slice(-5)+' · '+season+' · '+description;
    label.title=(data.synced?'北京时间':'服务器时钟')+' · '+(data.source==='fallback'?'暂用晴天':'Open-Meteo');
  }
  function lighting(clock){
    const {sky,sun,ambient,setClock}=skyRig;
    setClock?.(clock);
    weather.setMode(report.mode);
    const profile=weather.profile;
    const {clouds}=profile;
    const tint=new T.Color(profile.tint||clock.horizon).multiplyScalar(1-.92*clock.nightBlend);
    const u=sky.material.uniforms;
    scene.background.copy(clock.horizon).lerp(tint,clouds*.74);
    scene.fog.color.copy(scene.background);
    u.horizon.value.copy(scene.background);
    u.zenith.value.copy(clock.zenith).lerp(tint,clouds*.68);
    u.cloudLight.value.set(clock.night?'#465871':'#fffefb').lerp(tint,clouds*.89);
    u.cloudShade.value.copy(clock.horizon).lerp(tint,clouds*.88);
    u.solarDirection.value.copy(clock.direction);
    u.lunarDirection.value.copy(clock.moonDirection);
    u.solarColor.value.copy(clock.sunColor);
    u.solarGlow.value=(1-clock.nightBlend)*(1-clouds*.96);
    u.skyNight.value=clock.nightBlend;
    u.cloudCover.value=clouds;
    ambient.color.set('#d9ebff').lerp(clock.horizon,.28).lerp(tint,clouds*.24);
    ambient.groundColor.set('#77715f').lerp(new T.Color('#404c67'),clock.nightBlend);
    ambient.intensity=clock.ambient*profile.ambient;
    sun.color.copy(clock.sunColor).lerp(new T.Color(seasonalLight[report.season]),.28);
    sunlight=clock.sunIntensity*profile.sun;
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
      if(rig.root&&!seasons)seasons=createCitySeasons(rig.root,renderer,camera);
      minute=null;
      weather.setQuality(rig.root?1:.45);
    },
    update(now,range,streetNow){
      if(!report||!skyRig)return;
      const elapsed=Number.isFinite(streetNow)?streetNow-report.at:performance.now()-received;
      const time=report.time+elapsed;
      const current=Math.floor(time/60000+480)%1440;
      if(minute!==current){
        minute=current;
        lighting(sceneClock(current));
      }
      scene.fog.near=report.mode==='fog'?12:range*.32;
      scene.fog.far=report.mode==='fog'?Math.min(range,235):range;
      if(skyRig.root&&seasons.update(now,night))weather.refresh();
      skyRig.sun.intensity=sunlight+weather.flash(now);
      weather.update(now,night);
      festival.update(camera,time);
    }
  };
}
