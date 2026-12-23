import {createSeatedAvatar} from './seated-avatar.js';
import {garage,isBike,peerVehicle} from './garage.js';
import {roomTime} from './room-time.js';
import {raceUI} from './race-ui.js';
import {createStreetMap} from './online-map.js';
import {createMeetup} from './meetup.js';
import * as T from 'three';
import {createPedestrianRig} from './street-character.js';
import {costume} from './costume.js';
import {playerName,faces,genders} from './profiles.js';

function playerTag(name,face,gender){
  const canvas=document.createElement('canvas');
  canvas.width=300;canvas.height=76;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#124839';ctx.beginPath();ctx.roundRect(6,4,288,68,34);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='bold 33px system-ui';ctx.textAlign='center';
  ctx.fillText(faces[face][1]+' '+name+(gender?' · '+genders[gender]:''),150,49,271);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,fog:false}));
  sprite.position.y=2.04;
  return sprite;
}
function release(peer){
  const rig=peer.rig;
  if(!rig)return;
  rig.root.removeFromParent();
  peer.tag.material.map.dispose();peer.tag.material.dispose();
  peer.tag.removeFromParent();
  rig.dispose?.();
  if(!peer.driving)rig.root.traverse(m=>{
    if(m.isSkinnedMesh&&!m.parent.isSkinnedMesh){m.skeleton.dispose();m.material.dispose();}
    if(m.name==='路人接触阴影'){m.geometry.dispose();m.material.dispose();}
  });
  peer.rig=peer.tag=null;
}

