import assert from 'node:assert/strict';
import * as T from 'three';
import {applyWeatherSky,createDaySky,sceneClock} from '../dist/sky.js';
import {sceneWeatherProfiles} from '../dist/weather.js';

let largestStep=0;
for(let minute=1;minute<=1440;minute++){
 const previous=sceneClock(minute-1),current=sceneClock(minute);
 const angle=previous.direction.angleTo(current.direction)*180/Math.PI;
 largestStep=Math.max(largestStep,angle);
 assert.ok(angle<.7,`continuous solar direction at ${minute}: ${angle}`);
 assert.ok(Math.abs(current.sunIntensity-previous.sunIntensity)<.12,`no light pop at ${minute}`);
 assert.ok(Math.abs(current.nightBlend-previous.nightBlend)<.06,`continuous twilight at ${minute}`);
 assert.ok(Math.abs(current.direction.length()-1)<1e-9);
 assert.ok(current.sunIntensity>=0&&current.moonIntensity>=0);
}
for(const key of ['sunIntensity','ambient','moonIntensity','nightBlend'])assert.ok(Math.abs(sceneClock(0)[key]-sceneClock(1440)[key])<1e-9,key+' wraps at midnight');
assert.ok(sceneClock(0).direction.distanceTo(sceneClock(1440).direction)<1e-9);
assert.equal(sceneClock(1260).sunIntensity,0,'sun below the horizon cannot cast night shadows');
assert.ok(sceneClock(1260).moonIntensity>0,'separate moon preserves night visibility');
assert.ok(sceneClock(480).direction.x>0&&sceneClock(1050).direction.x<0);
assert.ok(sceneClock(1050).direction.y<sceneClock(720).direction.y*.4);
const scene=new T.Scene(),sky=createDaySky();
scene.background=new T.Color();scene.fog=new T.FogExp2();
const date=Date.UTC(2026,11,24),day=sceneClock(720,date),night=sceneClock(1275,date);
for(const [mode,profile] of Object.entries(sceneWeatherProfiles)){
 const expected=day.horizon.clone().lerp(new T.Color(profile.tint||day.horizon),profile.clouds*.74);
 applyWeatherSky(scene,sky,day,profile);
 assert.ok(scene.background.equals(expected),mode+' preserves daylight');
 applyWeatherSky(scene,sky,night,profile);
 assert.ok(scene.fog.color.equals(scene.background)&&scene.background.equals(sky.material.uniforms.horizon.value));
 assert.ok(Math.max(...scene.background.toArray())<.08,mode+' must not turn the horizon back to daylight');
 assert.ok(Math.max(...sky.material.uniforms.cloudLight.value.toArray())<.18,mode+' must keep clouds dark');
 if(mode==='clear')assert.ok(scene.background.equals(night.horizon));
 const dusk=sceneClock(1040,date);
 assert.ok(dusk.nightBlend>0&&dusk.nightBlend<1);
 const tint=applyWeatherSky(scene,sky,dusk,profile);
 assert.ok(tint.equals(new T.Color(profile.tint||dusk.horizon).multiplyScalar(1-.92*dusk.nightBlend)));
}
sky.geometry.dispose();sky.material.dispose();
console.log({largestSolarStepDegrees:largestStep,checks:'full-day continuity, twilight fades, midnight wrap, independent moon and six weather skies passed'});
