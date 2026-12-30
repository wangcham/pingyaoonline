import * as T from 'three';
import {citySurfaceRoads,cityExperienceBounds} from './city-extension.js';
import {segments,projectOnSegment,makeGrid} from './geography.js';
import {createStreetPlayer,loadStreetAvatar,loadStreetModel} from './street-character.js';
import {lifeController} from './life-motion.js';
import {createSharedCrowd} from './shared-crowd.js';
import {adaptiveRenderScale,stableDepthOptions,warmStreetPrograms} from './render-stability.js';
import {streetRange,flightRange} from './tile-grid.js';
import {streamCity} from './mobile-tiles.js';
import {trackStreetActors} from './fixed-lighting.js';
import {createMeadowUnderlay} from './tile-finishes.js';
import {campusIdentity} from './campus-identity.js';
import {avatars,genders,original,shirts,bottoms,faces,spawnPoint,validProfile} from './profiles.js';
import {createDaySky} from './sky.js';
import {streetAuth} from './street-auth.js';
import {photoPanel,frameJPEG} from './photos.js';
import {nearDealer,dealership} from './fleet.js';
import {costume} from './costume.js';
import {streetEnvironment} from './street-environment.js';
import {createStreetAudio} from './street-audio.js';
import {createFlightPointer} from './flight-pointer.js';

