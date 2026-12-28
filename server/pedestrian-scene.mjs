import {vehicleById} from '../dist/fleet.js';
import {pedestrianImpact} from '../dist/street-life-rules.js';
import {compilePlan,streetZone,pedestrianDelay,reactionWeight,expireReactions,walkingClock,walkingPoint} from '../dist/street-plan.js';
import {cityActivity} from '../dist/city-activity.js';
import {lifeWeather} from '../dist/life-weather.js';
import {flowChange} from '../dist/pedestrian-life.js';

// Events use seconds on the existing room clock. Never accept client positions,
// NPC ids, collision reports, or client-supplied reaction durations.
const profiles={
  impact:[3.8,3.8,null],startle:[1.65,.55,'startle'],yield:[2.3,.28,'look'],
  wave:[2.2,1.9,'wave'],look:[1.3,.22,'look'],wait:[1.55,1.35,'look'],
  watch:[2.7,2.25,'look'],turn:[1.3,.16,'nod'],pass:[1.85,0,null]
};
const distance2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;

export function chooseReaction(w,actors,previous,time){
  let best,score=0;
  const age=previous?time-previous.at:Infinity;
  if(previous?.kind==='impact'&&age<6.8)return;
  function offer(priority,kind,target,side=0){
    if(priority<=score)return;
    score=priority;best={kind,target,side};
  }
  for(const a of actors){
    const dx=a.x-w.x,dz=a.z-w.z,d2=dx*dx+dz*dz;
    if(d2>22**2)continue;
    const forward=dx*Math.sin(w.yaw)+dz*Math.cos(w.yaw);
    const lateral=dx*Math.cos(w.yaw)-dz*Math.sin(w.yaw);
    const side=lateral>0?-1:1;
    if(a.vehicle){
      const speed=Math.abs(a.speed);
      const toward=dx*a.vx+dz*a.vz;
      const eta=-toward/(speed*speed||1);
      const gap=(dx+a.vx*eta)**2+(dz+a.vz*eta)**2;
      if(speed>1.8&&d2<7**2&&pedestrianImpact({x:w.x,y:0,z:w.z},a.before,a,a.yaw,a.width,a.length)){
        offer(100,'impact',a);continue;
      }
      if(w.kerb!==undefined&&speed>1&&eta>0&&eta<2.6&&gap<8**2){
        // A pedestrian may be looking over one shoulder. Judge the road
        // against the route, not the head turn or an adjacent parallel lane.
        const heading=w.walkYaw??w.yaw;
        const transverse=Math.abs(a.vx*Math.cos(heading)-a.vz*Math.sin(heading));
        if(transverse>speed*.45||gap<(a.width/2+.8)**2)offer(90,'wait',a);
      }
      if(eta>0&&eta<1.45&&gap<(a.width/2+1.5)**2&&speed>1)
        offer(80,speed>6&&eta<.85?'startle':'yield',a,side*.78);
      if(a.horn||a.brake){
        if(d2<6**2)offer(75,'startle',a,side*.55);
        else if(d2<(a.horn?18:11)**2)offer(37,'look',a);
      }
      if(d2<16&&forward>0&&Math.abs(lateral)<a.width/2+.48)offer(60,'yield',a,side*.75);
    }else{
      if(a.wave&&d2<10**2)offer(50,'wave',a);
      if(d2<8&&forward>0&&Math.abs(lateral)<.83)
        offer(63,'yield',a,side*.8);
      else if(a.speed>3.5&&d2<4.8**2)offer(42,d2<4?'startle':'look',a,side*.32);
      else if(a.speed>.25&&d2<3**2)offer(22,'turn',a);
    }
  }
  if(best?.kind==='impact')return best;
  if(best?.kind==='wait'&&previous?.kind!=='wait')return best;
  const recheck=best?.kind==='wait'||previous?.kind==='wait'&&best?.kind==='yield';
  // Re-evaluate before the feet start moving. Otherwise someone blocking a
  // narrow lane for several seconds is crossed one short stride at a time.
  if(previous?.kind==='wait'&&recheck&&age>=previous.hold-.24)return best;
  if(previous&&age<previous.duration+(recheck?0:3.4)&&
    !(score>=75&&best.kind!==previous.kind&&age>=previous.duration))return;
  return best;
}

