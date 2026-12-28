import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as JT from 'three';
const noop=()=>{};
globalThis.location={pathname:'/index.html',hash:''};
globalThis.Path2D=class {};
const context=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),measureText:()=>({width:100})},{get:(target,key)=>target[key]??noop});
class Element extends EventTarget{
  constructor(){super();this.style={};this.hidden=false;this.disabled=true;this.children=[];this.clientWidth=1280;this.clientHeight=720;this.width=160;this.height=160;this.value='';this.open=false;this.flags=new Set();this.classList={toggle:(name,on)=>on?this.flags.add(name):this.flags.delete(name)};}
  append(...items){this.children.push(...items);}appendChild(item){this.children.push(item);}add(item){this.children.push(item);}replaceChildren(...items){this.children=items;}
  setAttribute(){}getBoundingClientRect(){return {left:0,top:0,width:1280,height:720};}
  getContext(kind){return kind==='webgl2'?{getExtension:()=>null,getParameter:()=>24}:context;}
  close(){this.open=false;}showModal(){this.open=true;}focus(){}blur(){}click(){this.dispatchEvent(new Event('click'));}
}
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
const ids=new Map([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element()]));
for(const [,id,label] of html.matchAll(/<button id="(visit-[^"]+)"[^>]*>([^<]+)<\/button>/g))ids.get(id).textContent=label;
ids.get('landmark-label-toggle').checked=true;
const doc=new Element();doc.body=new Element();doc.pointerLockElement=null;doc.getElementById=id=>ids.get(id)??null;doc.createElement=()=>new Element();doc.querySelectorAll=selector=>selector==='#touch button'?[walkTouch]:[];doc.querySelector=selector=>ids.get(selector.replace(/^#/,''))??null;
const walkTouch=new Element();walkTouch.dataset={key:'KeyW'};walkTouch.setPointerCapture=noop;
doc.documentElement=new Element();
doc.documentElement.requestFullscreen=async()=>{doc.fullscreenElement=doc.documentElement;doc.dispatchEvent(new Event('fullscreenchange'));};
doc.exitFullscreen=async()=>{doc.fullscreenElement=null;doc.dispatchEvent(new Event('fullscreenchange'));};
doc.exitPointerLock=()=>{doc.pointerLockElement=null;doc.dispatchEvent(new Event('pointerlockchange'));};
globalThis.document=doc;globalThis.window=new Element();window.devicePixelRatio=1;
const coarsePointer={matches:false};
globalThis.Option=Element;globalThis.matchMedia=query=>query==='(pointer:coarse)'?coarsePointer:{matches:false};globalThis.ResizeObserver=class{observe(){}};
const avatarFiles=['figure.glb','naiwa.glb'];
const originalFetch=globalThis.fetch;
globalThis.fetch=(url,...options)=>{
 if(!avatarFiles.some(file=>url==='./avatar/'+file))return originalFetch(url,...options);
 assert.ok(!process.argv.includes('--standalone'),'the shareable HTML embeds every character model');
 return Promise.resolve(new Response(readFileSync(new URL('../dist/'+url,import.meta.url))));
};
if(process.argv.includes('--standalone')){
 const standalone=readFileSync(new URL('../平遥online.html',import.meta.url),'utf8');
 let app=[...standalone.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(code=>code.includes("import('three')"));
 assert.ok(app,'standalone must contain its scene entry point');
 const embeddedSource=app.match(/const embeddedStreetModels=(\{[^\n]*\});/);
 assert.ok(embeddedSource,'standalone contains an avatar inventory');
 const embedded=JSON.parse(embeddedSource[1]);
 assert.deepEqual(Object.keys(embedded).sort(),avatarFiles,'standalone embeds exactly the selectable avatars');
 for(const file of avatarFiles){
  const bytes=readFileSync(new URL('../dist/avatar/'+file,import.meta.url));
  assert.ok(bytes.equals(Buffer.from(embedded[file],'base64')),file+' matches the model in the modular game');
 }
 if(process.argv.includes('--tour-check')){
   const previous=JSON.stringify({owned:[3,4],cash:120,trips:5,orders:3,fault:3,jinglinUndo20261215:true});
   const saves=new Map([['pingyao.business.v1',previous],['pingyao.business.v1.backup',previous]]);
   globalThis.localStorage={getItem:key=>saves.get(key)??null,setItem:(key,value)=>saves.set(key,value)};
   // Expose only to this in-memory test module. Use the production collision
   // probes and refresh the local street geometry along the complete route.
   app=app.replace('return {setCargo(shop){model?', 'return {probe:contact,setCargo(shop){model?');
   app=app.replace('renderer.setAnimationLoop(render);','globalThis.tourFixture={cars,characterPavement,oldTownStreets,westTourRoad,business};renderer.setAnimationLoop(render);');
 }
 const previousError=console.error;let bootError;console.error=error=>{bootError=error;};
 try{await import('data:text/javascript,'+encodeURIComponent(app.replace("import('three')","await import('three')")));}finally{console.error=previousError;}
 if(bootError)throw new Error('Standalone initialization failed: '+bootError.message);
}else await import('../dist/city.js');
testRenderer.frame(performance.now()+1);
assert.ok(testRenderer.scene.getObjectByName('古城四面护城河与河岸绿化'),'moat module must be present in both module and standalone boots');
assert.ok(testRenderer.scene.getObjectByName('城外主干道沿街店面').userData.shops.length>900);
assert.ok(testRenderer.scene.getObjectByName('小南门石桥'));
assert.equal(testRenderer.scene.getObjectByName('古城内部连续院落（布局示意）').userData.infillCount,168);
const oldTownShopsAtBoot=testRenderer.scene.getObjectByName('古城实景参考街巷').userData.streetDetailReport.businesses;
assert.equal(oldTownShopsAtBoot.filter(p=>p.id!=='changshengyuan-41').length,10);
assert.equal(oldTownShopsAtBoot.filter(p=>p.id==='changshengyuan-41'&&p.name==='长升源黄酒庄').length,1);
assert.ok(testRenderer.scene.getObjectByName('护城河下切地形与县城地面'));
assert.ok(testRenderer.scene.getObjectByName('人工湖石岸与亲水步道'));
assert.ok(testRenderer.scene.getObjectByName('高铁站周边与绿化').userData.trees.length>300);
const infillRecords=testRenderer.scene.getObjectByName('普通沿街建筑高度记录').userData.heightRecords;
assert.ok(infillRecords.some(r=>r.floors===1));assert.ok(infillRecords.some(r=>r.floors===2));
assert.ok(infillRecords.filter(r=>r.rasterHeight===null).every(r=>r.floors<=2),'unverified infill must not invent random tall buildings');
const firstRow=testRenderer.scene.getObjectByName('下西关街连续商铺').userData.heightRecords.filter(p=>p.id?.startsWith('west-shop-')&&p.x>=-1894);
assert.ok(firstRow.length>60&&firstRow.every(p=>p.floors===1));
assert.equal(ids.get('start').disabled,false);assert.equal(ids.get('start').textContent,'进入平遥online');
const seasonInput=ids.get('season-select'),campusFoliage=[];
testRenderer.scene.getObjectByName('山西省平遥中学').traverse(o=>{if(o.userData.seasonFoliage)campusFoliage.push(o);});
assert.ok(campusFoliage.length>=3,'campus detailed leaves and simplified crowns are tagged');
seasonInput.value='winter';seasonInput.dispatchEvent(new Event('change'));testRenderer.frame(performance.now()+32);
assert.ok(campusFoliage.every(m=>!m.material.visible),'all campus crowns lose leaves in winter');
seasonInput.value='autumn';seasonInput.dispatchEvent(new Event('change'));
const autumnCamera=testRenderer.camera.position.clone();
const {schoolToWorld:seasonSchoolToWorld}=await import('../dist/pingyao-school-data.js');
const campusTree=seasonSchoolToWorld(151,547);testRenderer.camera.position.set(campusTree[0],2,campusTree[1]);testRenderer.frame(performance.now()+48);
const autumnLeaves=testRenderer.scene.getObjectByName('绿化附近的秋季落叶');
assert.ok(autumnLeaves.geometry.drawRange.count>0,'autumn leaves appear inside Pingyao Middle School');
assert.ok(autumnLeaves.userData.sources.every(p=>Math.hypot(p.x-campusTree[0],p.z-campusTree[1])<48));
seasonInput.value='summer';seasonInput.dispatchEvent(new Event('change'));testRenderer.camera.position.copy(autumnCamera);
assert.ok(campusFoliage.every(m=>m.material.visible));assert.equal(autumnLeaves.visible,false);
const bootCanvas=testRenderer.domElement;
let pointerRequests=0;
bootCanvas.requestPointerLock=()=>{pointerRequests++;doc.pointerLockElement=bootCanvas;doc.dispatchEvent(new Event('pointerlockchange'));};
function clickScene(){
 const event=new Event('pointerdown',{cancelable:true});
 Object.assign(event,{isPrimary:true,button:0,pointerId:1,clientX:500,clientY:240});
 bootCanvas.dispatchEvent(event);
}
clickScene();assert.equal(pointerRequests,0,'splash must wait for Start');
const dialogueInput=ids.get('dialogue-input');
ids.get('dialogue-open').click();
assert.ok(ids.get('dialogue-editor').open);
dialogueInput.value='哇'.repeat(33);
ids.get('dialogue-save').click();
assert.ok(ids.get('dialogue-editor').open&&ids.get('dialogue-error').textContent);
dialogueInput.value='这句台词是我写的。';
ids.get('dialogue-save').click();
assert.equal(ids.get('dialogue-editor').open,false);
ids.get('dialogue-open').click();
assert.equal(dialogueInput.value,'这句台词是我写的。');
ids.get('dialogue-cancel').click();
ids.get('start').click();
assert.equal(ids.get('vehicle-action').hidden,false,'initial sedan is within F range');
const initialCar=testRenderer.scene.getObjectByName('玩家车辆 · 轿车');
assert.ok(initialCar&&initialCar.position.distanceTo(testRenderer.camera.position)<8.5);
const sedanWheels=initialCar.getObjectsByProperty('name','轿车 · 轮组');
assert.equal(sedanWheels.length,4);
assert.deepEqual(sedanWheels.map(tire=>Number(tire.parent.position.z.toFixed(4))).sort((a,b)=>a-b),[-1.5025,-1.5025,1.3875,1.3875]);
assert.ok(sedanWheels.every(tire=>tire.parent.position.y===.365));
const parkingRows=testRenderer.scene.getObjectsByProperty('name','沿街电动车-wheel');
assert.ok(parkingRows.length>0&&parkingRows.every(row=>row.count>0&&row.count%2===0));
console.log('Parked scooter pairs at boot:',parkingRows.reduce((n,row)=>n+row.count/2,0));
assert.equal(doc.fullscreenElement,doc.documentElement);
assert.equal(doc.pointerLockElement,null,'fullscreen entry leaves the cursor free');
assert.equal(ids.get('intro').hidden,true);
ids.get('scene-time').value='1050';ids.get('scene-time').dispatchEvent(new Event('input'));
assert.equal(pointerRequests,0,'slider must not capture the pointer');
assert.equal(ids.get('intro').hidden,true,'slider must not restore intro');
const beforeKeyboardMove=testRenderer.camera.position.clone();
let keyboardCheckTime=performance.now();
testRenderer.frame(keyboardCheckTime+=50);
const crowd=testRenderer.scene.getObjectByName('街道路人');
const passers=crowd.children.filter(o=>o.visible&&!o.isSprite);
assert.ok(passers.length>=2&&passers.length<=18,'the school street has a bounded evening crowd');
const skins=passers.map(o=>o.getObjectByProperty('isSkinnedMesh',true));
assert.ok(skins.every(s=>s?.name==='StreetAvatar'),'only the ordinary traveller walks the streets');
assert.notEqual(skins[0].skeleton.bones[0],skins[1].skeleton.bones[0]);
assert.equal(passers[0].userData.role,'散步老人');
const shopper=passers[1],bag=shopper.getObjectByName('居民购物袋');
assert.ok(bag);
const positions=passers.map(o=>o.position.clone());
const drawnLines=[];
context.fillText=line=>drawnLines.push(line);
for(let i=0;i<16;i++)testRenderer.frame(keyboardCheckTime+=50);
delete context.fillText;
const grip=shopper.getObjectByName('ElbowL').localToWorld(new JT.Vector3(0,-.25,0));
assert.ok(bag.getWorldPosition(new JT.Vector3()).distanceTo(grip)<.005);
assert.ok(drawnLines.includes('这句台词是我写的。'),'the bubble uses the saved custom text');
assert.ok(passers.some((o,i)=>o.position.distanceTo(positions[i])>.4),'pedestrians walk independently');
const bubble=crowd.getObjectByName('路人对话');
assert.ok(bubble.visible&&passers.some(o=>o.position.x===bubble.position.x&&o.position.z===bubble.position.z&&
  bubble.position.y-o.position.y>1.65),'a bubble follows a pedestrian above their head');
const greeter=passers.find(o=>o.position.x===bubble.position.x&&o.position.z===bubble.position.z);
const greetingSpot=greeter.position.clone();
for(let i=0;i<20;i++)testRenderer.frame(keyboardCheckTime+=50);
const raisedHand=greeter.getObjectByName('ElbowR').localToWorld(new JT.Vector3(0,-.25,0));
assert.ok(greeter.position.equals(greetingSpot)&&raisedHand.y>greetingSpot.y+1.4*greeter.scale.y,
  'the first speaker stops and waves to the viewer');
function pressForFrame(...codes){
 for(const code of codes)window.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code}));
 testRenderer.frame(keyboardCheckTime+=50);
 for(const code of codes)window.dispatchEvent(Object.assign(new Event('keyup'),{code}));
}
pressForFrame('Space');
const risen=testRenderer.camera.position.y;
assert.ok(risen>beforeKeyboardMove.y,'Space raises the camera with a free cursor');
pressForFrame('KeyQ');
assert.ok(testRenderer.camera.position.y<risen,'Q lowers the camera with a free cursor');
pressForFrame('KeyW','ShiftLeft');
assert.ok(Math.hypot(testRenderer.camera.position.x-beforeKeyboardMove.x,testRenderer.camera.position.z-beforeKeyboardMove.z)>3,'Shift+W accelerates without pointer capture');
assert.equal(pointerRequests,0);
testRenderer.camera.position.copy(beforeKeyboardMove);
clickScene();assert.equal(doc.pointerLockElement,bootCanvas);assert.equal(pointerRequests,1);
testRenderer.frame(performance.now()+16);
// Standing on a recessed bank must not subtract its height again every frame.
const {moatSegments:bootMoatSegments}=await import('../dist/moat-data.js');
const {sample:bootSample}=await import('../dist/geography.js');
const {landscapeWalkingHeight:bootGround}=await import('../dist/moat-terrain.js');
const oldCameraPosition=testRenderer.camera.position.clone();
const bankPoint=bootMoatSegments.map(s=>bootSample(s,.5)).find(([x,z])=>bootGround(x,z)<-2);
assert.ok(bankPoint);testRenderer.camera.position.set(bankPoint[0],bootGround(...bankPoint)+2,bankPoint[1]);
const bankAltitude=testRenderer.camera.position.y;
for(let i=0;i<4;i++)testRenderer.frame(performance.now()+32+i*16);
assert.ok(Math.abs(testRenderer.camera.position.y-bankAltitude)<.001,'stationary camera must not sink on recessed terrain');
testRenderer.camera.position.copy(oldCameraPosition);
for(const name of ['平遥站','家家利超市','万福隆超市总店']){
  assert.ok(testRenderer.scene.getObjectByName(name)?.userData.buildingRecord,name);
}
const escape=new Event('keydown');Object.defineProperty(escape,'code',{value:'Escape'});window.dispatchEvent(escape);
assert.equal(doc.pointerLockElement,null);assert.equal(doc.fullscreenElement,doc.documentElement);
assert.equal(ids.get('intro').hidden,true,'leaving mouse-look must keep the intro hidden');
const sceneSun=testRenderer.scene.getObjectByName('场景太阳光'),sceneTime=ids.get('scene-time');
const changeTime=minutes=>{sceneTime.value=String(minutes);sceneTime.dispatchEvent(new Event('input'));testRenderer.frame(performance.now()+290);};
changeTime(480);const morningDirection=sceneSun.position.clone().sub(sceneSun.target.position);
changeTime(720);const noonHeight=sceneSun.position.y-sceneSun.target.position.y;
changeTime(1110);
assert.equal(ids.get('scene-time-value').textContent,'18:30 · 夕阳');
assert.ok(morningDirection.x>0&&sceneSun.position.x<sceneSun.target.position.x,'morning and evening light opposite sides of buildings');
assert.ok(sceneSun.position.y-sceneSun.target.position.y<noonHeight*.4,'evening sun casts longer shadows');
assert.ok(sceneSun.color.r>sceneSun.color.b,'sunset light is warm');
seasonInput.value='winter';seasonInput.dispatchEvent(new Event('change'));testRenderer.frame(performance.now()+290);
assert.equal(ids.get('scene-time-value').textContent,'18:30 · 夜晚');
assert.equal(sceneSun.intensity,0);
seasonInput.value='summer';seasonInput.dispatchEvent(new Event('change'));testRenderer.frame(performance.now()+290);
assert.equal(ids.get('scene-time-value').textContent,'18:30 · 夕阳');
changeTime(1260);assert.equal(sceneTime.value,'1260');assert.equal(ids.get('scene-time-value').textContent,'21:00 · 夜晚');
const roomWindows=[];
testRenderer.scene.traverse(o=>{if(o.material?.userData?.windowBrightness!==undefined&&o.material.userData.windowBrightness<=1.08)roomWindows.push(o);});
assert.ok(roomWindows.length>30,'window lights cover multiple city districts');
const totalRooms=roomWindows.reduce((n,o)=>n+(o.count??1),0),litRooms=roomWindows.reduce((n,o)=>n+(o.material.emissiveIntensity>0?(o.count??1):0),0);
assert.ok(litRooms/totalRooms>.72&&litRooms/totalRooms<.88,'most rooms are lit with a minority switched off');
for(const name of ['普通沿街楼房窗灯','古城内部连续院落（布局示意）','南城连续街坊 · 柳根街至南外环','铁北至柳根花园 · 沿街补建铺房']){
 let lit=0;testRenderer.scene.getObjectByName(name).traverse(o=>{if(o.material?.userData?.windowBrightness>0&&o.material.emissiveIntensity>0)lit++;});assert.ok(lit>0,name+' has lit windows');
}
console.log(`Night windows: ${litRooms}/${totalRooms} rooms lit (${(100*litRooms/totalRooms).toFixed(1)}%).`);
changeTime(120);assert.equal(ids.get('scene-time-value').textContent,'02:00 · 凌晨');
assert.ok(roomWindows.some(o=>o.material.emissiveIntensity>.7),'room lights stay on after midnight');
changeTime(350);assert.equal(ids.get('scene-time-value').textContent,'05:50 · 晨光');
changeTime(840);
assert.ok(roomWindows.every(o=>o.material.emissiveIntensity===0),'all added window lights switch off in daylight');
for(const id of ['gate','school-intro','street-intro','shuncheng-intro','school-open','landmark-open','street-open','night','city-plan-open','city-plan-dialog','sources','details'])assert.ok(!ids.has(id),id);
function openStreetDirectory(){
 ids.get('minimap-streets').click();
 assert.ok(ids.get('street-dialog').open);
}
const streetQuery=ids.get('street-query');
const {cityCornerTowerStops:bootCornerStops}=await import('../dist/landmarks/PingyaoCityWall.js');
const {streetStops:bootStreetStops}=await import('../dist/street-detail.js');
for(const key of ['gutown-market','gutown-lacquer','gutown-lane','shuanglin','zhenguo','corner-nw','corner-ne','corner-sw','corner-se']){
 const button=ids.get('visit-'+key);
 const stop=[...bootCornerStops,...bootStreetStops].find(p=>p.id===key||p.photoLandmark===key);
 assert(stop&&button?.textContent&&!button.hidden,key+' is available on the street directory');
 openStreetDirectory();
 assert(!ids.get('street-directory').hidden&&ids.get('street-dialog').scrollTop===0,'shortcuts are visible on re-opening');
 streetQuery.value=button.textContent;streetQuery.dispatchEvent(new Event('input'));
 assert(ids.get('street-directory').hidden,'search results precede the directory cards');
 assert(ids.get('street-results').children.some(row=>row.children[0].textContent===stop.name),button.textContent+' is searchable');
 streetQuery.value='';streetQuery.dispatchEvent(new Event('input'));
 assert(!ids.get('street-directory').hidden);
 button.click();
 assert(!ids.get('street-dialog').open&&testRenderer.camera.position.distanceTo(new JT.Vector3(...stop.eye))<.01,key+' opens its intended viewpoint');
}
openStreetDirectory();
streetQuery.value='康明眼科';streetQuery.dispatchEvent(new Event('input'));
assert.ok(ids.get('street-results').children.some(choice=>choice.children[0].textContent==='平遥康明眼科医院'));
const {southLandmarkStops:bootSouthStops}=await import('../dist/south-landmark-data.js');
for(const stop of bootSouthStops){
 assert.ok(testRenderer.scene.getObjectByName(stop.name),stop.name);
 if(!ids.get('street-dialog').open)openStreetDirectory();
 ids.get(`south-${stop.id}`).click();
 assert.equal(ids.get('street-dialog').open,false);
 assert.ok(Math.hypot(testRenderer.camera.position.x-stop.eye[0],testRenderer.camera.position.z-stop.eye[2])<.01);
}
const {westShoppingStops:bootWestShoppingStops}=await import('../dist/west-shopping-route.js');
const routeShops=testRenderer.scene.getObjectByName('铁北至柳根花园 · 沿街补建铺房').userData.heightRecords;
for(const name of ['铁北片区','永安北路','上西关街'])assert.ok(routeShops.some(p=>p.road===name),name);
const routeFronts=testRenderer.scene.getObjectByName('城外主干道沿街店面').userData.shops.filter(p=>p.buildingId?.startsWith('west-route-shop-'));
const {campusCommerceFaceReserved:routeShopReserved}=await import('../dist/campus-commerce.js');
const {campusResidentialFaceReserved:routeHomeReserved}=await import('../dist/campus-neighbourhood-reservations.js');
const expectedRouteFronts=routeShops.flatMap(p=>[0,1,2].map(i=>({x:p.x+Math.sin(p.angle)*p.d/2+Math.cos(p.angle)*(i-1)*p.w/3,z:p.z+Math.cos(p.angle)*p.d/2-Math.sin(p.angle)*(i-1)*p.w/3,w:p.w/3-.2,angle:p.angle}))).filter(p=>!routeShopReserved(p)&&!routeHomeReserved(p.x,p.z,p.angle,p.w));
assert.equal(routeFronts.length,expectedRouteFronts.length,'named shop and residential facades replace generic route bays without duplicate overlays');
const garden=testRenderer.scene.getObjectByName('柳根花园 · 公共服务街坊');
assert.ok(garden.userData.neighbourhoodDetails.shopfronts.some(p=>p.trade),'garden retail details');
for(const [i,stop] of bootWestShoppingStops.entries()){
 openStreetDirectory();
 ids.get(`west-shopping-${i}`).click();
 assert.equal(ids.get('street-dialog').open,false);
 assert.ok(Math.hypot(testRenderer.camera.position.x-stop.eye[0],testRenderer.camera.position.z-stop.eye[2])<.01);
}
console.log(`West shopping route: ${routeShops.length} roadside buildings, ${routeFronts.length} facades, ${bootWestShoppingStops.length} stops.`);
openStreetDirectory();
streetQuery.value='平遥中学';streetQuery.dispatchEvent(new Event('input'));
const schoolResult=ids.get('street-results').children.find(choice=>choice.children[0].textContent==='平遥中学 · 校门广场');
assert.ok(schoolResult,'school remains searchable');
schoolResult.click();testRenderer.frame(performance.now()+900);
assert.equal(ids.get('intro').hidden,true,'school search must enter the experience');
const {isPingyaoSchoolParcel}=await import('../dist/pingyao-school-data.js');
assert.ok(isPingyaoSchoolParcel(testRenderer.camera.position.x,testRenderer.camera.position.z),'school search must reach the eastern campus');
assert.ok(testRenderer.scene.getObjectByName('山西省平遥中学'));
{
 const worldScene=testRenderer.scene,worldEye=testRenderer.camera;
 const key=(code,type='keydown')=>window.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{code}));
 let t=performance.now()+900;
 const tick=()=>testRenderer.frame(t+=100);
 assert.equal(ids.get('campus-links').children.length,4);
 for(const [school,room] of [['平遥中学','藏书馆'],['平遥二中','普通教室'],['平遥现代工程技术学校','推光漆艺工坊'],['古陶二中','几何教室']]){
   openStreetDirectory();streetQuery.value=school+'内部';streetQuery.dispatchEvent(new Event('input'));
   const link=ids.get('street-results').children.find(row=>row.children[0].textContent===school+' · 校内参观');
   assert.ok(link,school+' interior is searchable');
   link.click();tick();
   assert.equal(ids.get('school-visit').hidden,false);
   assert.match(ids.get('school-action').textContent,/进入教学楼/);
   const outside=worldEye.position.clone();
   key('KeyB');tick();
   assert.equal(testRenderer.scene.name,school+' · 室内');
   assert.ok(doc.body.flags.has('in-school'));
   assert.equal(ids.get('school-map').hidden,true);
   key('KeyH');tick();assert.equal(ids.get('school-map').hidden,false);
   key('Escape');tick();assert.equal(ids.get('school-map').hidden,true);
   assert.ok(doc.body.flags.has('in-school'));
   ids.get('school-map-toggle').click();tick();assert.equal(ids.get('school-map').hidden,false);
   key('KeyW');for(let i=0;i<26;i++)tick();key('KeyW','keyup');
   assert.equal(ids.get('school-room').textContent,school+' · '+room);
   assert.match(ids.get('school-route').textContent,/赠书|波形|描金|勾股定理/);
   assert.equal(testRenderer.scene.getObjectByName('雨天撑伞'),undefined);
   const walk=(code,n)=>{key(code);for(let i=0;i<n;i++)tick();key(code,'keyup');};
   const action=ids.get('school-interact');
   const central=room==='普通教室'||room==='几何教室';
   if(!central){
     if(room==='推光漆艺工坊'){
       assert.match(action.textContent,/赏漆盘/);
       const walking=testRenderer.camera;
       key('KeyE');tick();assert.equal(testRenderer.camera.name,'漆盘特写');
       assert.match(action.textContent,/团花/);
       assert.ok(!ids.get('school-back').hidden&&ids.get('school-map-toggle').hidden);
       key('Escape');tick();assert.ok(testRenderer.camera===walking);
       assert.ok(ids.get('school-back').hidden&&!ids.get('school-map-toggle').hidden);
       key('KeyE');tick();ids.get('school-back').click();tick();
       assert.ok(testRenderer.camera===walking&&doc.body.flags.has('in-school'));
       key('KeyE');tick();
       action.click();tick();assert.match(action.textContent,/双鱼/);
       action.click();tick();assert.match(action.textContent,/山月/);
       action.click();tick();assert.ok(testRenderer.camera===walking);
     }else{
       assert.match(action.textContent,/捐赠/);
       key('KeyE');tick();assert.equal(testRenderer.camera.name,'藏书特写');
       action.click();tick();assert.match(action.textContent,/中国著名中学/);
       action.click();tick();assert.match(action.textContent,/镇尺/);
     }
     walk('KeyS',26);walk('KeyA',48);walk('KeyW',22);
   }
   assert.equal(action.hidden,false);assert.match(action.textContent,/1\/3/);
   key('KeyE');tick();assert.match(action.textContent,/2\/3/);
   action.click();tick();assert.match(action.textContent,/3\/3/);
   walk('KeyS',central?26:22);assert.ok(action.hidden);
   if(!central)walk('KeyD',48);
   key('KeyD');for(let i=0;i<112;i++)tick();key('KeyD','keyup');
   assert.match(ids.get('school-room').textContent,/二层平台/);
   assert.match(ids.get('school-route').textContent,/连廊尽头/);
   key('KeyW');for(let i=0;i<32;i++)tick();key('KeyW','keyup');
   assert.match(ids.get('school-room').textContent,/二层 · /);
   assert.ok(Math.abs(testRenderer.camera.position.y-5.41)<.01);
   if(room==='藏书馆'){
     const walking=testRenderer.camera;
     assert.match(action.textContent,/珠算/);
     key('KeyE');for(let i=0;i<6;i++)tick();
     assert.equal(testRenderer.camera.name,'珠算特写');assert.ok(ids.get('school-map').hidden);
     action.click();for(let i=0;i<6;i++)tick();
     assert.match(action.textContent,/17 · 归零/);
     action.click();tick();assert.ok(testRenderer.camera===walking);
   }
   if(room==='推光漆艺工坊'){
     assert.match(action.textContent,/八拍练习/);
     key('KeyE');tick();assert.match(action.textContent,/120/);
     action.click();tick();assert.match(action.textContent,/停止练习/);
   }
   if(room==='普通教室'){
     const walking=testRenderer.camera;
     assert.match(action.textContent,/立体书 · 城隍庙戏楼/);
     action.click();for(let i=0;i<12;i++)tick();
     assert.equal(testRenderer.camera.name,'古城立体书特写');
     key('KeyE');tick();assert.ok(testRenderer.camera===walking);
   }
   walk('KeyS',32);walk('KeyD',45);
   assert.match(ids.get('school-room').textContent,/二层连廊/);
   walk('KeyW',35);
   assert.match(ids.get('school-room').textContent,/二层 · (古籍室|会议室|客房实训室|美术教室)/);
   if(room==='普通教室'){
     assert.match(action.textContent,/放下幕布/);
     key('KeyE');for(let k=0;k<8;k++)tick();
     assert.match(action.textContent,/校园纪事 1\/3/);
     action.click();tick();assert.match(action.textContent,/校园纪事 2\/3/);
     action.click();tick();assert.match(action.textContent,/收起幕布/);
     key('KeyE');for(let k=0;k<8;k++)tick();
     assert.ok(!testRenderer.scene.getObjectByName('校园纪事投影').visible);
   }
   if(room==='藏书馆'){
     assert.match(action.textContent,/河桥野望/);
     walk('KeyW',4);walk('KeyA',10);
     assert.match(action.textContent,/市楼金井/);
     key('KeyE');tick();assert.match(action.textContent,/翻阅中/);
     for(let k=0;k<7;k++)tick();
     assert.match(action.textContent,/河桥野望/);
     action.click();for(let k=0;k<8;k++)tick();
     assert.match(action.textContent,/超峰晓月/);
   }
   if(room==='推光漆艺工坊'){
     assert.match(action.textContent,/左床铺单/);
     key('KeyE');tick();assert.match(action.textContent,/左床套被/);
     action.click();tick();assert.match(action.textContent,/左床整枕/);
     key('KeyE');tick();assert.match(action.textContent,/已完成/);
     walk('KeyS',35);assert.ok(action.hidden);
     walk('KeyW',35);assert.match(action.textContent,/重练/);
     action.click();tick();assert.match(action.textContent,/左床铺单/);
   }
   ids.get('school-action').click();tick();
   assert.ok(testRenderer.scene===worldScene&&testRenderer.camera===worldEye);
   assert.ok(outside.distanceTo(worldEye.position)<.001);
   assert.ok(!doc.body.flags.has('in-school'));
   assert.ok(ids.get('school-map').hidden&&ids.get('school-map-toggle').hidden);
   key('KeyB');tick();key('KeyH');tick();walk('KeyS',8);
   assert.match(ids.get('school-room').textContent,/门厅/);
   walk('KeyS',8);tick();
   assert.ok(testRenderer.scene===worldScene&&!doc.body.flags.has('in-school'));
   assert.ok(outside.distanceTo(worldEye.position)<.001);
   assert.ok(ids.get('school-map').hidden&&ids.get('school-map-toggle').hidden);
   assert.match(ids.get('school-action').textContent,/进入教学楼/);
   const arrow=worldScene.getObjectByName('校园参观 · 入楼箭头');
   assert.ok(arrow.visible&&!arrow.material.depthWrite);
   walk('KeyW',13);tick();
   assert.ok(doc.body.flags.has('in-school'),'ground-level walk enters '+school);
   key('KeyB');tick();assert.ok(!doc.body.flags.has('in-school'));
   ids.get('campus-links').children[['平遥中学','平遥二中','平遥现代工程技术学校','古陶二中'].indexOf(school)].click();tick();
   const avatar=worldScene.getObjectByName('街景玩家角色');
   key('KeyP');tick();assert.ok(avatar.visible);
   const before=avatar.position.clone();
   key('KeyW');
   for(let n=0;n<50&&!doc.body.flags.has('in-school');n++)tick();
   key('KeyW','keyup');
   assert.ok(doc.body.flags.has('in-school'),school+' walk-in '+JSON.stringify([before,avatar.position,arrow.position]));
   assert.equal(testRenderer.scene.name,school+' · 室内');
   const atDoor=avatar.position.clone();
   walk('KeyS',16);tick();
   assert.ok(testRenderer.scene===worldScene&&avatar.visible);
   assert.ok(avatar.position.distanceTo(atDoor)<.45,'walking exit keeps the player at the entrance');
   key('KeyP');tick();assert.ok(!avatar.visible);
 }
 openStreetDirectory();schoolResult.click();tick();
 assert.match(ids.get('school-action').textContent,/前往校内/);
 key('KeyB');tick();assert.match(ids.get('school-action').textContent,/进入教学楼/);
 key('KeyB');tick();key('Escape');tick();assert.ok(testRenderer.scene===worldScene);
 coarsePointer.matches=true;
 ids.get('school-action').click();tick();
 assert.ok(doc.body.flags.has('in-school'));
 assert.equal(ids.get('school-action').textContent,'返回校园');
 const inside=testRenderer.camera,initial=inside.position.clone();
 const finger=(element,type,id,x=30)=>element.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),
   {isPrimary:id===1,button:0,pointerType:'touch',pointerId:id,clientX:x,clientY:40}));
 bootCanvas.setPointerCapture=noop;
 finger(walkTouch,'pointerdown',1);finger(bootCanvas,'pointerdown',2);
 finger(bootCanvas,'pointermove',2,130);tick();tick();
 assert.ok(inside.rotation.y<-.2&&inside.position.z<initial.z-.2,'hold forward and turn together');
 finger(walkTouch,'pointercancel',1);finger(bootCanvas,'pointerup',2);
 const stopped=inside.position.clone();tick();assert.ok(inside.position.equals(stopped));
 ids.get('school-action').click();tick();coarsePointer.matches=false;
 assert.equal(testRenderer.camera,worldEye);assert.equal(doc.pointerLockElement,null);
 console.log('Campus search, gate transfer, four marker crossings with and without avatar, indoor walks, two-finger touch and return passed.');
}
function checkSecondSchoolGate(scene,camera){
 const campus=scene.getObjectByName('平遥二中');
 const plaque=campus?.getObjectByName('平遥二中 · 北门校名石');
 assert.ok(plaque?.isMesh,'the north gate has a visible school-name face');
 scene.updateMatrixWorld(true);
 camera.updateMatrixWorld(true);
 const centre=plaque.getWorldPosition(new JT.Vector3());
 assert.ok(Math.abs(campus.worldToLocal(centre.clone()).x)<3,'school name sits in the middle of the gate opening');
 assert.ok(Math.abs(centre.clone().project(camera).x)<.35,'the street-search view frames the school name');
 const visibleMeshes=[];
 scene.traverseVisible(object=>{
  if(object.isMesh&&object.material.visible!==false)visibleMeshes.push(object);
 });
 function firstHit(start,end,margin=0){
  const direction=end.clone().sub(start);
  return new JT.Raycaster(start,direction.clone().normalize(),0,direction.length()+margin)
   .intersectObjects(visibleMeshes,false)[0];
 }
 function eyeAt(u,v){
  const p=campus.localToWorld(new JT.Vector3(u,0,v));
  p.y=bootGround(p.x,p.z)+1.68;
  return p;
 }
 // A high camera could see over the shop that hid the old stone. Model the
 // actual search viewpoint plus two people looking from the public street.
 assert.ok(Math.abs(camera.position.y-bootGround(camera.position.x,camera.position.z)-1.68)<.2,'gate search uses pedestrian eye height');
 const faceWidth=plaque.geometry.parameters.width;
 for(const [eye,offset] of [[camera.position,0],[eyeAt(-8,-23),-.32],[eyeAt(8,-23),.32]]){
  const target=plaque.localToWorld(new JT.Vector3(offset*faceWidth,0,0));
  const foreground=firstHit(eye,target,.05)?.object;
  assert.ok(foreground===plaque,`street sightline to the school name hit ${foreground?.name||foreground?.parent?.name||'nothing'}`);
 }
 for(const u of [-9.5,9.5]){
  const obstruction=firstHit(eyeAt(u,-20),eyeAt(u,24));
  assert.ok(!obstruction,`pedestrian passage at ${u} m is blocked by ${obstruction?.object.name}`);
 }
}
// The two names must lead to the photo-based gate and its clear street approach.
const {schoolSites:bootGateSites,schoolGatePoint:bootGatePoint,schoolWorld:bootGateWorld}=await import('../dist/school-sites-data.js');
function checkVocationalGate(scene,camera){
 const campus=scene.getObjectByName('平遥现代工程技术学校');
 const plaque=campus?.getObjectByName('职中北门竖向校名');
 assert.ok(plaque?.isMesh,'the new stepped gate has its vertical school name');
 scene.updateMatrixWorld(true);
 camera.updateMatrixWorld(true);
 const meshes=[];
 scene.traverseVisible(o=>{if(o.isMesh&&o.material.visible!==false)meshes.push(o);});
 function trace(start,end,margin=0){
  const direction=end.clone().sub(start);
  return new JT.Raycaster(start,direction.clone().normalize(),0,direction.length()+margin).intersectObjects(meshes,false)[0];
 }
 const nameFace=plaque.getWorldPosition(new JT.Vector3());
 const screen=nameFace.clone().project(camera);
 assert.ok(Math.abs(screen.x)<.7&&Math.abs(screen.y)<.85,'the school-name plane is framed by the search camera');
 const foreground=trace(camera.position,nameFace,.012)?.object;
 assert.equal(foreground?.name,plaque.name,`north-gate name is unobstructed from the search camera (hit ${foreground?.parent?.name}, ${foreground?.geometry?.type})`);
 const survey=bootGateSites.find(s=>s.id==='vocational');
 const at=(x,z)=>{const [u,v]=bootGateWorld(survey,...bootGatePoint(survey,x,z));return new JT.Vector3(u,bootGround(u,v)+1.5,v);};
 for(const x of [-4,0,4]){
  // Check permanent obstructions even when a moving pupil crosses the ray.
  const start=at(x,25.4),direction=at(x,-6).sub(start);
  const hit=new JT.Raycaster(start,direction.clone().normalize(),0,direction.length())
    .intersectObjects(meshes,false).find(({object})=>{
      for(let node=object;node;node=node.parent)if(node.name==='校门上下学'||node===crowd)return false;
      return true;
    });
  assert.ok(!hit,`north-gate approach at ${x} m is blocked by ${hit?.object.name||hit?.object.parent?.name}`);
 }
}
for(const [query,name] of [['一中北门','平遥中学 · 北门'],['和诚中学','平遥和诚中学 · 校门'],['实验中学','平遥实验中学 · 校门'],['古陶一中','古陶一中 · 校门'],['古陶二中','古陶二中 · 校门'],['古陶二中街景','古陶二中 · 校门街景'],['宁固中学','宁固中学 · 校门'],['宁固初级中学','宁固中学 · 校门'],['岳壁中学','岳壁中学 · 校门'],['岳壁一中','岳壁中学 · 校门'],['宁固中学周边','宁固中学 · 222省道街景'],['岳壁中学周边','岳壁中学 · 平孟路街景'],['文渊书店','宁固中学 · 文渊书店'],['百科书店','岳壁中学 · 百科书店'],['职业中学','平遥现代工程技术学校 · 校门'],['职业中学大门','平遥现代工程技术学校 · 校门'],['平遥现代工程学校北门','平遥现代工程技术学校 · 校门'],['平遥现代工程职业技术学院','平遥现代工程技术学校 · 校门'],['回廊教学楼','平遥现代工程技术学校 · 回廊教学楼'],['砖红教学楼','平遥实验中学 · 砖红教学楼'],['平遥二中','平遥二中'],['平遥二中 主楼','平遥二中 · 主教学楼'],['平遥三中','平遥三中 · 东南门']]){
 openStreetDirectory();streetQuery.value=query;streetQuery.dispatchEvent(new Event('input'));
 const result=ids.get('street-results').children.find(choice=>choice.children[0].textContent===name);assert.ok(result,query+' campus searchable');result.click();testRenderer.frame(performance.now()+950);
 assert.equal(ids.get('intro').hidden,true,'school selection enters the experience');
 if(name==='平遥二中')checkSecondSchoolGate(testRenderer.scene,testRenderer.camera);
 if(query==='平遥现代工程学校北门')checkVocationalGate(testRenderer.scene,testRenderer.camera);
}
for(const site of bootGateSites.filter(s=>['ninggu','yuebi'].includes(s.id))){
 const campus=testRenderer.scene.getObjectByName(site.name);
 assert.ok(campus.userData.townStreet.shops.length>=35);
 openStreetDirectory();ids.get('school-'+site.id).click();testRenderer.frame(performance.now()+980);
 const [x,z]=bootGateWorld(site,...site.gate);
 assert.ok(Math.hypot(testRenderer.camera.position.x-x,testRenderer.camera.position.z-z)<20,site.name+' gate remains within travel bounds');
}
assert.ok(testRenderer.scene.getObjectByName('古陶二中'),'Gutao No.2 is present in complete city');
const {campusCommerceShops:bootCampusShops,campusCommerceInfill:bootCampusInfill}=await import('../dist/campus-commerce-data.js');
const campusShopRoot=testRenderer.scene.getObjectByName('校园周边实名商铺');
assert.equal(campusShopRoot.userData.shops.length,bootCampusShops.length);
for(const name of ['三味文化生活馆(东城新村小区店)','惠达通讯(下西关街店)','兵兵厨卫(闫璧安居小区店)','喜味斋牛肉','甜屿烘焙','校前便利','熙品铺子便利店','南北小两口麻辣拌·麻辣烫(平遥二中店)','博泰维修复印(闫璧安居小区店)','晨光文具(平中旗舰店)','昶昊烘焙(平遥中学店)']){
 openStreetDirectory();streetQuery.value=name;streetQuery.dispatchEvent(new Event('input'));
 const result=ids.get('street-results').children.find(choice=>choice.children[0].textContent===name);assert.ok(result,name+' shop searchable');result.click();
 const shop=bootCampusShops.find(p=>p.name===name);assert.ok(Math.hypot(testRenderer.camera.position.x-shop.x,testRenderer.camera.position.z-shop.z)<20,name+' visit reaches storefront');
}
const {collectBuildingRecords:bootCommerceInventory}=await import('../dist/building-heights.js');
const {clearanceRect:bootCommerceRect,clearancePolygonsOverlap:bootCommerceOverlap}=await import('../dist/road-clearance.js');
const oldCommerceRecords=bootCommerceInventory(testRenderer.scene).filter(p=>!p.id?.startsWith('campus-retail-'));
// Compare the actual projected storefronts, not the superseded POI boxes.
assert.deepEqual(campusShopRoot.userData.shops.map(p=>p.id).sort(),bootCampusShops.map(p=>p.id).sort());
for(const p of [...campusShopRoot.userData.shops,...bootCampusInfill].filter(p=>p.newBuilding))for(const b of oldCommerceRecords){
 if(Math.hypot(b.x-p.x,b.z-p.z)>Math.max(b.w,b.d)+30)continue;
 assert.ok(!bootCommerceOverlap(p.ring,b.ring??b.footprint??bootCommerceRect(b.x,b.z,b.w,b.d,b.angle??0)),p.name+' must not overlap existing '+b.name);
}
console.log(`Campus shop integration: ${bootCampusShops.length} names, all seven neighbourhoods searchable, existing buildings clear.`);


