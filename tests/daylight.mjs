import assert from 'node:assert/strict';
import {sceneClock} from '../dist/sky.js';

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
console.log({largestSolarStepDegrees:largestStep,checks:'full-day continuity, twilight fades, midnight wrap and independent moon passed'});
