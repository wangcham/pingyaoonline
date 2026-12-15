import * as T from 'three';
import {hopSquares} from './liugen-north.js';
import {liugenWestPoint} from './liugen-west.js';
import {westGroundHeight} from './west-terrain.js';

const origin=hopSquares[0],centre=liugenWestPoint(origin.u,origin.v);
const base=westGroundHeight(...centre);
const world=(x,y,z)=>{
 const [u,v]=liugenWestPoint(origin.u+x,origin.v+z);
 return [u,y+base,v];
};
export const hopStop={
 name:'柳根花园 · 沙包跳房子',freeCamera:true,
 eye:world(0,5.55,2.98),target:world(0,.36,-1.17),
 address:'柳根花园北院 · 白针进绿区时按 K 扔沙包，再踩着节拍跳到终点。'
};
const squares=hopSquares.map(({u,v,row},i)=>({x:u-origin.u,z:v-origin.v,row,n:i+1}));
const floor=.366,reach=.37;
export function hopRoute(n){
 const rows=[];
 for(let r=0;r<7;r++){
  const group=squares.filter(q=>q.row===r&&q.n!==n);
  if(group.length)rows.push(group);
 }
 return rows;
}

// The stuffed bag loses most of its vertical speed on the first impact.
// Horizontal momentum carries it a short way along the same line.
export function hopThrow(n,offset){
 const target=squares[n-1],x=target.x+offset,z=target.z;
 const startZ=1.048,h=.97,fall=.652+.043*target.row,g=9.81;
 const vy=g*fall*.5-h/fall;
 const skip=2*(g*fall-vy)*.127/g,stop=fall+skip;
 function at(t){
  const a=T.MathUtils.clamp(t,0,stop),b=Math.max(0,a-fall);
  const travel=(Math.min(a,fall)+b*.13)/(fall+skip*.13);
  const y=a<fall?h+vy*a-g*a*a/2:g*b*(skip-b)*.5;
  return new T.Vector3(x*travel,floor+.073+y,startZ+(z-startZ)*travel);
 }
 return {at,fall,stop,x,z,hit:Math.abs(offset)<=reach+1e-9};
}

export function newHopGame(mirror=false){
 const targets=mirror?[2,4,8]:[2,5,7],scores=[];
 let phase='aim',round=0,time=0,bag=null,steps=0,route=hopRoute(2),reason='',beats=0;
 const target=()=>targets[round];
 const cursor=()=>{
  const v=time/((phase==='aim'?1.52:1.21)-round*.105);
  return 1-Math.abs(1-v%2);
 };
 const good=()=>Math.abs(cursor()-.5)<=.1600000001;
 function finish(win,note){
  scores.push(win);phase='result';time=0;reason=note;
 }
 return {
  get phase(){return phase;},get time(){return time;},get bag(){return bag;},
  get round(){return round;},get target(){return target();},get beats(){return beats;},
  get steps(){return steps;},get route(){return route;},
  get cursor(){return cursor();},get good(){return good();},
  get offset(){return (cursor()-.5)*reach/.16;},
  get score(){return scores.filter(Boolean).length;},
  get marks(){return scores.map(x=>x?'◆':'×').join('')+'○'.repeat(3-scores.length);},
  get status(){
   if(phase==='result'){
    if(round===2)return ['过关 '+this.score+' / 3 · '+(this.score===3?'步步稳当':reason),'再玩一次 K'];
    return [reason+' · 已过 '+this.score+' 关','下一关 K'];
   }
   const start='第 '+(round+1)+' 关 · ';
   if(phase==='aim')return [start+'瞄准 '+target()+' 号格\n白针进绿区，扔沙包','投包 K'];
   if(phase==='flight')return [start+'沙包落地后起跳','落地中'];
   const row=route[steps].map(q=>q.n).join('、');
   return ['跳到 '+row+' 格 · '+steps+' / '+route.length+' 步\n'+(phase==='jump'?'等脚印落地':'白针进绿区跳，避开沙包'),phase==='jump'?'跳跃中':'跳 K'];
  },
  press(){
   if(phase==='aim'){
    bag=hopThrow(target(),this.offset);time=0;phase='flight';
   }else if(phase==='ready'){
    if(!good())finish(false,cursor()<.5?'起跳早了':'错过节拍');
    else {phase='jump';time=0;}
   }else if(phase==='result'&&round<2){
    round++;time=0;phase='aim';steps=0;bag=null;route=hopRoute(target());
   }
  },
  advance(dt){
   if(phase==='result')return;
   time+=Math.max(0,dt);
   // Discard time spent in a long frame when entering an input phase.
   if(phase==='flight'&&time>=bag.stop){
    if(!bag.hit)finish(false,bag.x<squares[target()-1].x?'沙包偏左了':'沙包偏右了');
    else {beats++;phase='ready';time=0;}
   }else if(phase==='jump'&&time>=.336){
    steps++;beats++;time=0;
    if(steps===route.length)finish(true,'顺利跳到终点');
    else phase='ready';
   }
  }
 };
}

