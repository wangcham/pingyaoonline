import * as T from 'three';
import {xinhuaResidence} from './xinhua-residence.js';

// Static markings, backboard and ball all use this same local court frame.
// Axes in the simulation point right, up, and back towards the foul line.
export const yonganCourt={x:216.6,z:162.334,goal:12.425,board:12.804,line:8.2,rim:.227,height:3.286,floor:.247};
const {x,z,goal,board,line,rim,height,floor}=yonganCourt;
const {origin,angle}=xinhuaResidence,c=Math.cos(angle),s=Math.sin(angle);
const world=(dx,y,dz)=>[origin[0]+(x+dx)*c+(z-goal+dz)*s,y,origin[1]-(x+dx)*s+(z-goal+dz)*c];
export const freeThrowStop={
 name:'永安北路 · 院里投五球',freeCamera:true,
 eye:world(0,2.03,goal-line+.937),target:world(0,3.56,0),
 address:'社区活动场 · 看准中间亮区按两次 K，先定方向再出手。走离罚球线可退出。'
};
const radius=.119,release=goal-line-.183,releaseHeight=2.124;
const step=1/240,gravity=9.81,flight=1.074;

// Advance at a fixed rate even on slower devices. Resolve contact with the
// nearest point on the rim, the board face and the ground before scoring.
export function basketballShot(lateral,power){
 const p=new T.Vector3(0,releaseHeight,release);
 const reach=.039+power*(power<0?.343:.56);
 const v=new T.Vector3(lateral*.309/flight,(height-releaseHeight)/flight+gravity*flight/2,(-release-reach)/flight);
 const normal=new T.Vector3(),boardFace=goal-board+.084;
 let ticks=0,time=0,made=false,boardHit=false,rimHit=false,landed=false;
 function tick(){
  const oldY=p.y;
  p.addScaledVector(v,step);p.y-=gravity*step*step/2;v.y-=gravity*step;
  if(p.z<boardFace+radius&&p.z>boardFace-radius&&v.z<0&&
   Math.abs(p.x)<.9+radius&&p.y>3.229-radius&&p.y<4.279+radius){
   p.z=boardFace+radius;v.z*=-.71;boardHit=true;
  }
  const d=Math.hypot(p.x,p.z);
  if(!made&&d>1e-9&&Math.abs(p.y-height)<radius+.013){
   normal.set(p.x*(1-rim/d),p.y-height,p.z*(1-rim/d));
   const gap=normal.length();
   if(gap<radius+.013){
    if(gap===0)normal.set(0,1,0);else normal.multiplyScalar(1/gap);
    p.addScaledVector(normal,radius+.013-gap);
    const speed=v.dot(normal);
    if(speed<0){v.addScaledVector(normal,-1.61*speed);rimHit=true;}
   }
  }
  if(!made&&!landed&&oldY>height&&p.y<=height&&v.y<0&&Math.hypot(p.x,p.z)<=rim-radius-.012){
   made=true;
   // Net absorbs forward momentum and guides the ball down.
   v.x*=.12;v.z*=.12;v.y*=.8;
  }
  if(p.y<floor+radius){
   p.y=floor+radius;v.y=Math.abs(v.y)*.65;v.x*=.79;v.z*=.79;landed=true;
  }
 }
 return {p,get made(){return made;},get boardHit(){return boardHit;},get rimHit(){return rimHit;},
  get landed(){return landed;},get done(){return ticks>=540;},
  advance(seconds){
   time+=seconds;
   const target=Math.min(540,Math.floor(time/step+1e-7));
   while(ticks<target){tick();ticks++;}
  }};
}

// The meter is driven by the last displayed frame, including touch input.
// A K press only locks the needle that was actually visible to the player.
export function newHoopsRound(){
 let phase='aim',age=0,offset=0,shot=null,streak=0,best=0,score=0,previous='';
 const attempts=[];
 function needle(){
  const n=attempts.length;
  const progress=age*(.6+.052*n+(phase==='power'?.055:0))%2;
  return (1-2*Math.abs(1-progress))*((n+(phase==='power'?1:0))%2?-1:1);
 }
 function result(){
  if(shot.made)return shot.boardHit?'打板命中':shot.rimHit?'颠进去了':'空心入网';
  if(shot.rimHit)return '碰筐弹出';
  if(shot.boardHit)return '打板偏出';
  if(Math.abs(offset)>.58)return offset<0?'偏左了':'偏右了';
  return '没投进';
 }
 return {get phase(){return phase;},get shot(){return shot;},get needle(){return needle();},
  get tally(){return {attempts:[...attempts],score,best,streak};},
  get marks(){
   const record=attempts.map(v=>v?'●':'×');
   if(shot?.made||shot?.landed)record.push(shot.made?'●':'×');
   return record.join('')+'○'.repeat(5-record.length);
  },
  get status(){
   if(phase==='done')return {message:(score===5?'五投全中！':score>=3?'手感不错！':'再练一轮吧')+'  '+score+' / 5 命中 · 最长连中 '+best,action:'再来 K'};
   const summary='第 '+(attempts.length+1)+' / 5 球  ·  已中 '+(score+(shot?.made?1:0));
   if(phase==='flight')return {message:summary+'  ·  '+(shot.made||shot.landed?result():'出手了'),action:shot.made?'进球 +1':shot.landed?'未命中':'飞行中'};
   const aim=phase==='aim';
   return {message:summary+'  ·  '+(aim?(previous||'亮区定方向'):'方向已定'),action:aim?'定向 K':'出手 K'};
  },
  press(){
   if(phase==='aim'){offset=needle();phase='power';age=0;}
   else if(phase==='power'){shot=basketballShot(offset,needle());phase='flight';age=0;}
  },
  advance(seconds){
   if(phase==='done')return;
   age+=seconds;
   if(phase!=='flight')return;
   shot.advance(seconds);
   if(!shot.done)return;
   attempts.push(shot.made);
   if(shot.made){score++;streak++;best=Math.max(best,streak);}else streak=0;
   previous=streak>=2?streak+' 球连中':result();
   phase=attempts.length===5?'done':'aim';age=0;shot=null;
  }
 };
}