function eventFor(w,{kind,target,side},time,conditions,previous,blocked,track){
  let [duration,hold,gesture]=profiles[kind];
  const {pace}=conditions;
  let lag=previous?pedestrianDelay(previous,time-previous.at):0;
  // A whole walking cycle leaves the same position, orientation and gait.
  // Bound the catch-up interval even if a vehicle parks across the pavement.
  if(track&&lag>=track.period)lag%=track.period;
  let x=0,z=0;
  if((kind==='impact'||kind==='wait')&&previous){
    const weight=reactionWeight(previous,time-previous.at);
    x=previous.x*weight;z=previous.z*weight;
  }
  if(side){
    const clock=walkingClock(time,conditions);
    const event={kind,duration,hold,lag,pace};
    const steps=Math.ceil(duration/.08);
    const rightX=Math.cos(w.yaw),rightZ=-Math.sin(w.yaw);
    function clear(shift){
      // Include the last stride and the return to the original path. A fixed
      // forward ray misses both fast walkers and mid-turn changes of heading.
      const margin=Math.sign(shift)*.14;
      for(let i=1;i<=steps;i++){
        const dt=i*duration/steps;
        const point=walkingPoint(track,clock+dt*pace-pedestrianDelay(event,dt));
        const offset=shift*reactionWeight(event,dt);
        const a=point.x+offset*rightX,b=point.z+offset*rightZ;
        if(blocked(a,b)||blocked(a+margin*rightX,b+margin*rightZ))return false;
      }
      return true;
    }
    for(const shift of [side,-side,side*.5]){
      if(clear(shift)){x=shift*rightX;z=shift*rightZ;break;}
    }
    if(!x&&!z&&(kind==='yield'||kind==='pass')){
      kind='wait';
      duration=hold=2.3;
      gesture=previous?.kind==='wait'?null:'look';
    }
  }
  const yaw=kind==='impact'||kind==='pass'?w.yaw:Math.atan2(target.x-w.x,target.z-w.z);
  const event={at:time,duration,hold,gesture,kind,lag,pace,x,z,yaw};
  if(kind==='wait')event.facing=w.yaw;
  return event;
}

