import {spawnPoint} from '../dist/profiles.js';
import {westGroundHeight} from '../dist/west-terrain.js';

// Existing exterior viewpoints at the three residential entrances. No new
// building, trigger volume or collision geometry is needed for a home.
export const homes=[
  {id:'home-xinhua',name:'新华书店小区',price:620000,entry:[-2075.88,939.32,-3.14]},
  {id:'home-green',name:'绿色都城',price:780000,entry:[-2541.34,1009.39,-2.93]},
  {id:'home-zi',name:'紫悦宸',price:960000,entry:[-2745.72,1308.22,-1.11]}
];

export function residence(id,assets){
  return homes.find(h=>h.id===id&&assets.includes(id));
}

export function arrival(p,home,blocked){
  const [x,z,angle]=home?.entry??[...spawnPoint(p.slot),.1];
  if(home&&blocked(x,z))return null;
  return [x,westGroundHeight(x,z),z,angle];
}

// Speed is the closing speed in m/s, not the speedometer reading.
export function injure(p,now,hit,exposure){
  if(!p.hp||now<p.protectedUntil||p.round)return;
  const force=hit.speed*hit.normal;
  if(force<=3)return;
  const loss=Math.min(p.hp,Math.round((force-3)*exposure));
  if(!loss)return;
  p.hp-=loss;
  p.protectedUntil=now+1500;
  p.healAt=now+15000;
  p.dirty=true;
}

export function recover(p,now){
  if(p.hp>0&&p.hp<100&&now>=p.healAt){
    p.hp=Math.min(100,p.hp+2);
    p.healAt=now+1000;
    p.dirty=true;
  }
}
