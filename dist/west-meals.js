import * as T from 'three';
import {mapData} from './map-data.js';
import {westRoadSurfaceHeight} from './west-terrain.js';
import {createPedestrianRig} from './street-character.js';
import {pedestrianImpact,pedestrianFallPose} from './street-life-rules.js';

// Illustrative vendor on the north pavement near the existing noodle shop.
// Keep all local +Z positions facing the roadway, with a clear footway behind.
const mealX=-1803.3;
const mealSegment=mapData.lowerWestRoad.findIndex(([x])=>x>mealX);
const [mealA,mealB]=mapData.lowerWestRoad.slice(mealSegment-1,mealSegment+1);
const mealSlope=(mealB[1]-mealA[1])/(mealB[0]-mealA[0]);
const mealZ=mealA[1]+(mealX-mealA[0])*mealSlope-6.02;
const mealAngle=-Math.atan(mealSlope);
export const mealStops=[
 {name:'下西关街 · 早市蒸笼',keywords:'早餐摊 豆浆 包子 商贩 二中',address:'模拟早餐摊 · 05:30 至 09:30',eye:[mealX-2.5,1.85,mealZ+4.9],target:[mealX,1.25,mealZ]},
 {name:'下西关街 · 清扫街面',keywords:'环卫工人 扫帚 清扫',address:'模拟早班 05:00 至 09:00 · 午后 14:10 至 17:30',eye:[mealX-5,1.8,mealZ+4.5],target:[mealX-5,1,mealZ]},
 {name:'下西关街 · 饭点街坊',keywords:'午饭 午餐 晚饭 面馆 食客',address:'面馆附近 · 11:00 至 14:00、17:00 至 20:30',eye:[mealX+7,1.85,mealZ+4],target:[mealX+3,1.35,mealZ-.3]}
];
export function createWestMeals(scene,asset,cars,pavement,view){
  const root=new T.Group(),stall=new T.Group(),steam=[];
  root.name='下西关街 · 餐时市集';stall.name='早餐摊车';
  root.position.set(mealX,westRoadSurfaceHeight(mealX,mealZ),mealZ);root.rotation.y=mealAngle;
  root.visible=false;root.add(stall);scene.add(root);
  const box=new T.BoxGeometry(),disc=new T.CylinderGeometry(.5,.5,1,16),ball=new T.SphereGeometry(.5,10,7);
  const colors=new Map();
  function part(parent,geo,color,x,y,z,w,h,d){
    if(!colors.has(color))colors.set(color,new T.MeshStandardMaterial({color,roughness:.74}));
    const mesh=new T.Mesh(geo,colors.get(color));mesh.scale.set(w,h,d);mesh.position.set(x,y,z);parent.add(mesh);
    return mesh;
  }
  const item=(...args)=>part(stall,...args);
  item(box,0x51827c,0,.55,0,1.83,.65,.75);
  item(box,0xc5c8bb,0,.902,0,1.94,.07,.82);
  for(const side of [-1,1]){
    for(const z of [-.29,.29]){
      item(disc,0x303635,side*.67,.19,z,.37,.082,.37).rotation.x=Math.PI/2;
      item(disc,0xb5b5a4,side*.67,.19,z,.17,.092,.17).rotation.x=Math.PI/2;
    }
    item(box,0x67543c,side*.87,1.53,-.3,.05,1.35,.05);
    item(box,0x67543c,side*.87,2.17,0,.05,.06,1.1);
  }
  for(let i=0;i<9;i++){
    const x=(i-4)*.24,tone=i%2?0xe4c995:0x9d402d;
    item(box,tone,x,2.22,0,.24,.044,1.28).rotation.x=.09;
    item(box,tone,x,2.09,.62,.24,.16,.04);
  }
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=144;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#8a3021';ctx.fillRect(0,0,640,144);
  ctx.fillStyle='#ffe6a9';ctx.textAlign='center';ctx.font='bold 84px serif';ctx.fillText('包子  ·  豆浆',320,103);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const board=new T.Mesh(new T.PlaneGeometry(1.65,.37),new T.MeshBasicMaterial({map}));
  board.position.set(0,.57,.382);stall.add(board);
  for(let j=0;j<3;j++){
    item(disc,0xbb884a,-.43,1+j*.116,0,.56,.11,.56);
    item(disc,0xe1b776,-.43,1.045+j*.116,0,.575,.018,.575);
  }
  for(let i=0;i<7;i++){
    const a=i*Math.PI/3,r=i===6?0:.17;
    item(ball,0xfae4bd,-.43+Math.cos(a)*r,1.318,Math.sin(a)*r,.138,.107,.138);
  }
  item(disc,0xd8d8c9,.43,1.15,-.06,.385,.42,.385);
  item(disc,0x555955,.43,1.37,-.06,.4,.034,.4);
  item(disc,0x353736,.43,1.406,-.06,.08,.05,.08);
  for(let j=0;j<4;j++){
    const puff=new T.Mesh(ball,new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xfff9ea}));
    steam.push(puff);stall.add(puff);
  }
  const people=[];
  function person(i){
    const rig=createPedestrianRig(asset,undefined,view),body=rig.root;
    body.name=i===0?'早餐摊主':'街边食客';body.scale.setScalar([1,.95,1.035,.92,.99][i]);
    if(i===0){
      part(body,box,0x395b5e,0,1.04,.124,.32,.47,.038);
      part(body,disc,0xfff0d1,0,1.66,0,.268,.113,.266);
    }else if(i%2){
      const wrist=body.getObjectByName('ElbowL');
      part(wrist,box,0xc3a578,0,-.415,0,.225,.245,.132);
      for(const k of [-1,1])part(wrist,box,0x906c47,k*.062,-.274,0,.013,.094,.013);
    }
    body.traverse(m=>{if(m.isMesh)m.userData.vehiclePart=true;});
    root.add(body);return {rig,fall:null,cool:0};
  }
  let elapsed=0,previous=null,period='';
  const world=new T.Vector3();
  return (dt,eye,minutes,entered)=>{
    const breakfast=minutes>=330&&minutes<570;
    const meal=minutes>=660&&minutes<840||minutes>=1020&&minutes<1230;
    const next=breakfast?'早市':meal?'饭点':'';
    const wasOpen=root.visible&&stall.visible;
    root.visible=!!next&&entered&&root.position.distanceTo(eye)<74;
    if(wasOpen!==(root.visible&&breakfast))pavement?.invalidate();
    if(!root.visible){previous=null;period='';return;}
    elapsed+=dt;stall.visible=breakfast;
    if(breakfast)steam.forEach((p,i)=>{
      const t=(elapsed*.53+i/steam.length)%1;
      p.position.set(-.43+Math.sin(t*4+i)*.065,1.39+t*.55,t*.035);
      p.scale.setScalar(.09+.19*t);p.material.opacity=.18*Math.sin(t*Math.PI);
    });
    if(!asset)return;
    if(next!==period){period=next;previous=null;for(const p of people)if(p){p.fall=null;p.rig.root.rotation.z=0;}}
    const spots=breakfast?[[0,-.72,0],[.22,.9,3.12],[1.39,.64,-1.7],[2.5,.42,-1.24]]:
      [null,[1.83,-.1,1.31],[3.14,.19,-1.82],[4.77,-.68,.9],[5.86,-.12,-2.25]];
    for(let i=0;i<5;i++){
      const spot=spots[i];
      if(!spot){if(people[i])people[i].rig.root.visible=false;continue;}
      const w=people[i]??=person(i),body=w.rig.root;
      body.visible=true;
      const [x,z,yaw]=spot;
      world.set(x,0,z).applyAxisAngle(T.Object3D.DEFAULT_UP,mealAngle).add(root.position);
      body.position.set(x,westRoadSurfaceHeight(world.x,world.z)-root.position.y,z);
      body.rotation.y=yaw;
      w.cool=Math.max(0,w.cool-dt);
      if(previous&&w.fall===null&&!w.cool&&cars.driving&&cars.spec.id!=='helicopter'&&Math.abs(cars.speed)>1.8&&
         pedestrianImpact(world,previous,cars.position,cars.heading,cars.spec.width,cars.spec.length))w.fall=0;
      if(w.fall!==null){
        w.fall+=dt;body.rotation.z=pedestrianFallPose(w.fall);w.rig.update(dt,0);
        if(w.fall>=3.8){w.fall=null;w.cool=3;body.rotation.z=0;}
      }else{
        const phase=(elapsed+i*1.65)%6;
        w.rig.update(dt,0,phase<2.6?(i%2?'nod':'talk'):null,phase/2.6);
      }
    }
    previous=cars.driving?cars.position.clone():null;
  };
}

