import * as T from 'three';
import {createPedestrianRig} from './street-character.js';
import {yingxunClearings} from './yingxun-park-data.js';
import {pointInRing} from './geography.js';
import {isMoatCorridor} from './moat-data.js';

export function pingyaoMinutes(now){
 const local=new Date(now+8*3600000);
 return local.getUTCHours()*60+local.getUTCMinutes();
}
// Regular season, per the scenic area's visitor notice. Arrival/departure
// times and the number of observers are staged, not measured attendance.
export function audienceFraction(minutes){
 return Math.max(0,Math.min(1,(minutes-1180)/20,(1228-minutes)/10));
}
export function spectatorPlaces(){
 const places=[];
 for(let n=0;n<80;n++){
  const row=Math.floor(n/16),side=n%2?1:-1,k=Math.floor(n%16/2);
  const z=695+row*4.25+1.72*Math.sin(n*17)+.45*Math.cos(k*4);
  const x=-43+(z-695)*.18+side*(5+Math.floor(k/2)*6.3+(k%2)*1.58+(row%2)*2.35)+.47*Math.sin(n*78);
  if(pointInRing(x,z,yingxunClearings[0].ring)&&!isMoatCorridor(x,z,1.2))
   places.push({x,z,yaw:Math.atan2(-64-x,650-z),height:.91+(n*31%17)*.01});
 }
 return places;
}

export function createYingxunAudience(scene,asset,view){
 if(!asset)return ()=>{};
 const root=new T.Group(),places=spectatorPlaces(),pool=[];
 root.name='迎薰门广场 · 观演游客';root.visible=false;scene.add(root);
 const phoneCase=new T.BoxGeometry(.144,.078,.009),screen=new T.BoxGeometry(.129,.064,.01);
 const shell=new T.MeshStandardMaterial({color:0x202226}),glow=new T.MeshBasicMaterial({color:0xffdf9a});
 function make(n){
  const rig=createPedestrianRig(asset,n%7,view),body=rig.root,p=places[n];
  body.scale.setScalar(p.height);body.position.set(p.x,.076,p.z);body.rotation.y=p.yaw;
  if(n%4===1){
   const device=new T.Group();device.add(new T.Mesh(phoneCase,shell));
   const face=new T.Mesh(screen,glow);face.position.z=-.003;device.add(face);
   device.position.set(.033,1.58,.337);device.rotation.x=-.28;body.add(device);
  }
  body.traverse(o=>{if(o.isMesh){o.userData.vehiclePart=true;o.castShadow=false;}});
  root.add(body);return rig;
 }
 let elapsed=0;
 return (dt,eye,minutes)=>{
  const count=Math.ceil(places.length*audienceFraction(minutes));
  root.visible=count>0&&Math.hypot(eye.x+43,eye.z-704,eye.y)<165;
  if(!root.visible)return;
  elapsed+=dt;
  // Stagger the first allocation to keep a direct jump to the show responsive.
  for(let k=0;k<5&&pool.length<count;k++)pool.push(make(pool.length));
  for(const [n,rig] of pool.entries()){
   const p=places[n],body=rig.root;
   if(n>=count){body.visible=false;continue;}
   const phase=(elapsed*.063+n*.38)%1;
   body.visible=true;
   body.rotation.y=p.yaw+.06*Math.sin(elapsed*.8+n);
   rig.update(dt,0,n%4===1?'look':n%5?'nod':'talk',n%4===1?.5+.018*Math.sin(elapsed+n):phase);
  }
 };
}
