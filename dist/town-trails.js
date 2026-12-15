import * as T from 'three';
import {hopStop,createHopCourt} from './liugen-hop.js';
import {rallyStop,createTableRally} from './yiyuan-rally.js';
import {freeThrowStop,createFreeThrows} from './yongan-hoops.js';
import {basketStart,bakeryPick,newBakeryBasket} from './bakery-basket.js';
import {pancakeStop,pancakeTime} from './pingyao-mornings.js';
import {lanternShowStop,showAtYingxun} from './yingxun-show.js';
import {yardStops} from './community-courts.js';
import {townStops} from './local-business.js';

// The camera trail preserves actual player compositions in browser storage.
// The shuttle uses the existing West Street stops, independent of the cash ledger.
export const photoWalk=[pancakeStop,...yardStops,lanternShowStop];
export function photoVerdict(stop,pos,direction,minutes){
 if(stop===pancakeStop&&!pancakeTime(minutes))return '调到早上六点，等烙饼出锅';
 if(stop===lanternShowStop&&!showAtYingxun(minutes))return '调到晚上八点，等城墙亮起来';
 const target=new T.Vector3(...stop.target),to=target.sub(pos);
 if(to.length()>(stop===lanternShowStop?115:22))return '走近一点再拍';
 if(to.normalize().dot(direction)<.88)return '把目标移到画面中央';
 return '';
}
export function shuttleVerdict(car,stop){
 if(!car.driving||car.destroyed||!['sedan','cart'].includes(car.spec.id))return '请驾驶完好的轿车或观光小巴';
 if(Math.hypot(car.position.x-stop.eye[0],car.position.z-stop.eye[2])>12)return '请在站点 12 米内停靠';
 if(Math.abs(car.speed)>.35)return '请先停车';
 return '';
}
export function createTownTrails(get,camera,cars,visit,minutes,business,scene,onScore){
 const hud=get('trail-hud'),album=get('trail-album'),msg=get('trail-message');
 const direction=new T.Vector3(),prev=new T.Vector3();
 let mode='',index=0,requested=false,last='',hasPrev=false,stop=null,clean=true;
 const photos=new Map();
 const dot=get('basket-aim'),tryButton=get('trail-try');
 let basket=null,round=0,court=null;
 function basketView(pick){
  const status=basket.status(pick);
  if(status.done){finish(status.message);return;}
  if(msg.textContent!==status.message)msg.textContent=status.message;
  if(tryButton.textContent!==status.action)tryButton.textContent=status.action;
  dot.classList.toggle('on-tray',pick!==null);
 }
 function aim(){return bakeryPick(camera.position,camera.getWorldDirection(direction));}
 const key=i=>'pingyao.photo.v1.'+photoWalk[i].name;
 for(let i=0;i<photoWalk.length;i++){
  try{const data=localStorage.getItem(key(i));if(data?.startsWith('data:image/jpeg;base64,'))photos.set(i,data);}catch{}
 }
 function draw(){
  album.replaceChildren();
  photoWalk.forEach((s,i)=>{
   const button=document.createElement('button');
   if(photos.has(i)){
    const img=document.createElement('img');img.src=photos.get(i);img.alt=s.name;button.appendChild(img);
   }
   const title=document.createElement('span');title.textContent=(photos.has(i)?'✓ ':'')+s.name;button.appendChild(title);
   button.addEventListener('click',()=>begin('photo',i,s));
   album.appendChild(button);
  });
  get('trail-count').textContent=photos.size===photoWalk.length?'全套已集齐 · 平遥街拍达人':photos.size+' / '+photoWalk.length+' 张';
 }
 function begin(type,i,s){
  if(business.job){get('trail-count').textContent='请先完成或取消经营行程';return;}
  end();
  mode=type;index=i;requested=false;clean=true;hasPrev=false;last='';stop=s;
  const startCourt={hoops:createFreeThrows,rally:createTableRally,hop:createHopCourt}[mode];
  if(startCourt){
   visit(stop,990);hud.hidden=false;hud.classList.add('hoops-hud');
   hud.classList.toggle('rally-hud',mode==='rally');
   hud.classList.toggle('hop-hud',mode==='hop');
   court=startCourt(scene,get,onScore);return;
  }
  if(mode==='basket'){
   basket=newBakeryBasket([15,17,16,18][round++%4]);
   visit(stop,990);hud.hidden=false;dot.hidden=false;
   hud.classList.add('basket-hud');basketView(aim());return;
  }
  visit(stop,mode==='photo'?(s===pancakeStop?360:s===lanternShowStop?1200:930):570);
  hud.hidden=false;get('trail-try').textContent=type==='photo'?'拍照 K':'停靠 K';
 }
 function end(){
  court?.dispose();court=null;hud.hidden=true;dot.hidden=true;
  hud.classList.remove('basket-hud','hoops-hud','rally-hud','hop-hud');mode='';requested=false;stop=null;basket=null;
 }
 function atCourt(){return !cars.driving&&!business.job&&court.inPosition(camera);}
 function finish(text){dot.hidden=true;last=text;mode='done';msg.textContent=text;get('trail-try').textContent='收起 K';}
 function act(){
  if(!mode)return false;
  if(court){
   if(!atCourt())end();else court.act();
   return true;
  }
  if(mode==='done'){end();return true;}
  if(mode==='basket'){
   if(cars.driving||business.job){end();return true;}
   const pick=aim();basket.select(pick);basketView(pick);return true;
  }
  if(mode==='photo'){
   last=photoVerdict(stop,camera.position,camera.getWorldDirection(direction),minutes());
   requested=!last;
  }else{
   last=shuttleVerdict(cars,stop);
   if(!last){
    if(index===2){finish(clean?'三站平稳抵达 · 金牌接驳员':'完成接驳 · 下次试试全程低速无碰撞');return true;}
    stop=townStops[++index];hasPrev=true;prev.copy(cars.position);
   }
  }
  return true;
 }
 get('trail-hop').addEventListener('click',()=>begin('hop',0,hopStop));
 get('trail-rally').addEventListener('click',()=>begin('rally',0,rallyStop));
 get('trail-hoops').addEventListener('click',()=>begin('hoops',0,freeThrowStop));
 get('trail-basket').addEventListener('click',()=>begin('basket',0,basketStart));
 get('trail-shuttle').addEventListener('click',()=>begin('ride',0,townStops[0]));
 get('trail-try').addEventListener('click',act);get('trail-close').addEventListener('click',end);
 draw();hud.hidden=true;
 return {act,end,get shuttleActive(){return mode==='ride'&&hasPrev;},step(seconds){
  if(!court)return;
  if(!atCourt()){end();return;}
  court.update(seconds);
 },update(canvas){
  if(court)return;
  if(!stop||mode==='done')return;
  if(business.job){end();return;}
  if(mode==='basket'){
   if(cars.driving||Math.hypot(camera.position.x-stop.eye[0],camera.position.y-stop.eye[1],camera.position.z-stop.eye[2])>16){end();return;}
   basketView(aim());return;
  }
  if(mode==='ride'&&hasPrev){
   if(!cars.driving||cars.destroyed||cars.position.distanceTo(prev)>36){finish('行程中断 · 请从西口重新接客');return;}
   if(Math.abs(cars.speed)>8.33||cars.health<100)clean=false;
   prev.copy(cars.position);
  }
  if(requested){
   requested=false;
   const thumb=document.createElement('canvas');thumb.width=384;thumb.height=Math.max(1,Math.round(384*canvas.height/canvas.width));
   thumb.getContext('2d').drawImage(canvas,0,0,thumb.width,thumb.height);
   const data=thumb.toDataURL('image/jpeg',.83);photos.set(index,data);
   let saved=true;try{localStorage.setItem(key(index),data);}catch{saved=false;}
   draw();finish((saved?'照片已收入相册':'照片仅本次保留')+' · '+photos.size+'/'+photoWalk.length);return;
  }
  const p=cars.driving?cars.position:camera.position;
  const [x,,z]=mode==='photo'?stop.target:stop.eye,dx=x-p.x,dz=z-p.z;
  const bearing=['北','东北','东','东南','南','西南','西','西北'][(Math.round(Math.atan2(dx,-dz)*4/Math.PI)+8)%8];
  const hint=mode==='ride'?'第 '+(index+1)+' 站 · '+(cars.driving?'沿西大街慢行':'Tab 选车，F 上车'):'对准目标';
  msg.textContent=stop.name+' · '+bearing+' '+Math.round(Math.hypot(dx,dz))+' 米\n'+(last||hint);
 }};
}