const {schoolSites}=await import('../dist/school-sites-data.js');
const {civicSiteSurveys}=await import('../dist/civic-sites-data.js');
const {westNeighbourBlocks}=await import('../dist/west-neighbourhood-data.js');
assert.equal(ids.get('landmark-list').children.length,13+schoolSites.length+civicSiteSurveys.length+westNeighbourBlocks.length,'all registered schools and neighbourhoods appear alongside existing landmarks');
for(const name of ['平遥城隍庙','清虚观','双林寺','镇国寺']){
 openStreetDirectory();streetQuery.value=name;streetQuery.dispatchEvent(new Event('input'));
 const result=ids.get('street-results').children.find(c=>c.children[0].textContent===name+' · 地标近景');assert.ok(result,name+' searchable');result.click();
 const before=testRenderer.camera.position.clone();testRenderer.frame(performance.now()+1000);
 assert.ok(before.distanceTo(testRenderer.camera.position)<.01,name+' visit must not snap back into old city bounds');
 assert.ok(testRenderer.scene.getObjectByName(name));
}
schoolResult.click();testRenderer.frame(performance.now()+1100);
const campus=testRenderer.scene.getObjectByName('山西省平遥中学');assert.ok(!campus.children.some(o=>o.isPointLight&&o.visible),'daylight does not turn on campus lights');
for(const [query,name] of [['田森','田森汇 · 顺城路立面'],['平遥三中','平遥三中 · 东南门'],['新华书店','新华书店 · 田森对面']]){
  openStreetDirectory();streetQuery.value=query;streetQuery.dispatchEvent(new Event('input'));
  const result=ids.get('street-results').children.find(choice=>choice.children[0].textContent===name);assert.ok(result,query+' remains searchable');
  result.click();testRenderer.frame(performance.now()+1500);assert.equal(ids.get('intro').hidden,true);
}
assert.ok(testRenderer.scene.getObjectByName('田森汇'));assert.ok(testRenderer.scene.getObjectByName('平遥三中'));
assert.equal(testRenderer.scene.getObjectByName('田森街区人物'),undefined,'people remain removed in the shareable build');
for(const [query,name]of [['品牌内街','尚特奥特莱斯 · 品牌内街'],['明清街','明清街 · 南大街'],['东大街','东大街 · 木构商铺与院门'],['北大街','北大街 · 院门与生活街景'],['西大街','西大街 · 票号街景'],['城隍庙街','城隍庙街 · 庙前街景'],['文庙街','文庙街 · 花窗与书香院落'],['照壁南街','照壁南街 · 生活院落'],['账房','日昇昌 · 账房与窄院'],['小院近景','照壁南街 · 小院近景']]){
 openStreetDirectory();streetQuery.value=query;streetQuery.dispatchEvent(new Event('input'));
 const choice=ids.get('street-results').children.find(row=>row.children[0].textContent===name);assert.ok(choice,query+' search');choice.click();testRenderer.frame(performance.now()+1700);
 if(['明清街','东大街','北大街','西大街','城隍庙街','文庙街','照壁南街'].includes(query)){
  const visible=crowd.children.filter(o=>!o.isSprite&&o.visible);
  assert.ok(visible.length>=2,query+' has pedestrians immediately after a street jump');
  const start=visible.map(o=>o.position.clone());
  for(let i=1;i<=5;i++)testRenderer.frame(performance.now()+1700+i*100);
  assert.ok(visible.some((o,i)=>o.visible&&o.position.distanceTo(start[i])>.2),query+' has moving pedestrians on the real pavement');
 }
}
for(const name of ['洪武记饭店','天元奎饭店','永隆号','一得客栈','春旺客栈','武庙酒楼','协同庆商馆','翔升客栈','汾酒','杏花村老酒坊','北部街坊 · 院落补齐','县衙西侧街坊 · 院落补齐','东部街坊 · 院落补齐']){
 openStreetDirectory();streetQuery.value=name;streetQuery.dispatchEvent(new Event('input'));
 const result=ids.get('street-results').children.find(row=>row.children[0].textContent===name);assert.ok(result,name+' searchable in full city');result.click();testRenderer.frame(performance.now()+1750);
}
const {xiguanStops:bootXiguanStops}=await import('../dist/xiguan-corridor-data.js');
const {xiguanShopStops:bootXiguanShopStops}=await import('../dist/xiguan-corridor-layout.js');
for(const {name} of [...bootXiguanStops,...bootXiguanShopStops]){
 openStreetDirectory();streetQuery.value=name;streetQuery.dispatchEvent(new Event('input'));
 const result=ids.get('street-results').children.find(row=>row.children[0].textContent===name);assert.ok(result,name+' searchable in full city');result.click();testRenderer.frame(performance.now()+1800);
}
const bootXiguan=testRenderer.scene.getObjectByName('西关小学至绿色都城、田森与永安街');
assert.equal(bootXiguan.userData.namedShops.length,8);
// The 2026-12-03 inventory matches the frozen standalone's 175 rendered roofs.
// The verified entrance and the surveyed Yong'an junction replace seven
// inferred rows. Each unrelated roof must retain its frozen footprint.
const frozenXiguan=JSON.parse(readFileSync(new URL('../data/xiguan-corridor-review-20261203.json',import.meta.url),'utf8')).buildings;
const replacedXiguan=new Set([93,94,95,96,97,108,110].map(n=>'xiguan-edge-'+n));
const unchangedXiguan=frozenXiguan.filter(b=>!replacedXiguan.has(b.id));
const currentXiguan=new Map(bootXiguan.userData.heightRecords.map(b=>[b.id.replace(/^xiguan-corridor-/,''),b]));
assert.equal(unchangedXiguan.length,168);
// Separate from the frozen inventory, 绿色都城 recovered three gables,
// two diagonal blocks and seven lane ends after resolving overlaps.
const restoredXiguan=[18,19,20,25,27,48,49,50,51,52,53,54].map(n=>'xiguan-roof-'+n);
assert.deepEqual([...currentXiguan.keys()].filter(id=>id!=='xiguan-edge-110-east'),
 [...unchangedXiguan.map(b=>b.id),...restoredXiguan]);
