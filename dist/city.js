import {cityCornerTowerStops} from './landmarks/PingyaoCityWall.js';
import {gongjiMasonryBlocks} from './gongji-layout.js';
import {yingxunMasonryBlocks} from './yingxun-layout.js';
import {yingxunPlantBedBlocks} from './yingxun-square.js';
import {yingxunCourtPostBlocks} from './landmarks/YingxunCourtEaves.js';
import {fengyiMasonryBlocks} from './fengyi-layout.js';
import {guanfengBuilding,guanfengMasonryBlocks} from './guanfeng-tower.js';
import {southwestPassageBuilding,southwestPassageBlocks} from './southwest-passage.js';
import {stationFacadeLampBlocks} from './gucheng-station-facade.js';
import {guchengStationForecourtBlocks} from './gucheng-station-forecourt.js';
import {wenmiaoScreenBlocks} from './landmarks/WenmiaoStreetScreen.js';
import {marketTowerBuilding,marketTowerMasonryBlocks} from './landmarks/PingyaoBellTower.js';
import {xiguanShopStops} from './xiguan-corridor-layout.js';
import {campusNeighbourhoodStops} from './campus-neighbourhood.js';
import {guanyunGateStop} from './guanyun-factory-gate.js';
import {campusCommerceStops} from './campus-commerce.js';
import {landscapeWalkingHeight} from './moat-terrain.js';
import {liugenMasonryBlocks,liugenBelowGradeRoad} from './liugen-underpass.js';
import {createAvatarClearance,createPavementSampler,createStreetPlayer,loadStreetModel,streetAvatarCatalog} from './street-character.js';
import {pingyaoInterchangeNavigation} from './pingyao-interchange.js';
import {tollPlazaDrivingLanes} from './pingyao-toll-plaza.js';
import {yonganNavigation} from './yongan-crossing.js';
import {yuebiPublicLane} from './yuebi-school-gate.js';
import {collectBuildingRecords} from './building-heights.js';
import {clearanceRect} from './road-clearance.js';
import {schoolSiteStops,schoolSites,schoolStreetMapLines} from './school-sites-data.js';
import {westNeighbourStops,isWestNeighbourhood} from './west-neighbourhood-data.js';
import {citySurfaceRoads,cityExperienceBounds} from './city-extension.js';
import {regionalStops,isRegionalBuilding} from './regional-survey.js';
import {qixiangStops} from './qixiang-block-data.js';
import {civicSiteStops} from './civic-sites-data.js';
import {southCityStops} from './south-city-survey.js';
import {southLandmarkStops} from './south-landmark-data.js';
import {westShoppingRoute,westShoppingStops} from './west-shopping-route.js';
import {isSouthCityStudy} from './south-city-survey.js';
import {isWestSiteParcel,westSiteSurveys} from './west-sites-data.js';
import {isWestLinkStudy} from './west-link-survey.js';
import {isYingxunPark} from './yingxun-park-data.js';
import * as T from 'three';
import {setWindowNight} from './building-lighting.js';
import {isPingyaoSchoolParcel,schoolLandmarkRecord,schoolStops,schoolBoundary} from './pingyao-school-data.js';
import {buildCity} from './model.js';
import {mapData} from './map-data.js';
import {createShunchengTour} from './shuncheng-guide.js';
import {createShunchengLayout} from './shuncheng-layout.js';
import {localToGeographic,wgs84ToGcj02} from './landmarks/coordinates.js';
import {westGroundHeight} from './west-terrain.js';
import {streetAtPosition, streetStops} from './street-detail.js';
import {streetReviewStops} from './street-survey.js';
import {atlasReviewStops} from './atlas-footprints.js';
import {secondSchoolGateStop} from './second-school.js';
import {sample, segments} from './geography.js';
import {createDaySky,sceneClock} from './sky.js';
import {createCityWeather,sceneWeatherProfiles} from './weather.js';
import {createCitySeasons} from './seasons.js';
import {createSpringFestival} from './spring-festival.js';
import {stableDepthOptions,adaptiveRenderScale} from './render-stability.js';
import {isLandmarkParcel,landmarkRecords} from './landmarks/data.js';
import {createFlightPointer} from './flight-pointer.js';
import {createDriving,findVehicle,vehicleCatalog} from './driving.js';
import {createPedestrians} from './pedestrians.js';
import {setupPedestrianDialogue} from './pedestrian-dialogue.js';
import {attachFullscreen} from './fullscreen.js';
import {createLandmarkManager, attachLandmarkUI} from './landmarks/LandmarkManager.js';

const get = id => document.getElementById(id);
const world = get('world');
const renderCanvas=document.createElement('canvas');
const renderContext=renderCanvas.getContext('webgl2',{antialias:true});
const renderer = new T.WebGLRenderer({canvas:renderCanvas,context:renderContext,antialias:true,...stableDepthOptions(renderContext)});
const maximumPixelRatio=Math.min(window.devicePixelRatio||1,1.8);
renderer.setPixelRatio(maximumPixelRatio);
const adjustRenderScale=adaptiveRenderScale(maximumPixelRatio,ratio=>{renderer.setPixelRatio(ratio);weather.setQuality(ratio/maximumPixelRatio);},{minimumRatio:1});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = T.ACESFilmicToneMapping;
world.append(renderer.domElement);
const canvas = renderer.domElement;
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(56,1,.25,17500);
camera.rotation.order = 'YXZ';

