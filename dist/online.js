import {vehicleById} from './fleet.js';
import {carBlocksWalk} from './vehicle-body.js';
import {createSeatedAvatar} from './seated-avatar.js';
import {followCompanion,rideView} from './companions.js';
import {socialUI} from './social.js';
import {togetherView} from './together.js';
import {garage,isBike,peerVehicle} from './garage.js';
import {roomTime} from './room-time.js';
import {roadFeedback} from './road-feedback.js';
import {lifeWeather} from './life-weather.js';
import {raceUI} from './race-ui.js';
import {createStreetMap} from './online-map.js';
import {campuses} from './exploration.js';
import {explorer} from './explorer.js';
import {createMapSheet} from './meetup.js';
import {createPlayerLabels} from './player-labels.js';
import {lifeStreet,sampleScene} from './life-street.js';
import * as T from 'three';
import {createPedestrianRig} from './street-character.js';
import {costume} from './costume.js';
import {playerName} from './profiles.js';

function release(peer){
  peer.feedback?.dispose();peer.feedback=null;
  const rig=peer.rig;
  if(!rig)return;
  rig.root.removeFromParent();
  rig.dispose?.();
  if(!peer.driving)rig.root.traverse(m=>{
    if(m.isSkinnedMesh&&!m.parent.isSkinnedMesh){m.skeleton.dispose();m.material.dispose();}
    if(m.name==='路人接触阴影'){m.geometry.dispose();m.material.dispose();}
  });
  peer.rig=null;
}

