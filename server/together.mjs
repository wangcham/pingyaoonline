import {togetherKinds,movingTogether,togetherLimit} from '../dist/together-rules.js';
import {walkable} from './progress.mjs';
import {separation} from './street-rounds.mjs';

// Pick a common portrait angle only when the group changes. Compare the
// projected spacing of all participants without moving anyone for a photo.
function portraitYaw(anchors){
  const [[x,,z],[u,,v]]=anchors;
  const base=Math.atan2(z-v,u-x);
  if(anchors.length===2)return base;
  let best=-Infinity,yaw=base;
  for(let i=0;i<36;i++){
    const angle=base+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/36;
    const c=Math.cos(angle),s=Math.sin(angle);
    const row=anchors.map(([a,,b])=>(a-x)*c-(b-z)*s).sort((a,b)=>a-b);
    let score=0;
    for(let n=1;n<row.length;n++){
      const overlap=Math.max(0,.85-(row[n]-row[n-1]));
      score-=overlap*overlap;
    }
    if(score>best){best=score;yaw=angle;}
    if(!score)break;
  }
  return yaw;
}

// Invitations stay private. Only accepted activities appear in the room snapshot.
// Use connection ids, never account ids. No requests survive a reconnect.
export function togetherRoom({members,clock,broadcast,busy,blocked}){
  let serial=0;
  const pending=new Set(),sessions=new Set(),active=new Map();
  const snapshot=s=>({id:s.id,kind:s.kind,ids:s.players.map(p=>p.id),start:s.start,until:s.until,point:s.point,yaw:s.yaw});
  function publish(s){
    if(s.kind==='photo')s.yaw=portraitYaw(s.anchors);
    broadcast({together:snapshot(s)});
  }
  function cancel(q){
    pending.delete(q);
    q.to.reply({togetherAsk:null});
  }
  function leave(p){
    for(const q of pending)if(q.from===p||q.to===p)cancel(q);
    const s=active.get(p);
    if(!s)return;
    if(p!==s.players[0]&&s.players.length>2){
      const index=s.players.indexOf(p);
      active.delete(p);s.players.splice(index,1);s.anchors?.splice(index,1);
      return publish(s);
    }
    for(const b of s.players)active.delete(b);
    for(const q of pending)if(q.existing===s)cancel(q);
    sessions.delete(s);broadcast({togetherEnd:s.id});
  }
  function eligible(p,kind){
    if(busy(p)||p.round||p.trip&&p.trip.status!=='roaming')return false;
    if(kind==='meet')return true;
    if(p.driver)return false;
    if(kind==='convoy')return p.trip&&p.trip.vehicle!=='helicopter'&&p.trip.health!==0;
    return !p.trip;
  }
  function check(from,to,kind,existing){
    const rule=togetherKinds[kind];
    if(!eligible(from,kind)||!eligible(to,kind))
      return kind==='convoy'?'双方需自由驾驶地面载具':'请先结束当前活动或下车';
    if(active.has(to)||active.get(from)!==existing||existing&&
      (!rule.group||existing.kind!==kind||existing.players[0]!==from||existing.players.length>=togetherLimit))
      return '已有同行活动或人数已满';
    if(kind==='meet')return;
    if(separation(from,to)>rule.range)return '请靠近至 '+rule.range+' 米内';
    if(kind==='convoy'){
      if([from,to].some(b=>Math.abs(b.trip.speed)>.5))return '请先停车再组队';
    }else if(Math.abs(from.pose[1]-to.pose[1])>.65||!walkable(from.pose,to.pose,blocked))
      return '请走到同一处空地';
  }
  function action(p,req){
    const now=clock(),error=s=>p.reply({socialError:s});
    if(req?.exit===true){
      if(req.id===undefined||req.id===active.get(p)?.id)leave(p);
      return;
    }
    if(Number.isInteger(req?.answer)){
      const q=[...pending].find(q=>q.to===p&&q.id===req.answer);
      if(!q)return error('邀请已失效');
      cancel(q);
      const {from,kind,existing}=q;
      if(now>=q.until)return error('邀请已过期');
      if(req.accept!==true)return from.reply({socialNote:'对方已婉拒'});
      const fail=check(from,p,kind,existing);
      if(fail)return error(fail);
      let s=existing;
      if(!s){
        const start=now+350;
        s={id:++serial,kind,players:[from],start,until:start+togetherKinds[kind].ms};
        if(kind==='meet')s.point=q.point;
        sessions.add(s);active.set(from,s);
      }
      active.set(p,s);s.players.push(p);
      if(!movingTogether(kind)&&kind!=='meet'){
        s.anchors??=[from.pose.slice()];
        s.anchors.push(p.pose.slice());
      }
      // Once full, release outstanding invitations immediately. They should
      // not come back to life when someone leaves before the next room tick.
      for(const other of pending){
        if(other.from===p||other.to===from||other.from===from&&(!other.existing||s.players.length>=togetherLimit))
          cancel(other);
      }
      publish(s);return;
    }
    if(typeof req?.kind!=='string'||!Object.hasOwn(togetherKinds,req.kind))return error('请选择互动动作');
    if(now<(p.nextTogether??0))return error('请稍后再邀请');
    const to=[...members.values()].find(b=>b.id===req.ask);
    if(!to||to===p)return error('请选择在线同伴');
    const kind=req.kind,existing=active.get(p);
    if(existing&&now>=existing.until)return error('同行活动已结束');
    const fail=check(p,to,kind,existing);
    if(fail)return error(fail);
    if([...pending].some(q=>q.to===to||q.from===p&&!existing))return error('正在等待邀请确认');
    const point=kind==='meet'?(existing?.point??p.pose.slice(0,3)):undefined;
    const info={id:++serial,kind,until:Math.min(now+15000,existing?.until??Infinity),point};
    pending.add({...info,from:p,to,existing});p.nextTogether=now+2000;
    to.reply({togetherAsk:{...info,from:p.id}});
    p.reply({socialNote:'已发送，等待对方确认'});
  }
  function tick(now){
    for(const s of sessions){
      const leader=s.players[0];
      if(now>=s.until){leave(leader);continue;}
      for(const p of s.players.slice()){
        const a=s.anchors?.[s.players.indexOf(p)];
        if(!eligible(p,s.kind)||a&&Math.hypot(a[0]-p.pose[0],a[1]-p.pose[1],a[2]-p.pose[2])>.45||
          s.kind==='walk'&&separation(p,leader)>9){
          leave(p);if(!sessions.has(s))break;
        }
      }
    }
    for(const q of pending)if(now>=q.until||check(q.from,q.to,q.kind,q.existing))cancel(q);
  }
  function list(){
    const now=clock();
    return [...sessions].filter(s=>s.until>now).map(snapshot);
  }
  return {action,leave,tick,list};
}