export function pedestrianRoom({members,blocked,world,traffic=()=>[]}){
  const events=new Map(),samplers=new WeakMap(),seen=new WeakMap(),history=new WeakMap();
  let residents=[],last=-Infinity,conditions={at:0,offset:0,pace:1},weather,lastMinute;
  const near=(x,z)=>residents.filter(w=>(x-w.x)**2+(z-w.z)**2<45**2);
  function actor(p,time){
    const [x,,z,yaw]=p.pose,vehicle=p.trip?.vehicle;
    const old=history.get(p),dt=old?time-old.time:0;
    const moved=old&&dt>0&&dt<.6&&old.vehicle===vehicle&&Math.hypot(x-old.x,z-old.z)<10;
    const speed=vehicle?p.trip.speed:moved?Math.hypot(x-old.x,z-old.z)/dt:0;
    const spec=vehicleById.get(vehicle);
    const waving=p.life?.[2]?.[0]==='wave'&&time-p.life[1]/1000<.35;
    const a={x,z,y:0,time,speed,vehicle,yaw,wave:p.waveUntil>time||waving,horn:p.hornUntil>time,
      before:moved?{x:old.x,y:0,z:old.z}:null,brake:moved&&Math.abs(old.speed)-Math.abs(speed)>dt*4,
      width:spec?.width*2,length:spec?.front+spec?.rear,
      vx:-Math.sin(yaw)*speed,vz:-Math.cos(yaw)*speed};
    history.set(p,a);
    return a;
  }
  function tick(now){
    const time=now/1000;
    if(time-last<.14)return;
    last=time;
    expireReactions(events,time);
    if(!members.size){residents=[];return;}
    const epoch=world.at(now);
    const minute=Number.isFinite(epoch)?Math.floor(epoch/60000):undefined;
    if(world.weather&&(weather!==world.weather||minute!==lastMinute)){
      weather=world.weather;
      lastMinute=minute;
      // Match the street renderer's handling of explicit calendar data.
      // One forecast can span midnight before the next report comes in.
      const currentDay=Math.floor((epoch+28800000)/86400000);
      const sameDay=currentDay===Math.floor((weather.time+28800000)/86400000);
      const activity=cityActivity(epoch,weather.mode,sameDay?weather:undefined);
      const climate=lifeWeather(weather,(epoch/3600000+8)%24,epoch);
      const offset=conditions.offset+(conditions.pace-1)*(time-conditions.at);
      const pace=activity.pace*climate.pace;
      if(conditions.pace!==pace){
        // Preserve already accumulated delays. Replace active holds so current
        // observers and late joiners receive the same revised clock basis.
        for(const [id,e] of events){
          const age=time-e.at;
          if(age<e.hold)events.set(id,{...e,lag:e.lag+age*(e.pace-pace),pace});
        }
      }
      const next={...activity,...climate,at:time,offset,pace};
      next.change=flowChange(conditions,next,time);
      conditions=next;
    }
    const cells=new Set(),people=new Map(),actors=[],tracks=new Map();
    for(const p of members.values()){
      const [x,,z]=p.pose,key=streetZone(x,z).join('/');
      if(!p.driver&&p.trip?.vehicle!=='helicopter')actors.push(actor(p,time));
      if(cells.has(key))continue;
      cells.add(key);
      if(!samplers.has(p.plan))samplers.set(p.plan,compilePlan(p.plan));
      for(const w of samplers.get(p.plan)(x,z,time,epoch,events,conditions,tracks))people.set(w.id,w);
    }
    residents=[...people.values()];
    const bins=new Map(),impacts=[],neighbours=new Map();
    for(const w of residents){
      const key=Math.floor(w.x/6)*65536+Math.floor(w.z/6);
      if(!neighbours.has(key))neighbours.set(key,[]);
      neighbours.get(key).push(w);
    }
    function conflict(w){
      const dx=Math.sin(w.yaw),dz=Math.cos(w.yaw);
      for(let i=Math.floor((w.x-2.2)/6);i<=Math.floor((w.x+2.2)/6);i++){
        for(let j=Math.floor((w.z-2.2)/6);j<=Math.floor((w.z+2.2)/6);j++){
          const bin=neighbours.get(i*65536+j);
          if(!bin)continue;
          for(const q of bin){
            if(q===w||distance2(w,q)>2.2**2)continue;
            if(q.id>w.id&&q.speed>.2)continue;
            const x=q.x-w.x,z=q.z-w.z;
            if(x*dx+z*dz>0&&Math.abs(x*dz-z*dx)<.6)return q;
          }
        }
      }
    }
    for(const w of residents){
      const key=Math.floor(w.x/24)+'/'+Math.floor(w.z/24);
      if(!bins.has(key)){
        const vehicles=traffic(Math.floor(w.x/24)*24+12,Math.floor(w.z/24)*24+12).map(v=>({
          x:v.x,z:v.z,y:0,yaw:v.yaw,vehicle:true,width:v.width*2,length:v.front+v.rear,
          speed:v.speed,brake:v.braking&&v.speed>2,vx:v.dx*v.speed,vz:v.dz*v.speed}));
        bins.set(key,actors.concat(vehicles));
      }
      const previous=events.get(w.id);
      if(previous?.kind==='impact'&&time-previous.at<6.8)continue;
      let choice=chooseReaction(w,bins.get(key),previous,time);
      if(!choice&&!w.reaction&&w.speed&&(!previous||time-previous.at>3)){
        const other=conflict(w);
        if(other)choice={kind:'pass',target:other,
          side:(other.x-w.x)*Math.cos(w.yaw)-(other.z-w.z)*Math.sin(w.yaw)>0?-.64:.64};
      }
      if(!choice)continue;
      events.set(w.id,eventFor(w,choice,time,conditions,previous,blocked,tracks.get(w.id)));
      if(choice.kind==='impact')impacts.push(w);
    }
    for(const target of impacts){
      let watchers=0;
      for(const w of residents)if(!events.has(w.id)&&distance2(w,target)<6**2){
        events.set(w.id,eventFor(w,{kind:'watch',target},time,conditions,null,blocked));
        if(++watchers===2)break;
      }
    }
    // Subscribe to paths, not the current position of a delayed walker. An
    // observer entering a new cell may otherwise see the unpaused walker
    // cross the edge early. Share one immutable event set per plan and tick.
    const byPath=new Map(),byPlan=new Map();
    for(const [id,e] of events){
      const key=id.slice(0,id.lastIndexOf('/'));
      if(!byPath.has(key))byPath.set(key,[]);
      byPath.get(key).push([id,e]);
    }
    for(const p of members.values()){
      if(!p.world)continue;
      let next=byPlan.get(p.plan);
      if(!next){
        const active=new Map();
        for(const [key] of p.plan.paths){
          const entries=byPath.get(key);
          if(entries)for(const [id,e] of entries)active.set(id,e);
        }
        next={conditions,active};
        byPlan.set(p.plan,next);
      }
      const known=seen.get(p),updates=[];
      for(const [id,e] of next.active)if(known?.active.get(id)!==e)updates.push([id,e]);
      if(known?.conditions!==conditions||updates.length)
        p.reply({pedestrians:{updates,conditions:known?.conditions===conditions?undefined:conditions}});
      seen.set(p,next);
    }
  }
  return {tick,near,events,get conditions(){return conditions;}};
}