for(const b of unchangedXiguan){
 const record=currentXiguan.get(b.id);
 if(b.id==='xiguan-roof-26'){
  // The middle row was shortened within its original envelope to clear
  // both restored neighbours. Check all four corners in the archived frame.
  const corners=[[-23.65,-9.05],[27.13,-9.05],[27.13,9.05],[-23.65,9.05]];
  assert.equal(record.ring.length,corners.length);
  corners.forEach(([u,v],i)=>{
   const [x,z]=record.ring[i],c=Math.cos(b.angle),s=Math.sin(b.angle);
   assert.ok(Math.hypot(x-b.x-u*c-v*s,z-b.z+u*s-v*c)<1e-8,'绿色都城 middle corner '+i);
  });
 }else if(b.id==='xiguan-edge-143'){
  // The archived 西5号 entrance cuts only the eastern 6.574 m of this
  // estimated shop row. Pin the two original corners and both new ends.
  assert.equal(record.entranceTrim,'B0L2B5JWV7');
  assert.ok(Math.abs(record.w-11.426)<1e-8);
  b.ring.forEach(([x,z],i)=>{
   const cut=i===1||i===2?6.574:0;
   const [u,v]=record.ring[i];
   assert.ok(Math.hypot(u-x+cut*Math.cos(b.angle),v-z-cut*Math.sin(b.angle))<1e-8,
    '西5号 entrance corner '+i);
  });
 }else assert.deepEqual(record.ring,b.ring,b.id+' retains its frozen footprint');
}
for(const id of replacedXiguan)assert.ok(!currentXiguan.has(id));
const eastRemnant=currentXiguan.get('xiguan-edge-110-east'),oldEast=frozenXiguan.find(b=>b.id==='xiguan-edge-110');
assert.ok(Math.abs(eastRemnant.w-14.1813)<.001&&eastRemnant.w<oldEast.w);
assert.deepEqual([eastRemnant.ring[0],eastRemnant.ring[3]],[oldEast.ring[0],oldEast.ring[3]]);
assert.ok(testRenderer.scene.getObjectByName('上西关街 · 兴平家园正门'));
const streetRefinement=testRenderer.scene.getObjectByName('古城实景参考街巷').userData.streetDetailReport;
assert.equal(streetRefinement.people,0);assert.equal(streetRefinement.courtyardEntrances.filter(p=>['东大街','北大街'].includes(p.street)).length,34);
for(const street of ['西大街','城隍庙街','文庙街','照壁南街']){assert.ok(streetRefinement.refinedStreets[street]>0);assert.ok(streetRefinement.courtyardDetails.some(p=>p.street===street));}
const ringRefinement=testRenderer.scene.getObjectByName('城外主干道沿街店面').userData;
assert.equal(ringRefinement.people,0);
for(const road of ['罗哲文路','王景慧街'])assert.equal(ringRefinement.refinedRoads[road],ringRefinement.shops.filter(p=>p.road===road).length);
// The visible duplicate houses came from two independent generators. Exercise
// their combined scene, not just the individual mall/market constructor.
const {collectBuildingRecords}=await import('../dist/building-heights.js');
const {clearanceRect,clearancePolygonsOverlap}=await import('../dist/road-clearance.js');
const {tiansenStreetAprons}=await import('../dist/west-sites-data.js');
const allRecords=collectBuildingRecords(testRenderer.scene),jiajiali=allRecords.find(b=>b.name==='家家利超市');
const footprint=b=>b.footprint??b.ring??clearanceRect(b.x,b.z,b.w,b.d,b.angle??0);
{
const {xingpingWorld:bootGatePoint}=await import('../dist/xingping-entrance.js');
const {createAvatarClearance:bootGateClearance}=await import('../dist/street-character.js');
const {mapData:bootGateMap}=await import('../dist/map-data.js');
const gateBlocker=bootGateClearance([...bootGateMap.buildings.map(([,h,r])=>[r,h]),...allRecords.map(b=>[footprint(b),b.height,b.holes])],()=>0);
for(const u of [-4.9,-3.45,3.45,4.9])for(let v=-28;v<=39;v++){
 const [x,z]=bootGatePoint(u,v);assert.ok(!gateBlocker(x,1.75,z),'兴平家园入口双向净空 '+u+' / '+v);
}
for(const [u,v] of [[-7.12,0],[7.12,0],[0,-2.4]]){
 const [x,z]=bootGatePoint(u,v);assert.ok(gateBlocker(x,1.75,z),'门柱与岗亭保留实体碰撞');
}
}
const bookstoreRecord=allRecords.find(b=>b.id==='xinhua-pingyao');assert.ok(bookstoreRecord,'the bookstore must be loaded in the complete city');
for(const b of allRecords){
 if(b!==jiajiali&&Math.hypot(b.x-jiajiali.x,b.z-jiajiali.z)<100)assert.ok(!clearancePolygonsOverlap(footprint(jiajiali),footprint(b)),`${b.id} overlaps Jiajiali`);
 if(b.id?.startsWith('west-road-infill-'))assert.ok(tiansenStreetAprons.every(r=>!clearancePolygonsOverlap(footprint(b),r)),`${b.id} occupies Tiansen's scooter apron`);
 if(b!==bookstoreRecord&&Math.hypot(b.x-bookstoreRecord.x,b.z-bookstoreRecord.z)<150)assert.ok(!clearancePolygonsOverlap(footprint(bookstoreRecord),footprint(b)),`${b.id} overlaps Xinhua Bookstore`);
}
assert.ok(!allRecords.some(b=>['yufeng-rear-3','yufeng-rear-4','yufeng-rear-6','yufeng-rear-7'].includes(b.id)));
for(const [query,name] of [['南城','南城 · 连续街坊全景'],['街坊全景','二中至三中 · 街坊全景'],['内部街巷','永安北路 · 内部街巷'],['柳根街','柳根街 · 南侧街区'],['迎薰门','迎薰门 · 绿化步道']]){
  openStreetDirectory();streetQuery.value=query;streetQuery.dispatchEvent(new Event('input'));
  const result=ids.get('street-results').children.find(choice=>choice.children[0].textContent===name);assert.ok(result,query+' search');
  result.click();testRenderer.frame(performance.now()+1800);assert.equal(ids.get('intro').hidden,true);
}
assert.ok(testRenderer.scene.getObjectByName('南城连续街坊 · 柳根街至南外环'));assert.ok(testRenderer.scene.getObjectByName('平遥二中至三中街坊'));assert.ok(testRenderer.scene.getObjectByName('迎薰门公园绿化'));
// Check Jinglin together with all legacy street lights, schools and courtyard fences.
const bookRoot=testRenderer.scene.getObjectByName('新华书店（平遥店）'),bookEntry=bookRoot.userData.streetLife;
testRenderer.scene.updateMatrixWorld(true);
for(const dx of [-.6,.6]){
 const [u,v]=bookEntry.entry,a=bookEntry.entryAngle;
 const start=bookRoot.localToWorld(new JT.Vector3(u+Math.sin(a)*4+Math.cos(a)*dx,1.5,v+Math.cos(a)*4-Math.sin(a)*dx));
 const end=bookRoot.localToWorld(new JT.Vector3(u+Math.sin(a)*.65+Math.cos(a)*dx,1.5,v+Math.cos(a)*.65-Math.sin(a)*dx));
 assert.equal(new JT.Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end)).intersectObject(testRenderer.scene,true).length,0,'bookstore entry must remain open in the complete city');
}
openStreetDirectory();streetQuery.value='景林';streetQuery.dispatchEvent(new Event('input'));
const jinglinChoice=ids.get('street-results').children.find(choice=>choice.children[0].textContent==='景林江米油糕');assert.ok(jinglinChoice);jinglinChoice.click();testRenderer.frame(performance.now()+2400);
testRenderer.scene.updateMatrixWorld(true);
const jinglin=testRenderer.scene.getObjectByName('景林江米油糕 · 照片细化门店');
const jinglinBlock=testRenderer.scene.getObjectByName('景林右侧 · 玻璃店面与小路及地税局');
const {jinglinContext:jinglinLayout}=await import('../dist/jinglin-context-data.js');
// Check the whole window width: the automatic row layout must not stretch
// Jinglin's tiled wall across the adjacent glass after the lane is moved.
for(const offset of [-1.35,-.65,.65,1.35]){
 const from=jinglinBlock.localToWorld(new JT.Vector3(jinglinLayout.glass.u+offset,2.2,5));
 const direction=new JT.Vector3(0,0,-1).transformDirection(jinglinBlock.matrixWorld);
 const hit=new JT.Raycaster(from,direction,0,3).intersectObject(testRenderer.scene,true)[0];
 assert.ok(hit?.object.parent===jinglinBlock&&hit.object.name.startsWith('生活街区材质-glass:'),'Jinglin wall must not cover the adjacent upper window');
}
for(const [root,u,v,length] of [[jinglin,0,4.2,3.5],...[-1.4,0,1.4].map(du=>[jinglinBlock,jinglinLayout.lane.u+du,5,jinglinLayout.lane.d+1])]){
 const from=root.localToWorld(new JT.Vector3(u,1.3,v)),direction=new JT.Vector3(0,0,-1).transformDirection(root.matrixWorld);
 assert.equal(new JT.Raycaster(from,direction,0,length).intersectObject(testRenderer.scene,true).length,0,'Jinglin entrance and its lane must stay clear in the complete city');
}
const landmarkLayer=ids.get('world').children.find(element=>element.id==='landmark-labels');
const {westGroundHeight:labelGround}=await import('../dist/west-terrain.js');
const labelToggle=ids.get('landmark-label-toggle');
let labelTime=performance.now()+3000;
const checkLabelHeight=(height,hidden)=>{
 testRenderer.camera.position.y=labelGround(testRenderer.camera.position.x,testRenderer.camera.position.z)+height;
 testRenderer.frame(labelTime+=150);
 assert.equal(landmarkLayer.hidden,hidden,`landmark label layer at ${height} metres above ground`);
};
checkLabelHeight(1.8,true);checkLabelHeight(11,true);checkLabelHeight(12.1,false);
checkLabelHeight(9,false);checkLabelHeight(7.9,true);
labelToggle.checked=false;labelToggle.dispatchEvent(new Event('change'));checkLabelHeight(30,true);
labelToggle.checked=true;labelToggle.dispatchEvent(new Event('change'));assert.equal(landmarkLayer.hidden,false);
checkLabelHeight(1.8,true);
window.dispatchEvent(escape);
assert.equal(ids.get('intro').hidden,false,'second Escape returns to setup');
assert.equal(doc.fullscreenElement,null);
const weatherRoot=testRenderer.scene.getObjectByName('天气效果');
let effectsTime=labelTime+100;
const particles=weatherRoot.getObjectByName('雨滴与雪花');
const controlsCamera=new JT.Vector3(-105,7,665);
testRenderer.camera.position.copy(controlsCamera);
for(const [mode,precipitation,maxFog] of [['rain',1,.0015],['snow',2,.0021],['fog',0,.0055],['storm',1,.0029],['clear',0,.0002]]){
 const option=ids.get(`weather-${mode}`);option.checked=true;option.dispatchEvent(new Event('change'));
 testRenderer.frame(effectsTime+=100);
 assert.equal(weatherRoot.userData.mode,mode);
 assert.equal(particles.material.uniforms.kind.value,precipitation);
 assert.ok(testRenderer.scene.fog.density<=maxFog,`${mode} visibility`);
}
const festivalOption=ids.get('festival-select');
festivalOption.value='spring';festivalOption.dispatchEvent(new Event('change'));
const festival=testRenderer.scene.getObjectByName('春节装饰');
assert.equal(festival.visible,true);
assert.ok(festival.userData.lanternPairs>0);
assert.ok(festival.userData.firecrackerStrings>0);
assert.ok(festival.getObjectByName('春节烟花')?.isPoints);
assert.ok(festival.userData.lanternCount>festival.userData.lanternPairs*4);
assert.ok(festival.userData.coloredTrees>20&&festival.userData.facades>50,'color both real trees and street-facing buildings');
const treeLights=festival.getObjectByName('树上多色彩灯');
assert.ok(new Set(treeLights.geometry.attributes.color.array).size>6,'tree lights use several colors');
testRenderer.camera.position.y=600;
testRenderer.frame(effectsTime+=100);
assert.ok(treeLights.visible,'aerial view preserves colored glows');
assert.ok(festival.children.filter(group=>group.isGroup).every(group=>group.children.every(mesh=>!mesh.visible)),'aerial view hides detailed lantern bodies and fixtures');
console.log('Festival coverage:',festival.userData);
festivalOption.value='ordinary';festivalOption.dispatchEvent(new Event('change'));assert.equal(festival.visible,false);
const player=testRenderer.scene.getObjectByName('街景玩家角色');
assert.deepEqual(player.getObjectByName('Head').scale.toArray(),[1,1,1],'the head uses the model’s natural proportions');
const playerSkins=[];
player.traverse(object=>{if(object.isSkinnedMesh)playerSkins.push(object);});
assert.equal(playerSkins.length,1,'the whole avatar uses one skinned mesh');
const [playerSkin]=playerSkins;
const weights=playerSkin.geometry.getAttribute('skinWeight');
const joints=playerSkin.geometry.getAttribute('skinIndex');
const blendedJoints=new Set();
for(let vertex=0;vertex<weights.count;vertex++){
 const weight=weights.getX(vertex);
 if(weight>.01&&weight<.99)blendedJoints.add(playerSkin.skeleton.bones[joints.getY(vertex)].name);
}
for(const joint of ['ElbowL','ElbowR','KneeL','KneeR'])assert.ok(blendedJoints.has(joint),`${joint} blends two joints`);
const pressP=(options={})=>window.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code:'KeyP',...options}));
const pressCharacterKey=(code,options={})=>window.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code,...options}));
assert.equal(ids.has('character-start'),false);
pressP();
pressCharacterKey('KeyO');
assert.equal(player.visible,false);
ids.get('start').click();
testRenderer.camera.position.set(-608,bootGround(-608,-46)+20,-46);
// A raised, sloping road tile exercises the same instancing used by city roads.
// Raycast the rendered tile independently of the player's surface sampler.
const testRoad=new JT.InstancedMesh(new JT.BoxGeometry(15,.10,15),new JT.MeshStandardMaterial(),1);
const roadTransform=new JT.Matrix4().makeRotationZ(.012);
roadTransform.setPosition(-608,bootGround(-608,-46)+.45,-46);
testRoad.setMatrixAt(0,roadTransform);
testRenderer.scene.add(testRoad);
const floorRay=new JT.Raycaster();
floorRay.ray.direction.set(0,-1,0);
openStreetDirectory();
pressCharacterKey('KeyO');
assert.equal(player.visible,false,'typing O in street search leaves the view alone');
ids.get('street-dialog').close();
for(const options of [{ctrlKey:true},{altKey:true},{metaKey:true},{shiftKey:true},{isComposing:true},{repeat:true}]){
 pressCharacterKey('KeyO',options);
 assert.equal(player.visible,false,'modifiers, composition and key repeat do not summon a character');
}
const originalSpawn=testRenderer.camera.position.clone();
const picker=ids.get('character-picker');
assert.deepEqual(picker.children.map(option=>option.value).sort(),['naiwa','traveller','woman']);
picker.value='naiwa';
picker.dispatchEvent(new Event('change'));
assert.ok(player.visible&&player.getObjectByName('NaiWaAvatar')?.isSkinnedMesh,'the picker enters the street as Naiwa');
const pickerPosition=player.position.clone();
picker.value='traveller';
picker.dispatchEvent(new Event('change'));
assert.equal(player.getObjectByName('StreetAvatar'),playerSkin,'the picker restores the traveller');
assert.ok(player.position.distanceTo(pickerPosition)<.001,'switching preserves the player position');
assert.equal(pressCharacterKey('Digit1'),true,'the laugh shortcut stays inactive on the traveller');
pressP();
testRenderer.camera.position.copy(originalSpawn);
pressP();
assert.equal(player.visible,true);
pressP({repeat:true});
assert.equal(player.visible,true);
assert.deepEqual(player.position.toArray(),[-608,bootGround(-608,-46),-46]);
assert.equal(ids.get('intro').hidden,true);
const initialCamera=testRenderer.camera.position.clone();
clickScene();
doc.dispatchEvent(Object.assign(new Event('mousemove'),{movementX:200,movementY:60}));
testRenderer.frame(effectsTime+=50);
assert.ok(testRenderer.camera.position.distanceTo(initialCamera)>1,'mouse orbits around the player');
assert.deepEqual(player.position.toArray(),[-608,bootGround(-608,-46),-46]);
function shoeClearance(skin=playerSkin){
 const positions=skin.geometry.getAttribute('position');
 const point=new JT.Vector3();
 player.updateMatrixWorld(true);
 let clearance=Infinity;
 for(let i=0;i<positions.count;i++){
  if(positions.getY(i)>=.001)continue;
  skin.getVertexPosition(i,point).applyMatrix4(skin.matrixWorld);
  floorRay.ray.origin.set(point.x,point.y+1,point.z);
  const [roadHit]=floorRay.intersectObject(testRoad,false);
  assert.ok(roadHit,'the animated shoe stays above the test road footprint');
  clearance=Math.min(clearance,point.y-roadHit.point.y);
 }
 return clearance;
}
function measurePlayerMove(codes,frames=10,frameMs=50,skin=playerSkin){
 const start=player.position.clone();
 for(const code of codes)window.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code}));
 const running=codes.includes('ShiftLeft');
 let touchedRoad=false;
 for(let frame=0;frame<frames;frame++){
  testRenderer.frame(effectsTime+=frameMs);
  const clearance=shoeClearance(skin);
  assert.ok(clearance>-.003,'animated soles do not penetrate the sloping road');
  assert.ok(clearance<(running ? .23 : .015),'walking stays grounded and running clears the road only briefly');
  if(clearance<.012)touchedRoad=true;
  if(!running)assert.ok(Math.abs(player.getObjectByName('Spine').rotation.x)<.10,'the walking torso stays nearly upright');
 }
 assert.ok(touchedRoad,'the stride meets the rendered road');
 for(const code of codes)window.dispatchEvent(Object.assign(new Event('keyup'),{code}));
 return player.position.distanceTo(start);
}
const walked=measurePlayerMove(['KeyW']);
assert.ok(walked>.3,'W moves the player');
const hip=player.getObjectByName('HipL');
assert.ok(Math.abs(hip.quaternion.x)>.02,'walking plays the model animation');
const slowFrames=measurePlayerMove(['KeyW'],5,100),regularFrames=measurePlayerMove(['KeyW']);
assert.ok(Math.abs(slowFrames-regularFrames)<.04,'a slow street render still travels the same distance in half a second');
assert.ok(measurePlayerMove(['KeyW','ShiftLeft'])>walked*2,'Shift switches to running');
for(const travel of [false,true]){
 const start=player.position.clone();
 if(travel)window.dispatchEvent(Object.assign(new Event('keydown'),{code:'KeyW'}));
 const space=(repeat=false)=>window.dispatchEvent(Object.assign(new Event('keydown'),{code:'Space',repeat}));
 space();
 const heights=[];
 for(let frame=0;frame<18;frame++){
  if(frame===4)space(); // No second impulse while airborne.
  if(frame===15)space(true); // Holding Space through landing does not relaunch.
  testRenderer.frame(effectsTime+=50);
  heights.push(shoeClearance());
 }
 assert.ok(Math.max(...heights)>.60&&Math.max(...heights)<.78,'jump reaches its expected apex');
 assert.ok(heights.every(height=>height>-.003)&&heights.at(-1)<.015,'jump lands back within normal sole clearance on the rendered road');
 assert.equal(player.position.distanceTo(start)>.3,travel);
 window.dispatchEvent(Object.assign(new Event('keyup'),{code:'Space'}));
 window.dispatchEvent(Object.assign(new Event('keyup'),{code:'KeyW'}));
}
const lastPlayerPosition=player.position.clone();
pressP();
assert.equal(ids.get('intro').hidden,true);
assert.equal(player.visible,false);
assert.equal(testRenderer.camera.position.x,lastPlayerPosition.x);
assert.equal(testRenderer.camera.position.z,lastPlayerPosition.z);
pressCharacterKey('Digit1');
assert.equal(player.visible,false,'1 is scoped to the Naiwa character');
pressCharacterKey('KeyO');
assert.equal(player.visible,true);
const naiwaSkin=player.getObjectByName('NaiWaAvatar');
assert.ok(naiwaSkin?.isSkinnedMesh,'O summons the yellow character directly from free view');
assert.equal(player.getObjectByName('StreetAvatar'),undefined);
pressCharacterKey('KeyO',{repeat:true});
assert.equal(player.getObjectByName('NaiWaAvatar'),naiwaSkin);
const laughIndex=naiwaSkin.morphTargetDictionary.Laugh;
const naiwaSpine=player.getObjectByName('Spine');
const naiwaFrame=()=>testRenderer.frame(effectsTime+=50);
pressCharacterKey('Digit1');
const laughLean=[];
for(let frame=0;frame<80;frame++){
 naiwaFrame();
 if(frame>=13&&frame<=26)laughLean.push(naiwaSpine.rotation.x);
 if(frame===20)assert.ok(naiwaSkin.morphTargetInfluences[laughIndex]>.8,'Naiwa opens its laughing mouth');
}
assert.ok(Math.max(...laughLean)-Math.min(...laughLean)>.16,'the torso shakes during the laugh');
assert.ok(Math.abs(shoeClearance(naiwaSkin))<.001,'the crouch rests on the sloping road');
function localJoint(name){
 return player.worldToLocal(player.getObjectByName(name).getWorldPosition(new JT.Vector3()));
}
function localForward(name){
 const inverseHeading=player.getWorldQuaternion(new JT.Quaternion()).invert();
 return player.getObjectByName(name).getWorldDirection(new JT.Vector3()).applyQuaternion(inverseHeading);
}
const highPalm=localJoint('WristR'),lowFist=localJoint('WristL');
assert.ok(highPalm.y-lowFist.y>.20&&highPalm.x>lowFist.x,'open palm on screen right, fist low at the belly');
const shoulder=localJoint('ShoulderR'),elbow=localJoint('ElbowR');
assert.ok(elbow.y<shoulder.y&&highPalm.y-shoulder.y<.13&&highPalm.x-shoulder.x>.35,
 'the arm extends out to the side with a low elbow');
