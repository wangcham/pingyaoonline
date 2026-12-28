import {vehicleById} from './fleet.js';

const games={chase:'警察抓小偷',crown:'抢夺皇冠'};
const role=b=>b.caught?'已被捕':b.role==='cop'?'警察':'小偷';
const seconds=ms=>Math.max(0,Math.ceil(ms/1000))+' 秒';
// A last-second steal can leave the final holder behind on total time.
// Keep the live holder marker during play, then mark every tied winner.
export function crownScoreText(round,player,topScore){
  const marked=round.result?player.score===topScore:round.holder===player.id;
  return (marked?'♛ ':'')+(player.score/1000).toFixed(round.result?3:1)+' 秒';
}
const node=(tag,text,cls='')=>{
  const e=document.createElement(tag);e.textContent=text;e.className=cls;return e;
};
function button(text,action,cls){
  const b=node('button',text,cls);b.onclick=action;return b;
}
function row(label,...items){
  const e=node('div','','social-row');e.append(node('span',label),...items);return e;
}
function actions(...buttons){
  const e=node('div','','actions');e.append(...buttons);return e;
}
export function socialUI({el,peers,visible,player,camera,business,rides,follow,id,displayName,send,notify,reset,time,together}){
  const sheet=el('social'),open=el('social-open'),status=el('social-status'),note=el('social-note');
  const gamesBox=el('social-games'),cars=el('social-cars'),people=el('social-people'),invite=el('social-invite');
  const hud=el('hud'),me=player.root.position,ignored=new Set(),intel=new Map();
  let round,result,invitation,lobbies=[],last=-Infinity,signature='',lastPulse=-1;
  const myRow=()=>round?.rows.find(b=>b.id===id());
  const onJob=()=>business.trip&&business.trip.status!=='roaming';
  const sharing=()=>rides.seat||[...peers.values()].some(b=>b.driver===id());
  const waiting=()=>lobbies.filter(l=>!ignored.has(l.id)&&l.until>time());
  const frozen=()=>myRow()?.role==='cop'&&time()<round.start;
  const message=s=>{if(sheet.open)note.textContent=s;else notify(s);};
  const close=()=>sheet.close();
  function badge(key){
    const b=round?.rows.find(b=>b.id===key);
    if(!b||!round.start)return '';
    if(round.kind==='chase')return role(b);
    return key===round.holder?'♛ 持冠':'';
  }
  function showInvite(){
    invite.replaceChildren();
    if(!invitation)return;
    const {id:answer,from,invited,vehicle}=invitation;
    const respond=accept=>{send({seat:{answer,accept}});if(accept)close();};
    invite.append(node('h3',from+(invited?' 邀请你搭乘':' 申请搭乘你的')+vehicleById.get(vehicle).name),
      actions(button('同意',()=>respond(true),'primary'),button('婉拒',()=>respond(false))));
  }
  function showGames(){
    gamesBox.replaceChildren();
    if(result){
      gamesBox.append(node('h3',games[result.kind]+' · '+result.result));
      if(result.start)showScores(result);
      gamesBox.append(button('收起战报',()=>{result=null;showGames();}));
    }
    if(round){
      const {kind,start,host,id:key,rows}=round;
      const act=action=>send({round:{id:key,action}});
      gamesBox.append(node('h3',games[kind]+' · '+rows.length+' / 12 人'),
        node('p','','countdown'));
      const bar=actions();
      if(!start&&host===id())bar.append(button('现在开始',()=>act('start'),'primary'));
      bar.append(button(start?'退出本局':'退出报名',()=>act('leave')));
      gamesBox.append(bar);
      const scores=node('div','','scores');gamesBox.append(scores);
      showScores(round,scores);
      return;
    }
    if(sharing()||onJob()){
      gamesBox.append(node('p','结束同乘或配送后，可以发起和参加全图活动。'));
      return;
    }
    for(const l of waiting()){
      gamesBox.append(row(games[l.kind]+' · '+l.host+' 发起 · '+l.count+'/12',
        button('参加',()=>send({round:{join:l.id}}),'gold'),
        button('放弃',()=>{ignored.add(l.id);showGames();})));
    }
    gamesBox.append(node('h3','全图发起 · 2–12 人'),
      actions(...Object.entries(games).map(([create,label])=>button(label,()=>send({round:{create}}),'primary'))),
      node('p','30 秒后自动开局，满 2 人可提前开始。原地参加，可步行或驾驶任意已购载具。'),
      node('p','追捕 · 随机分队，小偷先跑 15 秒。警察每 12 秒获得一次位置，靠近至 5 米内保持 1.5 秒即可抓捕。3 分钟内全部抓获即胜。'),
      node('p','皇冠 · 随机选出持冠者，靠近至 4 米内夺冠。每次易主保护 5 秒，3 分钟内累计持冠最久者胜。'));
  }
  function showScores(r,box=gamesBox){
    const list=r.rows.slice();
    if(r.kind==='crown')list.sort((a,b)=>b.score-a.score);
    if(box!==gamesBox)box.replaceChildren();
    for(const b of list){
      const score=!r.start?(r.host===b.id?'发起人':'已参加'):r.kind==='chase'?role(b):
        crownScoreText(r,b,list[0].score);
      box.append(row(b.name+(b.id===id()?'（我）':''),node('b',score)));
    }
  }
  function showCars(){
    cars.replaceChildren();
    if(sharing()||onJob())return;
    cars.append(node('h3','我的载具 · 停车后原地换乘'),actions(...business.garage.map(key=>{
      const current=key===business.vehicle;
      const b=button(vehicleById.get(key).name+(current?' ✓':''),()=>{send({mount:key});close();},current?'gold':'');
      b.disabled=current;return b;
    })));
  }
  function showPeople(){
    people.replaceChildren();
    if(round||onJob())return;
    if(rides.seat){
      const driver=displayName(rides.seat.driver);
      people.append(row('正在搭乘 '+driver+' 的车',button('下车',()=>{send({seat:{exit:true}});close();})));
      return;
    }
    people.append(node('h3','在线同伴 · '+peers.size+' 人'));
    if(!peers.size){people.append(node('p','同伴上线后即可跟随或搭车。'));return;}
    people.append(node('p','靠近至 8 米内停车，双方确认后上车。自动跟随时，移动或操作摇杆可随时接管。'));
    const ordered=[...peers.values()].sort((a,b)=>me.distanceTo(a.target)-me.distanceTo(b.target));
    for(const p of ordered){
      const wreck=p.driving&&p.driving!=='helicopter'&&p.road?.health===0;
      const b=row(displayName(p.id)+(p.driver?' · 乘客':p.driving?' · '+vehicleById.get(p.driving).name:'')+(wreck?' · 已报废':''));
      const range=node('small','');range.dataset.peer=p.id;b.firstChild.append(range);
      if(together.canInvite(p.id))b.append(button('同行',()=>together.offer(p.id),'primary'));
      if(!p.driver&&!wreck&&business.trip?.health!==0&&!!business.driving!==!!p.driving){
        b.append(button(p.driving?'申请搭车':'邀请上车',()=>send({seat:{ask:p.id}}),'gold'));
      }
      if(business.trip?.health!==0)b.append(button(follow.id===p.id?'取消跟随':'跟随',()=>{
        if(follow.id===p.id)follow.stop();
        else if(business.vehicle==='helicopter'&&!business.trip.airborne)return message('请先起飞，再跟随同伴');
        else follow.start(p.id);
        close();
      }));
      people.append(b);
    }
  }
  function show(){
    reset();note.textContent='';signature='';
    sheet.showModal();sheet.scrollTop=0;showInvite();update(true);
  }
  open.onclick=status.onclick=show;el('social-close').onclick=close;sheet.onclose=reset;
  function receive(data){
    if('lobbies' in data){
      const next=data.lobbies;
      const fresh=next.find(l=>!lobbies.some(b=>b.id===l.id));
      lobbies=next;
      for(const key of ignored)if(!next.some(l=>l.id===key))ignored.delete(key);
      if(!round&&fresh&&!data.id)notify(fresh.host+' 发起了'+games[fresh.kind]+'，点「互动」参加');
      if(sheet.open&&!round)showGames();
    }
    if('invitation' in data){
      invitation=data.invitation;
      if(invitation)message(invitation.from+' 发来搭车邀请，15 秒内可确认');
      if(sheet.open)showInvite();
    }
    if(data.socialError||data.socialNote)message(data.socialError||data.socialNote);
    if('round' in data){
      const prev=round,newRound=data.round;
      round=newRound?.result?null:newRound;
      result=newRound?.result?newRound:null;
      hud.classList.toggle('playing',!!round);
      if(!prev||!round||prev.start!==round.start){
        follow.stop();intel.clear();lastPulse=-1;signature='';
        if(round?.start){
          reset();if(sheet.open)close();
          notify(round.kind==='chase'?'你是'+role(myRow())+' · 小偷先跑 15 秒':'随机持冠者 · '+displayName(round.holder));
        }
        if(!round&&result&&sheet.open){
          note.textContent='';sheet.scrollTop=0;
        }else if(!round)message(result?.result??'已退出活动');
        if(sheet.open){showGames();showCars();}
      }else{
        if(prev.holder!==round.holder)notify(displayName(round.holder)+' 抢到了皇冠');
        if(!prev.rows.find(b=>b.id===id())?.caught&&myRow().caught)notify('你已被捕，可观战或退出本局');
        if(sheet.open){
          if(!round.start)showGames();
          else showScores(round,gamesBox.querySelector('.scores'));
        }
      }
    }
    last=-Infinity;
  }
  // During a pursuit the map, peer picker and direction all use the same last sighting.
  function track(now){
    const cop=myRow()?.role==='cop';
    const pulse=cop?Math.floor((now-round.start)/12000):-1;
    visible.clear();
    for(const [key,p] of peers){
      if(cop&&round.rows.some(b=>b.id===key&&b.role==='thief'&&!b.caught)){
        if(pulse>=0&&lastPulse!==pulse)intel.set(key,{...p,target:p.target.clone(),sighting:true});
        if(intel.has(key))visible.set(key,intel.get(key));
      }else visible.set(key,p);
    }
    lastPulse=pulse;
  }
  function direction(targets){
    let d=Infinity,point;
    for(const key of targets){
      const q=visible.get(key)?.target;
      if(q&&me.distanceTo(q)<d){point=q;d=me.distanceTo(q);}
    }
    if(!point)return '';
    const heading=Math.atan2(camera.matrixWorld.elements[8],camera.matrixWorld.elements[10]);
    const delta=heading-Math.atan2(me.x-point.x,me.z-point.z);
    const arrow='↑↗→↘↓↙←↖'[(Math.round(delta*4/Math.PI)+8)%8];
    return ' '+arrow+' '+Math.round(d)+' 米'+(Math.abs(point.y-me.y)>6?(point.y>me.y?' · 高处':' · 下方'):'');
  }
  function summary(now){
    if(!round&&rides.seat){
      const driver=rides.seat.driver,health=rides.seat.vehicle==='helicopter'?undefined:peers.get(driver)?.road?.health;
      const detail=health===0?'\n载具已报废 · 可下车':health<100?'\n耐久 '+health+'%':'';
      return '搭乘中 · '+displayName(driver)+detail;
    }
    if(!round)return follow.id?'跟随 '+displayName(follow.id)+direction([follow.id])+'\n移动可接管':'';
    if(!round.start)return games[round.kind]+' · '+round.rows.length+'/12\n报名剩余 '+seconds(round.until-now);
    const b=myRow(),left=seconds(round.until-now);
    if(now<round.start)return (b.role?role(b)+(b.role==='cop'?' · 等待出发':' · 快跑'):'抢夺皇冠')+'\n'+seconds(round.start-now);
    if(round.holder){
      const own=round.holder===id();
      return (own?'♛ 你持冠':'♛ '+displayName(round.holder)+direction([round.holder]))+'\n'+
        (now<round.shield?'保护 '+seconds(round.shield-now):'已持冠 '+(b.score/1000).toFixed(1)+' 秒')+' · 剩 '+left;
    }
    const free=round.rows.filter(r=>r.role==='thief'&&!r.caught);
    const cop=b.role==='cop',hold=cop?Math.max(0,...free.map(t=>t.hold)):b.hold;
    const target=cop?free:round.rows.filter(r=>r.role==='cop');
    return role(b)+' · 剩 '+left+'\n'+(b.caught?'在逃 '+free.length+' 人':hold?'抓捕 '+(hold/1000).toFixed(1)+' / 1.5 秒':
      (cop?'上次定位':'最近警察')+direction(target.map(r=>r.id)));
  }
  function update(force=false){
    const now=time();
    if(!force&&now-last<150)return;
    last=now;track(now);
    if(invitation&&invitation.until<=now){invitation=null;showInvite();}
    const n=waiting().length;
    open.classList.toggle('pending',!!invitation||together.pending||(!round&&!!n));
    open.textContent=together.pending?'同行邀请':invitation?'搭车邀请':!round&&n?'互动 · '+n:'互动';
    const line=together.line()||summary(now);
    status.hidden=!line;if(status.textContent!==line)status.textContent=line;
    if(!sheet.open)return;
    const key=[together.version,round?.id,rides.seat?.driver,business.vehicle,business.trip?.status,
      business.trip?.health===0,follow.id,...Array.from(peers.values(),p=>[p.id,p.driver,p.driving,p.road?.health===0])].join('|');
    if(signature!==key){
      signature=key;together.refreshOffer(round||onJob()||rides.seat);
      showPeople();showCars();showGames();
    }
    if(round)gamesBox.querySelector('.countdown').textContent=round.start?line.replace('\n',' · '):
      '剩余 '+seconds(round.until-now)+'，满 2 人可由发起人提前开始';
    for(const e of people.querySelectorAll('[data-peer]')){
      const p=peers.get(+e.dataset.peer);
      if(p)e.textContent=Math.round(me.distanceTo(p.target))+' 米';
    }
  }
  function clear(){
    round=invitation=result=null;lobbies=[];ignored.clear();intel.clear();visible.clear();follow.stop();
    hud.classList.remove('playing');status.hidden=true;last=-Infinity;
    if(sheet.open)close();
  }
  const rival=key=>!!round?.start&&round.rows.some(b=>b.id===key&&!b.caught);
  return {update,receive,clear,badge,frozen,rival,dispose(){
    clear();open.onclick=status.onclick=sheet.onclose=el('social-close').onclick=null;
    for(const box of [invite,gamesBox,people,cars])box.replaceChildren();
  }};
}