const el=id=>document.getElementById(id);
const travel=globalThis.pingyaoTravel;
let joining=false;
const world=el('world'),scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.18,streetRange+40);
const touch=matchMedia('(pointer:coarse)').matches;
const surface=document.createElement('canvas');
const context=surface.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
const renderer=new T.WebGLRenderer({canvas:surface,context,antialias:true,...stableDepthOptions(context)});
world.append(renderer.domElement);
const ratio=Math.max(1,Math.min(devicePixelRatio||1,touch?1.6:2));
renderer.setPixelRatio(ratio);
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
const adjust=adaptiveRenderScale(ratio,r=>renderer.setPixelRatio(r),{minimumRatio:Math.min(ratio,1.25)});
const light=new T.DirectionalLight(0xfff4de,3);
light.position.set(-3,8,5);
const previewCity=new T.Group();
const ambient=new T.HemisphereLight(0xd9ebff,0x77715f,1.9);
previewCity.add(light,ambient);
const sky=createDaySky();
sky.material.uniforms.solarDirection.value.copy(light.position).normalize();
previewCity.add(sky);
scene.add(previewCity);
function updateSky(){
  sky.position.copy(camera.position);
  sky.scale.setScalar(camera.far/17500);
}
scene.fog=new T.Fog(0xd0e5eb,streetRange*.32,streetRange);
scene.background=new T.Color(0xd0e5eb);
previewCity.add(createMeadowUnderlay());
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
const balanced=streamCity(previewCity,message=>{if(message)notify(message);});
travel?.stage('正在加载角色与下西关街…',12);
let loaded=12;
function tracked(task,weight){
  return task.then(result=>{
    loaded+=weight;
    travel?.stage(loaded===78?'正在准备角色预览…':'正在加载角色与下西关街…',loaded);
    return result;
  });
}
const [asset,naiwa]=await Promise.all([
  tracked(loadStreetAvatar(),15),tracked(loadStreetModel({file:'naiwa-mobile.glb'}),23),tracked(balanced.load(0,0),28)
]);
let city=balanced,originalMap;
const updateActorLights=trackStreetActors(scene);
const climate=streetEnvironment(scene,renderer,camera,el('climate'));
async function prepareMap(){
  const detailed=el('quality-mode').value==='original';
  const loadingOriginal=detailed&&!originalMap;
  if(loadingOriginal){
    el('start').textContent='正在加载原版地图…';
    travel?.stage('正在加载原版地图…',15);
    el('note').textContent='首次加载需要一些时间，完成后会自动进入街区。';
    const {originalCity}=await import('./original-city.js');
    let stages=0;
    originalMap=await originalCity({renderer,camera,touch,onProgress:label=>{
      el('note').textContent=label;
      travel?.stage(label,15+Math.floor(60*++stages/(stages+15)));
    }});
    scene.add(originalMap.root);
  }
  city=detailed?originalMap:balanced;
  previewCity.visible=!detailed;
  if(originalMap)originalMap.root.visible=detailed;
  renderer.shadowMap.enabled=!touch&&detailed;
  renderer.shadowMap.needsUpdate=true;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  scene.background.set(detailed?originalMap.horizon:0xcae9ff);
  scene.fog.color.copy(scene.background);
  climate.activate(detailed?originalMap:{sky,sun:light,ambient,tiles:previewCity,setNight:balanced.setNight});
  // The assigned slot and any restored position arrive after connection.
  // Prepare the regular spawn while the loading screen is still up.
  const [x,z]=spawnPoint(slot),origin={x,y:2,z};
  travel?.stage('正在准备街区和灯光…',76);
  climate.update(performance.now(),streetRange);
  if(detailed){
    while(!city.prepareLand(origin))await new Promise(resolve=>setTimeout(resolve,0));
  }else{
    // Keep the normal streaming and retry path available on a slow link.
    const deadline=performance.now()+2500;
    do{
      city.update(origin,performance.now(),streetRange,camera);
      if(city.entryReady)break;
      await new Promise(resolve=>setTimeout(resolve,8));
    }while(performance.now()<deadline);
  }
  if(loadingOriginal)warmStreetPrograms(renderer,scene,camera);
}
const ground=(...args)=>city.ground(...args),blocked=(...args)=>city.blocked(...args);
const pavement=(...args)=>city.pavement(...args);
for(const key of ['blocked','occluded','stepHeight','support','blocksStep'])pavement[key]=(...args)=>city.pavement[key]?.(...args);
pavement.supportEdges=(...args)=>(city.pavement.supportEdges??city.pavement.carEdges)?.(...args);
pavement.supportBlocked=(...args)=>(city.pavement.supportBlocked??city.blocked)(...args);
pavement.blocksWalk=(start,x,y,z)=>session?.blocksWalk([start.x,start.y,start.z],[x,y,z]);
const player=createStreetPlayer(scene,ground,{traveller:asset,naiwa},blocked,pavement);
player.setAvatar('naiwa');
player.life=lifeController(player,pavement,blocked,notify);
const [west,north,east,south]=cityExperienceBounds;
const min=new T.Vector3(west,0,north),max=new T.Vector3(east,0,south);
const keys=new Set(),stickKeys=new Set(),controls={has:k=>keys.has(k)||stickKeys.has(k)};
let connected=false,entered=false,session=null,slot=1,editing=null;
function spawn(){
  city.revealHome?.();
  const [x,z]=spawnPoint(slot);
  player.root.visible=true;
  if(!player.teleport([x,0,z],[x+6,0,z+3],true))throw new Error('出生点不可用');
  player.update(0,keys,camera,min,max);
}
spawn();
let outfit=original,face=0,bottom=original,kind=1,gender=0,zoomed=false,spin=0,chosenAsset=naiwa;
const invite=el('invite');
const fromLink=location.hash.slice(1);
if(/^[a-zA-Z0-9_-]{4,32}$/.test(fromLink))invite.value=fromLink;
const normalNote=el('note').textContent;
const storageKey='pingyao.walk.look.v1';
const campus=campusIdentity(el,value=>session.changeCampus(value));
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
  if(!account?.user)try{localStorage.setItem(storageKey,JSON.stringify(look));}catch{}
}
const studio=new T.Scene();
studio.background=new T.Color(0xd2e4dc);
studio.add(light.clone(),new T.HemisphereLight(0xd9ebff,0x77715f,1.9));
function showLook(){
  costume(chosenAsset,player.root,...currentLook());
  for(const [id,selected] of Object.entries({avatars:kind,genders:gender,shirts:outfit,bottoms:bottom,faces:face})){
    [...el(id).children].forEach((button,i)=>button.setAttribute('aria-pressed',String(i===selected)));
  }
  const model=kind?avatars[kind]:gender===2?'女性角色':avatars[kind];
  el('look').textContent=outfit===original&&bottom===original?model+'原装 · '+faces[face][0]:[shirts[outfit][0],bottoms[bottom][0],faces[face][0]].join(' · ');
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
  button.textContent=label;button.onclick=()=>{
    gender=i;
    if(gender===2&&kind===1)changeKind(0);
    else showLook();
  };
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
// Frame the existing 景林江米油糕 sign on the south side of 下西关街.
// Only the login preview changes pose. Never move the saved player or the street.
function previewLogin(w,h,wide,box){
  const width=wide?w-box.right:w,height=wide?h:Math.max(1,box.top);
  const root=player.root,position=root.position.clone(),angle=root.rotation.y;
  const x=-1888.95,z=139.6,y=ground(x,z);
  const distance=Math.max(3.8,2.65*height/width);
  root.position.set(x,y,z);
  root.rotation.y=Math.PI+.108;
  try{
    camera.fov=2*Math.atan(1.55/distance*h/height)*180/Math.PI;
    camera.position.set(x-.108*distance,y+.94,z-distance);
    camera.lookAt(x,y+1.26,z);
    camera.setViewOffset(w,h,wide?-box.right/2:0,wide?0:(h-height)/2,w,h);
    updateSky();
    balanced.preview(root.position,performance.now(),streetRange,camera);
    updateActorLights(balanced.lighting,originalMap?.root);
    renderer.render(scene,camera);
  }finally{
    root.position.copy(position);
    root.rotation.y=angle;
  }
}
function preview(){
  if(!el('auth').hidden){
    const w=world.clientWidth,h=Math.max(1,world.clientHeight);
    return previewLogin(w,h,matchMedia('(min-width:760px),(orientation:landscape)').matches,el('auth').getBoundingClientRect());
  }
  const {x,y,z}=player.root.position,r=player.root.rotation.y+spin;
  const w=world.clientWidth,h=Math.max(1,world.clientHeight),box=el('intro').querySelector('.paper:not([hidden])').getBoundingClientRect();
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
    updateActorLights(null);
    try{renderer.render(studio,camera);}finally{scene.add(player.root);}
  }else{
    if(city===originalMap)city.update(player.root.position,performance.now());
    else {updateSky();city.preview(player.root.position,performance.now(),streetRange,camera);}
    updateActorLights(city.lighting,originalMap?.root);
    renderer.render(scene,camera);
  }
}
try{offerSavedLook(JSON.parse(localStorage.getItem(storageKey)));}catch{}
showLook();
const roads=makeGrid(72);
for(const [,,name,points] of citySurfaceRoads)if(name)for(const line of segments(points)){
  const {start:[x,z],end:[a,b]}=line;
  roads.add({line,name},Math.min(x,a)-45,Math.min(z,b)-45,Math.max(x,a)+45,Math.max(z,b)+45);
}
function streetAt({x,z}){
  if(nearDealer([x,0,z]))return '平遥中学 · 东南门';
  let distance=45,label='平遥街巷';
  for(const item of roads.at(x,z)){
    const d=projectOnSegment([x,z],item.line).distance;
    if(d<distance){label=item.name;distance=d;}
  }
  return label;
}
const crowd=createSharedCrowd({scene,camera,roads:citySurfaceRoads,asset,ground,blocked});
const streetAudio=createStreetAudio(el('street-audio'),scene.getObjectByName('联机街头车流'),null,
  {volume:el('street-volume'),crowd:scene.getObjectByName('街道路人')});
