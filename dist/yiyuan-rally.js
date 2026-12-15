import * as T from 'three';
import {yiyuanTables} from './yiyuan-park.js';
import {yiyuanStationeryWorld} from './yiyuan-stationery-row.js';

const [u,v]=yiyuanTables[0];
function point(x,y,z){
 const [a,b]=yiyuanStationeryWorld(u+x,v+z);
 return [a,y,b];
}
export const rallyStop={
 name:'艺苑东街 · 树下接八球',freeCamera:true,
 eye:point(0,2.078,3.514),target:point(0,1.046,.285),
 address:'小游园西侧球台 · 等球在近台落一次，白针进绿区按 K 回球。走开或转身退出。'
};

const contact=1.56,reach=.358,top=.971,g=9.81,total=8;
const lanes=[-.287,.329,.088,-.382,.269,-.136,.364,-.331];

// Each stroke has two ballistic arcs. Solve the first velocity for a
// point on the other half of the table, then lose speed on contact.
// Positive z points toward the player. Times here are simulation seconds.
export function rallyArc(start,toX,sign,index){
 const impact=.552+.031*(index%4),bounce=.532-.006*(index%3);
 const z0=sign*start.z,vz=(impact-z0)/bounce;
 const vy=(top-start.y)/bounce+g*bounce/2;
 const duration=bounce+(contact-impact)/(.924*vz);
 const dx=(toX-start.x)/(bounce+.924*(duration-bounce));
 function at(t){
  const before=Math.min(t,bounce),after=t-before,travel=before+after*.924;
  const y=after>0?top+after*((g*bounce-vy)*.836-after*g/2):start.y+before*(vy-before*g/2);
  return new T.Vector3(start.x+travel*dx,y,sign*(z0+vz*travel));
 }
 return {bounce,duration,at};
}

export function newRally(){
 let phase='ready',arc=null,t=0,best=0,run=0,precise=false,last='',committed=false;
 const marks=[];
 const start=new T.Vector3(.21,1.232,-contact);
 const pos=()=>arc?arc.at(t):start.clone();
 function launch(next,target){
  const from=pos();
  arc=rallyArc(from,target,next==='incoming'?1:-1,marks.length);
  phase=next;t=0;committed=false;
 }
 function record(hit){
  if(committed)return;
  committed=true;marks.push(hit?(precise?'◆':'●'):'×');
  run=hit?run+1:0;best=Math.max(run,best);
 }
 function next(){
  if(marks.length===total){phase='done';arc=null;return;}
  if(phase==='miss'){phase='ready';arc=null;return;}
  launch('incoming',lanes[marks.length]);
 }
 function miss(reason){last=reason;phase='miss';record(false);}
 const canHit=()=>phase==='incoming'&&Math.abs(pos().z-contact)<=reach;
 return {
  get phase(){return phase;},get position(){return pos();},
  get marks(){return marks.join('')+'○'.repeat(total-marks.length);},
  get tally(){return {hits:marks.filter(m=>m!=='×').length,perfect:marks.filter(m=>m==='◆').length,best,run,played:marks.length};},
  get canHit(){return canHit();},
  get cursor(){
   if(!arc)return 0;
   if(t<arc.bounce)return .183*t/arc.bounce;
   const dz=pos().z-contact;
   if(dz< -reach)return .183+.157*(t-arc.bounce)/(arc.duration-arc.bounce)/(1-reach/(contact-arc.at(arc.bounce).z));
   return T.MathUtils.clamp(.5+dz*.16/reach,0,1);
  },
  get bounce(){return arc&&t>=arc.bounce?{point:arc.at(arc.bounce),age:t-arc.bounce}:null;},
  get stroke(){return arc?{from:arc.at(0),to:arc.at(arc.duration),progress:t/arc.duration}:null;},
  get status(){
   const {hits,perfect,played}=this.tally;
   if(phase==='done')return [hits===total?'八球全接！':'接回 '+hits+' / 8 球','正点 '+perfect+' 球 · 最长连击 '+best,'再来 K'];
   const n=played+(committed?0:1);
   const title='第 '+n+' / 8 球 · 连击 '+run;
   if(phase==='ready')return [title,last?last+'，再接下一球':'球落近台，白针进绿区就按 K','开球 K'];
   if(phase==='miss')return [title,last,'漏接'];
   if(phase==='return')return [title,committed?last:'等球落在对面',committed?'得分':'回球中'];
   return [title,canHit()?'就是现在！':t<arc.bounce?'等球落在近台':'盯住白针','接球 K'];
  },
  press(){
   if(phase==='ready'){launch('incoming',lanes[marks.length]);return;}
   if(phase!=='incoming')return;
   if(!canHit()){miss('挥拍早了');return;}
   const error=(pos().z-contact)/reach;
   precise=Math.abs(error)<.31;
   launch('return',.557*error-.15*lanes[marks.length]);
  },
  advance(seconds){
   if(!arc||seconds<=0||!Number.isFinite(seconds))return;
   // Practice starts in slow motion and speeds up as the rally advances.
   // Process each event even if the frame straddles a bounce or a stroke.
   while(seconds>0&&arc){
    const pace=.596+.036*(marks.length-Number(committed));
    let event=arc.duration;
    if(phase==='incoming')event+=(arc.duration-arc.bounce)*reach/(contact-arc.at(arc.bounce).z);
    if(phase==='miss')event+=.39;
    if(phase==='return'&&!committed)event=arc.bounce;
    if(t+seconds*pace<event){t+=seconds*pace;break;}
    seconds-=(event-t)/pace;t=event;
    if(phase==='incoming')miss('球已经过去了');
    else if(phase==='return'&&!committed){record(true);last=precise?'正点回球！':'落台得分';}
    else next();
   }
  }
 };
}

