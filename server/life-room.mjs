import {activeAction,nearbyActor,validAction} from '../dist/life-actions.js';
import {lifeWeather} from '../dist/life-weather.js';
import {pedestrianDay} from '../dist/pedestrian-life.js';
import {schoolFlow} from '../dist/school-crowd.js';
import {stationWorld,stationSite} from '../dist/gucheng-station-data.js';
import {liugenGardenPoint} from '../dist/liugen-garden.js';

// North stone board from addGardenWalk. These are the seated players' feet
// and the open side facing the board, not new collision or map features.
const [boardX,boardZ]=liugenGardenPoint(13.32,13.19);
const board={x:boardX,z:boardZ,dx:1,dz:0,zone:'gardenBoard',kind:'chess',length:4};
const chessFeet=[[-.9,0],[.9,0],[0,-1.45]];

// The existing west bus and east taxi roofs are 13 m wide. Use the free
// side bay, away from the central bench, back glass and posts.
const waitingBays=[-101,100].map(u=>{
  const [x,z]=stationWorld(u+3.25,-70);
  return {x,z,dx:Math.cos(stationSite.angle),dz:-Math.sin(stationSite.angle)};
});

export function streetKinds(zone,epoch,weather){
  const hour=(epoch/3600000+8)%24;
  const {hot,shelter,night}=lifeWeather(weather,hour,epoch);
  if(hour>=1&&hour<5)return [];
  if(zone==='gardenBoard'){
    const calm=!night&&!hot&&!shelter&&['clear','cloudy'].includes(weather?.mode)&&!(weather.temperature< -3);
    return calm&&hour>=8&&hour<18.5?['chess']:[];
  }
  if(zone==='waitingBay'){
    if(weather?.mode==='rain'||weather?.mode==='storm')return ['shelter'];
    if(hot)return ['cool'];
    return [];
  }
  if(shelter)return [];
  if(weather?.mode==='rain')return ['rain'];
  if(hot)return ['shade','directions'];
  if(zone==='park'&&(hour>=17.5&&hour<21||!night&&hour>=6&&hour<8.5)){
    return weather?.mode==='snow'||weather?.temperature< -3?['chat']:['dance','chat'];
  }
  if((zone==='school'||zone==='west')&&schoolFlow((Math.floor(epoch/60000)+480)%1440)===1){
    // Reuse the city's school-day calendar. A stale forecast can cross
    // midnight, and some named festivals are normal school days.
    const sameDay=!Number.isFinite(weather?.time)||
      Math.floor((epoch+28800000)/86400000)===Math.floor((weather.time+28800000)/86400000);
    const {levels}=pedestrianDay(epoch,sameDay&&weather?weather:undefined);
    if(levels.school>.5)return ['school','chat'];
  }
  if(night&&(hour>=21||hour<12))return ['chat','directions'];
  if(zone==='oldTown'||zone==='station'||zone==='park')return ['tour','photo','directions'];
  return ['chat','directions','photo'];
}