export function connectStreet({scene,asset,naiwa,player,notify,el,onSlot,onWorld,onCorrection,denied,profile,camera,ground,reset,crowd,controls,spawn,touch,connected,mapFeatures,savePhoto,campus}){
  const peers=new Map(),before=new T.Vector3(),friend=el('friend');
  let ws,slot,selected,retry,paused=false,closed=false,lastSent=-Infinity,lastPose='',lastLabel=-Infinity;
  const clock=roomTime();
  let roadWeather,roadLights;
  const send=data=>{if(ws?.readyState===WebSocket.OPEN&&slot)ws.send(JSON.stringify(data));};
  const bikeRider=()=>createSeatedAvatar(player.isNaiwa?naiwa:asset,player.avatarId,player.ridingSkin());
  const drawStreets=createStreetMap(mapFeatures);
  const input={has:key=>!player.life.falling&&!social.frozen()&&follow.input.has(key),get following(){return !!follow.id;}};
  const business=garage({el,scene,player,bikeRider,ground,camera,controls:input,reset,spawn,touch,notify,send,drawStreets});
  let lastReply=0,attempt=0;
  let ownName='';
  const displayName=id=>(id===slot?ownName:peers.get(id)?.nickname)||playerName(id);
  const visible=new Map(),id=()=>slot,time=()=>clock.at(performance.now());
  const rides=rideView({el,peers,id,business,player,camera,bikeRider,reset,onCorrection,notify});
  const follow=followCompanion({peers,controls,player,business,notify});
  const together=togetherView({el,peers,player,camera,business,follow,id,displayName,send,notify,time,savePhoto});
  const social=socialUI({el,peers,visible,player,camera,business,rides,follow,id,displayName,send,notify,reset,time,together});
  const badges=new Map();
  const labelName=key=>[social.badge(key),campuses.get(badges.get(key)),displayName(key)].filter(Boolean).join(' · ');
  const racing=raceUI({el,send,reset,notify,player,camera,peers,displayName,drawStreets,
    id,driving:()=>business.driving||!!rides.seat,time});
  const status=text=>el('online').textContent=text;
  const refresh=()=>{
    status(displayName(slot)+' · '+(peers.size+1)+' 人在线');
    friend.hidden=!peers.size;
    if(!peers.has(selected))selected=peers.keys().next().value;
    lastLabel=-Infinity;
  };
  function point(){
    const peer=visible.get(selected);
    if(!peer)return;
    player.facePoint(peer.target);
    // Turn a little to the side up close, so the two silhouettes stay apart.
    const d=player.root.position.distanceTo(peer.target);
    if(d<7)player.orbitBy(Math.min(.9,1.3/Math.max(.5,d))/.003,0);
  }
  const labels=createPlayerLabels({el,scene,camera,player,business,rides,peers,displayName:labelName,send,reset,notify});
  const life=lifeStreet({player,el,scene,asset,ground,notify,send,time,peers,
    disabled:()=>business.driving||!!rides.seat||social.frozen()||together.posing});
  let streetScene;
  function sceneSpeaker(){
    if(!streetScene)return;
    const now=time();
    if(now<streetScene.start||now>=streetScene.end)return;
    const {x,y,z}=sampleScene(streetScene,now,0);
    return {x,y:y??ground(x,z),z,id:streetScene.id,kind:streetScene.kind};
  }
  const book=explorer({el,send,reset,player,camera,touch,notify});
  const mapSheet=createMapSheet({el,player,peers:visible,reset,displayName:labelName,drawStreets,goal:()=>business.goal,
    meeting:together.meeting,camera,onFoot:()=>!business.driving&&!rides.seat&&!social.frozen(),
    focus(id){selected=id;lastLabel=-Infinity;point();}
  });
  friend.onclick=point;
  const next=el('next');
  next.onclick=()=>{
    const ids=[...visible.keys()];
    selected=ids[(ids.indexOf(selected)+1)%ids.length];
    lastLabel=-Infinity;point();
  };
  const parked=new Map();
  let boardKey;
  function updateParking(rows){
    const ids=new Set();
    for(const [id,vehicle,x,z,yaw,paint] of rows){
      ids.add(id);
      if(parked.has(id))continue;
      const {root}=peerVehicle(vehicle,null,paint);
      root.position.set(x,ground(x,z),z);root.rotation.y=yaw;
      scene.add(root);parked.set(id,{root,body:vehicleById.get(vehicle)});
    }
    for(const [id,{root}] of parked)if(!ids.has(id)){
      root.removeFromParent();parked.delete(id);
    }
  }
  function board(){
    if(business.driving||rides.seat||player.life.falling)return;
    if(!boardKey){notify('请靠近停稳的汽车，按 R 可骑电驴');return;}
    follow.stop();reset();send({board:boardKey});
  }
  function clear(){
    boardKey=null;updateParking([]);
    crowd.setTraffic?.(null);roadWeather=roadLights=undefined;
    streetScene=null;life.clear();
    racing.clear();social.clear();rides.clear();
    together.clear();badges.clear();campus.close();
    for(const peer of peers.values())release(peer);
    business.clear();connected(false);labels.clear();mapSheet.clear();book.clear();peers.clear();selected=slot=null;friend.hidden=next.hidden=true;
  }
  function add([id,outfit,face,x,y,z,angle,bottom=0,kind=0,gender=0,driving=false,nickname='',driver,seat,paint=0,racing=false]){
    if(id===slot){ownName=nickname;return;}
    const peer={id,nickname,outfit,face,bottom,kind,gender,target:new T.Vector3(x,y,z),angle,asset:kind?naiwa:asset};
    if(driving&&driving!=='helicopter')peer.target.y=ground(x,z);
    Object.assign(peer,{driving,driver,seat,paint,racing});peers.set(id,peer);
  }
  function receive(data){
    if(data.together||data.togetherEnd||'togetherAsk' in data){together.receive(data);return;}
    if(data.lifeSnapshot){life.start(data.lifeSnapshot);return;}
    if(data.life){
      const [who,start,value]=data.life;
      if(who===slot&&value[0]==='fall'){
        follow.stop();reset();player.life.fall(()=>Math.max(0,(time()-start)/1000));
      }else life.receive(data.life);
      return;
    }
    if('streetScene' in data){streetScene=data.streetScene;life.setScene(streetScene);return;}
    if(data.race||data.raceError){if(data.race)follow.stop();racing.receive(data);return;}
    if(data.trip?.race)racing.speed(data.trip.speed);
    if(!slot&&!data.id)return;
    if(data.campusError){campus.error(data.campusError);return;}
    if(data.campusChanged){
      const [who,school]=data.campusChanged;
      if(school)badges.set(who,school);else badges.delete(who);
      return;
    }
    if(!data.id&&'campus' in data){
      campus.sync(data.campus);
      if(data.campus?.visible)badges.set(slot,data.campus.id);else badges.delete(slot);
      notify(data.campus?'校园身份已保存 · '+campuses.get(data.campus.id):'已取消校园身份');
      return;
    }
    if(data.relocate){
      follow.stop();business.receive(data);player.life.reset();
      onCorrection(data.relocate.pose);lastPose='';lastSent=-Infinity;
      notify('已回到'+data.relocate.name);return;
    }
    if(data.cash)mapSheet.setCash(data.cash);
    if((data.seat||data.trip)&&player.life.falling)player.life.reset();
    if('seat' in data){
      follow.stop();rides.set(data.seat,data.dismount);lastPose='';lastSent=-Infinity;return;
    }
    if(!data.id&&('round' in data||'invitation' in data||data.lobbies||data.socialError||data.socialNote)){
      social.receive(data);return;
    }
    if(data.pedestrians){crowd.receive(data.pedestrians);return;}
    if(data.horn){window.dispatchEvent(new CustomEvent('street-horn',{detail:data.horn}));return;}
    if(data.roadTraffic){
      const frame=data.roadTraffic;
      boardKey=frame.board;
      updateParking(frame.parked??[]);
      roadLights=frame.lights;
      business.roadInfo(frame);
      crowd.setTraffic?.(frame);
      for(const [id,health,braking,impact] of frame.states){
        const peer=peers.get(id);
        if(peer)peer.road={health,braking,impact};
      }
      return;
    }
    if(data.world){roadWeather=data.world;onWorld(data.world);return;}
    if(data.correction){onCorrection(data.correction);lastPose='';return;}
    if(data.discovered){
      business.receive({wallet:data.wallet});book.award(data);return;
    }
    if(data.wallet||data.error||'trip' in data){
      if(data.boarded){
        const [kind,id]=data.boarded.split(':');
        if(kind==='park'){parked.get(+id)?.root.removeFromParent();parked.delete(+id);}
        if(kind==='street')crowd.removeTraffic(+id);
      }
      if('trip' in data)boardKey=null;
      if(data.shop||data.offer||data.trip===null)follow.stop();
      business.receive(data);
      if(!data.id)return;
    }
    if(Number.isFinite(data.clock)){
      clock.receive(data.clock,performance.now());
      if(!data.id)return;
    }
    if(data.plan){
      crowd.setPlan(data.plan,!!data.id);
      if(!data.id)return;
    }
    if(data.id){
      // Reconnects read the saved identity rather than replaying a stale selection.
      profile=profile.slice(0,6);
      campus.sync(data.campus);
      for(const [who,school] of data.badges??[])badges.set(who,school);
      attempt=0;slot=data.id;onSlot(data.slot??slot,data.resume);
      if(data.resume?.trip)business.receive({trip:data.resume.trip});
      if(data.worldSync||data.city)send({world:true});
      else{
        // A preview server started before the upgrade has no world channel.
        const previous=ws;
        fetch('/api/environment').then(r=>r.json()).then(report=>{
          if(ws===previous)onWorld({...report,at:clock.at(performance.now())});
        }).catch(()=>{});
      }
      lastSent=-Infinity;lastPose='';
      data.players.forEach(add);labels.start(slot);mapSheet.start();refresh();social.receive(data);together.receive(data);connected(true);book.start(data);return;
    }
    if(data.signal?.[0]===slot&&data.signal[1]===0&&!business.driving&&!rides.seat)player.life.play('wave');
    if(data.signal||data.wait==='signal'){labels.receive(data);return;}
    if(data.look){
      const [id,outfit,face,bottom,kind,gender]=data.look,peer=peers.get(id);
      if(!peer)return;
      release(peer);
      add([id,outfit,face,...peer.target.toArray(),peer.angle,bottom,kind,gender,peer.driving,peer.nickname,peer.driver,peer.seat,peer.paint,peer.racing]);
      peers.get(id).life=peer.life;
      peers.get(id).road=peer.road;
      return;
    }
    if(data.joined){
      if(data.campusTag)badges.set(data.joined[0],data.campusTag);
      add(data.joined);notify(displayName(data.joined[0])+' 已上线');refresh();return;
    }
    if(data.left){
      badges.delete(data.left);
      const peer=peers.get(data.left);
      if(peer){release(peer);peers.delete(data.left);labels.leave(data.left);notify((peer.nickname||playerName(data.left))+' 已离开');refresh();}
      return;
    }
    if(!data.moves)return;
    for(const [id,x,y,z,angle,driving,driver,seat,paint=0,racing=false] of data.moves){
      const peer=peers.get(id);
      if(peer){
        if(peer.driving!==driving||peer.driver!==driver||peer.paint!==paint){
          release(peer);
          if(!driving)peer.road=null;
          peer.driving=driving;peer.paint=paint;
        }
        peer.driver=driver;peer.seat=seat;peer.racing=racing;
        peer.target.set(x,driving&&driving!=='helicopter'?ground(x,z):y,z);peer.angle=angle;}
    }
  }
  function open(){
    if(closed||paused||ws)return;
    clearTimeout(retry);status('正在连接…');
    const socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/live');
    ws=socket;lastReply=performance.now();
    let overdue=false,warmingUntil=0;
    const watchdog=setInterval(()=>{
      if(socket!==ws){clearInterval(watchdog);return;}
      const now=performance.now();
      // Shader compilation or a low frame rate can delay both the watchdog
      // and queued network callbacks. Allow one event-loop turn to drain.
      if(now-lastReply>10000&&now>warmingUntil&&overdue){
        clearInterval(watchdog);
        if(socket===ws){ws=null;clear();socket.close();retry=setTimeout(open,1500);}
        return;
      }
      overdue=now-lastReply>10000;
      if(slot&&socket.readyState===WebSocket.OPEN&&clock.due(now))socket.send('[]');
    },1000);
    socket.onopen=()=>{if(ws===socket){clock.begin(performance.now());socket.send(JSON.stringify(profile));}};
    socket.onmessage=e=>{
      if(socket!==ws)return;
      overdue=false;lastReply=performance.now();
      const message=JSON.parse(e.data);
      if(message.id)warmingUntil=lastReply+30000;
      receive(message);
    };
    socket.onclose=async event=>{
      clearInterval(watchdog);
      if(ws!==socket)return;
      ws=null;clear();
      if(event.code===1006&&!profile[0]){
        try{
          const info=await fetch('/api/session',{signal:AbortSignal.timeout(4500)}).then(r=>r.json());
          if(!closed&&!paused&&!ws&&!info.active)return denied('请重新登录。',true);
        }catch{}
        if(closed||paused||ws)return;
      }
      if(event.code===4001)return denied('账号已在其他窗口使用或登录过期，请重新进入。',true);
      if(event.code===4004)return denied('请先设置通过审核的昵称。',true);
      if(event.code===4013)return denied('街区已满，请稍后再试。');
      if([4003,4029,1008].includes(event.code)){
        denied(event.code===4029?'验证次数过多，请稍后再试':event.code===4003?'邀请码无效，请重新扫码或输入六位数字':'角色状态异常，请重新进入');
        return;
      }
      status('连接中断 · 正在重连');retry=setTimeout(open,Math.min(15000,1000*2**attempt++)+Math.random()*500);
    };
  }
  function pause(){
    paused=true;clearTimeout(retry);clear();
    const socket=ws;ws=null;socket?.close();
  }
  function blocksWalk(from,to){
    if(social.rival(slot))return false;
    for(const {root,body} of parked.values()){
      const {x,y,z}=root.position;
      if(carBlocksWalk(from,to,x,y,z,root.rotation.y,body))return true;
    }
    for(const peer of peers.values()){
      const body=vehicleById.get(peer.driving),root=peer.rig?.root;
      if(body?.category!=='汽车'||!root?.visible||peer.racing)continue;
      const {x,y,z}=root.position;
      if(carBlocksWalk(from,to,x,y,z,root.rotation.y,body))return true;
    }
    return crowd.blocksWalk(from,to);
  }
  let helicopterNearby=false;
  function step(dt,now){
    together.resetPose();
    const {position:p,rotation:r}=player.root;
    if(ws?.readyState===WebSocket.OPEN&&slot&&clock.due(performance.now()))ws.send('[]');
    const seconds=time()/1000,climate=lifeWeather(roadWeather);
    climate.lights=roadLights??climate.lights;
    business.step(dt,now,climate,seconds);
    racing.step(now);
    life.tick(dt,now);
    if(!business.driving&&!rides.seat&&!social.frozen()&&ws?.readyState===WebSocket.OPEN&&slot&&now-lastSent>=66&&ws.bufferedAmount<1024){
      const pose=JSON.stringify([p.x,p.y,p.z,Math.atan2(Math.sin(r.y),Math.cos(r.y))].map(n=>Math.round(n*1000)/1000));
      if(pose!==lastPose||now-lastSent>1800){ws.send(pose);lastPose=pose;lastSent=now;}
    }
    let created=0;
    helicopterNearby=false;
    for(const peer of peers.values()){
      const {target,angle,outfit,face}=peer,d=p.distanceTo(target);
      if(peer.driving==='helicopter'&&d<120)helicopterNearby=true;
      if(peer.driver||d>100&&rides.seat?.driver!==peer.id){release(peer);continue;}
      if(!peer.rig){
        // Spread expensive clones across frames on a busy street.
        if(created>=3)continue;
        created++;
        if(peer.driving){
          let rider;
          if(isBike(peer.driving)){
            rider=createSeatedAvatar(peer.asset,peer.kind?'naiwa':'traveller');
            costume(peer.asset,rider.root,outfit,face,peer.bottom,peer.kind,peer.gender);
          }
          peer.rig=peerVehicle(peer.driving,rider,peer.paint);
          if(peer.driving!=='helicopter')peer.feedback=roadFeedback(peer.rig,peer.driving,true);
        }else peer.rig=createPedestrianRig(peer.asset,outfit,undefined,true);
        const root=peer.rig.root;
        if(peer.driving==='helicopter'){
          const rotor=root.getObjectByName('helicopter-main-rotor'),tail=root.getObjectByName('helicopter-tail-rotor');
          root.traverse(m=>{if(m.name==='helicopter-glass'||m.name==='helicopter-pilot-head')m.visible=true;});
          peer.rig.update=dt=>{rotor.rotation.y+=31*dt;tail.rotation.x-=145.7*dt;};
          root.rotation.x=root.rotation.z=0;
        }
        if(!peer.driving)costume(peer.asset,root,outfit,face,peer.bottom,peer.kind,peer.gender);
        scene.add(root);
        root.position.copy(target);root.rotation.y=angle;
      }
      const root=peer.rig.root;
      // Keep rivals visible at tagging range. Hide only tightly overlapping vehicles.
      const overlap=social.rival(peer.id)?.9:peer.driving==='helicopter'?7:1.1;
      root.visible=!(peer.driving&&(business.driving||rides.seat&&rides.seat.driver!==peer.id)&&d<overlap);
      before.copy(root.position);
      const snap=before.distanceToSquared(target)>64;
      if(snap)root.position.copy(target);
      else root.position.lerp(target,1-Math.exp(-dt*16));
      const previousYaw=root.rotation.y,delta=angle-previousYaw;
      root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*18));
      if(!snap)peer.rig.roll?.(before,previousYaw);
      const speed=before.distanceTo(root.position)/Math.max(dt,.001);
      if(peer.driving)peer.soundSpeed=snap?0:Math.min(50,speed);
      peer.elapsed=(peer.elapsed??0)+dt;
      if(d>24&&peer.elapsed<1/15)continue;
      peer.feedback?.update(Math.min(.15,peer.elapsed),peer.road,climate,seconds);
      if(peer.driving)peer.rig.update?.(Math.min(.15,peer.elapsed),speed>.08?Math.min(speed,3):0);
      else life.animate(peer,Math.min(.15,peer.elapsed),speed>.08?Math.min(speed,5):0);
      peer.elapsed=0;
    }
    rides.update();social.update();labels.update(now);mapSheet.update(now);book.update(now);
    together.frame();
    if(visible.size&&now-lastLabel>180){
      lastLabel=now;
      if(!visible.has(selected))selected=visible.keys().next().value;
      const d=p.distanceTo(visible.get(selected).target);
      friend.textContent=displayName(selected)+' · '+(d<1?'身旁':Math.round(d)+' 米')+'　看向同伴';
      next.hidden=peers.size<2;
    }
  }
  function changeLook(look){
    profile=[profile[0],...look];
    if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({look}));
  }
  open();
  return {step,blocksWalk,board,get boardLabel(){
    if(!boardKey||business.driving||rides.seat||player.life.falling)return '';
    return boardKey.startsWith('seat:')?'申请搭车':boardKey.startsWith('park:')?'重新上车':'上车驾驶';
  },changeLook,changeCampus:value=>send({campus:value}),sounds:{peers,business,time,sceneSpeaker},input(dt){
    together.resetPose();
    follow.steer(dt,!!document.querySelector('dialog[open]'));return input;
  },get trip(){return business.trip;},get driving(){return business.driving||!!rides.seat;},get passengerFlight(){return rides.seat?.vehicle==='helicopter';},
  get canBoardFlight(){return helicopterNearby||business.garage.includes('helicopter');},
  park:()=>send(rides.seat?{seat:{exit:true}}:{taxi:false}),streetTime:()=>time()/1000,pause,resume(){paused=false;open();},close(){
    life.dispose();
    together.dispose();
    closed=true;pause();business.dispose();racing.dispose();social.dispose();crowd.setPlan(null);labels.dispose();mapSheet.dispose();friend.onclick=next.onclick=null;
  }};
}