const wrist=player.getObjectByName('WristR');
const palmNormal=new JT.Vector3(0,0,1).applyQuaternion(wrist.getWorldQuaternion(new JT.Quaternion()));
const towardCamera=testRenderer.camera.position.clone().sub(wrist.getWorldPosition(new JT.Vector3())).normalize();
assert.ok(palmNormal.dot(towardCamera)>.7,'the front view shows the broad face of the open hand');
const handBones=new Set();
wrist.traverse(bone=>handBones.add(naiwaSkin.skeleton.bones.indexOf(bone)));
const naiwaJoints=naiwaSkin.geometry.getAttribute('skinIndex');
const handPoint=new JT.Vector3();
let highestFinger=-Infinity;
for(let i=0;i<naiwaJoints.count;i++){
 if(!handBones.has(naiwaJoints.getX(i)))continue;
 naiwaSkin.getVertexPosition(i,handPoint);
 player.worldToLocal(naiwaSkin.localToWorld(handPoint));
 highestFinger=Math.max(highestFinger,handPoint.y);
}
const mouth=player.worldToLocal(player.getObjectByName('Head').localToWorld(new JT.Vector3(0,.123,.20)));
assert.ok(mouth.y-highestFinger>.035&&mouth.y-highestFinger<.15,'the open fingertips finish just below the closed mouth');
const gaze=localForward('Head');
const gazeYaw=JT.MathUtils.radToDeg(Math.atan2(gaze.x,gaze.z));
assert.ok(gazeYaw>20&&gazeYaw<40,'Naiwa turns its face toward the raised palm');
testRenderer.camera.updateMatrixWorld(true);
const eyes=[-1,1].map(()=>({shape:new JT.Box3(),screen:new JT.Box2(),vertices:new Set()}));
const eyeColors=naiwaSkin.geometry.getAttribute('color');
const restPositions=naiwaSkin.geometry.getAttribute('position');
for(let i=0;i<eyeColors.count;i++){
 if(restPositions.getY(i)<1.48||eyeColors.getY(i)<=Math.max(eyeColors.getX(i),eyeColors.getZ(i)))continue;
 const eye=eyes[Number(restPositions.getX(i)>0)];
 eye.vertices.add(i);
 // The pale reflection sits on the same side of each eye; compare the iris underneath.
 if(eyeColors.getY(i)<1.2*Math.max(eyeColors.getX(i),eyeColors.getZ(i)))continue;
 eye.shape.expandByPoint(handPoint.fromBufferAttribute(restPositions,i));
 naiwaSkin.getVertexPosition(i,handPoint);
 eye.screen.expandByPoint(naiwaSkin.localToWorld(handPoint).project(testRenderer.camera));
}
const [leftSize,rightSize]=eyes.map(eye=>eye.shape.getSize(new JT.Vector3()));
const [leftCenter,rightCenter]=eyes.map(eye=>eye.shape.getCenter(new JT.Vector3()));
leftCenter.x=-leftCenter.x;
assert.ok(leftSize.distanceTo(rightSize)<.0001&&leftCenter.distanceTo(rightCenter)<.0001,
 'the two irises have mirrored centres and the same dimensions in the model');