// The practice rackets are independent of the pedestrian and vehicle layers.
export function createTableRally(scene,get,onScore){
 const root=new T.Group();
 root.name='艺苑东街 · 乒乓练习';root.rotation.y=.18;root.position.fromArray(point(0,0,0));
 const idle=scene.getObjectByName('艺苑东街 · 西台球拍'),wasVisible=idle?.visible;
 if(idle)idle.visible=false;
 scene.add(root);
 const meshes=[];
 function mesh(parent,geometry,color,unlit=false){
  const mat=unlit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.76});
  const m=new T.Mesh(geometry,mat);parent.add(m);meshes.push(m);return m;
 }
 const ball=mesh(root,new T.SphereGeometry(.022,20,14),'#ffbf26',true);
 const shadow=mesh(root,new T.CircleGeometry(.033,20),'#143745',true);
 shadow.rotation.x=-Math.PI/2;shadow.material.transparent=true;shadow.material.depthWrite=false;
 function paddle(side){
  const bat=new T.Group();root.add(bat);
  for(const j of [-1,0,1]){
   const pad=mesh(bat,new T.CylinderGeometry(.087,.087,j?.005:.011,32),!j?'#eece90':j===side?'#b72d27':'#282c35');
   pad.scale.z=1.129;pad.rotation.x=Math.PI/2;pad.position.z=j*.008;
  }
  const handle=mesh(bat,new T.BoxGeometry(.032,.128,.025),'#ba844d');
  handle.position.y=-.142;
  for(const k of [-1,1]){
   const grip=mesh(bat,new T.BoxGeometry(.022,.105,.005),'#325264');
   grip.position.set(0,-.146,k*.014);
  }
  return bat;
 }
 const near=paddle(1),far=paddle(-1);
 const halo=mesh(root,new T.RingGeometry(.048,.056,32),'#a3ffd7',true);
 const ripple=mesh(root,new T.RingGeometry(.85,1,40),'#fff4bc',true);
 ripple.rotation.x=-Math.PI/2;ripple.material.transparent=true;ripple.material.depthWrite=false;
 const meter=get('shot-meter'),cursor=get('shot-cursor'),message=get('trail-message');
 const marks=get('shot-marks'),button=get('trail-try');
 const eye=new T.Vector3(...rallyStop.eye),forward=new T.Vector3(...rallyStop.target).sub(eye).normalize();
 const dir=new T.Vector3();
 let game=newRally(),closed=false;
 function draw(){
  const [title,info,action]=game.status,p=game.position;
  const line=title+'\n'+info;
  if(message.textContent!==line)message.textContent=line;
  if(marks.textContent!==game.marks)marks.textContent=game.marks;
  if(button.textContent!==action)button.textContent=action;
  button.disabled=game.phase==='return'||game.phase==='miss';
  meter.hidden=game.phase!=='incoming';
  cursor.style.left=(100*game.cursor).toFixed(2)+'%';
  meter.classList.toggle('sweet',game.canHit);meter.classList.remove('power');
  ball.visible=game.phase!=='done'&&p.y>.2&&p.z<2.758;
  ball.position.copy(p);
  const overTable=Math.abs(p.z)<1.37;
  shadow.visible=ball.visible;
  shadow.position.set(p.x,overTable?.959:.201,p.z);
  shadow.material.opacity=overTable?.58:.22;
  halo.visible=game.canHit;halo.position.copy(p);halo.rotation.x=-.32;
  const {bounce,stroke}=game;
  ripple.visible=!!bounce&&bounce.age<.15;
  if(ripple.visible){
   ripple.position.set(bounce.point.x,.961,bounce.point.z);
   ripple.scale.setScalar(.037+bounce.age*.97);
   ripple.material.opacity=1-bounce.age/.15;
   ripple.material.color.set(game.phase==='return'?'#87ffd1':'#ffed86');
  }
  // Both bats pivot around the actual contact point. Interpolate in
  // simulation time so a dropped frame cannot move a bat to a stale hit.
  const returning=game.phase==='return';
  const progress=stroke?.progress??0;
  const follow=returning?1-T.MathUtils.smoothstep(progress,0,.4):T.MathUtils.smoothstep(progress,.12,.84);
  const track=returning?stroke.from:stroke?.to;
  const strike=returning?follow:0;
  const hand=track?track.x*follow:0;
  near.position.set(hand+(.101-hand*.33)*(1-strike),1.149+strike*((track?.y??1.149)-1.149),
   1.66+strike*((track?.z??1.66)+.033-1.66)-.163*Math.sin(strike*Math.PI));
  near.rotation.set(-.24*(1-strike),-.26*(1-strike),.83-hand*.46);
  const feeder=returning?stroke.to:stroke?.from??p;
  const extend=returning?T.MathUtils.smoothstep(progress,.37,1):1-T.MathUtils.smoothstep(progress,0,.5);
  far.position.set(feeder.x*extend,1.19+(feeder.y-1.19)*extend,-1.761+.168*extend);
  far.rotation.set(.124*(1-extend),-.12*(1-extend),-.73);
 }
 draw();
 return {
  inPosition(camera){return camera.position.distanceTo(eye)<.83&&camera.getWorldDirection(dir).dot(forward)>.9;},
  act(){
   if(game.phase==='done')game=newRally();
   else game.press();
   draw();
  },
  update(dt){
   const hits=game.tally.hits;
   game.advance(dt);
   if(game.tally.hits>hits)onScore?.();
   draw();
  },
  dispose(){
   if(closed)return;closed=true;
   if(idle)idle.visible=wasVisible;
   root.removeFromParent();
   for(const m of meshes){m.geometry.dispose();m.material.dispose();}
   button.disabled=false;marks.textContent='';meter.hidden=true;meter.classList.remove('sweet');
  }
 };
}
