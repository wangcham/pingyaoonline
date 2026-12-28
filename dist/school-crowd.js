import * as T from 'three';
import {schoolSites,schoolWorld} from './school-sites-data.js';
import {schoolToWorld,schoolAngle} from './pingyao-school-data.js';
import {createPedestrianRig} from './street-character.js';
import {pedestrianImpact,pedestrianFallPose} from './street-life-rules.js';

// Temporary sportswear palettes, not verified uniforms.
const dismissalGates=[
  ['平遥中学',schoolToWorld(212,520),schoolAngle,0x214986],
  ['平遥二中',[-1858,156],Math.PI+.108,0x305e71,true],
  ...['vocational','hecheng'].map((id,i)=>{
    const s=schoolSites.find(site=>site.id===id);
    return [s.name,schoolWorld(s,...s.gate),s.angle+s.facing,[0x23579a,0x773847][i]];
  })
];
export const dismissalStops=dismissalGates.map(([name,[x,z],a])=>({
  name:name+' · 放学',keywords:'学生 午间 放学 上学 校门 '+(name.includes('工程')?'职中 平遥现代职业技术学校':''),address:'调至中午12点 · 模拟放学时段与服装',
  eye:[x+Math.sin(a)*12+Math.cos(a)*4,2.4,z+Math.cos(a)*12-Math.sin(a)*4],target:[x,1.2,z]
}));
const schoolPeriods=[
  [400,480,-1,'早晨上学'],[695,755,1,'午间放学'],
  [810,865,-1,'午后返校'],[1030,1110,1,'傍晚放学']
];
export function schoolFlow(m){
  return schoolPeriods.find(([start,end])=>m>=start&&m<end)?.[2]??0;
}
// Local coordinates are lateral distance from the gate and distance out of
// campus. Walk each bend by arc length, reversing the same path for arrivals.
export function schoolWalkPoint(index,side,d){
  const [,[x,z],a,,stone]=dismissalGates[index];
  let lane=.8,out=d-9,angle=0;
  if(stone){
    // The second school's 12.8 m name stone, low motto and shrubs sit
    // 7–10 m inside the gate. Split on opposite sides before turning in.
    const r=1.9,arc=r*Math.PI/2,t=d-5.6;
    const first=T.MathUtils.clamp(t/r,0,Math.PI/2);
    const second=T.MathUtils.clamp((t-arc-2.8)/r,0,Math.PI/2);
    lane=8.3-r*(1-Math.cos(first))-T.MathUtils.clamp(t-arc,0,2.8)-r*Math.sin(second);
    out=-6.7+Math.min(0,t)+r*Math.sin(first)+r*(1-Math.cos(second))+Math.max(0,t-2*arc-2.8);
    angle=second-first;
  }
  const radius=stone?1.9:1.65,turn=out-((stone?5.9:5)-radius);
  if(turn>0){
    angle=Math.min(turn/radius,Math.PI/2);
    out+=radius*Math.sin(angle)-turn;
    lane+=radius*(1-Math.cos(angle))+Math.max(0,turn-radius*Math.PI/2);
  }
  const c=Math.cos(a),s=Math.sin(a);
  return [x+s*out+c*lane*side,z+c*out-s*lane*side,a+side*angle];
}
export function schoolGateNote(minutes){
  const current=schoolPeriods.find(([start,end])=>minutes>=start&&minutes<end);
  const next=schoolPeriods.find(([start])=>start>minutes);
  const [start,end,,title]=current??next??schoolPeriods[0];
  const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  return (current?'正在':next?'下一时段 · ':'次日 · ')+title+' '+clock(start)+'–'+clock(end)+' · 模拟作息与服装';
}
const schoolBagShape=new T.BoxGeometry(.31,.38,.16);
const schoolBagColors=[0x303842,0x826149,0x324a6b,0x624654].map(color=>new T.MeshStandardMaterial({color}));
export function schoolBackpack(root,i,previous){
  const color=schoolBagColors[i%4];
  if(previous){previous.material=color;return previous;}
  const pack=new T.Mesh(schoolBagShape,color);
  pack.position.set(0,1.12,-.195);pack.name='学生书包';root.add(pack);
  pack.userData.vehiclePart=true;
  return pack;
}
export function createSchoolCrowd(scene,asset,ground,pavement,cars,view){
  if(!asset)return ()=>{};
  const group=new T.Group();group.name='校门上下学';scene.add(group);
  const pool=[],kit=new Map();
  const original=asset.scene.getObjectByProperty('isSkinnedMesh',true).geometry.attributes.color;
  const trim=new T.BoxGeometry(1,1,1);
  let current,previous,flow;
  function student(i){
    const rig=createPedestrianRig(asset,undefined,view),skin=rig.root.getObjectByProperty('isSkinnedMesh',true);
    rig.root.userData.gender=i%2+1;
    const pack=schoolBackpack(rig.root,i);
    function detail(x,y,z,w,h,d,color){
      const mesh=new T.Mesh(trim,new T.MeshStandardMaterial({color}));
      mesh.position.set(x,y,z);mesh.scale.set(w,h,d);pack.add(mesh);return mesh;
    }
    detail(0,-.072,-.098,.265,.162,.055,0x344054);
    detail(0,-.039,-.128,.215,.017,.007,0xb9c7bc);
    detail(0,.202,0,.098,.03,.035,0x2b343f);
    for(const side of [-1,1]){
      detail(side*.119,.173,.109,.04,.049,.25,0x2d363e);
      detail(side*.119,.05,.238,.038,.255,.029,0x2d363e).rotation.x=-.13;
    }
    pack.traverse(o=>o.userData.vehiclePart=true);
    rig.root.scale.setScalar(.88+(i*7%11)*.012);
    // Avatars normally share materials across many pedestrians.
    // Isolate these ten rigs so an endpoint fade cannot affect another walker.
    const fades=[];
    rig.root.traverse(o=>{
      if(!o.isMesh)return;
      const isolate=source=>{
        const mat=source.clone();
        if(!mat.transparent)mat.alphaHash=true;
        fades.push([mat,mat.opacity]);
        return mat;
      };
      o.material=Array.isArray(o.material)?o.material.map(isolate):isolate(o.material);
    });
    group.add(rig.root);
    return {rig,skin,fades,source:skin.geometry,speed:1.05+(i%3)*.13,side:i%2?1:-1};
  }
  function dress(w,tint){
    if(!kit.has(tint)){
      const source=w.source,g=new T.BufferGeometry(),color=source.attributes.color.clone(),pos=source.attributes.position;
      g.setIndex(source.index);
      for(const [k,v] of Object.entries(source.attributes))g.setAttribute(k,v);
      const navy=new T.Color(tint),white=new T.Color(0xf4f4ed),pants=navy.clone().multiplyScalar(.52);
      const style=dismissalGates.findIndex(row=>row[3]===tint);
      for(let i=0;i<pos.count;i++){
        const y=pos.getY(i),x=Math.abs(pos.getX(i));
        // Read the source clothing channels before the civilian recolour.
        // A height-only mask also painted the fingers, neck and shoe cuffs.
        const shirt=original.getZ(i)>.8&&y>.9;
        const trouser=original.getZ(i)<.09&&y<1;
        if(!shirt&&!trouser)continue;
        const light=[y>1.26||x>.22,y>1.15&&x<.18,x>.17||y>1.32,y>1.20&&x>.12][style];
        const c=trouser?pants:light?white:navy;
        color.setXYZ(i,c.r,c.g,c.b);
      }
      g.setAttribute('color',color);kit.set(tint,g);
    }
    w.skin.geometry=kit.get(tint);
  }
  return (dt,eye,m,active)=>{
    const dir=schoolFlow(m);
    const gate=active&&dir&&dismissalGates.find(([, [x,z]])=>Math.hypot(eye.x-x,eye.z-z)<80&&eye.y-ground(x,z)<28);
    group.visible=!!gate;
    if(!gate){current=null;previous=null;return;}
    const [name,,,tint]=gate,index=dismissalGates.indexOf(gate);
    if(current!==gate||flow!==dir){
      current=gate;flow=dir;previous=null;
      for(let i=0;i<10;i++){
        const w=pool[i]??=student(i);
        dress(w,tint);w.rig.root.name=name+' · 学生';w.rig.root.rotation.z=0;
        w.opacity=-1;w.travel=1.6+Math.floor(i/2)*5.3+(i%2)*.6;w.fall=null;w.cool=0;
      }
    }
    for(const w of pool){
      const root=w.rig.root;
      w.cool=Math.max(0,w.cool-dt);
      if(w.opacity>.5&&w.fall===null&&w.cool===0&&previous&&cars.driving&&cars.spec.id!=='helicopter'&&Math.abs(cars.speed)>1.8&&
        pedestrianImpact(root.position,previous,cars.position,cars.heading,cars.spec.width,cars.spec.length))w.fall=0;
      if(w.fall!==null){
        w.fall+=dt;root.rotation.z=pedestrianFallPose(w.fall);w.rig.update(dt,0);
        if(w.fall>=3.8){w.fall=null;w.cool=3;root.rotation.z=0;}
        continue;
      }
      // A short unseen interval separates leaving one end and entering the other.
      w.travel=(w.travel+w.speed*dt)%30;
      const opacity=T.MathUtils.smoothstep(Math.min(w.travel,28-w.travel),0,1.4);
      root.visible=opacity>0;
      if(w.opacity!==opacity){
        for(const [mat,base] of w.fades)mat.opacity=base*opacity;
      }
      w.opacity=opacity;
      if(!root.visible)continue;
      const d=dir>0?w.travel:28-w.travel;
      const [px,pz,heading]=schoolWalkPoint(index,w.side,d);
      root.position.set(px,pavement.covers(px,pz)?pavement(px,pz):ground(px,pz)+.12,pz);
      root.rotation.y=heading+(dir<0?Math.PI:0);
      w.rig.update(dt,w.speed);
    }
    previous=cars.driving?cars.position.clone():null;
  };
}