for(const eye of eyes){
 const size=eye.screen.getSize(new JT.Vector2());
 assert.ok(size.x*bootCanvas.clientWidth/2>5&&size.y*bootCanvas.clientHeight/2>7,'each iris remains legible in the gameplay view');
 const eyeRay=new JT.Raycaster();
 eyeRay.setFromCamera(eye.screen.getCenter(new JT.Vector2()),testRenderer.camera);
 const [hit]=eyeRay.intersectObject(naiwaSkin,false);
 assert.ok(hit&&eye.vertices.has(hit.face.a),'both irises are visible past the turned cheek');
}
assert.ok(Math.abs(player.getObjectByName('FingersR').rotation.x)<.15);
assert.ok(player.getObjectByName('FingersL').rotation.x<-1);
assert.ok(localJoint('FootR').x-localJoint('FootL').x>.65,'feet spread into the low stance');
assert.ok(player.getObjectByName('KneeR').rotation.x>.75);
assert.equal(naiwaSkin.morphTargetInfluences[laughIndex],0,'the smile closes on the final pose');
for(let i=0;i<8;i++)naiwaFrame();
assert.ok(highPalm.distanceTo(localJoint('WristR'))<.001,'the final pose stays frozen');
pressCharacterKey('Numpad1');
for(let i=0;i<18;i++)naiwaFrame();
assert.ok(naiwaSkin.morphTargetInfluences[laughIndex]>.75,'1 can replay from the held pose');
pressCharacterKey('KeyW');
for(let i=0;i<6;i++)naiwaFrame();
assert.equal(naiwaSkin.morphTargetInfluences[laughIndex],0,'walking interrupts the laugh');
// Sample one full stride after blending out of the laugh. The root turns
// while walking, so check both palm normals in the character's frame.
for(let i=0;i<20;i++){
 naiwaFrame();
 for(const [suffix,side] of [['L',-1],['R',1]]){
  const normal=localForward('Wrist'+suffix);
  const towardThigh=localJoint('Hip'+suffix).sub(localJoint('Wrist'+suffix)).normalize();
  assert.ok(normal.x*side<-.7&&normal.dot(towardThigh)>.45,'the swinging palm faces its own thigh');
 }
}
window.dispatchEvent(Object.assign(new Event('keyup'),{code:'KeyW'}));
const beforeSwap=player.position.clone();
const cameraBeforeSwap=testRenderer.camera.position.clone();
pressCharacterKey('KeyO');
assert.equal(player.getObjectByName('StreetAvatar'),playerSkin,'O restores the original character');
assert.ok(beforeSwap.distanceTo(player.position)<.001&&cameraBeforeSwap.distanceTo(testRenderer.camera.position)<.001);
coarsePointer.matches=true;
pressCharacterKey('KeyO');
const naiwaButton=ids.get('naiwa-toggle');
assert.equal(naiwaButton.hidden,false,'touch players can switch characters');
assert.equal(picker.value,'naiwa','the picker reflects the keyboard selection');
assert.equal(ids.get('naiwa-action').hidden,false);
naiwaButton.click();
assert.equal(player.getObjectByName('StreetAvatar'),playerSkin,'the touch toggle restores the traveller');
assert.equal(picker.value,'traveller');
assert.equal(ids.get('naiwa-action').hidden,true);
naiwaButton.click();
assert.equal(player.getObjectByName('NaiWaAvatar'),naiwaSkin,'the touch toggle selects Naiwa');
assert.equal(ids.get('naiwa-action').hidden,false);
naiwaButton.click();
coarsePointer.matches=false;
const cameraProbe=testRenderer.camera;
const {createAvatarClearance,createStreetCharacter}=await import('../dist/street-character.js');
const JTStandstill=new Set();
const wall=[[-3,-2.5],[3,-2.5],[3,-1.2],[-3,-1.2]];
const flat=()=>0;
const fakeAsset={scene:new JT.Group(),animations:['idle','walk','run'].map(name=>new JT.AnimationClip(name,1,[]))};
const probe=createStreetCharacter(new JT.Scene(),flat,fakeAsset,createAvatarClearance([[wall,5]],flat));
const probeCamera=cameraProbe.clone();
assert.equal(probe.teleport([0,4,-2],[0,0,-1]),true);
assert.ok(Math.abs(probe.root.position.z+2)>=.8,'spawning above a roof moves the player to clear ground');
probe.teleport([0,1,0],[0,1,1]);
probe.update(0,JTStandstill,probeCamera,new JT.Vector3(-8,0,-8),new JT.Vector3(8,7,8));
assert.ok(probeCamera.position.z>-1.2,'follow camera stops before reaching a wall');
probe.teleport([0,1,0],[0,1,-1]);
probe.update(0,JTStandstill,probeCamera,new JT.Vector3(-8,0,-8),new JT.Vector3(8,7,8));
assert.ok(probeCamera.position.z>4,'follow camera pulls back in open space');
// The merged schools/shops store rings and oriented dimensions rather than
// the older footprint field. Spawning from their roofs must find clear ground.
const {pointInRing:avatarPointInRing}=await import('../dist/geography.js');
const avatarHosts=[bootCommerceInventory(testRenderer.scene).find(p=>p.id?.startsWith('campus-retail-')),oldCommerceRecords.find(p=>p.id?.startsWith('west-interior-')&&p.w<20&&p.d<20)];
for(const host of avatarHosts){
 assert.ok(host,'integration fixture has a real building record');
 if(player.visible)pressP();
 testRenderer.camera.position.set(host.x,bootGround(host.x,host.z)+host.height+10,host.z);
 pressP();assert.equal(player.visible,true,'P still enables the merged avatar');
 const ring=host.ring??host.footprint??bootCommerceRect(host.x,host.z,host.w,host.d,host.angle??0);
 assert.ok(!avatarPointInRing(player.position.x,player.position.z,ring),`avatar must not spawn inside ${host.id}`);
}
// Reproduce the actual starting street: the former spawn was inside a tree
// planter and its camera was squeezed against the shop behind it.
if(player.visible)pressP();
testRenderer.camera.position.set(-1875,bootGround(-1875,128.7)+1.68,128.7);
testRenderer.camera.lookAt(-1872,bootGround(-1872,150)+2.55,150);
pressP();testRenderer.frame(effectsTime+=50);
const {createPavementSampler:spawnSampler}=await import('../dist/street-character.js');
const startingSurface=spawnSampler(testRenderer.scene,bootGround);
assert.ok(!startingSurface.blocked(player.position.x,player.position.z),'starting character stays outside actual street furniture');
assert.ok(Math.hypot(testRenderer.camera.position.x-player.position.x,testRenderer.camera.position.z-player.position.z)>3,'initial camera does not crowd the character');
console.log('Avatar integration: imported model, animation, pavement grounding, roof spawn clearance and camera collision passed.');
console.log('Scene boot, fullscreen entry, keyboard movement, two-stage Escape, full-day clock, weather and festival controls passed.');