const dailyActivity=el('city-activity');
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
const canLook=()=>!touch&&entered&&connected&&!editing&&!session?.driving&&!document.querySelector('dialog[open]');
const mouse=createFlightPointer({
  canvas,isTouch:()=>touch,canStart:canLook,escapeReleases:false,
  onStart:()=>{drag=null;},onPause:reset,
  onTurn:(x,y)=>{if(canLook())player.orbitBy(x,y);},
  onError:()=>notify('当前窗口未允许锁定鼠标，可按住左键拖动转向'),
});
// Keyboard shortcuts can open a modal while the pointer is captured.
const photos=photoPanel();
const menus=new MutationObserver(()=>{
  if(document.querySelector('dialog[open]:not(#travel)'))mouse.release();
});
for(const dialog of document.querySelectorAll('dialog'))menus.observe(dialog,{attributes:true,attributeFilter:['open']});
canvas.onpointerdown=e=>{
  if(entered&&!editing&&!touch)return;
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
// Render only on a mode change. Use the same ride/dismount controls as touch.
const hud=el('hud'),keyGuide=el('key-guide');
let keyMode;
function updateKeyGuide(){
  const board=session.boardLabel;
  const trip=session.trip,air=trip?.vehicle==='helicopter';
  const mode=board+'|'+hud.className+'|'+(trip?.status??'')+'|'+(air||session.passengerFlight)+'|'+(trip?.health===0);
  if(mode===keyMode)return;
  keyMode=mode;
  const race=hud.matches('.racing'),guide=hud.matches('.race-guide'),passenger=hud.matches('.passenger');
  const delivery=trip?.status==='driving',playing=hud.matches('.playing');
  const button=el('board');
  button.hidden=!board||race||guide||playing;
  button.textContent=touch?board:'F · '+board;
  if(touch)return;
  const hints=[];
  if(!race&&!guide&&!delivery&&!playing)hints.push(['F',session.driving?el('dismount').textContent:board||'靠近上车']);
  if(!race&&!guide&&!session.driving)hints.push(['R','骑电驴']);
  if(!race&&!guide&&!playing&&!passenger)hints.push(['T',delivery?'取消订单':'送货']);
  if(!passenger){
    if(!trip)hints.push(['WASD','移动'],['Shift','奔跑'],['空格','跳跃']);
    else if(air)hints.push(['WASD','飞行'],['空格','上升'],['Q','下降'],['C','换视角']);
    else if(trip.health!==0&&!['expired','delivered'].includes(trip.status))
      hints.push(['W','加速'],['S','刹车 / 倒车'],['A D','转向'],['H','鸣笛']);
  }
  if(race||guide)hints.push(['Esc',race?'退出竞速':'停止导航']);
  else{
    if(!session.driving)hints.push(['G','动作']);
    hints.push(['I','互动'],['B','探索手册']);
    if(!playing&&!passenger&&!delivery)hints.push(['J','资产'],['V','购车']);
  }
  keyGuide.replaceChildren(...hints.map(([key,label])=>{
    const row=document.createElement('span'),cap=document.createElement('kbd');
    cap.textContent=key;row.append(cap,label);return row;
  }));
  keyGuide.hidden=false;
}
window.onkeydown=e=>{
  if(e.code==='Escape'&&['pending','locked'].includes(mouse.mode)){
    mouse.release();reset();return;
  }
  if(!entered||!connected||e.isComposing||document.querySelector('dialog[open]'))return;
  player.life.activity();
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(!editing){
    if(e.code==='KeyB'&&!el('hud').matches('.racing,.race-guide')){
      if(!e.repeat&&!el('book-open').hidden)el('book-open').click();
      return;
    }
    if(e.code==='KeyM'){if(!e.repeat)streetAudio.toggle();return;}
    if(e.code==='KeyI'&&!el('hud').matches('.racing,.race-guide')){
      if(!e.repeat)el('social-open').click();
      return;
    }
  }
  if(!editing&&!session?.driving&&e.code==='KeyG'){
    if(!e.repeat)el('emotes').click();
    return;
  }
  if(hud.matches('.racing,.race-guide')&&['KeyJ','KeyF','KeyR','KeyT','KeyV','Escape'].includes(e.code)){
    if(e.code==='Escape'&&!e.repeat)el('race-stop').click();
    return;
  }
  if(!el('flight').hidden){
    if(e.code==='KeyC'){if(!e.repeat)el('flight-view').click();return;}
    if(e.code==='Space')e.preventDefault();
  }
  if(!editing&&e.code==='KeyF'){
    e.preventDefault();
    if(e.repeat)return;
    if(session.driving&&el('dismount').hidden){notify('配送中，请先完成或取消订单再下车');return;}
    if(session.driving)el('dismount').click();
    else if(!hud.matches('.playing'))session.board();
    return;
  }
  if(hud.matches('.playing,.passenger')&&['KeyT','KeyV'].includes(e.code))return;
  if(!editing&&e.code==='KeyV'){if(!e.repeat&&!el('visit').hidden)el('visit').click();return;}
  if(!editing&&e.code==='KeyR'){if(!e.repeat&&!session.driving&&!el('ride').hidden)el('ride').click();return;}
  if(!editing&&e.code==='KeyJ'){e.preventDefault();el('wallet').click();return;}
  if(!editing&&e.code==='KeyT'){e.preventDefault();if(!e.repeat)el('taxi').click();return;}
  if(editing){if(e.code==='Escape')el('cancel').click();return;}
  if(e.code==='Escape')return exit();
  if(e.code==='Space'&&!session?.driving){e.preventDefault();if(!e.repeat)player.jump();}
  keys.add(e.code);
};
window.onkeyup=e=>keys.delete(e.code);
window.onblur=()=>{mouse.release();reset();};
let last=0,stamp=0,tipTimer;
function displayCloset(active){
  if(active)streetAudio.update(camera,null,0,'clear',false);
  mouse.release();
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
    if(campus.changed())session?.changeCampus(campus.value);
  }else{
    campus.cancel();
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
  mouse.release();
  joining=false;
  travel?.hide();
  connected=false;
  el('meet').close();el('market').close();el('reconnect').close();
  photos.close();
  el('life-photo').hidden=true;
  el('life-photo').removeAttribute('href');
  if(editing)finishLook(false);
  entered=false;reset();session?.close();session=null;slot=1;
  el('note').className='';el('note').textContent=normalNote;
  el('intro').hidden=false;el('hud').hidden=true;el('friend').hidden=true;
  keyGuide.hidden=true;keyMode=null;el('toast').hidden=true;spawn();spin=0;zoomed=false;showLook();
}
el('exit').onclick=exit;
el('quit').onclick=exit;
el('board').onclick=()=>session?.board();
el('dismount').onclick=()=>{if(session?.driving)session.park();};
let account;
el('photo-entry').onclick=()=>photos.open();
// A group portrait stays on the device. Do not reuse the map feedback upload.
function savePhoto(points,yaw){
  const center=new T.Vector3();
  for(const point of points)center.add(point);
  center.multiplyScalar(1/points.length);
  const radius=Math.max(1.25,...points.map(p=>center.distanceTo(p)+.65));
  const lens=camera.clone(),range=radius*2.1/Math.min(1,lens.aspect);
  center.y+=.95;
  lens.position.copy(center).add(new T.Vector3(Math.sin(yaw)*range,.62,Math.cos(yaw)*range));
  lens.lookAt(center);
  renderer.render(scene,lens);
  const link=document.createElement('a');
  link.download='平遥合影-'+Date.now()+'.jpg';link.href=frameJPEG(canvas);link.click();
}
el('photo-here').onclick=()=>{
  if(!account?.user||!entered||!connected)return;
  el('dismiss').click();
  const direction=camera.getWorldDirection(new T.Vector3());
  const heading=(Math.round(Math.atan2(direction.x,-direction.z)*180/Math.PI)+360)%360;
  const round=n=>Math.round(n*10)/10;
  const viewpoint={x:round(camera.position.x),z:round(camera.position.z),heading};
  // WebGL discards the drawing buffer after presentation. Copy this frame immediately.
  updateActorLights(city.lighting,originalMap?.root);
  renderer.render(scene,camera);
  photos.open({place:streetAt(player.root.position),viewpoint,shot:frameJPEG(canvas,1024)});
};
el('admin-entry').onclick=()=>location.assign('/admin/');
const showAccount=streetAuth(el,request,preview);
async function request(data){
  const response=await fetch('/api/session',data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{});
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'访问失败');
  const switching=result.active&&(!account?.active||account.user!==result.user);
  // A guest's first join issues a cookie after the wardrobe selection.
  if(!account||data?.action==='logout'||(switching&&result.production))campus.sync(result.campus);
  account=result;
  el('account').hidden=!account.user;
  el('logged').hidden=!account.user;
  el('invite-box').hidden=account.production||!account.inviteRequired;
  el('account-name').textContent=account.user||'';
  el('admin-entry').hidden=!account.admin;
  el('photo-here').hidden=!account.user;
  el('nickname').value=account.pending||account.nickname||'';
  el('note').textContent=account.pending?'昵称正在审核中，审核后请刷新页面。':
    account.production?'昵称对其他玩家可见，限 1–32 个字符，不能与他人重名。':normalNote;
  el('note').className='';
  el('start').textContent='加入街区';
  if(account.production&&!account.user){
    [outfit,face,bottom,gender]=[original,0,original,0];
    if(kind!==1)changeKind(1);
    else costume(naiwa,player.root,...currentLook());
  }
  showAccount(account);
  if(!entered&&switching){
    const look=account.savedLook;
    if(Array.isArray(look)&&look.length===5&&validProfile(...look)){
      offerSavedLook(look);
      el('restore').onclick();
    }else if(account.user){
      el('restore').hidden=true;
      [outfit,face,bottom,gender]=[original,0,original,0];
      changeKind(1);
    }
  }
  if(!entered&&el('auth').hidden)preview();
}
function denied(message,refresh=false){
  exit();
  function showError(){
    if(!el('auth').hidden){
      el('auth').querySelector('form:not([hidden]) .auth-error').textContent=message;
    }else{
      el('note').className='error';el('note').textContent=message;
    }
  }
  if(refresh)request().then(showError).catch(()=>location.reload());
  else showError();
}
let pendingArrival=null;
function placePlayer([x,y,z,angle]){
  if(!player.teleport([x,y,z],[x+Math.sin(angle),y,z+Math.cos(angle)],true))return false;
  player.update(0,keys,camera,min,max);
  return true;
}
function restorePose(pose){
  reset();
  pendingArrival=null;
  if(placePlayer(pose))return;
  // An unloaded street tile is deliberately impassable. Stream the destination
  // before trying the same exact pose again, without sending the old position.
  if(city===balanced){
    pendingArrival={pose,point:new T.Vector3(...pose.slice(0,3)),until:performance.now()+12000};
  }else spawn();
}
function connection(ready){
  if(!ready)pendingArrival=null;
  if(!ready)streetAudio.update(camera,null,0,'clear',false);
  if(!ready&&!joining)mouse.release();
  connected=ready;reset();
  if(joining&&travel?.open){
    travel.stage(ready?'正在绘制街区画面…':'正在连接街区…',ready?96:85);
    travel.setAction('返回角色页',exit);
    return;
  }
  if(ready||!entered)el('reconnect').close();
  else if(!el('reconnect').open)el('reconnect').showModal();
}
async function enter(){
  if(entered||(account.production&&!account.user)||el('start').disabled)return;
  const code=invite.value.trim();
  if(account.inviteRequired&&!account.user&&!code){
    el('note').className='error';el('note').textContent='请先输入邀请码';invite.focus();return;
  }
  el('start').disabled=el('logout').disabled=true;
  try{
    // Pointer Lock needs the user's click, before any login or map awaits.
    if(!touch)mouse.start();
    if(!account.production)await request({action:'guest',code});
    else {
      const nickname=el('nickname').value.trim();
      if(nickname!==(account.pending||account.nickname)){
        await request({action:'nickname',nickname});
      }
      if(!account.nickname){
        if(account.pending)throw Error('昵称正在审核中，审核后请刷新页面。');
        el('nickname').focus();throw Error('请先设置你的昵称，再加入街区。');
      }
    }
    el('quality-mode').disabled=true;
    el('note').className='';
    joining=true;
    travel?.show('多人联机','正在准备下西关街…');
    // Give the browser a paint before the synchronous map and shader work.
    if(travel)await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    await prepareMap();
    travel?.stage('正在连接街区…',80);
    el('start').textContent='正在连接街区…';
    const profile=[account.production?'':code,...currentLook()];
    if(campus.changed())profile.push(campus.value);
    const module=await import('./online.js');
    reset();camera.clearViewOffset();resize();spawn();
    entered=true;el('intro').hidden=true;el('hud').hidden=false;connection(false);
    el('online').textContent='正在连接…';
    el('tip').textContent='点小地图找任务 · 点「前往购车」到平遥中学东南门';
    el('tip').hidden=!touch;clearTimeout(tipTimer);tipTimer=setTimeout(()=>el('tip').hidden=true,6000);
    last=performance.now();
    session=module.connectStreet({scene,asset,naiwa,player,notify,el,profile,denied,camera,reset,ground,crowd,
      controls,spawn,touch,connected:connection,mapFeatures:city.mapFeatures,campus,
      onWorld:climate.receive,onCorrection:restorePose,savePhoto,
      onSlot:(spawnSlot,resume)=>{
        if(!editing)saveLook();
        slot=spawnSlot;reset();
        if(resume&&!resume.trip)restorePose(resume.pose);
        else spawn();
        if(editing)preview();
      }});
  }catch(error){denied(error.message||'加载街区失败，请检查连接后再试。');}
  finally{
    el('quality-mode').disabled=el('start').disabled=el('logout').disabled=false;
    el('start').textContent='加入街区';
  }
}
let prepareFlightUntil=0;
function frame(now){
  if(document.hidden)return;
  if(!entered)return;
  if(!connected||now-last<14)return;
  if(session.driving&&mouse.mode!=='idle')mouse.release();
  const elapsed=now-last,dt=Math.min(.12,Math.max(0,elapsed/1000));
  last=now;
  if(pendingArrival){
    const {pose,point,until}=pendingArrival;
    if(!session.driving){
      city.update(point,now,streetRange,camera,session.streetTime()*1000);
      if(!placePlayer(pose)){
        if(!city.entryReady&&now<until)return;
        spawn();
      }
    }
    pendingArrival=null;
  }
  if(editing){session?.step(dt,now);return;}
  adjust(elapsed);
  const input=session.input(dt);
  if(!session.driving)player.update(dt,input,camera,min,max);
  session?.step(dt,now);
  updateKeyGuide();
  const flying=!el('flight').hidden||session.passengerFlight;
  const range=flying?flightRange:streetRange;
  if(camera.far!==range+40){
    camera.far=range+40;camera.updateProjectionMatrix();
    scene.fog.near=range*.32;scene.fog.far=range;
  }
  if(city===balanced)updateSky();
  const streetNow=session?.streetTime()*1000;
  const epoch=climate.update(now,range,streetNow);
  // A saved session can resume kilometres from the default spawn. Check
  // the actual camera before releasing the loading screen on its first draw.
  if(joining&&city===originalMap&&!city.prepareLand(camera.position,range))return;
  const position=player.root.position;
  if(city===balanced&&(flying||session.canBoardFlight||Math.hypot(position.x-dealership.x,position.z-dealership.z)<140))
    prepareFlightUntil=now+8000;
  city.update(position,now,range,camera,streetNow,now<prepareFlightUntil);
  if(now-stamp>400){
    stamp=now;
    const {x,z}=player.root.position;
    el('road').textContent=streetAt(player.root.position);
    el('visit-title').textContent=nearDealer([x,0,z])?'购车与换乘':'前往购车';
  }
  crowd.update(player.root.position,(streetNow??now)/1000,epoch);
  const activity=climate.activity;
  if(dailyActivity.textContent!==activity.label){
    dailyActivity.hidden=!activity.label;dailyActivity.textContent=activity.label;
  }
  streetAudio.update(camera,null,activity.minutes,climate.mode,true,activity,session.sounds);
  updateActorLights(city.lighting,originalMap?.root);
  renderer.render(scene,camera);
  if(player.life.takePhoto()){
    // Keep only the latest frame locally. Saving requires a separate tap.
    const link=el('life-photo');
    link.href=frameJPEG(canvas,touch?1024:1600);
    link.download='平遥街景-'+Date.now()+'.jpg';
    link.hidden=false;
    notify('已拍照 · 在「动作」中保存到本机');
  }
  if(joining){
    joining=false;
    travel?.ready();
  }
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)mouse.release();
  reset();last=performance.now();
  if(document.hidden)session?.pause();else session?.resume();
});
window.addEventListener('pagehide',()=>session?.pause());
window.addEventListener('pageshow',()=>session?.resume());
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();notify('画面暂停，正在恢复…');});
canvas.addEventListener('webglcontextrestored',()=>{resize();if(!entered||editing)preview();notify('画面已恢复');});

renderer.setAnimationLoop(frame);
window.addEventListener('resize',()=>{if(!entered||editing)preview();});
travel?.stage('正在读取账号和角色搭配…',90);
await request();
travel?.ready();
el('nickname').oninput=()=>{
  if(account.user)el('start').textContent=el('nickname').value.trim()===account.nickname?'加入街区':'保存昵称并进入';
};
el('start').disabled=false;
el('start').onclick=enter;
el('quality-mode').onchange=()=>{
  const full=el('quality-mode').value==='original';
  el('quality-hint').textContent=full?'加载整座城市，内存占用高':'近景精细，远景分区加载';
  if(full&&!originalMap)import('./original-city.js').catch(()=>{ /* retry on entry */ });
};
invite.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();enter();}};
el('logout').onclick=async()=>{
  el('start').disabled=el('logout').disabled=true;
  try{await request({action:'logout'});}
  catch(error){denied(error.message);}
  finally{el('start').disabled=el('logout').disabled=false;}
};
performance.mark('walk-ready');
