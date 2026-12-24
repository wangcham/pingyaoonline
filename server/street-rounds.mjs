import {randomInt} from 'node:crypto';
import {playerName} from '../dist/profiles.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {holdPosition,tripState} from './taxi.mjs';

const name=p=>p.nickname||playerName(p.id);
const title=kind=>kind==='chase'?'警察抓小偷':'抢夺皇冠';
const height=p=>p.trip&&!p.trip.fly?westGroundHeight(p.pose[0],p.pose[2]):p.pose[1];
export const separation=(a,b)=>Math.hypot(a.pose[0]-b.pose[0],height(a)-height(b),a.pose[2]-b.pose[2]);

// Lobby announcements are public. Only participants get roles, scores and results.
export function streetRounds({clock,broadcast,busy,blocked,random=randomInt}){
  const rounds=new Map();
  let serial=0;
  function listings(){
    return [...rounds.values()].filter(r=>!r.start).map(r=>({
      id:r.id,kind:r.kind,host:name(r.rows[0].p),count:r.rows.length,until:r.until
    }));
  }
  const announce=()=>broadcast({lobbies:listings()});
  function publish(r,now,result){
    r.sent=now;
    const round={id:r.id,kind:r.kind,host:r.rows[0].p.id,start:r.start,until:r.until,
      holder:r.holder?.p.id,shield:r.shield,result,
      rows:r.rows.map(({p,role,caught,hold,score})=>({id:p.id,name:name(p),role,caught,hold,score}))};
    for(const row of r.rows)row.p.reply({round});
  }
  function end(r,now,result){
    rounds.delete(r.id);
    for(const {p} of r.rows)p.round=null;
    publish(r,now,result);
    if(!r.start)announce();
  }
  function crown(r,row,now){
    r.holder=row;r.shield=now+5000;r.last=now;
  }
  function tally(r,now){
    const t=Math.min(r.until,now);
    // Leaving during the countdown must never move the scoring clock back.
    if(t<=r.last)return;
    r.holder.score+=t-r.last;r.last=t;
  }
  function start(r,now){
    if(r.rows.length<2)return end(r,now,'人数不足，本局取消');
    r.start=now+(r.kind==='chase'?15000:3000);
    r.until=r.start+180000;
    if(r.kind==='chase'){
      const pool=r.rows.slice();
      for(const b of pool)b.role='thief';
      for(let i=0;i<Math.floor(r.rows.length/2);i++){
        const [cop]=pool.splice(random(pool.length),1);
        cop.role='cop';
        if(cop.p.trip){
          holdPosition(cop.p.trip,now);
          cop.p.reply({trip:tripState(cop.p.trip)});
        }
      }
    }else crown(r,r.rows[random(r.rows.length)],r.start);
    publish(r,now);announce();
  }
  function chaseResult(r){
    if(!r.rows.some(b=>b.role==='cop'))return '警察已退出，小偷获胜';
    if(!r.rows.some(b=>b.role==='thief'&&!b.caught))return '已无在逃小偷，警察获胜';
  }
  function finishTimedRound(r,now){
    if(!r.holder)return end(r,now,'时间到，仍有小偷在逃，小偷获胜');
    tally(r,now);
    const best=Math.max(...r.rows.map(b=>b.score));
    end(r,now,r.rows.filter(b=>b.score===best).map(b=>name(b.p)).join('、')+' 持冠最久，获胜');
  }
  function leave(p){
    const r=p.round;
    if(!r)return;
    const now=clock();
    // An exit can arrive after the deadline but before the simulation tick.
    if(r.start&&now>=r.until)return finishTimedRound(r,now);
    if(r.holder)tally(r,now);
    r.rows=r.rows.filter(b=>b.p!==p);p.round=null;
    p.reply({round:null});
    if(!r.rows.length){rounds.delete(r.id);announce();return;}
    if(!r.start)announce();
    else if(r.kind==='chase'){
      const result=chaseResult(r);
      if(result)return end(r,now,result);
    }else{
      if(r.rows.length===1)return end(r,now,name(r.rows[0].p)+' 留到最后，获得胜利');
      if(r.holder.p===p)crown(r,r.rows[random(r.rows.length)],Math.max(now,r.start));
    }
    publish(r,now);
  }
  function action(p,request){
    const now=clock(),error=message=>p.reply({socialError:message});
    if(p.round){
      const r=p.round;
      if(request?.id!==r.id)return error('请先退出当前活动');
      if(request.action==='leave')return leave(p);
      if(request.action==='start'&&!r.start&&r.rows[0].p===p){
        if(r.rows.length<2)return error('还需要一位玩家');
        return start(r,now);
      }
      return error('当前无法开始');
    }
    if(busy(p)||p.driver||p.riders?.size||p.trip&&p.trip.status!=='roaming')
      return error('请先结束同乘、配送或竞速，再参加活动');
    let r;
    if(['chase','crown'].includes(request?.create)){
      if(now<(p.nextRound??0))return error('请稍后再发起活动');
      p.nextRound=now+10000;
      r={id:++serial,kind:request.create,rows:[],until:now+30000};
      rounds.set(r.id,r);
    }else{
      r=rounds.get(request?.join);
      if(!r||r.start||now>=r.until)return error('报名已结束');
      if(r.rows.length>=12)return error('本局已满 12 人');
    }
    r.rows.push({p,score:0,hold:0});p.round=r;
    publish(r,now);announce();
  }
  // Check the line between players as well as altitude, to avoid tagging through walls.
  function distance(a,b,limit){
    const d=separation(a,b);
    if(d>limit)return Infinity;
    for(let i=1;i<Math.ceil(d/.4);i++){
      const f=i/Math.ceil(d/.4);
      const x=a.pose[0]+(b.pose[0]-a.pose[0])*f,z=a.pose[2]+(b.pose[2]-a.pose[2])*f;
      if(blocked(x,z,height(a)+(height(b)-height(a))*f+1-westGroundHeight(x,z)))return Infinity;
    }
    return d;
  }
  function tick(now){
    for(const r of rounds.values()){
      if(!r.start){if(now>=r.until)start(r,now);continue;}
      if(now<r.start)continue;
      if(now>=r.until){finishTimedRound(r,now);continue;}
      let changed=false;
      if(r.holder){
        tally(r,now);
        if(now>=r.shield){
          let closest,range=4;
          for(const b of r.rows)if(b!==r.holder){
            const d=distance(b.p,r.holder.p,range);
            if(d<=range){closest=b;range=d;}
          }
          if(closest){crown(r,closest,now);changed=true;}
        }
      }else{
        const cops=r.rows.filter(b=>b.role==='cop');
        for(const b of r.rows)if(b.role==='thief'&&!b.caught){
          const near=cops.some(c=>distance(c.p,b.p,5)<=5);
          b.since=near?(b.since??now):null;
          b.hold=near?now-b.since:0;
          if(b.hold>=1500){b.caught=true;changed=true;}
        }
        const result=chaseResult(r);
        if(result){end(r,now,result);continue;}
      }
      if(changed||now-r.sent>=500)publish(r,now);
    }
  }
  function frozen(p,now){
    const r=p.round;
    return !!r?.start&&now<r.start&&r.rows.some(b=>b.p===p&&b.role==='cop');
  }
  return {action,leave,tick,listings,frozen};
}