// Drive through the same keyboard and form handlers in both entry points.
const vehicleDialog=ids.get('vehicle-dialog'),vehicleHud=ids.get('vehicle-hud');
function vehicleKey(code,frames=1){
 pressCharacterKey(code);
 for(let i=0;i<frames;i++)testRenderer.frame(effectsTime+=50);
 window.dispatchEvent(Object.assign(new Event('keyup'),{code}));
}
function submitCar(name){
 const field=ids.get('vehicle-input');
 field.value=name;
 field.dispatchEvent(new Event('input'));
 ids.get('vehicle-form').dispatchEvent(new Event('submit',{cancelable:true}));
}
function enterCar(name){
 vehicleKey('KeyF');
 assert.equal(vehicleHud.hidden,false,name+' is close enough to enter');
 assert.equal(player.visible,false,'the walking avatar stays out of the cabin');
 assert.equal(ids.get('vehicle-name').textContent,name);
}
function exitCar(){
 vehicleKey('KeyF');
 assert.equal(vehicleHud.hidden,true);
 assert.equal(player.visible,true,'F returns the driver to the street');
}
ids.get('vehicle-open').click();
assert.ok(vehicleDialog.open);
assert.equal(doc.pointerLockElement,null,'the command field releases mouse capture');
assert.deepEqual(ids.get('vehicle-choices').children.map(button=>button.textContent),
 ['轿车','电瓶车','自行车','直升机','观光小巴']);
