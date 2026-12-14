import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {createJunctionLife,junctionPhase,junctionAdvance} from '../dist/junction-life.js';
const bytes=readFileSync(new URL('../dist/avatar/figure.glb',import.meta.url));
const asset=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
for(let t=0;t<160;t+=.25){
 const a=junctionPhase(t,0),b=junctionPhase(t,1);
 assert.ok(!(a.green&&b.green));
 if(a.walk)assert.ok(!a.green&&!b.green&&!a.amber&&!b.amber);
 assert.ok(a.remaining>0&&b.remaining>0);
}
const car={s:-30,speed:9,max:9};
for(let i=0;i<100;i++)junctionAdvance(car,-5,.15);
assert.equal(car.s,-5);assert.equal(car.speed,0);
junctionAdvance(car,Infinity,.1);assert.ok(car.s>-5);
const cars={driving:false,spec:{id:'sedan'},speed:6,heading:0};
const scene=new T.Scene(),camera=new T.PerspectiveCamera();camera.position.set(-1523,2,97);
const update=createJunctionLife(scene,citySurfaceRoads,()=>0,asset,cars);
const frame=(n,m=720)=>{for(let i=0;i<n;i++)update(.1,camera,m,false,true);};
frame(1);
const walkers=scene.getObjectsByProperty('name','下西关街 · 过街居民');
assert.equal(walkers.length,2);
const w=walkers[0],start=w.position.clone();
frame(589);assert.ok(w.position.equals(start));
frame(42);assert.ok(w.position.distanceTo(start)>3);
cars.position=w.position.clone();cars.driving=true;frame(6);
assert.ok(w.rotation.z>1.4);
const fallen=w.position.clone();
cars.driving=false;frame(15);assert.ok(w.position.equals(fallen));
frame(30);assert.equal(w.rotation.z,0);assert.ok(w.position.distanceTo(fallen)>.8);
frame(110);assert.ok(Math.abs(w.position.distanceTo(start)-11)<.01);
for(const m of [120,1080,120,720]){
 frame(850,m);
 const vehicles=scene.children[0].children.filter(o=>o.visible&&['私家车','出租车','公交车','小货车'].includes(o.name));
 assert.equal(vehicles.length,m===120?4:m===1080?20:16);
 assert.ok(vehicles.every(o=>Number.isFinite(o.position.length())));
}
console.log('Two signal cycles, queue stop/restart, crossing, impact recovery and density changes passed.');
const riders=scene.getObjectsByProperty('name','接送家长');
assert.equal(riders.length,2);
const courier=scene.getObjectByName('外卖骑手');
assert.ok(courier.getObjectByName('ebike-rider').visible);
update(.1,camera,900,true,true,true);
assert.ok(riders.every(o=>!o.getObjectByName('后座孩子').visible));
assert.ok(courier.getObjectByName('冬季挡风被').visible);
frame(1,120);
assert.ok(!courier.visible);
frame(1,1080);
assert.ok(courier.visible&&!courier.getObjectByName('冬季挡风被').visible);
assert.ok(riders.every(o=>o.getObjectByName('后座孩子').visible));
const startWheel=courier.getObjectByName('ebike-front-wheel').rotation.x;
frame(810,1080);
assert.ok(courier.getObjectByName('ebike-front-wheel').rotation.x<startWheel);
console.log('School pickup, courier, wheel rotation, winter cover and night thinning passed.');
const paint=scene.getObjectByName('顺城北路口 · 贴地标线');
assert.equal(scene.getObjectsByProperty('name','交通监控摄像头').length,4);
const {position:pts,color:tints}=paint.geometry.attributes;
const {westRoadSurfaceHeight,westGroundHeight}=await import('../dist/west-terrain.js');
let bothSides=new Set(),stripeSamples=0;
for(let k=0;k<pts.count;k++){
 const x=pts.getX(k),z=pts.getZ(k),y=pts.getY(k);
 assert.ok(Number.isFinite(x+y+z));
 const dz=z-(97.1+(x+1527.5)*(144.1-97.1)/(-1959.6+1527.5));
 if(x< -1550&&x> -1580&&Math.abs(dz)<5){
  const lift=westRoadSurfaceHeight(x,z)-westGroundHeight(x,z);
  assert.ok(Math.abs(y-lift-.017)<.001,'paint follows the asphalt crown');
  stripeSamples++;
  if(tints.getX(k)>tints.getZ(k)*3){
   bothSides.add(Math.sign(dz));
  }
 }
}
assert.ok(stripeSamples>100&&bothSides.size===2,'separate yellow bands on either side of the centre');
console.log('Junction road crown, double yellow lines and four camera housings passed.');

