import {classes,courses,gateRadius,inCircle,maxDrivers,timeLimit} from '../dist/race-course.js';
import {playerName} from '../dist/profiles.js';
import {advance,cruise,driveInput,tripState} from './taxi.mjs';

const name=p=>p.nickname||playerName(p.id);
const atStart=p=>!p.trip&&!p.round&&!p.driver&&!p.changing&&inCircle(p.pose);
const distance=(t,g)=>Math.hypot(t.x-g.x,t.z-g.z);

// An invitation reserves only the selected players. No garage or wallet writes.
export function createRaces({members,clock,blocked,reply,moved,weather=()=>undefined}){
  const races=new Set(),entries=new Map();
  let serial=0;

  function publish(r,phase,message){
    const rows=r.rows.map(({id,name,ready,ms,out,progress,next})=>({id,name,ready,ms,out,progress,next}));
    if(phase!=='waiting'){
      rows.sort((a,b)=>Number(a.out)-Number(b.out)||(a.ms??Infinity)-(b.ms??Infinity)||b.next-a.next||b.progress-a.progress);
      rows.forEach((row,i)=>{
        const prev=rows[i-1];
        if(!row.out)row.rank=prev&&prev.ms===row.ms&&row.next===prev.next&&row.progress===prev.progress?prev.rank:i+1;
      });
    }
    const race={id:r.id,phase,rows,track:r.track,vehicle:r.vehicle,start:r.start,until:r.until,message};
    for(const row of r.rows)if(!row.left)reply(row.p,{race});
  }
  function restore(row){
    const {p}=row;
    entries.delete(p);
    if(!row.car)return;
    p.trip=null;p.pose=row.home;p.last=Date.now();p.travel=5;
    moved(p);
    reply(p,{trip:null,dismount:p.pose,raceReturn:true});
  }
  function end(r,message){
    races.delete(r);
    for(const row of r.rows)if(!row.left)restore(row);
    publish(r,message?'cancelled':'results',message);
  }
  function leave(p){
    const row=entries.get(p);
    if(!row)return;
    const r=row.race;
    if(!r.start||clock()<r.start)return end(r,name(p)+' 已退出，本场取消');
    if(row.ms==null)row.out=true;
    row.left=true;restore(row);
    reply(p,{race:{phase:'cancelled',message:'已退出竞速'}});
    if(r.rows.every(b=>b.out||b.ms!=null))end(r);
    else publish(r,'running');
  }
  function publishCar(p,t){
    // Keep the racing marker separate from the driveable, saveable trips.
    // Nearby viewers need its position and feedback through the usual channel.
    const {x,z,speed,health,braking,impact}=t;
    Object.assign(p.trip,{x,z,speed,health,braking,impact});
    const trip={...tripState(t),race:true};
    p.pose=trip.pose;moved(p);reply(p,{trip});
  }
  function stage(r,now){
    const track=courses[r.track],a=track.points[0];
    r.start=now+4000;r.until=r.start+timeLimit(track,r.vehicle);
    for(const row of r.rows){
      const p=row.p;
      row.home=p.pose.slice();p.offer=null;p.travel=0;
      // Racers share the start line and remain non-contact during timed runs.
      const t=row.car=cruise({vehicle:r.vehicle},[a.x,0,a.z,track.angle],r.start,blocked);
      p.trip={status:'racing',vehicle:r.vehicle};
      publishCar(p,t);
    }
    publish(r,'running');
  }
  function action(p,request){
    const now=clock(),row=entries.get(p);
    const error=message=>reply(p,{raceError:message});
    if(!request)return error('竞速请求无效');
    if(row){
      const r=row.race;
      if(request.id!==r.id)return error('当前比赛已变更');
      if(request.leave===true)return leave(p);
      if(r.start||request.accept!==true)return;
      if(now>=r.until||!r.rows.every(b=>atStart(b.p)))return end(r,'邀请过期或有玩家离开集合圈');
      if(row.ready)return;
      row.ready=true;
      if(r.rows.every(b=>b.ready))stage(r,now);
      else publish(r,'waiting');
      return;
    }
    if(!atStart(p))return error('请先步行进入下西关街集合圈');
    const {ids,vehicle,track}=request;
    if(!classes.includes(vehicle)||!Number.isInteger(track)||!courses[track]||
      !Array.isArray(ids)||!ids.length||ids.length>=maxDrivers||new Set([p.id,...ids]).size!==ids.length+1)
      return error('请重新选择赛道、载具和圈内对手');
    if(now<(p.nextRace??0))return error('请稍后再邀请');
    const players=[...members.values()];
    const group=[p,...ids.map(id=>players.find(b=>b.id===id))];
    if(group.some(b=>!b||!atStart(b)||entries.has(b))||new Set(group.map(b=>b.account)).size!==group.length)
      return error('有对手已离圈、离线或正在比赛，请重新选择');
    const r={id:++serial,track,vehicle,until:now+30000};
    p.nextRace=now+3000;
    r.rows=group.map((b,i)=>{
      const item={race:r,p:b,id:b.id,name:name(b),ready:i===0,next:1,progress:0,out:false};
      entries.set(b,item);
      return item;
    });
    races.add(r);publish(r,'waiting');
  }
  // Handled before ordinary driving, purchases or walking can change a race car.
  function handle(p,data){
    if(data&&Object.hasOwn(data,'race')){
      action(p,data.race);return true;
    }
    const row=entries.get(p);
    if(!row)return false;
    if(!row.car){
      if(Array.isArray(data))return false;
      reply(p,{raceError:'请先取消竞速邀请'});return true;
    }
    if(data?.drive&&driveInput(row.car,data.drive,clock()))p.last=Date.now();
    return true;
  }
  function tick(now){
    for(const r of races){
      if(!r.start){
        if(now>=r.until)end(r,'30 秒内未全员确认，邀请已结束');
        else if(!r.rows.every(b=>atStart(b.p)))end(r,'有玩家离开集合圈，邀请已取消');
        continue;
      }
      if(now<r.start)continue;
      const track=courses[r.track];
      let update=false;
      for(const row of r.rows){
        if(row.out||row.ms!=null)continue;
        if(now>r.until){row.out=true;continue;}
        const {car:t,p}=row;
        const gate=track.points[row.next],from=distance(t,gate),last=t.lastTick;
        advance(t,now,blocked,weather());
        if(t.health===0){
          row.out=true;row.left=true;update=true;
          restore(row);
          reply(p,{race:{phase:'cancelled',message:'竞速载具报废，已返回集合点'}});
          continue;
        }
        const left=distance(t,gate);
        row.progress=Math.max(track.points[row.next-1].at,gate.at-left);
        if(left<=gateRadius){
          update=true;
          if(++row.next===track.points.length){
            // Estimate gate entry between simulation ticks, independent of iteration order.
            const fraction=from>left?Math.max(0,(from-gateRadius)/(from-left)):1;
            row.ms=Math.round(last+(now-last)*fraction-r.start);
            row.progress=track.length;t.speed=0;
          }
        }
        publishCar(p,t);
      }
      if(r.rows.every(b=>b.out||b.ms!=null))end(r);
      else if(update||!r.sent||now-r.sent>=200){r.sent=now;publish(r,'running');}
    }
  }
  return {handle,leave,tick,has:p=>entries.has(p)};
}