submitCar('不存在的车');
assert.ok(vehicleDialog.open&&ids.get('vehicle-error').textContent,'invalid names can be corrected in place');
vehicleKey('KeyF');
assert.ok(vehicleDialog.open&&player.visible,'typing in the dialog does not enter a car');
submitCar('轿车');
assert.equal(vehicleDialog.open,false);
enterCar('轿车');
const chasePosition=testRenderer.camera.position.clone();
assert.equal(ids.get('vehicle-view').textContent,'第三人称');
vehicleKey('KeyV');
assert.equal(ids.get('vehicle-view').textContent,'第一人称');
assert.ok(testRenderer.camera.position.distanceTo(chasePosition)>1,'cockpit and chase cameras use different positions');
const dialReadings=[];
context.fillText=value=>dialReadings.push(value);
vehicleKey('KeyW',5);
delete context.fillText;
assert.ok(dialReadings.includes('D')&&dialReadings.includes(ids.get('vehicle-speed').textContent),
  'the sedan driver display follows the gear and speed of the car');
vehicleKey('KeyV');
assert.equal(ids.get('vehicle-view').textContent,'第三人称');
const beforeDrive=testRenderer.camera.position.clone();
vehicleKey('KeyW',14);
assert.ok(Number(ids.get('vehicle-speed').textContent)>0,'W accelerates the car');
assert.ok(testRenderer.camera.position.distanceTo(beforeDrive)>.25,'the camera follows a moving car');
vehicleKey('Space',20);
assert.equal(Number(ids.get('vehicle-speed').textContent),0,'holding Space stops the car');
exitCar();
enterCar('轿车');
exitCar();
vehicleKey('Tab');
submitCar('电瓶车');
enterCar('电瓶车');
const bicycleChase=testRenderer.camera.position.clone();
vehicleKey('KeyV');
assert.equal(ids.get('vehicle-view').textContent,'第一人称');
assert.ok(testRenderer.camera.position.distanceTo(bicycleChase)>1);
vehicleKey('KeyW',12);
assert.ok(Number(ids.get('vehicle-speed').textContent)>0);
vehicleKey('Space',20);
assert.equal(ids.get('vehicle-speed').textContent,'0');
exitCar();
vehicleKey('Tab');
submitCar('汽车');
console.log('Both vehicles passed menu, keyboard, camera, braking and re-entry checks.');
vehicleKey('KeyV');
assert.ok(testRenderer.camera.position.distanceTo(player.position)<2.2,'on-foot first person');
vehicleKey('KeyV');
assert.ok(testRenderer.camera.position.distanceTo(player.position)>2.2,'on-foot follow camera');
enterCar('轿车');
const roadCar=testRenderer.scene.getObjectByName('玩家车辆 · 轿车'),roadStart=roadCar.position.clone();
const pooledPassers=new Set(crowd.children.filter(o=>!o.isSprite));
pressCharacterKey('KeyW');
// The sedan accelerates at 6 m/s² and covers 48 m in four seconds.
for(let i=0;i<80;i++){
 testRenderer.frame(effectsTime+=50);
 const visible=crowd.children.filter(o=>!o.isSprite&&o.visible);
 assert.ok(visible.length<=18&&crowd.children.filter(o=>!o.isSprite).length<=18,
   'driving keeps both the visible crowd and reusable rig pool bounded');
}
window.dispatchEvent(Object.assign(new Event('keyup'),{code:'KeyW'}));
assert.ok(roadStart.distanceTo(roadCar.position)>40,'the starting road supports sustained driving');
const straight=roadCar.rotation.y;
vehicleKey('KeyA',5);
assert.ok(roadCar.rotation.y>straight,'A steers left while coasting');
vehicleKey('Space',42);
vehicleKey('KeyS',9);
assert.equal(ids.get('vehicle-gear').textContent,'R');
vehicleKey('Tab');
const paused=roadCar.position.clone();
vehicleKey('KeyW',3);
assert.equal(paused.distanceTo(roadCar.position),0,'command entry holds the car still');
for(const retired of ['su7','BMW','i6','l9','model3','yu7','Model Y','毛豆y']){
 submitCar(retired);
 assert.ok(vehicleDialog.open&&ids.get('vehicle-error').textContent,retired+' must be rejected');
 assert.equal(testRenderer.scene.getObjectByName('玩家车辆 · 轿车'),roadCar,'invalid commands preserve the active car');
 assert.equal(ids.get('vehicle-name').textContent,'轿车');
}
ids.get('vehicle-choices').children.find(button=>button.textContent==='电瓶车').click();
assert.equal(vehicleHud.hidden,false);
assert.equal(ids.get('vehicle-name').textContent,'电瓶车');
assert.ok(!roadCar.parent,'a new car replaces the old mesh');
exitCar();
console.log('Driving passed for sustained travel, steering, reverse, in-car replacement and walking views.');

vehicleKey('Tab');
submitCar('直升机');
assert.equal(vehicleDialog.open,false,'a helicopter fits on the starting road');
enterCar('直升机');
const aircraftRoot=testRenderer.scene.getObjectByName('玩家车辆 · 直升机');
const landingY=aircraftRoot.position.y;
vehicleKey('Space',25);
assert.ok(aircraftRoot.position.y>landingY+3,'Space lifts the skids off the road');
vehicleKey('KeyV');
assert.equal(ids.get('vehicle-view').textContent,'第一人称');
vehicleKey('KeyF');
assert.equal(vehicleHud.hidden,false,'exiting in midair keeps the pilot seated');
vehicleKey('Tab');
submitCar('轿车');
assert.ok(vehicleDialog.open&&aircraftRoot.parent,'changing vehicles in midair keeps the aircraft');
vehicleDialog.close();
vehicleKey('KeyQ',100);
assert.ok(Math.abs(aircraftRoot.position.y-landingY)<.1,'Q returns to the landing surface');
exitCar();
console.log('Helicopter passed takeoff, cockpit, airborne exit protection and landing.');

// Put a temporary barrier across the starting road in the test scene only.
// Exercise the real sampler, camera, UI, and re-spawn path in one sequence.
pressP();
testRenderer.camera.position.copy(beforeKeyboardMove);
vehicleKey('Tab');submitCar('轿车');
enterCar('轿车');
assert.equal(ids.get('vehicle-health').textContent,'100%');
const crashCar=testRenderer.scene.getObjectByName('玩家车辆 · 轿车');
const barrier=new JT.Mesh(new JT.BoxGeometry(14,3,.04));
barrier.rotation.y=crashCar.rotation.y;
barrier.position.copy(crashCar.position).add(new JT.Vector3(0,1,-82).applyAxisAngle(JT.Object3D.DEFAULT_UP,barrier.rotation.y));
testRenderer.scene.add(barrier);
vehicleKey('KeyV');
vehicleKey('KeyW',112);
assert.equal(crashCar.userData.wrecked,true,'a high-speed impact leaves a wreck');
assert.equal(ids.get('vehicle-health').textContent,'0%');
assert.equal(ids.get('vehicle-view').textContent,'第三人称');
assert.equal(ids.get('vehicle-wreck').hidden,false);
assert.equal(testRenderer.camera.near,.25);
const blastGroup=testRenderer.scene.getObjectByName('车辆撞击效果');
assert.ok(blastGroup.children.some(item=>item.visible),'impact effects are playing');
exitCar();
vehicleKey('KeyF');
assert.ok(player.visible&&vehicleHud.hidden,'a wreck cannot be driven');
vehicleKey('Tab');submitCar('轿车');
assert.ok(!blastGroup.parent&&!crashCar.parent,'replacement cleans up the wreck and smoke');
enterCar('轿车');
assert.equal(ids.get('vehicle-health').textContent,'100%');
assert.equal(ids.get('vehicle-wreck').hidden,true);
exitCar();
barrier.removeFromParent();barrier.geometry.dispose();barrier.material.dispose();
console.log('Crash, cockpit exit, wreck, smoke cleanup and full-health replacement passed.');

const corridorGroup=testRenderer.scene.getObjectByName('顺城路沿街建筑');
const corridorRecords=corridorGroup.userData.heightRecords;
assert.ok(corridorRecords.length>160 && corridorRecords.every(p=>p.ring.length>=3&&p.height>0));
assert.ok(corridorRecords.some(p=>p.z>3600)&&corridorRecords.some(p=>p.z<0));
openStreetDirectory();
ids.get('shuncheng-buildings').click();
const corridorChoices=ids.get('street-results').children;
assert.ok(corridorChoices.length>=corridorRecords.length);
corridorChoices[0].click();
testRenderer.frame(effectsTime+=150);
assert.equal(ids.get('shuncheng-prev').disabled,true);
ids.get('shuncheng-next').click();
testRenderer.frame(effectsTime+=150);
assert.equal(ids.get('shuncheng-position').textContent,'2 / '+corridorChoices.length);
assert.equal(new URL(ids.get('shuncheng-satellite').href).searchParams.get('maptype'),'satellite');
ids.get('shuncheng-prev').click();
testRenderer.frame(effectsTime+=150);
assert.equal(ids.get('street-name').textContent,corridorChoices[0].children[0].textContent);
console.log('Shuncheng buildings and north-to-south tour passed.');
const expectedDayScenes=[
 [360,'四块钱的烙饼'],[370,'清扫街面'],[440,'早市蒸笼'],[570,'西口'],[705,'饭点街坊'],
 [720,'平遥中学'],[720,'平遥二中'],[720,'现代工程技术学校'],[720,'和诚中学'],
 [900,'动态交通'],[1065,'动态交通'],[1160,'景林江米油糕'],[1200,'灯光秀'],[1260,'中段']
];
for(const [index,[minutes,location]] of expectedDayScenes.entries()){
 openStreetDirectory();
 const links=ids.get('day-scene-links').children;
 assert.equal(links.length,expectedDayScenes.length);assert.ok(!links[index].disabled);
 links[index].click();testRenderer.frame(effectsTime+=180);
 assert.equal(Number(ids.get('scene-time').value),minutes);
 assert.ok(ids.get('street-name').textContent.includes(location),ids.get('street-name').textContent);
}
for(const [shop,price] of [['景林江米油糕','9,999,999'],['晓亮书店',360]]){
 openStreetDirectory();streetQuery.value=shop;streetQuery.dispatchEvent(new Event('input'));
 const entry=ids.get('street-results').children.find(item=>item.children[0].textContent===shop);
 assert.ok(entry,shop);
 entry.click();testRenderer.frame(effectsTime+=150);
 assert.ok(testRenderer.scene.getObjectByName('购买圈 · '+shop).visible,shop+' for sale despite old saves');
 assert.ok(ids.get('job-goal').textContent.includes(shop));
 assert.ok(ids.get('job-hint').textContent.includes('¥'+price));
}
openStreetDirectory();
streetQuery.value='经营 · 西大街 · 西口候车点';streetQuery.dispatchEvent(new Event('input'));
ids.get('street-results').children[0].click();
testRenderer.frame(effectsTime+=150);
const waitingGroup=testRenderer.scene.getObjectByName('西大街候车游客');
assert.ok(waitingGroup.visible&&waitingGroup.children.length===6);
for(const mode of ['rain','storm','clear']){
 const option=ids.get('weather-'+mode);option.checked=true;option.dispatchEvent(new Event('change'));
 testRenderer.frame(effectsTime+=100);
 assert.ok(waitingGroup.children.every(person=>!person.getObjectByName('雨天撑伞')),mode+' queue without umbrellas');
}
assert.ok(testRenderer.scene.getObjectByName('观光小巴站 · 西大街 · 西口候车点').visible);
const navPicker=ids.get('job-picker'), navButtons=ids.get('job-destinations').children;
navPicker.open=true;testRenderer.frame(effectsTime+=150);
assert.equal(navButtons.length,6);
assert.match(navButtons[3].textContent,/景林江米油糕.*9,999,999/);
navButtons[3].click();testRenderer.frame(effectsTime+=150);
assert.match(ids.get('job-goal').textContent,/景林江米油糕/);
assert.ok(waitingGroup.visible&&!navPicker.open);
navButtons[0].click();
vehicleKey('Tab');submitCar('观光小巴');enterCar('观光小巴');
vehicleKey('KeyE');
const bus=testRenderer.scene.getObjectByName('玩家车辆 · 观光小巴');
assert.equal(waitingGroup.visible,false);
testRenderer.frame(effectsTime+=150);
assert.ok(navPicker.hidden&&ids.get("job-list").hidden);
assert.ok(bus.getObjectByName('随车游客').visible,ids.get('job-hint').textContent);
vehicleKey('KeyJ');testRenderer.frame(effectsTime+=150);
const compactNav=ids.get('job-guidance');
assert.ok(!compactNav.hidden&&ids.get('job-panel').hidden);
assert.match(compactNav.textContent,/中段候车点.*米/);
const initialNav=compactNav.textContent;
openStreetDirectory();
streetQuery.value='景林江米油糕';streetQuery.dispatchEvent(new Event('input'));
ids.get('street-results').children[0].click();
assert.equal(ids.get('trip-jump').hidden,false);
assert.match(ids.get('trip-jump-message').textContent,/车费/);
assert.ok(bus.getObjectByName('随车游客').visible);
ids.get('trip-resume').click();
assert.ok(!ids.get('street-dialog').open&&ids.get('trip-jump').hidden);
ids.get('overview').click();
assert.match(ids.get('trip-jump-message').textContent,/全城俯瞰/);
assert.ok(bus.getObjectByName('随车游客').visible);
ids.get('trip-resume').click();
const busStart=bus.position.clone();
vehicleKey('KeyW',70);
assert.ok(bus.position.distanceTo(busStart)>10,'tour cart moves along West Street');
assert.notEqual(compactNav.textContent,initialNav);
vehicleKey('KeyG');
assert.equal(bus.getObjectByName('随车游客').visible,false);
assert.equal(waitingGroup.visible,true);
testRenderer.frame(effectsTime+=150);
assert.ok(compactNav.hidden);
console.log('West Street pickup, compact guidance, cart driving and cancellation passed.');