const distance=(e,x,z)=>Math.hypot(e.x-x,e.z-z);
export function lifeRoom({members,clock,broadcast,world,blocked,random=Math.random}){
  const active=[],recent=[];
  let serial=0,nextAudience=0;
  function action(p,value,ws){
    if(!validAction(value))return false;
    const now=clock();
    p.pendingLife=null;
    if(value[0]||value[1]){
      if(p.trip||p.driver)return true;
      // Several changes can arrive together after a network stall. Keep
      // only the newest transition, otherwise a held pose can stick forever.
      if(now<(p.nextLife??0)){
        p.pendingLife={value,start:now};
        return true;
      }
    }else if(!p.life)return true;
    publish(p,value,ws,now,now);
    return true;
  }
  function publish(p,value,ws,now,start){
    p.nextLife=now+100;
    p.life=value[0]||value[1]?[p.id,start,value]:null;
    broadcast({life:[p.id,start,value]},ws);
    // A nearby response is visible to the entire gathering. It never alters
    // the player's position, quests, inventory or account.
    const e=active.find(e=>e.id===p.streetId);
    if(e&&now>=(e.replyAt??-5000)+5000&&['point','wave','photo'].includes(value[0])&&
       !['dance','rain','shade'].includes(e.kind)){
      const actor=nearbyActor(e,now,p.pose[0],p.pose[2]);
      if(!actor)return true;
      e.replyAt=now;
      e.replyIndex=actor.index;
      e.facing=Math.atan2(p.pose[0]-actor.x,p.pose[2]-actor.z);
      for(const peer of members.values())if(peer.streetId===e.id)peer.reply({streetScene:e});
    }
    return true;
  }
  function audience(p,now){
    const e=active.find(e=>e.end>now&&distance(e,p.pose[0],p.pose[2])<48);
    const id=e?.id??0;
    if(id!==(p.streetId??0)){
      p.streetId=id;
      p.reply({streetScene:e??null});
    }
  }
  function flush(now){
    const updateAudience=now>=nextAudience;
    if(updateAudience)nextAudience=now+500;
    for(const [ws,p] of members){
      const pending=p.pendingLife;
      if(p.trip||p.driver){
        p.pendingLife=null;
        if(p.life)publish(p,['',false,0,0],ws,now,now);
      }else if(pending&&now>=p.nextLife){
        p.pendingLife=null;
        publish(p,activeAction(pending.value,(now-pending.start)/1000),ws,now,pending.start);
      }
      if(updateAudience&&p.world&&(active.length||p.streetId))audience(p,now);
    }
  }
  function snapshot(){
    const now=clock(),poses=[];
    for(const p of members.values())if(p.life&&!p.trip&&!p.driver){
      const [id,start,value]=p.life;
      const state=activeAction(value,(now-start)/1000);
      if(state[0]||state[1])poses.push([id,start,state]);
    }
    return poses;
  }
  // Test the whole route once at creation. Actors never reserve the path
  // or change collision checks for players who approach afterwards.
  function occupied(x,z,dx=0,dz=0,half=0,radius=.9){
    for(const peer of members.values()){
      const u=peer.pose[0]-x,v=peer.pose[2]-z;
      const t=Math.max(-half,Math.min(half,u*dx+v*dz));
      const clearance=peer.trip?2.5:radius;
      if((u-t*dx)**2+(v-t*dz)**2<clearance**2)return true;
    }
    return false;
  }
  function candidate(p,epoch){
    const [px,,pz]=p.pose,paths=p.plan.paths;
    if(distance(board,px,pz)<29&&streetKinds(board.zone,epoch,world.weather).length&&
       !recent.some(e=>distance(e,board.x,board.z)<96)&&chessFeet.every(([a,b])=>{
         const x=board.x+a,z=board.z+b;
         return !blocked(x,z,1)&&!occupied(x,z);
       }))return board;
    const [kind]=streetKinds('waitingBay',epoch,world.weather);
    if(kind)for(const bay of waitingBays){
      if(distance(bay,px,pz)>32||recent.some(e=>distance(e,bay.x,bay.z)<96))continue;
      if(occupied(bay.x,bay.z,bay.dx,bay.dz,1))continue;
      if([-1,0,1].some(s=>blocked(bay.x+bay.dx*s,bay.z+bay.dz*s,1)))continue;
      return {...bay,zone:'waitingBay',kind,length:4};
    }
    const offset=Math.floor(random()*paths.length);
    for(let i=0;i<paths.length;i++){
      const [,a,b,dx,dz,span,,,zone,edges]=paths[(i+offset)%paths.length];
      if(span<6||edges?.length)continue;
      // A player in the centre of a long plaza can be within 5 m of
      // every path midpoint. Use a clear spot further along the same path.
      let along=span/2;
      if(zone==='park'&&span>=38&&Math.hypot(px-a-dx*along,pz-b-dz*along)<5){
        along+=((px-a)*dx+(pz-b)*dz<along?9:-9);
      }
      const x=a+dx*along,z=b+dz*along;
      const d=Math.hypot(px-x,pz-z);
      if(d<5||d>29||recent.some(e=>distance(e,x,z)<96))continue;
      const choices=streetKinds(zone,epoch,world.weather);
      if(!choices.length)return;
      const kind=choices[Math.floor(random()*choices.length)];
      const moving=['school','tour','rain','shade'].includes(kind);
      const length=moving?Math.min(18,span-1):4;
      if(moving&&length<10)continue;
      if(occupied(x,z,dx,dz,length/2,kind==='rain'||kind==='shade'?1.25:.9))continue;
      let clear=true;
      for(let t=-length/2;t<=length/2;t+=.5){
        if(blocked(x+dx*t,z+dz*t,1)){clear=false;break;}
      }
      if(clear)return {x,z,dx,dz,kind,length,zone};
    }
  }
  // The slow room tick only chooses locations and retires scenes. Audience
  // changes also run on the faster clock so late arrivals see short events.
  function tick(){
    const now=clock(),epoch=world.at(now);
    for(let i=recent.length-1;i>=0;i--)if(now>=recent[i].until)recent.splice(i,1);
    for(let i=active.length-1;i>=0;i--){
      const e=active[i];
      if(now>=e.end||!Number.isFinite(epoch)||!streetKinds(e.zone,epoch,world.weather).includes(e.kind))active.splice(i,1);
    }
    for(const p of members.values()){
      if(p.trip||p.driver)continue;
      if(!p.world||!Number.isFinite(epoch)||active.length>=8)continue;
      if(p.nextStreet==null)p.nextStreet=now+10000+random()*15000;
      if(now<p.nextStreet)continue;
      p.nextStreet=now+35000+random()*45000;
      if(recent.some(e=>distance(e,p.pose[0],p.pose[2])<48))continue;
      const e=candidate(p,epoch);
      if(!e)continue;
      const duration=e.length>4?e.length*(e.kind==='rain'?820:1200):24000+Math.round(random()*12000);
      active.push({...e,id:++serial,start:now,end:now+duration});
      recent.push({x:e.x,z:e.z,until:now+duration+90000+random()*90000});
    }
    for(const p of members.values())if(p.world)audience(p,now);
  }
  return {action,snapshot,tick,flush};
}
