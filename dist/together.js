import {togetherKinds,movingTogether,togetherLimit} from './together-rules.js';
import {groupFrame,poseTogether,contactGap} from './together-pose.js';

function make(tag,text,cls=''){
  const e=document.createElement(tag);e.textContent=text;e.className=cls;return e;
}
function button(label,click,cls=''){
  const b=make('button',label,cls);b.onclick=click;return b;
}
export function togetherView({el,id,time,peers,player,follow,business,displayName,send,notify,camera,savePhoto}){
  const sheet=el('social'),box=make('section',''),sessions=new Map(),restore=[];
  el('social-games').before(box);
  let invite,mine,selected,version=0,autoTarget,leaving,shutter;
  const request=together=>send({together});
  const position=k=>k===id()?player.root.position:peers.get(k)?.target;
  const root=k=>k===id()?player.root:peers.get(k)?.rig?.root;
  const name=s=>togetherKinds[s.kind].name;
  function available(kind,target){
    if(kind==='meet')return true;
    if(kind==='convoy')return business.driving&&target.driving&&business.vehicle!=='helicopter'&&
      target.driving!=='helicopter'&&business.trip?.health!==0&&target.road?.health!==0;
    return !business.driving&&!target.driver&&!target.driving;
  }
  function canInvite(key){
    if(!peers.has(key))return false;
    return !mine||mine.ids[0]===id()&&togetherKinds[mine.kind].group&&
      mine.ids.length<togetherLimit&&!mine.ids.includes(key)&&available(mine.kind,peers.get(key));
  }
  function offer(key){
    selected=key;render();box.scrollIntoView({block:'nearest'});
  }
  // Refresh only an open picker when the online roster or seat state changes.
  function refreshOffer(unavailable){
    if(selected==null)return;
    if(unavailable||!canInvite(selected))selected=null;
    render();
  }
  function releaseFollow(){
    if(autoTarget&&follow.id===autoTarget)follow.stop();
    autoTarget=null;
  }
  function leave(){
    if(!mine||leaving===mine.id)return;
    leaving=mine.id;
    if(shutter)shutter.disabled=true;
    releaseFollow();
    request({exit:true,id:mine.id});
  }
  function render(){
    shutter=null;
    box.replaceChildren();
    if(invite){
      const {from,id:answer,point}=invite;
      const answerWith=accept=>{request({answer,accept});if(accept)sheet.close();};
      const p=player.root.position;
      const meters=point?' · 距此 '+Math.round(Math.hypot(point[0]-p.x,point[1]-p.y,point[2]-p.z))+' 米':'';
      box.append(make('h3',displayName(from)+' 邀请你'+name(invite)+meters),
        make('p',invite.kind==='photo'?'同意后，参与者可保存游戏画面到本机。':
          movingTogether(invite.kind)?'同意后会跟随同伴，手动移动可接管。':'邀请最长保留 15 秒，活动结束时自动失效。'),
        button('同意',()=>answerWith(true),'primary'),button('婉拒',()=>answerWith(false)));
    }
    if(mine){
      box.append(make('h3',name(mine)+' · '+mine.ids.map(displayName).join('、')));
      if(mine.kind==='photo'){
        const photo=mine;
        shutter=button('保存合影',()=>{
          if(mine!==photo||leaving===photo.id||time()>=photo.until)return notify('合影已结束');
          if(shutter.disabled)return notify('请稍等同伴站好');
          const points=photo.ids.map(position);
          if(points.some(p=>!p))return notify('同伴已离开');
          savePhoto(points,photo.yaw??groupFrame(...points).yaw);sheet.close();
        },'gold');
        shutter.disabled=true;
        box.append(make('p','参与者可保存合影到本机。移动可退出，发起人可继续邀请身边的同伴。'),shutter);
      }
      box.append(button('结束同行',leave));
    }
    const target=peers.get(selected);
    if(!target||!canInvite(selected))return;
    const choices=make('div','','actions');
    for(const [kind,rule] of Object.entries(togetherKinds)){
      if(mine&&mine.kind!==kind||!available(kind,target))continue;
      const label=kind==='meet'&&mine?'加入集合':rule.name;
      choices.append(button(label,()=>request({ask:target.id,kind})));
    }
    box.append(make('h3','邀请 '+displayName(target.id)),choices,
      make('p','握手、击掌和拥抱请靠近到一步以内。合影、车队和集合可由发起人继续邀请，最多 '+togetherLimit+' 人。'),
      button('收起',()=>{selected=null;render();}));
  }
  function sync(){
    const prev=mine,now=time();
    mine=[...sessions.values()].find(s=>s.until>now&&s.ids.includes(id()));
    if(prev?.id!==mine?.id){releaseFollow();leaving=null;}
    if(mine&&prev?.id!==mine.id){
      selected=null;
      if(mine.kind!=='meet'){follow.stop();player.life?.play('');}
      if(mine.kind==='photo')player.setFirstPerson?.(false);
      notify(name(mine)+' · 点「互动」可退出');
    }
    // Do not re-engage steering while a manual takeover is in flight.
    // Another team's update or a convoy reshuffle may arrive before exit.
    if(autoTarget&&follow.id!==autoTarget)leave();
    if(mine&&leaving!==mine.id&&movingTogether(mine.kind)){
      const n=mine.ids.indexOf(id()),leader=mine.ids[n-1];
      if(leader&&leader!==autoTarget){
        autoTarget=leader;
        follow.start(leader,mine.kind==='walk');
      }
    }
    if(mine!==prev){version++;render();}
  }
  function receive(data){
    if(data.gatherings){
      sessions.clear();for(const s of data.gatherings)sessions.set(s.id,s);sync();
    }
    if('togetherAsk' in data){
      invite=data.togetherAsk;render();
      if(invite)notify(displayName(invite.from)+' 邀请你'+name(invite)+'，点「互动」确认');
    }
    if(data.together){sessions.set(data.together.id,data.together);sync();}
    if(data.togetherEnd){sessions.delete(data.togetherEnd);sync();}
  }
  function resetPose(){
    for(const undo of restore)undo();
    restore.length=0;
  }
  function frame(){
    const now=time();
    if(invite&&now>=invite.until){invite=null;render();}
    if(mine&&now>=mine.until){sessions.delete(mine.id);sync();}
    if(autoTarget&&follow.id!==autoTarget)leave();
    for(const s of sessions.values()){
      if(now<s.start||now>=s.until||movingTogether(s.kind)||s.kind==='meet')continue;
      const a=position(s.ids[0]),b=position(s.ids[1]);
      if(!a||!b||player.root.position.distanceToSquared(a)>55**2)continue;
      const {x,z,yaw:pairYaw}=groupFrame(a,b),yaw=s.yaw??pairYaw;
      const contact=['shake','five','hug'].includes(s.kind);
      const before=restore.length;
      for(const [index,key] of s.ids.entries()){
        const avatar=root(key);
        if(!avatar||!avatar.visible||peers.get(key)?.driving)continue;
        const angle=contact?yaw+(index?-1:1)*Math.PI/2:yaw;
        const gap=contactGap(s.kind);
        const point=contact?{x:x-Math.sin(angle)*gap,y:(a.y+b.y)/2,z:z-Math.cos(angle)*gap}:null;
        const undo=poseTogether(avatar,s.kind,(now-s.start)/1000,(s.until-now)/1000,angle,point);
        if(undo)restore.push(undo);
      }
      if(s===mine&&shutter)
        shutter.disabled=leaving===s.id||now-s.start<500||restore.length-before!==s.ids.length;
    }
  }
  function line(){
    if(!mine)return '';
    if(mine.kind==='meet'){
      const [x,y,z]=mine.point,p=player.root.position,d=Math.hypot(p.x-x,p.y-y,p.z-z);
      if(d<=5)return '集合点 · 已到达';
      const height=Math.abs(p.y-y)>5?(p.y>y?'下方':'高处'):'';
      if(height&&Math.hypot(p.x-x,p.z-z)<=5)return '集合点 · '+height+' '+Math.round(Math.abs(p.y-y))+' 米';
      const a=Math.atan2(camera.matrixWorld.elements[8],camera.matrixWorld.elements[10])-Math.atan2(p.x-x,p.z-z);
      return '集合点 · '+'↑↗→↘↓↙←↖'[(Math.round(a*4/Math.PI)+8)%8]+' '+Math.round(d)+' 米'+(height?' · '+height:'');
    }
    return name(mine)+' · '+(mine.kind==='photo'?'点此保存':mine.ids.length+' 人');
  }
  function clear(){
    resetPose();releaseFollow();sessions.clear();invite=selected=mine=leaving=shutter=null;box.replaceChildren();version++;
  }
  return {offer,refreshOffer,receive,frame,resetPose,line,clear,get pending(){return !!invite;},get version(){return version;},
    get posing(){return !!mine&&!movingTogether(mine.kind)&&mine.kind!=='meet';},
    meeting(){return mine?.point?{x:mine.point[0],y:mine.point[1],z:mine.point[2]}:null;},
    canInvite,
    dispose(){clear();box.remove();}};
}