if(process.argv.includes('--tour-check')){
 const {cars,characterPavement,oldTownStreets,westTourRoad}=globalThis.tourFixture;
 const view=testRenderer.camera;
 const blocked=[],countByLane=[0,0,0];
 let checked=0;
 for(let i=1;i<westTourRoad.length;i++){
  const [x,z]=westTourRoad[i-1],[ex,ez]=westTourRoad[i];
  const len=Math.hypot(ex-x,ez-z),dx=(ex-x)/len,dz=(ez-z)/len;
  const yaw=Math.atan2(-dx,-dz);
  for(let j=0;j<=Math.ceil(len*5);j++){
   const d=Math.min(len,j/5),px=x+d*dx,pz=z+d*dz;
   if(j%160===0){
    view.position.set(px,2,pz);oldTownStreets.update(view,effectsTime+=1000);
    characterPavement.invalidate();characterPavement.prepare(px,pz,40);
   }
   const hits=[0,-1.1,1.1].map((side,k)=>{
     const hit=cars.probe(px-side*dz,pz+side*dx,yaw);
     if(hit)countByLane[k]++;
     return !!hit;
   });
   if(hits.every(Boolean))blocked.push([px,pz]);
   checked++;
  }
 }
 console.log({checked,countByLane,blocked:blocked.length,examples:blocked.slice(0,3)});
 assert.equal(blocked.length,0,'all three tested offsets blocked at same cross-section');
}

if(process.argv.includes('--tour-check')){
 const {cars,westTourRoad,business}=globalThis.tourFixture;
 assert.deepEqual(business.state,{cash:999_999_999,owned:[],trips:0,orders:0,fault:null,ledger:[]});
 openStreetDirectory();streetQuery.value='经营 · 西大街 · 西口候车点';streetQuery.dispatchEvent(new Event('input'));
 ids.get('street-results').children[0].click();testRenderer.frame(effectsTime+=150);
 vehicleKey('Tab');submitCar('观光小巴');enterCar('观光小巴');vehicleKey('KeyE');
 function driveRoute(road,endpoint){
 const sign=Math.sign(road.at(-1)[0]-road[0][0]);
 const destination=road.findIndex(([x])=>x===endpoint);
 assert.ok(destination>0);
 const [tx,tz]=road[destination];
 const distance=()=>Math.hypot(tx-cars.position.x,tz-cars.position.z);
 // Test driver only sends keyboard events. No pose or speed overrides.
 pressCharacterKey('KeyW');
 let turn=null;
 for(let i=0;i<1100&&distance()>(tx===-445.8?1.8:8);i++){
   const {x,z}=cars.position;
   let j=1;
   while(j<destination&&(road[j][0]-x)*sign<10)j++;
   const [a,b]=road[j-1],[c,d]=road[j];
   const aimX=sign*Math.min(sign*tx,sign*x+10),aimZ=b+(d-b)*(aimX-a)/(c-a);
   const angle=Math.atan2(x-aimX,z-aimZ)-cars.heading;
   const correction=Math.atan2(Math.sin(angle),Math.cos(angle));
   const command=Math.abs(correction)<.045?null:correction>0?'KeyA':'KeyD';
   if(turn!==command){
     if(turn)window.dispatchEvent(Object.assign(new Event('keyup'),{code:turn}));
     if(command)pressCharacterKey(command);
     turn=command;
   }
   testRenderer.frame(effectsTime+=100);
 }
 for(const code of ['KeyW',turn].filter(Boolean))window.dispatchEvent(Object.assign(new Event('keyup'),{code}));
 vehicleKey('Space',10);
 assert.ok(distance()<=13,'stop remaining '+distance()+' at '+cars.position.toArray());
 vehicleKey('KeyE');testRenderer.frame(effectsTime+=180);
 }
 driveRoute(westTourRoad,-823.7);
 assert.match(ids.get('job-hint').textContent,/车费.*80/);
 assert.match(ids.get('job-menu').textContent,/¥1000000079$/);
 openStreetDirectory();streetQuery.value='景林江米油糕';streetQuery.dispatchEvent(new Event('input'));
 ids.get('street-results').children.find(item=>item.children[0].textContent==='景林江米油糕').click();
 const circle=testRenderer.scene.getObjectByName('购买圈 · 景林江米油糕');
 const purchaseAction=ids.get('purchase-action');
 testRenderer.frame(effectsTime+=180);vehicleKey('KeyE');
 assert.ok(circle.visible&&purchaseAction.hidden);
 assert.match(ids.get('job-menu').textContent,/¥1000000079$/);
 const walkToCircle=()=>{
   for(let i=0;i<25&&purchaseAction.hidden;i++)vehicleKey('KeyW');
   assert.equal(purchaseAction.hidden,false,'walk into the purchase circle');
 };
 ids.get('job-next').click();vehicleKey('KeyJ');
 walkToCircle();
 assert.match(purchaseAction.textContent,/景林江米油糕.*9,999,999/);
 vehicleKey('KeyS',3);
 assert.ok(purchaseAction.hidden);
 purchaseAction.click();
 testRenderer.frame(effectsTime+=180);
 assert.match(ids.get('job-menu').textContent,/¥1000000079$/);
 walkToCircle();
 vehicleKey('KeyE');testRenderer.frame(effectsTime+=180);
 assert.ok(!circle.visible&&purchaseAction.hidden);
 assert.equal(ids.get('job-hint').textContent,'已购买景林江米油糕');
 assert.equal(ids.get('purchase-notice').hidden,false);
 assert.equal(ids.get('purchase-notice').textContent,'已购买景林江米油糕');
 assert.match(ids.get('job-menu').textContent,/¥990000080$/);
 ids.get('job-ledger').open=true;testRenderer.frame(effectsTime+=180);
 assert.match(ids.get('job-receipts').textContent,/购入景林江米油糕.*9999999.*余 ¥990000080\n送客至中段候车点.*80.*余 ¥1000000079/);
 assert.deepEqual(business.state.owned,[3]);assert.equal(business.state.trips,1);
 assert.equal(business.state.cash,990_000_080);assert.equal(business.state.ledger.length,2);
 console.log('Keyboard-only West Street first fare, Jinglin purchase and current ledger passed');

 function startTrip(name){
   openStreetDirectory();streetQuery.value='经营 · '+name;streetQuery.dispatchEvent(new Event('input'));
   ids.get('street-results').children[0].click();testRenderer.frame(effectsTime+=150);
   vehicleKey('Tab');submitCar('观光小巴');enterCar('观光小巴');vehicleKey('KeyE');
 }
 startTrip('西大街 · 西口候车点');
 driveRoute(westTourRoad,-823.7);
 vehicleKey('KeyE');driveRoute(westTourRoad,-445.8);
 vehicleKey('KeyE');
 assert.match(ids.get('job-hint').textContent,/返程往西口/);
 const startHeading=cars.heading;
 for(const [direction,steering,fraction] of [['KeyW','KeyA',1],['KeyS','KeyD',2],['KeyW','KeyA',3]]){
   pressCharacterKey(steering);
   vehicleKey('Space',10);
   pressCharacterKey(direction);
   const goal=startHeading+fraction*Math.PI/3;
   for(let i=0;i<100&&cars.heading<goal-.035;i++)testRenderer.frame(effectsTime+=50);
   for(const code of [direction,steering])window.dispatchEvent(Object.assign(new Event('keyup'),{code}));
   vehicleKey('Space',10);
   assert.ok(Math.abs(cars.heading-goal)<.16,'turn at North Street');
 }
 driveRoute(westTourRoad.slice().reverse(),-1075.4);
 assert.match(ids.get('job-hint').textContent,/供货车故障/);
 assert.match(ids.get('job-menu').textContent,/¥990000392$/);
 startTrip('下西关街 · 物资中转点');
 assert.match(ids.get('job-hint').textContent,/糯米与红枣已装车/);
 const cargo=testRenderer.scene.getObjectByName('随车补货箱');
 assert.ok(cargo.visible);
 openStreetDirectory();streetQuery.value='晓亮书店';streetQuery.dispatchEvent(new Event('input'));
 ids.get('street-results').children[0].click();
 assert.match(ids.get('trip-jump-message').textContent,/货物将退回/);
 ids.get('trip-resume').click();
 assert.ok(cargo.visible);
 const {supplyCorridor}=await import('../dist/local-business.js');
 const {mapData:townData}=await import('../dist/map-data.js');
 driveRoute(supplyCorridor(townData.lowerWestRoad),-1888);
 assert.match(ids.get('job-hint').textContent,/恢复营业/);
 assert.equal(cargo.visible,false);
 assert.equal(business.state.cash,990_000_427);assert.equal(business.state.fault,null);
 assert.equal(business.state.trips,4);
 startTrip('西大街 · 西口候车点');
 ids.get('overview').click();ids.get('trip-leave').click();
 assert.ok(!cars.driving&&testRenderer.camera.position.y>2000);
 assert.equal(business.state.cash,990_000_427);
 assert.equal(business.state.trips,4);
 for(const slot of ['pingyao.business.v1','pingyao.business.v1.backup']){
   assert.deepEqual(JSON.parse(localStorage.getItem(slot)),{owned:[3,4],cash:120,trips:5,orders:3,fault:3,jinglinUndo20261215:true});
 }
 console.log('Continuous three-stop loop, three-point turn, purchase income, shortage, real cargo drive and restored trading passed');
}
for(const [query,label,name] of [['骑自行车','骑自行车','自行车'],['骑电动车','骑电动车','电瓶车']]){
 openStreetDirectory();streetQuery.value=query;streetQuery.dispatchEvent(new Event('input'));
 const target=ids.get('street-results').children.find(o=>o.children[0].textContent.endsWith(label));
 assert.ok(target,query);target.click();
 for(let i=0;i<3;i++)testRenderer.frame(effectsTime+=120);
 assert.equal(ids.get('vehicle-action-label').textContent,label);
 assert.equal(ids.get('vehicle-action').hidden,false);
 if(name==='电瓶车')pressCharacterKey('KeyO');
 const selectedSkin=player.getObjectByProperty('isSkinnedMesh',true);
 assert.equal(selectedSkin.name,name==='电瓶车'?'NaiWaAvatar':'StreetAvatar');
 enterCar(name);
 const ride=testRenderer.scene.getObjectByName('玩家车辆 · '+name);
 const start=ride.position.clone();
 const seated=ride.getObjectByProperty('isSkinnedMesh',true);
 assert.equal(seated.geometry,selectedSkin.geometry);
 assert.equal(seated.material,selectedSkin.material,'mounting keeps the active player outfit');
 assert.equal(seated.material.opacity,1,'the mounted player is never faded by the walking camera');
 assert.notEqual(seated.skeleton,selectedSkin.skeleton);
 assert.equal(ride.getObjectByName('ebike-rider').visible,false);
 assert.ok(seated.parent.parent.visible);
 vehicleKey('KeyV');assert.equal(seated.parent.parent.visible,false);
 vehicleKey('KeyV');assert.equal(seated.parent.parent.visible,true);
 assert.equal(seated.material,selectedSkin.material);
 if(name==='电瓶车')assert.ok(ride.getObjectByName('电动车后牌').userData.number);
 vehicleKey('KeyW',20);
 assert.ok(ride.position.distanceTo(start)>.5,query+' leaves the parking row');
 if(name==='自行车')assert.notEqual(ride.getObjectByName('自行车曲柄').rotation.x,0);
 vehicleKey('Space',10);exitCar();
 assert.equal(ride.getObjectByName('ebike-rider').visible,false);
 assert.equal(ride.getObjectByProperty('isSkinnedMesh',true),undefined);
 assert.equal(player.getObjectByProperty('isSkinnedMesh',true),selectedSkin);
 console.log(query,'street pickup and dismount passed',start.toArray());
}
