import {cornerStops} from './neighbourhood-corners.js';
import {schoolVisits,createSchoolThreshold,schoolActionAt,buildSchoolInterior,createSchoolGuide} from './school-interiors.js';
import {oldTownFrontages} from './old-town-streets-data.js';
import {addWalkingStreetGates,walkingGateStops} from './walking-street-gates.js';
import {createSeatedAvatar} from './seated-avatar.js';
import {indexRadarBuildings,indexRadarRoads} from './street-life-rules.js';
import {createShopPurchases} from './shop-purchase.js';
import {createSupplyDepot} from './supply-depot.js';
import {pancakeStop,createPancakeMorning} from './pingyao-mornings.js';
import {lanternShowStop,createYingxunShow} from './yingxun-show.js';
import {createYingxunAudience,pingyaoMinutes} from './yingxun-audience.js';
import {wenhuaHotel,wenhuaLobby} from './wenhua-hotel.js';
import {courtyardHotel,courtyardHotelLobby} from './pingyao-hotel.js';
import {isTheaterAnnex,theaterHallBarriers} from './theater-lobby.js';
import {createTownTrails} from './town-trails.js';
import {liuxiStops} from './liuxi-fronts.js';
import {addCommunityCourts,yardStops,villageArchStops} from './community-courts.js';
import {createStaticTreeLOD} from './vegetation.js';
import {createOpenLand} from './open-land.js';
import {trackStreetActors} from './fixed-lighting.js';
import {createWestMeals,createWestSweeper,mealStops} from './west-meals.js';
import {createStreetAudio} from './street-audio.js';
import {activityProfile} from './city-activity.js';
import {createTourStations} from './tour-stations.js';
import {createTownBusiness,checkBusinessTrip,townJobs,townStops,shopPrice,shopSupplies,tourGuidance,supplyCorridor} from './local-business.js';
import {createSchoolCrowd,dismissalStops,schoolGateNote} from './school-crowd.js';
import {createJunctionLife,junctionReview} from './junction-life.js';
import {localMapPoint} from './street-life-rules.js';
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
import {createPedestrianView,createAvatarClearance,createPavementSampler,createStreetPlayer,loadStreetModel,streetAvatarCatalog} from './street-character.js';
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
import {sample, segments,pointInRing} from './geography.js';
import {applyWeatherSky,createDaySky,sceneClock} from './sky.js';
import {createCityWeather,sceneWeatherProfiles} from './weather.js';
import {setPedestrianClimate} from './seasonal-clothing.js';
import {createCitySeasons} from './seasons.js';
import {beijingCalendar,springDay} from './beijing-calendar.js';
import {createSpringFestival} from './spring-festival.js';
import {stableDepthOptions,adaptiveRenderScale,adaptiveStreetRange,warmStreetPrograms} from './render-stability.js';
import {isLandmarkParcel,landmarkRecords} from './landmarks/data.js';
import {createFlightPointer} from './flight-pointer.js';
import {createBikeTraffic} from './bike-traffic.js';
import {indexBikeParking} from './bike-parking.js';
import {createDriving,findVehicle,vehicleCatalog} from './driving.js';
import {createPedestrians} from './pedestrians.js';
import {lifeController} from './life-motion.js';
import {setupPedestrianDialogue} from './pedestrian-dialogue.js';
import {attachFullscreen} from './fullscreen.js';
import {createLandmarkManager, attachLandmarkUI} from './landmarks/LandmarkManager.js';

