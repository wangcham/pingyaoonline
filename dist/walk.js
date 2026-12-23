import * as T from 'three';
import {citySurfaceRoads,cityExperienceBounds} from './city-extension.js';
import {segments,projectOnSegment,makeGrid} from './geography.js';
import {createStreetPlayer,loadStreetAvatar,loadStreetModel} from './street-character.js';
import {createSharedCrowd} from './shared-crowd.js';
import {adaptiveRenderScale} from './render-stability.js';
import {streamCity} from './mobile-tiles.js';
import {avatars,genders,original,shirts,bottoms,faces,spawnPoint,validProfile} from './profiles.js';
import {costume} from './costume.js';

const el=id=>document.getElementById(id);
const world=el('world'),scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.13,74);
const touch=matchMedia('(pointer:coarse)').matches;
const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'low-power'});
world.append(renderer.domElement);
const ratio=Math.min(devicePixelRatio,touch?1.15:1.4);
renderer.setPixelRatio(ratio);
let far=70,slow=0,fast=0;
const adjust=adaptiveRenderScale(ratio,r=>renderer.setPixelRatio(r),{minimumRatio:.65});
function quality(ms){
  if(ms>1000)return;
  adjust(ms);
  slow=ms>38?slow+1:0;fast=ms<24?fast+1:0;
  const next=slow>=6?Math.max(38,far-6):fast>=100?Math.min(70,far+4):far;
  if(next===far)return;
  slow=fast=0;far=next;
  camera.far=far+4;camera.updateProjectionMatrix();
  scene.fog.near=far*.45;scene.fog.far=far;
}
const light=new T.DirectionalLight(0xfff0cc,2);
light.position.set(-6,10,-4);
scene.add(light,new T.HemisphereLight(0xfffaff,0xffe0bd,1.84));
scene.fog=new T.Fog(0xd0e5eb,32,70);
scene.background=new T.Color(0xd0e5eb);
const base=new T.Mesh(new T.PlaneGeometry(30000,24000),new T.MeshLambertMaterial({color:0x609451}));
base.rotation.x=-Math.PI/2;base.position.y=-.04;scene.add(base);
function resize(){
  const w=world.clientWidth,h=Math.max(1,world.clientHeight);
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?68:55;camera.updateProjectionMatrix();
}
resize();window.addEventListener('resize',resize);
let toastTimer;
function notify(message){
  clearTimeout(toastTimer);
  el('toast').textContent=message;el('toast').hidden=!message;
  toastTimer=setTimeout(()=>el('toast').hidden=true,3000);
}
const city=streamCity(scene,message=>{if(message)notify(message);});
const [asset,naiwa]=await Promise.all([loadStreetAvatar(),loadStreetModel({file:'naiwa-mobile.glb'}),city.load(0,0)]);
const {ground,blocked,pavement}=city;
const player=createStreetPlayer(scene,ground,{traveller:asset,naiwa},blocked,pavement);
player.setAvatar('naiwa');
const [west,north,east,south]=cityExperienceBounds;
const min=new T.Vector3(west,0,north),max=new T.Vector3(east,0,south);
const keys=new Set(),stickKeys=new Set(),controls={has:k=>keys.has(k)||stickKeys.has(k)};
let connected=false,entered=false,session=null,slot=1,editing=null;
function spawn(){
  city.revealHome();
  const [x,z]=spawnPoint(slot);
  player.root.visible=true;
  if(!player.teleport([x,0,z],[x+6,0,z+3],true))throw new Error('出生点不可用');
  player.update(0,keys,camera,min,max);
}
spawn();
let outfit=original,face=0,bottom=original,kind=1,gender=0,zoomed=false,spin=0,chosenAsset=naiwa;
const invite=el('invite');
const fromLink=location.hash.slice(1);
if(/^\d{6}$/.test(fromLink))invite.value=fromLink;
const normalNote=el('note').textContent;
const storageKey='pingyao.walk.look.v1';
const currentLook=()=>[outfit,face,bottom,kind,gender];
function offerSavedLook(saved){
  if(!Array.isArray(saved)||saved.length!==5||!validProfile(...saved))return;
  el('restore').hidden=false;
  el('restore').onclick=()=>{
    [outfit,face,bottom,,gender]=saved;
    changeKind(saved[3]);
  };
}
function saveLook(){
  const look=currentLook();
  offerSavedLook(look);
  try{localStorage.setItem(storageKey,JSON.stringify(look));}catch{}
}
const studio=new T.Scene();
studio.background=new T.Color(0xd2e4dc);
studio.add(light.clone(),new T.HemisphereLight(0xfffaff,0xffe0bd,1.84));
function showLook(){
  costume(chosenAsset,player.root,outfit,face,bottom,kind);
  for(const [id,selected] of Object.entries({avatars:kind,genders:gender,shirts:outfit,bottoms:bottom,faces:face})){
    [...el(id).children].forEach((button,i)=>button.setAttribute('aria-pressed',String(i===selected)));
  }
  el('look').textContent=outfit===original&&bottom===original?avatars[kind]+'原装 · '+faces[face][0]:[shirts[outfit][0],bottoms[bottom][0],faces[face][0]].join(' · ');
  el('zoom').textContent=zoomed?'看全身':'看表情';
  preview();
}
function changeKind(index){
  player.setAvatar(index?'naiwa':'traveller');
  chosenAsset=index?naiwa:asset;kind=index;spin=0;zoomed=false;
  if(!editing)spawn();
  else revealAvatar();
  showLook();
}
genders.forEach((label,i)=>{
  const button=document.createElement('button');
  button.textContent=label;button.onclick=()=>{gender=i;showLook();};
  el('genders').append(button);
});
avatars.forEach((label,i)=>{
  const button=document.createElement('button');
  button.textContent=label;button.onclick=()=>changeKind(i);el('avatars').append(button);
});
function choose(id,items,select){
  items.forEach(([label,value],index)=>{
    const button=document.createElement('button'),chip=document.createElement('b');
    button.title=label;button.setAttribute('aria-label',label);
    if(id==='faces')chip.textContent=value;
    else if(index===original){chip.textContent='原';chip.className='native';}
    else if(id==='bottoms'&&index===7)chip.style.background='repeating-linear-gradient(100deg,'+value+' 0 4px,#b5719c 4px 7px)';
    else if(id==='shirts'&&index===7){chip.style.background=value;chip.className='bow';chip.textContent='⋈';}
    else if(id==='shirts'&&index===4)chip.style.background='repeating-linear-gradient('+value+' 0 5px,#fff5dd 5px 9px)';
    else if(id==='shirts'&&index===5)chip.style.background='linear-gradient(90deg,#26684d 22%,#fff0d4 22% 78%,#26684d 78%)';
    else if(id==='bottoms'&&index===4)chip.style.background='linear-gradient(100deg,'+value+' 60%,#fff5dd 60% 72%,'+value+' 72%)';
    else chip.style.background=value;
    button.append(chip);el(id).append(button);
    button.onclick=()=>{select(index);zoomed=id==='faces';spin=0;showLook();};
  });
}
choose('shirts',shirts,index=>outfit=index);
choose('bottoms',bottoms,index=>bottom=index);
choose('faces',faces,index=>face=index);
el('shuffle').onclick=()=>{
  outfit=(outfit+1+Math.floor(Math.random()*(shirts.length-1)))%shirts.length;
  bottom=(bottom+1+Math.floor(Math.random()*(bottoms.length-1)))%bottoms.length;
  spin=0;zoomed=false;showLook();
};
el('zoom').onclick=()=>{zoomed=!zoomed;spin=0;showLook();};
function preview(){
  const {x,y,z}=player.root.position,r=player.root.rotation.y+spin;
  const w=world.clientWidth,h=world.clientHeight,box=el('intro').firstElementChild.getBoundingClientRect();
  const wide=matchMedia('(min-width:760px),(orientation:landscape)').matches;
  const areaHeight=wide?h:Math.max(1,box.top),areaWidth=wide?w-box.right:w;
  const height=zoomed?.82:2.08;
  const focus=zoomed?1.47:.9;
  camera.fov=36;
  const distance=Math.max(height*h/areaHeight,(zoomed?.65:1.12)*h/areaWidth)/(2*Math.tan(Math.PI/10));
  camera.position.set(x+Math.sin(r)*distance,y+focus+.08,z+Math.cos(r)*distance);
  camera.lookAt(x,y+focus,z);
  camera.setViewOffset(w,h,wide?-box.right/2:0,wide?0:(h-areaHeight)/2,w,h);
  if(editing){
    studio.add(player.root);
    try{renderer.render(studio,camera);}finally{scene.add(player.root);}
  }else renderer.render(scene,camera);
}
try{offerSavedLook(JSON.parse(localStorage.getItem(storageKey)));}catch{}
showLook();
const roads=makeGrid(72);
for(const [,,name,points] of citySurfaceRoads)if(name)for(const line of segments(points)){
  const {start:[x,z],end:[a,b]}=line;
  roads.add({line,name},Math.min(x,a)-45,Math.min(z,b)-45,Math.max(x,a)+45,Math.max(z,b)+45);
}
function streetAt({x,z}){
  let distance=45,label='平遥街巷';
  for(const item of roads.at(x,z)){
    const d=projectOnSegment([x,z],item.line).distance;
    if(d<distance){label=item.name;distance=d;}
  }
  return label;
}
const crowd=createSharedCrowd({scene,camera,roads:citySurfaceRoads,asset,ground,blocked});
const pad=el('pad'),canvas=renderer.domElement;
let drag,stick;
function moveStick(e){
  if(e.pointerId!==stick)return;
  const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2;
  const d=Math.hypot(x,z),scale=Math.min(1,34/(d||1));
  pad.firstElementChild.style.transform='translate('+x*scale+'px,'+z*scale+'px)';
  stickKeys.clear();
  if(d<8)return;
  if(Math.abs(x)>d*.38)stickKeys.add(x>0?'KeyD':'KeyA');
  if(Math.abs(z)>d*.38)stickKeys.add(z>0?'KeyS':'KeyW');
  if(d>45)stickKeys.add('ShiftLeft');
}
function resetStick(){stickKeys.clear();stick=null;pad.firstElementChild.style.transform='';}
function reset(){resetStick();drag=null;keys.clear();}
pad.onpointerdown=e=>{if(stick!=null)return;stick=e.pointerId;pad.setPointerCapture(stick);moveStick(e);};
pad.onpointermove=moveStick;
pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=e=>{if(e.pointerId===stick)resetStick();};
canvas.onpointerdown=e=>{
  if(drag)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return;
  if(!entered||editing){spin+=(e.clientX-drag.x)*.014;drag.x=e.clientX;preview();return;}
  player.orbitBy((e.clientX-drag.x)*1.6,(e.clientY-drag.y)*1.4);
  drag.x=e.clientX;drag.y=e.clientY;
};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{if(e.pointerId===drag?.id)drag=null;};
el('jump').onpointerdown=()=>player.jump();
for(const [id,key] of [['ascend','Space'],['descend','KeyQ']]){
  const button=el(id);
  button.onpointerdown=e=>{
    e.preventDefault();button.setPointerCapture(e.pointerId);keys.add(key);
  };
  button.onlostpointercapture=button.onpointercancel=button.onpointerup=()=>keys.delete(key);
}
window.onkeydown=e=>{
  if(!entered||!connected||el('dealer').open||el('orders').open||el('market').open||el('meet').open)return;
  if(!el('flight').hidden){
    if(e.code==='KeyC'){if(!e.repeat)el('flight-view').click();return;}
    if(e.code==='Space')e.preventDefault();
  }
  if(!editing&&e.code==='KeyV'){if(!e.repeat&&!el('visit').hidden)el('visit').click();return;}
  if(!editing&&e.code==='KeyR'){if(!e.repeat&&!el('ride').hidden)el('ride').click();return;}
  if(!editing&&e.code==='KeyJ'){e.preventDefault();el('wallet').click();return;}
  if(!editing&&e.code==='KeyF'){e.preventDefault();if(!e.repeat)el('taxi').click();return;}
  if(editing){if(e.code==='Escape')el('cancel').click();return;}
  if(e.code==='Escape')return exit();
  if(e.code==='Space'&&!session?.driving){e.preventDefault();if(!e.repeat)player.jump();}
  keys.add(e.code);
};
window.onkeyup=e=>keys.delete(e.code);
window.onblur=reset;
let last=0,stamp=0,tipTimer;
function displayCloset(active){
  reset();
  el('intro').hidden=!active;el('hud').hidden=active;
  el('intro').classList.toggle('editing',active);
  el('edit-actions').hidden=!active;
  el('note').textContent=active?'拖动角色转身，换好后点「穿上这套」。':normalNote;
  spin=0;zoomed=false;
}
function revealAvatar(){
  const skin=player.ridingSkin();
  skin.traverseAncestors(node=>{node.visible=true;});
}
el('closet').onclick=()=>{
  editing={look:currentLook(),model:chosenAsset};
  displayCloset(true);
  revealAvatar();
  showLook();
};
function finishLook(accept){
  if(!editing)return;
  if(accept){
    saveLook();session?.changeLook(currentLook());
  }else{
    [outfit,face,bottom,kind,gender]=editing.look;
    chosenAsset=editing.model;
    player.setAvatar(kind?'naiwa':'traveller');
    costume(chosenAsset,player.root,...currentLook());
  }
  editing=null;displayCloset(false);camera.clearViewOffset();resize();last=performance.now();
}
el('wear').onclick=()=>finishLook(true);
el('cancel').onclick=()=>finishLook(false);
function exit(){
  connected=false;
  el('meet').close();el('market').close();el('reconnect').close();
  if(editing)finishLook(false);
  entered=false;reset();session?.close();session=null;slot=1;
  el('note').className='';el('note').textContent=normalNote;
  el('intro').hidden=false;el('hud').hidden=true;el('friend').hidden=true;
  el('toast').hidden=true;spawn();spin=0;zoomed=false;showLook();
}
el('exit').onclick=exit;
el('quit').onclick=exit;
el('home').onclick=()=>{
  if(session?.driving)return session.park();
  reset();spawn();notify('已回到平遥二中');
};
let account;
async function request(data){
  const response=await fetch('/api/session',data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{});
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'访问失败');
  account=result;
  el('account').hidden=!account.production;
  el('invite-box').hidden=account.production;
  el('login-form').hidden=!!account.user;
  el('logged').hidden=!account.user;
  el('account-name').textContent=account.user||'';
  el('start').textContent=account.production&&!account.user?'登录并进入':'加入街区';
  if(account.user)el('password').value='';
  if(!entered)preview();
}
function denied(message,refresh=false){
  exit();el('note').className='error';el('note').textContent=message;
  if(refresh)request().catch(()=>location.reload());
}
function connection(ready){
  connected=ready;reset();
  if(ready||!entered)el('reconnect').close();
  else if(!el('reconnect').open)el('reconnect').showModal();
}
async function enter(action){
  if(entered||el('start').disabled)return;
  const code=account.production?'':invite.value;
  el('start').disabled=el('register').disabled=true;
  try{
    if(!account.production)await request({action:'guest',code});
    else if(!account.user)await request({action,name:el('username').value.trim().toLowerCase(),password:el('password').value});
    const profile=[code,...currentLook()];
    const module=await import('./online.js');
    reset();camera.clearViewOffset();resize();spawn();
    entered=true;el('intro').hidden=true;el('hud').hidden=false;connection(false);
    el('online').textContent='正在连接…';
    el('tip').textContent=touch?'左手移动 · 右手转向 · 点限时送货赚金币':'R 骑车 · V 平中车行 · F 送货 · J 资产';
    el('tip').hidden=false;clearTimeout(tipTimer);tipTimer=setTimeout(()=>el('tip').hidden=true,6000);
    last=performance.now();
    session=module.connectStreet({scene,asset,naiwa,player,notify,el,profile,denied,camera,reset,ground,crowd,
      controls,spawn,touch,connected:connection,
      onSlot:spawnSlot=>{if(!editing)saveLook();slot=spawnSlot;reset();spawn();if(editing)preview();}});
  }catch(error){denied(error.message||'加载街区失败，请检查连接后再试。');}
  finally{el('start').disabled=el('register').disabled=false;}
}
function frame(now){
  if(document.hidden)return;
  if(!entered||!connected||now-last<14)return;
  const elapsed=now-last,dt=Math.min(.12,Math.max(0,elapsed/1000));
  last=now;
  if(editing){session?.step(dt,now);return;}
  quality(elapsed);
  if(!session.driving)player.update(dt,controls,camera,min,max);
  const flying=!el('flight').hidden;
  const range=flying?Math.max(75,far):far;
  if(camera.far!==range+4){
    camera.far=range+4;camera.updateProjectionMatrix();
    scene.fog.near=range*.45;scene.fog.far=range;
  }
  city.update(player.root.position,now,range);
  session?.step(dt,now);
  if(now-stamp>400){stamp=now;el('road').textContent=streetAt(player.root.position);}
  crowd.update(player.root.position,session?.streetTime()??now/1000);
  renderer.render(scene,camera);
}
document.addEventListener('visibilitychange',()=>{
  reset();last=performance.now();
  if(document.hidden)session?.pause();else session?.resume();
});
window.addEventListener('pagehide',()=>session?.pause());
window.addEventListener('pageshow',()=>session?.resume());
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();notify('画面暂停，正在恢复…');});
canvas.addEventListener('webglcontextrestored',()=>{resize();if(!entered||editing)preview();notify('画面已恢复');});

renderer.setAnimationLoop(frame);
window.addEventListener('resize',()=>{if(!entered||editing)preview();});
await request();
el('start').disabled=false;
el('start').onclick=()=>enter('login');
el('register').onclick=()=>{if(el('login-form').reportValidity())enter('register');};
el('login-form').onsubmit=e=>{e.preventDefault();enter('login');};
el('password').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();enter('login');}};
el('logout').onclick=()=>request({action:'logout'}).catch(error=>denied(error.message));
performance.mark('walk-ready');