// A spinning game ball with recessed-looking channels. It exists only while
// the challenge is active and never participates in vehicle or NPC picking.
export function createFreeThrows(scene,get,onScore){
 const root=new T.Group(),ball=new T.Group();
 root.name='永安北路 · 罚球练习';root.position.fromArray(world(0,0,0));root.rotation.y=angle;
 scene.add(root);root.add(ball);
 const orange=new T.MeshStandardMaterial({color:'#e36b27',roughness:.76});
 const ink=new T.MeshStandardMaterial({color:'#381e18',roughness:.91});
 ball.add(new T.Mesh(new T.SphereGeometry(radius,36,24),orange));
 function seam(curve){
  const points=Array.from({length:96},(_,j)=>curve(j*Math.PI/48).normalize().multiplyScalar(radius));
  ball.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points,true),96,.00236,5,true),ink));
 }
 seam(a=>new T.Vector3(Math.cos(a),Math.sin(a),0));
 seam(a=>new T.Vector3(Math.cos(a),0,Math.sin(a)));
 for(const k of [-1,1])seam(a=>new T.Vector3(k*(.53-.36*Math.cos(2*a)),Math.sin(a),Math.cos(a)));
 const shadow=new T.Mesh(new T.CircleGeometry(radius,32),new T.MeshBasicMaterial({
  color:'#331c16',transparent:true,opacity:.35,depthWrite:false}));
 shadow.rotation.x=-Math.PI/2;root.add(shadow);
 const meter=get('shot-meter'),cursor=get('shot-cursor'),message=get('trail-message'),button=get('trail-try');
 const originEye=new T.Vector3(...freeThrowStop.eye),forward=new T.Vector3(...freeThrowStop.target).sub(originEye).normalize();
 const direction=new T.Vector3(),marks=get('shot-marks');
 let round=newHoopsRound(),spin=.38,closed=false;
 function draw(){
  const {phase,needle,shot,status}=round;
  const ready=phase==='aim'||phase==='power';
  const record=round.marks;
  if(marks.textContent!==record)marks.textContent=record;
  if(message.textContent!==status.message)message.textContent=status.message;
  if(button.textContent!==status.action)button.textContent=status.action;
  button.disabled=phase==='flight';
  meter.hidden=!ready;
  if(ready){
   cursor.style.left=((needle+1)*50).toFixed(2)+'%';
   meter.classList.toggle('sweet',Math.abs(needle)<=.145);
   meter.classList.toggle('power',phase==='power');
  }
  ball.visible=shadow.visible=phase!=='done';
  if(shot)ball.position.copy(shot.p);
  else ball.position.set(0,releaseHeight,release);
  ball.rotation.set(spin,.32,.27);
  const p=ball.position;
  shadow.position.set(p.x,.284,p.z);
  shadow.scale.setScalar(1+p.y*.095);
  shadow.material.opacity=.49/(1+p.y*.38);
 }
 draw();
 return {inPosition(camera){
   return camera.position.distanceTo(originEye)<1.25&&camera.getWorldDirection(direction).dot(forward)>.82;
  },
  act(){
   if(round.phase==='done')round=newHoopsRound();
   else round.press();
   draw();
  },
  update(dt){
   const shot=round.shot,scored=shot?.made;
   if(shot)spin+=dt*9.88;else spin=.38;
   round.advance(dt);
   if(!scored&&shot?.made)onScore?.();
   draw();
  },
  dispose(){
   if(closed)return;closed=true;
   meter.hidden=true;marks.textContent='';button.disabled=false;
   root.removeFromParent();root.traverse(m=>m.geometry?.dispose());
   orange.dispose();ink.dispose();shadow.material.dispose();
  }};
}
