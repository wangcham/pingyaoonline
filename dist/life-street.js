import {createPedestrianRig,pedestrianGeometry} from './street-character.js';
import {dressResident,residentBag} from './pedestrians.js';
import {activeAction,durations,nearbyActor,sceneCount,scenePosition} from './life-actions.js';
import {lifeOverlay} from './life-motion.js';

const options=[
  ['slow','慢走'],['crouch','蹲下'],['sit','坐下'],['lean','倚靠'],['stretch','伸懒腰'],['phone','看手机'],
  ['call','打电话'],['photo','拍照'],['point','指方向'],['watch','看表'],['umbrella','撑伞'],['','收起动作']
];
const scenes={
  chess:['柳根花园 · 围观象棋','向棋友招手','wave'],
  directions:['游客问路','指方向','point'],photo:['游客合影','一起拍照','photo'],
  chat:['街坊碰面','打个招呼','wave'],school:['结伴放学','挥手','wave'],
  tour:['平遥游览团','拍照留念','photo'],dance:['广场舞','跟着跳','dance'],
  rain:['游客冒雨赶路','撑伞','umbrella'],shade:['游客遮阳','撑伞','umbrella'],
  shelter:['候车棚下避雨','打个招呼','wave'],cool:['候车棚下纳凉','打个招呼','wave']
};
const empty=['',false,0,0];
export function sampleScene(e,now,index){
  const t=Math.max(0,(now-e.start)/1000),duration=(e.end-e.start)/1000;
  const {x,z}=scenePosition(e,now,index);
  if(e.kind==='chess'){
    const side=index===0?-1:index===1?1:0;
    const response=(now-e.replyAt)/1000;
    const greeting=!side&&response>=0&&response<3;
    const yaw=side?-side*Math.PI/2:greeting?e.facing*Math.min(1,response*3,(3-response)*3):0;
    // Actual paving is at .324 and the stools top out at .942. Keep the
    // original pieces fixed. Only the players' gaze and hands move.
    return {x,z,y:.324,yaw,speed:0,t,
      state:side?['sit',false,62,38]:greeting?['wave',false,0,0]:empty,
      age:greeting?response:t,board:side||!greeting?index+1:0};
  }
  const moving=e.length>4,span=e.length-3;
  let yaw=Math.atan2(e.dx,e.dz);
  if(!moving)yaw+=e.kind==='dance'?Math.PI/2:index?Math.PI:0;
  let action=({directions:index?'point':'talk',photo:index?'wave':'photo',chat:'talk',
    shelter:index?'watch':'talk',cool:index?'phone':'talk',
    school:index?'talk':'wave',tour:index?'look':'point',dance:'dance'})[e.kind]??'';
  let age=(t+(e.kind==='dance'?0:index*1.2))%((durations[action]||1)+1.4);
  const response=(now-e.replyAt)/1000;
  if(index===(e.replyIndex??0)&&response>=0&&response<3){
    const mix=Math.min(1,response*3,(3-response)*3);
    if(!moving)yaw+=Math.atan2(Math.sin(e.facing-yaw),Math.cos(e.facing-yaw))*mix;
    action='wave';age=response;
  }
  const state=activeAction([action,e.kind==='rain'||e.kind==='shade',0,0],age);
  return {x,z,yaw,speed:moving?span/duration:0,state,age,t};
}
export function lifeStreet({player,el,scene,asset,ground,notify,send,time,peers,disabled}){
  const menu=el('life-menu'),panel=el('life-sheet'),event=el('life-event'),sheet=el('emoji-picker');
  let last=empty.join('/'),lastRevision=0,next=0,current,announced,stamp=0,ready=false;
  const cast=[];
  const buttons=options.map(([action,title])=>{
    const button=document.createElement('button');
    button.textContent=title;
    button.onclick=()=>{
      sheet.close();
      if(!disabled())player.life.play(action);
    };
    return button;
  });
  menu.replaceChildren(...buttons);
  function nearby(at=time()){
    const {x,z}=player.root.position;
    return nearbyActor(current,at,x,z);
  }
  function refresh(){
    panel.hidden=disabled()||!ready;
    if(panel.hidden)return;
    buttons.forEach((b,i)=>{
      const [name,title]=options[i];
      const pressed=name==='slow'?player.life.slow:name==='umbrella'?player.life.shade:name&&name===player.life.name;
      b.setAttribute('aria-pressed',String(!!pressed));
      b.textContent=pressed&&name==='umbrella'?'收伞':pressed&&name==='slow'?'正常走':title;
    });
    event.hidden=!nearby();
    if(!event.hidden){
      const [what,response]=scenes[current.kind];
      event.textContent=what+' · '+response;
    }
  }
  el('emotes').addEventListener('click',refresh);
  event.onclick=()=>{
    sheet.close();
    const actor=nearby();
    if(disabled()||!actor)return;
    const action=scenes[current.kind][2];
    if(action==='umbrella'&&player.life.shade)return;
    const {x,z}=player.root.position;
    // Face the neighbour for a greeting and align with the dance group.
    // Leave the camera and the player's choice of pointing direction alone.
    const facing=action==='wave'?Math.atan2(actor.x-x,actor.z-z):
      action==='dance'?Math.atan2(current.dx,current.dz)+Math.PI/2:undefined;
    player.life.play(action,facing);
  };
  function receive([id,start,value]){
    const peer=peers.get(id);
    if(peer)peer.life=value[0]||value[1]?{start,value}:null;
  }
  function setScene(e){
    if(e&&current?.id===e.id){current=e;return;}
    current=e;
    for(const rig of cast)rig.root.visible=false;
    if(sheet.open)refresh();
  }
  function tick(dt,now){
    if(sheet.open)player.life.activity();
    if(disabled()){
      if(player.life.name||player.life.shade)player.life.reset();
    }
    if(ready&&now>=next){
      next=now+100;
      const value=player.life.network(),key=value.join('/');
      if(key!==last||value[0]&&lastRevision!==player.life.revision){
        send({life:value});last=key;lastRevision=player.life.revision;next=now+180;
      }
    }
    if(!current)return;
    const at=time();
    if(at>=current.end){setScene(null);return;}
    if(now-stamp<50)return;
    const elapsed=Math.min(.15,(now-stamp)/1000);
    stamp=now;
    const {x,z}=player.root.position;
    const visible=at>=current.start&&Math.hypot(current.x-x,current.z-z)<38;
    const [what]=scenes[current.kind],count=sceneCount(current.kind);
    const close=visible&&(sheet.open||announced!==current.id)&&!!nearby(at);
    const hideEvent=!close;
    if(sheet.open&&event.hidden!==hideEvent)refresh();
    if(close&&announced!==current.id&&!disabled()){
      announced=current.id;
      notify(what+' · 可在「动作」中参与');
    }
    if(visible&&cast.length<count){
      const rig=createPedestrianRig(asset,0);
      rig.skin=rig.root.getObjectByProperty('isSkinnedMesh',true);
      rig.base=asset.scene.getObjectByProperty('isSkinnedMesh',true).geometry;
      rig.overlay=lifeOverlay(rig.root);
      rig.root.name='街头活动行人';
      scene.add(rig.root);cast.push(rig);
    }
    for(let i=0;i<cast.length;i++){
      const rig=cast[i],root=rig.root;
      const entering=!root.visible||rig.eventId!==current.id;
      root.visible=visible&&i<count;
      if(!root.visible)continue;
      if(rig.eventId!==current.id){
        // Derive clothing from the event, not the first cast a client saw.
        rig.eventId=current.id;
        root.userData.gender=(current.id+i)%2+1;
        rig.overlay.restore();
        rig.overlay.apply(1,empty,0);
        if(current.kind==='chess'){
          // The resident wardrobe owns these buffers across all scenes.
          rig.skin.geometry=pedestrianGeometry(rig.base,[4,2,1][i]);
          dressResident(rig,i*5);
        }else{
          rig.skin.geometry=pedestrianGeometry(rig.base,(current.id+i)%6);
          root.userData.role=current.kind==='school'?'学生':'街坊';
        }
        residentBag(rig,root.userData.role,i);
      }
      const s=sampleScene(current,at,i);
      root.position.set(s.x,s.y??ground(s.x,s.z),s.z);
      root.rotation.y=s.yaw;
      root.scale.setScalar(current.kind==='school'?.91:1);
      rig.overlay.restore();
      rig.sampleAt(s.t,s.speed*s.t,s.speed);
      // A late observer sees the current pose immediately. In particular,
      // do not replay standing-to-sitting through an occupied stone stool.
      rig.overlay.apply(entering?1:elapsed,s.state,s.age,s.board);
    }
  }
  function animate(peer,dt,speed){
    const {rig,life}=peer;
    if(!life&&!rig.overlay){rig.update(dt,speed);return;}
    const age=life?Math.max(0,(time()-life.start)/1000):0;
    const blend=rig.overlay?dt:Math.max(dt,Math.min(1,age));
    rig.overlay??=lifeOverlay(rig.root);
    const state=life?activeAction(life.value,age):empty;
    const jump=state[0]==='jump'?age:undefined;
    rig.overlay.restore();
    rig.update(dt,speed,null,0,jump);
    rig.overlay.apply(blend,state,age);
    if(jump!==undefined)rig.root.getObjectByName('Hips').position.y+=Math.max(0,4.4*age-7*age*age);
  }
  function clear(){
    player.life.reset();last=empty.join('/');ready=false;next=0;
    setScene(null);announced=null;
  }
  function dispose(){
    el('emotes').removeEventListener('click',refresh);
    event.onclick=null;menu.replaceChildren();
    for(const {root} of cast){
      root.removeFromParent();
      root.traverse(o=>{
        if(o.isSkinnedMesh)o.skeleton.dispose();
        if(o.name==='路人接触阴影'){o.geometry.dispose();o.material.dispose();}
      });
    }
  }
  return {tick,setScene,animate,receive,clear,dispose,start(rows){ready=true;rows.forEach(receive);refresh();}};
}