const sky = new T.HemisphereLight('#d9ebff','#828275',2.2);
const daySky = createDaySky();
const sun = new T.DirectionalLight('#fff8ed',3);
sun.name='场景太阳光';
sun.position.set(-210,300,170);
sun.castShadow = true;
const shadowResolution=Math.min(3072,renderer.capabilities?.maxTextureSize??3072);
sun.shadow.mapSize.set(shadowResolution,shadowResolution);
Object.assign(sun.shadow.camera,{left:-1300,right:1300,top:1300,bottom:-1300,near:1,far:2500});
sun.shadow.normalBias = .055;
sun.shadow.bias = -.00002;
sun.shadow.radius = 1.8;
const moon=new T.DirectionalLight('#a9c3ef',0);moon.name='场景月光';
scene.add(sun,sun.target,moon,moon.target,sky,daySky);
const {yingxunPark,wenjingRoadside,lantern,streetLighting,school,westSites,westLink,southCity,southLandmarks,regionalCity,guchengStation,qixiangBlock,oldTownStreets,moatLandscape,ringCommerce,campusCommerce,campusNeighbourhood,waterfront} = await buildCity(scene,{onProgress:label=>{get('start').textContent=label;}});
const landmarkManager = createLandmarkManager(scene,{onChange:()=>{renderer.shadowMap.needsUpdate=true;}});
landmarkManager.loadAll();
landmarkManager.registerExternal(schoolLandmarkRecord,school.root,school.dispose);
for(const site of westSites)landmarkManager.registerExternal(site.record,site.root,site.dispose);
const seasons=createCitySeasons(scene,renderer,camera);
const weather=createCityWeather(scene,renderer,camera);
const seasonSelect=get('season-select');
seasonSelect.addEventListener('change',()=>{seasons.setSeason(seasonSelect.value);weather.refresh();weather.invalidate();});
seasons.setSeason(seasonSelect.value||'summer');
let springFestival;
let lightingRevision=0,pendingClock,currentClock,nightActive,baseSunIntensity=0;
const sunDirection=new T.Vector3();
const timeInput=get('scene-time'),timeValue=get('scene-time-value');
scene.background=new T.Color();
scene.fog=new T.FogExp2('#cae9ff',.00017);
function selectSceneTime(minutes){
  const clock=sceneClock(minutes);
  timeInput.value=String(clock.minutes);
  timeInput.setAttribute('aria-valuetext',`${clock.clock} ${clock.period}`);
  timeValue.textContent=`${clock.clock} · ${clock.period}`;
  currentClock=clock;
  pendingClock=clock;
}
function lighting(clock) {
  const profile=weather.profile,tint=profile.tint?new T.Color(profile.tint):clock.horizon;
  scene.background.copy(clock.horizon).lerp(tint,profile.clouds*.74);
  scene.fog.color.copy(scene.background);
  scene.fog.density=profile.fog*(clock.night?.65:1);
  const uniforms=daySky.material.uniforms;
  uniforms.horizon.value.copy(scene.background);
  uniforms.zenith.value.copy(clock.zenith).lerp(tint,profile.clouds*.68);
  uniforms.cloudLight.value.set(clock.night?'#465871':'#fffefb').lerp(tint,profile.clouds*.89);
  uniforms.cloudShade.value.copy(clock.horizon).lerp(tint,profile.clouds*.88);
  uniforms.solarDirection.value.copy(clock.direction);
  uniforms.lunarDirection.value.copy(clock.moonDirection);
  uniforms.solarColor.value.copy(clock.sunColor);
  uniforms.solarGlow.value=(1-clock.nightBlend)*(1-profile.clouds*.96);
  uniforms.skyNight.value=clock.nightBlend;
  uniforms.cloudCover.value=profile.clouds;
  sky.color.set('#d9ebff').lerp(clock.horizon,.28).lerp(new T.Color('#9db7eb'),clock.nightBlend).lerp(tint,profile.clouds*.35);
  sky.groundColor.set('#77715f').lerp(new T.Color('#404c67'),clock.nightBlend);
  sky.intensity=clock.ambient*profile.ambient;
  sun.color.copy(clock.sunColor);
  baseSunIntensity=clock.sunIntensity*profile.sun;
  sunDirection.copy(clock.direction);
  moon.intensity=clock.moonIntensity*profile.sun;
  sun.shadow.radius=1.8+profile.clouds*2.4+(1-Math.max(0,clock.direction.y))*.6;
  weather.invalidate();
  ++lightingRevision;
  if(nightActive===clock.night)return;
  nightActive=clock.night;
  if(lantern){lantern.emissive.set(nightActive?'#ff982f':'#000000');lantern.emissiveIntensity=3.4;}
  for(const controller of [streetLighting,school,...westSites,westLink,southCity,...southLandmarks,regionalCity,guchengStation,qixiangBlock,oldTownStreets,landmarkManager,moatLandscape,ringCommerce,campusCommerce,campusNeighbourhood,waterfront,yingxunPark])controller.setNight(nightActive);
  setWindowNight(scene,nightActive);
  springFestival?.setNight(nightActive);
}
const selectedWeather=Object.keys(sceneWeatherProfiles).find(mode=>get(`weather-${mode}`).checked);
weather.setMode(selectedWeather??'clear');
selectSceneTime(Number(timeInput.value||840));
lighting(pendingClock);
pendingClock=null;
for(const mode of Object.keys(sceneWeatherProfiles)){
 const option=get(`weather-${mode}`);
 option.addEventListener('change',()=>{if(option.checked){weather.setMode(mode);pendingClock=currentClock;}});
}
const festivalSelect=get('festival-select');
const updateFestival=()=>{
  const selected=festivalSelect.value==='spring';
  if(selected&&!springFestival){
    springFestival=createSpringFestival(scene);
    springFestival.setNight(nightActive);
    weather.refresh();
  }
  springFestival?.setVisible(selected);
  weather.invalidate();
  renderer.shadowMap.needsUpdate=true;
};
festivalSelect.addEventListener('change',updateFestival);
updateFestival();
let regionalStatusKey='';
function updateRegionalStatus(){
  const {ready,total,failed}=regionalCity.status,key=`${ready}:${failed}`;if(key===regionalStatusKey)return;regionalStatusKey=key;
  get('region-status').hidden=ready===total;
  get('region-status').textContent=failed?'部分街区细节尚未载入，可重试。':`已可开始体验，其他街区细节载入中（${ready}/${total}）。`;
  get('region-retry').hidden=failed===0;
}
get('region-retry').addEventListener('click',()=>{regionalCity.retryFailed();updateRegionalStatus();});
updateRegionalStatus();

