import * as T from 'three';
import {showAtYingxun,yingxunStart,yingxunEnd} from './yingxun-show.js';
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
 return Math.max(0,Math.min(1,(minutes-(yingxunStart-20))/20,(yingxunEnd+10-minutes)/10));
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

// Live viewers and the camera app share the four projection palettes.
// A tiny drawn preview avoids rendering the whole city again per handset.
function phonePreview(phase){
 const w=96,h=48,data=new Uint8Array(w*h*4);
 const tint=[[238,152,62],[74,160,245],[67,183,181],[205,67,42]][phase];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const d=Math.abs(x-44);
  let rgb=[19,27,57];
  if(y<9)rgb=[35,33,51];
  if(y>=9&&y<21&&!(d<3&&y<16))rgb=tint;
  if(y===21&&x%6<4)rgb=tint;
  if(y>=21&&y<=34&&d<8)rgb=[207,119,34];
  if((y===25||y===31||y===35)&&d<12-(y-25)*.34)rgb=[255,221,121];
  if(y>22&&d>9&&Math.abs((d-10)%(y-20)-.49*(y-20))<.9)rgb=[163,163,126];
  if(x>84)rgb=[17,20,27];
  if(Math.hypot(x-90,y-24)<4)rgb=[255,59,46];
  if(x<6||y===0||y===h-1)rgb=[18,17,24];
  data.set(rgb,4*(y*w+x));data[4*(y*w+x)+3]=255;
 }
 const texture=new T.DataTexture(data,w,h);
 texture.colorSpace=T.SRGBColorSpace;texture.magFilter=T.LinearFilter;texture.needsUpdate=true;
 return texture;
}

// All targets are in the spine frame. Solve each arm as two rigid segments,
// keeping the palms on the phone edges while the idle clip moves the torso.
function phoneGrip(body,device){
 const spine=body.getObjectByName('Spine'),head=body.getObjectByName('Head');
 const arms=[-1,1].map(side=>{
  const suffix=side===1?'R':'L';
  const shoulder=body.getObjectByName('Shoulder'+suffix),elbow=body.getObjectByName('Elbow'+suffix);
  return {side,shoulder,elbow,upper:elbow.position.length(),palm:.231};
 });
 const axis=new T.Vector3(),bend=new T.Vector3(),upperDir=new T.Vector3(),down=new T.Vector3(0,-1,0);
 const inverse=new T.Quaternion();
 spine.add(device);
 return (t,n)=>{
  const pan=.038*Math.sin(t*.67+n*2.19),rise=.017*Math.sin(t*.92+n*1.81);
  device.position.set(pan,.588+rise+.011*Math.cos(n),.342);
  device.rotation.set(-.14+.04*Math.cos(t*.62+n),pan*1.36,.039*Math.sin(t*.781+n));
  head.rotation.set(.029-rise,pan*.93,.019*Math.cos(t*.71+n));
  for(const {side,shoulder,elbow,upper,palm} of arms){
   axis.set(.084*side,-.011,-.007).applyQuaternion(device.quaternion).add(device.position).sub(shoulder.position);
   const reach=axis.length();
   axis.normalize();
   const along=(upper*upper+reach*reach-palm*palm)/(2*reach);
   bend.set(side*.36,-1,.03);
   bend.addScaledVector(axis,-axis.dot(bend)).normalize();
   upperDir.copy(axis).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)));
   axis.multiplyScalar(reach).sub(upperDir).normalize();
   shoulder.quaternion.setFromUnitVectors(down,upperDir.normalize());
   axis.applyQuaternion(inverse.copy(shoulder.quaternion).invert());
   elbow.quaternion.setFromUnitVectors(down,axis);
  }
 };
}

export function createYingxunAudience(scene,asset,view){
 if(!asset)return ()=>{};
 const root=new T.Group(),places=spectatorPlaces(),pool=[];
 root.name='迎薰门广场 · 观演游客';root.visible=false;scene.add(root);
 const phoneCase=new T.BoxGeometry(.158,.083,.011),screen=new T.PlaneGeometry(.144,.071);
 const shell=new T.MeshStandardMaterial({color:0x202226}),previews=[0,1,2,3].map(phonePreview);
 const glow=new T.MeshBasicMaterial({map:previews[0],toneMapped:false});
 function make(n){
  const rig=createPedestrianRig(asset,n%6,view),body=rig.root,p=places[n];
  body.scale.setScalar(p.height);body.position.set(p.x,.076,p.z);body.rotation.y=p.yaw;
  if(n%8===1||n%8===4){
   const device=new T.Group();device.name='游客横拍手机';device.add(new T.Mesh(phoneCase,shell));
   const face=new T.Mesh(screen,glow);face.position.z=-.006;face.rotation.y=Math.PI;device.add(face);
   rig.grip=phoneGrip(body,device);rig.device=device;
  }
  body.traverse(o=>{if(o.isMesh){o.userData.vehiclePart=true;o.castShadow=false;}});
  root.add(body);return rig;
 }
 let elapsed=0;
 return (dt,eye,minutes,projection=0)=>{
  const count=Math.ceil(places.length*audienceFraction(minutes));
  root.visible=count>0&&Math.hypot(eye.x+43,eye.z-704,eye.y)<165;
  if(!root.visible)return;
  elapsed+=dt;
  const watching=showAtYingxun(minutes);
  glow.map=previews[projection]??previews[0];
  // Stagger the first allocation to keep a direct jump to the show responsive.
  for(let k=0;k<5&&pool.length<count;k++)pool.push(make(pool.length));
  for(const [n,rig] of pool.entries()){
   const p=places[n],body=rig.root;
   if(n>=count){body.visible=false;continue;}
   const phase=(elapsed*.063+n*.38)%1;
   body.visible=true;
   body.rotation.y=p.yaw+(watching?.028:.094)*Math.sin(elapsed*.8+n);
   // The normal gesture overlay saves and restores the idle joints. Override
   // them only after sampling it, never editing the shared pedestrian clips.
   rig.update(dt,0,watching||n%5?'nod':'talk',phase);
   if(rig.device)rig.device.visible=watching;
   if(!body.visible||!watching)continue;
   if(rig.grip)rig.grip(elapsed,n);
   else{
    const head=rig.head??=body.getObjectByName('Head');
    head.rotation.set(-.129+.029*Math.sin(elapsed*.73+n),.067*Math.sin(elapsed*.43+n),.019*Math.cos(elapsed+n));
   }
  }
 };
}