const get = id => document.getElementById(id);
const browsing=globalThis.location?.pathname==='/browse';
const world = get('world');
const touch = matchMedia('(pointer:coarse)');
const mobileDevice=touch.matches;
const renderCanvas=document.createElement('canvas');
const renderContext=renderCanvas.getContext('webgl2',{antialias:!mobileDevice});
const renderer = new T.WebGLRenderer({canvas:renderCanvas,context:renderContext,antialias:!mobileDevice,...stableDepthOptions(renderContext)});
const maximumPixelRatio=Math.min(window.devicePixelRatio||1,mobileDevice?1.1:1.8);
renderer.setPixelRatio(maximumPixelRatio);
const adjustRenderScale=adaptiveRenderScale(maximumPixelRatio,ratio=>{renderer.setPixelRatio(ratio);weather.setQuality(ratio/maximumPixelRatio);},{minimumRatio:mobileDevice?.65:1});
renderer.shadowMap.enabled = !mobileDevice;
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
sun.castShadow = !mobileDevice;
const shadowResolution=Math.min(mobileDevice?1024:3072,renderer.capabilities?.maxTextureSize??3072);
sun.shadow.mapSize.set(shadowResolution,shadowResolution);
Object.assign(sun.shadow.camera,{left:-1300,right:1300,top:1300,bottom:-1300,near:1,far:2500});
sun.shadow.normalBias = .055;
sun.shadow.bias = -.00002;
sun.shadow.radius = 1.8;
const moon=new T.DirectionalLight('#a9c3ef',0);moon.name='场景月光';
scene.add(sun,sun.target,moon,moon.target,sky,daySky);
// Fetch and decode both characters during the city construction checkpoints.
const assetsReady=Promise.all(streetAvatarCatalog.map(async model=>{
  const asset=await loadStreetModel(model).catch(error=>{console.warn(model.name+'模型载入失败',error);return null;});
  return [model.id,asset];
}));
const travel=globalThis.pingyaoTravel;
let mapStages=0;
const {lighting:fixedLights,arterials,ancientPlots,yingxunPark,wenjingRoadside,boulevards,frontagePaving,setNight:setCityNight,streetLighting,school,westSites,westLink,southCity,southLandmarks,regionalCity,guchengStation,qixiangBlock,oldTownStreets,moatLandscape,ringCommerce,campusCommerce,campusNeighbourhood,waterfront} = await buildCity(scene,{fixedLighting:true,onProgress:label=>{
  get('start').textContent=label;
  travel?.stage(label,12+Math.floor(65*++mapStages/(mapStages+15)));
}});
travel?.stage('正在加载街景…',80);
addCommunityCourts(scene);
const landmarkManager = createLandmarkManager(scene,{onChange:()=>{renderer.shadowMap.needsUpdate=true;}});
landmarkManager.loadAll();
fixedLights?.bind(scene);
const updateShow=createYingxunShow(landmarkManager.entries.get('wall').object);
landmarkManager.registerExternal(schoolLandmarkRecord,school.root,school.dispose);
for(const site of westSites)landmarkManager.registerExternal(site.record,site.root,site.dispose);
const updateStaticTrees=createStaticTreeLOD(scene);
const seasons=createCitySeasons(scene,renderer,camera);
const weather=createCityWeather(scene,renderer,camera);
const seasonSelect=get('season-select');
let calendarDate,localDay;
function refreshDate(ms){
  localDay=Math.floor((ms+28800000)/86400000);
  calendarDate=beijingCalendar(ms);
  if(seasonSelect.value==='auto')seasons.setSeason(calendarDate.season,ms);
}
refreshDate(Date.now());
seasonSelect.addEventListener('change',()=>{
  if(seasonSelect.value==='auto')refreshDate(Date.now());
  else seasons.setSeason(seasonSelect.value);
  selectSceneTime(currentClock.minutes,beijingClock.checked);
  weather.refresh();weather.invalidate();
});
if(seasonSelect.value!=='auto')seasons.setSeason(seasonSelect.value||'summer');
let springFestival;
let lightingRevision=0,pendingClock,currentClock,nightActive,baseSunIntensity=0;
const sunDirection=new T.Vector3();
const timeInput=get('scene-time'),timeValue=get('scene-time-value');
const quickTime=browsing?get('quick-time'):null;
scene.background=new T.Color();
scene.fog=new T.FogExp2('#cae9ff',.00017);
const adjustStreetRange=adaptiveStreetRange(camera,daySky,scene.fog);
const beijingClock=get('beijing-clock');
beijingClock.addEventListener('change',()=>{if(beijingClock.checked)selectSceneTime(pingyaoMinutes(Date.now()),true);});
function selectSceneTime(minutes,synced=false){
  if(!synced)beijingClock.checked=false;
  // Season previews use the middle month. The automatic setting uses
  // today's Beijing date, including when scrubbing the time slider.
  const month={winter:0,spring:3,summer:6,autumn:9}[seasonSelect.value];
  const date=month===undefined?localDay*86400000:Date.UTC(new Date(localDay*86400000).getUTCFullYear(),month,15);
  const clock=sceneClock(minutes,date);
  timeInput.value=String(clock.minutes);
  timeInput.setAttribute('aria-valuetext',`${clock.clock} ${clock.period}`);
  timeValue.textContent=`${clock.clock} · ${clock.period}`;
  if(quickTime)get('quick-clock').textContent=clock.clock;
  currentClock=clock;
  pendingClock=clock;
}
function lighting(clock) {
  const profile=weather.profile,tint=applyWeatherSky(scene,daySky,clock,profile);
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
  setCityNight(nightActive,landmarkManager);
  springFestival?.setNight(nightActive);
}
const selectedWeather=Object.keys(sceneWeatherProfiles).find(mode=>get(`weather-${mode}`)?.checked);
weather.setMode(selectedWeather??'clear');
if(beijingClock.checked)selectSceneTime(pingyaoMinutes(Date.now()),true);
else selectSceneTime(Number(timeInput.value||840));
lighting(pendingClock);
pendingClock=null;
warmStreetPrograms(renderer,scene,camera);
for(const mode of Object.keys(sceneWeatherProfiles)){
 const option=get(`weather-${mode}`);
 option?.addEventListener('change',()=>{if(option.checked){weather.setMode(mode);pendingClock=currentClock;}});
}
const festivalSelect=get('festival-select');
const updateFestival=()=>{
  const selected=festivalSelect.value==='spring'||(festivalSelect.value==='auto'&&springDay(calendarDate.festival));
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
let entered=false,flying=false;
const schoolTours=schoolVisits();
const schoolThreshold=createSchoolThreshold(),approachFrom=new T.Vector3();
scene.add(schoolThreshold);
let markedVisit=null;
function markSchoolEntrance(action){
  // Only show a guide for a tour selected by the player. Ordinary trips,
  // flyovers and drives through campus must not trigger a scene change.
  const stop=action?.inside&&selectedStreetStop===action.stop?action.stop:null;
  if(stop&&markedVisit!==stop){
    const {x,z,yaw}=stop.entry;
    const ground=landscapeWalkingHeight(x,z);
    schoolThreshold.position.set(x,Math.max(ground+.32,characterPavement(x,z)+.08),z);
    schoolThreshold.rotation.y=yaw;
  }
  markedVisit=stop;
  schoolThreshold.visible=!!stop;
}
const schoolVisitPanel=get('school-visit'),schoolButton=get('school-action');
const schoolMap=get('school-map'),schoolMapToggle=get('school-map-toggle');
const schoolInteract=get('school-interact'),schoolBack=get('school-back');
schoolBack.addEventListener('click',()=>{
  if(interior)interior.endInspection();
  schoolBack.blur();
});
let interior=null,indoorGuide=null;
function controlLabel(key,label){return touch.matches?label:key+' · '+label;}
schoolInteract.addEventListener('click',()=>{
  if(interior&&canMoveCamera())useIndoorExhibit();
  schoolInteract.blur();
});
function useIndoorExhibit(){
  interior.interact();
  if(interior.view!==interior.camera)showIndoorGuide(false);
}
function showIndoorGuide(open){
  schoolMap.hidden=!open;
  schoolMapToggle.setAttribute('aria-expanded',String(open));
  schoolMapToggle.textContent=controlLabel('H',open?'收起':'导览');
}
schoolMapToggle.addEventListener('click',()=>{
  if(interior)showIndoorGuide(schoolMap.hidden);
  schoolMapToggle.blur();
});
function nearbySchoolAction(){
  if(!entered||cars.driving||business.job)return null;
  const pos=playerPosition();
  return schoolActionAt(schoolTours,pos,pos.y-landscapeWalkingHeight(pos.x,pos.z));
}
function showSchoolAction(){
  const action=nearbySchoolAction();
  markSchoolEntrance(action);
  schoolVisitPanel.hidden=!action;
  if(action)schoolButton.textContent=controlLabel('B',action.inside?'进入教学楼':'前往校内楼前');
}
function leaveSchool(){
  if(!interior)return;
  if(!flying&&flightPointer.mode==='touch')flightPointer.release();
  interior.dispose();interior=null;keys.clear();
  showIndoorGuide(false);schoolMapToggle.hidden=schoolInteract.hidden=schoolBack.hidden=true;indoorGuide=null;
  document.body.classList.toggle('in-school',false);
  get('school-guide').hidden=true;
  lastStreetHUD=-Infinity;
  showSchoolAction();
  setFlying(flying);
}
function useSchoolAction(){
  if(!canMoveCamera())return;
  if(interior){leaveSchool();return;}
  const action=nearbySchoolAction();
  if(!action)return;
  if(!action.inside){visitStreet(action.stop);return;}
  const stop=action.stop;
  interior=buildSchoolInterior(stop,nightActive,weather.root.userData.mode,seasons.season);
  indoorGuide=createSchoolGuide(stop,schoolMap);
  schoolMapToggle.hidden=false;schoolBack.hidden=true;
  schoolBack.textContent=controlLabel('Esc','退出特写');
  get('school-route').hidden=false;
  showIndoorGuide(false);
  keys.clear();
  document.body.classList.toggle('in-school',true);
  get('school-route').textContent=indoorGuide.hint(interior.room,touch.matches);
  get('school-guide').hidden=schoolVisitPanel.hidden=false;
  schoolButton.textContent=controlLabel('B','返回校园');
  resize();
}
schoolButton.addEventListener('click',()=>{useSchoolAction();schoolButton.blur();});
function renderInterior(dt){
  const {camera:eye,scene:roomScene}=interior;
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
  if(canMoveCamera()){
    turn(axis('ArrowRight','ArrowLeft')*500*dt,axis('ArrowDown','ArrowUp')*500*dt);
    const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?3.6:2.1;
    movement.set(axis('KeyD','KeyA'),0,axis('KeyS','KeyW')).normalize()
      .applyAxisAngle(T.Object3D.DEFAULT_UP,eye.rotation.y).multiplyScalar(speed*dt);
    interior.walk(movement.x,movement.z);
    if(interior.atExit){leaveSchool();return;}
  }
  const label=roomScene.name.split(' · ')[0]+' · '+interior.room;
  if(get('school-room').textContent!==label){
    get('school-room').textContent=label;
    get('school-route').textContent=indoorGuide.hint(interior.room,touch.matches);
  }
  streetAudio.update(camera,cars,Number(timeInput.value),weather.root.userData.mode,false);
  const action=interior.action;
  if(schoolInteract.hidden===!!action)schoolInteract.hidden=!action;
  const actionLabel=action&&controlLabel('E',action);
  if(actionLabel&&schoolInteract.textContent!==actionLabel)schoolInteract.textContent=actionLabel;
  indoorGuide.draw(eye);
  interior.animate(dt);
  interior.prepareView(renderer);
  const view=interior.view,close=view!==eye;
  if(schoolBack.hidden===close){
    schoolBack.hidden=!close;schoolMapToggle.hidden=close;
    get('school-route').hidden=close;
  }
  renderer.render(roomScene,view);
}
const streetAssets=Object.fromEntries(await assetsReady);
const updateActorLights=trackStreetActors(scene);
const shunchengFootprints=createShunchengLayout();
const characterBuildings=mapData.buildings.filter(b=>!isTheaterAnnex(b)&&
  b!==guanfengBuilding&&b!==marketTowerBuilding&&b!==southwestPassageBuilding&&!shunchengFootprints.intersects(b[2]))
  .map(([,height,footprint])=>[footprint,height]);
characterBuildings.push(...theaterHallBarriers);
// Campus and shop records use rings or oriented dimensions, while ordinary
// buildings may use footprints. All of them must stop the player and camera.
for(const record of collectBuildingRecords(scene)){
  const {x,z,w,d,angle=0,height}=record;
  const footprint=record.ring??record.footprint??(
    [x,z,w,d].every(Number.isFinite)?clearanceRect(x,z,w,d,angle):null);
  if(record.id===wenhuaHotel.host)characterBuildings.push([footprint,height,[wenhuaLobby],[6.54]]);
  else if(record.id===courtyardHotel.host)characterBuildings.push([footprint,height,[courtyardHotelLobby],[4.27]]);
  else characterBuildings.push([footprint,height,record.holes,record.holeHeights]);
}
const buildingBlocked=createAvatarClearance(characterBuildings,landscapeWalkingHeight);
const walkingGates=addWalkingStreetGates(scene);
const characterBlocked=(x,y,z,groundY,vehicle)=>walkingGates.blocked(x,y,z,vehicle)||buildingBlocked(x,y,z)||gongjiMasonryBlocks(x,y,z)||yingxunMasonryBlocks(x,y,z)||yingxunPlantBedBlocks(x,y,z)||yingxunCourtPostBlocks(x,y,z)||fengyiMasonryBlocks(x,y,z)||guanfengMasonryBlocks(x,y,z)||marketTowerMasonryBlocks(x,y,z)||southwestPassageBlocks(x,y,z)||wenmiaoScreenBlocks(x,y,z)||liugenMasonryBlocks(x,y,z)||guchengStationForecourtBlocks(x,y,z)||(y<9.1&&stationFacadeLampBlocks(x,z));
const bikeParking=indexBikeParking(scene);
const characterPavement=createPavementSampler(scene,landscapeWalkingHeight);
const [west,north,east,south] = cityExperienceBounds;
const minBounds=new T.Vector3(west-220,1.65,north-220), maxBounds=new T.Vector3(east+220,3600,south+750);
const seatedAvatars=new Map();
function bikeRider(){
  const id=streetCharacter.avatarId;
  if(!streetAssets[id])return null;
  const skin=streetCharacter.ridingSkin();
  if(!seatedAvatars.has(id))seatedAvatars.set(id,createSeatedAvatar(streetAssets[id],id,skin));
  return seatedAvatars.get(id);
}
const cars=createDriving({scene,camera,traveller:streetAssets.traveller,bikeRider,roads:[...yonganNavigation(citySurfaceRoads),yuebiPublicLane,...pingyaoInterchangeNavigation,...tollPlazaDrivingLanes],pavement:characterPavement,ground:landscapeWalkingHeight,
  blocked:characterBlocked,min:minBounds,max:maxBounds,belowGradeRoad:liugenBelowGradeRoad});
const streetCharacter=createStreetPlayer(scene,landscapeWalkingHeight,streetAssets,
  (x,y,z)=>characterBlocked(x,y,z)||cars.contains(x,y,z),characterPavement);
const pedestrianView=createPedestrianView(camera);
streetCharacter.life??=lifeController(streetCharacter,characterPavement,characterBlocked,()=>{});
const updateBikeTraffic=createBikeTraffic({scene,roads:citySurfaceRoads,ground:landscapeWalkingHeight,pavement:characterPavement,
  blocked:characterBlocked,cars,player:streetCharacter.root,view:pedestrianView});
const pedestrians=createPedestrians({scene,camera,world,view:pedestrianView,roads:citySurfaceRoads,walkways:[...boulevards.map(b=>b.walkway),frontagePaving.walkway],asset:streetAssets.traveller,
  ground:landscapeWalkingHeight,pavement:characterPavement,blocked:characterBlocked,cars,
  player:streetCharacter.root,minutes:()=>Number(timeInput.value),phrases:setupPedestrianDialogue(),
  weather:()=>pedestrianWeather,wave:()=>streetCharacter.life?.name==='wave'});
const updateSweeper=createWestSweeper(scene,streetAssets.traveller,cars,pedestrianView);
const updateAudience=createYingxunAudience(scene,streetAssets.traveller,pedestrianView);
const updatePancakes=createPancakeMorning(scene);
let landShadowDirty=false;
// Keep the original residential windows ready throughout the street
// camera's minimum range, independently of the moving detail tiles.
const residentialRange=1350;
const updateLand=createOpenLand(scene,(x,z,size)=>{
  characterPavement.invalidateRegion(x,z,size);
  const pos=camera.position;
  const distance=Math.max(Math.abs(pos.x-x-size/2),Math.abs(pos.z-z-size/2))-size/2;
  if(distance<360||pos.y>=150)landShadowDirty=true;
  if(distance<55)renderer.shadowMap.needsUpdate=true;
},fixedLights);
const updateMeals=createWestMeals(scene,streetAssets.traveller,cars,characterPavement,pedestrianView);
const updateStudents=createSchoolCrowd(scene,streetAssets.traveller,landscapeWalkingHeight,characterPavement,cars,pedestrianView);
const updateJunction=createJunctionLife(scene,citySurfaceRoads,landscapeWalkingHeight,streetAssets.traveller,cars,pedestrianView);
const streetAudio=createStreetAudio(get('street-audio'),scene.getObjectByName('下西关街动态交通'),scene.getObjectByName('下西关街 · 餐时市集'),
  {volume:get('street-volume'),crowd:scene.getObjectByName('街道路人'),localTraffic:scene.getObjectByName('平遥街头骑行')});
let localActivity,localActivityKey,latestReport,pedestrianWeather;
function updatePedestrianWeather(ms){
  const automatic=seasonSelect.value==='auto';
  const live=automatic&&beijingClock.checked&&latestReport&&get('weather-live')?.checked&&
    Math.abs(ms-(latestReport.observed??latestReport.time))<3600000;
  const mode=weather.root.userData.mode,minutes=currentClock.minutes;
  const report=live?latestReport:undefined;
  if(pedestrianWeather?.minutes===minutes&&pedestrianWeather.mode===mode&&pedestrianWeather.report===report&&
    pedestrianWeather.season===seasons.season&&pedestrianWeather.day===localDay&&pedestrianWeather.automatic===automatic)return;
  pedestrianWeather={...report,report,mode,minutes,season:seasons.season,automatic,day:localDay,time:automatic?ms:undefined};
  pedestrianWeather.outdoorTemperature=setPedestrianClimate(scene,pedestrianWeather);
}
function localStreetActivity(ms){
  const mode=weather.root.userData.mode,minutes=Number(timeInput.value);
  const festival=festivalSelect.value==='auto'?calendarDate.festival:festivalSelect.value==='spring'?'春节':'';
  const temperature=pedestrianWeather.temperature;
  const key=minutes+mode+festival+seasons.season+localDay+'/'+temperature;
  if(localActivityKey!==key){
    const date=new Date(ms+28800000);
    localActivityKey=key;
    localActivity=activityProfile({minutes,temperature,season:seasons.season,festival,day:date.getUTCDate(),
      month:date.getUTCMonth()+1,weekday:date.getUTCDay()},mode);
  }
  localActivity.outdoorTemperature=pedestrianWeather.outdoorTemperature;
  localActivity.night=nightActive;
  return localActivity;
}
const business=createTownBusiness();
const trails=createTownTrails(get,camera,cars,(stop,time)=>{
  selectSceneTime(time);visitStreet(stop);
},()=>currentClock.minutes,business,scene,()=>streetAudio.chime());
const updateDepot=createSupplyDepot(scene,business,characterPavement);
const updateTourStations=createTourStations(scene,citySurfaceRoads,streetAssets.traveller,landscapeWalkingHeight,characterPavement,business,cars,pedestrianView);
const jobPanel=get('job-panel'),jobHint=get('job-hint');
const purchases=createShopPurchases(scene,business);
const purchaseAction=get('purchase-action'),purchaseNotice=get('purchase-notice');
function nearbyOffer(){
  return !interior&&canMoveCamera()&&!cars.driving?purchases.offerAt(playerPosition()):undefined;
}
function updatePurchases(now){
  const offer=nearbyOffer();
  purchases.update(camera.position,entered,offer,now);
  purchaseAction.hidden=offer===undefined;
  if(offer!==undefined){
    const [name,,,,price]=townJobs[offer];
    const label=controlLabel('E','购买'+name+' · '+shopPrice(price));
    if(purchaseAction.textContent!==label)purchaseAction.textContent=label;
  }
}
function buyingShop(){
  return !business.job&&townJobs[business.target][3]==='店'&&!business.state.owned.includes(business.target);
}
let purchaseTimer;
function showPurchase(message){
  clearTimeout(purchaseTimer);
  purchaseNotice.textContent=message;
  purchaseNotice.hidden=false;
  purchaseTimer=setTimeout(()=>{purchaseNotice.hidden=true;},3500);
  streetAudio.chime();
}
const jobHelp='搜“经营”前往西口，Tab 选观光小巴，F 上车。停车后按 E 接送。';
function showDestinationHelp(){
  const i=business.target;
  jobHint.textContent=i<3?jobHelp:i===5?'补货需驾驶轿车或空载小巴。':
    business.state.fault===i?'供货车故障。按 E 导航到中转点取货。':
    business.state.owned.includes(i)?'到店按 E 查看营业情况。':
    '步行进入店门口的金色光圈，按 E 购买 · '+shopPrice(townJobs[i][4]);
}
showDestinationHelp();
function jobAction(code,fromCircle=false){
  if(!canMoveCamera()||interior)return;
  const offer=code==='KeyE'?nearbyOffer():undefined;
  if(fromCircle&&offer===undefined)return;
  if(code==='KeyJ'){jobPanel.hidden=!jobPanel.hidden;return;}
  jobPanel.hidden=false;
  if(code==='KeyG'){
    if(business.job){business.cancel();cars.setGuests(false);cars.setCargo(null);jobHint.textContent='已取消本趟，未结算';}
    else{business.cycle();showDestinationHelp();}
  }else{
    if(cars.driving&&cars.destroyed){jobHint.textContent='请先更换车辆';return;}
    if(offer!==undefined)business.select(offer);
    else if(buyingShop()){showDestinationHelp();return;}
    const oldJob=business.job,ownedBefore=business.state.owned.length;
    jobHint.textContent=business.act(cars.driving?cars.position:playerPosition(),cars.driving?cars.spec.id:null,cars.driving?cars.speed:0);
    if(business.state.owned.length>ownedBefore){
      updatePurchases(performance.now());
      showPurchase(jobHint.textContent);
    }
    if(oldJob!==business.job){approachChimed=false;streetAudio.chime();}
    cars.setGuests(business.job==='tour');
    cars.setCargo(business.job==='supply'?business.target:null);
  }
}
purchaseAction.addEventListener('click',()=>jobAction('KeyE',true));
for(const [id,code] of [['job-menu','KeyJ'],['job-next','KeyG'],['job-act','KeyE']])get(id).addEventListener('click',()=>jobAction(code));
const jobPicker=get('job-picker'),jobList=get('job-list');
jobList.addEventListener('click',()=>{if(!business.job)openStreetSearch('经营');});
const destinationButtons=townJobs.map((_,i)=>{
  const button=document.createElement('button');
  button.type='button';
  button.addEventListener('click',()=>{
    if(business.job||!canMoveCamera())return;
    business.select(i);
    jobPicker.open=false;
    showDestinationHelp();
  });
  get('job-destinations').appendChild(button);
  return button;
});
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
  if(browsing)return '方向键 / WASD 移动 · 空格上升 · Q 下降 · Shift 加速 · '+(locked?'Esc 释放鼠标':'点击画面转向');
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
  if(interior){
    if(interior.view!==interior.camera)return;
    const rotation=interior.camera.rotation;
    rotation.set(T.MathUtils.clamp(rotation.x-y*.003,-1.45,1.45),rotation.y-x*.003,0,'YXZ');
    return;
  }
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
  allowSecondaryTouch:()=>!!interior&&canMoveCamera(),
  // Starting a touch drag indoors must not clear the held direction key
  // or start an outdoor flight when the player returns to campus.
  onStart:()=>{if(interior&&touch.matches)return;escapeArmed=false;setFlying(true);},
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
  if(browsing){
    get('quick-weather').value=get('weather-live')?.checked?'live':weather.root.userData.mode;
    quickTime.append(get('scene-clock'));
    get('quick-weather').hidden=get('browse-settings').hidden=quickTime.hidden=false;
  }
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
  leaveSchool();
  pause();
  if(streetCharacter.root.visible||cars.driving)streetLevelView();
  stopDriving();
  setCharacterMode(false);
  clearTimeout(purchaseTimer);purchaseNotice.hidden=purchaseAction.hidden=true;
  entered=false;escapeArmed=false;schoolVisitPanel.hidden=true;markSchoolEntrance(null);
  updateVehicleUI();
  get('vehicle-notice').hidden=true;
  document.body.classList.toggle('entered',false);
  get('intro').hidden=false;
  if(browsing){
    quickTime.open=false;
    get('weather-tabs').before(get('scene-clock'));
    get('quick-weather').hidden=get('browse-settings').hidden=quickTime.hidden=true;
  }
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
function nearbyBike(){
  if(cars.driving||business.job)return;
  const p=playerPosition(),bike=bikeParking.nearest(p);
  if(!bike)return;
  if(!cars.destroyed&&cars.nearby(p)){
    const distance=q=>Math.hypot(q.x-p.x,q.z-p.z);
    if(distance(cars.position)<=distance(bike.position)+.35)return;
  }
  return bike;
}
function updateVehicleUI(){
  bikeParking.updateNumbers(camera.position);
  get('vehicle-bar').hidden=!entered;
  get('vehicle-hud').hidden=!entered||!cars.driving;
  const wrecked=cars.driving&&cars.destroyed;
  document.body.classList.toggle('wrecked',wrecked);
  get('vehicle-camera').hidden=wrecked;
  const bike=nearbyBike();
  get('vehicle-action').hidden=!bike&&!cars.driving&&(cars.destroyed||!cars.nearby(playerPosition()));
  get('vehicle-action-label').textContent=bike?(bike.slot.id==='ebike'?'骑电动车':'骑自行车'):cars.spec?.id==='helicopter'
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
  get('vehicle-condition-row').hidden=cars.spec.id==='helicopter';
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
  if(business.job){business.cancel();cars.setGuests(false);cars.setCargo(null);jobHint.textContent='已结束本趟，未结算';}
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
    const bike=nearbyBike();
    if(bike&&!cars.takeBike(bike,yaw,nightActive)){
      vehicleMessage('车旁空间不足，请换一辆试试。');
      return;
    }
    if(bike)renderer.shadowMap.needsUpdate=true;
    if(!bike&&!cars.nearby(playerPosition())){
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
  if(business.job){get('vehicle-error').textContent='请先完成本趟或关闭菜单按 G 取消';return;}
  // The depot faces a side alley. Start delivery vehicles on the eastbound
  // main road towards both shops, even when the camera faces the loading rack.
  const origin=playerPosition(),[,depotX,depotZ]=townJobs[5];
  const loading=business.target===5&&['cart','sedan'].includes(choice.id)&&
    Math.hypot(origin.x-depotX,origin.z-depotZ)<8;
  if(!cars.spawn(choice,origin,loading?-Math.PI/2:yaw,nightActive,loading?'下西关街':undefined)){
    error.textContent=choice.id==='helicopter'?'附近没有足够的旋翼空间，请移到开阔地面后重试。':'附近空间不足，请移到开阔路面后重试。';
    return;
  }
  carDialog.close();
  renderer.shadowMap.needsUpdate=true;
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
  if(quickTime?.open&&event.code==='Escape'){
    event.preventDefault();
    quickTime.open=false;
    quickTime.querySelector('summary').focus();
    return;
  }
  if(quickTime?.contains(event.target)&&(quickTime.open||event.code==='Space'||event.code==='Tab'))return;
  if(canMoveCamera()&&!event.isComposing&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&
    !event.target?.closest?.('input, textarea, select, [contenteditable=true]')&&
    (event.code==='KeyB'||(interior&&['KeyH','KeyE','Escape'].includes(event.code)))){
    if(!event.repeat){
      if(event.code==='KeyE')useIndoorExhibit();
      else if(event.code==='KeyH'){interior.endInspection();showIndoorGuide(schoolMap.hidden);}
      else if(event.code==='Escape'&&!schoolBack.hidden)interior.endInspection();
      else if(event.code==='Escape'&&!schoolMap.hidden)showIndoorGuide(false);
      else useSchoolAction();
    }
    event.preventDefault();return;
  }
  if(interior&&!motionKeys.has(event.code))return;
  if(event.code==='KeyK'&&canMoveCamera()&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&
     !event.target?.closest?.('input, textarea, select, [contenteditable=true]')&&trails.act()){
    event.preventDefault();return;
  }
  if(event.code==='KeyH'&&!interior&&(cars.driving||streetCharacter.root.visible)&&canMoveCamera()&&
    !event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.target?.closest?.('input,textarea,select,[contenteditable=true]')){
    if(!event.repeat){
      if(cars.driving)pedestrians.honk?.();
      else streetCharacter.life.play('wave');
    }
    event.preventDefault();return;
  }
  if(event.code==='KeyM'&&canMoveCamera()&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
    if(!event.repeat)streetAudio.toggle();
    event.preventDefault();return;
  }
  if(['KeyE','KeyJ','KeyG'].includes(event.code)&&canMoveCamera()&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
    if(!event.repeat)jobAction(event.code);
    event.preventDefault();return;
  }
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
  if(!interior&&lookKeys.has(event.code)&&((!browsing&&!flying&&!cars.driving&&!streetCharacter.root.visible)||event.target===timeInput))return;
  if (event.code==='Space' && !cars.driving && event.target.closest?.('button') && event.target!==get('start')) return;
  event.preventDefault();
  if(!interior&&event.code==='Space'&&streetCharacter.root.visible&&!event.repeat)streetCharacter.jump();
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
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
    button.addEventListener(type,()=>keys.delete(button.dataset.key));
});

timeInput.addEventListener('input',()=>selectSceneTime(Number(timeInput.value)));
get('overview').addEventListener('click',function showOverview(){
  if(guardTripJump('全城俯瞰',showOverview))return;
  leaveSchool();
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
const landscapeStops=[
  {name:'柳根街与永安北路 · 过街口',keywords:'红绿灯 斑马线 主干道',address:'车道线及信号配时为模拟',eye:[-1925,11,1312],target:[-1900,0,1306]},
  {name:'柳根街南侧 · 草地',keywords:'绿化 杂草 野草 空地',address:'空地植被示意',eye:[-257,3,1270],target:[-201,1,1310],freeCamera:true},
];
const allStreetStops=[junctionReview,...landscapeStops,...cityCornerTowerStops,guanyunGateStop,...xiguanShopStops,...schoolSiteStops,...southLandmarkStops,...southCityStops,...westShoppingStops,...streetStops,...civicSiteStops,...westNeighbourStops,...regionalStops,...campusCommerceStops,...campusNeighbourhoodStops,...dismissalStops,...walkingGateStops,...townStops,...mealStops,pancakeStop,lanternShowStop,...yardStops,...villageArchStops,...liuxiStops,...cornerStops,...schoolTours,...bikeParking.stops];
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
const streetRecords = [...allStreetStops,...newShunchengStops,...streetReviewStops,...atlasReviewStops,...westSites.flatMap(site=>site.root.userData.outletsDetails?.stops??[]),...searchableRoads.values()].map(stop=>({
  stop,search:normalizeStreet(stop.name+(stop.keywords??'')+(heritageShortcuts.get(stop)??'')),
}));
const tripJump=get('trip-jump');
let pendingVisit=null;
function clearStreetJump(){
  pendingVisit=null;
  tripJump.hidden=true;
}
get('trip-resume').addEventListener('click',()=>{
  clearStreetJump();
  streetDialog.close();
});
get('trip-leave').addEventListener('click',()=>{
  const visit=pendingVisit;
  clearStreetJump();
  if(!visit)return;
  streetDialog.close();
  stopDriving();
  visit();
});
streetDialog.addEventListener('close',clearStreetJump);
function guardTripJump(name,visit){
  if(!business.job)return false;
  if(!streetDialog.open)openStreetSearch();
  pendingVisit=visit;
  tripJump.hidden=false;
  const loss=business.job==='tour'?'本趟车费和店铺收入不会结算。':'货物将退回中转点，店铺仍需补货。';
  get('trip-jump-message').textContent='前往「'+name+'」会取消当前行程。'+loss;
  streetDialog.scrollTop=0;
  get('trip-resume').focus();
  return true;
}
function visitStreet(stop) {
  if(guardTripJump(stop.name,()=>visitStreet(stop)))return;
  leaveSchool();
  if(streetDialog.open)streetDialog.close();
  if(!entered)showExperience();
  stopDriving();
  const destination=townStops.includes(stop)?townStops.indexOf(stop):
    townJobs.findIndex(([name,x,z,kind])=>kind==='店'&&stop.name===name&&
      Math.hypot(stop.eye[0]-x,stop.eye[2]-z)<13);
  if(destination>=0){
    business.select(destination);
    jobPanel.hidden=buyingShop()&&(touch.matches||canvas.clientWidth<1050);
    showDestinationHelp();
  }
  selectedStreetStop=stop.length ? null : stop;
  showWestShoppingRoute=westShoppingStops.includes(stop);
  lastStreetHUD=-Infinity;
  const {eye,target}=purchases.approach(destination)??stop;
  if(!stop.freeCamera&&streetCharacter.root.visible&&eye[1]<6&&streetCharacter.teleport(eye,target)){
    pause();
    return;
  }
  if(streetCharacter.root.visible){pause();setCharacterMode(false);setFlying(false);}
  aimFromStreet(eye,target);
  if(schoolTours.includes(stop)){pitch=-.102;look();}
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
for(const stop of schoolTours){
  const link=document.createElement('button');
  link.type='button';link.textContent=stop.school;
  link.addEventListener('click',()=>visitStreet(stop));
  get('campus-links').appendChild(link);
}
const dayScenes=[
  ['06:00 · 四块钱的烙饼',360,pancakeStop],
  ['06:10 · 清扫街面',370,mealStops[1]],
  ['07:20 · 早市蒸笼',440,mealStops[0]],
  ['09:30 · 西口开小巴',570,townStops[0]],
  ['11:45 · 饭点街坊',705,mealStops[2]],
  ...dismissalStops.map(stop=>['12:00 · '+stop.name.split(' · ')[0]+'放学',720,stop]),
  ['15:00 · 午后骑行',900,junctionReview],
  ['17:45 · 晚高峰',1065,junctionReview],
  ['19:20 · 景林江米油糕',1160,townStops[3]],
  ['20:00 · 迎薰门灯光秀',1200,lanternShowStop],
  ['21:00 · 西大街夜景',1260,townStops[1]]
];
for(const [title,minutes,stop] of dayScenes){
  const button=document.createElement('button');
  button.type='button';button.textContent=title;
  button.addEventListener('click',()=>{
    if(business.job)return;
    selectSceneTime(minutes);
    visitStreet(stop);
  });
  get('day-scene-links').appendChild(button);
}
const daySceneHelp=get('day-scene-note').textContent;
function showStreetResults() {
  clearStreetJump();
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
  for(const link of get('day-scene-links').children)link.disabled=!!business.job;
  get('day-scene-note').textContent=business.job?'本趟结束后可切换场景。关闭窗口按 G 可取消本趟。':daySceneHelp;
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

const landmarkUI = attachLandmarkUI({manager:landmarkManager,camera,canvas,world,pause,canPick:()=>!interior,groundHeight:westGroundHeight,
  visit:function visitLandmark(record) {
    if(guardTripJump(record.name,()=>visitLandmark(record)))return;
    leaveSchool();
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
  if(interior){
    interior.camera.aspect=camera.aspect;
    interior.camera.updateProjectionMatrix();
  }
  camera.fov = cars.cockpit ? 74 : camera.aspect<.85 ? 68 : 56;
  camera.near = cars.cockpit ? .06 : .25;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(world);
resize();

const directions = ['北','东北','东','东南','南','西南','西','西北'];
const movement = new T.Vector3();
const supplyRoad=supplyCorridor(mapData.lowerWestRoad);
const westTourRoad=citySurfaceRoads.find(r=>r[2]==='西大街')[3].filter(([x])=>x>=townJobs[0][1]&&x<=townJobs[2][1]);
const minimap = get('minimap');
const mapContext = minimap.getContext('2d');
const drawNearbyRoads=indexRadarRoads(citySurfaceRoads);
const drawNearbyRoofs=indexRadarBuildings([
  ...characterBuildings,
  ...oldTownFrontages.map(({x,z,w,d,angle})=>[clearanceRect(x,z,w,d,angle)]),
  ...ancientPlots.map(({world,w,d,angle})=>[clearanceRect(...world,w,d,angle)]),
]);

let approachChimed=false;
function updateMap() {
  const origin=cars.driving?cars.position:streetCharacter.root.visible?streetCharacter.root.position:camera.position;
  const heading=cars.driving?cars.heading:yaw;
  const scale=cars.driving?.40:.72;
  const point=(x,z)=>localMapPoint(x,z,origin,heading,scale);
  mapContext.fillStyle='#25322d';mapContext.fillRect(0,0,160,160);
  const line=(points,color,width)=>{
    mapContext.beginPath();
    points.forEach(([x,z],i)=>mapContext[i?'lineTo':'moveTo'](...point(x,z)));
    mapContext.strokeStyle=color;mapContext.lineWidth=width;mapContext.stroke();
  };
  mapContext.beginPath();
  drawNearbyRoofs(origin,scale,ring=>{
    ring.forEach(([x,z],i)=>mapContext[i?'lineTo':'moveTo'](...point(x,z)));
    mapContext.closePath();
  });
  mapContext.fillStyle='#46544e';mapContext.fill();
  mapContext.strokeStyle='#758078';mapContext.lineWidth=scale>.5?.8:.55;mapContext.stroke();
  const roadLabel=drawNearbyRoads(origin,scale,line);
  for(const route of mapData.shunchengWays)line(route,'#a5aba1',4);
  line(mapData.wall,'#c9a374',2);
  for(const campus of schoolSites)line([...campus.boundary,campus.boundary[0]],'#739b8b',1);
  if(showWestShoppingRoute)line(westShoppingRoute,'#ffd379',2.5);
  const state=business.state;
  get('job-menu').textContent='J 经营资产 · ¥'+state.cash;
  if(!jobPanel.hidden){
    jobPicker.hidden=jobList.hidden=!!business.job;
    if(get('job-ledger').open){
      const receipts=get('job-receipts');
      const text=state.ledger.map(({label,amount,balance})=>
        label+' '+(amount<0?'−':'+')+'¥'+Math.abs(amount)+' · 余 ¥'+balance).join('\n')||'暂无收支记录';
      if(receipts.textContent!==text)receipts.textContent=text;
    }
    if(business.job)jobPicker.open=false;
    if(jobPicker.open)destinationButtons.forEach((button,i)=>{
      const [name,x,z,kind,price]=townJobs[i];
      const status=price?(state.fault===i?'缺货':state.owned.includes(i)?'已购':shopPrice(price)):kind;
      const label=(business.target===i?'◆ ':'')+name.replace('西大街 · ','')+' · '+status;
      if(button.textContent!==label)button.textContent=label;
    });
    get('job-balance').textContent='店铺 '+state.owned.length+'/2 · 送客 '+state.trips+' 趟';
    get('job-shops').textContent=state.owned.map(i=>townJobs[i][0]+' · '+(state.fault===i?'缺货停收':'每趟 +¥'+(i===3?24:36))).join('\n');
    get('job-load').textContent=business.job==='supply'?'在途 · '+shopSupplies[business.target]:business.job==='tour'?'车上 · 6 位游客':state.fault!==null?'待取 · '+shopSupplies[state.fault]:'';
    get('job-next').textContent=business.job?'G 取消本趟':'G 换目标';
    const offer=nearbyOffer();
    get('job-act').textContent=offer===undefined?'E '+business.prompt():'E 购买'+townJobs[offer][0]+' '+shopPrice(townJobs[offer][4]);
  }
  const compact=get('job-guidance');
  compact.hidden=!jobPanel.hidden||!business.job;
  if(!jobPanel.hidden||business.job){
    const [title,tx,tz]=townJobs[business.target];
    const leg=tourGuidance(business.target<3?westTourRoad:supplyRoad,origin,heading,
      business.target,business.prompt(),cars.driving?cars.speed:0);
    if(business.job&&leg?.approaching&&!approachChimed){
      streetAudio.chime();approachChimed=true;
    }
    if(leg?.arrived&&buyingShop())leg.cue=cars.driving?'下车走进金色光圈':nearbyOffer()===business.target?'按 E 购买':'走进店门口的金色光圈';
    const distance=leg?.remaining??Math.round(Math.hypot(tx-origin.x,tz-origin.z));
    if(!compact.hidden){
      const cue=leg?.cue??'直线距离';
      const label=title.replace('西大街 · ','')+' · '+distance+' 米\n'+cue;
      if(compact.textContent!==label)compact.textContent=label;
    }else{
      get('job-goal').textContent=title+' · '+distance+' 米'+(leg?' · '+leg.cue:'')+(state.fault!==null?' · '+townJobs[state.fault][0]+'缺货':'');
    }
    if(business.target<3)line(westTourRoad,'#56dac6',2.7);
    if(leg)line(leg.path,'#ffd369',3.4);
    mapContext.save();mapContext.textAlign='center';mapContext.font='bold 10px sans-serif';
    for(const [i,[name,x,z,kind]] of townJobs.entries()){
      const selected=i===business.target;
      let [u,v]=point(x,z);
      const extent=Math.max(Math.abs(u-80),Math.abs(v-80));
      if(extent>68&&!selected)continue;
      if(extent>68){u=80+(u-80)*68/extent;v=80+(v-80)*68/extent;}
      if(v>130){u=80+(u-80)*50/(v-80);v=130;}
      if(selected){
        mapContext.beginPath();mapContext.moveTo(80,80);mapContext.lineTo(u,v);
        mapContext.strokeStyle='#ffd369';mapContext.lineWidth=1.6;if(!leg)mapContext.stroke();
      }
      // Keep a nearby destination clear of the centred player arrow.
      if(extent<15)v=80+(v>80?18:-18);
      mapContext.fillStyle=selected?'#ffd369':state.fault===i?'#fc8866':state.owned.includes(i)?'#7ae5b0':'#c2ddfa';
      mapContext.fillRect(u-7,v-7,14,14);mapContext.fillStyle='#132820';mapContext.fillText(kind,u,v+3);
    }
    mapContext.restore();
  }
  mapContext.save();mapContext.translate(80,80);
  mapContext.beginPath();mapContext.moveTo(0,-7);mapContext.lineTo(5,5);
  mapContext.lineTo(0,2);mapContext.lineTo(-5,5);mapContext.closePath();
  mapContext.strokeStyle='#18201d';mapContext.lineWidth=3;mapContext.stroke();
  mapContext.fillStyle='#fff8da';mapContext.fill();mapContext.restore();
  const nx=80+Math.sin(heading)*63,nz=Math.min(131,80-Math.cos(heading)*63);
  mapContext.font='bold 11px system-ui';mapContext.textAlign='center';
  mapContext.fillStyle='#fff8da';mapContext.fillText('N',nx,nz+4);
  mapContext.textAlign='left';mapContext.font='10px system-ui';
  if(roadLabel){
    mapContext.fillStyle='#162920df';mapContext.fillRect(4,139,152,19);
    mapContext.fillStyle='#fff8da';mapContext.fillText(roadLabel,8,152,97);
    mapContext.textAlign='right';mapContext.fillText(cars.driving?'400米':'220米',151,152);
    mapContext.textAlign='left';
  }else mapContext.fillText(cars.driving?'驾驶 · 400米':'步行 · 220米',7,153);
}
let shadowRegion='',sunWasDark=false;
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
let awaitingFirstView=browsing;
function updateStreetHUD(now,altitude){
  if(now-lastStreetHUD<70)return;
  lastStreetHUD=now;
  showSchoolAction();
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
    get('street-note').textContent=dismissalStops.includes(localStop)?schoolGateNote(Number(timeInput.value)):localStop?.address||'';
  }
}
function withinTownWall(pos){return pointInRing(pos.x,pos.z,mapData.wall);}
function render(now) {
  if(document.hidden)return;
  const realTime=Date.now(),wallMs=beijingClock.checked?realTime:null;
  if(Math.floor((realTime+28800000)/86400000)!==localDay){
    refreshDate(realTime);updateFestival();weather.refresh();
    selectSceneTime(currentClock.minutes,beijingClock.checked);
  }
  if(wallMs!==null){
    const minutes=pingyaoMinutes(wallMs);
    if(minutes!==currentClock.minutes)selectSceneTime(minutes,true);
  }
  if(pendingClock){lighting(pendingClock);pendingClock=null;}
  const elapsed=now-lastFrame,dt=Math.max(0,Math.min(elapsed/1000,.05));
  adjustRenderScale(elapsed);
  lastFrame = now;
  if(interior){renderInterior(Math.max(0,Math.min(elapsed/1000,.15)));return;}
  const movingTowardSchool=schoolTours.includes(selectedStreetStop)&&canMoveCamera()&&!cars.driving&&!business.job&&
    keys.has('KeyW')&&!keys.has('KeyS')&&!keys.has('Space')&&!keys.has('KeyQ')&&
    (streetCharacter.root.visible||(!keys.has('ShiftLeft')&&!keys.has('ShiftRight')));
  const approach=movingTowardSchool?selectedStreetStop:null;
  if(approach)approachFrom.copy(playerPosition());
  let altitude;
  if(cars.driving){
    const carDt=canMoveCamera()?Math.max(0,Math.min(elapsed/1000,.15)):0;
    const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
    if([...lookKeys].some(key=>keys.has(key)))cars.turn(axis('ArrowRight','ArrowLeft')*520*carDt,axis('ArrowDown','ArrowUp')*480*carDt);
    const impact=cars.update(carDt,keys,nightActive,weather.root.userData.mode);
    const interruption=checkBusinessTrip(business,cars,withinTownWall);
    if(interruption){
      jobPanel.hidden=false;
      jobHint.textContent=interruption;
      lastStreetHUD=-Infinity;
    }
    if(impact){
      streetAudio.hit(impact.loss);
      if(cars.destroyed){
        keys.clear();
        get('touch').hidden=true;
        resize();
        get('help').textContent='车辆已报废 · F 下车 · Tab 更换车辆';
        get('vehicle-notice').hidden=true;
      }else{
        vehicleMessage('碰撞 · 耐久 −'+impact.loss+'%'+(cars.health<=20?' · 严重受损，已限速':cars.health<=40?' · 动力下降':''));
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
    if(browsing){
      const held=(key,arrow)=>Number(keys.has(key)||keys.has(arrow));
      movement.set(held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),axis('Space','KeyQ'),
        held('KeyS','ArrowDown')-held('KeyW','ArrowUp'));
    }else{
      turn(axis('ArrowRight','ArrowLeft')*520*dt,axis('ArrowDown','ArrowUp')*480*dt);
      movement.set(axis('KeyD','KeyA'),axis('Space','KeyQ'),-axis('KeyW','KeyS'));
    }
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
  if(approach&&approach.entry.crossed(approachFrom,playerPosition())){
    const p=playerPosition();
    if(p.y-landscapeWalkingHeight(p.x,p.z)<2.5){
      useSchoolAction();
      if(interior){renderInterior(0);return;}
    }
  }
  if(entered&&now-lastStreetHUD>=70)updateStreetHUD(now,altitude??camera.position.y-landscapeWalkingHeight(camera.position.x,camera.position.z));
  adjustStreetRange(elapsed,weather.profile.fog*(currentClock.night?.65:1),entered);
  daySky.position.copy(camera.position);
  landmarkUI.update(now);
  if(streetLighting.update(camera,now))renderer.shadowMap.needsUpdate=true;
  school.update(camera,now);
  westSites.forEach(site=>site.update(camera,now));
  southLandmarks.forEach(site=>site.update(camera));
  if(regionalCity.update(camera,now,characterPavement.invalidateObject)){weather.refresh();renderer.shadowMap.needsUpdate=true;}
  updateRegionalStatus();
  if(qixiangBlock.update(camera))renderer.shadowMap.needsUpdate=true;
  if(oldTownStreets.update(camera,now))renderer.shadowMap.needsUpdate=true;
  if(updateStaticTrees(camera.position))renderer.shadowMap.needsUpdate=true;
  for(const street of boulevards)if(street.updateTrees(camera.position))renderer.shadowMap.needsUpdate=true;
  if(wenjingRoadside.updateTrees(camera.position))renderer.shadowMap.needsUpdate=true;
  if(yingxunPark.update(camera,now))renderer.shadowMap.needsUpdate=true;
  if(moatLandscape.update(camera,now))renderer.shadowMap.needsUpdate=true;
  if(ringCommerce.update(camera))renderer.shadowMap.needsUpdate=true;
  if(campusNeighbourhood.update(camera))renderer.shadowMap.needsUpdate=true;
  if(campusCommerce.update(camera))renderer.shadowMap.needsUpdate=true;
  if(guchengStation.update(camera))renderer.shadowMap.needsUpdate=true;
  walkingGates.update(camera.position,cars,Math.min(.15,Math.max(0,elapsed/1000)),trails.shuttleActive);
  updatePedestrianWeather(realTime);
  pedestrianView.refresh(cars.driving);
  arterials.update(now/1000);
  const junctionSignals=updateJunction(Math.min(.15,Math.max(0,elapsed/1000)),camera,Number(timeInput.value),nightActive,entered,seasons.season==='winter',weather.profile.wet);
  const streetActivity=localStreetActivity(realTime);
  pedestrians.update(Math.max(0,Math.min(elapsed/1000,.15)),entered,streetActivity);
  updateBikeTraffic(Math.max(0,Math.min(elapsed/1000,.15)),camera.position,Number(timeInput.value),entered,elapsed,junctionSignals);
  updateDepot(camera.position,entered);
  updatePurchases(now);
  updateSweeper(dt,camera.position,Number(timeInput.value),entered,weather.profile.wet,seasons.season);
  const streamingLand=updateLand(camera.position,nightActive,residentialRange);
  // Coalesce background tiles into the next scheduled shadow pass.
  if(landShadowDirty&&(!streamingLand||renderer.shadowMap.needsUpdate)){
    renderer.shadowMap.needsUpdate=true;
    landShadowDirty=false;
  }
  const projection=updateShow(now,currentClock.minutes,camera.position,wallMs);
  updateAudience(dt,camera.position,currentClock.minutes,projection);
  if(updatePancakes(dt,camera.position,currentClock.minutes,entered)){characterPavement.invalidate();renderer.shadowMap.needsUpdate=true;}
  updateMeals(dt,camera.position,Number(timeInput.value),entered);
  updateTourStations(dt,camera.position,entered,weather.profile.wet,!!springFestival?.root.visible,nightActive,weather.profile.snow);
  updateStudents(Math.min(.15,Math.max(0,elapsed/1000)),camera.position,Number(timeInput.value),entered);
  updateStreetShadow();
  sun.intensity=baseSunIntensity+weather.flash(now);
  springFestival?.update(camera,realTime,entered?streetAudio.crackle:null);
  waterfront.update(now);
  if(seasons.update(now,nightActive)){weather.refresh();weather.invalidate();renderer.shadowMap.needsUpdate=true;}
  weather.update(now,nightActive);
  streetAudio.update(camera,cars,streetActivity.minutes,weather.root.userData.mode,entered,streetActivity);
  if(canMoveCamera())trails.step(Math.min(.15,Math.max(0,elapsed/1000)));
  // Keep the shadow shader and its first map. Skip redraws with no sunlight
  // and refresh before rendering the first frame of daylight or lightning.
  if(sun.intensity===0&&sun.shadow.map)renderer.shadowMap.needsUpdate=false;
  else if(sunWasDark)renderer.shadowMap.needsUpdate=true;
  sunWasDark=sun.intensity===0;
  updateActorLights(fixedLights);
  renderer.render(scene,camera);
  if(awaitingFirstView){
    awaitingFirstView=false;
    travel?.ready();
  }
  if(entered)trails.update(canvas);
}
travel?.stage('正在绘制画面…',95);
// Settle the spawn neighbourhood during loading. Subsequent frames keep
// the incremental streaming budget, including when the clock changes.
while(!updateLand.prepare(camera.position,nightActive,residentialRange)){
  await new Promise(resolve=>setTimeout(resolve,0));
}
updateActorLights(fixedLights);
if(renderer.compileAsync){
  if(pendingClock){lighting(pendingClock);pendingClock=null;}
  await Promise.all([...new Set(Object.values(streetAssets).filter(Boolean))].map(asset=>
    renderer.compileAsync(asset.scene,camera,scene).catch(error=>console.warn('角色渲染预热失败',error))));
}
renderer.setAnimationLoop(render);
get('start').disabled = false;
get('start').textContent = '进入平遥online';
if(browsing){
  const quick=get('quick-weather');
  get('weather-tabs').querySelector('legend').insertAdjacentHTML('afterend',
    '<label><input type="radio" name="weather" id="weather-live" value="live"><span>同步</span></label>');
  const live=get('weather-live');
  live.checked=true;
  let manualSeason=false;
  seasonSelect.addEventListener('change',()=>{manualSeason=seasonSelect.value!=='auto';});
  function applyLocalWeather(){
    const latest=latestReport;
    if(!latest||!live.checked)return;
    if(!manualSeason&&seasonSelect.value!=='auto'&&seasons.season!==latest.season){
      seasonSelect.value=latest.season;
      seasons.setSeason(latest.season);
      weather.refresh();
    }
    if(weather.root.userData.mode!==latest.mode){
      weather.setMode(latest.mode);
      pendingClock=currentClock;
    }
  }
  live.onchange=applyLocalWeather;
  for(const radio of document.querySelectorAll('#weather-tabs input')){
    quick.add(new Option('天气 · '+radio.nextElementSibling.textContent,radio.value));
  }
  const unavailable=()=>{quick.options[0].text='天气 · 同步暂缺';};
  import('./environment.js').then(({followEnvironment,describe})=>followEnvironment(data=>{
    if(data.source==='fallback'){unavailable();return;}
    latestReport=data;
    quick.options[0].text='同步 · '+describe(data).weather;
    applyLocalWeather();
  },unavailable)).catch(unavailable);
  quick.onchange=()=>{get('weather-'+quick.value).click();quick.blur();};
  const closeTimeOutside=event=>{
    if(quickTime.open&&!quickTime.contains(event.target))quickTime.open=false;
  };
  document.addEventListener('pointerdown',closeTimeOutside);
  document.addEventListener('focusin',closeTimeOutside);
  get('browse-settings').onclick=()=>returnToIntro();
  get('start').textContent='继续浏览';
  showExperience();
}