const motionKeys = new Set(['KeyW','KeyA','KeyS','KeyD','Space','KeyQ','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
const lookKeys = new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
const keys = new Set();
const touch = matchMedia('(pointer:coarse)');
let entered=false,flying=false;
const streetAssets=Object.fromEntries(await Promise.all(streetAvatarCatalog.map(async model=>{
  const asset=await loadStreetModel(model).catch(error=>{console.warn(model.name+'模型载入失败',error);return null;});
  return [model.id,asset];
})));
const shunchengFootprints=createShunchengLayout();
const characterBuildings=mapData.buildings.filter(b=>
  b!==guanfengBuilding&&b!==marketTowerBuilding&&b!==southwestPassageBuilding&&!shunchengFootprints.intersects(b[2]))
  .map(([,height,footprint])=>[footprint,height]);
// Campus and shop records use rings or oriented dimensions, while ordinary
// buildings may use footprints. All of them must stop the player and camera.
for(const record of collectBuildingRecords(scene)){
  const {x,z,w,d,angle=0,height}=record;
  const footprint=record.ring??record.footprint??(
    [x,z,w,d].every(Number.isFinite)?clearanceRect(x,z,w,d,angle):null);
  characterBuildings.push([footprint,height,record.holes,record.holeHeights]);
}
const buildingBlocked=createAvatarClearance(characterBuildings,landscapeWalkingHeight);
const characterBlocked=(x,y,z)=>buildingBlocked(x,y,z)||gongjiMasonryBlocks(x,y,z)||yingxunMasonryBlocks(x,y,z)||yingxunPlantBedBlocks(x,y,z)||yingxunCourtPostBlocks(x,y,z)||fengyiMasonryBlocks(x,y,z)||guanfengMasonryBlocks(x,y,z)||marketTowerMasonryBlocks(x,y,z)||southwestPassageBlocks(x,y,z)||wenmiaoScreenBlocks(x,y,z)||liugenMasonryBlocks(x,y,z)||guchengStationForecourtBlocks(x,y,z)||(y<9.1&&stationFacadeLampBlocks(x,z));
const characterPavement=createPavementSampler(scene,landscapeWalkingHeight);
const [west,north,east,south] = cityExperienceBounds;
const minBounds=new T.Vector3(west-220,1.65,north-220), maxBounds=new T.Vector3(east+220,3600,south+750);
const cars=createDriving({scene,camera,roads:[...yonganNavigation(citySurfaceRoads),yuebiPublicLane,...pingyaoInterchangeNavigation,...tollPlazaDrivingLanes],pavement:characterPavement,ground:landscapeWalkingHeight,
  blocked:characterBlocked,min:minBounds,max:maxBounds,belowGradeRoad:liugenBelowGradeRoad});
const streetCharacter=createStreetPlayer(scene,landscapeWalkingHeight,streetAssets,
  (x,y,z)=>characterBlocked(x,y,z)||cars.contains(x,y,z),characterPavement);
const pedestrians=createPedestrians({scene,camera,world,roads:citySurfaceRoads,asset:streetAssets.traveller,
  ground:landscapeWalkingHeight,pavement:characterPavement,blocked:characterBlocked,cars,
  player:streetCharacter.root,phrases:setupPedestrianDialogue()});
const noCharacterKeys=new Set();
const characterShortcuts=streetAvatarCatalog.filter(choice=>choice.key);
const characterPicker=get('character-picker');
const naiwaButton=get('naiwa-toggle');
for(const {id,name,key} of streetAvatarCatalog){
  if(!streetAssets[id])continue;
  const option=document.createElement('option');
  option.value=id;
  option.textContent=key?name+' ('+key+')':name;
  characterPicker.append(option);
}
function updateCharacterButtons(){
  characterPicker.hidden=!entered||cars.driving;
  characterPicker.value=streetCharacter.root.visible?streetCharacter.avatarId:'';
  naiwaButton.hidden=!entered||cars.driving||!touch.matches||!streetAssets.naiwa;
  const naiwaActive=streetCharacter.root.visible&&streetCharacter.isNaiwa;
  naiwaButton.setAttribute('aria-pressed',String(naiwaActive));
  get('naiwa-action').hidden=naiwaButton.hidden||!naiwaActive;
}
function setCharacterMode(active){
  streetCharacter.root.visible=active;
  if(!active&&!cars.driving){
    streetCharacter.setAvatar('traveller');
    streetCharacter.setFirstPerson?.(false);
  }
  document.body.classList.toggle('character-mode',active);
  get('touch-space').textContent=active?'跳':'＋';
  get('touch-space').setAttribute('aria-label',active?'跳跃':'上升');
  updateCharacterButtons();
}
function characterShortcutHelp(selectedId){
  return characterShortcuts.filter(choice=>streetAssets[choice.id]).map(({id,name,key})=>
    ' · '+key+' '+(id===selectedId?'换回原角色':name)).join('');
}
function characterHelp(locked){
  const shortcuts=characterShortcutHelp(streetCharacter.avatarId);
  const emoteHelp=streetCharacter.isNaiwa?' · 1 捧腹大笑':'';
  return touch.matches?'拖动场景环绕 · 按住方向键走路 · 点「跳」跳跃'
    : `${locked?'移动鼠标环绕':'拖动场景环绕'} · WASD 走路 · Shift 跑步 · 空格跳跃${shortcuts}${emoteHelp} · P 自由视角`;
}
function flightHelp(locked){
  return (locked?'移动鼠标转头 · ':'')+'WASD 移动 · 空格 / Q 升降 · Shift 加速 · P 召出角色'+characterShortcutHelp()
    +(locked?' · Esc 释放鼠标':' · 点击画面控制视角');
}
let escapeArmed=false,manualFullscreenExit=false,lastNativeUnlock=-Infinity,lastEscKey=-Infinity;
let selectedStreetStop = null;
let showWestShoppingRoute=false;
let pitch = 0;
let yaw = 0;
function look() {
  camera.rotation.set(pitch,yaw,0,'YXZ');
}
function aimAt(x,y,z) {
  camera.lookAt(x,y,z);
  yaw = camera.rotation.y;
  pitch = camera.rotation.x;
  look();
}
function aimFromStreet(eye,target) {
  const [x,height,z]=eye, [tx,ty,tz]=target;
  camera.position.set(x,height+westGroundHeight(x,z),z);
  aimAt(tx,ty+westGroundHeight(tx,tz),tz);
}
function streetLevelView() {
  aimFromStreet([-1875,1.68,128.7],secondSchoolGateStop.target);
}
function aerialView() {
  camera.position.set(2050,2680,3180);
  aimAt(0,0,0);
}
streetLevelView();
function setFlying(active) {
  flying = active;
  document.body.classList.toggle('flying',active);
  get('touch').hidden = !entered || !touch.matches || (cars.driving&&cars.destroyed);
  updateCharacterButtons();
  keys.clear();
  if(cars.driving){
    get('help').textContent=cars.spec.id==='helicopter'
      ? (touch.matches?'＋ 升高 · － 下降 · 左右转向 · 松开悬停':'空格 升高 · Q 下降 · W S 前后飞 · A D 转向 · V 视角 · 着陆后 F 离机')
      : (touch.matches?'点左上角「换车」选择车型 · 按住「刹」急刹'
        :'Tab 换车 · W 加速 · S 刹车 / 倒车 · A D 转向 · 空格 急刹 · V 切换视角 · F 下车');
    return;
  }
  if(streetCharacter.root.visible){
    get('help').textContent=characterHelp(active&&document.pointerLockElement===canvas);
    return;
  }
  get('help').textContent = touch.matches
    ? '拖动场景转头 · 按住方向键移动'
    : flightHelp(active&&document.pointerLockElement===canvas);
}
function pause() {
  keys.clear();
  if (!flying) return;
  setFlying(false);
  flightPointer.release();
}
function turn(x,y) {
  if(cars.driving){cars.turn(x,y);return;}
  if(streetCharacter.root.visible){
    streetCharacter.orbitBy(x,y);
    return;
  }
  yaw -= x*.003;
  pitch = T.MathUtils.clamp(pitch-y*.003,-1.54,1.54);
  look();
}
const fullscreenButton=get('fullscreen');
fullscreenButton.addEventListener('click',()=>{manualFullscreenExit=Boolean(document.fullscreenElement||document.webkitFullscreenElement);},{capture:true});
const fullscreenControl=attachFullscreen({button:fullscreenButton,exitOnEscape:false,onEnter:showExperience,onExit(){
  pause();
  if(!manualFullscreenExit&&entered){
    const now=performance.now();
    if(escapeArmed&&now-Math.max(lastNativeUnlock,lastEscKey)>200)returnToIntro(false);
    else armEsc();
  }
  manualFullscreenExit=false;
},onResize:resize,onError:message=>{get('help').textContent=message;}});
fullscreenButton.addEventListener('click',event=>{if(event.detail>0)fullscreenButton.blur();});
const flightPointer=createFlightPointer({canvas,isTouch:()=>touch.matches,canStart:()=>entered,escapeReleases:false,
  onStart:()=>{escapeArmed=false;setFlying(true);},
  onPause:()=>{lastNativeUnlock=performance.now();setFlying(false);if(entered)armEsc();},onTurn:turn,
  onError(message){if(!cars.driving&&!streetCharacter.root.visible)get('help').textContent=message+' 按 P 召出角色'+characterShortcutHelp();},
  onMode(mode){
    document.body.classList.toggle('mouse-look',mode==='locked');
    get('capture-retry').hidden=mode!=='compatible';
    if(cars.driving)return;
    if(mode==='pending')get('help').textContent='正在请求鼠标锁定 · WASD 移动 · Esc 取消';
    if(mode==='locked')get('help').textContent=streetCharacter.root.visible?characterHelp(true):flightHelp(true);
    if(mode==='compatible'&&streetCharacter.root.visible)get('help').textContent=characterHelp(false);
  },
});
function showExperience(){
  if(entered)return;
  entered=true;
  escapeArmed=false;lastNativeUnlock=-Infinity;
  document.body.classList.toggle('entered',true);
  get('intro').hidden=true;
  get('instruments').hidden=false;
  if(!cars.spec)cars.spawn(vehicleCatalog[0],camera.position,yaw,nightActive);
  updateVehicleUI();
  setFlying(false);
}
function armEsc(){
  escapeArmed=true;
  get('help').textContent='鼠标已释放 · 再按 Esc 返回初始页 · 点击画面可继续';
}
function returnToIntro(exitFullscreen=true){
  pause();
  if(streetCharacter.root.visible||cars.driving)streetLevelView();
  stopDriving();
  setCharacterMode(false);
  entered=false;escapeArmed=false;
  updateVehicleUI();
  get('vehicle-notice').hidden=true;
  document.body.classList.toggle('entered',false);
  get('intro').hidden=false;
  get('instruments').hidden=true;
  get('street-location').hidden=true;
  setFlying(false);
  get('help').textContent='选择季节、时间、天气和节日后进入平遥online';
  if(exitFullscreen)void fullscreenControl.exit();
}
get('start').addEventListener('click',()=>{
  showExperience();
  visitLinkedReview();
  void fullscreenControl.enter();
});
function toggleStreetCharacter(avatarId='traveller'){
  lastStreetHUD=-Infinity;
  if(streetCharacter.root.visible){
    const {x,y,z}=streetCharacter.root.position;
    camera.position.set(x,y+1.68,z);
    pitch=0;
    look();
    setCharacterMode(false);
  }else{
    if(!streetCharacter.setAvatar(avatarId)){
      get('help').textContent='角色模型载入失败，请重新打开页面。';
      return;
    }
    const x=T.MathUtils.clamp(camera.position.x,minBounds.x,maxBounds.x);
    const z=T.MathUtils.clamp(camera.position.z,minBounds.z,maxBounds.z);
    if(!streetCharacter.teleport([x,0,z],[x-Math.sin(yaw),0,z-Math.cos(yaw)])){
      get('help').textContent='附近没有可落脚的位置，请移到街道上方再按 P。';
      return;
    }
    setCharacterMode(true);
    streetCharacter.update(0,noCharacterKeys,camera,minBounds,maxBounds);
  }
  setFlying(flying);
  if(flightPointer.mode==='compatible'){
    get('help').textContent=streetCharacter.root.visible
      ?characterHelp(false)
      :'拖动场景转头 · WASD 移动 · P 召出角色'+characterShortcutHelp();
  }
}
function selectAvatar(id){
  if(!canMoveCamera()||cars.driving)return;
  if(!streetAssets[id]){get('help').textContent='角色模型载入失败，请重新打开页面。';return;}
  if(!streetCharacter.root.visible){
    toggleStreetCharacter(id);
  }else if(streetCharacter.setAvatar(id)){
    get('help').textContent=characterHelp(document.pointerLockElement===canvas);
  }
  updateCharacterButtons();
}
function toggleAvatar(choice){
  selectAvatar(streetCharacter.root.visible&&streetCharacter.avatarId===choice.id?'traveller':choice.id);
}
function playNaiwaLaugh(){
  if(canMoveCamera()&&streetCharacter.root.visible&&streetCharacter.isNaiwa)
    streetCharacter.playEmote('naiWa');
}
for(const choice of characterShortcuts)get(choice.id+'-toggle')?.addEventListener('click',()=>toggleAvatar(choice));
characterPicker.addEventListener('change',()=>{
  selectAvatar(characterPicker.value);
  characterPicker.blur();
});
get('naiwa-action').addEventListener('click',playNaiwaLaugh);
const carDialog=get('vehicle-dialog'),carInput=get('vehicle-input');
const playerPosition=()=>streetCharacter.root.visible?streetCharacter.root.position:camera.position;
let vehicleMessageTimer;
function vehicleMessage(text){
  const notice=get('vehicle-notice');
  clearTimeout(vehicleMessageTimer);
  notice.textContent=text;
  notice.hidden=false;
  vehicleMessageTimer=setTimeout(()=>{notice.hidden=true;},2600);
}
function updateVehicleUI(){
  get('vehicle-bar').hidden=!entered;
  get('vehicle-hud').hidden=!entered||!cars.driving;
  const wrecked=cars.driving&&cars.destroyed;
  document.body.classList.toggle('wrecked',wrecked);
  get('vehicle-camera').hidden=wrecked;
  get('vehicle-action').hidden=!cars.driving&&(cars.destroyed||!cars.nearby(playerPosition()));
  get('vehicle-action-label').textContent=cars.spec?.id==='helicopter'
    ? (cars.driving?'离机':'登机') : (cars.driving?'下车':'上车');
  if(!cars.driving)return;
  const kmh=Math.round(Math.abs(cars.speed)*3.6);
  get('vehicle-name').textContent=cars.spec.name;
  get('vehicle-view').textContent=cars.cockpit?'第一人称':'第三人称';
  get('vehicle-gear').textContent=wrecked?'×':cars.spec.id==='helicopter'
    ? (cars.airborne?Math.round(cars.flightHeight)+' m':'地面')
    : (kmh===0?'P':cars.speed<0?'R':'D');
  get('vehicle-speed').textContent=String(kmh);
  get('vehicle-meter').style.transform='scaleX('+Math.min(1,kmh/(cars.spec.limit*3.6))+')';
  get('vehicle-condition-row').hidden=cars.spec.id==='helicopter'||cars.spec.id==='ebike';
  get('vehicle-health').textContent=cars.health+'%';
  get('vehicle-condition').style.transform='scaleX('+cars.health/100+')';
  get('vehicle-hud').classList.toggle('damaged',cars.health<=40);
  get('vehicle-hud').classList.toggle('critical',cars.health<=20);
  get('vehicle-controls').hidden=wrecked;
  get('vehicle-wreck').hidden=!wrecked;
}
function syncDriving(){
  const flyingHelicopter=cars.driving&&cars.spec.id==='helicopter';
  document.body.classList.toggle('driving',cars.driving);
  document.body.classList.toggle('piloting',flyingHelicopter);
  get('vehicle-controls').textContent=flyingHelicopter
    ? '空格 上升 · Q 下降 · W S 前后飞 · A D 转向 · 松开悬停'
    : 'W 加速 · S 刹车 / 倒车 · A D 转向 · 空格 急刹 · Tab 换车';
  setFlying(flying);
  resize();
  if(cars.driving){
    get('touch-space').textContent=flyingHelicopter?'＋':'刹';
    get('touch-space').setAttribute('aria-label',flyingHelicopter?'上升':'刹车');
    cars.update(0,noCharacterKeys,nightActive);
  }else if(streetCharacter.root.visible){
    streetCharacter.update(0,noCharacterKeys,camera,minBounds,maxBounds);
  }
  yaw=camera.rotation.y;
  pitch=camera.rotation.x;
  updateVehicleUI();
  get('vehicle-notice').hidden=true;
}
function stopDriving(){
  if(!cars.driving)return;
  cars.park(true);
  setCharacterMode(false);
  syncDriving();
}
function toggleDriving(){
  if(!canMoveCamera())return;
  if(cars.driving){
    if(cars.airborne){vehicleMessage('按 Q 或触屏「－」降落，滑橇着地后可离机。');return;}
    if(streetCharacter.teleport){
      const p=cars.position;
      if(!cars.beside(streetCharacter.teleport)&&!(cars.destroyed&&
          streetCharacter.teleport([p.x,p.y,p.z],[p.x-Math.sin(cars.heading),p.y,p.z-Math.cos(cars.heading)]))){
        vehicleMessage(cars.destroyed?'附近没有落脚点，请按 Tab 换车。':'车旁空间不足，请把车开到开阔处。');
        return;
      }
      setCharacterMode(true);
    }else{
      camera.position.copy(cars.position);
      camera.position.x-=2*Math.cos(cars.heading);
      camera.position.z+=2*Math.sin(cars.heading);
      camera.position.y+=1.68;
      camera.rotation.set(0,cars.heading,0);
    }
    cars.park();
  }else{
    if(!cars.nearby(playerPosition())){
      vehicleMessage(touch.matches?'点左上角「换车」把车叫到身边。':'靠近车辆后按 F 上车，或按 Tab 换车。');
      return;
    }
    if(!cars.enter()){
      vehicleMessage('车辆已炸毁，按 Tab 刷一辆新车。');
      return;
    }
    setCharacterMode(false);
  }
  syncDriving();
}
function switchPerspective(){
  if(!canMoveCamera())return;
  if(cars.driving){
    cars.toggleView();
    resize();
    cars.update(0,noCharacterKeys,nightActive);
  }else if(!streetCharacter.root.visible){
    toggleStreetCharacter();
  }else{
    streetCharacter.setFirstPerson(!streetCharacter.firstPerson);
    streetCharacter.update(0,noCharacterKeys,camera,minBounds,maxBounds);
    yaw=camera.rotation.y;
  }
  updateVehicleUI();
}
function openCarDialog(){
  if(!canMoveCamera())return;
  pause();
  escapeArmed=false;
  get('vehicle-error').textContent='';
  carInput.value='';
  get('vehicle-dialog-note').textContent=cars.airborne?'按 Esc 关闭菜单，按 Q 降落后可换车。':cars.driving?'换车后车速归零，可以直接继续驾驶。'
    :'选好后靠近车辆，按 F 或点「上车」。';
  carDialog.showModal();
  if(touch.matches)get('vehicle-choices').firstElementChild?.focus();
  else carInput.focus();
}
function requestVehicle(choice){
  const error=get('vehicle-error');
  if(!choice){
    error.textContent='没有找到这款车，请检查名称或点选上方车型。';
    carInput.focus();
    return;
  }
  if(cars.airborne){
    error.textContent='请先降落直升机，再更换载具。';
    return;
  }
  if(!cars.spawn(choice,playerPosition(),yaw,nightActive)){
    error.textContent=choice.id==='helicopter'?'附近没有足够的旋翼空间，请移到开阔地面后重试。':'附近空间不足，请移到开阔路面后重试。';
    return;
  }
  carDialog.close();
  const p=cars.position;
  if(cars.driving){
    syncDriving();
  }else{
    // Keep the car in reach even when the command was issued over a rooftop.
    if(streetCharacter.root.visible&&!cars.nearby(playerPosition())&&!cars.beside(streetCharacter.teleport)){
      setCharacterMode(false);
    }
    if(streetCharacter.root.visible){
      streetCharacter.facePoint(p);
      streetCharacter.update(0,noCharacterKeys,camera,minBounds,maxBounds);
      yaw=camera.rotation.y;
    }else{
      if(!cars.nearby(camera.position)){
        const s=Math.sin(cars.heading),c=Math.cos(cars.heading);
        camera.position.set(p.x+s*5.6-c*2,p.y+2.1,p.z+c*5.6+s*2);
      }
      aimAt(p.x,p.y+.85,p.z);
    }
    updateVehicleUI();
    const action=choice.id==='helicopter'?'登机':'上车';
    vehicleMessage(choice.name+' 已就位 · '+(touch.matches?'点「'+action+'」':'按 F '+action));
  }
}
get('vehicle-form').addEventListener('submit',event=>{
  event.preventDefault();
  requestVehicle(findVehicle(carInput.value));
});
carInput.addEventListener('input',()=>{get('vehicle-error').textContent='';});
for(const choice of vehicleCatalog){
  const button=document.createElement('button');
  button.type='button';button.textContent=choice.name;
  button.addEventListener('click',()=>requestVehicle(choice));
  get('vehicle-choices').append(button);
}
get('vehicle-close').addEventListener('click',()=>carDialog.close());
get('vehicle-open').addEventListener('click',openCarDialog);
get('vehicle-camera').addEventListener('click',switchPerspective);
get('vehicle-action').addEventListener('click',toggleDriving);

get('capture-retry').addEventListener('click',()=>flightPointer.requestCapture());
window.addEventListener('keydown',event => {
  if(carDialog.open){
    if(event.isComposing)return;
    if(event.code==='Escape'){
      event.preventDefault();
      if(!event.repeat)carDialog.close();
    }else if(event.code==='Tab'&&event.repeat)event.preventDefault();
    return;
  }
  if(event.code==='Escape'){
    if(event.repeat||!canMoveCamera())return;
    const now=performance.now();lastEscKey=now;
    if(now-lastNativeUnlock<200)return;
    event.preventDefault();
    if(streetCharacter.root.visible&&!flying){returnToIntro();return;}
    if(flying||!escapeArmed){pause();armEsc();}
    else returnToIntro();
    return;
  }
  if (!canMoveCamera()) return;
  if(event.target?.closest?.('dialog[open], input:not([type=range]), textarea, select, [contenteditable=true]'))return;
  if(['Tab','KeyF','KeyV'].includes(event.code)&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&!event.isComposing){
    event.preventDefault();
    if(event.repeat)return;
    if(event.code==='Tab')openCarDialog();
    else if(event.code==='KeyF')toggleDriving();
    else switchPerspective();
    return;
  }
  if(cars.driving&&!motionKeys.has(event.code))return;
  const characterChoice=characterShortcuts.find(choice=>event.code==='Key'+choice.key);
  if(characterChoice||event.code==='Digit1'||event.code==='Numpad1'){
    if(event.repeat||event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||event.isComposing)return;
    if(!characterChoice&&!(streetCharacter.root.visible&&streetCharacter.isNaiwa))return;
    event.preventDefault();
    if(characterChoice)toggleAvatar(characterChoice);
    else playNaiwaLaugh();
    return;
  }
  if(event.code==='KeyP'){
    if(!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey){
      event.preventDefault();
      toggleStreetCharacter();
    }
    return;
  }
  if (!motionKeys.has(event.code)) return;
  if(lookKeys.has(event.code)&&((!flying&&!cars.driving&&!streetCharacter.root.visible)||event.target===timeInput))return;
  if (event.code==='Space' && !cars.driving && event.target.closest?.('button') && event.target!==get('start')) return;
  event.preventDefault();
  if(event.code==='Space'&&streetCharacter.root.visible&&!event.repeat)streetCharacter.jump();
  keys.add(event.code);
});
window.addEventListener('keyup',event=>keys.delete(event.code));
window.addEventListener('blur',()=>keys.clear());
document.querySelectorAll('#touch button').forEach(button => {
  button.addEventListener('pointerdown',event=>{
    button.setPointerCapture(event.pointerId);
    if(button.dataset.key==='Space'&&streetCharacter.root.visible)streetCharacter.jump();
    keys.add(button.dataset.key);
  });
  button.addEventListener('lostpointercapture',()=>keys.delete(button.dataset.key));
});

timeInput.addEventListener('input',()=>selectSceneTime(Number(timeInput.value)));
get('overview').addEventListener('click',()=>{
  pause();
  stopDriving();
  if(streetCharacter.root.visible){setCharacterMode(false);setFlying(false);}
  aerialView();
});
const streetNameAt = streetAtPosition();
const streetDialog = get('street-dialog');
const landmarkDialog = get('landmark-dialog');
function canMoveCamera(){return entered&&!streetDialog.open&&!landmarkDialog.open&&!carDialog.open;}
const query = get('street-query');
const results = get('street-results');
const normalizeStreet = value => value.toLowerCase().replace(/[\s·×（）()]/g,'');
const allStreetStops=[...cityCornerTowerStops,guanyunGateStop,...xiguanShopStops,...schoolSiteStops,...southLandmarkStops,...southCityStops,...westShoppingStops,...streetStops,...civicSiteStops,...westNeighbourStops,...regionalStops,...campusCommerceStops,...campusNeighbourhoodStops];
const shunchengTour=createShunchengTour(allStreetStops);
const newShunchengStops=shunchengTour.filter(s=>!allStreetStops.includes(s));
const heritageShortcuts=new Map();
for(const key of ['gutown-market','gutown-lacquer','gutown-lane','shuanglin','zhenguo','corner-nw','corner-ne','corner-sw','corner-se']){
  const button=get('visit-'+key);
  const stop=allStreetStops.find(p=>p.id===key||p.photoLandmark===key);
  if(!stop){button.hidden=true;continue;}
  button.title=stop.name;
  heritageShortcuts.set(stop,button.textContent);
  button.addEventListener('click',()=>visitStreet(stop));
}
const searchableRoads = new Map();
for (const [, , name, points] of citySurfaceRoads) {
  if (!name || allStreetStops.some(stop=>stop.name===name)) continue;
  const road = segments(points).reduce((longest,line)=>!longest||line.length>longest.length?line:longest,null);
  if (!road || (searchableRoads.get(name)?.length ?? 0)>=road.length) continue;
  const [x,z] = sample(road,.42), [tx,tz] = sample(road,.65);
  searchableRoads.set(name,{name,keywords:'',address:'道路位置来自地图',eye:[x,7,z],target:[tx,6,tz],length:road.length});
}
const streetRecords = [...allStreetStops,...newShunchengStops,...streetReviewStops,...atlasReviewStops,...searchableRoads.values()].map(stop=>({
  stop,search:normalizeStreet(stop.name+(stop.keywords??'')+(heritageShortcuts.get(stop)??'')),
}));
function visitStreet(stop) {
  streetDialog.close();
  if(!entered)showExperience();
  stopDriving();
  selectedStreetStop=stop.length ? null : stop;
  showWestShoppingRoute=westShoppingStops.includes(stop);
  lastStreetHUD=-Infinity;
  if(streetCharacter.root.visible&&stop.eye[1]<6&&streetCharacter.teleport(stop.eye,stop.target)){
    pause();
    return;
  }
  if(streetCharacter.root.visible){pause();setCharacterMode(false);setFlying(false);}
  aimFromStreet(stop.eye,stop.target);
  pause();
}
function visitLinkedReview(){
  if(!entered)return;
  const name=new URLSearchParams(globalThis.location?.hash?.slice(1)??'').get('review');
  if(!name)return;
  const stop=[...streetReviewStops,...atlasReviewStops].find(s=>s.name===name);
  if(stop)visitStreet(stop);
}
window.addEventListener('hashchange',visitLinkedReview);
function showStreetResults() {
  const term = normalizeStreet(query.value);
  const lookup = new URL('https://www.amap.com/ssr/embed/search');
  lookup.searchParams.set('city','140728');
  lookup.searchParams.set('keyword',query.value.trim() || '景林江米油糕');
  get('amap-lookup').href=lookup.href;
  get('street-directory').hidden=Boolean(term);
  const resultLimit = term === '街道验收' ? streetRecords.length : term === '顺城路全线' ? 24 : 12;
  const isBuildingGuide = term==='顺城路沿街建筑';
  get('shuncheng-guide-note').hidden=!isBuildingGuide;
  const found = isBuildingGuide ? shunchengTour : term
    ? streetRecords.filter(item=>item.search.includes(term)).slice(0,resultLimit).map(item=>item.stop)
    : allStreetStops.filter(stop=>stop.keywords!=='下西关街商户');
  results.replaceChildren();
  if (!found.length) results.textContent='地图里暂时没有这个名字。';
  for (const stop of found) {
    const choice=document.createElement('button');
    const name=document.createElement('strong');
    const address=document.createElement('small');
    name.textContent=stop.name;
    address.textContent=stop.address;
    choice.append(name,address);
    choice.addEventListener('click',()=>visitStreet(stop));
    results.append(choice);
  }
}
function openStreetSearch(initial='') {
  pause();
  if(!streetDialog.open) streetDialog.showModal();
  query.value=initial;
  showStreetResults();
  streetDialog.scrollTop=0;
  // Leave touch users enough room to see and tap the shortcuts.
  if(!touch.matches)query.focus({preventScroll:true});
}
get('minimap-streets').addEventListener('click',()=>openStreetSearch());
get('qixiang-entry').addEventListener('click',()=>visitStreet(qixiangStops[0]));
get('qixiang-overview').addEventListener('click',()=>visitStreet(qixiangStops[1]));
for(const {id} of schoolSites){
  const gateStop=schoolSiteStops.find(stop=>stop.id===`school-${id}-gate`);
  get(`school-${id}`).addEventListener('click',()=>visitStreet(gateStop));
}
get('west-neighbourhood').addEventListener('click',()=>visitStreet(westNeighbourStops[0]));
for(const stop of southLandmarkStops)get(`south-${stop.id}`).addEventListener('click',()=>visitStreet(stop));
for(const [i,stop] of westShoppingStops.entries())get(`west-shopping-${i}`).addEventListener('click',()=>visitStreet(stop));
for(const [i,id] of ['hospital','outlets','government','ziyuechen'].entries())get(`civic-${id}`).addEventListener('click',()=>visitStreet(civicSiteStops[i*2]));
get('shuncheng-buildings').addEventListener('click',()=>openStreetSearch('顺城路沿街建筑'));
for(const [id,offset] of [['shuncheng-prev',-1],['shuncheng-next',1]]){
  get(id).addEventListener('click',()=>{
    const index=shunchengTour.indexOf(selectedStreetStop);
    if(index>=0&&shunchengTour[index+offset])visitStreet(shunchengTour[index+offset]);
  });
}
get('shuncheng-guide').addEventListener('click',()=>openStreetSearch('顺城路全线'));
get('street-review-guide').addEventListener('click',()=>openStreetSearch('街道验收'));
get('street-search').addEventListener('submit',event=>{
  event.preventDefault();
  showStreetResults();
});
query.addEventListener('input',showStreetResults);

const landmarkUI = attachLandmarkUI({manager:landmarkManager,camera,canvas,world,pause,groundHeight:westGroundHeight,
  visit(record) {
    stopDriving();
    const photoStop=streetStops.find(stop=>stop.photoLandmark===record.id);
    if(photoStop){visitStreet(photoStop);return;}
    const [x,z]=record.position,[dx,dy,dz]=record.view;
    if(streetCharacter.root.visible){pause();setCharacterMode(false);setFlying(false);}
    aimFromStreet([x+dx,dy,z+dz],record.visitTarget??[x,record.height*.4,z]);
    pause();
  },
});

function resize() {
  const {clientWidth:w,clientHeight:h} = world;
  renderer.setSize(w,h,false);
  camera.aspect = w/Math.max(h,1);
  camera.fov = cars.cockpit ? 74 : camera.aspect<.85 ? 68 : 56;
  camera.near = cars.cockpit ? .06 : .25;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(world);
resize();

const directions = ['北','东北','东','东南','南','西南','西','西北'];
const movement = new T.Vector3();
const minimap = get('minimap');
const mapContext = minimap.getContext('2d');
const mapBackground = document.createElement('canvas');
mapBackground.width = minimap.width;
mapBackground.height = minimap.height;
const background = mapBackground.getContext('2d');
const mapPoint = (x,z) => [8+(x-west)/(east-west)*144,8+(z-north)/(south-north)*144];
function mapLine(points,color,width) {
  background.beginPath();
  points.forEach(([x,z],index) => background[index ? 'lineTo' : 'moveTo'](...mapPoint(x,z)));
  background.strokeStyle=color;
  background.lineWidth=width;
  background.stroke();
}
background.fillStyle='#26332b';
background.fillRect(0,0,160,160);
for (const [,width,,points] of citySurfaceRoads) mapLine(points,width>=7?'#a9a58b':'#58675a',width>=7?1:.55);
for (const route of mapData.shunchengWays) mapLine(route,'#e7dac0',1.2);
mapLine(mapData.wall,'#e5ba80',1.6);
mapLine(schoolBoundary,'#c6d7d2',1.1);
for(const line of schoolStreetMapLines)mapLine(line,'#a9a58b',1);
for(const campus of schoolSites)mapLine([...campus.boundary,campus.boundary[0]],'#b1dfcd',1.6);
for(const site of westSiteSurveys)mapLine([...site.boundary,site.boundary[0]],'#c6d7d2',1.1);
for(const r of landmarkRecords.filter(r=>r.site?.outside))mapLine([...r.ring,r.ring[0]],'#e5ba80',2.3);
background.fillStyle='#f4e4c8';
background.font='12px system-ui';
background.fillText('北',140,15);

function updateMap() {
  const origin=cars.driving?cars.position:camera.position;
  const [x,z] = mapPoint(origin.x,origin.z);
  mapContext.drawImage(mapBackground,0,0);
  if(showWestShoppingRoute){
    mapContext.beginPath();
    westShoppingRoute.forEach(([x,z],i)=>mapContext[i?'lineTo':'moveTo'](...mapPoint(x,z)));
    mapContext.strokeStyle='#ffd379';mapContext.lineWidth=1.8;mapContext.stroke();
  }
  mapContext.save();
  mapContext.translate(Math.min(154,Math.max(6,x)),Math.min(154,Math.max(6,z)));
  mapContext.rotate(cars.driving?-cars.heading:-yaw);
  mapContext.beginPath();
  mapContext.moveTo(0,-6);
  mapContext.lineTo(4,4);
  mapContext.lineTo(-4,4);
  mapContext.closePath();
  mapContext.fillStyle='#fff0b1';
  mapContext.fill();
  mapContext.restore();
}
let shadowRegion='';
const shadowRight=new T.Vector3(),shadowUp=new T.Vector3(),shadowCenter=new T.Vector3();
function updateStreetShadow(){
  const {x,y,z}=camera.position;
  const close=y-westGroundHeight(x,z)<150;
  const cx=close?Math.round(x/32)*32:x,cz=close?Math.round(z/32)*32:z;
  const regionX=close?cx:Math.round(cx/256)*256,regionZ=close?cz:Math.round(cz/256)*256,key=`${close}:${regionX}:${regionZ}:${lightingRevision}`;
  if(key===shadowRegion)return;shadowRegion=key;
  const ground=westGroundHeight(regionX,regionZ),radius=close?220:1600;
  shadowCenter.set(regionX,ground,regionZ);
  // Snap in LIGHT space, not world space, so stationary masonry does not shimmer
  // when the viewer crosses a shadow-region boundary.
  shadowRight.crossVectors(T.Object3D.DEFAULT_UP,sunDirection).normalize();
  shadowUp.crossVectors(sunDirection,shadowRight).normalize();
  const texel=radius*2/shadowResolution;
  for(const axis of [shadowRight,shadowUp]){const v=shadowCenter.dot(axis);shadowCenter.addScaledVector(axis,Math.round(v/texel)*texel-v);}
  sun.target.position.copy(shadowCenter);sun.position.copy(shadowCenter).addScaledVector(sunDirection,close?650:1700);
  moon.target.position.copy(shadowCenter);moon.position.copy(shadowCenter).addScaledVector(currentClock.moonDirection,900);
  Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,far:close?1350:3400});sun.shadow.camera.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate=true;
}
let lastFrame = performance.now();
let lastStreetHUD=-Infinity, previousTourIndex=-1;
function updateStreetHUD(now,altitude){
  if(now-lastStreetHUD<70)return;
  lastStreetHUD=now;
  updateVehicleUI();
  get('altitude').textContent = altitude.toFixed(1);
  get('compass').textContent = directions[(Math.round(-yaw/(Math.PI/4))%8+8)%8];
  updateMap();
  const {x,z}=camera.position;
  const stopDistance=stop=>Math.hypot(x-stop.eye[0],z-stop.eye[2]);
  if(selectedStreetStop&&stopDistance(selectedStreetStop)>55)selectedStreetStop=null;
  const nearby=altitude<85?allStreetStops.filter(stop=>stopDistance(stop)<33):[];
  const localStop=altitude<85&&(selectedStreetStop||
    nearby.reduce((closest,stop)=>!closest||stopDistance(stop)<stopDistance(closest)?stop:closest,null));
  const label=altitude<120&&(localStop?.name||streetNameAt(x,z));
  const tourIndex=selectedStreetStop?shunchengTour.indexOf(selectedStreetStop):-1;
  get('shuncheng-step').hidden=tourIndex<0;
  if(tourIndex>=0&&tourIndex!==previousTourIndex){
    const [x,,z]=selectedStreetStop.target;
    const [lng,lat]=wgs84ToGcj02(...localToGeographic([x,z]));
    get('shuncheng-satellite').href='https://www.amap.com/ssr/embed/view?lng='+lng.toFixed(6)+'&lat='+lat.toFixed(6)+'&zoom=18&maptype=satellite&platform=pc';
    get('shuncheng-position').textContent=(tourIndex+1)+' / '+shunchengTour.length;
    get('shuncheng-prev').disabled=tourIndex===0;
    get('shuncheng-next').disabled=tourIndex===shunchengTour.length-1;
  }
  previousTourIndex=tourIndex;
  get('street-location').hidden=!label;
  if(label){
    get('street-name').textContent=label;
    get('street-note').textContent=localStop?.address||'';
  }
}
function render(now) {
  if(pendingClock){lighting(pendingClock);pendingClock=null;}
  const elapsed=now-lastFrame,dt=Math.max(0,Math.min(elapsed/1000,.05));
  adjustRenderScale(elapsed);
  lastFrame = now;
  let altitude;
  if(cars.driving){
    const carDt=canMoveCamera()?Math.max(0,Math.min(elapsed/1000,.15)):0;
    const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
    if([...lookKeys].some(key=>keys.has(key)))cars.turn(axis('ArrowRight','ArrowLeft')*520*carDt,axis('ArrowDown','ArrowUp')*480*carDt);
    const impact=cars.update(carDt,keys,nightActive);
    if(impact){
      if(cars.destroyed){
        keys.clear();
        get('touch').hidden=true;
        resize();
        get('help').textContent='车辆已炸毁 · F 下车 · Tab 更换车辆';
        get('vehicle-notice').hidden=true;
      }else{
        vehicleMessage('碰撞 · 耐久 −'+impact.loss+'%'+(cars.health<=40?' · 车况危险':''));
      }
      updateVehicleUI();
    }
    yaw=camera.rotation.y;
  }else cars.update(canMoveCamera()?dt:0,noCharacterKeys,nightActive);
  if(streetCharacter.root.visible){
    const activeKeys=canMoveCamera()?keys:noCharacterKeys;
    const axis=(positive,negative)=>Number(activeKeys.has(positive))-Number(activeKeys.has(negative));
    // Character movement substeps collision and gait together on slow frames.
    // Discard long pauses (e.g. returning from a background tab).
    const characterDt=Math.max(0,Math.min(elapsed/1000,.15));
    turn(axis('ArrowRight','ArrowLeft')*520*characterDt,axis('ArrowDown','ArrowUp')*480*characterDt);
    streetCharacter.update(characterDt,activeKeys,camera,minBounds,maxBounds);
    yaw=camera.rotation.y;
  } else if (!cars.driving&&keys.size&&canMoveCamera()) {
    const axis = (positive,negative) => Number(keys.has(positive))-Number(keys.has(negative));
    turn(axis('ArrowRight','ArrowLeft')*520*dt,axis('ArrowDown','ArrowUp')*480*dt);
    movement.set(axis('KeyD','KeyA'),axis('Space','KeyQ'),-axis('KeyW','KeyS'));
    movement.applyAxisAngle(T.Object3D.DEFAULT_UP,yaw).normalize();
    const boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const previousGround=landscapeWalkingHeight(camera.position.x,camera.position.z,camera.position.y-1.65);
    const previousAltitude=camera.position.y-previousGround;
    const speed = boost ? 255 : T.MathUtils.clamp(8+previousAltitude*.42,8,103);
    camera.position.addScaledVector(movement,speed*dt);
    camera.position.clamp(minBounds,maxBounds);
    const ground=landscapeWalkingHeight(camera.position.x,camera.position.z,previousGround);
    altitude=T.MathUtils.clamp(previousAltitude+movement.y*speed*dt,1.65,maxBounds.y);
    camera.position.y=ground+altitude;
  }
  if(entered&&now-lastStreetHUD>=70)updateStreetHUD(now,altitude??camera.position.y-landscapeWalkingHeight(camera.position.x,camera.position.z));
  daySky.position.copy(camera.position);
  landmarkUI.update(now);
  streetLighting.update(camera,now);
  school.update(camera,now);
  westSites.forEach(site=>site.update(camera,now));
  southLandmarks.forEach(site=>site.update(camera));
  if(regionalCity.update(camera,now)){characterPavement.invalidate();weather.refresh();renderer.shadowMap.needsUpdate=true;}
  updateRegionalStatus();
  if(qixiangBlock.update(camera))renderer.shadowMap.needsUpdate=true;
  if(oldTownStreets.update(camera,now))renderer.shadowMap.needsUpdate=true;
  if(wenjingRoadside.updateTrees(camera.position))renderer.shadowMap.needsUpdate=true;
  if(yingxunPark.update(camera,now))renderer.shadowMap.needsUpdate=true;
  if(moatLandscape.update(camera,now))renderer.shadowMap.needsUpdate=true;
  if(ringCommerce.update(camera))renderer.shadowMap.needsUpdate=true;
  if(campusNeighbourhood.update(camera))renderer.shadowMap.needsUpdate=true;
  if(campusCommerce.update(camera))renderer.shadowMap.needsUpdate=true;
  if(guchengStation.update(camera))renderer.shadowMap.needsUpdate=true;
  pedestrians.update(Math.max(0,Math.min(elapsed/1000,.15)),entered);
  updateStreetShadow();
  sun.intensity=baseSunIntensity+weather.flash(now);
  springFestival?.update(camera);
  waterfront.update(now);
  if(seasons.update(now,nightActive)){weather.refresh();weather.invalidate();renderer.shadowMap.needsUpdate=true;}
  weather.update(now,nightActive);
  renderer.render(scene,camera);
}
if(renderer.compileAsync){
  if(pendingClock){lighting(pendingClock);pendingClock=null;}
  for(const asset of Object.values(streetAssets)){
    if(asset)await renderer.compileAsync(asset.scene,camera,scene).catch(error=>console.warn('角色渲染预热失败',error));
  }
}
renderer.setAnimationLoop(render);
get('start').disabled = false;
get('start').textContent = '进入平遥online';