export function connectStreet({scene,asset,naiwa,player,notify,el,onSlot,onWorld,onCorrection,denied,profile,camera,ground,reset,crowd,controls,spawn,touch,connected,mapFeatures}){
  const peers=new Map(),before=new T.Vector3(),friend=el('friend');
  let ws,slot,selected,retry,paused=false,closed=false,lastSent=-Infinity,lastPose='',lastLabel=-Infinity;
  const clock=roomTime();
  const send=data=>{if(ws?.readyState===WebSocket.OPEN&&slot)ws.send(JSON.stringify(data));};
  const bikeRider=()=>createSeatedAvatar(player.isNaiwa?naiwa:asset,player.avatarId,player.ridingSkin());
  const drawStreets=createStreetMap(mapFeatures);
  const business=garage({el,scene,player,bikeRider,ground,camera,controls,reset,spawn,touch,notify,send,drawStreets});
  let lastReply=0,attempt=0;
  let ownName='';
  const displayName=id=>(id===slot?ownName:peers.get(id)?.nickname)||playerName(id);
  const racing=raceUI({el,send,reset,notify,player,camera,peers,displayName,drawStreets,
    id:()=>slot,driving:()=>business.driving,time:()=>clock.at(performance.now())});
  const status=text=>el('online').textContent=text;
  const refresh=()=>{
    status(displayName(slot)+' · '+(peers.size+1)+' 人在线');
    friend.hidden=!peers.size;
    if(!peers.has(selected))selected=peers.keys().next().value;
    lastLabel=-Infinity;
  };
  function point(){
    const peer=peers.get(selected);
    if(!peer)return;
    player.facePoint(peer.target);
    // Turn a little to the side up close, so the two silhouettes stay apart.
    const d=player.root.position.distanceTo(peer.target);
    if(d<7)player.orbitBy(Math.min(.9,1.3/Math.max(.5,d))/.003,0);
  }
  const meetup=createMeetup({el,player,scene,ground,camera,peers,reset,notify,displayName,drawStreets,
    goal:()=>business.goal,clock:()=>clock.at(performance.now()),
    focus(id){selected=id;lastLabel=-Infinity;point();},
    send
  });
  friend.onclick=point;
  const next=el('next');
  next.onclick=()=>{
    const ids=[...peers.keys()];
    selected=ids[(ids.indexOf(selected)+1)%ids.length];
    lastLabel=-Infinity;point();
  };
  function clear(){
    racing.clear();
    for(const peer of peers.values())release(peer);
    business.clear();connected(false);meetup.clear();peers.clear();selected=slot=null;friend.hidden=next.hidden=true;
  }
  function add([id,outfit,face,x,y,z,angle,bottom=0,kind=0,gender=0,driving=false,nickname='']){
    if(id===slot){ownName=nickname;return;}
    const peer={id,nickname,outfit,face,bottom,kind,gender,target:new T.Vector3(x,y,z),angle,asset:kind?naiwa:asset};
    if(driving&&driving!=='helicopter')peer.target.y=ground(x,z);
    peer.driving=driving;peers.set(id,peer);
  }
  function receive(data){
    if(data.race||data.raceError){racing.receive(data);return;}
    if(data.trip?.race)racing.speed(data.trip.speed);
    if(!slot&&!data.id)return;
    if(data.world){onWorld(data.world);return;}
    if(data.correction){onCorrection(data.correction);lastPose='';return;}
    if(data.community||data.city||data.wallet){
      meetup.receive(data);
      if(!data.id&&!data.wallet)return;
    }
    if(data.wallet||data.error||'trip' in data){
      business.receive(data);
      if(el('meet').open&&(data.error||data.receipt)&&!data.community)
        el('social-result').textContent=data.error??(data.receipt.reason+' +'+data.receipt.delta+' 金币');
      if(!data.id)return;
    }
    if(Number.isFinite(data.clock)){
      clock.receive(data.clock,performance.now());
      if(!data.id)return;
    }
    if(data.plan){
      crowd.setPlan(data.plan);
      if(!data.id)return;
    }
    if(data.id){
      attempt=0;slot=data.id;onSlot(data.slot??slot,data.resume);
      if(data.resume?.trip)business.receive({trip:data.resume.trip});
      el('neighbours').hidden=!data.city;
      if(data.city)send({world:true});
      else{
        // A preview server started before the upgrade has no world channel.
        const previous=ws;
        fetch('/api/environment').then(r=>r.json()).then(report=>{
          if(ws===previous)onWorld({...report,at:clock.at(performance.now())});
        }).catch(()=>{});
      }
      lastSent=-Infinity;lastPose='';
      data.players.forEach(add);meetup.start(slot,data.games);refresh();connected(true);return;
    }
    if(data.games||data.signal||data.wait){meetup.receive(data);return;}
    if(data.look){
      const [id,outfit,face,bottom,kind,gender]=data.look,peer=peers.get(id);
      if(!peer)return;
      release(peer);
      add([id,outfit,face,...peer.target.toArray(),peer.angle,bottom,kind,gender,peer.driving,peer.nickname]);
      return;
    }
    if(data.joined){
      add(data.joined);notify(displayName(data.joined[0])+' 已上线');refresh();return;
    }
    if(data.left){
      const peer=peers.get(data.left);
      if(peer){release(peer);peers.delete(data.left);meetup.leave(data.left);notify((peer.nickname||playerName(data.left))+' 已离开');refresh();}
      return;
    }
    for(const [id,x,y,z,angle,driving] of data.moves){
      const peer=peers.get(id);
      if(peer){
        if(peer.driving!==driving){release(peer);peer.driving=driving;}
        peer.target.set(x,driving&&driving!=='helicopter'?ground(x,z):y,z);peer.angle=angle;}
    }
  }
  function open(){
    if(closed||paused||ws)return;
    clearTimeout(retry);status('正在连接…');
    const socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/live');
    ws=socket;lastReply=performance.now();
    const watchdog=setInterval(()=>{
      if(performance.now()-lastReply>10000){
        clearInterval(watchdog);
        if(socket===ws){ws=null;clear();socket.close();retry=setTimeout(open,1500);}
      }
    },1000);
    socket.onopen=()=>{if(ws===socket){clock.begin(performance.now());socket.send(JSON.stringify(profile));}};
    socket.onmessage=e=>{if(socket===ws){lastReply=performance.now();receive(JSON.parse(e.data));}};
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
  function step(dt,now){
    const {position:p,rotation:r}=player.root;
    if(ws?.readyState===WebSocket.OPEN&&slot&&clock.due(performance.now()))ws.send('[]');
    business.step(dt,now);
    racing.step(now);
    if(!business.driving&&ws?.readyState===WebSocket.OPEN&&slot&&now-lastSent>=66&&ws.bufferedAmount<1024){
      const pose=JSON.stringify([p.x,p.y,p.z,Math.atan2(Math.sin(r.y),Math.cos(r.y))].map(n=>Math.round(n*1000)/1000));
      if(pose!==lastPose||now-lastSent>1800){ws.send(pose);lastPose=pose;lastSent=now;}
    }
    let created=0;
    for(const peer of peers.values()){
      const {target,angle,id,outfit,face,gender}=peer,d=p.distanceTo(target);
      if(d>100){release(peer);continue;}
      if(!peer.rig){
        // Spread expensive clones across frames on a busy street.
        if(created>=3)continue;
        created++;
        if(peer.driving){
          let rider;
          if(isBike(peer.driving)){
            rider=createSeatedAvatar(peer.asset,peer.kind?'naiwa':'traveller');
            costume(peer.asset,rider.root,outfit,face,peer.bottom,peer.kind);
          }
          peer.rig=peerVehicle(peer.driving,rider);
        }else peer.rig=createPedestrianRig(peer.asset,outfit,undefined,true);
        const root=peer.rig.root;
        if(peer.driving==='helicopter'){
          const rotor=root.getObjectByName('helicopter-main-rotor'),tail=root.getObjectByName('helicopter-tail-rotor');
          root.traverse(m=>{if(m.name==='helicopter-glass'||m.name==='helicopter-pilot-head')m.visible=true;});
          peer.rig.update=dt=>{rotor.rotation.y+=31*dt;tail.rotation.x-=145.7*dt;};
          root.rotation.x=root.rotation.z=0;
        }
        if(!peer.driving)costume(peer.asset,root,outfit,face,peer.bottom,peer.kind);
        peer.tag=playerTag(displayName(id),face,gender);
        if(peer.driving==='helicopter')peer.tag.position.y=3.9;
        else if(isBike(peer.driving))peer.tag.position.y=2.34;
        root.add(peer.tag);scene.add(root);
        root.position.copy(target);root.rotation.y=angle;
      }
      const root=peer.rig.root;
      // Shared pickup and drop-off zones must never obscure the local driver.
      root.visible=!(business.driving&&peer.driving&&d<(peer.driving==='helicopter'?7:3.5));
      before.copy(root.position);
      if(before.distanceToSquared(target)>64)root.position.copy(target);
      else root.position.lerp(target,1-Math.exp(-dt*16));
      const delta=angle-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*18));
      const speed=before.distanceTo(root.position)/Math.max(dt,.001);
      peer.elapsed=(peer.elapsed??0)+dt;
      if(d>24&&peer.elapsed<1/15)continue;
      peer.rig.update?.(Math.min(.15,peer.elapsed),speed>.08?Math.min(speed,3):0);
      peer.elapsed=0;
      const depth=camera.position.distanceTo(root.position);
      const size=Math.min(5,Math.max(.58,depth*.19));
      peer.tag.scale.set(size,size*.253,1);
    }
    meetup.update(now);
    if(peers.size&&now-lastLabel>180){
      lastLabel=now;
      const d=p.distanceTo(peers.get(selected).target);
      friend.textContent=displayName(selected)+' · '+(d<1?'身旁':Math.round(d)+' 米')+'　看向同伴';
      next.hidden=peers.size<2;
    }
  }
  function changeLook(look){
    profile=[profile[0],...look];
    if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({look}));
  }
  open();
  return {step,changeLook,get driving(){return business.driving;},park:()=>send({taxi:false}),streetTime:()=>clock.at(performance.now())/1000,pause,resume(){paused=false;open();},close(){
    closed=true;pause();business.dispose();racing.dispose();crowd.setPlan(null);meetup.dispose();friend.onclick=next.onclick=null;
  }};
}