for(let tick=0;tick<3200;tick++){
 const t=tick/20,ew=junctionPhase(t,0),sn=junctionPhase(t,1,2),opposite=junctionPhase(t,1,3);
 const phases=[ew,sn,sn.left,opposite.left];
 assert.ok(phases.filter(p=>p.green||p.amber).length<=1,'conflicting phases at '+t);
 assert.ok(phases.every(p=>p.remaining>0&&p.remaining<=80));
 if(ew.walk)assert.ok(phases.every(p=>!p.green&&!p.amber));
}
const turnScene=new T.Scene(),turnUpdate=createJunctionLife(turnScene,citySurfaceRoads,()=>0,null,cars);
const east=turnScene.getObjectByName('顺城北路 · 左转向东'),west=turnScene.getObjectByName('顺城北路 · 左转向西');
const tracks=[[],[]];
for(let tick=0;tick<500;tick++){
 turnUpdate(.1,camera,720,false,true);
 for(const [i,v] of [east,west].entries()){
  const p=v.position.clone(),prev=tracks[i].at(-1);
  if(prev)assert.ok(p.distanceTo(prev)<.85,'turning trajectory jumps at '+tick);
  tracks[i].push(p);
 }
}
for(const [i,path] of tracks.entries()){
 const release=i===0?240:340;
 assert.ok(path[120].distanceTo(path[release-2])<.01,'waiting behind the stop line');
 assert.ok(path[release+25].distanceTo(path[release-2])>5,'green releases waiting traffic');
 assert.ok((path[release+100].x-path[release].x)*(i===0?1:-1)>25,'joins correct side street');
}
console.log('Both left turns wait for protected phases and join opposite directions on West Guan Street.');
const lampScene=new T.Scene(),lampUpdate=createJunctionLife(lampScene,citySurfaceRoads,()=>0,null,cars);
const taxi=lampScene.getObjectByName('顺城北路 · 左转向东');
const rear=taxi.getObjectByName('后组合灯'),stop=taxi.getObjectByName('高位刹车灯');
const blink=taxi.getObjectByName('左后转向灯');
const lampFrame=(night=false,wet=false)=>lampUpdate(.1,camera,720,night,true,false,wet);
lampFrame();assert.equal(rear.material.emissiveIntensity,0);
lampFrame(false,true);assert.equal(rear.material.emissiveIntensity,.45);
lampFrame(true);assert.equal(rear.material.emissiveIntensity,.85);
let flashes=0;
for(let i=0;i<150;i++){lampFrame();if(blink.visible)flashes++;}
assert.ok(flashes>20&&flashes<120);
assert.ok(stop.visible&&rear.material.emissiveIntensity>2);
for(let i=0;i<120;i++)lampFrame();
assert.ok(!stop.visible&&rear.material.emissiveIntensity===0);
console.log('Rain, night, stop lamps and rear turn signals passed.');
// Project painted vertices back to the two surveyed carriageways.
for(const [,,,path] of citySurfaceRoads.filter(r=>r[2]==='顺城北路')){
 const j=path.findIndex(([x,z])=>Math.abs(x+1523)<6&&Math.abs(z-97)<2);
 const [x,z]=path[j],[a,b]=path[j-1],len=Math.hypot(x-a,z-b);
 const dx=(x-a)/len,dz=(z-b)/len;
 let split=0,bike=0;
 const crossing=new Set();
 for(let k=0;k<pts.count;k++){
  const u=pts.getX(k)-x,v=pts.getZ(k)-z,s=u*dx+v*dz,lateral=v*dx-u*dz;
  if(s<-10.1&&s>Math.max(-len,-57)){
   if(Math.abs(lateral+1.59)<.001)split++;
   if(Math.abs(lateral-2.42)<.001)bike++;
  }
  if(Math.abs(s+8.9)<.001&&Math.abs(lateral)<4.5)crossing.add(Math.round(lateral/.97));
 }
 assert.ok(split>10&&bike>10);
 assert.equal(crossing.size,9);
}
console.log('Both divided approaches have nine crossing bands, turning lane and cycle lane markings.');
const crossScene=new T.Scene(),crossUpdate=createJunctionLife(crossScene,citySurfaceRoads,()=>0,asset,cars);
const across=crossScene.getObjectsByProperty('name','顺城北路 · 过街居民');
assert.equal(across.length,2);
const walkFrame=()=>crossUpdate(.1,camera,720,false,true,false,true);
walkFrame();
const origins=across.map(p=>p.position.clone());
for(let i=1;i<590;i++)walkFrame();
across.forEach((p,i)=>assert.ok(p.position.equals(origins[i])));
for(let n=0;n<180;n++){
 const before=across.map(p=>p.position.clone());
 walkFrame();
 across.forEach((p,i)=>assert.ok(p.position.distanceTo(before[i])<.15));
}
across.forEach((p,i)=>{
 const distance=p.position.distanceTo(origins[i]);
 assert.ok(distance>16&&distance<24,'across both carriageways: '+distance);
 assert.equal(p.getObjectByName('雨天撑伞'),undefined);
});
for(let n=0;n<800;n++)walkFrame();
across.forEach((p,i)=>assert.ok(p.position.distanceTo(origins[i])<.01));
console.log('Divided road pedestrians wait, cross both carriageways and return next cycle');
const posts=scene.getObjectsByProperty('name','独立人行信号灯');
assert.equal(posts.length,8);
for(let i=0;i<8;i+=2){
 const a=posts[i],b=posts[i+1],towards=b.position.clone().sub(a.position).normalize();
 assert.ok(a.getWorldDirection(new T.Vector3()).dot(towards)>.98);
 assert.ok(b.getWorldDirection(new T.Vector3()).dot(towards)<-.98);
 assert.equal(a.children.at(-1).material.map,b.children.at(-1).material.map);
}
for(const [seconds,walk,remaining] of [[0,false,60],[59.5,false,1],[60,true,16],[75.5,true,1],[76,false,64],[139,false,1]]){
 const phase=junctionPhase(seconds,0);
 assert.equal(phase.walk,walk);assert.equal(phase.walkRemaining,remaining);
}
console.log('Eight facing pedestrian heads and shared red/green countdown passed');
const trike=scene.getObjectByName('快递三轮车');
assert.ok(trike.getObjectByName('快递车厢'));
const leftWheel=trike.getObjectByName('ebike-rear-wheel'),rightWheel=trike.getObjectByName('快递车右后轮');
assert.ok(rightWheel.position.x-leftWheel.position.x>.8);
const prior=leftWheel.rotation.x;
let stopped=false,moving=false;
for(let i=0;i<810;i++){
 update(.1,camera,720,false,true);
 assert.equal(leftWheel.rotation.x,rightWheel.rotation.x);
 const light=trike.getObjectByName('快递车尾灯').material.emissiveIntensity;
 if(trike.userData.roadSpeed===0&&light>2)stopped=true;
 if(trike.userData.roadSpeed>4&&light<.1)moving=true;
}
assert.ok(stopped&&moving&&leftWheel.rotation.x<prior);
frame(1,120);assert.ok(!trike.visible);
console.log('Parcel trike wheel pair, stop lamp, restart and late-night thinning passed.');
update(.1,camera,720,true,true,true,true);
const capes=scene.getObjectsByProperty('name','骑行雨披'),covers=scene.getObjectsByProperty('name','冬季挡风被');
assert.equal(capes.length,4);assert.equal(covers.length,4);
assert.equal(new Set(capes.map(c=>c.material[0].color.getHex())).size,4);
for(const mesh of [...capes,...covers]){
 assert.ok(mesh.visible&&mesh.geometry.attributes.position.array.every(Number.isFinite));
 assert.ok(mesh.geometry.groups.some(g=>g.materialIndex===1));
}
update(.1,camera,720,false,true,false,true);
assert.ok(capes.every(c=>c.visible)&&covers.every(c=>!c.visible));
frame(1);
assert.ok(capes.every(c=>!c.visible));
console.log('Rain capes, reflective bands and curved winter leg covers passed');
const wear=scene.getObjectByName('路口补丁裂纹与排水设施');
const wearPos=wear.geometry.attributes.position;
assert.ok(wearPos.array.every(Number.isFinite));
let gutter=0;
for(let i=0;i<wearPos.count;i++){
 const x=wearPos.getX(i),z=wearPos.getZ(i),y=wearPos.getY(i);
 const offset=z-(97.1+(x+1527.5)*(144.1-97.1)/(-1959.6+1527.5));
 if(x<-1540&&Math.abs(offset)>4.32&&Math.abs(offset)<4.69){
  const clearance=y-westRoadSurfaceHeight(x,z)+westGroundHeight(x,z);
  assert.ok(clearance>.008&&clearance<.015);
  gutter++;
 }
}
assert.ok(gutter>=170);
update(.1,camera,720,false,true,false,true);assert.ok(wear.material.roughness<.4);
frame(1);assert.ok(wear.material.roughness>.9);
console.log('Junction grates follow recessed gutter and respond to rain');
frame(1,900);
const cycle=scene.getObjectByName('自行车居民');
assert.ok(cycle.visible);
const crank=cycle.getObjectByName('自行车曲柄'),shoes=cycle.getObjectsByProperty('name','ebike-shoe');
const initialAngle=crank.rotation.x;
for(let i=0;i<810;i++){
 frame(1,900);
 assert.ok(Math.abs(shoes[0].position.y+shoes[1].position.y-.71)<.001);
 assert.ok(Math.abs(shoes[0].position.z+shoes[1].position.z)<.001);
}
assert.ok(crank.rotation.x<initialAngle);
frame(1,720);assert.ok(!cycle.visible);
frame(1,900);assert.ok(cycle.visible);
frame(1,120);assert.ok(!cycle.visible);
console.log('Pedal bicycle crank, opposing feet and schedule passed');
const fence=scene.getObjectByName('下西关街 · 行人护栏');
const guide=scene.getObjectByName('下西关街 · 导向盲道');
const dots=scene.getObjectByName('下西关街 · 提示盲点');
assert.equal(fence.count,4*(6*3+5*11));
assert.equal(dots.count,200);
assert.equal(guide.count,4*(48+46*4+10));
const matrix=new T.Matrix4(),point=new T.Vector3();
for(const batch of [fence,guide,dots])for(let i=0;i<batch.count;i++){
 batch.getMatrixAt(i,matrix);point.setFromMatrixPosition(matrix);
 assert.ok(Number.isFinite(point.y));
 if(batch===fence)for(const post of posts)assert.ok(post.position.distanceTo(point)>1.2);
}
console.log('Four guard rail sections and tactile guidance strips clear signal poles');