// A short sweeping shift on the pavement west of the food cart.
export function createWestSweeper(scene,asset,cars,view){
  if(!asset)return ()=>{};
  const rig=createPedestrianRig(asset,3,view),body=rig.root;
  const x=mealX-5,z=mealZ-5*mealSlope;
  body.name='下西关街 · 环卫工人';
  body.position.set(x,westRoadSurfaceHeight(x,z),z);body.rotation.y=mealAngle;
  body.visible=false;scene.add(body);
  const box=new T.BoxGeometry(),broom=new T.Group();
  broom.name='竹扫帚';body.add(broom);
  function part(parent,color,x,y,z,w,h,d){
    const mesh=new T.Mesh(box,new T.MeshStandardMaterial({color}));
    mesh.scale.set(w,h,d);mesh.position.set(x,y,z);parent.add(mesh);
  }
  const orange=0xf37321,reflective=0xe0ef96;
  part(body,orange,0,1.126,0,.368,.382,.253);
  for(const y of [1.01,1.19])part(body,reflective,0,y,0,.372,.04,.26);
  part(body,orange,0,1.66,0,.25,.092,.23);
  part(body,orange,0,1.626,.11,.237,.029,.15);
  part(broom,0x92613a,0,.69,0,.026,1.31,.026);
  part(broom,0xb89852,0,.099,0,.35,.16,.062);
  for(let i=-5;i<=5;i++)part(broom,0x80602e,i*.032,.049,0,.019,.09,.067);
  part(broom,0x7b3626,0,.15,0,.359,.031,.074);
  body.traverse(m=>{if(m.isMesh)m.userData.vehiclePart=true;});
  const elbow=body.getObjectByName('ElbowR'),hand=new T.Vector3(),up=new T.Vector3(0,1,0);
  // Keep the leaves in pavement coordinates even if the worker falls.
  const leaves=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({roughness:.95}),40);
  leaves.name='清扫落叶';leaves.userData.vehiclePart=true;leaves.visible=false;
  leaves.position.copy(body.position);leaves.rotation.y=mealAngle;
  leaves.boundingSphere=new T.Sphere(new T.Vector3(),2);scene.add(leaves);
  const transform=new T.Object3D(),location=new T.Vector3();
  const litter=Array.from({length:40},(_,i)=>{
    leaves.setColorAt(i,new T.Color([0xb88535,0x916131,0xd9ac41,0x988341,0x9b4624][i%5]));
    return {x:-.13+(i*17%41)*.022,z:.59+.14*Math.sin(i*7),angle:i*2.4};
  });
  let clock=0,previousX=.23;
  function scatter(dt,wet,season,sweeping){
    clock+=dt;
    leaves.count=season==='autumn'?40:season==='winter'?5:12;
    leaves.material.color.setScalar(wet?.59:1);
    const edge=broom.position.x;
    for(let i=0;i<leaves.count;i++){
      const leaf=litter[i];
      const before=leaf.x;
      // Push on the working stroke. Occasional dry gusts loosen the pile.
      if(sweeping&&edge>previousX&&leaf.x>=previousX-.03&&leaf.x<edge+.16){
        leaf.x=Math.min(.82+.12*Math.sin(i*5),leaf.x+(edge-previousX)*(wet?.68:1.03));
      }else if(!wet&&Math.sin(clock*.68+i*.23)>.89){
        leaf.x=Math.max(-.17,leaf.x-dt*.42);
      }
      if(leaf.drawn&&before===leaf.x)continue;
      leaf.drawn=true;
      leaf.angle+=(leaf.x-before)*5;
      location.set(leaf.x,0,leaf.z).applyAxisAngle(up,mealAngle).add(body.position);
      const y=westRoadSurfaceHeight(location.x,location.z)-body.position.y;
      transform.position.set(leaf.x,y+.013+(i%4)*.003,leaf.z);
      transform.rotation.y=leaf.angle;
      transform.scale.set(.038+(i%4)*.006,.006,.024);
      transform.updateMatrix();leaves.setMatrixAt(i,transform.matrix);
    }
    previousX=edge;leaves.instanceMatrix.needsUpdate=true;
  }
  let phase=0,previous=null,fall=null,cool=0;
  return (dt,eye,minutes,entered,wet,season='summer')=>{
    leaves.visible=entered&&body.position.distanceTo(eye)<65;
    body.visible=leaves.visible&&
      ((minutes>=300&&minutes<540)||(minutes>=850&&minutes<1050));
    if(!body.visible){previous=null;if(leaves.visible)scatter(dt,wet,season,false);return;}
    cool=Math.max(0,cool-dt);
    if(previous&&cars.driving&&cars.spec.id!=='helicopter'&&Math.abs(cars.speed)>1.8&&
      fall===null&&!cool&&pedestrianImpact(body.position,previous,cars.position,cars.heading,cars.spec.width,cars.spec.length))fall=0;
    previous=cars.driving?cars.position.clone():null;
    if(fall!==null){
      scatter(dt,wet,season,false);
      fall+=dt;body.rotation.z=pedestrianFallPose(fall);rig.update(dt,0);
      if(fall>=3.8){fall=null;cool=3;body.rotation.z=0;}
      return;
    }
    phase=(phase+dt*.55)%1;
    rig.update(dt,0,'sweep',phase);
    hand.set(0,-.25,0);
    for(let node=elbow;node&&node!==body;node=node.parent){
      node.updateMatrix();hand.applyMatrix4(node.matrix);
    }
    broom.position.set(.23+.42*Math.sin(phase*Math.PI*2),.039,.59);
    scatter(dt,wet,season,true);
    broom.quaternion.setFromUnitVectors(up,hand.sub(broom.position).normalize());
  };
}