export function createHopCourt(scene,get,onScore){
 const root=new T.Group();root.name='柳根花园 · 沙包跳房子';
 root.position.set(centre[0],base,centre[1]);root.rotation.y=.18;scene.add(root);
 const shapes=new Set(),paints=new Map();
 function mesh(parent,shape,t){
  shapes.add(shape);
  if(!paints.has(t))paints.set(t,new T.MeshBasicMaterial({color:t}));
  const m=new T.Mesh(shape,paints.get(t));parent.add(m);return m;
 }
 const cube=new T.BoxGeometry(),disc=new T.CircleGeometry(1,24);
 function box(parent,t,x,y,z,w,h,d,yaw=0){
  const m=mesh(parent,cube,t);m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.y=yaw;return m;
 }
 function oval(parent,t,x,y,z,w,d){
  const m=mesh(parent,disc,t);m.scale.set(w,d,1);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);return m;
 }
 const frames=squares.map(q=>{
  const f=new T.Group();root.add(f);f.position.set(q.x,.381,q.z);
  for(const side of [-1,1]){
   box(f,'#ffd135',side*.438,0,0,.094,.019,.958);
   box(f,'#ffd135',0,0,side*.438,.958,.019,.094);
  }
  return f;
 });
 // Flanking chevrons keep the active row visible even in portrait mode.
 const arrows=[-1,1].map(side=>{
  const g=new T.Group();root.add(g);
  for(const k of [-1,1]){
   box(g,'#38463a',0,-.019,k*.123,.342,.026,.153,-k*side*.77);
   box(g,'#ffd135',0,.009,k*.123,.308,.034,.104,-k*side*.77);
  }
  return g;
 });
 const bag=new T.Group();root.add(bag);
 const cloth=new T.SphereGeometry(1,24,16),points=cloth.attributes.position;
 // Round off the sewn corners and draw the four folds toward the knot.
 for(let i=0;i<points.count;i++){
  const soft=v=>Math.sign(v)*Math.pow(Math.abs(v),.59);
  const x=soft(points.getX(i)),y=soft(points.getY(i)),z=soft(points.getZ(i));
  points.setXYZ(i,x*.13,y*(.074-.017*Math.abs(x*z)),z*.128);
 }
 cloth.computeVertexNormals();
 paints.set('cloth',new T.MeshStandardMaterial({color:'#da4438',roughness:.91}));
 mesh(bag,cloth,'cloth');
 for(const k of [-1,1]){
  box(bag,'#ffcc65',k*.062,.069,0,.031,.012,.184);
  for(let j=-2;j<=2;j++)box(bag,'#ffeda0',k*.119,.034,j*.036,.013,.014,.021);
 }
 box(bag,'#fff2af',0,.075,0,.061,.019,.057);
 const shadow=oval(root,'#34433e',0,.375,0,.163,.125);
 const pointer=mesh(root,new T.RingGeometry(.132,.198,32),'#fffde6');
 pointer.rotation.x=-Math.PI/2;
 const impact=mesh(root,new T.RingGeometry(.911,1,36),'#aaffc9');
 impact.rotation.x=-Math.PI/2;impact.material.transparent=true;impact.material.depthWrite=false;
 const dot=new T.SphereGeometry(.038,8,6);
 const trail=Array.from({length:8},()=>mesh(root,dot,'#ffc46f'));
 const prints=squares.map((q,i)=>{
  const mark=new T.Group();root.add(mark);
  const side=q.x?Math.sign(q.x):i%2?1:-1;
  mark.rotation.y=-side*.164;
  oval(mark,'#093f46',0,0,-.109,.127,.153);
  oval(mark,'#093f46',0,0,.124,.098,.089);
  for(let j=-1;j<=1;j++)oval(mark,'#9ce4b2',j*.055,.006,-.15,.018,.029);
  oval(mark,'#9ce4b2',0,.006,.124,.064,.048);
  return mark;
 });
 const button=get('trail-try'),meter=get('shot-meter'),cursor=get('shot-cursor');
 const marks=get('shot-marks'),msg=get('trail-message');
 const eye=new T.Vector3(...hopStop.eye),forward=new T.Vector3(...hopStop.target).sub(eye).normalize(),dir=new T.Vector3();
 let game=newHopGame(),mirror=false,closed=false,age=1;
 function draw(){
  const [text,action]=game.status;
  if(msg.textContent!==text)msg.textContent=text;
  if(button.textContent!==action)button.textContent=action;
  if(marks.textContent!==game.marks)marks.textContent=game.marks;
  const aim=game.phase==='aim',waiting=game.phase==='ready';
  button.disabled=game.phase==='flight'||game.phase==='jump';
  meter.hidden=!aim&&!waiting;
  meter.classList.toggle('power',aim);
  meter.classList.toggle('sweet',!meter.hidden&&game.good);
  cursor.style.left=(game.cursor*100).toFixed(2)+'%';
  const target=squares[game.target-1],next=game.route[game.steps];
  for(let i=0;i<9;i++){
   frames[i].visible=aim?squares[i]===target:waiting&&next.includes(squares[i]);
   prints[i].visible=false;
  }
  const edge=aim?target:next?.[0];
  for(const [i,g] of arrows.entries()){
   g.visible=aim||waiting;
   if(!g.visible)continue;
   const side=i?1:-1,outer=aim?target:next[i]??next[0];
   g.position.set(outer.x+side*(.772+.059*Math.cos(game.time*7)),.446,edge.z);
  }
  pointer.visible=aim;pointer.position.set(target.x+game.offset,.414,target.z);
  pointer.material.color.set(game.good?'#97ffc3':'#fffde6');
  impact.visible=age<.26;
  if(impact.visible){
   const row=game.route[game.steps-1],q=row?.[0]??target;
   impact.position.set(row?.length===2?0:q.x,.419,q.z);
   impact.material.opacity=1-age/.26;
   impact.scale.setScalar(.166+age*1.684);
  }
  for(const [i,m] of trail.entries()){
   const t=game.time-.024*(i+1);
   m.visible=game.phase==='flight'&&t>=0&&game.time<game.bag.fall;
   if(m.visible){
    m.position.copy(game.bag.at(t));
    m.scale.setScalar(1-i*.097);
   }
  }
  bag.visible=shadow.visible=!!game.bag;
  if(game.bag){
   const t=game.phase==='flight'?game.time:game.bag.stop;
   bag.position.copy(game.bag.at(t));
   const spin=Math.PI*2*(t/game.bag.stop);
   bag.rotation.set(spin,.36*spin,.22*Math.sin(spin));
   shadow.position.set(bag.position.x,.374,bag.position.z);
  }
  for(let i=0;i<game.steps+(game.phase==='jump'?1:0);i++){
   const prev=game.route[i-1],from=prev?prev.reduce((x,q)=>x+q.x,0)/prev.length:0;
   const t=i<game.steps?1:game.time/.336;
   for(const q of game.route[i]){
    const m=prints[q.n-1];m.visible=true;
    m.position.set(T.MathUtils.lerp(from,q.x,t),.397+1.23*t*(1-t),T.MathUtils.lerp(prev?prev[0].z:1,q.z,t));
   }
  }
 }
 draw();
 return {
  inPosition(camera){return camera.position.distanceTo(eye)<.88&&camera.getWorldDirection(dir).dot(forward)>.924;},
  act(){
   if(game.phase==='result'&&game.round===2){mirror=!mirror;game=newHopGame(mirror);}
   else game.press();
   if(game.phase==='aim')age=1;
   draw();
  },
  update(dt){
   const beats=game.beats;game.advance(dt);
   age+=dt;
   if(game.beats!==beats){age=0;onScore?.();}
   draw();
  },
  dispose(){
   if(closed)return;closed=true;root.removeFromParent();
   for(const m of paints.values())m.dispose();
   for(const g of shapes)g.dispose();
   button.disabled=false;marks.textContent='';meter.hidden=true;meter.classList.remove('power','sweet');
  }
 };
}
